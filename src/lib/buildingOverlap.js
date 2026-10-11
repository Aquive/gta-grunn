// Coplanaire gebouwvlakken (z-fighting): dubbele BAG-panden en wanden/daken die over een ander pand heen vallen.
// De detectie (lib/coplanar.js) is te traag voor het laden (~0,5 s); scripts/coplanar-check.mjs --write bakt het resultaat
// in src/lib/buildingOverlapFixes.js. Hier staan de herbruikbare delen: meshes per pand, het verwerken van de lijst.
import { findCoplanarOverlaps } from './coplanar.js';

export const NUDGE = 0.02; // m langs de normaal: ruim boven de dieptenauwkeurigheid, onzichtbaar op het oog

/** Meshes (voor findCoplanarOverlaps) per pand en deel: `<id>:wall`, `<id>:inner`, `<id>:roof`. Landmarks horen bij landmarks.js. */
export function buildingMeshes(buildings, positions) {
  const meshes = [];
  for (const b of buildings) {
    if (b.source !== 'bag' || b.landmark) continue;
    meshes.push({ name: `${b.id}:wall`, positions: positions.subarray(b.wallStart, b.wallStart + b.wallCount) });
    if (b.innerWallCount) meshes.push({ name: `${b.id}:inner`, positions: positions.subarray(b.innerWallStart, b.innerWallStart + b.innerWallCount) });
    meshes.push({ name: `${b.id}:roof`, positions: positions.subarray(b.roofStart, b.roofStart + b.roofCount) });
  }
  return meshes;
}

/** Handtekening van een pand: gesorteerde voetafdruk (10 cm), hoogte en daktype; gelijk = hetzelfde pand twee keer. */
const signature = (b) => `${b.footprint.slice(0, -1).map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).sort().join(';')}|${b.height}|${b.dakType}`;

/** Ids van panden die exact dezelfde voetafdruk/hoogte/daktype hebben als een eerder pand (de rest van de groep blijft). */
export function duplicateBuildingIds(buildings) {
  const seen = new Set(), dup = new Set();
  for (const b of buildings) {
    if (b.source !== 'bag' || b.landmark || !b.footprint?.length) continue;
    const s = signature(b);
    if (seen.has(s)) dup.add(b.id); else seen.add(s);
  }
  return dup;
}

/**
 * Berekent de fixes: dubbele panden (niet tekenen) en, voor de overige botsende paren, de driehoeken van het pand met het
 * hoogste id (die schuiven NUDGE langs hun normaal). Geeft { skip: [id], nudge: { id: { wall: [tri], inner: [tri], roof: [tri], n: [wallCount, innerCount, roofCount] } } }.
 */
export function computeBuildingFixes(buildings, positions, { eps = 0.005, minArea = 0.05, rounds = 4 } = {}) {
  const skip = duplicateBuildingIds(buildings);
  const live = buildings.filter((b) => !skip.has(b.id));
  const byId = new Map(buildings.map((b) => [b.id, b]));
  const nudge = {};
  const work = positions.slice(); // na elke ronde opnieuw meten: twee schuivers kunnen weer samenvallen (komt een enkele keer voor)
  for (let round = 0; round < rounds; round++) {
    const { pairs } = findCoplanarOverlaps(buildingMeshes(live, work), { eps, minArea });
    if (!pairs.length) break;
    const fresh = {};
    for (const p of pairs) {
      const [ia, ka] = p.a.split(':'), [ib, kb] = p.b.split(':');
      const aLoses = ia > ib || (ia === ib && p.ta > p.tb);
      const [id, kind, tri] = aLoses ? [ia, ka, p.ta] : [ib, kb, p.tb];
      const b = byId.get(id);
      const e = fresh[id] ?? (fresh[id] = { wall: [], inner: [], roof: [], n: [b.wallCount, b.innerWallCount ?? 0, b.roofCount] });
      if (!e[kind].includes(tri)) e[kind].push(tri);
    }
    applyBuildingFixes(buildings, work, { skip: [], nudge: fresh });
    for (const [id, f] of Object.entries(fresh)) {
      const e = nudge[id] ?? (nudge[id] = { wall: [], inner: [], roof: [], n: f.n });
      for (const k of ['wall', 'inner', 'roof']) e[k].push(...f[k]); // dubbele ids = meerdere schuiven
    }
  }
  for (const e of Object.values(nudge)) for (const k of ['wall', 'inner', 'roof']) e[k].sort((x, y) => x - y);
  return { skip: [...skip].sort(), nudge };
}

/**
 * Past de fixes toe op `positions` (op zijn plaats): schuift de aangewezen driehoeken NUDGE langs hun normaal.
 * Een pand waarvan het aantal vertices niet meer klopt (andere buildings.bin) wordt overgeslagen.
 * Geeft de Set ids die niet getekend moeten worden.
 */
export function applyBuildingFixes(buildings, positions, fixes) {
  const skip = new Set(fixes.skip);
  if (!fixes.nudge) return skip;
  for (const b of buildings) {
    const e = fixes.nudge[b.id];
    if (!e || b.source !== 'bag' || e.n[0] !== b.wallCount || e.n[1] !== (b.innerWallCount ?? 0) || e.n[2] !== b.roofCount) continue;
    const parts = { wall: b.wallStart, inner: b.innerWallStart, roof: b.roofStart };
    for (const kind of ['wall', 'inner', 'roof']) for (const t of e[kind]) nudgeTriangle(positions, parts[kind] + t * 9);
  }
  return skip;
}

function nudgeTriangle(P, i) {
  const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2];
  const vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-9) return;
  nx *= NUDGE / len; ny *= NUDGE / len; nz *= NUDGE / len;
  for (let k = 0; k < 9; k += 3) { P[i + k] += nx; P[i + k + 1] += ny; P[i + k + 2] += nz; }
}
