// Treinritten bij Groningen hoofdstation in het spel (puur, geen three): welk materieel, welke ritten uit het
// GTFS-schema we tonen (plan), en waar elk rijtuig op een speltijd staat (pose).
//
// Tijd: de spelklok loopt standaard 60× (1 spelminuut per seconde, lib/dayclock.js). Treinen rijden in echte tijd
// (aanrijden ~50 s vanaf de rand, remmen, staan, optrekken), dus één rit houdt zijn spoor ~2 spelminuten × 60 bezet.
// Het schema (~30 ritten per speluur) past daar niet in: `planTrains` kiest per spoor de eerstvolgende rit die vrij
// baan heeft (eigen spoor + gedeelde aanloop), houdt het vertrek op de GTFS-tijd (bord klopt) en vervroegt de
// aankomst tot een speelbare standtijd. `trainsAt` (lib/trains.js) op het plan stuurt daarna de fasen.
import { T, trainsAt } from './trains.js';
import { pointAt, stopHead, platformLength, trainPath } from './trainTrack.js';

/** Rijdynamiek (m/s, m/s²): baanvak bij het station ~60 km/h, rustig remmen en optrekken. */
export const MOTION = { v: 16.7, brake: 0.5, accel: 0.6 };
/** Standtijd: minstens STAND_GAME spelminuten (GTFS heeft vaak aankomst = vertrek) en STAND_REAL echte seconden. */
export const STAND_GAME = 2.5, STAND_REAL = 25;
const GAP = 0.6; // m tussen twee rijtuigen (koppeling)

/** Afstand tot de stopplaats bij `tau` s vóór aankomst (eerst rijden op v, dan constant remmen). */
export function approachDist(tau, m = MOTION) {
  const tb = m.v / m.brake;
  if (tau <= 0) return 0;
  return tau <= tb ? 0.5 * m.brake * tau * tau : 0.5 * m.brake * tb * tb + m.v * (tau - tb);
}
/** Tijd (s) om `d` m af te leggen tot stilstand. */
export function approachTime(d, m = MOTION) {
  const tb = m.v / m.brake, db = 0.5 * m.brake * tb * tb;
  return d <= db ? Math.sqrt((2 * Math.max(0, d)) / m.brake) : tb + (d - db) / m.v;
}
/** Afgelegde afstand `tau` s na vertrek (optrekken tot v). */
export function departDist(tau, m = MOTION) {
  const ta = m.v / m.accel;
  if (tau <= 0) return 0;
  return tau <= ta ? 0.5 * m.accel * tau * tau : 0.5 * m.accel * ta * ta + m.v * (tau - ta);
}
export function departTime(d, m = MOTION) {
  const ta = m.v / m.accel, da = 0.5 * m.accel * ta * ta;
  return d <= da ? Math.sqrt((2 * Math.max(0, d)) / m.accel) : ta + (d - da) / m.v;
}

/** Kleuren per vervoerder: A = kast, B = band onder/deuren/kop. Arriva zoals de bussen (turquoise), NS geel/blauw. */
export const LIVERY = {
  NS: { a: '#ffc917', b: '#003082' },
  Arriva: { a: '#19b3bf', b: '#14467a' },
};
/** Rijtuiglengtes (m) per materieeltype. GTW: kop – aandrijfmodule – (tussenrijtuig) – kop. */
export const STOCK = {
  gtw: { name: 'GTW', cab: 18.4, mid: 15.4, module: 6.7 },
  spurt: { name: 'Spurt (GTW 2/8)', cab: 18.4, mid: 15.4, module: 6.7 },
  sng: { name: 'Sprinter (SNG)', cab: 25.0, mid: 24.2 },
  icng: { name: 'Intercity (ICNG)', cab: 23.6, mid: 20.6 },
};

const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };

/** Materieeltype uit vervoerder en treinsoort (de GTFS noemt geen materieel). */
export function stockFor(agency, kind) {
  if (agency === 'Arriva') return kind === 'Sneltrein' ? 'spurt' : 'gtw';
  return kind === 'Sprinter' ? 'sng' : 'icng';
}

const units = (stock, n) => { // één treinstel: n bakken (incl. koppen)
  const s = STOCK[stock];
  if (s.module) return n <= 2 ? ['cab', 'module', 'cab'] : ['cab', 'module', 'mid', 'cab'];
  return ['cab', ...Array(Math.max(0, n - 2)).fill('mid'), 'cab'];
};

/**
 * Samenstelling: { stock, colors, cars: [{kind:'cab'|'mid'|'module', len}] (kop vooraan), length }. Aantal bakken
 * deterministisch uit het treinnummer, begrensd door de perronlengte (min. één treinstel).
 */
export function consistFor({ agency, kind, no }, platformLen = Infinity) {
  const stock = stockFor(agency, kind), h = hash(no);
  const options = { // van lang naar kort
    gtw: [['gtw', 3, 2], ['gtw', 2, 2], ['gtw', 3, 1], ['gtw', 2, 1]],
    spurt: [['spurt', 3, 2], ['spurt', 3, 1]],
    sng: [['sng', 4, 2], ['sng', 3, 2], ['sng', 4, 1], ['sng', 3, 1]],
    icng: [['icng', 8, 1], ['icng', 5, 1]],
  }[stock];
  // voorkeur: GTW meestal 1 stel (2- of 3-delig), Spurt 1/4 dubbel, SNG 1/3 dubbel, ICNG 8-delig of 5-delig
  const pref = {
    gtw: h < 0.15 ? 0 : h < 0.55 ? 2 : 3,
    spurt: h < 0.25 ? 0 : 1,
    sng: h < 0.2 ? 0 : h < 0.35 ? 1 : h < 0.65 ? 2 : 3,
    icng: h < 0.5 ? 0 : 1,
  }[stock];
  const build = ([st, n, sets]) => {
    const s = STOCK[st], kinds = [];
    for (let k = 0; k < sets; k++) kinds.push(...units(st, n));
    const cars = kinds.map((c) => ({ kind: c, len: s[c] }));
    return { stock: st, colors: LIVERY[agency] ?? LIVERY.NS, cars, length: cars.reduce((a, c) => a + c.len, 0) + GAP * (cars.length - 1) };
  };
  for (let i = pref; i < options.length; i++) {
    const c = build(options[i]);
    if (c.length <= platformLen - 10 || i === options.length - 1) return c;
  }
  return build(options[options.length - 1]);
}

const sideDir = (side) => (side === 'w' ? 1 : -1); // binnenkomen van west = oostwaarts rijden (+s)
const exitDir = (side) => (side === 'w' ? -1 : 1);

/** Open kant van het spoor voor deze rit: kopsporen (4-7, buffer aan de westkant) rijden altijd via het oosten. */
const openSide = (route, side) => (route[side].open ? side : side === 'w' ? 'e' : 'w');

/**
 * Geometrie van één rit: paden voor aankomst (`pin`) en vertrek (`pout`), stopplaats van de kop, rijrichtingen en de
 * kopafstanden aanrijden (din: rand → stop) en uitrijden (dout: tot de staart voorbij het padeinde is).
 */
export function runLegs(route, entry, exit, len) {
  const pin = trainPath(route, entry, exit === entry ? (entry === 'w' ? 'e' : 'w') : exit);
  const pout = trainPath(route, entry === exit ? (exit === 'w' ? 'e' : 'w') : entry, exit);
  const dirIn = sideDir(entry), dirOut = exitDir(exit), stop = stopHead(route, dirIn, len);
  const start = dirOut === dirIn ? stop : stop - dirIn * len; // kopmaken: de staart wordt de kop
  const din = dirIn > 0 ? stop - pin.sMin : pin.sMax - stop;
  const dout = (dirOut > 0 ? pout.sMax - start : start - pout.sMin) + len;
  return { pin, pout, dirIn, dirOut, stop, start, din, dout };
}

/** Bezetting per graafkant {id: [t0, t1]} (spelminuten) van een rit, bemonsterd elke `step` s. */
function occupancy(legs, len, arr, dep, r, step = 2) {
  const occ = new Map();
  const mark = (path, a, b, t) => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    for (const sp of path.spans) {
      if (sp.s1 < lo || sp.s0 > hi) continue;
      const o = occ.get(sp.id);
      if (o) { o[0] = Math.min(o[0], t); o[1] = Math.max(o[1], t); } else occ.set(sp.id, [t, t]);
    }
  };
  const { pin, pout, dirIn, dirOut, stop, start, din, dout } = legs;
  const tIn = approachTime(din), tOut = departTime(dout);
  for (let tau = tIn; tau >= 0; tau -= step) { const h = stop - dirIn * approachDist(tau); mark(pin, h, h - dirIn * len, arr - tau * r); }
  mark(pin, stop, stop - dirIn * len, arr); mark(pin, stop, stop - dirIn * len, dep);
  for (let tau = 0; tau <= tOut + step; tau += step) { const h = start + dirOut * departDist(tau); mark(pout, h, h - dirOut * len, dep + tau * r); }
  return occ;
}

/**
 * Plan: het schema (zelfde vorm als public/trains.json) met alleen de ritten die het spel toont, per rij
 * [aankomst', vertrek', …] in spelminuten; kant-in/-uit omgezet naar een open kant van het spoor. Een rit valt af als
 * hij een graafkant (perronspoor, wissel, aanloop) binnen 4 s van een eerder gekozen rit zou bezetten.
 * @param {object} schedule trains.json
 * @param {Record<string, object>} routes trackRoutes(...)
 * @param {{rate?: number}} opts rate = spelminuten per echte seconde (60× klok = 1)
 */
export function planTrains(schedule, routes, { rate = 1, dayTypes = Object.keys(schedule?.days ?? {}) } = {}) {
  const r = rate > 0 ? rate : 1, margin = 4 * r;
  const days = {};
  let approach = 0, leave = 0;
  for (const dt of dayTypes) {
    const taken = new Map(); // kant-id → [[t0, t1], …]
    const out = [];
    for (const row of schedule.days[dt] ?? []) {
      const route = routes[row[T.PLATFORM]];
      if (!route) continue;
      const train = { agency: schedule.agencies[row[T.AGENCY]], kind: schedule.kinds[row[T.KIND]], no: row[T.NO] };
      const len = consistFor(train, platformLength(route)).length;
      const entry = openSide(route, row[T.SIDE] === 0 ? 'w' : 'e'), exit = openSide(route, row[T.EXIT] === 0 ? 'w' : 'e');
      const endsHere = schedule.places[row[T.TO]] === 'Groningen';
      const stand = Math.max(STAND_GAME, STAND_REAL * r, row[T.DEP] - row[T.ARR]);
      const dep = endsHere ? row[T.ARR] + stand : row[T.DEP], arr = Math.min(row[T.ARR], dep - stand);
      const legs = runLegs(route, entry, exit, len);
      const occ = occupancy(legs, len, arr, dep, r);
      let free = true;
      for (const [id, [a, b]] of occ) {
        if ((taken.get(id) ?? []).some(([c, d]) => a < d + margin && b > c - margin)) { free = false; break; }
      }
      if (!free) continue;
      for (const [id, iv] of occ) { const l = taken.get(id); if (l) l.push(iv); else taken.set(id, [iv]); }
      approach = Math.max(approach, approachTime(legs.din) * r);
      leave = Math.max(leave, departTime(legs.dout) * r);
      const nrow = row.slice();
      nrow[T.ARR] = arr; nrow[T.DEP] = dep; nrow[T.SIDE] = entry === 'w' ? 0 : 1; nrow[T.EXIT] = exit === 'w' ? 0 : 1;
      out.push(nrow);
    }
    out.sort((a, b) => a[T.ARR] - b[T.ARR]);
    days[dt] = out;
  }
  return { ...schedule, days, rate: r, approach: approach + 0.01, leave: leave + 0.01 };
}

const CUT = 1200; // 20:00: 's ochtends tellen de avondritten van vandaag niet, 's avonds de nachtritten van gisteren niet

/**
 * Treinen bij het station op spelminuut `minute` (0..1440) van een dag met dagtype `today` (gisteren `yesterday`):
 * `trainsAt` op het plan, met de nachtritten (>24:00) van gisteren uit het schema van gisteren.
 */
export function activeTrains(plan, minute, today, yesterday = today) {
  const opts = { approach: plan.approach, leave: plan.leave };
  const cache = plan._cache ?? (plan._cache = new Map());
  const ck = `${today}|${yesterday}|${minute < 720 ? 0 : 1}`;
  let days = cache.get(ck);
  if (!days) {
    const td = plan.days[today] ?? [], yd = plan.days[yesterday] ?? [];
    const rows = minute < 720
      ? [...yd.filter((r) => r[T.ARR] >= CUT).map((r) => { const n = r.slice(); n[T.ARR] -= 1440; n[T.DEP] -= 1440; return n; }), ...td.filter((r) => r[T.ARR] < CUT)]
      : td.slice();
    rows.sort((a, b) => a[T.ARR] - b[T.ARR]);
    days = { q: rows };
    cache.set(ck, days);
  }
  return trainsAt({ ...plan, days }, minute, 'q', opts);
}

/**
 * Kop-positie voor een trein uit `activeTrains`: { path, s (kop), dir (+1 oostwaarts), consist } of null als hij (nog)
 * buiten het pad is.
 */
export function trainHead(train, route, minute, rate = 1) {
  const consist = consistFor(train, platformLength(route)), len = consist.length;
  const L = runLegs(route, train.entry, train.exit, len);
  if (train.phase === 'approach') {
    const d = approachDist((train.arr - minute) / rate);
    if (d > L.din + 1e-6) return null;
    return { path: L.pin, s: L.stop - L.dirIn * d, dir: L.dirIn, consist };
  }
  if (train.phase === 'stand') return { path: L.pin, s: L.stop, dir: L.dirIn, consist };
  const d = departDist((minute - train.dep) / rate);
  if (d > L.dout) return null;
  return { path: L.pout, s: L.start + L.dirOut * d, dir: L.dirOut, consist };
}

/**
 * Plaats per bak: { kind, x, z, fx, fz (eenheidsrichting naar voren in rijrichting; koppen: neus naar buiten), len,
 * b: [[x,z],[x,z]] draaistelpunten }. De bak ligt als koorde tussen zijn twee draaistellen op de rijlijn.
 */
export function carPoses(path, head, dir, cars) {
  const out = [];
  let off = 0;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i], inset = Math.min(3, c.len * 0.2);
    const sf = head - dir * off, sb = sf - dir * c.len;
    const p1 = pointAt(path, sf - dir * inset), p2 = pointAt(path, sb + dir * inset);
    let fx = p1[0] - p2[0], fz = p1[1] - p2[1];
    const l = Math.hypot(fx, fz) || 1;
    fx /= l; fz /= l;
    const flip = c.kind === 'cab' && i === cars.length - 1 && i > 0; // achterste kop kijkt naar achteren
    const tailOfSet = c.kind === 'cab' && i > 0 && i < cars.length - 1 && cars[i + 1]?.kind === 'cab'; // dubbeltractie: koppelende koppen
    const back = flip || tailOfSet;
    out.push({ kind: c.kind, len: c.len, x: (p1[0] + p2[0]) / 2, z: (p1[1] + p2[1]) / 2, fx: back ? -fx : fx, fz: back ? -fz : fz, b: [[p1[0], p1[1]], [p2[0], p2[1]]] });
    off += c.len + GAP;
  }
  return out;
}
