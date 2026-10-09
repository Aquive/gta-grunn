import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bboxOf, pointInPolygon } from './lib/polygon.js';

export const STALL_W = 3;
export const STALL_D = 1.2;
const STALL_COLORS = ['#d23a2f', '#2f5fb8', '#2f9a4a', '#e8892a'];

/** Deterministische pseudo-random in [0,1) op basis van index. */
export function hash01(i) {
  let h = Math.imul(i + 1, 2654435761) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export function stallRect(x, z) {
  const hw = STALL_W / 2, hd = STALL_D / 2;
  return [[x - hw, z - hd], [x + hw, z - hd], [x + hw, z + hd], [x - hw, z + hd], [x - hw, z - hd]];
}

/** Rasterposities (pitch m) waar een volledige kraam in de polygoon past; occupancy = bezettingsgraad. */
export function stallGrid(polygon, { pitch = 4, occupancy = 0.7, zMax = Infinity } = {}) {
  const b = bboxOf(polygon);
  const out = [];
  let i = 0;
  for (let z = Math.ceil(b.minZ / pitch) * pitch; z <= Math.min(b.maxZ, zMax); z += pitch) {
    for (let x = Math.ceil(b.minX / pitch) * pitch; x <= b.maxX; x += pitch) {
      const rect = stallRect(x, z);
      if (!rect.every((c) => pointInPolygon(c, polygon))) continue;
      if (hash01(i++) < occupancy) out.push([x, z]);
    }
  }
  return out;
}

/** Zuidrand (grootste z binnen polygoon) op kolom x, of null. */
function southEdgeAt(polygon, x, b) {
  for (let z = b.maxZ; z >= b.minZ; z -= 0.5) if (pointInPolygon([x, z], polygon)) return z;
  return null;
}

/** Terraspunten: raster (pitch m) in een strook van `depth` m langs de zuidrand (+z); 1,5 m rand vrij. */
export function terraceSpots(polygon, { pitch = 3, depth = 8, margin = 1.5 } = {}) {
  const b = bboxOf(polygon);
  const out = [];
  for (let x = Math.ceil(b.minX / pitch) * pitch; x <= b.maxX; x += pitch) {
    const edge = southEdgeAt(polygon, x, b);
    if (edge === null) continue;
    for (let z = Math.ceil((edge - depth) / pitch) * pitch; z <= edge - margin; z += pitch) {
      if (pointInPolygon([x, z], polygon) && pointInPolygon([x, z + margin], polygon)) out.push([x, z]);
    }
  }
  return out;
}

function stripeTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#8a8a8a' : '#ffffff'; g.fillRect(i * 8, 0, 8, 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function instanced(geo, mat, matrices, colors) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(matrices.length, 1));
  m.count = matrices.length;
  matrices.forEach((mx, i) => { m.setMatrixAt(i, mx); if (colors) m.setColorAt(i, colors[i]); });
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

export function buildMarket(city) {
  const group = new THREE.Group();
  const collisionPolygons = [];
  const find = (name) => city.plazas.find((p) => p.name === name);
  const vis = find('Vismarkt'), gm = find('Grote Markt');

  const stalls = [];
  if (vis) stalls.push(...stallGrid(vis.polygon));
  if (gm) {
    const b = bboxOf(gm.polygon);
    stalls.push(...stallGrid(gm.polygon, { zMax: (b.minZ + b.maxZ) / 2 }));
  }
  for (const [x, z] of stalls) collisionPolygons.push(stallRect(x, z));

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1);
  const at = (x, y, z, rx = 0) => m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, 0, 0)), s).clone();

  const tableM = stalls.map(([x, z]) => at(x, 0.45, z));
  const roofM = [];
  const roofColors = [];
  stalls.forEach(([x, z], i) => {
    const col = new THREE.Color(STALL_COLORS[i % STALL_COLORS.length]);
    roofM.push(at(x, 2.35, z - 0.55, -0.35), at(x, 2.35, z + 0.55, 0.35));
    roofColors.push(col, col);
  });
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  group.add(instanced(new THREE.BoxGeometry(STALL_W, 0.9, STALL_D), std({ color: '#b08a5a' }), tableM));
  group.add(instanced(new THREE.BoxGeometry(3.2, 0.04, 1.4), std({ map: stripeTexture(), side: THREE.DoubleSide }), roofM, roofColors));

  const spots = gm ? terraceSpots(gm.polygon) : [];
  const poleM = spots.map(([x, z]) => at(x, 1.2, z));
  const coneM = spots.map(([x, z]) => at(x, 2.65, z));
  const tabM = spots.map(([x, z]) => at(x + 1.1, 0.375, z + 0.2));
  group.add(instanced(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), std({ color: '#6b6b6b' }), poleM));
  group.add(instanced(new THREE.ConeGeometry(1.6, 0.5, 8), std({ color: '#f1e6c8' }), coneM));
  group.add(instanced(new THREE.CylinderGeometry(0.4, 0.4, 0.75, 8), std({ color: '#3a3a3e' }), tabM));
  return { group, collisionPolygons, stalls, spots };
}
