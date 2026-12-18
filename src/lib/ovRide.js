// Meerijden als passagier in de stadsbus (pure logica, geen three): halteomroep, haltenamen uit de GTFS, instap- en uitstappunten, stoel en blik.
// callText en stopRows zijn overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/busAnnouncement.ts, aangepast voor GTA Grunn
// (Nederlandse omroeptekst); de uitstapkeuze (exitSpot) volgt BusTrip.exit uit web/src/game/busTrip.ts (zelfde kandidaten, zelfde vrijloopcontrole),
// aangepast voor onze busmaten (lib/busDims.js) en rijrichting (voor = (sin h, -cos h), rechts = (cos h, sin h)).
import { BUS_DOORS } from './busDims.js';

/** Omroeptekst en bordlabel bij de huidige toestand van de bus: `here` = halte waar hij staat, `next` = volgende halte. */
export function callText({ here, next }) {
  const name = here ?? next ?? '';
  const label = !next ? 'EINDHALTE' : here ? 'HALTE' : 'VOLGENDE HALTE';
  const prefix = !next ? 'Eindhalte' : here ? 'Halte' : 'Volgende halte';
  return { name, label, spoken: name ? `${prefix}: ${name}` : prefix };
}

/**
 * Verdeel de haltenaam over twee regels op de gemeten breedte; knip nooit in een woord en pers de letters niet samen.
 * @param {(text: string) => number} measure
 */
export function stopRows(name, measure) {
  const width = 676;
  if (measure(name) <= width) return { rows: [name], size: 64 };
  let best = [name];
  let span = measure(name);
  for (let i = 1; i < name.length - 1; i++) {
    if (name[i] !== ' ') continue;
    const pair = [name.slice(0, i), name.slice(i + 1)];
    const widest = Math.max(...pair.map(measure));
    if (widest < span) { best = pair; span = widest; }
  }
  return { rows: best, size: Math.min(53, Math.floor((64 * width) / span)) };
}

/** Punt op afstand `t` langs een route (points [[x,z]], cum = cumulatieve lengtes). */
export function alongRoute(points, cum, t) {
  if (!points.length) return { x: 0, z: 0 };
  if (t <= 0) return { x: points[0][0], z: points[0][1] };
  for (let i = 1; i < points.length; i++) {
    if (cum[i] >= t) {
      const L = cum[i] - cum[i - 1] || 1, f = (t - cum[i - 1]) / L;
      return { x: points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f, z: points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f };
    }
  }
  const p = points[points.length - 1];
  return { x: p[0], z: p[1] };
}

/**
 * Haltenamen per halte van een route (zelfde volgorde als `route.stops`, afstanden t van het busmidden): de GTFS-halte
 * (officiële naam) die het dichtst bij de voordeur ligt, bij voorkeur een halte van deze lijn. Geen halte binnen `reach` → ''.
 * @param {{points, cum, stops: number[], label?: {ref?: string}, ref?: string}} route
 * @param {{x: number, z: number, name: string, lines?: string[]}[]} gtfsStops
 */
export function stopNames(route, gtfsStops, reach = 60) {
  const ref = route.label?.ref ?? route.ref ?? null;
  return (route.stops ?? []).map((t) => {
    const p = alongRoute(route.points, route.cum, t - BUS_DOORS[0]); // t = busmidden; de voordeur staat BUS_FRONT_DOOR m verder
    let best = null, bestD = Infinity;
    for (const g of gtfsStops ?? []) {
      const d = Math.hypot(g.x - p.x, g.z - p.z) - (ref && g.lines?.includes(ref) ? 15 : 0); // eigen lijn telt zwaarder
      if (d < bestD) { bestD = d; best = g; }
    }
    return best && bestD <= reach ? best.name : '';
  });
}

/** Halte waar de bus staat (`here`, alleen tijdens het halteren) en de volgende halte (`next`); `agent.nextStop` verspringt pas na het halteren. */
export function busCall(agent, names) {
  const i = agent.nextStop;
  if (i === undefined || i < 0) return { here: undefined, next: undefined };
  const stopped = agent.dwell > 0;
  const next = names[stopped ? i + 1 : i];
  return { here: stopped ? (names[i] || 'Halte') : undefined, next: next === undefined ? undefined : next || 'Halte' };
}

/** Lokaal busvlak (lx rechts, lz achter; voor = −z) naar wereld, bij midden (bx, bz) en rijrichting h. */
export function busToWorld(bx, bz, h, lx, lz) {
  const c = Math.cos(h), s = Math.sin(h);
  return { x: bx + lx * c - lz * s, z: bz + lx * s + lz * c };
}

/** Instapbereik: afstand van (px, pz) tot de voordeur (rechts voor) van een bus. */
export const BOARD_RANGE = 4.2;
export function doorDistance(bus, px, pz) {
  const d = busToWorld(bus.x, bus.z, bus.heading, 1.5, BUS_DOORS[0]);
  return Math.hypot(d.x - px, d.z - pz);
}
export function canBoard(bus, px, pz) {
  return !!bus && !bus.removed && bus.kind === 'bus' && bus.dwell > 0 && bus.speed < 0.3 && doorDistance(bus, px, pz) <= BOARD_RANGE;
}

/**
 * Waar de passagier uitstapt (wereldpunt + kijkrichting): rechts van de bus, bij de voor- of middendeur, op een open plek
 * met een vrij pad vanaf de deur. Zelfde kandidaten als BusTrip.exit in leuven.site. `open(x, z)` = begaanbaar.
 */
export function exitSpot(bus, open) {
  const { x, z, heading: h } = bus;
  const fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h);
  const at = (forward, side) => ({ x: x + fx * forward + rx * side, z: z + fz * forward + rz * side, heading: h + Math.PI / 2 });
  const offsets = [2.95, 2.4, 3.8, 1.92, 4.7, 5.6];
  let fallback = null;
  for (const forward of [-BUS_DOORS[0], -BUS_DOORS[1]]) {
    for (const side of offsets) {
      const p = at(forward, side);
      if (!open(p.x, p.z)) continue;
      fallback ??= p;
      let clear = true;
      for (let d = 1.3; d < side; d += 0.3) { const q = at(forward, d); if (!open(q.x, q.z)) { clear = false; break; } }
      if (clear) return p;
    }
  }
  if (fallback) return fallback;
  for (const forward of [2, -3, 6, -6]) for (const side of offsets) { const p = at(forward, side); if (open(p.x, p.z)) return p; }
  return at(0, 3);
}

/** Zitplaats (lokaal): rechts vooraan, naast de voordeur, ogen op zithoogte; kijkt naar voren. */
export const SEAT = { x: 0.75, y: 1.5, z: -2.9 };
export const LOOK_YAW = Math.PI * 0.62, LOOK_PITCH = 0.5;

/**
 * Oogpunt en kijkrichting van de passagier. `look` = {yaw, pitch} van de speler (relatief aan de bus); `sway` kleine
 * schommeling door het rijden (rad, m). Retour {x, y, z (wereld, y relatief aan het wegdek), yaw (heading, rotation.y = −yaw), pitch}.
 */
export function cabinEye(bus, look = { yaw: 0, pitch: 0 }, t = 0, sway = 1) {
  const p = busToWorld(bus.x, bus.z, bus.heading, SEAT.x, SEAT.z);
  const moving = Math.min(1, Math.abs(bus.speed) / 6) * sway;
  return {
    x: p.x, z: p.z,
    y: SEAT.y + 0.012 * Math.sin(t * 9.1) * moving,
    yaw: bus.heading + look.yaw + 0.004 * Math.sin(t * 2.3) * moving,
    pitch: look.pitch + 0.003 * Math.sin(t * 11.3) * moving,
  };
}

/** Kijkrichting bijwerken uit sturen/gas (A/D draait het hoofd, W/S kijkt omhoog/omlaag). Begrensd. */
export function stepLook(look, input, dt) {
  const yaw = Math.max(-LOOK_YAW, Math.min(LOOK_YAW, look.yaw + (input.steer ?? 0) * 1.6 * dt));
  const pitch = Math.max(-LOOK_PITCH, Math.min(LOOK_PITCH, look.pitch + (input.throttle ?? 0) * 0.9 * dt));
  return { yaw, pitch };
}

/** Nachtbus: de bestaande dienstregeling (lib/departures.js serviceFactor) dunt 's nachts uit; tussen 0:00 en 5:30 heet de rit "NACHTBUS". */
export function isNight(hours) {
  const h = ((hours % 24) + 24) % 24;
  return h < 5.5;
}
