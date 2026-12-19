/**
 * Noorderplantsoen: beplanting en leven (three-kant van lib/plantsoen.js). Docs: docs/panden/noorderplantsoen.md.
 *
 * - `plantsoen-groen` + `plantsoen-gras` (ronde 3, src/plantsoenGroen.js): struiken, hagen, borders, rozen, ondergroei,
 *   oeverplanten en strooisel als bladkaarten, plus grassprieten rond de camera;
 * - `plantsoen-riet`: rietkragen langs vijver en Plantsoengracht;
 * - `plantsoen-vogels`: eenden en twee zwanen die rondzwemmen (matrices per frame, binnen 150 m).
 * Samen +4 draw calls (groen, gras, riet, vogels). Alles staat op surfaceY (glooiend maaiveld) en krijgt `noLift`. Uit met ?plantsoen=0.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { centroid, pointInPolygon } from './lib/polygon.js';
import {
  PARK_POLY, plantingOf, reedAlong, swimStep, hash2, isParkWater, parkGrassBank,
} from './lib/plantsoen.js';
import { createSite, festivalInputs, archesFor, VIJVER_HINT } from './lib/festival.js';
import { parkLanterns, desireLines, paviljoenTerrace, loopAround, lawnSpots } from './lib/plantsoenDecor.js';
import { buildParkObjects } from './festival.js';
import { createParkLife } from './plantsoenLife.js';
import { buildParkGroen } from './plantsoenGroen.js';
import { layerMaterial } from './layers.js';

/** BAG-id van het Paviljoen (Kiosk, 1930): terras op het BGT-erf ernaast. */
const PAVILJOEN_BAG = '0014100010959647';

const MAX = { riet: 1600 };

function colorize(geo, fn) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.set(fn(pos.getX(i), pos.getY(i), pos.getZ(i)), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const withFlower = (geo, v) => { geo.setAttribute('aFlower', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(v), 1)); return geo; };
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };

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
  const stats = { riet: 0, vogels: 0 };

  // struiken, borders, ondergroei en gras: ronde 3 (src/plantsoenGroen.js), in buildRound2 (na de rozentuin)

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
  // Verre beplanting weg (perf-ronde): het riet (InstancedMesh met één bol om het hele park) werd overal in de stad
  // getekend zodra het park in beeld was, ook in de waterspiegeling. Voorbij PLANT_FAR m van de rand van zijn bol is
  // het kleiner dan een pixel. (Struiken en borders: eigen LOD per plant in src/plantsoenGroen.js.)
  const PLANT_FAR = 450;
  const plants = group.children.filter((o) => o.isInstancedMesh && o !== birdMesh && o.boundingSphere);
  let plantTick = 0;
  function update(dt, camera) {
    if (camera && (plantTick++ & 15) === 0) {
      for (const o of plants) {
        const far = o.boundingSphere.distanceToPoint(camera.position) > PLANT_FAR;
        if (o.visible === far) o.visible = !far;
      }
    }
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
  // --- ronde 2: lantaarns, terras, rozen, olifantenpaadjes, festival, leven ---
  const extra = buildRound2(city, group, stats);

  globalThis.__plantsoen = stats;
  return {
    group, stats, collisionPolygons: extra.collisionPolygons, lightMaterial: extra.lightMaterial, lightOn: extra.lightOn,
    fall: extra.fall, // omrijdbare set (step/reset/tidy) voor main.js softSets
    update(dt, camera, hours = 12, opts = {}) { update(dt, camera); extra.update(dt, camera, hours, opts); },
  };
}

/** Strook (breedte w) langs polyline pts op het maaiveld, om de ~1 m gesampeld; uv.x = dwars (0..1). */
function stripGeometry(lines, w) {
  const pos = [], uv = [];
  for (const pts of lines) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2, n = Math.max(1, Math.ceil(L));
      for (let k = 0; k < n; k++) {
        const p = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
        const [x0, z0] = p(k / n), [x1, z1] = p((k + 1) / n);
        const v = (x, z, u) => { pos.push(x, surfaceY(x, z) + 0.025, z); uv.push(u, 0.5); };
        v(x0 - nx, z0 - nz, 0); v(x0 + nx, z0 + nz, 1); v(x1 + nx, z1 + nz, 1);
        v(x0 - nx, z0 - nz, 0); v(x1 + nx, z1 + nz, 1); v(x1 - nx, z1 - nz, 0);
      }
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Zachte band (alfa 0 aan de randen, rafelig) voor uitgesleten gras. */
function wornTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) {
    const e = Math.sin(Math.PI * (x + 0.5) / 64), n = hash2(x, y, 3);
    const a = Math.max(0, Math.min(1, (e - 0.25 - 0.35 * n) * 2.2));
    g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.fillRect(x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function buildRound2(city, group, stats) {
  const roads = city.roads ?? [];
  const inputs = festivalInputs(city, { park: PARK_POLY, isParkWater, plantingOf, radius: 640 });
  const site = createSite(inputs);
  const lamps = (city.props ?? []).filter((p) => p.kind === 'lamp');
  const lanterns = parkLanterns(site, inputs.roads, lamps, { park: PARK_POLY });
  // terras bij het Paviljoen op het BGT-erf
  const pav = (city.buildings ?? []).find((b) => String(b.id) === PAVILJOEN_BAG);
  const yards = (city.ground ?? []).filter((it) => it.cls === 'erf' && it.rings?.[0] && pav && it.rings[0].some((p) => Math.hypot(p[0] - pav.footprint[0][0], p[1] - pav.footprint[0][1]) < 40)).map((it) => it.rings[0]);
  const terrace = pav ? paviljoenTerrace(pav.footprint, yards, site) : [];
  const plan = city.festivalPlan ?? null;
  const arches = plan ? archesFor(plan, inputs.roads) : [];
  // rozentuin (geschat): buxusrand om de formele perken rond de vijver en het rozenperk, met stamrozen erin
  const roseBeds = (city.ground ?? []).filter((it) => { const k = plantingOf(it); const r = it.rings?.[0]; return r && (k === 'rozen' || (k === 'bloemen' && Math.hypot(centroid(r)[0] - VIJVER_HINT[0], centroid(r)[1] - VIJVER_HINT[1]) < 90)); });
  const rose = roseGardenPlan(roseBeds.map((it) => it.rings[0]), site);
  stats.rozentuin = rose.count;
  const objects = buildParkObjects(city, { plan, lanterns, terrace, arches, statics: [] });
  group.add(objects.group);
  Object.assign(stats, { lantaarns: lanterns.length, terras: terrace.length, festival: objects.stats });

  // ronde 3: struiken, hagen, borders, rozen, ondergroei, oever, strooisel (één BatchedMesh) + gras dichtbij
  const groen = buildParkGroen(city, { park: PARK_POLY, plantingOf, isParkWater, grassBank: parkGrassBank, buxus: rose.buxus, stamrozen: rose.stamrozen });
  group.add(groen.group);
  stats.groen = groen.stats;

  // olifantenpaadjes + vertrapt gras onder het festival (één mesh, +1 draw call)
  const lines = desireLines(site, inputs.roads, { park: PARK_POLY }).map(([ax, az, bx, bz]) => [[ax, az], [bx, bz]]);
  const trampled = [];
  if (plan) {
    for (const t of plan.tables) { const c = Math.cos(t.rot), s = Math.sin(t.rot); trampled.push([[t.x - c * 3.2, t.z + s * 3.2], [t.x + c * 3.2, t.z - s * 3.2]]); }
    for (const st of plan.stalls) { const fx = Math.sin(st.rot), fz = Math.cos(st.rot), c = Math.cos(st.rot), s = Math.sin(st.rot), d = 2.6; trampled.push([[st.x + fx * d - c * 2, st.z + fz * d + s * 2], [st.x + fx * d + c * 2, st.z + fz * d - s * 2]]); }
  }
  const tex = wornTexture();
  const mk = (ls, w, color, name) => {
    const g = ls.length && tex ? stripGeometry(ls, w) : null;
    return g ? { g, color, name } : null;
  };
  const strips = [mk(lines, 1.0, '#8a7a5a', 'paadjes'), mk(trampled, 3.6, '#7f7a52', 'vertrapt')].filter(Boolean);
  if (strips.length) {
    const g = mergeGeometries(strips.map((s) => { const c = new THREE.Color(s.color), n = s.g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3); s.g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return s.g; }));
    const m = new THREE.Mesh(g, layerMaterial(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false }), 'MARKING', 1));
    m.name = 'plantsoen-paadjes';
    m.receiveShadow = true; m.renderOrder = 1; m.userData.noLift = true;
    group.add(m);
  }
  stats.paadjes = lines.length;

  // leven: festivalpubliek, joggers en wandelaars, groepjes op de gazons
  const vijver = plan?.vijver ?? inputs.water.find((w) => Math.hypot(centroid(w)[0] - VIJVER_HINT[0], centroid(w)[1] - VIJVER_HINT[1]) < 80);
  const loop = vijver ? loopAround(site, vijver) : [];
  const spots = lawnSpots(site, PARK_POLY, 26);
  const paths = inputs.roads.filter((r) => (r.kind === 'footway' || r.kind === 'cycleway') && r.points.length >= 2 && r.points.every((p) => pointInPolygon(p, PARK_POLY)) && r.points.length < 60).map((r) => r.points);
  const bridgeY = plan?.bridge ? surfaceY(plan.bridge.a[0], plan.bridge.a[1]) + 0.08 : null;
  const life = createParkLife({ plan, loop, spots, paths, bridgeY });
  stats.leven = life.stats;
  const [cx, cz] = plan?.center ?? VIJVER_HINT;
  return {
    collisionPolygons: [...objects.collisionPolygons, ...groen.collisionPolygons], lightMaterial: objects.lightMaterial, lightOn: objects.lightOn, fall: objects.fall,
    update(dt, camera, hours, opts) { objects.update(); life.update(dt, hours, camera, cx, cz); groen.update(dt, camera, opts); },
  };
}

/**
 * Rozentuin (geschat): buxusrandjes 0,2 m binnen de perkranden en stamrozen om de 2,6 m in de perken.
 * Getekend als haag/stamroos in src/plantsoenGroen.js. → {buxus: [{a, b}], stamrozen: [{x, z}], count}
 */
function roseGardenPlan(rings, site) {
  const buxus = [], stamrozen = [];
  for (const ring of rings) {
    const [cx, cz] = centroid(ring);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.3) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ix = cx - mx, iz = cz - mz, il = Math.hypot(ix, iz) || 1;
      const ox = ix / il * 0.2, oz = iz / il * 0.2;
      if (site.pathDist(mx + ox, mz + oz) < 0.1) continue;
      buxus.push({ a: [a[0] + ox, a[1] + oz], b: [b[0] + ox, b[1] + oz] });
    }
    let a = Infinity, b2 = Infinity, c = -Infinity, d = -Infinity;
    for (const [x, z] of ring) { a = Math.min(a, x); c = Math.max(c, x); b2 = Math.min(b2, z); d = Math.max(d, z); }
    for (let x = Math.floor(a / 2.6) * 2.6 + 1.3; x <= c; x += 2.6) for (let z = Math.floor(b2 / 2.6) * 2.6 + 1.3; z <= d; z += 2.6) {
      if (!pointInPolygon([x, z], ring) || site.pathDist(x, z) < 0.6) continue;
      let edge = Infinity;
      for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; const dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / l2)); edge = Math.min(edge, Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z)); }
      if (edge < 0.7) continue;
      stamrozen.push({ x, z });
    }
  }
  return { buxus, stamrozen, count: stamrozen.length };
}
