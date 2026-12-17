import { bboxOf, pointInPolygon, distToSegment } from './polygon.js';

export const MONUMENT_RANGE = 8; // m
export const MONUMENT_DWELL = 2; // s stilstaan
export const STILL_SPEED = 0.5; // m/s

/** Lijst {text, footprint, box} van alle panden met een rijksmonument. */
export function monumentList(city) {
  return city.buildings.filter((b) => b.monument && b.footprint?.length >= 4).map((b) => ({
    text: monumentText(b), footprint: b.footprint, box: bboxOf(b.footprint),
  }));
}

/** "Rijksmonument · <naam> · <bouwjaar>" (of "Gemeentelijk monument · …"); ontbrekende delen vervallen. */
export function monumentText(b) {
  const gem = !!b.monument?.gemeentelijk;
  return [gem ? 'Gemeentelijk monument' : 'Rijksmonument', b.monument?.naam, Number.isFinite(b.bouwjaar) ? b.bouwjaar : null, gem ? 'bron: gemeente Groningen' : 'bron: RCE'].filter((v) => v != null && v !== '').join(' · ');
}

/** Afstand van (x, z) tot het pand (0 erin). */
export function distToBuilding(m, x, z) {
  if (pointInPolygon([x, z], m.footprint)) return 0;
  let best = Infinity;
  for (let i = 0; i < m.footprint.length - 1; i++) best = Math.min(best, distToSegment([x, z], m.footprint[i], m.footprint[i + 1]));
  return best;
}

/** Dichtstbijzijnde monument binnen `range` m, of null. */
export function nearestMonument(list, x, z, range = MONUMENT_RANGE) {
  let best = null, bd = range;
  for (const m of list) {
    if (x < m.box.minX - range || x > m.box.maxX + range || z < m.box.minZ - range || z > m.box.maxZ + range) continue;
    const d = distToBuilding(m, x, z);
    if (d <= bd) { bd = d; best = m; }
  }
  return best;
}

/**
 * Stilstaan-tracker: geeft de tekst terug zodra de auto ≥ MONUMENT_DWELL s stilstaat binnen bereik, anders null.
 * `update(car, dt)` met dt in seconden.
 */
export function createDwell(list) {
  let still = 0;
  return {
    update(car, dt, paused = false) {
      if (paused) { still = 0; return null; }
      still = Math.abs(car.speed) < STILL_SPEED ? still + dt : 0;
      if (still < MONUMENT_DWELL) return null;
      return nearestMonument(list, car.x, car.z)?.text ?? null;
    },
  };
}
