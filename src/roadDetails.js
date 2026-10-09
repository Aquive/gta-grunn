import * as THREE from 'three';
import { MARKING, ROAD, SURFACE_PRIORITY } from './layers.js';
import { withDepthPriority } from './renderDepth.js';
import { edgeDashes, kerbPieces, zebraQuads, teethTriangles, KERB, createSegIndex } from './lib/roadDetails.js';

// Wegmarkering (kantlijnen, haaientanden, zebra's: één merge) en trottoirbanden (één merge). Puur visueel, geen botsing.

const KERB_COLOR = '#c8c2b4';

function flatGeometry(tris, y) {
  const v = new Float32Array(tris.length * 9);
  tris.forEach((t, i) => t.forEach(([x, z], k) => { v.set([x, y, z], i * 9 + k * 3); }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  const n = new Float32Array(tris.length * 9);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

// quad [p0..p3] → twee driehoeken met normaal omhoog (winding: tegen de klok in van boven gezien)
const quadTris = (q) => {
  const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]);
  const p = area > 0 ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]];
  return [p.slice(0, 3), p.slice(3)];
};
const triUp = (t) => ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 ? [t[0], t[2], t[1]] : t);

/** Kerb als dak + twee zijvlakken per stuk (onderkant ligt op/onder het wegdek en is nooit zichtbaar). */
function kerbGeometry(pieces) {
  const tris = [];
  const y0 = ROAD - 0.02, y1 = ROAD + KERB.height;
  const v = [];
  for (const { a, b } of pieces) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.05) continue;
    const nx = (-dz / l) * KERB.width / 2, nz = (dx / l) * KERB.width / 2;
    const P = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
    const top = (i) => [P[i][0], y1, P[i][1]], bot = (i) => [P[i][0], y0, P[i][1]];
    // dak en twee zijvlakken; DoubleSide op het materiaal maakt de winding onbelangrijk
    tris.push([top(0), top(2), top(1)], [top(0), top(3), top(2)]);
    tris.push([bot(0), top(0), top(1)], [bot(0), top(1), bot(1)]);
    tris.push([bot(3), top(2), top(3)], [bot(3), bot(2), top(2)]);
  }
  for (const t of tris) for (const p of t) v.push(...p);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  return g;
}

export function buildRoadDetails(city) {
  const group = new THREE.Group();
  const roads = city.roads;
  const index = createSegIndex(roads);

  const tris = [];
  for (const q of edgeDashes(roads, index)) tris.push(...quadTris(q));
  for (const m of city.markings ?? []) {
    if (m.k === 'z') for (const q of zebraQuads(m)) tris.push(...quadTris(q));
    else if (m.k === 'g') for (const t of teethTriangles(m)) tris.push(triUp(t));
  }
  if (tris.length) {
    const material = withDepthPriority(new THREE.MeshLambertMaterial({ color: '#f2f2ee', side: THREE.DoubleSide }), SURFACE_PRIORITY.marking);
    const mesh = new THREE.Mesh(flatGeometry(tris, MARKING), material);
    mesh.name = 'wegmarkering';
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const pieces = kerbPieces(roads, index);
  if (pieces.length) {
    const mesh = new THREE.Mesh(kerbGeometry(pieces), new THREE.MeshLambertMaterial({ color: KERB_COLOR, side: THREE.DoubleSide }));
    mesh.name = 'trottoirbanden';
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { group };
}
