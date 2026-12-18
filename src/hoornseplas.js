/**
 * Hoornseplas (einde van de Paterswoldseweg-corridor): strandleven, zwemmers en bootjes (three-kant van
 * lib/paterswolde.js). Docs: docs/paterswolde.md.
 *
 * - `plas-handdoeken`: handdoeken op het zandstrand en de ligweide (InstancedMesh, kleur per instantie);
 * - `plas-parasols`: parasols bij een deel van de handdoeken;
 * - `plas-zwemmers`: hoofden die dobberen in de zwemzone (matrices per frame, alleen binnen 250 m);
 * - `plas-bootjes`: zeilbootjes en waterfietsen die rustig over de plas drijven.
 * Samen +4 draw calls. Drukte volgt maand, uur en regen (lib/paterswolde.js beachLife): 's winters en 's avonds
 * een leeg strand. Uit met ?plas=0.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { swimStep } from './lib/plantsoen.js';
import {
  PW_PLAS, PW_STRAND, PW_LIGWEIDE, PW_ZWEMZONE, beachLife, spotsIn, edgeDistance, insidePoly, hash01,
} from './lib/paterswolde.js';

const TOWEL_COLORS = ['#d8473d', '#2f6fb3', '#f0c419', '#3aa17e', '#f2f2ee', '#e57aa1', '#7b4fa0', '#f08a24', '#5bc0de'];
const PARASOL_COLORS = ['#e8503a', '#f4f1e8', '#2d6cc0', '#f2c230', '#3c9b6b'];
const SKIN = ['#e9c4a6', '#d7a785', '#b57a55', '#8a5a3c', '#f1d2bb', '#5e3d2a'];
const BOAT_COLORS = ['#f6f4ee', '#f6f4ee', '#e9e1cf', '#d24a3a', '#3a73b8', '#f2c94c'];

const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
function colorize(geo, rgb) {
  const n = geo.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(rgb, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Handdoek 1,8 × 0,9 m, 2 cm dik, voet op y = 0. */
function towelGeometry() {
  const g = plain(new THREE.BoxGeometry(0.9, 0.02, 1.8));
  g.translate(0, 0.01, 0);
  return colorize(g, [1, 1, 1]);
}

/** Parasol: paal 2,1 m + achthoekig doek (straal 1,1 m), licht schuin. */
function parasolGeometry() {
  const pole = colorize(plain(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 5)), [0.55, 0.55, 0.55]);
  pole.translate(0, 1.05, 0);
  const cloth = colorize(plain(new THREE.ConeGeometry(1.1, 0.45, 8, 1, true)), [1, 1, 1]);
  cloth.translate(0, 2.0, 0);
  const under = colorize(plain(new THREE.CircleGeometry(1.08, 8)), [0.8, 0.8, 0.8]);
  under.rotateX(Math.PI / 2); under.translate(0, 1.78, 0);
  const g = mergeGeometries([pole, cloth, under]);
  g.rotateZ(0.12);
  return g;
}

/** Zwemmer: hoofd (r 0,11) + schouders net boven water; y = 0 is het wateroppervlak. */
function swimmerGeometry() {
  const head = colorize(plain(new THREE.SphereGeometry(0.11, 8, 6)), [1, 1, 1]);
  head.scale(1, 1.15, 1); head.translate(0, 0.1, 0);
  const hair = colorize(plain(new THREE.SphereGeometry(0.115, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)), [0.25, 0.18, 0.12]);
  hair.translate(0, 0.13, 0.01);
  const shoulders = colorize(plain(new THREE.SphereGeometry(0.22, 8, 4)), [1, 1, 1]);
  shoulders.scale(1, 0.35, 0.55); shoulders.translate(0, -0.03, 0.02);
  return mergeGeometries([head, hair, shoulders]);
}

/** Bootje ~3,6 m: romp, mast en driehoekig zeil (vooruit = −z). Waterfiets: `sail = false`. */
function boatGeometry() {
  const hull = colorize(plain(new THREE.BoxGeometry(1.3, 0.45, 3.6)), [1, 1, 1]);
  const p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) { // spitse boeg (−z), smallere bodem
    const z = p.getZ(i), y = p.getY(i);
    const bow = z < 0 ? 1 - Math.min(1, (-z) / 1.8) * 0.85 : 1;
    p.setX(i, p.getX(i) * bow * (y < 0 ? 0.7 : 1));
  }
  hull.computeVertexNormals();
  hull.translate(0, 0.1, 0);
  const deck = colorize(plain(new THREE.BoxGeometry(1.0, 0.04, 2.2)), [0.62, 0.48, 0.32]);
  deck.translate(0, 0.33, 0.5);
  const mast = colorize(plain(new THREE.CylinderGeometry(0.03, 0.04, 4.2, 5)), [0.75, 0.75, 0.75]);
  mast.translate(0, 2.4, -0.4);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.6, -0.35, 0, 4.4, -0.38, 0, 0.6, 1.5, 0, 0.6, -0.35, 0, 0.6, 1.5, 0, 4.4, -0.38], 3));
  sail.computeVertexNormals();
  colorize(sail, [1, 1, 1]);
  return mergeGeometries([hull, deck, mast, sail]);
}

function instanced(name, geo, list, { castShadow = false, side = THREE.FrontSide } = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.name = name;
  mesh.count = list.length;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.userData.noLift = true; // staat al op surfaceY / het waterpeil
  return mesh;
}

/**
 * @param {object} city
 * @returns {{group: THREE.Group, update(dt: number, camera: THREE.Camera, state: {month: number, hours: number, rain?: number}): void, stats: object}}
 */
export function buildHoornseplas(city) {
  const group = new THREE.Group();
  group.name = 'hoornseplas';
  const stats = {};
  const plas = (city.water ?? []).filter((w) => w.plas && w.polygon).map((w) => w.polygon);
  if (!plas.length) return { group, update() {}, stats: { plas: 0 } };
  const level = createWaterLevel(city.quayDrop);
  const wet = (x, z) => insidePoly(x, z, PW_PLAS) || plas.some((p) => insidePoly(x, z, p));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const put = (mesh, i, x, y, z, rot, sc = 1) => { q.setFromAxisAngle(up, rot); mesh.setMatrixAt(i, m.compose(pv.set(x, y, z), q, s.set(sc, sc, sc))); };

  // --- strand: handdoeken (zand dichter dan ligweide), een derde met parasol; volgorde op k → drukte = mesh.count
  const towels = [
    ...spotsIn(PW_STRAND, 4, (x, z) => !wet(x, z) && edgeDistance(x, z, PW_PLAS) > 2.5, 11),
    ...spotsIn(PW_LIGWEIDE, 7, (x, z) => !wet(x, z) && edgeDistance(x, z, PW_LIGWEIDE) > 2, 12),
  ].sort((a, b) => a.k - b.k);
  const towelMesh = instanced('plas-handdoeken', towelGeometry(), towels);
  towels.forEach((t, i) => {
    put(towelMesh, i, t.x, surfaceY(t.x, t.z) + 0.005, t.z, t.r * Math.PI);
    towelMesh.setColorAt(i, c.set(TOWEL_COLORS[Math.floor(hash01(t.x, t.z, 21) * TOWEL_COLORS.length)]));
  });
  const parasols = towels.map((t, i) => ({ ...t, i })).filter((t) => t.r < 0.33);
  const parasolMesh = instanced('plas-parasols', parasolGeometry(), parasols, { castShadow: true, side: THREE.DoubleSide });
  parasols.forEach((t, j) => {
    const a = t.r * Math.PI + Math.PI / 2;
    put(parasolMesh, j, t.x + Math.cos(a) * 0.9, surfaceY(t.x, t.z), t.z + Math.sin(a) * 0.9, hash01(t.z, t.x, 22) * 6.283);
    parasolMesh.setColorAt(j, c.set(PARASOL_COLORS[Math.floor(hash01(t.x, t.z, 23) * PARASOL_COLORS.length)]));
  });

  // --- zwemmers in de zwemzone (≥ 3 m uit de oever), drijven rond een vast punt
  const swimmers = spotsIn(PW_ZWEMZONE, 9, (x, z) => wet(x, z) && edgeDistance(x, z, PW_PLAS) > 3, 31).sort((a, b) => a.k - b.k)
    .map((p) => ({ ...p, ph: p.r * 6.283, rad: 0.6 + 1.6 * hash01(p.x, p.z, 32) }));
  const swimMesh = instanced('plas-zwemmers', swimmerGeometry(), swimmers);
  swimmers.forEach((p, i) => swimMesh.setColorAt(i, c.set(SKIN[Math.floor(hash01(p.x, p.z, 33) * SKIN.length)])));
  swimMesh.frustumCulled = false;

  // --- bootjes: midden op de plas, buiten de zwemzone
  let seed = 4242;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const boats = spotsIn(PW_PLAS, 45, (x, z) => edgeDistance(x, z, PW_PLAS) > 30 && edgeDistance(x, z, PW_ZWEMZONE) > 20 && !insidePoly(x, z, PW_ZWEMZONE), 41)
    .slice(0, 8).map((p) => ({ ...p, s: { x: p.x, z: p.z, h: p.r * 6.283, v: 0.5 }, heel: (hash01(p.x, p.z, 42) - 0.5) * 0.25 }));
  const boatMesh = instanced('plas-bootjes', boatGeometry(), boats, { castShadow: true, side: THREE.DoubleSide });
  boats.forEach((b, i) => boatMesh.setColorAt(i, c.set(BOAT_COLORS[i % BOAT_COLORS.length])));
  boatMesh.frustumCulled = false;

  for (const mesh of [towelMesh, parasolMesh, swimMesh, boatMesh]) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  Object.assign(stats, { plas: plas.length, handdoeken: towels.length, parasols: parasols.length, zwemmers: swimmers.length, bootjes: boats.length });

  let t = 0, lastPeople = -1, lastBoats = -1;
  const eu = new THREE.Euler();
  const [cx0, cz0] = [-980, 4700];
  /** Zwemmers en bootjes op hun plek (step = 0: alleen neerzetten, bij het laden). */
  function animate(step) {
    for (let i = 0; i < swimMesh.count; i++) {
      const p = swimmers[i];
      const a = t * 0.12 + p.ph;
      const x = p.x + Math.cos(a) * p.rad, z = p.z + Math.sin(a) * p.rad;
      put(swimMesh, i, x, level(x, z) - 0.06 + Math.sin(t * 1.9 + p.ph) * 0.03, z, -a);
    }
    swimMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < boatMesh.count; i++) {
      const b = boats[i];
      b.s = swimStep(b.s, PW_PLAS, step, rnd, { speed: 0.9, ahead: 14 });
      if (edgeDistance(b.s.x, b.s.z, PW_ZWEMZONE) < 12 || insidePoly(b.s.x, b.s.z, PW_ZWEMZONE)) b.s.h += 0.8 * step; // weg van de zwemmers
      q.setFromEuler(eu.set(Math.sin(t * 0.8 + i) * 0.03, -b.s.h, b.heel + Math.sin(t * 0.6 + i * 2) * 0.04, 'YXZ'));
      boatMesh.setMatrixAt(i, m.compose(pv.set(b.s.x, level(b.s.x, b.s.z) - 0.18, b.s.z), q, s.set(1, 1, 1)));
    }
    boatMesh.instanceMatrix.needsUpdate = true;
  }
  animate(0);

  function update(dt, camera, { month = 7, hours = 14, rain = 0 } = {}) {
    t += dt;
    const life = beachLife(month, hours, rain);
    const nPeople = Math.round(life.people * 50) / 50, nBoats = Math.round(life.boats * 8) / 8;
    if (nPeople !== lastPeople) {
      lastPeople = nPeople;
      towelMesh.count = Math.floor(towels.length * nPeople);
      const shown = towelMesh.count;
      parasolMesh.count = parasols.filter((p) => p.i < shown).length; // parasols staan in dezelfde k-volgorde
      swimMesh.count = Math.floor(swimmers.length * nPeople * 0.6);
    }
    if (nBoats !== lastBoats) { lastBoats = nBoats; boatMesh.count = Math.floor(boats.length * nBoats); }
    if (!camera) return;
    const d = Math.hypot(camera.position.x - cx0, camera.position.z - cz0);
    if (d > 700) return; // ver weg: niemand ziet het bewegen
    animate(Math.min(0.1, dt));
  }
  globalThis.__plas = stats;
  return { group, update, stats };
}

/** ?plas=0 = geen strandleven/bootjes (A/B); het water en de oever blijven. */
export function plasEnabled(search = '') {
  return new URLSearchParams(search).get('plas') !== '0';
}
