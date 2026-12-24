// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), shared/kerstmarkt.ts + shared/kerstmarkt.json, aangepast voor GTA Grunn
// (TS → JS; plein = Grote Markt i.p.v. Ladeuzeplein; ligging `centre` door zoekscript gekozen, zie docs/map.md Kerstmarkt;
// winterFixtures/marketTop/arrival/boarding vervallen: botsing via stallRect-polygonen van src/market.js).
import { stallRect, polylineDistance } from '../market.js';
import { findMouths } from './marketMouths.js';

// Lokaal assenstelsel (u, d) van de markt; +u = rechts, +d = voorwaarts. `centre` = positie en draaiing op de Grote Markt.
// Met yaw 90°: d = oost (+x), u = noord (−z). Opnieuw geschikt (fix kerstplek): de markt staat midden op het plein tussen het
// Stadhuis en de bomen voor de Martinikerk, met de ijsbaan aan de noordkant; alle mondingen (Gelkingestraat, Oosterstraat/
// Poelestraat, Naberstraat, Sint Jansstraat-/Martinikerkhofzijde, Oude Ebbingestraat-zijde, Herestraat/Waagstraat-zijde) blijven
// vrij: zie `marketCorridors` en tests/kerstmarkt.test.js. Ligging met een zoekscript gekozen (kramen in banen rond rad, tunnel en toren).
export const centre = { x: 80, z: 72, yaw: Math.PI / 2 };
export const wheel = { u: 0.5, d: -4, radius: 10.1, height: 13.42, seats: 16 };
export const tunnel = { u: -18, d: 0, span: 10, width: 4.8 };
export const pyramid = { u: -20, d: 14 };
/** Ijsbaan (Winterstad): w langs u, l langs d. */
export const rink = { u: 20.6, d: -9, w: 13, l: 26 }; // zuidelijk van de fontein op de Grote Markt

export function frameOf(c = centre) {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return {
    point: (u, d, turn = 0) => ({ x: c.x + u * cs + d * sn, z: c.z - u * sn + d * cs, yaw: c.yaw + turn }),
    local: (p) => ({ u: (p.x - c.x) * cs - (p.z - c.z) * sn, d: (p.x - c.x) * sn + (p.z - c.z) * cs }),
  };
}
const frame = frameOf();
export const marketPoint = frame.point;
export const marketLocal = frame.local;

/** @type {{u:number,d:number,turn:number,kind:number,tent:boolean}[]} */
export const stalls = [];
/** Rij kramen op d; `back` = kijkt naar −d (π); `us` = posities langs u; soort loopt door vanaf `seed`; `tent` = feesttenten (doek). */
function row(d, back, us, seed, tent = false) {
  us.forEach((u, i) => stalls.push({ u, d, turn: back ? Math.PI : 0, kind: (i + seed) % 6, tent }));
}
// Banen: rij op D (kijkt +d) en rij op D + 8 (kijkt −d) met een gangpad ertussen; banen om de 16 m.
const P = (from, n) => Array.from({ length: n }, (_, i) => +(from + i * 4.82).toFixed(2));
row(-28, false, P(-12.02, 7), 0);
row(-20, true, P(-31.3, 10), 2, true);
row(-12, false, P(-31.3, 10), 4);
row(-4, true, P(-31.3, 2), 0);
row(4, false, P(-7.2, 5), 2, true);
row(12, true, [...P(-12.02, 3), ...P(21.72, 4)], 4);
row(20, false, P(7.26, 3), 0);
row(28, true, [...P(-31.3, 3), ...P(-7.2, 3)], 2, true);
export const firs = [
  [3.5, 11, 0.91], [-25, 0.5, 1.34], [-11.5, 17, 1.06], [11, 15.5, 0.96], [-23.5, 6.5, 1.23], [2, 20, 0.86], [-17.5, -28, 1.42],
  [-26.5, 11, 0.82], [-26.5, 17, 1.05], [23, 17, 1.61], [-31, 14, 0.92], [-16, 27.5, 1.1], [29, 17, 1.53], [-31, 20, 0.88],
  [24.5, 23, 1.27], [36.5, -5.5, 1.12], [36.5, 0.5, 1.92], [20, 27.5, 0.91], [36.5, -11.5, 1.34], [36.5, -17.5, 1.06],
  [36.5, -23.5, 0.96], [36.5, -29.5, 1.23],
];
/** Groningse etiketten per kraamsoort (volgorde = modellen Waren0..5 uit Kerstmarkt.glb). */
export const STALL_TITLES = ['Oliebollen', 'Glühwein', 'Groninger koek', 'Chocolademelk', 'Kaarsen', 'Kerstballen'];

// --- Rad ------------------------------------------------------------------------------------------------------------
export const step = (Math.PI * 2) / wheel.seats;
export const angularSpeed = (2 * Math.PI) / 40;
// Een start of stop duurt één interval tussen opeenvolgende gondels op volle snelheid.
const driveRate = angularSpeed ** 2 / step;
const turn2 = Math.PI * 2;
export class WheelMotion {
  constructor(still = false) {
    this.still = still;
    this.angle = 0;
    this.speed = 0;
    this.cabins = Array.from({ length: wheel.seats }, (_, i) => ({
      u: wheel.u + wheel.radius * Math.sin(i * step), y: wheel.height - wheel.radius * Math.cos(i * step), roll: 0, rate: 0,
    }));
  }
  update(dt, running) {
    const target = running ? angularSpeed : 0;
    if (this.still) this.speed = target;
    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      const delta = Math.min(driveRate * h, Math.max(-driveRate * h, target - this.speed));
      const accel = h > 0 ? delta / h : 0;
      this.angle = (this.angle + (this.speed + delta * 0.5) * h) % turn2;
      this.speed += delta;
      for (let i = 0; i < this.cabins.length; i++) {
        const tub = this.cabins[i];
        const a = this.angle + i * step;
        const x = wheel.radius * Math.sin(a), down = wheel.radius * Math.cos(a);
        tub.u = wheel.u + x;
        tub.y = wheel.height - down;
        if (this.still) continue;
        // Schijnbare zwaartekracht op de slinger: de gondel slingert terug door de verticaal en dempt uit.
        const lateral = x * this.speed ** 2 - down * accel;
        const vertical = 9.81 + down * this.speed ** 2 + x * accel;
        const torque = lateral * Math.cos(tub.roll) - vertical * Math.sin(tub.roll);
        tub.rate += (torque / 1.7 - 1.68 * tub.rate) * h;
        tub.roll += tub.rate * h;
      }
    }
  }
}

// --- Wandelaars tussen de kramen --------------------------------------------------------------------------------------
// Heen en terug door de gangpaden tussen de banen (u van/tot, d = gangpad ± 1,4 m).
const aisleLoop = (u0, u1, d) => [[u0, d - 1.4], [u1, d - 1.4], [u1, d + 1.4], [u0, d + 1.4], [u0, d - 1.4]];
const loopsLocal = [aisleLoop(-33.6, 15.9, -24), aisleLoop(-33.6, -12, -8), aisleLoop(-14.32, 13.68, 8), aisleLoop(-10.1, 10.9, 24)];
/** Gesloten wandellussen in wereldcoördinaten [[x,z],…]. */
export const winterWalks = (f = frame) => loopsLocal.map((loop) => loop.map(([u, d]) => { const p = f.point(u, d); return [p.x, p.z]; }));

/** Lus met cumulatieve lengte; `at(s)` geeft positie en looprichting (heading zoals people.js: atan2(dx, dz)-conventie van de actor, zie kerstmarktLife). */
export function loopPath(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = cum[cum.length - 1];
  return {
    length,
    at(s) {
      s = ((s % length) + length) % length;
      let i = 1;
      while (i < cum.length - 1 && cum[i] < s) i++;
      const a = points[i - 1], b = points[i], t = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: b[0] - a[0], dz: b[1] - a[1] };
    },
  };
}

/** Verkopers en klanten bij de kramen (wereldcoördinaten + zaad). */
export function stallSpots(f = frame) {
  return stalls.flatMap(({ u, d, turn }, i) => {
    const facing = Math.cos(turn);
    const seller = { ...f.point(u + 0.42, d + 0.75 * facing, turn), seed: i + 30 };
    if (i % 3 === 0) return [seller];
    const shopper = { ...f.point(u - 0.54, d + 2.49 * facing, turn + Math.PI - 0.15), seed: i + 122 };
    return i % 4 === 0 ? [seller, shopper, { ...f.point(u + 0.39, d + 2.85 * facing, turn + Math.PI + 0.24), seed: i + 178 }] : [seller, shopper];
  });
}

// --- Plaatsing op de Grote Markt ------------------------------------------------------------------------------------
/** Winterstad en de kerstmarkt op de Grote Markt: 27 november t/m 3 januari (speldatum {y,m,d}). */
export function kerstmarktSeason(date) {
  if (!date) return false;
  return date.m === 12 || (date.m === 11 && date.d >= 27) || (date.m === 1 && date.d <= 3);
}
/** Open (kramen bemand, mensen): dagelijks 11:00-21:00. */
export const kerstmarktOpen = (hours) => hours >= 11 && hours < 21;

const ringAt = (f, u, d, turn, w, l) => { const c = f.point(u, d, turn); return stallRect(c.x, c.z, c.yaw, w, l); };
/** Voetafdrukken (wereldringen) van alles wat bots: kramen 4,52×3,12, rad 22,4×8,35, tunnel, kersttoren, ijsbaan (+0,5 m rand), dennen. */
export function footprints(f = frame) {
  return {
    wheel: ringAt(f, wheel.u, wheel.d, 0, 22.4, 8.35),
    tunnel: ringAt(f, tunnel.u, tunnel.d, 0, tunnel.width + 0.5, tunnel.span),
    pyramid: ringAt(f, pyramid.u, pyramid.d, 0, 7.3, 7.3),
    rink: ringAt(f, rink.u, rink.d, 0, rink.w + 1, rink.l + 1),
    stalls: stalls.map((s) => ringAt(f, s.u, s.d, s.turn, 4.52, 3.12)),
    firs: firs.map(([u, d, k]) => ringAt(f, u, d, 0, 1.66 * k, 1.66 * k)),
  };
}

// --- Vrije mondingen ---------------------------------------------------------------------------------------------------
/** Extra afstand (m) van rad, tunnel, kersttoren en ijsbaan tot een corridor: de grote elementen blijven weg van de straatkant. */
export const BIG_MARGIN = 4;
/** Corridors (lib/marketMouths.js) van alle straten die op het plein rond de markt uitkomen. */
export const marketCorridors = (city, c = centre) => findMouths(city, { centre: c, radius: 110 });
/** Raakt `ring` een corridor (binnen halve breedte + `extra`)? */
export function inCorridor(ring, corridors, extra = 0) {
  for (const m of corridors ?? []) if (polylineDistance(ring, m.line) < m.half + extra) return true;
  return false;
}

/**
 * Wat blijft over op deze ligging? `isClear(ring)` komt uit market.js (gebouwen, wegen, bomen); `corridors` (marketCorridors) houden
 * de mondingen vrij: niets in een corridor, en rad/tunnel/kersttoren/ijsbaan ook nog BIG_MARGIN m ervandaan.
 * Rad, tunnel en kersttoren moeten vrij zijn (`required`); wat niet vrij is wordt niet gebouwd.
 */
export function fitLayout(f, isClear, { corridors = [] } = {}) {
  const fp = footprints(f);
  const small = (r) => isClear(r) && !inCorridor(r, corridors);
  const big = (r) => isClear(r) && !inCorridor(r, corridors, BIG_MARGIN);
  const ok = { wheel: big(fp.wheel), tunnel: big(fp.tunnel), pyramid: big(fp.pyramid) };
  return {
    ok,
    rink: big(fp.rink),
    stalls: stalls.filter((_, i) => small(fp.stalls[i])),
    firs: firs.filter((_, i) => small(fp.firs[i])),
    required: ok.wheel && ok.tunnel && ok.pyramid,
  };
}

/** Fonteinen (props, straal 1,45 m) zitten niet in de markthindernissen van market.js: vrij met 1,5 m speling. */
export function clearOfFountains(ring, city) {
  for (const p of city?.props ?? []) {
    if (p.kind !== 'fountain') continue;
    if (polylineDistance(ring, [[p.x, p.z], [p.x, p.z]]) < 1.45 + 1.5) return false;
  }
  return true;
}

// ---- LOD (perf-ronde) ----------------------------------------------------------------------------------------------
/** m van de markt (zone-rechthoek) tot waar de volle kramen, waren en dennen staan; verder de vereenvoudigde versies. */
export const KERST_DETAIL_R = 50;
/** Vereenvoudigde niveaus: `r` = tot hoeveel m van de zone het niveau staat (laatste: onbeperkt), `ratio` = aandeel driehoeken dat blijft, `error` = toegestane vereenvoudigingsfout (relatief). Waren vallen er helemaal weg. */
export const KERST_TIERS = Object.freeze([{ ratio: 0.45, error: 0.03, r: 140 }, { ratio: 0.12, error: 0.2, r: Infinity }]);
export const isWaren = (key) => key.startsWith('Waren');

/** Afstand (m, xz) van (x, z) tot de zone-rechthoek { minX, maxX, minZ, maxZ } (0 erbinnen). */
export function zoneDistance(zone, x, z) {
  const dx = Math.max(zone.minX - x, 0, x - zone.maxX), dz = Math.max(zone.minZ - z, 0, z - zone.maxZ);
  return Math.hypot(dx, dz);
}

/** LOD-niveau 0 (vol), 1 (middel), 2 (ver) met 10 m speling per grens zodat het op de grens niet blijft wisselen. */
export function kerstTier(zone, x, z, was = 0) {
  const d = zoneDistance(zone, x, z), edges = [KERST_DETAIL_R, KERST_TIERS[0].r];
  let t = 0;
  while (t < edges.length && d >= edges[t] + (was <= t ? 10 : 0)) t++;
  return t;
}

/** Dichtbij (volle markt) of ver (vereenvoudigd), met 10 m speling zodat hij op de grens niet blijft wisselen. */
export function kerstLod(zone, x, z, wasNear = false) {
  const d = zoneDistance(zone, x, z);
  return wasNear ? d < KERST_DETAIL_R + 10 : d < KERST_DETAIL_R;
}
