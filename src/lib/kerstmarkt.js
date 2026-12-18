// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), shared/kerstmarkt.ts + shared/kerstmarkt.json, aangepast voor GTA Grunn
// (TS → JS; plein = Grote Markt i.p.v. Ladeuzeplein; ligging `centre` door zoekscript gekozen, zie docs/map.md Kerstmarkt;
// winterFixtures/marketTop/arrival/boarding vervallen: botsing via stallRect-polygonen van src/market.js).
import { stallRect } from '../market.js';

// Lokaal assenstelsel (u, d) van de markt; +u = rechts, +d = voorwaarts. `centre` = positie en draaiing op de Grote Markt.
export const centre = { x: 105, z: 98, yaw: Math.PI / 2 };
export const wheel = { u: 20, d: -22, radius: 10.1, height: 13.42, seats: 16 };
export const tunnel = { u: 20, d: 2, span: 10, width: 4.8 };
export const pyramid = { u: 10.6, d: -40.5 };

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
export const onSquare = (p) => { const { u, d } = marketLocal(p); return Math.abs(u) < 34 && d > -58 && d < 32; };

/** @type {{u:number,d:number,turn:number,kind:number}[]} */
export const stalls = [];
function row(d, start, count, back, seed) {
  for (let i = 0; i < count; i++) stalls.push({ u: start + i * 4.82, d, turn: back ? Math.PI : 0, kind: (i + seed) % 6 });
}
row(18, -16, 6, true, 0);
row(9, -16, 6, false, 2);
row(-2, -16, 3, true, 4);
row(-2, 6, 2, true, 1);
row(-11, -25.64, 5, false, 3);
row(-21, -25.64, 5, true, 0);
row(-30, -25.64, 5, false, 4);
row(-42, -25.64, 5, true, 1);
row(-51, -25.64, 5, false, 5);
row(-51, 6, 6, false, 2);
row(-34, 18, 3, false, 5);
export const firs = [
  [10.8, 16, 0.91], [28, 14, 0.91], [28, 8, 1.34], [12.5, 7, 1.06], [28, -3, 0.96], [28, -11, 1.23], [12, -11, 0.86],
  [7, -13, 1.42], [3.6, -22, 0.82], [4, -33, 1.06], [19, -40, 1.05], [29.5, -43, 1.61], [5.1, -55, 0.92], [-3.4, -55, 1.1],
  [-28, -55, 1.23], [-29, -34, 0.82], [-15, -36, 1.92], [-5.3, -36, 1.12], [-20.6, 1, 1.53], [-22, 14, 0.96], [-23, -6, 0.88],
  [4.5, -7, 0.89], [11, 1, 1.27],
];
/** Feesttenten (doek) i.p.v. houten kramen op deze rijen (d-waarden uit het origineel). */
export const tentAt = (d) => d === -34 || d === -21 || d === 18 || d === -51;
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
const loopsLocal = [
  [[18.91, 13.43], [18.91, -8.6], [18.4, -12], [16.4, -13.2], [15.1, -11.4], [15.17, 10.72], [13, 13.32], [-17.42, 13.32], [-19.8, 11.76],
    [-20.2, 6.53], [-18, 4.78], [12.4, 4.78], [14.5, 6.14], [14.6, 13.68], [16.1, 15], [18.25, 14.78], [18.91, 13.43]],
  [[21.1, -9], [21.1, 12], [22.36, 16.3], [24.3, 17.4], [25.6, 15.7], [25.4, -11.9], [24.3, -13.8], [22, -13.2], [21.1, -9]],
  [[-27.9, -25.5], [-5.66, -25.5], [-3.4, -23.32], [-3.4, -17.85], [-5.8, -15.88], [-28, -15.88], [-30.2, -17.76], [-30.2, -23.7], [-27.9, -25.5]],
  [[5.2, -46.48], [27.5, -46.48], [31.68, -46.23], [32, -44.6], [31.8, -33], [29, -30.33], [8.17, -30.28], [5.16, -28.76], [1.95, -30.51],
    [1.97, -44.12], [5.2, -46.48]],
];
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
/** Voetafdrukken (wereldringen) van alles wat bots: kramen 4,52×3,12, rad 22,4×8,35, tunnel, kersttoren, dennen. */
export function footprints(f = frame) {
  return {
    wheel: ringAt(f, wheel.u, wheel.d, 0, 22.4, 8.35),
    tunnel: ringAt(f, tunnel.u, tunnel.d, 0, tunnel.width + 0.5, tunnel.span),
    pyramid: ringAt(f, pyramid.u, pyramid.d, 0, 7.3, 7.3),
    stalls: stalls.map((s) => ringAt(f, s.u, s.d, s.turn, 4.52, 3.12)),
    firs: firs.map(([u, d, k]) => ringAt(f, u, d, 0, 1.66 * k, 1.66 * k)),
  };
}

/** Wat blijft over op deze ligging? `isClear(ring)` komt uit market.js (gebouwen, wegen, bomen). Rad, tunnel en kersttoren moeten vrij zijn. */
export function fitLayout(f, isClear) {
  const fp = footprints(f);
  const ok = { wheel: isClear(fp.wheel), tunnel: isClear(fp.tunnel), pyramid: isClear(fp.pyramid) };
  return {
    ok,
    stalls: stalls.filter((_, i) => isClear(fp.stalls[i])),
    firs: firs.filter((_, i) => isClear(fp.firs[i])),
    required: ok.wheel && ok.tunnel && ok.pyramid,
  };
}
