// Taxi's (pure): welke auto-agent een taxi is, standplaatsen en de debug-parameter ?taxi=x,z.

/** Aandeel taxi's onder de auto's (doel 10–15 %). */
export const TAXI_PERCENT = 12;

/** Deterministisch op agent-id: Knuth-hash, gelijkmatig verdeeld over opeenvolgende ids. */
export function isTaxi(id) {
  return ((Math.imul(id + 1, 2654435761) >>> 0) % 100) < TAXI_PERCENT;
}

/** Taxikleuren: zwart en donkerblauw (Groningse taxi's zijn meestal zwart). */
const TAXI_COLORS = ['#141518', '#141518', '#1b2a4e'];
export const taxiColor = (id) => TAXI_COLORS[id % TAXI_COLORS.length];

/**
 * Extra opties voor createTraffic: standplaatsen (OSM amenity=taxi, als props) en een vastgezette taxi voor de
 * inspectie (?taxi=x,z zet de eerste taxi stil op de dichtstbijzijnde taxiweg bij x,z).
 */
export function taxiOptions(city, search = '') {
  const q = new URLSearchParams(search);
  const taxiStands = (city.props ?? []).filter((p) => p.kind === 'taxi').map((p) => ({ x: p.x, z: p.z }));
  const opts = { taxiStands };
  const v = q.get('taxi');
  if (v) {
    const m = v.split(',').map(Number);
    if (m.length === 2 && m.every(Number.isFinite)) opts.pinTaxi = { x: m[0], z: m[1] };
  }
  return opts;
}
