// In- en uitstappen bij een bushalte (pure logica, geen three): haltetijd uit het aantal reizigers, deurstand en de
// looppaden van de reizigers. De simulatie (lib/traffic.js) zet bij het stilstaan `dwellTotal`; de tekenkant (busPassengers.js)
// leidt alles af uit de verstreken tijd, dus er is geen toestand per reiziger.
import { BUS_DOORS } from './busDims.js';

export const DWELL_MIN = 8, DWELL_MAX = 20;
export const DOOR_TIME = 0.9;      // s om de deuren te openen of te sluiten
export const WALK_SPEED = 1.35;    // m/s
export const MAX_PASSENGERS = 3;   // per richting per stop
export const NEAR_RANGE = 80;      // m van de speler: alleen dan figuren
export const MAX_FIGURES = 6;      // tegelijk zichtbaar
export const APPROACH = 7;         // m van de deur waar instappers starten
export const HW = 1.24;            // halve busbreedte

function hash(n) { let h = (n | 0) * 2654435761 >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }

/** Aantal in-/uitstappers en haltetijd voor een stop (deterministisch op bus-id en stopnummer). */
export function boardingPlan(busId, stopIndex) {
  const seed = busId * 131 + stopIndex * 7919 + 17;
  const board = Math.floor(hash(seed) * (MAX_PASSENGERS + 1));
  const alight = Math.floor(hash(seed + 1) * (MAX_PASSENGERS + 1));
  const dwell = Math.min(DWELL_MAX, Math.max(DWELL_MIN, 6 + 2.2 * (board + alight) + hash(seed + 2) * 2));
  return { board, alight, dwell };
}

/** Deurstand 0 (dicht) .. 1 (open) bij `left` s resterende en `total` s totale haltetijd. */
export function doorOpen(left, total) {
  if (!(total > 0) || !(left > 0)) return 0;
  const k = (v) => Math.min(1, Math.max(0, v));
  const openIn = k((total - left) / DOOR_TIME), closeIn = k((left - 0.2) / DOOR_TIME);
  const e = Math.min(openIn, closeIn);
  return e * e * (3 - 2 * e);
}

/**
 * Reizigers van een stop. `elapsed` = s sinds het stilstaan. Teruggegeven: lijst {x, z, heading, walking} in wereldcoördinaten
 * (alleen wie op dat moment zichtbaar is). Bus: midden (bx, bz), rijrichting `heading` (vooruit = (sin h, -cos h), rechts = (cos h, sin h)).
 */
export function passengersAt(plan, total, elapsed, bx, bz, heading) {
  const out = [];
  const fx = Math.sin(heading), fz = -Math.cos(heading), rx = Math.cos(heading), rz = Math.sin(heading);
  const at = (side, along) => [bx + rx * side + fx * along, bz + rz * side + fz * along];
  const open = DOOR_TIME + 0.2, last = total - DOOR_TIME - 0.4;
  // instappers: van de stoep schuin naar de voordeur (voor = −z in busruimte = negatieve BUS_DOORS)
  for (let k = 0; k < plan.board; k++) {
    const door = -BUS_DOORS[0];
    const sx = HW + APPROACH + k * 0.6, sa = door + 1.5 + k * 1.1;   // startpunt op de stoep, iets achter de deur
    const len = Math.hypot(APPROACH + k * 0.6, 1.5 + k * 1.1), dur = len / WALK_SPEED;
    const t0 = Math.min(open + k * 1.6, Math.max(0, last - dur)), u = (elapsed - t0) / dur;
    if (elapsed < 0 || u >= 1) continue;
    const p = Math.max(0, u);
    const [x, z] = at(sx + (HW + 0.1 - sx) * p, sa + (door - sa) * p);
    const [x0, z0] = at(sx, sa), [x1, z1] = at(HW + 0.1, door);
    out.push({ x, z, heading: Math.atan2(x1 - x0, -(z1 - z0)), walking: u > 0, role: 'in', k });
  }
  // uitstappers: uit de middendeur, de stoep op en weg
  for (let k = 0; k < plan.alight; k++) {
    const door = -BUS_DOORS[1], t0 = open + 0.3 + k * 1.3, dist = APPROACH + 1, dur = dist / WALK_SPEED;
    const u = (elapsed - t0) / dur;
    if (u < 0 || u >= 1.4) continue;      // loopt nog even door (tot 1,4 maal de afstand) en verdwijnt dan
    const side = HW + 0.1 + (dist * 0.8) * u, along = door - dist * 0.6 * u * (k % 2 ? -1 : 1);
    const [x, z] = at(side, along), [xs, zs] = at(HW + 0.1, door);
    out.push({ x, z, heading: Math.atan2(x - xs, -(z - zs)), walking: true, role: 'out', k });
  }
  return out;
}
