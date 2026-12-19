/**
 * Dieren & carillon, overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors):
 * `pigeons.ts`, `mallards.ts`, `butterflies.ts`/`butterflyMotion.ts`, `carillon.ts`, `organ.ts`/`organSound.ts`
 * (de pure beweging/klank staat letterlijk in src/lib/{pigeons,mallards,butterflyMotion,carillon,organ,organSound}.js).
 *
 * - Duiven: groepjes van drie op Grote Markt, Vismarkt, Waagplein, Ossenmarkt e.a.; ze lopen/pikken en vliegen weg als je
 *   dichtbij komt (te voet 4,5 m, in de auto 9 m), landen ~11 m verderop en komen terug als je weg bent.
 * - Eenden: gezinnen (twee volwassenen + vier kuikens, met kielzog) op drie stukken Diepenring. Het Noorderplantsoen
 *   houdt zijn eigen eenden en zwanen (src/plantsoen.js); die zijn niet dubbel gemaakt.
 * - Vlinders: vijf soorten (de canvas-tekening van leuven.site) bij de bloemperken in het Noorderplantsoen, apr–sep, overdag.
 * - Carillon van de Martinitoren op kwartier/half uur/uur (speltijd) en het orgel in de Martinikerk (voorspel, bij de kerk).
 *
 * Draw calls: +3 (één Batched mesh voor duiven, eenden en vlinderlijfjes; kielzogen; vlindervleugels). Uit met ?dieren=0.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { pointInPolygon, centroid } from './lib/polygon.js';
import { PARK_POLY, PLANTING, plantingOf, scatterInRings, hash2 } from './lib/plantsoen.js';
import { createBatchedMesh } from './instancedBatch.js';
import { scatter, pigeon, PIGEON_COATS } from './lib/pigeons.js';
import { createMallardFamily, canalLoop, waterCentreline, duckSize, WAKE_SAMPLES } from './lib/mallards.js';
import { butterflyPose } from './lib/butterflyMotion.js';
import { chimeFor } from './lib/carillon.js';
import { kiesDuivenPlekken, vlindersActief, DIEREN_AFSTAND, dichtstbij } from './lib/dieren.js';
import { carillonGain, CARILLON_RADIUS } from './lib/audioMath.js';
import { createDierenSound } from './dierenSound.js';

// ---------- geometrie (eigen vormen; leuven.site tekent ze met `livingObjects`/`streetModel`) ----------
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const paint = (geo, c) => {
  const g = plain(geo), col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const ball = (rx, ry, rz, x, y, z, c, seg = 8) => paint(new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)).scale(rx, ry, rz).translate(x, y, z), c);
function rod(a, b, r, c) { // cilinder tussen twee punten
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(r, r, len, 4, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, c);
}
const finish = (parts) => mergeGeometries(parts);

/** Duif (kop naar −z): lijf + staart; kop (met nek en snavel), vleugel (rechts, wijst naar +x), poot met teen. */
function pigeonGeos() {
  const body = finish([ball(0.056, 0.05, 0.15, 0, 0, 0.0, '#8e949c'), ball(0.04, 0.03, 0.05, 0, -0.012, -0.075, '#7d6f86'), paint(new THREE.BoxGeometry(0.07, 0.012, 0.1).translate(0, 0.004, 0.19), '#3d4047')]);
  const head = finish([ball(0.03, 0.03, 0.034, 0, 0, 0, '#7f8791'), ball(0.036, 0.03, 0.03, 0, -0.026, 0.03, '#4f7a6b'), paint(new THREE.ConeGeometry(0.009, 0.026, 5).rotateX(-Math.PI / 2).translate(0, -0.004, -0.044), '#26262a'), ball(0.0035, 0.0035, 0.0035, 0.022, 0.008, -0.016, '#e8903a', 4), ball(0.0035, 0.0035, 0.0035, -0.022, 0.008, -0.016, '#e8903a', 4)]);
  // vleugel: platte, taps toelopende veer-vorm in het xz-vlak; in rust langs het lijf, in de lucht opzij
  const outline = [[0, -0.03], [0.08, -0.034], [0.17, -0.02], [0.2, 0.01], [0.15, 0.045], [0.08, 0.075], [0, 0.07]];
  const pos = [], col = [], nor = [];
  const c0 = [0.06, 0.02], push = (p, k) => { pos.push(p[0], 0, p[1]); nor.push(0, 1, 0); const d = k; col.push(d, d, d * 1.03); };
  for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; push(c0, 0.62); push(a, 0.5 - 0.15 * (a[0] / 0.2)); push(b, 0.5 - 0.15 * (b[0] / 0.2)); }
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wing.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  wing.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const foot = finish([rod([0, 0, 0], [0, 0.085, 0], 0.005, '#c97a7a'), paint(new THREE.BoxGeometry(0.03, 0.004, 0.036).translate(0, 0.002, -0.012), '#c97a7a')]);
  return { body, head, wing, foot };
}

/** Eend (kop naar +z, gewicht ~0,5 m): lijf met staart en vleugelvlek; kop man (groen met witte ring) en vrouw (bruin). */
function duckGeos() {
  const body = finish([ball(0.1, 0.075, 0.26, 0, 0.04, 0, '#a9aeb2', 10), ball(0.085, 0.07, 0.1, 0, 0.05, 0.14, '#7a5038', 8), ball(0.07, 0.04, 0.09, 0, 0.07, -0.24, '#33343a', 6), paint(new THREE.ConeGeometry(0.04, 0.12, 5).rotateX(-Math.PI / 2).rotateX(0.5).translate(0, 0.1, -0.31), '#26272c'), ball(0.1, 0.02, 0.1, 0, 0.1, -0.02, '#4d6fb0', 6)]);
  const bill = (c) => paint(new THREE.BoxGeometry(0.05, 0.016, 0.07).translate(0, -0.012, 0.075), c);
  const headM = finish([ball(0.05, 0.05, 0.06, 0, 0, 0, '#1f6a3a'), bill('#d4c23c'), paint(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 10).translate(0, -0.052, 0), '#f1f1ea')]);
  const headF = finish([ball(0.05, 0.05, 0.06, 0, 0, 0, '#8c6a46'), bill('#d98c3a')]);
  return { body, headM, headF };
}

/** Lijfje van een vlinder (voorkant naar −z, voelsprieten, pootjes); letterlijk de maten van `butterflyBody` uit leuven.site. */
function butterflyBodyGeo() {
  const brown = '#392b29', bead = (x, y, z, r, c = brown, length = 1) => paint(new THREE.SphereGeometry(r, 6, 4).scale(1, 1, length).translate(x, y, z), c);
  const parts = [bead(0, 0, 0.014, 0.005, '#604835', 3.3), bead(0, 0, -0.004, 0.0065, brown, 1.56), bead(0, 0, -0.016, 0.0052)];
  for (const s of [-1, 1]) {
    parts.push(bead(0.004 * s, 0.001, -0.017, 0.0026, '#15141c'));
    parts.push(rod([0, 0.002, -0.016], [s * 0.017, 0.011, -0.038], 0.00052, brown), bead(s * 0.017, 0.011, -0.038, 0.0011));
    for (const z of [-0.008, 0, 0.008]) {
      parts.push(rod([0, 0, z], [0.008 * s, -0.004, z * 1.4], 0.00077, brown), rod([0.008 * s, -0.004, z * 1.4], [0.012 * s, -0.015, z * 1.5], 0.00064, brown));
    }
  }
  return finish(parts);
}

// ---------- vlindervleugels: vijf soorten uit leuven.site (butterflies.ts `specimen`, alleen de rechterhelft) ----------
const LABELS = ['dagpauwoog', 'citroenvlinder', 'distelvlinder', 'icarusblauwtje', 'oranjetipje'];
/** Schilder de rechter vleugelhelft van soort i op een canvas van 480×600 (letterlijk `specimen(i, true)` van leuven.site, zonder de linkerhelft). */
function wingSheet(i, g) {
  g.save(); g.translate(0, 300); g.scale(2, 2);
  const brown = '#36282b';
  const base = ['#b83821', '#f0df4c', '#2b2627', '#418dd0', '#f4f3dc'][i];
  let seed = 127 + i;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const dot = (x, y, r, c, aspect = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * aspect, 0, 0, Math.PI * 2); g.fill(); };
  const fill = (path, color) => { g.fillStyle = color; g.fill(new Path2D(path)); };
  for (const hind of [true, false]) {
    g.save();
    const outline = hind
      ? i === 1
        ? 'M2 -5 Q116 -49 138 31 Q161 83 92 112 L77 125 Q52 101 29 99 Q4 85 2 -5Z'
        : 'M2 -9 Q111 -35 142 30 Q164 56 145 77 Q145 94 128 97 Q120 118 101 112 Q84 127 72 114 Q47 121 32 102 Q19 104 15 80 Q3 51 2 -9Z'
      : i === 1
        ? 'M0 1 Q142 -152 208 -122 Q173 -73 183 -21 Q183 26 90 22 Q45 20 0 1Z'
        : 'M1 1 C44 -65 138 -127 187 -119 Q219 -115 202 -83 Q210 -66 192 -53 Q197 -35 177 -24 Q174 -7 157 -3 Q154 15 133 18 Q75 39 1 1Z';
    const wing = new Path2D(outline);
    g.clip(wing);
    const wash = g.createRadialGradient(31, 8, 2, 68, 1, 152);
    wash.addColorStop(0, ['#543131', '#b3ac47', '#4c3831', '#133777', '#646452'][i]);
    wash.addColorStop(0.47, base);
    wash.addColorStop(0.84, ['#df6440', '#fff274', '#282125', '#688aea', '#fff8e4'][i]);
    wash.addColorStop(1, brown);
    g.fillStyle = wash; g.fill(wing);
    if (i === 2) fill(hind ? 'M10 58 Q75 135 151 42 L162 133 H21Z' : 'M134 -133 Q85 -72 84 46 L121 44 Q97 -69 175 -122Z', '#e74627');
    if (i === 4 && !hind) { fill('M134 -110 Q92 -55 127 44 L230 16 L221 -142Z', '#fb8123'); fill('M166 -129 Q212 -74 203 -40 L227 -123Z', brown); dot(111, -36, 8, brown); }
    const count = hind ? 9 : 10;
    for (let k = 0; k < count; k++) {
      const angle = (hind ? 0.12 : -0.96) + k * (hind ? 0.169 : 0.133);
      const x = Math.cos(angle) * 219, y = Math.sin(angle) * 175;
      g.strokeStyle = i === 1 ? '#79532554' : '#32162663'; g.lineWidth = 0.77;
      g.beginPath(); g.moveTo(2, 0); g.bezierCurveTo(53, 0, x * 0.53, y * 0.69, x, y); g.stroke();
    }
    if (i === 0) {
      const x = hind ? 91 : 157, y = hind ? 78 : -66;
      if (!hind) fill('M37 -56 L52 -26 L68 -32 L53 -69 L76 -77 L87 -44 L105 -47 L81 -101 L125 -122 L153 -71 L211 -51 L211 -127 L92 -145Z', brown);
      dot(x, y, 34, '#f1bc64'); dot(x + 1, y + 1, 28, '#342433'); dot(x + 6, y - 3, 20, '#142444'); dot(x + 3, y + 1, 15, '#40539d'); dot(x + 9, y - 6, 9, '#73bcce'); dot(x - 6, y - 14, 4, '#fff8cd');
    }
    if (i === 1) dot(hind ? 92 : 119, hind ? 49 : -44, 4.35, '#c98631');
    if (i === 2 || i === 0 || i === 3) {
      for (let k = 0; k < 8; k++) {
        const a = 0.27 + k * 0.175;
        if (hind) dot(82 + 56 * Math.cos(a * 1.83), 47 + 57 * Math.sin(a * 1.83), i === 2 ? 3.8 : 2.5, i === 2 ? brown : '#efe5cc');
        else if (i !== 3) dot(193 - k * 7.9, -88 + k * 13, 2 + (k % 3), i === 2 ? '#fffbd9' : '#f8d689');
      }
      if (!hind && i === 2) { dot(161, -59, 9, '#fffbe6', 0.82); dot(144, -41, 5, '#fffbe6'); }
    }
    for (let j = 0; j < 4000; j++) dot(rand() * 210, rand() * 250 - 125, 0.22 + rand() * 0.63, rand() < 0.5 ? '#190c1640' : '#faf2d53a'); // origineel 8000 (beide helften)
    g.lineWidth = i === 3 ? 15 : 5; g.strokeStyle = i === 1 ? '#b59f3e' : brown; g.stroke(wing);
    g.strokeStyle = i === 3 ? '#ece7d7' : '#ead5aa9a'; g.setLineDash([1, 1]); g.lineWidth = i === 3 ? 7 : 2; g.stroke(wing);
    g.restore();
  }
  g.restore();
}
function wingAtlas() {
  const c = document.createElement('canvas'); c.width = 480; c.height = 600 * 5;
  const g = c.getContext('2d');
  for (let i = 0; i < 5; i++) { g.save(); g.translate(0, i * 600); g.beginPath(); g.rect(0, 0, 480, 600); g.clip(); wingSheet(i, g); g.restore(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// ---------- kielzog (mallards.ts `duckWakes`, voor alle gezinnen in één mesh) ----------
function wakeMesh(families) {
  const lanesN = families.length * 6, samples = WAKE_SAMPLES;
  const geometry = new THREE.BufferGeometry();
  const count = lanesN * 2 * (samples + 1) * 2;
  const pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const colour = new THREE.BufferAttribute(new Float32Array(count * 4), 4);
  const faces = [];
  for (let i = 0; i < count; i += 2) {
    const row = (i / 2) % (samples + 1);
    const alpha = 0.53 * (1 - row / samples) ** 1.4;
    for (const k of [i, i + 1]) colour.setXYZW(k, 0.67, 0.87, 0.82, alpha);
    if (row < samples) faces.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  geometry.setAttribute('position', pos);
  geometry.setAttribute('color', colour);
  geometry.setIndex(faces);
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, vertexColors: true, depthWrite: false });
  material.polygonOffset = true; material.polygonOffsetFactor = -2; material.polygonOffsetUnits = -2;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'dieren-kielzog'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.noLift = true;
  const perFam = 6 * 2 * (samples + 1) * 2;
  function update(fi, fam, t) {
    for (let i = 0; i < 6; i++) {
      const size = duckSize(i);
      for (let j = 0; j <= samples; j++) {
        const age = j / samples;
        const { p, v, beat } = fam.along(t - age * (0.61 + 0.84 * size), i);
        for (let s = 0; s < 2; s++) {
          const side = 2 * s - 1, radius = size * (0.128 + age * 0.256 + 0.021 * Math.sin(beat) * side);
          const index = fi * perFam / 2 + 2 * ((i * 2 + s) * (samples + 1) + j);
          for (let edge = 0; edge < 2; edge++) {
            const offset = side * (radius + edge * 0.034 * size * (1 - age));
            pos.setXYZ(index + edge, p.x + v.z * offset - v.x * 0.079 * size, fam.water + 0.018, p.z - v.x * offset - v.z * 0.079 * size);
          }
        }
      }
    }
    pos.needsUpdate = true;
  }
  function hide(fi) { for (let k = fi * perFam / 2; k < (fi + 1) * perFam / 2; k++) pos.setXYZ(k, 0, -500, 0); pos.needsUpdate = true; }
  for (let fi = 0; fi < families.length; fi++) hide(fi);
  return { mesh, update, hide };
}

// ---------- hoofdmodule ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
function setMat(batch, id, x, y, z, yaw, pitch = 0, roll = 0, scale = 1) {
  _e.set(pitch, yaw, roll, 'YXZ'); _q.setFromEuler(_e);
  batch.setMatrixAt(id, _m.compose(_p.set(x, y, z), _q, _s.set(scale, scale, scale)));
}

/** Waar de eendengezinnen zwemmen: dichtstbijzijnde middellijnpunt van een geschikt waterstuk bij elk ankerpunt (Diepenring west/noord/oost). */
const EENDEN_ANKERS = [[-473, 275], [58, -316], [415, 105]];

export function createDieren({ city, nav = null, audio = null, tower = null, church = null, search = '' } = {}) {
  const group = new THREE.Group();
  group.name = 'dieren';
  const q = new URLSearchParams(search);
  const forceVlinders = q.get('vlinders') === '1';
  const level = createWaterLevel(city.quayDrop);
  const open = (x, z) => (nav ? nav.positionOpen({ x, z }) : true);

  // --- geometrieën en één Batched mesh ---
  const P = pigeonGeos(), D = duckGeos(), BB = butterflyBodyGeo();
  const geos = [P.body, P.head, P.wing, P.foot, D.body, D.headM, D.headF, BB];
  const verts = geos.reduce((n, g) => n + g.attributes.position.count, 0);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // ≤ 20 groepen × 18 duivenonderdelen + 3 gezinnen × 12 + 24 vlinders
  const batch = createBatchedMesh(20 * 18 + 3 * 12 + 40, verts, 0, material);
  batch.name = 'dieren'; batch.frustumCulled = false; batch.userData.noLift = true;
  const gid = geos.map((g) => batch.addGeometry(g));
  const add = (geoIndex, color = '#ffffff') => { const id = batch.addInstance(gid[geoIndex]); batch.setColorAt(id, _c.set(color)); batch.setVisibleAt(id, false); return id; };
  group.add(batch);

  // --- duiven ---
  const flocks = kiesDuivenPlekken(city.plazas, open).map((p) => {
    const birds = [0, 1, 2].map((i) => [add(0, PIGEON_COATS[i]), add(1, PIGEON_COATS[i]), add(2, PIGEON_COATS[i]), add(3), add(2, PIGEON_COATS[i]), add(3)]);
    return { orig: { x: p.x, z: p.z }, home: { x: p.x, z: p.z }, yaw: p.yaw, naam: p.naam, birds, flight: null, flightEnd: 0, away: false, awayFrom: 0, shown: false };
  });
  const floor = (x, z) => surfaceY(x, z);
  let T = 0;
  function drawFlock(f) {
    f.birds.forEach((ids, i) => {
      let k = 0;
      const draw = (name, x, y, z, yaw, color, pitch, roll, scale) => setMat(batch, ids[k++], x, y, z, yaw, pitch, roll, scale);
      pigeon(draw, floor, f.home, f.yaw, i, T, f.flight ?? undefined);
    });
  }
  function showFlock(f, on) { if (f.shown === on) return; f.shown = on; for (const ids of f.birds) for (const id of ids) batch.setVisibleAt(id, on); }
  function updateFlocks(player, camera) {
    for (const f of flocks) {
      const near = Math.hypot(f.home.x - camera.position.x, f.home.z - camera.position.z) < DIEREN_AFSTAND.duiven;
      if (!near) { showFlock(f, false); continue; }
      showFlock(f, true);
      const d = Math.hypot(f.home.x - player.x, f.home.z - player.z);
      if (f.flight) {
        if (T > f.flightEnd) { f.home = f.flight.perch; f.flight = null; f.awayFrom = T; }
      } else if (d < (player.inCar ? DIEREN_AFSTAND.schrikAuto : DIEREN_AFSTAND.schrik)) {
        f.flight = scatter(f.home, player, T, nav ?? undefined);
        if (f.flight) { f.flightEnd = f.flight.start + f.flight.duration + 1.4; f.away = true; }
      } else if (f.away && d > DIEREN_AFSTAND.terug && T - f.awayFrom > 12) { // speler is weg: terug naar de eigen plek
        const length = Math.hypot(f.orig.x - f.home.x, f.orig.z - f.home.z);
        f.flight = { home: f.home, perch: f.orig, length, start: T, duration: 0.91 + length * 0.203 };
        f.flightEnd = T + f.flight.duration + 1.4; f.away = false;
      }
      drawFlock(f);
    }
  }

  // --- eenden: gezinnen op stukken Diepenring ---
  const families = [];
  {
    const used = new Set();
    for (const [ax, az] of EENDEN_ANKERS) {
      let best = null;
      city.water.forEach((w, wi) => {
        if (w.park || used.has(wi)) return;
        const cl = waterCentreline(w);
        if (!cl || cl.length < 80 || cl.width < 6) return;
        cl.centre.forEach((p, k) => { const d = Math.hypot(p[0] - ax, p[1] - az); if (d < 120 && (!best || d < best.d) && k < cl.centre.length - 3) best = { d, wi, cl, k }; });
      });
      if (!best) continue;
      used.add(best.wi);
      const loop = canalLoop(best.cl.centre.slice(best.k), best.cl.width);
      if (!loop) continue;
      const mid = loop[0];
      const fam = createMallardFamily(loop, level(mid[0], mid[1]));
      fam.centre = { x: mid[0], z: mid[1] };
      fam.phase = families.length * 37;
      // 0 = woerd (groene kop), 1 = eend, 2..5 = kuikens (geelbruin)
      fam.ids = Array.from({ length: 6 }, (_, i) => ({
        body: add(4, i === 0 ? '#dfe3e6' : i === 1 ? '#b69368' : '#d9b862'),
        head: add(i === 0 ? 5 : 6, i < 2 ? '#ffffff' : '#e3c36a'),
      }));
      fam.shown = false;
      families.push(fam);
    }
  }
  const wakes = families.length ? wakeMesh(families) : null;
  if (wakes) group.add(wakes.mesh);
  function showFamily(f, on) {
    if (f.shown === on) return; f.shown = on;
    for (const { body, head } of f.ids) { batch.setVisibleAt(body, on); batch.setVisibleAt(head, on); }
  }
  const _hm = new THREE.Matrix4(), _lm = new THREE.Matrix4(), _bq = new THREE.Quaternion();
  function updateFamilies(camera) {
    families.forEach((fam, fi) => {
      const near = Math.hypot(fam.centre.x - camera.position.x, fam.centre.z - camera.position.z) < DIEREN_AFSTAND.eenden + fam.length * 0.3;
      if (!near) { if (fam.shown) { showFamily(fam, false); wakes.hide(fi); } return; }
      showFamily(fam, true);
      const t = T + fam.phase;
      for (let i = 0; i < 6; i++) {
        const { p, yaw, pitch, roll, look } = fam.pose(t, i), size = duckSize(i), ids = fam.ids[i];
        _e.set(pitch, yaw, roll, 'YXZ'); _bq.setFromEuler(_e);
        _hm.compose(_p.set(p.x, p.y + 0.0 * size, p.z), _bq, _s.set(size, size, size));
        batch.setMatrixAt(ids.body, _hm);
        _lm.compose(_p.set(0, 0.16, 0.24), _q.setFromEuler(_e.set(0, look, 0)), _s.set(1, 1, 1)); // kop t.o.v. lijf: vooraan en iets omhoog
        batch.setMatrixAt(ids.head, _hm.multiply(_lm));
      }
      wakes.update(fi, fam, t);
    });
  }

  // --- vlinders bij de bloemperken van het Noorderplantsoen ---
  const anchors = [];
  {
    const spots = [];
    for (const it of city.ground ?? []) {
      const kind = plantingOf(it);
      if (kind !== 'rozen' && kind !== 'bloemen') continue;
      const ring = it.rings?.[0];
      if (!(ring?.length > 2) || !pointInPolygon(centroid(ring), PARK_POLY)) continue;
      const cfg = PLANTING[kind];
      for (const [x, z] of scatterInRings(it.rings, cfg.cell, cfg.keep, kind.length)) if (hash2(x, z, 77) < 0.04) spots.push([x, z]);
    }
    for (const [x, z] of spots) {
      if (anchors.length >= 14) break;
      if (anchors.every((a) => Math.hypot(a.x - x, a.z - z) > 9)) anchors.push({ x, z, yaw: hash2(x, z, 78) * Math.PI * 2, i: anchors.length, body: add(7), shown: false });
    }
  }
  let wings = null, wingTex = null;
  function ensureWings() {
    if (wings || !anchors.length) return;
    wingTex = wingAtlas();
    const geo = new THREE.PlaneGeometry(0.144, 0.18).translate(0.072, 0, 0);
    geo.rotateX(-Math.PI / 2); // liggend in het xz-vlak (originele `wing.rotation.x = −π/2`, hier in de geometrie)
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: wingTex, alphaTest: 0.49, alphaToCoverage: true });
    const species = new Float32Array(anchors.length * 2);
    anchors.forEach((a, k) => { species[k * 2] = species[k * 2 + 1] = 4 - (a.i % 5); });
    geo.setAttribute('aSpecies', new THREE.InstancedBufferAttribute(species, 1));
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSpecies;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vec2(vMapUv.x, (vMapUv.y + aSpecies) / 5.0);\n#endif');
    };
    mat.customProgramCacheKey = () => 'dieren-vlinder';
    wings = new THREE.InstancedMesh(geo, mat, anchors.length * 2);
    wings.name = 'dieren-vlindervleugels'; wings.frustumCulled = false; wings.userData.noLift = true; wings.count = 0;
    group.add(wings);
  }
  const _g = new THREE.Matrix4(), _w = new THREE.Matrix4();
  function updateButterflies(camera, active) {
    let n = 0;
    for (const a of anchors) {
      const dist = Math.hypot(a.x - camera.position.x, a.z - camera.position.z);
      const on = active && dist < DIEREN_AFSTAND.vlinders;
      if (a.shown !== on) { a.shown = on; batch.setVisibleAt(a.body, on); }
      if (!on) continue;
      ensureWings();
      const { u, d, h, yaw, pitch, bank, wing } = butterflyPose(T, a.i);
      const c = Math.cos(a.yaw), s = Math.sin(a.yaw), y0 = surfaceY(a.x, a.z) + 0.38;
      _p.set(a.x + c * u + s * d, y0 + h, a.z - s * u + c * d);
      _g.compose(_p, _q.setFromEuler(_e.set(pitch, a.yaw + yaw, bank, 'YXZ')), _s.set(1, 1, 1));
      batch.setMatrixAt(a.body, _g);
      for (const side of [-1, 1]) {
        _w.compose(_p.set(0, 0, 0), _q.setFromEuler(_e.set(0, 0, side * wing, 'XYZ')), _s.set(side, 1, 1)); // = origineel: rotation.y = ±wing om de lengteas, nu om z (geometrie is al plat gelegd)
        wings.setMatrixAt(n++, _m.multiplyMatrices(_g, _w));
      }
    }
    if (wings) { wings.count = n; wings.instanceMatrix.needsUpdate = true; wings.visible = n > 0; }
  }

  // --- carillon en orgel ---
  const sound = audio ? createDierenSound(audio) : null;
  let prevHours = null, lastChimeAt = -1e9, organNextAt = 0;
  function updateSound({ hours, camera, player }) {
    if (!sound) return;
    const now = performance.now() / 1000;
    if (tower && prevHours != null) {
      const chime = chimeFor(prevHours, hours);
      if (chime && (chime.quarter === 2 || chime.quarter === 4 || now - lastChimeAt > 40)) {
        const d = Math.hypot(player.x - tower.x, player.z - tower.z), g = carillonGain(d);
        if (g > 0 && sound.chime(chime, g)) lastChimeAt = now;
      }
    }
    prevHours = hours;
    if (church) { // orgel: speelt het voorspel zodra je binnen 45 m van de Martinikerk komt; stilte buiten 70 m
      const d = Math.hypot(player.x - church.x, player.z - church.z);
      if (sound.organPlaying()) {
        sound.setOrganGain(d > 70 ? 0 : 0.5 * Math.min(1, Math.max(0, 1 - d / 70)) ** 1.5);
        if (d > 75) sound.stopOrgan();
      } else if (d < 45 && now > organNextAt) {
        if (sound.playOrgan()) { sound.setOrganGain(0.5 * Math.min(1, 1 - d / 70) ** 1.5); organNextAt = now + 150; }
      }
    }
  }

  const stats = { duivengroepen: flocks.length, eendengezinnen: families.length, vlinderankers: anchors.length, plekken: flocks.map((f) => [f.naam, Math.round(f.orig.x), Math.round(f.orig.z)]), eenden: families.map((f) => [Math.round(f.centre.x), Math.round(f.centre.z)]), vlinders: anchors.map((a) => [Math.round(a.x), Math.round(a.z)]) };
  globalThis.__dieren = stats;
  stats.eendPos = (fi = 0, dt = 0) => { const f = families[fi], p = f.pose(T + dt + f.phase, 0).p; return [p.x, p.y, p.z]; }; // dev: waar zwemt de woerd (voor controleshots)
  stats.tijd = () => T;

  /**
   * @param {{dt:number, camera:THREE.Camera, player:{x:number,z:number,inCar?:boolean}, hours:number, date:{y:number,m:number,d:number}, rain?:number, paused?:boolean}} s
   */
  function update(s) {
    if (!s.paused) T += Math.min(0.1, Math.max(0, s.dt));
    updateFlocks(s.player, s.camera);
    updateFamilies(s.camera);
    updateButterflies(s.camera, vlindersActief({ date: s.date, hours: s.hours, rain: s.rain }, forceVlinders));
    updateSound({ hours: s.hours, camera: s.camera, player: s.player });
  }
  return { group, update, stats, flocks, families, anchors };
}
