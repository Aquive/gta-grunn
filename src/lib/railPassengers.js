// Reizigers op het perron bij een stilstaande trein (pure logica): uitstappers uit de deuren, wachtenden die vlak voor vertrek
// instappen. Het idee (twee uitstappers die uit het middenrijtuig het perron op lopen, twee wachtenden die plaatsmaken en
// instappen) komt uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/railPassengers.ts en
// stationPassengers.ts, aangepast voor GTA Grunn: geen vast perron in een eigen assenstelsel maar elke deur van elk rijtuig van
// de treinen uit lib/trainRun.js, met het perron aan de kant waar `onPlatform` een perron vindt. De poses zijn een functie van de
// verstreken stilstandtijd (geen toestand per reiziger), zoals lib/busBoarding.js.

export const WALK = 1.3;          // m/s
export const DOOR_OPEN = 2.0;     // s na het stilstaan: deuren open
export const BOARD_WINDOW = 24;   // s vóór vertrek: wachtenden stappen in
export const SIDE_OFFSET = 1.7;   // m van de spoorhartlijn: deurstap
export const WAIT_OFFSET = 3.6;   // m van de spoorhartlijn: wachtenden op het perron
export const MAX_FIGURES = 12;    // tegelijk zichtbaar
export const NEAR_RANGE = 90;     // m van de speler

function hash(n) { let h = (n | 0) * 2654435761 >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }

/**
 * Deuren van een treinstel aan de perronkant. `poses` = lib/trainRun.js carPoses; de rijtuigen zijn in trains.js op L0 = 20 m
 * gebouwd en in z geschaald met len/20 (deuren op ±(L0/2 − 0.15 − 2.6) = ±7.25 m; een kop heeft één deur, achterin; de module geen).
 * @returns {{x, z, rx, rz, fx, fz, car, k}[]} (rx, rz) = eenheidsvector naar het perron, (fx, fz) = langs de trein
 */
export function platformDoors(poses, onPlatform) {
  const out = [];
  poses.forEach((c, car) => {
    if (c.kind === 'module') return;
    const k = c.len / 20, offs = c.kind === 'cab' ? [-7.25 * k] : [-7.25 * k, 7.25 * k];
    const lx = -c.fz, lz = c.fx; // rechts van de rijrichting (x, z): (−fz, fx)
    for (const d of offs) {
      const px = c.x + c.fx * d, pz = c.z + c.fz * d;
      let side = 0;
      for (const s of [1, -1]) if (!side && onPlatform(px + lx * s * WAIT_OFFSET, pz + lz * s * WAIT_OFFSET)) side = s;
      if (!side) continue;
      out.push({ x: px, z: pz, rx: lx * side, rz: lz * side, fx: c.fx, fz: c.fz, car, k: out.length });
    }
  });
  return out;
}

const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/**
 * Figuren bij één trein.
 * @param {ReturnType<typeof platformDoors>} doors
 * @param {number} elapsed s sinds het stilstaan (kan < 0: de trein rijdt nog aan)
 * @param {number} remain s tot vertrek
 * @param {number} seed treinnummer-hash
 * @returns {{x, z, heading, walking}[]}
 */
export function platformFigures(doors, elapsed, remain, seed = 0) {
  const out = [];
  const face = (dx, dz) => Math.atan2(dx, -dz); // heading: voor = (sin h, −cos h)
  doors.forEach((d, i) => {
    const s = seed * 31 + i * 7;
    const away = hash(s) < 0.5 ? 1 : -1;              // naar welke kant langs het perron
    // uitstappers: 0–2 per deur, stappen één voor één uit en lopen weg langs het perron
    const nOut = Math.floor(hash(s + 1) * 3);
    for (let j = 0; j < nOut; j++) {
      const t0 = DOOR_OPEN + j * 1.1 + hash(s + 2 + j) * 0.8, t = elapsed - t0;
      if (t < 0) continue;
      const out1 = (WAIT_OFFSET + 0.8 - SIDE_OFFSET) / WALK;   // naar het perron toe
      const total = out1 + 11 / WALK;
      if (t > total) continue;
      const u = Math.min(t, out1) * WALK, v = Math.max(0, t - out1) * WALK;
      const lat = SIDE_OFFSET + u, along = away * v * (0.8 + 0.4 * hash(s + 9 + j));
      const hx = d.rx * (t < out1 ? 1 : 0) + d.fx * away * (t < out1 ? 0 : 1), hz = d.rz * (t < out1 ? 1 : 0) + d.fz * away * (t < out1 ? 0 : 1);
      out.push({ x: d.x + d.rx * lat + d.fx * along, z: d.z + d.rz * lat + d.fz * along, heading: face(hx, hz), walking: true });
    }
    // wachtenden: 0–2 per deur staan vanaf het perron ver van de deur, lopen in het laatste half minuut naar de deur
    const nIn = Math.floor(hash(s + 20) * 3);
    for (let j = 0; j < nIn; j++) {
      const off = (j + 1) * 1.1 * (hash(s + 21 + j) < 0.5 ? 1 : -1);        // langs de trein, naast de deur
      const start = BOARD_WINDOW - j * 3.2, run = (WAIT_OFFSET - SIDE_OFFSET + Math.abs(off)) / WALK;
      const t = start - remain;                                          // s sinds het wegloopstartpunt
      if (remain > start + 0.0) {
        out.push({ x: d.x + d.rx * WAIT_OFFSET + d.fx * off, z: d.z + d.rz * WAIT_OFFSET + d.fz * off, heading: face(-d.rx, -d.rz), walking: false });
        continue;
      }
      if (t > run || remain < 0) continue;
      const f = t / run, e = smooth(f);
      const lat = WAIT_OFFSET + (SIDE_OFFSET - WAIT_OFFSET) * e, along = off * (1 - smooth((f - 0.2) / 0.8));
      const dx = -d.rx * (WAIT_OFFSET - SIDE_OFFSET) - d.fx * off, dz = -d.rz * (WAIT_OFFSET - SIDE_OFFSET) - d.fz * off;
      out.push({ x: d.x + d.rx * lat + d.fx * along, z: d.z + d.rz * lat + d.fz * along, heading: face(dx, dz), walking: true });
    }
  });
  return out;
}
