// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/boating.ts, aangepast voor GTA Grunn
// Aangepast: (u, d) zijn hier gewoon wereld-x en -z (er is geen vaartkom-assenstelsel), `heading` = vaarrichting
// (cos, sin) in dat vlak. `p.yaw` houdt de bronconventie (yaw = −heading − π/2 = −(spelerskoers)); main.js zet
// actor.heading = −p.yaw. Bronnen die Leuven-specifiek zijn zijn weggelaten: lesboot/skipper (lesson.ts), de
// kadewanden van de basin (north/south/quay), de jachthaven (marina) en de racepoorten (die zijn nu een optionele
// `course`-lijst, standaard leeg). De oeverafstand en de wateraanwezigheid komen van `env` (water + andere boten).
import { MathUtils } from 'three';

export const halfGate = 3.45;
export const boatYaw = (phi) => -Math.PI / 2 - phi;
// Afstand (m) die het casco tot de oever houdt: halve breedte van het bootje + wrijfstrook (bron: 2,26 m langs de kade).
export const BANK = 1.7;

export function castOff(vessel, { racing = false, course = [] } = {}) {
  return {
    ...vessel.berth,
    vessel,
    course,
    transfer: undefined,
    speed: 0,
    turn: 0,
    throttle: 0,
    look: 0,
    blocked: 0,
    gate: racing ? 0 : -1,
    time: 0,
    started: false,
  };
}

// Keep the same stretch of water, with room to turn in either direction:
// de boot gaat terug naar de aanlegplek (approach) die het dichtst bij ligt. A fresh trip also clears the wake and bank.
export function recoverBoat(boat, p, spots) {
  let best = boat.vessel.approach, bd = Infinity;
  for (const s of spots) {
    const d = Math.hypot(s.approach.u - boat.u, s.approach.d - boat.d);
    if (d < bd) { bd = d; best = s.approach; }
  }
  const fresh = { ...castOff(boat.vessel, { course: boat.course }), u: best.u, d: best.d, heading: best.heading };
  Object.assign(p, { x: best.u, z: best.d, yaw: boatYaw(best.heading), velocity: 0 });
  return fresh;
}

export function cruiseStatus(boat, bestRun) {
  const best = bestRun ? ' · Beste ' + bestRun.toFixed(1) + ' s' : '';
  const gates = boat.course;
  if (gates.length && boat.gate === gates.length) return 'Klaar · ' + boat.time.toFixed(1) + ' s' + best;
  if (boat.transfer) return boat.transfer.boarding ? 'Losmaken' : 'Aanleggen';
  if (boat.blocked > 0) return 'Achteruit of draai bij om los te komen';
  const gate = gates[boat.gate];
  if (!gate)
    return (boat.vessel?.boatName ?? 'Elektrisch bootje') + ' · ' + Math.round(3.6 * Math.abs(boat.speed)) + ' km/u' + best;
  const distance = Math.round(Math.hypot(gate.u - boat.u, gate.d - boat.d));
  return `Poort ${boat.gate + 1} / ${gates.length} · ${distance} m · ${boat.time.toFixed(1)} s`;
}

/**
 * Ligt er binnen r m van (x, z) land (of een ander niet-water)? Tast acht richtingen op afstand r en r/2 af met
 * wet(x, z). (De exacte oeverlijnen van rampGround.nearestShore zijn hiervoor te onbetrouwbaar: er liggen randjes
 * van aansluitende waterstukken midden in het water.) Eigen toevoeging voor GTA Grunn.
 */
export function nearBank(wet, x, z, r) {
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
    if (!wet(x + c * r, z + s * r) || !wet(x + c * r * 0.5, z + s * r * 0.5)) return true;
  }
  return false;
}

// Sweep overlapping discs along the keel. A margin leaves the rubbing
// strip outside the quay and the hulls of moored boats.
const launchKeel = [-1.52, 0, 1.52];

// Afstand van punt (x, z) tot de kiellijn (lengte 2·half, richting heading) van een andere boot.
function toKeel(x, z, o) {
  const c = Math.cos(o.heading), s = Math.sin(o.heading);
  const along = MathUtils.clamp((x - o.u) * c + (z - o.d) * s, -o.half, o.half);
  return Math.hypot(x - o.u - c * along, z - o.d - s * along);
}

/**
 * Kan de boot hier drijven? env = { wet(x, z), bank(x, z, r) → ligt een oever binnen r m, practice?, others?() →
 * [{ u, d, heading, half, rad }], ignore?: boot waar je naast mag liggen (eigen aanlegplek) }.
 */
export function afloat(u, d, phi, env, vessel) {
  const c = Math.cos(phi), s = Math.sin(phi);
  for (const a of launchKeel) {
    const x = u + c * a, z = d + s * a;
    if (!env.wet(x, z) || env.bank(x, z, BANK)) return false;
    if (env.practice?.blocks(x, z, 0)) return false;
    // Sweep against the other boats (rondvaartboten, roeiers, afgemeerde boten), leaving the active berth empty.
    for (const other of env.others?.() ?? []) {
      if (other.vessel && other.vessel === vessel) continue;
      if (toKeel(x, z, other) < other.rad + 1.1) return false;
    }
  }
  return true;
}

export function steer(boat, p, input, dt, env) {
  if (dt <= 0) return;
  const gates = boat.course;
  // Substeps also keep the helm and the braking distance stable on slower GPUs.
  const steps = Math.max(1, Math.ceil(dt * 90)),
    h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const { u, d, heading } = boat;
    if (boat.gate >= 0 && boat.gate < gates.length && (boat.started || input.forward !== 0)) {
      boat.started = true;
      boat.time += h;
    }
    boat.look = Math.max(0, boat.look - h);
    boat.blocked = Math.max(0, boat.blocked - h);
    boat.throttle = MathUtils.damp(boat.throttle, input.forward, input.forward * boat.speed < 0 ? 8 : 5.7, h);
    const style = boat.vessel?.style;
    const target = (style?.speed ?? 1) * boat.throttle * (boat.throttle < 0 ? 3.5 : input.sprint ? 10.3 : 6.25);
    boat.speed = MathUtils.damp(boat.speed, target, boat.speed * target < 0 ? 2.45 : input.forward ? 1.35 : 0.87, h);
    boat.turn = MathUtils.damp(boat.turn, input.strafe, input.strafe ? 7.8 : 9.6, h);
    const phi = heading + (style?.rudder ?? 1) * boat.turn * h * (1.64 - 0.065 * Math.abs(boat.speed));
    if (afloat(u, d, phi, env, boat.vessel)) boat.heading = phi;
    const dx = Math.cos(boat.heading) * h * boat.speed,
      dz = Math.sin(boat.heading) * h * boat.speed;
    if (afloat(u + dx, d + dz, boat.heading, env, boat.vessel)) {
      boat.u += dx;
      boat.d += dz;
    } else {
      // Slide parallel to the quay on a glancing contact. A direct approach
      // loses propulsion, leaving enough room to reverse or pivot on the spot.
      if (afloat(u + dx, d, boat.heading, env, boat.vessel)) {
        boat.u += dx;
        boat.speed *= Math.cos(boat.heading) ** 2;
      } else if (afloat(u, d + dz, boat.heading, env, boat.vessel)) {
        boat.d += dz;
        boat.speed *= Math.sin(boat.heading) ** 2;
      } else boat.speed = 0;
      boat.blocked = 0.75;
    }
    const next = gates[boat.gate];
    if (next && Math.abs(boat.u - next.u) < 0.88 && Math.abs(boat.d - next.d) < halfGate) boat.gate++;
    p.yaw -= boat.heading - heading;
    const delta = boatYaw(boat.heading) - p.yaw;
    if (!boat.look && (Math.abs(boat.speed) > 0.55 || input.strafe))
      p.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-h * 3.2));
  }
  p.x = boat.u;
  p.z = boat.d;
}
