#!/usr/bin/env node
// Bakt de vaardata voor de boten (src/lib/boatRouteData.js) uit public/city.json: de rondvaartroute over de Diepenring
// (A* langs het midden van het water, gladgestreken), de aanlegplekken (steigers) en de roeibanen. Draai na build-city:
// `node scripts/build-boat-route.mjs`. Controleert onderweg alles (water, oeverafstand, geen gebouw op de kade).
import { readFile, writeFile } from 'node:fs/promises';
import { createWaterIndex } from '../src/lib/rampGround.js';
import { unpackCity } from '../src/lib/cityPack.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { createWaterGrid, findWaterPath, nearestNavigable, simplifyLine, smoothLine, lineLength, cellOf } from '../src/lib/boatRoute.js';

const city = unpackCity(JSON.parse(await readFile('public/city.json', 'utf8')));
const wi = createWaterIndex(city.water);
const site = createSiteIndex({ buildings: city.buildings, water: city.water });
const BOUNDS = { minX: -820, maxX: 720, minZ: -420, maxZ: 1100 };
const g = createWaterGrid(wi.inWater, BOUNDS, 4);
const clearAt = (x, z) => { const [i, j] = cellOf(g, x, z); return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? 0 : g.clear[j * g.nx + i]; };
const near = (x, z, c = 1.8) => nearestNavigable(g, x, z, c, 60);
const r1 = (v) => Math.round(v * 10) / 10;

// --- Rondvaart "Rondje Binnenstad" (Rondvaartbedrijf Kool): steiger tegenover het Hoofdstation, dan de Diepenring ---
const WAY = [
  ['Hoofdstation', -176, 832], ['Herebrug', 244, 752], ['Poelebrug', 416, 108], ['Sint Jansbrug', 356, -56],
  ['Maagdenbrug', 128, -288], ['Abrug', -476, 308], ['Praediniussingel', -476, 504], ['Emmabrug', -312, 772],
];
let line = [];
for (let i = 0; i < WAY.length; i++) {
  const a = near(WAY[i][1], WAY[i][2]), b = near(...WAY[(i + 1) % WAY.length].slice(1));
  const p = findWaterPath(g, a, b, { minClear: 1.8, comfort: 6 });
  if (!p) throw new Error(`geen vaarroute ${WAY[i][0]} → ${WAY[(i + 1) % WAY.length][0]}`);
  line.push(...(i ? p.slice(1) : p));
}
line.push(line[0]);
// afronden zonder een bocht door de oever te snijden: vloeiender (meer rondes) zolang de oeverafstand ≥ 1,0 m blijft
const dense = (pts) => { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]))); for (let k = 0; k < n; k++) o.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / n, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / n]); } return o; };
{ const bad = dense(line).filter(([x, z]) => clearAt(x, z) < 1.0); console.log('ruwe route onder 1 m:', bad.length, bad.slice(0, 3).map((p) => p.map(r1))); }
let smooth = null;
for (const [tol, rounds] of [[1.2, 2], [0.8, 2], [0.8, 1], [0.5, 1], [0.3, 1], [0.3, 0], [0.01, 0]]) {
  const cand = smoothLine(simplifyLine(line, tol), rounds, (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.5); for (let k = 0; k <= n; k++) if (clearAt(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n) < 1.6) return false; return true; });
  cand[cand.length - 1] = cand[0]; // lus sluiten
  const worst = Math.min(...dense(cand).map(([x, z]) => clearAt(x, z)));
  console.log('poging', tol, rounds, cand.length, worst.toFixed(2), dense(cand).filter(([x, z]) => clearAt(x, z) < 1).slice(0, 2).map((p) => p.map(r1)));
  if (worst >= 1.0) { smooth = cand; console.log('afronding', tol, rounds); break; }
}
if (!smooth) throw new Error('route te dicht langs de oever');
const route = smooth.map(([x, z]) => [r1(x), r1(z)]);
const minClear = Math.min(...dense(route).map(([x, z]) => clearAt(x, z)));
console.log(`route: ${route.length} punten, ${lineLength(route).toFixed(0)} m, minimale oeverafstand ${minClear.toFixed(1)} m`);

// --- Aanlegplekken: steiger langs de oever op/nabij een routepunt, aan de kant zonder gebouw ---
const wet = wi.inWater;
function landNormal(sx, sz) { // richting van het water naar het land bij oeverpunt s
  let nx = 0, nz = 0;
  for (let k = 0; k < 24; k++) { const a = (k / 24) * 2 * Math.PI, x = sx + 1.6 * Math.cos(a), z = sz + 1.6 * Math.sin(a); if (!wet(x, z)) { nx += Math.cos(a); nz += Math.sin(a); } }
  const l = Math.hypot(nx, nz);
  return l < 0.3 ? null : [nx / l, nz / l];
}
const why = {};
const no = (r) => { why[r] = (why[r] ?? 0) + 1; return null; };
function tryBerth(px, pz, routeHeading) {
  const s = wi.nearestShore(px, pz, 14);
  if (!s) return no('geen oever');
  const n = landNormal(s[0], s[1]);
  if (!n) return no('geen landnormaal');
  const BANK = 1.7, off = BANK + 0.35;
  const b = [s[0] - n[0] * off, s[1] - n[1] * off];
  const a = [s[0] - n[0] * (off + 4.2), s[1] - n[1] * (off + 4.2)];
  const step = [s[0] + n[0] * 0.9, s[1] + n[1] * 0.9];
  // het bootje is ~6 m lang: kielpunten langs de oever moeten water zijn met oeverafstand
  let phi = Math.atan2(n[0], -n[1]); // evenwijdig aan de oever
  if (Math.cos(phi - routeHeading) < 0) phi += Math.PI;
  for (const k of [-1.52, 0, 1.52]) {
    const x = b[0] + Math.cos(phi) * k, z = b[1] + Math.sin(phi) * k;
    if (!wet(x, z) || clearAt(x, z) < BANK + 0.2) return no('kiel niet vrij');
  }
  if (!wet(a[0], a[1]) || clearAt(a[0], a[1]) < BANK + 1) return no('approach niet vrij');
  for (const [dx, dz] of [[0, 0], [n[0], n[1]], [2 * n[0], 2 * n[1]]]) if (site.inBuilding(step[0] + dx, step[1] + dz, 0) || wet(step[0] + dx, step[1] + dz)) return no('stap in gebouw/water'); // stap + 1 en 2 m landwaarts: vrij
  if (clearAt(...a) < 0) return null;
  const facing = Math.atan2(-n[0], n[1]); // spelerskoers naar het water (voorwaarts = (sin h, −cos h))
  return { b, a, step, phi, facing };
}
const PLACES = [
  ['Hoofdstation (rondvaart)', 'Hoofdstation', -176, 832],
  ['Herebrug', 'Herebrug', 244, 752],
  ['Poelebrug', 'Poelebrug', 416, 108],
  ['Sint Jansbrug', 'Sint Jansbrug', 356, -56],
  ['Maagdenbrug', 'Maagdenbrug', 128, -288],
  ['Westersingel', 'Abrug', -476, 308],
  ['Emmabrug', 'Emmabrug', -312, 772],
];
const berths = [];
for (const [name, , x, z] of PLACES) {
  let found = null;
  for (let off = 0; off < 140 && !found; off += 4) {
    for (const sgn of off ? [1, -1] : [1]) {
      // punt op de route op `off` m van het hint (naar voren/achter): gewoon dichtstbijzijnde routepunt zoeken en dan oplopen
      let bi = 0, bd = Infinity;
      route.forEach(([rx, rz], i) => { const d = Math.hypot(rx - x, rz - z); if (d < bd) { bd = d; bi = i; } });
      let acc = 0, i = bi;
      while (acc < off && i + sgn >= 0 && i + sgn < route.length) { acc += Math.hypot(route[i + sgn][0] - route[i][0], route[i + sgn][1] - route[i][1]); i += sgn; }
      const [px, pz] = route[i], [qx, qz] = route[Math.min(route.length - 1, i + 1)];
      const rh = Math.atan2(qz - pz, qx - px);
      // afstand van de brug: niet onder een brug aanleggen
      if (city.bridges.some((br) => Math.hypot(br.x - px, br.z - pz) < br.length / 2 + 12)) continue;
      const t = tryBerth(px, pz, rh);
      if (t) { found = t; break; }
    }
  }
  if (!found) { console.log('GEEN aanlegplek bij', name, JSON.stringify(why)); for (const k of Object.keys(why)) delete why[k]; continue; }
  for (const k of Object.keys(why)) delete why[k];
  const { b, a, step, phi, facing } = found;
  berths.push({ name, berth: { u: r1(b[0]), d: r1(b[1]), heading: Math.round(phi * 1000) / 1000 }, approach: { u: r1(a[0]), d: r1(a[1]), heading: Math.round(phi * 1000) / 1000 }, step: { x: r1(step[0]), z: r1(step[1]), yaw: -Math.round(facing * 1000) / 1000 } });
  console.log('aanlegplek', name, b.map(r1), 'stap', step.map(r1));
}

// --- Roeibanen: het langste rechte stuk breed water (oever ≥ 6 m) ---
const lanes = [];
const used = [];
const cands = [];
for (let j = 2; j < g.nz - 2; j += 2) for (let i = 2; i < g.nx - 2; i += 2) {
  if (g.clear[j * g.nx + i] < 6) continue;
  const x = g.x0 + i * g.cell, z = g.z0 + j * g.cell;
  for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * Math.PI, c = Math.cos(ang), s = Math.sin(ang);
    let fw = 0, bw = 0;
    while (fw < 200 && clearAt(x + c * (fw + 2), z + s * (fw + 2)) >= 5.5) fw += 2;
    while (bw < 200 && clearAt(x - c * (bw + 2), z - s * (bw + 2)) >= 5.5) bw += 2;
    if (fw + bw >= 50) cands.push({ x: x + c * (fw - bw) / 2, z: z + s * (fw - bw) / 2, angle: ang, len: fw + bw });
  }
}
// de roeibaan mag de rondvaartroute niet kruisen: alle punten ≥ 12 m van de route
const routeGrid = new Map();
route.forEach(([x, z]) => { const k = `${Math.floor(x / 24)},${Math.floor(z / 24)}`; (routeGrid.get(k) ?? routeGrid.set(k, []).get(k)).push([x, z]); });
const offRoute = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [rx, rz] of routeGrid.get(`${Math.floor(x / 24) + i},${Math.floor(z / 24) + j}`) ?? []) if (Math.hypot(rx - x, rz - z) < 12) return false; return true; };
const free = cands.filter((c) => { const h = Math.min(c.len / 2 - 5, 45); for (let u = -h; u <= h; u += 4) if (!offRoute(c.x + Math.cos(c.angle) * u, c.z + Math.sin(c.angle) * u)) return false; return true; });
console.log('roeibaankandidaten', cands.length, 'vrij van de route', free.length);
free.sort((p, q) => q.len - p.len);
cands.length = 0; cands.push(...free);
for (const c of cands) {
  if (lanes.length >= 3) break;
  if (used.some((u) => Math.hypot(u.x - c.x, u.z - c.z) < 250)) continue;
  used.push(c);
  const half = Math.min(c.len / 2 - 5, 45);
  lanes.push({ x: r1(c.x), z: r1(c.z), angle: Math.round(c.angle * 1000) / 1000, from: -half, to: half });
}
console.log('redenen', why);
console.log('roeibanen', JSON.stringify(lanes));

const out = `// GEBAKKEN door scripts/build-boat-route.mjs uit public/city.json: niet met de hand wijzigen.
// ROUTE = rondvaart "Rondje Binnenstad" (Rondvaartbedrijf Kool, vertrek steiger tegenover het Hoofdstation) als gesloten lus
// langs het midden van de gracht [x, z] (m); BERTHS = aanlegplekken (bootje: berth/approach in (u, d) = (x, z), heading =
// vaarrichting cos/sin; step = waar de speler aan wal staat, yaw = −spelerskoers naar het water); LANES = roeibanen.
export const ROUTE = ${JSON.stringify(route)};
export const BERTHS = ${JSON.stringify(berths)};
export const LANES = ${JSON.stringify(lanes)};
`;
await writeFile('src/lib/boatRouteData.js', out);
console.log('src/lib/boatRouteData.js geschreven');
