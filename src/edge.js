import * as THREE from 'three';
import { dashSegments, dashQuads, dropInsideFootprints, edgeGlow } from './lib/edgeLine.js';

/**
 * Subtiele brede stippellijn op de rijgrens (city.bounds): 0,8 m breed, 3 m streep / 3 m gat, koel wit op
 * ~24 % dekking met zachte randen (alpha-gradiënt in de textuur). Eén mesh, één draw call; ligt boven wegen,
 * pleinen en water (y 0,16), niet in panden; vervaagt in de mist. Binnen 25 m van de rand licht hij zacht op.
 */
const WIDTH = 0.8, Y = 0.16, BASE = 0.24, GLOW = 0.18;

function softTexture() {
  const w = 32, h = 64;
  const data = new Uint8Array(w * h * 4);
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w, v = (j + 0.5) / h;
    const across = smooth(0, 0.35, u) * smooth(0, 0.35, 1 - u); // zachte zijkanten
    const along = smooth(0, 0.12, v) * smooth(0, 0.12, 1 - v);  // zachte kopse kanten
    const k = (j * w + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255;
    data[k + 3] = Math.round(255 * across * along);
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createEdge(city) {
  const b = city.bounds;
  const dashes = dropInsideFootprints(dashSegments(b, 3, 3), city.buildings.map((bl) => bl.footprint));
  const { positions, uvs } = dashQuads(dashes, WIDTH, Y);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({
    color: '#eef3ff', map: softTexture(), transparent: true, opacity: BASE, depthWrite: false, fog: true,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'rijgrens';
  mesh.renderOrder = 10;
  mesh.frustumCulled = false; // rechthoek om de hele wereld; altijd deels in beeld
  let glow = 0;
  return {
    mesh,
    /** Per frame: zacht oplichten (en heel licht ademen) als de auto binnen 25 m van de rand is. */
    update(pose, nowMs) {
      const target = edgeGlow(pose.x, pose.z, b, 25);
      glow += (target - glow) * 0.08;
      mat.opacity = BASE + GLOW * glow * (0.75 + 0.25 * Math.sin(nowMs / 450));
    },
  };
}
