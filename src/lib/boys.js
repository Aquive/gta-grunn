// Twee vaste jongens in de Kerkstraat bij nummer 86 (Hoogkerk): 8 en 10 jaar. Pure logica (geen three): vaste
// plekken op het trottoir, heen-en-weer lopen binnen enkele meters, stilstaan, wijken voor de speler en komen terug.
// Rendering via de gedeelde VAT-renderer (src/boys.js); geen deel van de menigte/dichtheidsbudget (pedestrians.js).
import { project } from './coords.js';
import { hash01 } from './horse.js';
import { BOY_CELLS, hexToLinear, partBit, pickLook } from './people.js';
import { distToPlayer } from './pedestrians.js';

/** Kerkstraat 86, 9745 CL Hoogkerk: PDOK Locatieserver (adres, WGS84), geprojecteerd zoals de rest van de kaart. */
export const KERKSTRAAT_86 = project(53.21926447, 6.50031652);

/**
 * Het huis staat aan de westzijde van de straat (voorgevel op x ≈ −4405); de wegrand ligt op x ≈ −4398,3.
 * BGT-grondlaag (ground.bin): trottoir (tegels/voetpad) ligt op x ≈ −4399,6…−4397,7 (rijbaan daarna); x < −4399,6 is erf
 * (voortuin). De jongens staan daarom op x ≈ −4399,0 / −4398,5, midden op het trottoir. z loopt langs de straat (zuid = +z).
 */
export const BOYS_HOME = { x: -4399.0, z: 14.6 };
/** Waar de speler hen kan vinden: op de rijbaan, 7 m ten oosten van het huis, kijkend naar het westen. */
export const BOYS_SPAWN = { x: -4394.6, z: 14.6, heading: -Math.PI / 2 };

export const BOY = { speed: 0.85, radius: 0.22, stopDist: 2.2, hitSpeed: 1.5, cooldown: 3, pushReturn: 0.9, maxAway: 12 };

/** Vaste verschijning. scale: kinderen in de menigte 0,55–0,70; 8 jaar iets kleiner, 10 jaar iets groter. */
export const BOY_SPECS = [
  { name: 'Daan (8)', age: 8, cell: BOY_CELLS.darkBlond, scale: 0.62, hair: '#7a5a2c', cap: null, backpack: true, dx: 0.0, dz: -1.1, span: 2.6, seed: 8 },
  { name: 'Sem (10)', age: 10, cell: BOY_CELLS.black, scale: 0.72, hair: '#0b0908', cap: null, backpack: false, dx: 0.5, dz: 1.2, span: 3.4, seed: 10 },
];

/** Look voor de VAT-renderer: pickLook als basis (zelfde velden als de menigte), dan vaste cel, maat en kleuren. */
export function boyLook(spec) {
  const base = pickLook(900 + spec.age, { age: 'child', female: false });
  let mask = 0;
  if (spec.backpack) mask |= partBit('backpack');
  if (spec.cap) mask |= partBit('cap');
  return {
    ...base, cell: spec.cell, scale: spec.scale, mask, accessory: spec.backpack ? 1 : 0, clip: 'walk', stoop: 0, pace: 1,
    hairRGB: hexToLinear(spec.hair), garmentRGB: hexToLinear(spec.cap ?? '#c03030'),
  };
}

/**
 * ?boys=1 (naast de spawn) of ?boys=x,z: zet de jongens daar neer (testen); null = op hun vaste plek.
 * @returns {{x:number, z:number}|null}
 */
export function parseBoysParam(search, spawn) {
  const q = new URLSearchParams(search);
  if (!q.has('boys')) return null;
  const v = q.get('boys');
  if (v === '1' || v === '') {
    const h = spawn.heading ?? 0;
    return { x: spawn.x + Math.sin(h) * 5, z: spawn.z - Math.cos(h) * 5 };
  }
  const m = v.split(',').map((t) => (t.trim() === '' ? NaN : Number(t)));
  return m.length === 2 && m.every(Number.isFinite) ? { x: m[0], z: m[1] } : null;
}

/** @returns {{boys: object[], step(dt, player?): number}} step geeft het aantal nieuwe aanrijdingen terug. */
export function createBoysSim({ home = BOYS_HOME, specs = BOY_SPECS } = {}) {
  const boys = specs.map((s, i) => {
    const hx = home.x + s.dx, hz = home.z + s.dz;
    return {
      id: i, name: s.name, hx, hz, lane: hz, span: s.span, seed: s.seed, look: boyLook(s),
      x: hx, z: hz, prevX: hx, prevZ: hz, heading: Math.PI, prevHeading: Math.PI, speed: 0, hidden: false,
      ox: 0, oz: 0, tz: hz, wait: 1 + 3 * hash01(s.seed, 0), n: 0, cooldown: 0,
    };
  });

  function step(dt, player = null) {
    let hits = 0;
    for (const b of boys) {
      b.prevX = b.x; b.prevZ = b.z; b.prevHeading = b.heading;
      b.hidden = false; // nooit onder de dichtheidsgrens: altijd zichtbaar
      if (b.cooldown > 0) b.cooldown -= dt;
      let stopped = false;
      if (player && Math.abs(b.x - player.x) < 8 && Math.abs(b.z - player.z) < 8) {
        const d = distToPlayer(b.x, b.z, player);
        if (d < BOY.radius) {
          if (b.cooldown <= 0 && Math.abs(player.speed ?? 0) > BOY.hitSpeed) { hits++; b.cooldown = BOY.cooldown; }
          const rx = Math.cos(player.heading), rz = Math.sin(player.heading);
          const side = (b.x - player.x) * rx + (b.z - player.z) * rz >= 0 ? 1 : -1;
          const push = 1.2 + BOY.radius;
          b.ox += rx * side * push; b.oz += rz * side * push;
        }
        if (d < BOY.stopDist) stopped = true;
      }
      // geduwd: terug naar de eigen plek zodra de speler weg is; nooit verder dan maxAway van huis
      const away = Math.hypot(b.ox, b.oz);
      if (away > BOY.maxAway) { b.ox = b.oz = 0; }
      else if (!stopped && away > 0) {
        if (away < 0.02) b.ox = b.oz = 0;
        else { const k = Math.min(1, (BOY.pushReturn * dt) / away); b.ox -= b.ox * k; b.oz -= b.oz * k; }
      }
      // heen en weer langs het trottoir, met pauzes
      let moving = false;
      if (!stopped) {
        if (b.wait > 0) b.wait -= dt;
        else {
          const rem = b.tz - b.lane, s = BOY.speed * dt;
          if (Math.abs(rem) <= s) {
            b.lane = b.tz; b.n++;
            b.tz = b.hz + (b.n % 2 ? 1 : -1) * b.span * (0.5 + 0.5 * hash01(b.seed, b.n));
            b.wait = 0.8 + 3.5 * hash01(b.seed, b.n + 50);
          } else { b.lane += Math.sign(rem) * s; moving = true; b.heading = rem > 0 ? Math.PI : 0; }
        }
      }
      b.x = b.hx + b.ox; b.z = b.lane + b.oz;
      b.speed = moving ? BOY.speed : 0;
      if (stopped && player) b.heading = Math.atan2(player.x - b.x, -(player.z - b.z)); // kijkt naar de speler
    }
    return hits;
  }
  return { boys, step };
}
