import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { layerMaterial, BALLAST } from './layers.js';
import { groundY as surfaceY } from './lib/surface.js';
import { barrierParts, shrubScatter, ribbon } from './lib/countryside.js';
import { hash2 } from './lib/grassNoise.js';

/**
 * Platteland per uitbreidingstegel (city.rural, lib/countryside.js): sloten, hekken/schrikdraad/heggen en struiken.
 * Per tegel hoogstens 3 draw calls (sloten, één instanced kubus voor alle hek-/haagdelen, één instanced struik) in de
 * tegelgroep van world.js, dus alleen zichtbaar als die tegel in detail getekend wordt; in de binnenstad 0 calls.
 * Geen botsing: sloten zijn smal en ondiep, hekken staan buiten de rijbaan.
 */
const COLORS = { wood: '#6b5640', post: '#7a6a55', tape: '#f1f0e8', hedge: '#3f5e2c' };
const WATER = '#3f5a60', BANK = '#55693a';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

function ditchMesh(items) {
  const pos = [], col = [];
  const w = new THREE.Color(WATER), b = new THREE.Color(BANK);
  const push = (tris, c) => { for (let i = 0; i < tris.length; i += 3) { pos.push(tris[i], tris[i + 1], tris[i + 2]); col.push(c.r, c.g, c.b); } };
  for (const it of items) {
    const hw = (it.width ?? 2.2) / 2;
    push(ribbon(it.points, -hw - 0.9, -hw, BALLAST, 0.4), b); // oevers: ruige, donkere rand
    push(ribbon(it.points, hw, hw + 0.9, BALLAST, 0.4), b);
    push(ribbon(it.points, -hw, hw, BALLAST, hw), w);
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, layerMaterial(new THREE.MeshLambertMaterial({ vertexColors: true }), 'BALLAST'));
  m.receiveShadow = true;
  m.name = 'sloten';
  return m;
}

function instancedWithBounds(geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function barrierMesh(items) {
  const parts = barrierParts(items);
  if (!parts.length) return null;
  const m = instancedWithBounds(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), parts.length);
  const c = new THREE.Color();
  parts.forEach((p, i) => {
    Q.setFromAxisAngle(Y, p.rot);
    m.setMatrixAt(i, M.compose(V.set(p.x, surfaceY(p.x, p.z) + p.y, p.z), Q, S.set(p.sx, p.sy, p.sz)));
    m.setColorAt(i, c.set(COLORS[p.color]).multiplyScalar(0.9 + 0.2 * hash2(Math.round(p.x * 3), Math.round(p.z * 3), 9)));
  });
  m.computeBoundingSphere();
  m.name = 'hekken';
  return m;
}

/** Struikgeometrie: twee afgeplatte, gejitterde bollen, donkerder onderin (vertexkleur). */
function shrubGeometry() {
  const a = new THREE.IcosahedronGeometry(1, 1).scale(1, 0.75, 1).translate(0, 0.6, 0);
  const b = new THREE.IcosahedronGeometry(0.7, 1).scale(1, 0.8, 1).translate(0.45, 0.45, 0.3);
  const g = mergeGeometries([a, b]);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const j = 1 + 0.1 * (hash2(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9), Math.round(p.getY(i) * 9)) - 0.5);
    p.setXYZ(i, p.getX(i) * j, p.getY(i) * j, p.getZ(i) * j);
    const s = 0.7 + 0.35 * Math.min(1, p.getY(i) / 1.2);
    col.set([s, s, s], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function shrubMesh(items) {
  const shrubs = shrubScatter(items.filter((it) => it.type === 'scrub').map((it) => it.polygon));
  // losse struiken langs heggen/sloten: om de ~14 m, deterministisch
  for (const it of items) {
    if (it.type !== 'ditch') continue;
    const pts = it.points;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az);
      for (let s = 7; s < len; s += 14) {
        if (hash2(Math.round(ax + s), Math.round(az), 31) > 0.35) continue;
        const t = s / len, side = hash2(Math.round(ax), Math.round(az + s), 32) < 0.5 ? -1 : 1, off = side * ((it.width ?? 2.2) / 2 + 1.4);
        const nx = -(bz - az) / len, nz = (bx - ax) / len;
        shrubs.push({ x: ax + (bx - ax) * t + nx * off, z: az + (bz - az) * t + nz * off, s: 0.8 + 0.5 * hash2(i, Math.round(s), 33) });
      }
    }
  }
  if (!shrubs.length) return null;
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true });
  const m = instancedWithBounds(shrubGeometry(), mat, shrubs.length);
  const c = new THREE.Color();
  const tones = ['#4f6d32', '#5b7a38', '#46632c', '#62803f'];
  shrubs.forEach((p, i) => {
    Q.setFromAxisAngle(Y, hash2(Math.round(p.x * 7), Math.round(p.z * 7), 34) * Math.PI * 2);
    m.setMatrixAt(i, M.compose(V.set(p.x, surfaceY(p.x, p.z) - 0.1, p.z), Q, S.set(p.s, p.s * (0.8 + 0.4 * hash2(i, 3, 35)), p.s)));
    m.setColorAt(i, c.set(tones[Math.floor(hash2(i, 7, 36) * tones.length)]));
  });
  m.computeBoundingSphere();
  m.name = 'struiken';
  return m;
}

/**
 * Bouw het platteland in de tegelgroepen van de wereld (world.userData.tiles).
 * @returns {{counts: {ditches, barriers, shrubs}}}
 */
export function buildCountryside(city, world) {
  const tiles = world?.userData?.tiles ?? new Map();
  const byTile = new Map();
  for (const it of city.rural ?? []) {
    const k = it.tile ?? null;
    (byTile.get(k) ?? byTile.set(k, []).get(k)).push(it);
  }
  const counts = { ditches: 0, barriers: 0, shrubs: 0 };
  for (const [id, items] of byTile) {
    const target = (id && tiles.get(id)) || world;
    const g = new THREE.Group();
    g.name = `platteland-${id ?? 'kern'}`;
    const d = ditchMesh(items.filter((it) => it.type === 'ditch'));
    const b = barrierMesh(items.filter((it) => it.type === 'fence' || it.type === 'hedge'));
    const s = shrubMesh(items);
    for (const m of [d, b, s]) if (m) g.add(m);
    counts.ditches += items.filter((it) => it.type === 'ditch').length;
    counts.barriers += b?.count ?? 0;
    counts.shrubs += s?.count ?? 0;
    target.add(g);
  }
  return { counts };
}
