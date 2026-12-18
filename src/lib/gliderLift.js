// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/gliderLift.ts, aangepast voor GTA Grunn
// (TS → JS; thermiekbellen boven Groningse pleinen, parken en water i.p.v. Leuven; de knoppen (liftControls) staan in src/glijden.js).
import { MathUtils } from 'three';

export const ceiling = 320;

// Thermals over paved squares, parks and the water. The first is directly
// downrange of the Forum roof, so a hands-off launch crosses the rising air
// above the Grote Markt (x oost, z zuid, lokale meters).
export const thermals = [
  { x: 73, z: 56, r: 43, name: 'Grote Markt' },
  { x: -193, z: 189, r: 45, name: 'Vismarkt' },
  { x: 160, z: -40, r: 40, name: 'Martinikerkhof' },
  { x: -752, z: -672, r: 57, name: 'Kattenberg' },
  { x: -560, z: -520, r: 73, name: 'Noorderplantsoen' },
  { x: -300, z: -300, r: 50, name: 'Ossenmarkt' },
  { x: 330, z: -330, r: 55, name: 'Boterdiep' },
  { x: 40, z: 420, r: 61, name: 'Gedempte Zuiderdiep' },
  { x: -140, z: 960, r: 77, name: 'Stationsplein' },
  { x: 520, z: 300, r: 58, name: 'Oosterhaven' },
  { x: -620, z: 260, r: 65, name: 'Westerhaven' },
  { x: -1150, z: 520, r: 82, name: 'Hoendiep' },
];

export function thermalRise(distance, radius) {
  return 6.4 * (1 - MathUtils.smoothstep(distance / radius, 0.25, 1));
}

export function nearestThermal(p) {
  let centre = thermals[0],
    distance = Infinity;
  for (const t of thermals) {
    const d = Math.hypot(p.x - t.x, p.z - t.z);
    if (d < distance) {
      centre = t;
      distance = d;
    }
  }
  return { centre, distance, rise: thermalRise(distance, centre.r) };
}

// Arcade lift is available everywhere. A canopy takes time to settle on
// release, and the strength of the lift tapers near the flight ceiling.
export function climbResponse(previous, height, bank, forward, assist, descend, rise, dt) {
  const sink = 1.72 + Math.abs(bank) + Math.max(0, forward) * 1.3;
  const strength = assist ? Math.max(10.3, rise + 6.6) : rise;
  const target = descend ? -sink - 9 : strength - sink;
  const limit = Math.max(0, ceiling - height) * 0.43;
  const desired = Math.min(target, limit);
  return {
    rate: Math.min(limit, MathUtils.damp(previous, desired, descend ? 4.8 : 3.1, dt)),
    limited: target > limit,
  };
}
