/**
 * Noorderplantsoen: beplanting en leven (three-kant van lib/plantsoen.js). Docs: docs/panden/noorderplantsoen.md.
 *
 * - `plantsoen-struiken`: heesters + onderhout uit de BGT-vlakken in het park (InstancedMesh, schaduw);
 * - `plantsoen-bloemen`: de rozentuin (BGT struikrozen, bij de Kruissingel) en de vaste planten rond de grote vijver
 *   (BGT plantsoen/planten): groene pol met bloemen in de kleur van de instantie (attribuut aFlower);
 * - `plantsoen-riet`: rietkragen langs vijver en Plantsoengracht;
 * - `plantsoen-vogels`: eenden en twee zwanen die rondzwemmen (matrices per frame, binnen 150 m).
 * Samen +4 draw calls. Alles staat op surfaceY (glooiend maaiveld) en krijgt `noLift`. Uit met ?plantsoen=0.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { centroid, pointInPolygon } from './lib/polygon.js';
import {
  PARK_POLY, PLANTING, plantingOf, scatterInRings, reedAlong, swimStep, hash2, ROSE_COLORS, FLOWER_COLORS, isParkWater,
} from './lib/plantsoen.js';

const MAX = { struiken: 5200, bloemen: 3200, riet: 1600 };

function colorize(geo, fn) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.set(fn(pos.getX(i), pos.getY(i), pos.getZ(i)), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const withFlower = (geo, v) => { geo.setAttribute('aFlower', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(v), 1)); return geo; };
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };

/** Bobbelige struik (hoogte 1, straal ~0,6, voet op y = 0); donkerder onderaan. */
function bushGeometry() {
  const g = plain(new THREE.IcosahedronGeometry(0.6, 1));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.82 + 0.3 * hash2(Math.round(x * 50) / 50, Math.round(z * 50) / 50 + y, 5); // zelfde hoek = zelfde ruis (dicht)
    p.setXYZ(i, x * n, (Math.max(-0.1, y) + 0.1) * n * 1.25, z * n); // voet op y = 0, top ~1
  }
  // bolnormaal (zoals het boomblad, treeModels LEAF_SPHERE_NORMAL): zachte, ronde struik i.p.v. facetten
  const nrm = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) - 0.45, z = p.getZ(i), l = Math.hypot(x, y, z) || 1;
    nrm[i * 3] = x / l; nrm[i * 3 + 1] = y / l * 0.8 + 0.2; nrm[i * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return withFlower(colorize(g, (x, y) => { const k = 0.5 + 0.5 * Math.min(1, y / 0.9); return [k, k, k]; }), 0);
}

/** Lage pol met bloemen bovenop (bloemen: aFlower = 1 → instantiekleur, blad blijft groen). */
function flowerGeometry() {
  const leaf = withFlower(colorize(plain(new THREE.SphereGeometry(0.5, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2)), (x, y) => { const k = 0.6 + 0.4 * y * 2; return [0.2 * k, 0.4 * k, 0.14 * k]; }), 0);
  leaf.scale(1, 0.9, 1);
  const parts = [leaf];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.12 + 0.3 * ((i * 37) % 10) / 10;
    const b = plain(new THREE.IcosahedronGeometry(0.075, 0));
    b.translate(Math.cos(a) * r, 0.42 - r * 0.45 + 0.04, Math.sin(a) * r);
    parts.push(withFlower(colorize(b, () => [1, 1, 1]), 1));
  }
  return mergeGeometries(parts);
}

/** Rietpol: 9 smalle bladen (dubbelzijdig), groen met strokleurige toppen, plus 2 lisdoddes. Hoogte 1. */
function reedGeometry() {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.3, lean = 0.08 + 0.1 * ((i * 7) % 3), h = 0.75 + 0.25 * ((i * 5) % 4) / 3, w = 0.035;
    const ox = Math.cos(a) * 0.12, oz = Math.sin(a) * 0.12, tx = ox + Math.cos(a) * lean, tz = oz + Math.sin(a) * lean;
    const g = new THREE.BufferGeometry();
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    g.setAttribute('position', new THREE.Float32BufferAttribute([ox - px, 0, oz - pz, ox + px, 0, oz + pz, tx, h, tz], 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute([0.3, 0.42, 0.18, 0.3, 0.42, 0.18, 0.72, 0.68, 0.42], 3));
    g.computeVertexNormals();
    parts.push(withFlower(g, 0));
  }
  for (let i = 0; i < 2; i++) {
    const c = plain(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 5)); c.translate(-0.05 + i * 0.12, 0.92 + i * 0.05, 0.03);
    parts.push(withFlower(colorize(c, () => [0.36, 0.22, 0.12]), 0));
  }
  return mergeGeometries(parts);
}

/** Watervogel (lengte ~0,6 m bij schaal 1): lijf + hals + kop, lijf in de instantiekleur, snavel oranje. Kop naar −z. */
function birdGeometry() {
  const body = plain(new THREE.SphereGeometry(0.3, 8, 5)); body.scale(0.62, 0.42, 1); body.translate(0, 0.02, 0.02);
  const neck = plain(new THREE.CylinderGeometry(0.045, 0.06, 0.26, 6)); neck.rotateX(-0.25); neck.translate(0, 0.2, -0.2);
  const head = plain(new THREE.SphereGeometry(0.08, 7, 5)); head.translate(0, 0.34, -0.25);
  const beak = plain(new THREE.ConeGeometry(0.03, 0.1, 5)); beak.rotateX(-Math.PI / 2); beak.translate(0, 0.33, -0.36);
  return mergeGeometries([
    withFlower(colorize(body, () => [1, 1, 1]), 1), withFlower(colorize(neck, () => [1, 1, 1]), 1),
    withFlower(colorize(head, () => [1, 1, 1]), 1), withFlower(colorize(beak, () => [0.95, 0.55, 0.12]), 0),
  ]);
}

/** Lambert met vertexkleur; aFlower = 1 → instantiekleur, 0 → vertexkleur × (instantiekleur als blad-tint). */
function plantMaterial({ tintLeaves = true, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFlower;')
      .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
  vColor.rgb = mix(color.rgb * ${tintLeaves ? 'instanceColor.rgb' : 'vec3(1.0)'}, instanceColor.rgb, aFlower);
#endif`);
  };
  m.customProgramCacheKey = () => `plantsoen-${tintLeaves ? 1 : 0}`;
  return m;
}

function instanced(name, geo, mat, list, place, { castShadow = false } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.name = name;
  mesh.count = list.length;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  list.forEach((it, i) => {
    const o = place(it);
    q.setFromAxisAngle(up, o.rot ?? 0);
    m.compose(p.set(o.x, o.y, o.z), q, s.set(o.sx, o.sy, o.sz ?? o.sx));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(o.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.userData.noLift = true; // staat al op surfaceY (terrain.js liftStatic slaat hem over)
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * @returns {{group: THREE.Group, update(dt, camera): void, stats: object}}
 */
export function buildPlantsoen(city) {
  const group = new THREE.Group();
  group.name = 'noorderplantsoen';
  const stats = { struiken: 0, rozen: 0, bloemen: 0, riet: 0, vogels: 0 };
  const inPark = (ring) => ring?.length > 2 && pointInPolygon(centroid(ring), PARK_POLY);

  // --- beplanting uit de BGT ---
  const bushes = [], flowers = [];
  for (const it of city.ground ?? []) {
    const kind = plantingOf(it);
    if (!kind || !inPark(it.rings?.[0])) continue;
    const cfg = PLANTING[kind];
    for (const [x, z, r] of scatterInRings(it.rings, cfg.cell, cfg.keep, kind.length)) {
      const size = cfg.size[0] + (cfg.size[1] - cfg.size[0]) * r;
      if (kind === 'struiken' || kind === 'onderhout') bushes.push({ x, z, r, size, kind });
      else flowers.push({ x, z, r, size, kind });
    }
  }
  const greens = ['#2f5a24', '#3a6a2b', '#2a5020', '#44702f', '#355e28', '#3f5f2a'];
  const bushList = bushes.slice(0, MAX.struiken);
  if (bushList.length) {
    group.add(instanced('plantsoen-struiken', bushGeometry(), plantMaterial(), bushList, (b) => ({
      x: b.x, z: b.z, y: surfaceY(b.x, b.z) - 0.15, rot: b.r * 6.283, sx: b.size * (0.9 + 0.35 * hash2(b.x, b.z, 9)), sy: b.size, sz: b.size * (0.85 + 0.3 * hash2(b.x, b.z, 10)),
      color: greens[Math.floor(hash2(b.x, b.z, 11) * greens.length)],
    }), { castShadow: true }));
  }
  const flowerList = flowers.slice(0, MAX.bloemen);
  if (flowerList.length) {
    group.add(instanced('plantsoen-bloemen', flowerGeometry(), plantMaterial({ tintLeaves: false }), flowerList, (f) => {
      const pal = f.kind === 'rozen' ? ROSE_COLORS : FLOWER_COLORS;
      // rozen in perken van één kleur (blokken van ~4 m), vaste planten gemengd
      const k = f.kind === 'rozen' ? hash2(Math.floor(f.x / 4) * 4, Math.floor(f.z / 4) * 4, 12) : hash2(f.x, f.z, 12);
      return { x: f.x, z: f.z, y: surfaceY(f.x, f.z) - 0.03, rot: f.r * 6.283, sx: f.size, sy: f.size * (f.kind === 'rozen' ? 1.15 : 0.8), color: pal[Math.floor(k * pal.length)] };
    }));
  }
  stats.struiken = bushList.length;
  stats.rozen = flowerList.filter((f) => f.kind === 'rozen').length;
  stats.bloemen = flowerList.length - stats.rozen;

  // --- riet en watervogels op de parkwateren ---
  const waters = (city.water ?? []).filter((w) => w.polygon && !w.plas && (w.park || isParkWater(w.polygon))).map((w) => w.polygon);
  const level = createWaterLevel(city.quayDrop);
  const reeds = reedAlong(waters).slice(0, MAX.riet);
  if (reeds.length) {
    group.add(instanced('plantsoen-riet', reedGeometry(), plantMaterial({ side: THREE.DoubleSide }), reeds, ([x, z, r]) => ({
      x, z, y: level(x, z) - 0.15, rot: r * 6.283, sx: 0.9 + 0.5 * r, sy: 1.3 + 0.9 * hash2(x, z, 13), color: r < 0.15 ? '#c9c08a' : '#ffffff',
    })));
  }
  stats.riet = reeds.length;

  const birds = [];
  let seed = 12345;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  waters.forEach((poly, wi) => {
    const [cx, cz] = centroid(poly);
    const area = Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    const n = Math.min(10, Math.max(3, Math.round(area / 250)));
    for (let i = 0; i < n + (wi === 0 ? 2 : 0); i++) {
      let x = cx, z = cz;
      for (let t = 0; t < 30; t++) { // startpunt in het water
        const px = cx + (rnd() - 0.5) * 40, pz = cz + (rnd() - 0.5) * 40;
        if (pointInPolygon([px, pz], poly)) { x = px; z = pz; break; }
      }
      if (!pointInPolygon([x, z], poly)) continue;
      const swan = wi === 0 && i >= n; // twee zwanen op de grootste vijver
      const duck = ['#7a6248', '#8a7258', '#6e5a44', '#5d6b4a'][i % 4];
      birds.push({ poly, s: { x, z, h: rnd() * 6.283, v: 0.2 }, scale: swan ? 1.9 : 1, color: swan ? '#f4f2ec' : duck, phase: rnd() * 6 });
    }
  });
  let birdMesh = null;
  if (birds.length) {
    birdMesh = instanced('plantsoen-vogels', birdGeometry(), plantMaterial(), birds, (b) => ({ x: b.s.x, z: b.s.z, y: level(b.s.x, b.s.z), rot: -b.s.h, sx: b.scale, sy: b.scale, color: b.color }));
    birdMesh.frustumCulled = false;
    group.add(birdMesh);
  }
  stats.vogels = birds.length;

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let t = 0;
  function update(dt, camera) {
    if (!birdMesh || !camera) return;
    t += dt;
    const cx = camera.position.x, cz = camera.position.z;
    // alleen zwemmen als de camera in de buurt is (anders stil: niemand ziet het)
    if ((cx < -1000 || cx > -250 || cz < -1050 || cz > 120)) return;
    const step = Math.min(0.1, dt);
    birds.forEach((b, i) => {
      b.s = swimStep(b.s, b.poly, step, rnd);
      const bob = Math.sin(t * 1.7 + b.phase) * 0.015;
      q.setFromAxisAngle(up, -b.s.h);
      m.compose(pv.set(b.s.x, level(b.s.x, b.s.z) + bob - 0.06 * b.scale, b.s.z), q, sv.set(b.scale, b.scale, b.scale));
      birdMesh.setMatrixAt(i, m);
    });
    birdMesh.instanceMatrix.needsUpdate = true;
  }
  globalThis.__plantsoen = stats;
  return { group, update, stats };
}
