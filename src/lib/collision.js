import { rectIntersectsPolygon, bboxOf, pointInPolygon, segmentsIntersect } from './polygon.js';
import { carCorners, TUNING } from './car.js';
import { fallDirectionFrom } from './breakable.js';
import { softHit, MASS } from './softHit.js';

const key = (cx, cz) => `${cx},${cz}`;
const nkey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768); // numeriek: geen string per opvraag

export function createGrid(polygons, cellSize = 50) {
  const grid = { cells: new Map(), ncells: new Map(), cellSize };
  for (const poly of polygons) addToGrid(grid, poly);
  return grid;
}

/** Voegt een statische polygoon toe aan een bestaand grid (bv. een zojuist geparkeerde auto). */
export function addToGrid(grid, poly) {
  const { cells, ncells, cellSize } = grid;
  const b = bboxOf(poly);
  const entry = { poly, minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ };
  for (let cx = Math.floor(b.minX / cellSize); cx <= Math.floor(b.maxX / cellSize); cx++) {
    for (let cz = Math.floor(b.minZ / cellSize); cz <= Math.floor(b.maxZ / cellSize); cz++) {
      const k = key(cx, cz);
      if (!cells.has(k)) { cells.set(k, []); ncells.set(nkey(cx, cz), []); }
      cells.get(k).push(poly);
      ncells.get(nkey(cx, cz)).push(entry); // met bbox: snelle voorselectie in resolveCollisions
    }
  }
}

/** Haalt een polygoon (zelfde object) weer uit het grid; true als hij erin zat. */
export function removeFromGrid(grid, poly) {
  const { cells, ncells, cellSize } = grid;
  const b = bboxOf(poly);
  let found = false;
  for (let cx = Math.floor(b.minX / cellSize); cx <= Math.floor(b.maxX / cellSize); cx++) {
    for (let cz = Math.floor(b.minZ / cellSize); cz <= Math.floor(b.maxZ / cellSize); cz++) {
      const list = cells.get(key(cx, cz));
      const i = list ? list.indexOf(poly) : -1;
      if (i >= 0) { list.splice(i, 1); found = true; }
      const nlist = ncells?.get(nkey(cx, cz));
      const j = nlist ? nlist.findIndex((e) => e.poly === poly) : -1;
      if (j >= 0) nlist.splice(j, 1);
    }
  }
  return found;
}

export function queryGrid(grid, corners) {
  const b = bboxOf(corners);
  const out = new Set();
  for (let cx = Math.floor(b.minX / grid.cellSize); cx <= Math.floor(b.maxX / grid.cellSize); cx++) {
    for (let cz = Math.floor(b.minZ / grid.cellSize); cz <= Math.floor(b.maxZ / grid.cellSize); cz++) {
      for (const p of grid.cells.get(key(cx, cz)) ?? []) if (!p.broken) out.add(p);
    }
  }
  return [...out];
}

/**
 * Staat (x, z) binnen `margin` m van een statische polygoon (gebouw, prop)? Voor voetgangers/volgers: alleen de
 * cel van het punt, bbox-voorselectie, daarna het punt en vier punten op `margin` afstand. Geen allocaties.
 */
const PB = [0, 0];
export function pointBlocked(grid, x, z, margin = 0.25) {
  const list = grid.ncells.get(nkey(Math.floor(x / grid.cellSize), Math.floor(z / grid.cellSize)));
  if (!list) return false;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.poly.broken || x < e.minX - margin || x > e.maxX + margin || z < e.minZ - margin || z > e.maxZ + margin) continue;
    const poly = e.poly;
    if (inside(x, z, poly) || inside(x + margin, z, poly) || inside(x - margin, z, poly) || inside(x, z + margin, poly) || inside(x, z - margin, poly)) return true;
  }
  return false;
}
function inside(x, z, poly) { PB[0] = x; PB[1] = z; return pointInPolygon(PB, poly); }

/**
 * Hoogteband van een polygoon (spoorviaducten, lib/railViaducts.js): `maxY` = alleen voor wie lager is (pijler onder
 * een dek), `minY` = alleen voor wie hoger is (borstwering op het dek). `actor.surfY` = hoogte van het oppervlak waar
 * de speler/auto nu op staat (main.js); zonder banden of zonder surfY botst alles zoals voorheen.
 */
export function inBand(poly, actor) {
  if (poly.open !== undefined && poly.open(actor)) return false; // open(actor): botsvlak geldt niet (Forum: binnen of op een verdieping, lib/forumBinnen.js)
  if (poly.maxY === undefined && poly.minY === undefined) return true;
  const y = actor.surfY ?? 0;
  return !(poly.maxY !== undefined && y > poly.maxY) && !(poly.minY !== undefined && y < poly.minY);
}

export function findCollision(grid, car) {
  const corners = carCorners(car);
  for (const poly of queryGrid(grid, corners)) {
    if (!inBand(poly, car)) continue;
    if (rectIntersectsPolygon(corners, poly)) return poly;
  }
  return null;
}

/** Bewegende rechthoeken (verkeer): zelfde hit-vorm als findCollision (een ring), met `.agent`. */
export function findDynamicCollision(car, rects) {
  if (!rects.length) return null;
  const corners = carCorners(car);
  for (const ring of rects) {
    if (rectIntersectsPolygon(corners, ring)) return ring;
  }
  return null;
}

// ---------- depenetratie ----------
// Alles hieronder werkt met scratch-objecten: geen allocaties per stap.

const RESTITUTION = 0.3; // fractie van de normaalsnelheid die terugkaatst (oude gedrag: speed *= -0.3 bij frontaal)
const SKIN = 0.01;       // m extra afstand na het uitduwen, zodat de rechthoek niet net blijft raken
export const MAX_ITER = 4;

const cur = [[0, 0], [0, 0], [0, 0], [0, 0]];
const prv = [[0, 0], [0, 0], [0, 0], [0, 0]];
const near = [];
const C = { nx: 0, nz: 0, depth: 0, f: 0, r: 0 }; // laatste contact: duwrichting voor de speler, diepte, contactpunt (auto-lokaal)

function cornersInto(out, x, z, heading, T) {
  const hl = T.length / 2, hw = T.width / 2;
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  const rx = Math.cos(heading), rz = Math.sin(heading);
  out[0][0] = x + fx * hl - rx * hw; out[0][1] = z + fz * hl - rz * hw;
  out[1][0] = x + fx * hl + rx * hw; out[1][1] = z + fz * hl + rz * hw;
  out[2][0] = x - fx * hl + rx * hw; out[2][1] = z - fz * hl + rz * hw;
  out[3][0] = x - fx * hl - rx * hw; out[3][1] = z - fz * hl - rz * hw;
  return out;
}

function gatherStatic(grid, corners) {
  near.length = 0;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < 4; i++) {
    const x = corners[i][0], z = corners[i][1];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const s = grid.cellSize, cells = grid.ncells;
  for (let cx = Math.floor(minX / s); cx <= Math.floor(maxX / s); cx++) {
    for (let cz = Math.floor(minZ / s); cz <= Math.floor(maxZ / s); cz++) {
      if (!cells) { // grid zonder ncells (handgemaakt): alles uit de cel
        for (const p of grid.cells.get(key(cx, cz)) ?? []) if (!p.broken && near.indexOf(p) < 0) near.push(p);
        continue;
      }
      const list = cells.get(nkey(cx, cz));
      if (!list) continue;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (e.maxX < minX || e.minX > maxX || e.maxZ < minZ || e.minZ > maxZ) continue;
        if (!e.poly.broken && near.indexOf(e.poly) < 0) near.push(e.poly);
      }
    }
  }
  return near;
}

const V = { d: Infinity, nx: 0, nz: 0, swept: false };
function face(pen, dx, dz, crossed) {
  if (crossed && !V.swept) { V.swept = true; V.d = Infinity; }
  if (V.swept && !crossed) return;
  if (pen < V.d) { V.d = pen; V.nx = dx; V.nz = dz; }
}

const P_MAX = 32;
const P = { n: 0, d: new Float64Array(P_MAX), nx: new Float64Array(P_MAX), nz: new Float64Array(P_MAX), f: new Float64Array(P_MAX), r: new Float64Array(P_MAX) };
function addPoint(d, nx, nz, f, r) {
  if (P.n >= P_MAX) return;
  const k = P.n++;
  P.d[k] = d; P.nx[k] = nx; P.nz[k] = nz; P.f[k] = f; P.r[k] = r;
}

const edgeCount = (poly) => {
  const n = poly.length, a = poly[0], b = poly[n - 1];
  return a[0] === b[0] && a[1] === b[1] ? n - 1 : n;
};

/**
 * Contact tussen de speler-rechthoek (`cur`, vorige pose `prv`) en een polygoon.
 * Twee soorten punten: een autohoek in de polygoon (duw langs de gekruiste of dichtstbijzijnde rand)
 * en een polygoonhoek in de auto (duw langs het gekruiste of minst diepe autovlak; dunne palen).
 * Kiest het diepste punt. Schrijft C; geeft false als er geen hoek binnen ligt (bv. dunne reling dwars door de auto).
 */
function contact(poly, car, T) {
  const m = edgeCount(poly), n = poly.length;
  let best = 0, bnx = 0, bnz = 0;
  P.n = 0;
  const hl = T.length / 2, hw = T.width / 2;

  for (let i = 0; i < 4; i++) {
    const p = cur[i];
    if (!pointInPolygon(p, poly)) continue;
    const q = prv[i];
    // 1) rand die deze hoek in deze stap heeft gekruist (juiste kant, ook bij dunne objecten)
    let d = Infinity, nx = 0, nz = 0;
    for (let j = 0; j < m; j++) {
      const a = poly[j], b = poly[j + 1 < n ? j + 1 : 0];
      if (!segmentsIntersect(q, p, a, b)) continue;
      const ex = b[0] - a[0], ez = b[1] - a[1], len = Math.hypot(ex, ez);
      if (!len) continue;
      let ux = ez / len, uz = -ex / len;
      if ((q[0] - a[0]) * ux + (q[1] - a[1]) * uz < 0) { ux = -ux; uz = -uz; }
      const dd = (a[0] - p[0]) * ux + (a[1] - p[1]) * uz;
      if (dd >= 0 && dd < d) { d = dd; nx = ux; nz = uz; }
    }
    // 2) anders: dichtstbijzijnde rand (punt zat al binnen, bv. door draaien of ander object)
    if (d === Infinity) {
      for (let j = 0; j < m; j++) {
        const a = poly[j], b = poly[j + 1 < n ? j + 1 : 0];
        const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
        const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / l2)) : 0;
        const dx = a[0] + ex * t - p[0], dz = a[1] + ez * t - p[1], dd = Math.hypot(dx, dz);
        if (dd > 1e-9 && dd < d) { d = dd; nx = dx / dd; nz = dz / dd; }
      }
    }
    if (d !== Infinity) { addPoint(d, nx, nz, i < 2 ? hl : -hl, i === 0 || i === 3 ? -hw : hw); if (d > best) { best = d; bnx = nx; bnz = nz; } }
  }

  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading), rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  const pfx = Math.sin(car.prevHeading ?? car.heading), pfz = -Math.cos(car.prevHeading ?? car.heading);
  const px0 = car.prevX ?? car.x, pz0 = car.prevZ ?? car.z;
  for (let j = 0; j < m; j++) {
    const vx = poly[j][0] - car.x, vz = poly[j][1] - car.z;
    const f = vx * fx + vz * fz, r = vx * rx + vz * rz;
    if (f <= -hl || f >= hl || r <= -hw || r >= hw) continue;
    const wx = poly[j][0] - px0, wz = poly[j][1] - pz0;
    const pf = wx * pfx + wz * pfz, pr = wx * -pfz + wz * pfx; // rechts = (−fz, fx)
    // diepte per vlak (richting = waarheen de auto moet); een vlak dat het punt deze stap kruiste gaat voor
    V.d = Infinity; V.swept = false;
    face(hl - f, -fx, -fz, pf >= hl);  // voorkant
    face(f + hl, fx, fz, pf <= -hl);   // achterkant
    face(hw - r, -rx, -rz, pr >= hw);  // rechterzijde
    face(r + hw, rx, rz, pr <= -hw);   // linkerzijde
    const d = V.d, nx = V.nx, nz = V.nz;
    addPoint(d, nx, nz, f, r);
    if (d > best) { best = d; bnx = nx; bnz = nz; }
  }

  // contactvlak: gemiddelde van alle punten met (bijna) dezelfde normaal en diepte, zodat een recht
  // frontale botsing niet willekeurig om één voorhoek draait
  let sf = 0, sr = 0, cnt = 0;
  for (let k = 0; k < P.n; k++) {
    if (P.nx[k] * bnx + P.nz[k] * bnz > 0.99 && P.d[k] > best - 0.02) { sf += P.f[k]; sr += P.r[k]; cnt++; }
  }
  C.nx = bnx; C.nz = bnz; C.depth = best; C.f = cnt ? sf / cnt : 0; C.r = cnt ? sr / cnt : 0;
  return best > 0;
}

const MAX_TURN = 0.08;      // rad per contact
const MAX_STEP_TURN = 0.15; // rad draaiing door botsingen per vaste stap (geen zichtbare snap bij hoekhits)

// Per aanroep van resolveCollision(s): weggedempte normaalsnelheid (m/s, max) en totale draaiing.
const STEP = { impact: 0, turn: 0 };
/** Impact (m/s) van de laatste resolveCollision(s): max snelheid richting het obstakel die is weggenomen. */
export const lastImpact = () => STEP.impact;

// Palen die in deze stap zijn omgereden: { poly, dx, dz } (valrichting). De aanroeper leegt ze met takeBroken().
const BROKEN = [];
export function takeBroken() {
  if (!BROKEN.length) return BROKEN;
  return BROKEN.splice(0, BROKEN.length);
}

/**
 * Duwt de auto uit langs C (positionele depenetratie als star lichaam): het contactpunt gaat precies
 * `depth + SKIN` langs de normaal, verdeeld over verschuiving en draaiing. Een hoek die schuin in een
 * muur zit draait de auto zo evenwijdig aan de muur, zodat hij langs de muur glijdt.
 */
function pushOut(car, T) {
  const d = C.depth + SKIN;
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading), rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  // verplaatsing van het contactpunt per radiaal heading: f·R − r·F
  const J = (C.f * rx - C.r * fx) * C.nx + (C.f * rz - C.r * fz) * C.nz;
  const k = (T.length * T.length + T.width * T.width) / 12; // traagheid / massa van een rechthoek
  const lambda = d / (1 + (J * J) / k);
  let dTh = (lambda * J) / k;
  const lim = Math.min(MAX_TURN, Math.max(0, MAX_STEP_TURN - Math.abs(STEP.turn)));
  if (dTh > lim) dTh = lim; else if (dTh < -lim) dTh = -lim;
  car.heading += dTh; STEP.turn += dTh;
  // restant (door de begrenzing) via verschuiving, zodat het punt toch d uit de muur komt
  const lin = d - dTh * J;
  car.x += C.nx * lin; car.z += C.nz * lin;
}

/** Haalt alleen de snelheidscomponent richting het obstakel weg (met lichte terugkaatsing); tangentieel blijft. */
function dampAlong(car, nx, nz) {
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading), rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  let vx = fx * car.speed + rx * car.lateral, vz = fz * car.speed + rz * car.lateral;
  const vn = vx * nx + vz * nz;
  if (vn >= 0) return;
  if (-vn > STEP.impact) STEP.impact = -vn;
  vx -= (1 + RESTITUTION) * vn * nx; vz -= (1 + RESTITUTION) * vn * nz;
  car.speed = vx * fx + vz * fz;
  car.lateral = vx * rx + vz * rz;
}

/**
 * SAT tussen de speler (`cur`) en een rechthoekige ring (verkeer): minimale-overlapas, gericht van de
 * agent naar de speler. Schrijft C (duwrichting voor de speler). Werkt ook als geen hoek binnen ligt.
 */
function satRect(ring, car) {
  let best = Infinity, bnx = 0, bnz = 0;
  const cx = (ring[0][0] + ring[2][0]) / 2, cz = (ring[0][1] + ring[2][1]) / 2;
  for (let ax = 0; ax < 4; ax++) {
    let ux, uz;
    if (ax === 0) { ux = Math.sin(car.heading); uz = -Math.cos(car.heading); }
    else if (ax === 1) { ux = Math.cos(car.heading); uz = Math.sin(car.heading); }
    else {
      const a = ring[ax - 2], b = ring[ax - 1];
      ux = b[0] - a[0]; uz = b[1] - a[1];
      const l = Math.hypot(ux, uz);
      if (!l) continue;
      ux /= l; uz /= l;
    }
    let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
    for (let i = 0; i < 4; i++) {
      const pa = cur[i][0] * ux + cur[i][1] * uz, pb = ring[i][0] * ux + ring[i][1] * uz;
      if (pa < minA) minA = pa; if (pa > maxA) maxA = pa;
      if (pb < minB) minB = pb; if (pb > maxB) maxB = pb;
    }
    const o = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (o <= 0) return false;
    if (o < best) {
      best = o;
      const s = (car.x - cx) * ux + (car.z - cz) * uz >= 0 ? 1 : -1;
      bnx = ux * s; bnz = uz * s;
    }
  }
  C.nx = bnx; C.nz = bnz; C.depth = best; C.f = 0; C.r = 0;
  return true;
}

function overlapsStatic(grid, corners, vehicle = false) {
  const list = gatherStatic(grid, corners);
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (vehicle && (p.mass > 0 || p.breakable)) continue; // zacht: telt niet voor een voertuig
    if (rectIntersectsPolygon(corners, p)) return true;
  }
  return false;
}

/** Terug naar de vorige pose (de oude methode) als die vrij is; laatste redmiddel. */
function revert(car, grid, T, vehicle = false) {
  if (car.prevX === undefined) return;
  cornersInto(prv, car.prevX, car.prevZ, car.prevHeading ?? car.heading, T);
  if (grid && overlapsStatic(grid, prv, vehicle)) return;
  car.x = car.prevX; car.z = car.prevZ; car.heading = car.prevHeading ?? car.heading;
  const v = Math.hypot(car.speed, car.lateral);
  if (v > STEP.impact) STEP.impact = v;
  car.speed *= -RESTITUTION; car.lateral = 0;
}

/** Eén hit oplossen (compat): uitduwen langs de contactnormaal, anders terug naar de vorige pose. */
export function resolveCollision(car, hit) {
  const T = car.tuning ?? TUNING;
  STEP.impact = 0; STEP.turn = 0;
  cornersInto(prv, car.prevX ?? car.x, car.prevZ ?? car.z, car.prevHeading ?? car.heading, T);
  for (let it = 0; it < MAX_ITER; it++) {
    cornersInto(cur, car.x, car.z, car.heading, T);
    if (!rectIntersectsPolygon(cur, hit)) return;
    if (!contact(hit, car, T)) break;
    pushOut(car, T);
    dampAlong(car, C.nx, C.nz);
  }
  cornersInto(cur, car.x, car.z, car.heading, T);
  if (rectIntersectsPolygon(cur, hit)) revert(car, null, T);
}

/**
 * Alle botsingen van de speler in één vaste stap: tot MAX_ITER rondes over alle statische polygonen
 * (gebouwen, kades, props, …) en bewegende rechthoeken (arrays van ringen met `.agent`).
 * Statisch: de speler wordt langs de contactnormaal uitgeduwd, alleen de normaalsnelheid wordt gedempt.
 * Verkeer/politie: de agent wordt opzij geduwd (nooit de speler in een muur); de speler verliest alleen
 * de snelheid richting de agent. De impact (weggedempte normaalsnelheid) staat daarna in lastImpact().
 * `rectsA`/`rectsB`: verkeer en politie (nearbyRects). Geeft de eerste hit terug (polygoon of ring met `.agent`), of null.
 */
const polyCentre = (poly) => { let x = 0, z = 0; const n = Math.max(1, poly.length - 1); for (let i = 0; i < n; i++) { x += poly[i][0]; z += poly[i][1]; } return [x / n, z / n]; };

export function resolveCollisions(car, grid, rectsA = null, rectsB = null) {
  const T = car.tuning ?? TUNING;
  STEP.impact = 0; STEP.turn = 0;
  let first = null, stuck = false;
  const vehicle = T.length >= 2;
  STEP_NO++;
  for (let it = 0; it < MAX_ITER; it++) {
    let any = false;
    cornersInto(cur, car.x, car.z, car.heading, T);
    cornersInto(prv, car.prevX ?? car.x, car.prevZ ?? car.z, car.prevHeading ?? car.heading, T);
    const list = grid ? gatherStatic(grid, cur) : near;
    if (!grid) near.length = 0;
    stuck = false;
    for (let i = 0; i < list.length; i++) {
      const poly = list[i];
      if (!inBand(poly, car)) continue;
      if (!rectIntersectsPolygon(cur, poly)) continue;
      if (vehicle && (poly.mass > 0 || poly.breakable)) { // zacht (lib/softHit.js): geeft mee, blokkeert een voertuig nooit
        if (it === 0) softContact(poly, car);
        continue;
      }
      any = true; first ??= poly;
      if (!contact(poly, car, T)) { stuck = true; continue; }
      pushOut(car, T);
      dampAlong(car, C.nx, C.nz);
      cornersInto(cur, car.x, car.z, car.heading, T);
    }
    for (let s = 0; s < 2; s++) {
      const rects = s === 0 ? rectsA : rectsB;
      if (!rects) continue;
      for (let i = 0; i < rects.length; i++) {
        const ring = rects[i];
        if (!rectIntersectsPolygon(cur, ring)) continue;
        any = true; first ??= ring;
        if (!satRect(ring, car)) continue;
        dampAlong(car, C.nx, C.nz);
        const a = ring.agent, dx = -C.nx * (C.depth + SKIN), dz = -C.nz * (C.depth + SKIN);
        for (let k = 0; k < ring.length; k++) { ring[k][0] += dx; ring[k][1] += dz; }
        if (a) {
          a.x += dx; a.z += dz;
          if (a.ox !== undefined) { a.ox += dx; a.oz += dz; } // traffic/police plaatsen via x = pad + ox
        }
      }
    }
    if (!any) return first;
    if (stuck) break;
  }
  // Na de rondes nog in een statisch object (of geen bruikbaar contact): terug naar de vrije vorige pose.
  if (grid) {
    cornersInto(cur, car.x, car.z, car.heading, T);
    if (overlapsStatic(grid, cur, vehicle)) revert(car, grid, T, vehicle);
  }
  return first;
}

/**
 * Voertuig raakt een zacht object: omvallen (poly.onBreak via takeBroken) of, bij een schok-object (grote boom),
 * één keer per doorrijden flink afremmen. Snelheidsverlies naar massa (lib/softHit.js).
 */
let STEP_NO = 0;
function softContact(poly, car) {
  const fresh = poly.seenStep !== STEP_NO - 1 && poly.seenStep !== STEP_NO;
  poly.seenStep = STEP_NO;
  const v = Math.hypot(car.speed, car.lateral);
  const r = softHit(poly.mass > 0 ? poly : { mass: MASS.lantaarn, broken: poly.broken, breakable: true }, v, fresh);
  if (!r.fall && r.keep === 1) return;
  car.speed *= r.keep; car.lateral *= r.keep;
  if (r.impact > STEP.impact) STEP.impact = r.impact;
  if (r.fall) {
    poly.broken = true;
    const pc = polyCentre(poly), d = fallDirectionFrom(car, pc[0], pc[1]);
    BROKEN.push({ poly, dx: d.x, dz: d.z, impact: r.impact });
  } else if (poly.shock) {
    const pc = polyCentre(poly), d = fallDirectionFrom(car, pc[0], pc[1]);
    BROKEN.push({ poly, dx: d.x, dz: d.z, impact: r.impact, shock: true });
  }
}
