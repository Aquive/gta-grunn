// Brugopeningen (puur, geen three): wanneer gaan de beweegbare bruggen open en in welke fase is een opening.
//
// NDW heeft geen binnenstadsdata (spikes/ndw-brugopeningen), dus een eigen deterministisch schema: alleen overdag,
// buiten de spits, per brug en per uur een kans op één opening; zelfde (brug, datum, uur) = zelfde opening, dus
// niets flikkert bij herladen. De duur volgt de werkelijkheid (4–6 min speltijd, NDW-mediaan 6 min), maar met de
// versnelde klok (standaard 1 speluur = 1 echte minuut) zou dat 4–6 echte seconden zijn: de opening duurt daarom
// minstens OPEN_REAL echte seconden (dan beslaat hij ~1,5 speluur). Met een echte klok (`?dayminutes=1440`) is het
// gewoon 4–6 min.
//
// Fasen (echte seconden): waarschuwen (rood-rood knippert, slagbomen dalen, verkeer stopt) → val/draaideel open →
// open → dicht → slagbomen omhoog. Uitvoer van phaseAt is alles wat de wereld nodig heeft (hoek, slagboom, lichten,
// wachten, botsing).

import { dayTypeOf } from './dayType.js';

/** Fasen in echte seconden. */
export const PHASE_S = Object.freeze({ warn: 10, raise: 14, lower: 14, clear: 7 });
/** Duur van een opening in echte seconden bij een versnelde klok [min, max]. */
export const OPEN_REAL = Object.freeze([75, 110]);
/** Duur in speltijd (minuten) [min, max]: zo lang als in het echt. */
export const OPEN_MINUTES = Object.freeze([4, 6]);
/** Hoek van het val (bascule) en het draaideel in radialen. */
export const LEAF_ANGLE = (75 * Math.PI) / 180, SWING_ANGLE = Math.PI / 2;
/** Kans per bedieningsuur op een opening (zomer = vaarseizoen april–oktober). */
export const OPEN_CHANCE = Object.freeze({ summer: 0.4, winter: 0.15 });

/**
 * Bedieningsvensters in speluren per dagtype, buiten de spits (werkdag 7–9 en 16–18 dicht voor de vaart).
 * Fictief maar plausibel (de gemeente publiceert per brug andere tijden; niet in open data).
 */
export const WINDOWS = Object.freeze({
  summer: Object.freeze({ wk: [[9, 16], [18, 19]], sa: [[9, 17]], su: [[10, 17]] }),
  winter: Object.freeze({ wk: [[9, 16]], sa: [[10, 16]], su: [] }),
});

const dayKey = ({ y, m, d }) => `${y}-${m}-${d}`;

/** Deterministisch getal in [0, 1) uit een tekst (FNV-1a + mix). */
export function hash01(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** 'summer' (april–oktober) of 'winter'. */
export const seasonOf = ({ m }) => (m >= 4 && m <= 10 ? 'summer' : 'winter');

/** 'wk' | 'sa' | 'su' (zondag en feestdagen), zoals lib/dayType.js. */
export const bridgeDayType = (date) => dayTypeOf(date);

/**
 * Duur van één opening in speluren. u ∈ [0, 1) kiest binnen de bereiken; hps = speluren per echte seconde
 * (0 = stilstaande klok: alleen de speltijdduur).
 */
export function openingHours(u, hps) {
  const game = (OPEN_MINUTES[0] + u * (OPEN_MINUTES[1] - OPEN_MINUTES[0])) / 60;
  const real = OPEN_REAL[0] + u * (OPEN_REAL[1] - OPEN_REAL[0]);
  return Math.max(game, hps > 0 ? real * hps : 0);
}

/**
 * Openingen van brug `id` op speldatum `date` ({y, m, d}): [{ start, end }] in speluren, oplopend, zonder overlap en
 * binnen de bedieningsvensters. hps: speluren per echte seconde (bepaalt de duur, zie openingHours).
 */
export function openingsOn(id, date, { hps = 24 / (24 * 60), chance = null } = {}) {
  const season = seasonOf(date), windows = WINDOWS[season][bridgeDayType(date)];
  const p = chance ?? OPEN_CHANCE[season], key = `${id}|${dayKey(date)}|`;
  const out = [];
  let free = -Infinity;
  for (const [w0, w1] of windows) {
    for (let h = w0; h < w1; h++) {
      if (hash01(key + h) >= p) continue;
      const start = h + hash01(key + h + 's') * 0.75, dur = openingHours(hash01(key + h + 'd'), hps);
      if (start < free || start + dur > w1) continue;
      out.push({ start, end: start + dur });
      free = start + dur + 0.25; // een kwartier speltijd tussen twee openingen
    }
  }
  return out;
}

/** Lopende opening op speluur `hours` uit een lijst van openingsOn, of null. */
export function openingAt(list, hours) {
  for (const o of list) if (hours >= o.start && hours < o.end) return o;
  return null;
}

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Gesloten brug: weg open, niets aan de hand. */
export const CLOSED = Object.freeze({ phase: 'dicht', leaf: 0, barrier: 0, lights: false, hold: false, leafOut: false, blocked: false });

/**
 * Toestand op `e` echte seconden na de start van een opening die `total` echte seconden duurt.
 * → { phase, leaf (0 dicht .. 1 open), barrier (0 omhoog .. 1 dicht), lights (rood-rood knippert), hold (verkeer
 *     wacht vóór de slagboom), leafOut (val/draaideel niet op zijn plek: botsing aan de randen, speler eraf),
 *     blocked (slagboom sluit de weg af) }.
 */
export function phaseAt(e, total) {
  const { warn, raise, lower, clear } = PHASE_S;
  total = Math.max(total, warn + raise + lower + clear + 5);
  if (!(e >= 0 && e < total)) return CLOSED;
  const tLower = total - clear - lower, tClear = total - clear;
  let phase, leaf = 0, barrier = 1;
  if (e < warn) { phase = 'waarschuwen'; barrier = smooth((e - 3) / (warn - 4)); } // 3 s alleen knipperen, dan dalen
  else if (e < warn + raise) { phase = 'openen'; leaf = smooth((e - warn) / raise); }
  else if (e < tLower) { phase = 'open'; leaf = 1; }
  else if (e < tClear) { phase = 'sluiten'; leaf = 1 - smooth((e - tLower) / lower); }
  else { phase = 'vrijgeven'; barrier = 1 - smooth((e - tClear) / (clear - 1)); }
  const lights = phase !== 'vrijgeven' || barrier > 0.5;
  return { phase, leaf, barrier, lights, hold: lights, leafOut: e >= warn && e < tClear, blocked: barrier > 0.3 };
}

/**
 * Hoeveel echte seconden blijft het val nog (vrijwel) helemaal open, gemeten op e na de start? 0 als het val niet open
 * ligt. Rondvaartboten varen alleen onder een open brug door als er nog genoeg tijd is (src/lib/boatFleet.js).
 */
export function openLeft(e, total) {
  const { warn, raise, lower, clear } = PHASE_S;
  total = Math.max(total, warn + raise + lower + clear + 5);
  if (!(e >= warn + raise * 0.9 && e < total)) return 0;
  return Math.max(0, total - clear - lower - e);
}

/** Het val wacht op het moment HOLD_E (knipperen, slagbomen nog omhoog) tot de brug leeg is, hooguit CLEAR_MAX s. */
export const HOLD_E = 3, CLEAR_MAX = 20;

/**
 * Een lopende opening, op echte tijd: begint op `sec - e` (e = al verstreken echte seconden), duurt `total` echte
 * seconden (+ wachttijd `delay`). Zo maakt een opening zich ook af als de speltijd stilstaat (?clock=0).
 */
export const newRun = (sec, e, total, key) => ({ t0: sec - e, total, delay: 0, key });

/**
 * Verstreken echte seconden van de opening op `sec`. Vanaf HOLD_E blijft hij staan zolang `occupied()` (auto's,
 * fietsers of voetgangers op het val) waar is, hooguit CLEAR_MAX s: eerst laten uitrijden, dan pas slagbomen dicht.
 * `occupied` wordt alleen aangeroepen als de opening in dat venster zit.
 */
export function runElapsed(run, sec, occupied = () => false) {
  let e = sec - run.t0 - run.delay;
  if (e >= HOLD_E && !run.released && run.delay < CLEAR_MAX) {
    if (occupied()) { run.delay = Math.min(CLEAR_MAX, sec - run.t0 - HOLD_E); e = sec - run.t0 - run.delay; }
    else run.released = true; // leeg: de slagbomen gaan dicht, niet meer wachten
  }
  return e;
}

/** Is de opening afgelopen op e echte seconden? */
export const runDone = (run, e) => !(e < Math.max(run.total, PHASE_S.warn + PHASE_S.raise + PHASE_S.lower + PHASE_S.clear + 5));

/**
 * Begint er nu een geplande opening? Alleen als de speltijd loopt (rate > 0: stilstaande tijd = niets nieuws) en de
 * opening niet al gedaan is (doneKey). → nieuwe run of null.
 */
export function scheduledRun(list, hours, rate, sec, dayKeyText, doneKey) {
  if (!(rate > 0)) return null;
  const o = openingAt(list, hours);
  if (!o) return null;
  const key = `${dayKeyText}|${o.start.toFixed(4)}`;
  if (key === doneKey) return null;
  return newRun(sec, (hours - o.start) / rate, (o.end - o.start) / rate, key);
}

/** Knipperlicht rood-rood: lamp k (0/1) brandt om en om, ~1,25 Hz per lamp. */
export const blinkOn = (k, seconds) => (Math.floor(seconds * 2.5) + k) % 2 === 0;

/**
 * Wachtlijn (gate { x, z, dx, dz, w }: punt op de lijn, inrijrichting, halve breedte): kruist een stap van
 * (x0, z0) naar (x1, z1) de lijn in de inrijrichting, binnen de breedte?
 */
export function crossesGate(gate, x0, z0, x1, z1) {
  const f0 = (x0 - gate.x) * gate.dx + (z0 - gate.z) * gate.dz, f1 = (x1 - gate.x) * gate.dx + (z1 - gate.z) * gate.dz;
  if (!(f0 < 0 && f1 >= 0)) return false;
  const t = f0 / (f0 - f1), mx = x0 + (x1 - x0) * t, mz = z0 + (z1 - z0) * t;
  return Math.abs((mx - gate.x) * -gate.dz + (mz - gate.z) * gate.dx) <= gate.w;
}

/**
 * Afstand (m) vóór een voertuig op (x, z) met kijkrichting (fx, fz) tot de wachtlijn, als hij er recht op afrijdt
 * (inrijrichting, binnen de breedte, ≤ maxAhead); anders Infinity.
 */
export function gateAhead(gate, x, z, fx, fz, maxAhead = 80) {
  if (fx * gate.dx + fz * gate.dz < 0.5) return Infinity;
  const rx = gate.x - x, rz = gate.z - z;
  const f = rx * gate.dx + rz * gate.dz;
  if (f <= 0 || f > maxAhead) return Infinity;
  if (Math.abs(rx * -gate.dz + rz * gate.dx) > gate.w) return Infinity;
  return f;
}

/**
 * Brugkeuze voor `?brugopen=`: '0' = uit, 'nu' = dichtstbijzijnde brug meteen open (test), anders schema.
 * @returns {'off' | 'now' | 'schedule'}
 */
export function brugOpenMode(search) {
  const v = new URLSearchParams(search).get('brugopen');
  if (v === '0' || v === 'uit') return 'off';
  if (v === 'nu' || v === 'now') return 'now';
  return 'schedule';
}
