// Rondvaartboten op de Diepenring (puur, geen three): een gesloten routelijn, boten op gelijke afstand, die elkaar niet
// inhalen, voor een beweegbare brug wachten tot hij openligt (en de brugwachter erom vragen) en dan doorvaren.
// De route zelf wordt gebakken door scripts/build-boat-route.mjs (lib/boatRouteData.js).
import { cumulative, pointOnLoop } from './boatRoute.js';

export const CRUISE = 2.7; // m/s (~10 km/u, rondvaart)
export const BOAT_LEN = 15; // m
export const STOP_BEFORE = 16; // m vóór het midden van de brug waar de boot wacht
export const NEED_OPEN = 16; // echte s dat het val nog open moet liggen om door te mogen
const ACCEL = 0.45, BRAKE = 0.9;

/**
 * @param {number[][]} route gesloten lus (laatste = eerste)
 * @param {{ count?: number, speed?: number, gates?: {s: number, half?: number, ready: () => boolean, request: () => void}[] }} opts
 *   gates: beweegbare bruggen op de route: s = booglengte van het brugmidden, ready() = open genoeg om door te varen.
 */
export function createFleet(route, { count = 6, speed = CRUISE, gates = [] } = {}) {
  const cum = cumulative(route), total = cum[cum.length - 1];
  const boats = Array.from({ length: count }, (_, i) => ({
    id: i, s: (i * total) / count + 40, v: speed, u: 0, d: 0, heading: 0, speed, waiting: false, vessel: undefined,
  }));
  const at = (s) => pointOnLoop(cum, route, s);
  const place = (b) => {
    const p = at(b.s), a = at(b.s - 4), c = at(b.s + 4);
    b.u = p.x; b.d = p.z; b.heading = Math.atan2(c.z - a.z, c.x - a.x);
  };
  boats.forEach(place);
  const ahead = (b, other) => (other.s - b.s + total) % total; // afstand van b naar other langs de route

  /** obstacles: [{ u, d }] — bv. de boot van de speler: wie er recht voor ligt wacht erachter. */
  function update(dt, obstacles = []) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.25);
    for (const b of boats) {
      let target = speed;
      // voorligger
      let gap = Infinity;
      for (const o of boats) if (o !== b) gap = Math.min(gap, ahead(b, o) - BOAT_LEN);
      for (const ob of obstacles) {
        const bow = at(b.s + BOAT_LEN / 2 + 3);
        const dd = Math.hypot(ob.u - bow.x, ob.d - bow.z);
        if (dd < 11) gap = Math.min(gap, dd - 3);
      }
      if (gap < 40) target = Math.min(target, Math.max(0, (gap - 6) * 0.28));
      // brug
      b.waiting = false;
      for (const g of gates) {
        const stop = g.s - (g.half ?? STOP_BEFORE) - BOAT_LEN / 2; // de boeg stopt op de wachtlijn
        const dist = (stop - b.s + total) % total;
        if (dist > 90) continue; // nog ver weg, of net voorbij de wachtlijn (dan is dist bijna `total`): doorvaren
        if (!g.ready()) {
          if (dist < 90) g.request?.();
          target = Math.min(target, Math.sqrt(2 * BRAKE * 0.7 * Math.max(0, dist - 0.5)));
          if (dist < 2.5) b.waiting = true;
        }
      }
      b.v += Math.max(-BRAKE * dt, Math.min(ACCEL * dt, target - b.v));
      if (b.v < 0.02 && target < 0.02) b.v = 0;
      b.s = (b.s + b.v * dt) % total;
      b.speed = b.v;
      place(b);
    }
  }
  return { boats, total, update, at, cum };
}

/** Booglengte van het routepunt het dichtst bij (x, z) en die afstand: { s, dist }. */
export function projectOnLoop(route, cum, x, z) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const dx = route[i + 1][0] - route[i][0], dz = route[i + 1][1] - route[i][1], l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - route[i][0]) * dx + (z - route[i][1]) * dz) / l2)) : 0;
    const d = Math.hypot(x - route[i][0] - dx * t, z - route[i][1] - dz * t);
    if (d < bd) { bd = d; best = cum[i] + Math.sqrt(l2) * t; }
  }
  return { s: best, dist: bd };
}
