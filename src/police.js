import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wrapAngle } from './lib/pose.js';
import { footprintPose } from './lib/surface.js';
import { buildRoadGraph } from './lib/roadGraph.js';
import { createPolice, WANTED } from './lib/police.js';

// Politie: auto's als InstancedMeshes (carrosserie met striping, zwaailicht links/rechts) = 3 draw calls,
// wanted-sterren in #wanted, 'Gepakt'-overlay in #busted. ?wanted=1..3 zet de sterren bij de start;
// ?copd=<m> (dev, screenshots; begrensd op 8–150 m) laat ze dichterbij dan 150 m spawnen.

function painted(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
const box = (w, h, d, x, y, z, color) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return painted(g, color); };

function copBody() {
  const parts = [
    box(1.8, 0.62, 4.4, 0, 0.6, 0, '#f4f4f2'),            // carrosserie
    box(1.62, 0.55, 2.2, 0, 1.18, 0.25, '#f4f4f2'),       // cabine
    box(1.64, 0.42, 2.1, 0, 1.2, 0.25, '#1b2633'),        // ramen
    box(1.84, 0.2, 4.0, 0, 0.66, 0.1, '#1f4fa8'),         // blauwe band
    box(1.85, 0.08, 4.0, 0, 0.5, 0.1, '#f08a00'),         // oranje band
    box(1.6, 0.06, 1.2, 0, 0.92, -1.5, '#1f4fa8'),        // blauw op de motorkap
    box(1.4, 0.2, 0.06, 0, 0.62, -2.21, '#d8d8d0'),       // koplampen
    box(1.82, 0.22, 0.1, 0, 0.42, 2.2, '#2a2a2a'),        // bumper achter
    box(0.9, 0.08, 0.32, 0, 1.49, 0.1, '#333333'),        // lichtbalk-voet
  ];
  for (const [x, z] of [[-0.86, -1.35], [0.86, -1.35], [-0.86, 1.35], [0.86, 1.35]]) {
    const w = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12); w.rotateZ(Math.PI / 2); w.translate(x, 0.34, z);
    parts.push(painted(w, '#111111'));
  }
  return mergeGeometries(parts);
}

function starsText(n) { return '★'.repeat(n) + '☆'.repeat(WANTED.max - n); }

export function createPoliceSystem(city, grid = null, search = location.search) {
  const q = new URLSearchParams(search);
  const copd = Number(q.get('copd'));
  const sim = createPolice(buildRoadGraph(city.roads), { grid, stars: Number(q.get('wanted')) || 0,
    ...(Number.isFinite(copd) && copd > 0 ? { spawnBehind: Math.min(150, Math.max(8, copd)) } : {}) });
  const group = new THREE.Group();
  const n = sim.cops.length;
  const make = (geo, mat) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m); return m;
  };
  const body = make(copBody(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 }));
  const lightMat = () => new THREE.MeshStandardMaterial({ color: '#1838c8', emissive: '#2a5cff', emissiveIntensity: 0, roughness: 0.3 });
  const lampL = lightMat(), lampR = lightMat();
  const lg = (x) => { const g = new THREE.BoxGeometry(0.4, 0.16, 0.28); g.translate(x, 1.61, 0.1); return g; };
  const left = make(lg(-0.22), lampL), right = make(lg(0.22), lampR);
  const meshes = [body, left, right];

  const wantedEl = document.getElementById('wanted');
  const bustedEl = document.getElementById('busted');
  let shownStars = -1, bustedTimer = 0;
  const mat = new THREE.Matrix4(), tilt = new THREE.Matrix4();

  function update(alpha, nowMs) {
    let k = 0;
    for (const c of sim.cops) {
      if (!c.active) continue;
      const h = c.prevHeading + wrapAngle(c.heading - c.prevHeading) * alpha;
      const cx = c.prevX + (c.x - c.prevX) * alpha, cz = c.prevZ + (c.z - c.prevZ) * alpha;
      copMatrix(mat, tilt, cx, cz, h);
      body.setMatrixAt(k, mat); left.setMatrixAt(k, mat); right.setMatrixAt(k, mat);
      k++;
    }
    for (const m of meshes) { m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; }
    // zwaailicht: links/rechts wisselend, 2 Hz
    const phase = Math.floor(nowMs / 250) % 2;
    lampL.emissiveIntensity = phase ? 4 : 0.2;
    lampR.emissiveIntensity = phase ? 0.2 : 4;
    if (wantedEl && sim.stars !== shownStars) {
      shownStars = sim.stars;
      wantedEl.textContent = starsText(shownStars);
      wantedEl.style.display = shownStars > 0 ? 'block' : 'none';
    }
  }

  function busted() {
    if (!bustedEl) return;
    bustedEl.style.display = 'grid';
    clearTimeout(bustedTimer);
    bustedTimer = setTimeout(() => { bustedEl.style.display = 'none'; }, 3000);
  }

  return {
    group, update, busted,
    step: sim.step, incident: sim.incident, nearbyRects: sim.nearbyRects,
    get siren() { return sim.state.siren; }, get nearest() { return sim.state.nearest; }, get stars() { return sim.stars; },
  };
}

/** Politieauto-matrix op het oppervlak: positie, koers en dezelfde langs-/dwarshelling als verkeer en speler (footprintPose). */
export function copMatrix(mat, tilt, x, z, heading, sample) {
  const f = footprintPose(x, z, heading, 1.3, 0.8, sample);
  mat.makeRotationY(-heading);
  if (f.pitch) mat.multiply(tilt.makeRotationX(f.pitch));
  if (f.roll) mat.multiply(tilt.makeRotationZ(f.roll));
  mat.setPosition(x, f.y, z);
  return mat;
}
