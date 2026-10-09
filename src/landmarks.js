import * as THREE from 'three';
import { centroid, bboxOf } from './lib/polygon.js';
import { project } from './lib/coords.js';

const FALLBACK = {
  martinitoren: [53.2194, 6.5683], martinikerk: [53.2196, 6.5690], forum: [53.2176, 6.5688],
  academiegebouw: [53.2193, 6.5629], aakerk: [53.2172, 6.5620], stadhuis: [53.2188, 6.5660],
};

const mat = (color) => new THREE.MeshLambertMaterial({ color });
const M = {
  brickYellow: mat('#c9a86a'), brickRed: mat('#8a4b32'), concrete: mat('#d9d9d4'),
  white: mat('#f1ede4'), roofGreen: mat('#3f7d5a'), slate: mat('#4a4f5a'),
};

function shapeFromRing(ring) {
  const s = new THREE.Shape();
  ring.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}
function extrude(ring, height, material) {
  const geo = new THREE.ExtrudeGeometry(shapeFromRing(ring), { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  return m;
}
function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}
function spire(radius, h, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(radius, h, 4), material);
  m.position.set(x, y + h / 2, z);
  m.rotation.y = Math.PI / 4;
  return m;
}

/** Martinitoren: vier trappen, 97 m totaal. */
function martinitoren(x, z) {
  const g = new THREE.Group();
  g.add(box(20, 40, 20, M.brickYellow, x, 0, z));
  g.add(box(15, 25, 15, M.brickYellow, x, 40, z));
  g.add(box(10, 17, 10, M.brickYellow, x, 65, z));
  g.add(spire(7, 15, M.roofGreen, x, 82, z));
  return g;
}
/** Extrudeert alle footprints; extras komen op (x, z) van de grootste footprint. */
function withFootprint(rings, x, z, height, material, extra = () => []) {
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, height, material));
  for (const m of extra(x, z)) g.add(m);
  return g;
}

const BUILDERS = {
  martinitoren: (rings, x, z) => martinitoren(x, z),
  martinikerk: (rings, x, z) => withFootprint(rings, x, z, 25, M.brickRed, (cx, cz) => [box(14, 6, 60, M.slate, cx, 25, cz)]),
  forum: (rings, x, z) => withFootprint(rings, x, z, 45, M.concrete, (cx, cz) => [
    box(28, 12, 28, M.concrete, cx, 45, cz), // dakterras-blok
  ]),
  academiegebouw: (rings, x, z) => withFootprint(rings, x, z, 20, M.brickRed, (cx, cz) => [
    box(6, 12, 6, M.brickRed, cx - 10, 20, cz), box(6, 12, 6, M.brickRed, cx + 10, 20, cz),
    spire(4, 6, M.roofGreen, cx - 10, 32, cz), spire(4, 6, M.roofGreen, cx + 10, 32, cz),
  ]),
  aakerk: (rings, x, z) => withFootprint(rings, x, z, 22, M.brickYellow, (cx, cz) => [
    box(12, 54, 12, M.brickYellow, cx - 20, 0, cz), spire(8, 22, M.roofGreen, cx - 20, 54, cz),
  ]),
  stadhuis: (rings, x, z) => withFootprint(rings, x, z, 18, M.white, (cx, cz) => {
    const pillars = [];
    for (let i = -3; i <= 3; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 10, 10), M.white);
      p.position.set(cx + i * 3, 5, cz - 14);
      pillars.push(p);
    }
    return pillars;
  }),
};

function bboxArea(ring) {
  const b = bboxOf(ring);
  return (b.maxX - b.minX) * (b.maxZ - b.minZ);
}

export function buildLandmarks(city) {
  const group = new THREE.Group();
  const byId = new Map();
  for (const b of city.buildings) {
    if (!b.landmark) continue;
    if (!byId.has(b.landmark)) byId.set(b.landmark, []);
    byId.get(b.landmark).push(b.footprint);
  }
  for (const id of Object.keys(BUILDERS)) {
    let rings = byId.get(id);
    let x, z;
    if (rings) {
      const largest = rings.reduce((a, r) => (bboxArea(r) > bboxArea(a) ? r : a));
      [x, z] = centroid(largest);
    } else {
      console.warn(`landmark ${id} niet in city.json; fallback-positie gebruikt`);
      ({ x, z } = project(...FALLBACK[id]));
      const s = 10;
      rings = [[[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s], [x - s, z - s]]];
    }
    group.add(BUILDERS[id](rings, x, z));
  }
  return group;
}
