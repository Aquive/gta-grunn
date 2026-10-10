import * as THREE from 'three';
import { MARKING, MIN_GAP } from './layers.js';
import { dashSegments, dashSegmentsRing, dashQuads, dropInsideFootprints, dropOverWater, edgeGlow } from './lib/edgeLine.js';
import { ringGlow } from './lib/playArea.js';

/**
 * Duidelijke zwart-witte blokjeslijn op de rijgrens (city.bounds): 0,6 m breed, blokjes van 0,8 m afwisselend wit en
 * zwart (elk streepje van 1,6 m = wit + zwart), 0,4 m open, ~85 % dekking, zachte randen via de alpha-gradiënt. Eén mesh,
 * één draw call; ligt boven wegen en pleinen (y = MARKING + MIN_GAP), niet in panden en niet boven (verdiept) water;
 * vervaagt in de mist. Binnen 25 m van de rand wordt hij nog iets voller.
 */
const WIDTH = 0.6, DASH = 1.6, GAP = 0.4, Y = MARKING + MIN_GAP, BASE = 0.85, GLOW = 0.15; // Y: net boven de wegmarkering (layers.js)

function softTexture() {
  const w = 32, h = 64;
  const data = new Uint8Array(w * h * 4);
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w, v = (j + 0.5) / h;
    const d = Math.abs(u - 0.5) * 2; // 0 midden, 1 rand
    // eerste helft wit, tweede helft zwart (langs het streepje): leesbaar op donker asfalt én op licht trottoir
    const grey = v < 0.5 ? 245 : 22;
    const across = 1 - smooth(0.82, 1, d);                     // zachte buitenrand
    const along = smooth(0, 0.04, v) * smooth(0, 0.04, 1 - v); // zachte kopse kanten
    const k = (j * w + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = Math.round(grey);
    data[k + 3] = Math.round(255 * across * along);
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createEdge(city) {
  const b = city.bounds, ring = city.playArea; // speelgebied-polygoon (binnenstad + Hoendiep + Hoogkerk); anders de rechthoek
  const dashes = dropOverWater(dropInsideFootprints(ring ? dashSegmentsRing(ring, DASH, GAP) : dashSegments(b, DASH, GAP), city.buildings.map((bl) => bl.footprint)), city.water ?? []);
  const { positions, uvs } = dashQuads(dashes, WIDTH, Y);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({
    color: '#ffffff', map: softTexture(), transparent: true, opacity: BASE, depthWrite: false, fog: true,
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
      const target = (ring ? ringGlow(ring, pose.x, pose.z, 25) : edgeGlow(pose.x, pose.z, b, 25));
      glow += (target - glow) * 0.08;
      mat.opacity = Math.min(1, BASE + GLOW * glow);
    },
  };
}
