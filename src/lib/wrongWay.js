// Spookrijden (pure): rijdt de speler tegen de richting van een eenrichtingsstraat in?
// Alleen autowegen tellen (group 'road', access all/dest); de dichtstbijzijnde zo'n weg beslist, dus op een kruising
// met een tweerichtingsstraat (die dichterbij ligt) is er geen alarm. Rotondes zijn eenrichting en tellen gewoon mee.

export const WRONG_WAY = {
  minSpeed: 3,      // m/s: sneller dan stapvoets
  dot: -0.5,        // cos(hoek) tussen rijrichting en wegrichting: duidelijk tegen de richting in (> 120 graden)
  margin: 1.2,      // m naast de halve wegbreedte
  sustain: 1.5,     // s achtereen tegen de richting in voor de melding
  cooldown: 10,     // s tussen twee meldingen
  copRadius: 80,    // m: politie zo dichtbij ziet het
};

const CELL = 40;
const drivable = (r) => r.group === 'road' && r.points?.length >= 2 && r.access !== 'none' && r.kind !== 'busway';

/** Rasterindex van alle autowegsegmenten: {a, b, oneway, half}. */
export function createWrongWayIndex(roads) {
  const cells = new Map();
  for (const r of roads) {
    if (!drivable(r)) continue;
    const half = (r.width ?? 6) / 2;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i], b = r.points[i + 1];
      const seg = { a, b, oneway: !!r.oneway && !r.contra, half };
      for (let cx = Math.floor((Math.min(a[0], b[0]) - half) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + half) / CELL); cx++) {
        for (let cz = Math.floor((Math.min(a[1], b[1]) - half) / CELL); cz <= Math.floor((Math.max(a[1], b[1]) + half) / CELL); cz++) {
          const k = cx + ',' + cz;
          (cells.get(k) ?? cells.set(k, []).get(k)).push(seg);
        }
      }
    }
  }
  return cells;
}

/** Eenrichtingssegmenten waarop (x,z) valt als de dichtstbijzijnde autoweg; null als er geen is of hij tweerichtings is. */
function nearestSeg(cells, x, z) {
  let best = null, bestD = Infinity;
  for (const s of cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? []) {
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l2)) : 0;
    const d = Math.hypot(x - (s.a[0] + t * dx), z - (s.a[1] + t * dz));
    if (d < s.half + WRONG_WAY.margin && d < bestD) { bestD = d; best = s; }
  }
  return best;
}

/** Rijdt een voertuig op (x,z) met `heading` (vooruit = (sin h, -cos h)) en `speed` (m/s, negatief = achteruit) tegen de eenrichting in? */
export function isWrongWay(cells, x, z, heading, speed) {
  if (Math.abs(speed) < WRONG_WAY.minSpeed) return false;
  const s = nearestSeg(cells, x, z);
  if (!s?.oneway) return false;
  const sign = speed >= 0 ? 1 : -1;
  const vx = Math.sin(heading) * sign, vz = -Math.cos(heading) * sign;
  const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l = Math.hypot(dx, dz);
  if (l < 0.01) return false;
  return (vx * dx + vz * dz) / l < WRONG_WAY.dot;
}

/** Toestand over tijd: step(dt, car) → true op het moment dat een melding moet komen (na `sustain` s, dan `cooldown`). */
export function createWrongWayWatch(roads) {
  const cells = createWrongWayIndex(roads);
  const st = { t: 0, cool: 0, wrong: false };
  return {
    state: st,
    step(dt, car) {
      st.cool = Math.max(0, st.cool - dt);
      st.wrong = !!car && isWrongWay(cells, car.x, car.z, car.heading, car.speed ?? 0);
      st.t = st.wrong ? st.t + dt : 0;
      if (st.wrong && st.t >= WRONG_WAY.sustain && st.cool <= 0) { st.cool = WRONG_WAY.cooldown; return true; }
      return false;
    },
  };
}
