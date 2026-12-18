// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/mooring.ts, aangepast voor GTA Grunn
// Aangepast: (u, d) = wereld-x/-z, `heading` = vaarrichting (cos, sin), `p.yaw` = bronconventie (−spelerskoers). Zonder
// lesboot (lesson.ts) en zonder jachthaven: één bootje van de speler dat tussen de aanlegplekken (`berths`) verhuist.
// Een aanlegplek is { berth: {u, d, heading}, approach: {u, d, heading}, step: {x, z, yaw, height} }; `height` (voethoogte
// op de kade) wordt door de aanroeper uit surfaceY gevuld.
import { MathUtils } from 'three';
import { boatYaw } from './boating.js';

/** Het bootje van de speler: ligt op `berth` (een van de aanlegplekken) tot de speler het meeneemt. */
export function createVessel(boatName, spot) {
  return { boatName, ...spot };
}

const distance = (boat, { approach }) => Math.hypot(approach.u - boat.u, approach.d - boat.d);
/** De aanlegplek waar `boat` heen vaart: de lopende overgang, anders de dichtstbijzijnde. */
export function destination(boat, spots) {
  if (boat.transfer) return boat.transfer.destination;
  let nearest = boat.vessel;
  for (const spare of spots) if (distance(boat, spare) < distance(boat, nearest)) nearest = spare;
  return nearest;
}
export const berthDistance = (boat, spots) => distance(boat, destination(boat, spots));

export const REACH = 2.23;
export const inReach = (boat, spots) => berthDistance(boat, spots) <= REACH && Math.abs(boat.speed) < 3.2;

export function dockLabel(boat, spots) {
  const spot = destination(boat, spots);
  const where = spot.name ?? 'Steiger';
  if (inReach(boat, spots)) return where + ' · Aanleggen (E)';
  const metres = berthDistance(boat, spots);
  return metres <= REACH ? 'Vaar langzamer om aan te leggen' : where + ' · ' + Math.round(metres) + ' m';
}

/** Begin een overgang: aan boord gaan (p = speler op de kade) of van boord (zonder p). */
export function crossDeck(boat, spots, p) {
  const berth = p ? boat.vessel : destination(boat, spots);
  const { step } = berth;
  const aboard = 2.3;
  const slide = 3.15;
  const shore = p ? { ...step, x: p.x, z: p.z, yaw: p.yaw } : step;
  boat.transfer = {
    destination: berth,
    aboard,
    slide,
    boarding: !!p,
    time: 0,
    shore,
    start: { u: boat.u, d: boat.d, heading: boat.heading },
    duration: aboard + slide + (p ? 0 : 1.75),
  };
  boat.speed = boat.turn = boat.throttle = boat.blocked = 0;
}

export function boardingTime({ time, boarding, duration, aboard }) {
  return Math.min(aboard, boarding ? time : duration - time);
}

// The last few metres use the launch's lateral thruster. Line up in
// open water first so neither end sweeps through the neighbouring boat.
// Geeft `t.shore` terug als het bootje is aangelegd en de speler aan wal staat.
export function transferBoat(boat, p, dt) {
  const t = boat.transfer;
  const { berth, approach } = t.destination;
  const { aboard, slide } = t;
  t.time = Math.min(t.duration, t.time + dt);
  const way = t.boarding ? t.time : t.duration - t.time;
  const { lerp, smoothstep } = MathUtils;
  const clear = smoothstep(way, aboard, aboard + slide);
  const turn = smoothstep(way, aboard + slide, t.duration);
  const mix = (a, b, c) => lerp(lerp(a, b, clear), c, turn);
  const angle = t.start.heading - approach.heading;
  const heading = approach.heading + Math.atan2(Math.sin(angle), Math.cos(angle));
  const previous = boat.heading;
  boat.u = mix(berth.u, approach.u, t.start.u);
  boat.d = mix(berth.d, approach.d, t.start.d);
  boat.heading = mix(berth.heading, approach.heading, heading);
  const walk = smoothstep(way, 0, aboard);
  p.x = lerp(t.shore.x, boat.u, walk);
  p.z = lerp(t.shore.z, boat.d, walk);
  const delta = boatYaw(boat.heading) - t.shore.yaw;
  if (way <= aboard || t.boarding) p.yaw = t.shore.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * walk;
  else {
    p.yaw += Math.atan2(Math.sin(previous - boat.heading), Math.cos(previous - boat.heading));
    const look = t.shore.yaw + delta - p.yaw;
    p.yaw += Math.atan2(Math.sin(look), Math.cos(look)) * Math.min(1, dt * 3);
  }
  if (t.time < t.duration) return;
  boat.transfer = undefined;
  if (!t.boarding) {
    Object.assign(boat.vessel, t.destination); // het bootje blijft hier liggen
    return t.shore;
  }
}
