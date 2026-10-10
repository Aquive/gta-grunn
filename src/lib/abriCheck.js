import { ABRI } from '../abri.js';
import { CARRIAGEWAY, FORBIDDEN } from './abriGround.js';
import { nearestOnPolyline } from './abriPlacement.js';

/**
 * Controle van alle bushokjes tegen de eisen (zie validateAbris). Los van het plaatsingsalgoritme: alleen de uitkomst
 * {ax, az, face} wordt gemeten tegen de BGT-grond, gebouwen, water en de referentieweg (busroute/straat) per halte.
 */

const R = ABRI.roof;
/** Wereldpunt van lokaal (lx, lz) bij abri-oorsprong (ax, az) en draaiing `face` (lokale +z = open kant). */
export const toWorld = ({ ax, az, face }, lx, lz) => [ax + Math.cos(face) * lx + Math.sin(face) * lz, az - Math.sin(face) * lx + Math.cos(face) * lz];

/** Raster van lokale punten over het dak (x0..x1, z0..z1), `grow` m groter (negatief = kleiner). */
export function footprintSamples(pl, grow = 0, step = 0.25) {
  const out = [];
  const x0 = R.x0 - grow, x1 = R.x1 + grow, z0 = R.z0 - grow, z1 = R.z1 + grow;
  const nx = Math.max(1, Math.ceil((x1 - x0) / step)), nz = Math.max(1, Math.ceil((z1 - z0) / step));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) out.push(toWorld(pl, x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz));
  return out;
}

/** Afstand (m) van de voorrand (lokaal z1) in de open richting tot de eerste rijbaan; Infinity als die niet binnen `max` ligt. */
export function frontClearance(pl, site, max = 6, step = 0.1) {
  const fx = Math.sin(pl.face), fz = Math.cos(pl.face);
  let best = Infinity;
  for (const lx of [R.x0 + 0.1, (R.x0 + R.x1) / 2, R.x1 - 0.1]) {
    const [px, pz] = toWorld(pl, lx, R.z1);
    for (let d = 0; d <= max; d += step) if (CARRIAGEWAY.has(site.classAt(px + fx * d, pz + fz * d))) { best = Math.min(best, d); break; }
  }
  return best;
}

export const LIMITS = Object.freeze({
  parallelDeg: 10, // eis 2
  minClearance: 0.4, // eis 5: voorrand ≥ 0,4 m van de rijbaan
  maxRoadGap: 5, // eis 1: binnen 5 m vóór de abri begint de rijbaan (niet midden op een plein)
  facadeGap: 0.3, // eis 5: 0,3 m vrij van gevels
  axisReach: 8, // eis 1: voorrand ≤ halve wegbreedte + 8 m van de as van de eigen (bus)weg (parkeerstrook + fietspad + stoep)
  sideTol: 1.5, // eis 4: OSM-punt telt als 'aan één kant' als het ≥ 1,5 m uit de as ligt
});

/**
 * Controleer alle plaatsingen. `refs[i]` = referentieweg ({points} of {a, b}) van halte i, `site` = createSiteIndex(city).
 * @returns {{violations: Record<string, {i, name, x, z, why}[]>, counts: Record<string, number>, fallbacks: object[]}}
 */
export function validateAbris(stops, placements, refs, site) {
  const v = { r1: [], r2: [], r3: [], r4: [], r5: [], r6: [] };
  const add = (k, i, why) => v[k].push({ i, name: stops[i].name, x: stops[i].x, z: stops[i].z, why });
  const sides = [];
  placements.forEach((pl, i) => {
    const ref = refs[i];
    if (pl.fallback) add('r6', i, pl.fallback);
    if (!ref) { add('r1', i, 'geen weg gevonden'); sides.push(null); return; }
    const pts = ref.points ?? [ref.a, ref.b];
    const near = nearestOnPolyline(pts, pl.ax, pl.az);
    // eis 1: niet op rijbaan/fietspad/parkeervlak, niet in gebouw of water, naast de weg
    const bad = new Set();
    for (const [x, z] of footprintSamples(pl, -0.1)) {
      const c = site.classAt(x, z);
      if (c === 'water' || c === 'oever' || site.inWater(x, z)) bad.add('water');
      else if (FORBIDDEN.has(c)) bad.add(c);
      if (site.inBuilding(x, z)) bad.add('gebouw');
    }
    if (bad.size) add('r1', i, `staat op ${[...bad].join('/')}`);
    // afstand voorrand → rijbaan: BGT; ligt er geen BGT-rijbaan vóór de abri (busstation op 'verhard'), dan de OSM-as − halve breedte
    let clear = site.hasGround ? frontClearance(pl, site, LIMITS.maxRoadGap + 1) : Infinity;
    if (!Number.isFinite(clear)) clear = near.dist - R.z1 - (ref.width ?? 6) / 2;
    if (clear > LIMITS.maxRoadGap) add('r1', i, `voorrand ${clear.toFixed(1)} m van de rijbaan (max ${LIMITS.maxRoadGap})`);
    const axisGap = near.dist - R.z1, maxAxis = Math.max(3, (ref.width ?? 6) / 2) + LIMITS.axisReach;
    if (axisGap > maxAxis) add('r1', i, `voorrand ${axisGap.toFixed(1)} m van de as van ${ref.street ?? ref.name} (max ${maxAxis})`);
    // eis 2: lange zijde (lokaal x) evenwijdig aan de weg
    const lx = Math.cos(pl.face), lz = -Math.sin(pl.face);
    const ang = (Math.acos(Math.min(1, Math.abs(lx * near.dir[0] + lz * near.dir[1]))) * 180) / Math.PI;
    if (ang > LIMITS.parallelDeg) add('r2', i, `${ang.toFixed(0)}° scheef t.o.v. de weg`);
    // eis 3: open kant naar de weg
    const fx = Math.sin(pl.face), fz = Math.cos(pl.face);
    if ((near.point[0] - pl.ax) * fx + (near.point[1] - pl.az) * fz <= 0) add('r3', i, 'open kant van de weg af');
    // eis 4: abri aan dezelfde kant als het OSM-haltepunt
    const so = nearestOnPolyline(pts, stops[i].x, stops[i].z).offset;
    sides.push({ stop: Math.abs(so) >= LIMITS.sideTol ? Math.sign(so) : 0, abri: Math.sign(near.offset), road: ref.name });
    if (sides[i].stop && sides[i].stop !== sides[i].abri) add('r4', i, 'andere wegkant dan het OSM-haltepunt');
    // eis 5: afstand tot stoeprand en gevel
    if (clear < LIMITS.minClearance) add('r5', i, `voorrand ${clear.toFixed(2)} m van de rijbaan`);
    if (footprintSamples(pl, LIMITS.facadeGap).some(([x, z]) => site.inBuilding(x, z))) add('r5', i, `binnen ${LIMITS.facadeGap} m van een gevel`);
  });
  // eis 4: gelijknamige haltes aan weerszijden van dezelfde weg blijven aan weerszijden; abri's overlappen niet
  for (let i = 0; i < stops.length; i++) for (let j = i + 1; j < stops.length; j++) {
    const a = placements[i], b = placements[j];
    if (Math.hypot(a.ax - b.ax, a.az - b.az) < 4.5) add('r4', i, `overlapt met abri ${j} (${stops[j].name})`);
    if (stops[i].name !== stops[j].name || !sides[i] || !sides[j] || sides[i].road !== sides[j].road) continue;
    if (Math.hypot(stops[i].x - stops[j].x, stops[i].z - stops[j].z) > 200) continue;
    if (sides[i].stop && sides[j].stop && sides[i].stop !== sides[j].stop && sides[i].abri === sides[j].abri) add('r4', i, `zelfde kant als de overkant-halte ${j}`);
  }
  const counts = Object.fromEntries(Object.entries(v).map(([k, list]) => [k, new Set(list.map((e) => e.i)).size]));
  return { violations: v, counts, fallbacks: v.r6 };
}
