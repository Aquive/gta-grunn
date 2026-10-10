import { createRoadIndex, nearestRoadSegment, roadNamesNear } from './nearestRoad.js';

/** Afstand (m) rond het busroutepunt waarbinnen de straatnaam van de halte moet voorkomen. */
const SAME_STREET_REACH = 12;

/** Zoekstraal (m) voor de naamloze-rijweg-terugval. */
const UNNAMED_REACH = 60;

/**
 * Wegsegment waar de open kant van een abri naartoe moet kijken per halte. Voorkeur: de busroute (bij gescheiden
 * rijbanen is de dichtstbijzijnde wegas vaak de verkeerde rijbaan), maar alleen als die route langs de eigen straat
 * van de halte loopt; een busroute binnen 20 m in een andere straat verliest van het dichtstbijzijnde wegsegment.
 */
export function abriRoadSegments(stops, { roads = [], busRoutes = [] } = {}) {
  const index = createRoadIndex(roads);
  // Terugval voor haltes zonder benoemde weg binnen 30 m (busstation): dichtstbijzijnde naamloze rijweg (busway/service) binnen 60 m
  const vehicleRoads = roads.filter((r) => !r.name && r.group === 'road');
  const anyIndex = vehicleRoads.length ? createRoadIndex(vehicleRoads, 50, '(naamloos)') : null;
  const busIndex = createRoadIndex(busRoutes.map((r) => ({ name: 'bus', points: r.points })));
  return stops.map((s) => {
    const own = nearestRoadSegment(index, s.x, s.z, 30) ?? (anyIndex ? nearestRoadSegment(anyIndex, s.x, s.z, UNNAMED_REACH) : null);
    const bus = nearestRoadSegment(busIndex, s.x, s.z, 20);
    if (!bus) return own;
    if (!own) return bus;
    return roadNamesNear(index, bus.point[0], bus.point[1], SAME_STREET_REACH).has(own.name) ? bus : own;
  });
}

/** Positie en draaiing van de abri: een halve meter van de weg, open voorkant (+z lokaal) naar het segment. */
export function abriPlacement(stop, seg) {
  let tx = 0, tz = 0;
  if (seg && seg.dist > 0.01) { tx = (seg.point[0] - stop.x) / seg.dist; tz = (seg.point[1] - stop.z) / seg.dist; }
  return { ax: stop.x - tx * 0.7, az: stop.z - tz * 0.7, face: tx || tz ? Math.atan2(tx, tz) : (stop.rot ?? 0) + Math.PI / 2, tx, tz };
}

/** Georiënteerd rechthoekig polygoon (gesloten ring). Lokale z = (sin rot, cos rot). */
export function orientedRect(cx, cz, halfW, halfL, rot) {
  const fx = Math.sin(rot), fz = Math.cos(rot), rx = Math.cos(rot), rz = -Math.sin(rot);
  const c = (w, l) => [cx + rx * w + fx * l, cz + rz * w + fz * l];
  const ring = [c(-halfW, -halfL), c(halfW, -halfL), c(halfW, halfL), c(-halfW, halfL)];
  ring.push(ring[0]);
  return ring;
}

/** Grondvlak van de abri (dak) in wereldcoördinaten; `fp` = ABRI_FOOTPRINT. */
export function abriRing({ ax, az, face }, fp) {
  return orientedRect(ax + Math.cos(face) * fp.cx, az - Math.sin(face) * fp.cx, fp.halfW, fp.halfL, face);
}
