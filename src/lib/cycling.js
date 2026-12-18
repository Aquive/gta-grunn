// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/cycling.ts, aangepast voor GTA Grunn
// (zelf fietsen: de motor-, bakkerij-ronde- en stationscircuit-takken zijn weggelaten; de fiets uit een rek gebruikt de
// parameters van `bike.taken`: wielbasis 1,11 m, achterwiel 0,55 m, wiel 0,343 m, crank 1,39). Puur, geen DOM.
// Conventie zoals in Leuven: yaw wijst naar (-sin yaw, -cos yaw); in Groningen is heading h = -yaw (zie rideBike.js).

export const wheelRadius = 0.344;
export const wheelbase = 1.08;
export const TAKEN = { length: 1.11, rear: 0.55, wheel: 0.343, crank: 1.39 };

function fits(nav, x, z, yaw) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  // Beide banden en het midden moeten vóór een bocht passen.
  for (const d of [-0.79, -0.41, 0, 0.41, 0.81]) {
    if (!nav.positionOpen({ x: x - d * s, z: z - d * c })) return false;
  }
  return true;
}

/** Eerste vrije stuurhoek rond `yaw` (afwisselend ±15°) waarop de fiets op `position` past; anders undefined. */
export function mount(nav, position, yaw) {
  for (let i = 0; i < 12; i++) {
    const heading = yaw + ((i % 2 ? 1 : -1) * Math.ceil(i * 0.5) * Math.PI) / 12;
    if (fits(nav, position.x, position.z, heading)) return heading;
  }
}

// Een korte wandeling naast de fiets moet op hetzelfde oppervlak blijven, ook tussen de eindpunten (bv. aan de rand van een brug).
function connected(nav, floor, from, to) {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.06);
  let y = floor(from.x, from.z);
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (to.x - from.x) * i / steps;
    const z = from.z + (to.z - from.z) * i / steps;
    const next = floor(x, z);
    if (!nav.positionOpen({ x, z }) || Math.abs(next - y) > 0.09) return false;
    y = next;
  }
  return true;
}

/** Plek waar de speler naast de fiets afstapt (rechts eerst), of undefined als er geen ruimte is. */
export function dismount(nav, floor, p, yaw) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  for (const side of [0.78, -0.78]) {
    const stop = { x: p.x + side * c, z: p.z - side * s };
    if (!connected(nav, floor, p, stop) || !fits(nav, stop.x, stop.z, yaw)) continue;
    const y = floor(stop.x, stop.z);
    const clear = [-0.16, 0.16].every((across) => [-0.14, 0.21].every((along) => {
      const x = stop.x + across * c - along * s;
      const z = stop.z - across * s - along * c;
      return nav.positionOpen({ x, z }) && Math.abs(floor(x, z) - y) < 0.08;
    }));
    if (clear) return stop;
  }
}

export function cycleMotion(yaw) {
  return { yaw, crank: 0, wheel: 0, frontWheel: 0, turn: 0, grade: 0, bank: 0, impact: 0, fallen: 0, kick: 0 };
}

export function parkBike({ x, z }, bike) {
  // Pedaal- en wielhoeken blijven, vork en frame staan recht.
  return { x, z, bike: { ...bike, turn: 0, bank: 0 } };
}

export function canRemount(nav, floor, p, parked) {
  return Math.hypot(p.x - parked.x, p.z - parked.z) < 1.6 &&
    connected(nav, floor, p, parked) && fits(nav, parked.x, parked.z, parked.bike.yaw);
}

/**
 * Eén stap. `input` = {forward -1..1, strafe -1..1 (rechts = +), yaw (gewenste koers, zonder muis: bike.yaw), sprint, surface}.
 * `p` = {x, z, yaw, velocity}. Zet bike.impact op de snelheid als de fiets ergens tegenaan rijdt.
 */
export function cycleStep(bike, nav, floor, p, input, elapsed) {
  // De binnenkomende snelheid geldt alleen voor dit frame.
  bike.impact = 0;
  if (elapsed <= 0) return;
  // Muis levert een gewenste koers; A/D sturen dezelfde vork. De beschikbare stuurhoek neemt af met de snelheid.
  const { length, rear } = TAKEN;
  const before = bike.yaw;
  const speed = Math.abs(p.velocity);
  const target = input.yaw - input.strafe * elapsed * (1.9 - 0.068 * speed);
  const diff = Math.atan2(Math.sin(target - before), Math.cos(target - before));
  const limit = elapsed * (3.25 - 0.15 * speed);
  const next = before + Math.max(-limit, Math.min(limit, diff));
  const steerSteps = Math.ceil(Math.abs(next - before) / 0.075);
  for (let i = 1; i <= steerSteps; i++) {
    const a = before + ((next - before) * i) / steerSteps;
    if (!fits(nav, p.x, p.z, a)) break;
    bike.yaw = a;
  }
  const rate = (bike.yaw - before) / elapsed;
  const dx = -Math.sin(bike.yaw), dz = -Math.cos(bike.yaw);
  const rise = floor(p.x + dx * (length - rear), p.z + dz * (length - rear)) - floor(p.x - dx * rear, p.z - dz * rear);
  const grade = Math.max(-0.35, Math.min(0.35, Math.atan2(rise, length)));
  bike.grade += (grade - bike.grade) * (1 - Math.exp(-elapsed * 15));
  bike.turn += (Math.atan2(rate * length, Math.max(3, speed)) - bike.turn) * (1 - Math.exp(-elapsed * 12));
  bike.bank +=
    (-Math.max(-0.32, Math.min(0.32, Math.atan((rate * p.velocity) / 9.81))) - bike.bank) *
    (1 - Math.exp(-elapsed * 6));
  const pedal = input.forward > 0.03, brake = input.forward < -0.03;
  const surface = input.surface === 'grass' ? 0.72 : input.surface === 'path' ? 0.91 : 1;
  const cruise = surface * (input.sprint ? 10.8 : 6.9) * Math.max(0, input.forward);
  const acceleration = pedal ? Math.max(-1, Math.min(input.sprint ? 4.1 : 2.98, (cruise - p.velocity) * 1.48)) : 0;
  let v = p.velocity;
  if (brake) v = Math.max(0, v + input.forward * elapsed * 8.6);
  else if (pedal || v > 0.05)
    v = Math.max(0, Math.min(12.5, v + elapsed * (acceleration - 0.22 - 0.008 * v * v - 7 * Math.sin(grade))));
  else v = 0;
  let travel = 0;
  const steps = Math.ceil((v * elapsed) / 0.081);
  for (let i = 0; i < steps; i++) {
    const d = (v * elapsed) / steps;
    if (!fits(nav, p.x + dx * d, p.z + dz * d, bike.yaw)) {
      bike.impact = v;
      v = 0;
      break;
    }
    p.x += dx * d;
    p.z += dz * d;
    travel += d;
  }
  p.yaw = bike.yaw;
  p.velocity = v;
  bike.wheel = (bike.wheel + travel / TAKEN.wheel) % (Math.PI * 2);
  if (pedal && acceleration > 0) bike.crank = (bike.crank + travel * TAKEN.crank) % (Math.PI * 2);
}

/**
 * Hoeveel een voetganger opzij moet voor een fietser (zijwaartse verplaatsing, 0 = even wachten, undefined = niets).
 * `p` en `walker` = {x, z}, `cycle` = {yaw}, `heading` = looprichting van de voetganger (Leuven-yaw), `warned` = na een belletje.
 */
export function makeRoom(p, cycle, walker, heading, warned) {
  const u = walker.x - p.x, v = walker.z - p.z, fx = -Math.sin(cycle.yaw), fz = -Math.cos(cycle.yaw);
  const ahead = fx * u + fz * v, across = -fz * u + fx * v;
  if (ahead < -0.75 || ahead > (warned ? 12 : 5.7) || Math.abs(across) > (warned ? 1.46 : 1.04)) return;
  const alignment = Math.cos(cycle.yaw - heading);
  if (Math.abs(alignment) < 0.54) {
    // Kruist hij achter de fietser langs of verlaat hij het pad? Gewoon doorlopen.
    const out = -fz * Math.sin(heading) + fx * Math.cos(heading);
    return ahead > 1 && across * out < -0.28 ? 0 : undefined;
  }
  return (across < 0 ? 1 : -1) * Math.sign(alignment) * (warned ? 1.64 : 1.03);
}

