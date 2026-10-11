// Rosse buurt (pure logica, geen three): welke gevels raamvitrines krijgen, hoeveel ramen open zijn (dag/nacht),
// waar de seksshops komen, en hoe de slenterende kijkers over de straat lopen. src/redLight.js tekent het.
// Bewust niet expliciet: vrouwfiguren in bodywear-kleuren achter het raam, geen naakt of handelingen.
import { createRoadIndex } from './nearestRoad.js';
import { streetEdge } from './streetEdge.js';
import { cumulative, pointAlong } from './roadGraph.js';
import { distToSegment } from './polygon.js';
import { wallPlanes, layoutPlane } from './facadeLayout.js';
import { decodeFc, styleFromYear } from './facadeClass.js';
import { photoLayout, groundWithPhoto } from './facadeStyleData.js';

/** Straten (OSM-naam) met de kans dat een gevelzijde ramen krijgt (per zijde, zodat ze in rijtjes staan). `near`: alleen het stuk binnen `within` m van die straat. */
export const STREETS = [
  { name: 'Nieuwstad', density: 0.6 },
  { name: 'Folkingestraat', density: 0.2, near: 'Nieuwstad', within: 70 },
  { name: 'Hoekstraat', density: 0.1 },
  { name: 'Muurstraat', density: 0.1 },
];

export const WIN = {
  w: 1.0,          // breedte opening
  gap: 0.6,        // tussenruimte (pilaar + deurtje)
  margin: 0.8,     // vrij langs de hoeken van het pand
  depth: 0.5,      // uitbouw voor de gevel
  floor: 0.45,     // verhoogde vloer (m)
  top: 2.45,       // bovenkant opening
  minEdge: 3.4,    // kortere gevelzijden krijgen niets
  maxDist: 8,      // gevelzijde max. zoveel m van de straatas
  maxPerEdge: 6,
};

/** FNV-1a op tekst → [0, 1). */
export function h01(s) {
  let h = 2166136261;
  const t = String(s);
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Straatstukken waarop gevels meedoen: de wegen uit STREETS, voor `near`-straten geknipt tot het stuk bij de kern. */
export function redLightRoads(roads = []) {
  const out = [];
  for (const st of STREETS) {
    const own = roads.filter((r) => r.name === st.name && r.points?.length >= 2);
    if (!st.near) { for (const r of own) out.push({ ...r, rl: st }); continue; }
    const core = roads.filter((r) => r.name === st.near && r.points?.length >= 2);
    const nearCore = (p) => core.some((c) => { for (let i = 0; i < c.points.length - 1; i++) if (distToSegment(p, c.points[i], c.points[i + 1]) < st.within) return true; return false; });
    for (const r of own) {
      for (let i = 0; i < r.points.length - 1; i++) {
        const a = r.points[i], b = r.points[i + 1];
        if (nearCore([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) out.push({ ...r, points: [a, b], rl: st });
      }
    }
  }
  return out;
}

/** Roadindex voor streetEdge: alleen de rosse straten (naam = straatnaam). */
export function redLightIndex(roads) {
  const list = redLightRoads(roads);
  return { index: createRoadIndex(list), list };
}

/** Dichtheid van de straat die bij `name` hoort. */
export const densityOf = (name) => STREETS.find((s) => s.name === name)?.density ?? 0;

/**
 * Raamplekken langs een gevelzijde (lengte `length`, pand `id`): [{t (m vanaf a, midden), w, h: 0..1 (open-drempel),
 * staffed: 0..1, room: 0|1|2 (kleur), curtain: 0..2}]. Deterministisch; `doorAt` houdt de plek van een bestaande
 * voordeur vrij (t in m, ± 0,9).
 */
export function planWindows(length, id, { density = 1, doorAt = null } = {}) {
  if (!(length >= WIN.minEdge)) return [];
  const span = length - 2 * WIN.margin, pitch = WIN.w + WIN.gap;
  const n = Math.min(WIN.maxPerEdge, Math.floor((span + WIN.gap) / pitch));
  if (n < 1) return [];
  const used = n * WIN.w + (n - 1) * WIN.gap, start = (length - used) / 2 + WIN.w / 2;
  const out = [];
  if (h01(`${id}:edge`) >= density) return out;
  for (let i = 0; i < n; i++) {
    const t = start + i * pitch;
    if (doorAt != null && Math.abs(t - doorAt) < WIN.w / 2 + 0.7) continue;
    if (h01(`${id}:use:${i}`) < 0.08) continue;
    const r = h01(`${id}:room:${i}`);
    out.push({
      t, w: WIN.w, h: h01(`${id}:open:${i}`), staffed: h01(`${id}:staff:${i}`),
      room: r < 0.6 ? 0 : r < 0.88 ? 1 : 2, curtain: Math.floor(h01(`${id}:cur:${i}`) * 3),
    });
  }
  return out;
}

/** Aandeel ramen dat open is: overdag nauwelijks, 's avonds en 's nachts bijna alle. night 0..1 (lib/crowd.js nightOf). */
export const openFraction = (night) => 0.1 + 0.8 * Math.min(1, Math.max(0, night));
/** Is dit raam open (gordijn weg)? */
export const isOpen = (win, night) => win.h < openFraction(night);
/** Staat er een vrouw achter het open raam? ~70 % van de open ramen is bezet. */
export const hasWoman = (win, night) => isOpen(win, night) && win.staffed < 0.7;
/** Lichtsterkte van tl en kamerlicht (0..1): overdag een gedimde gloed (de lampen branden wel altijd), 's nachts vol. */
export const glowLevel = (night) => 0.22 + 0.78 * Math.min(1, Math.max(0, night));
/** Gloed op de stoep: pas vanaf schemering zichtbaar. */
export const pavementGlow = (night) => Math.min(1, Math.max(0, (night - 0.1) / 0.6));

export const ROOM_COLORS = ['#e81c40', '#8c2ad0', '#e0208a'];
export const CURTAIN_COLORS = ['#5a1030', '#3c1456', '#6a1024'];
export const SHOP_NAMES = ['SEXY SHOP ROSA', 'PEEPSHOW AMOR', 'BOUDOIR 24'];
export const SHOP_COLORS = ['#ff4fb0', '#ff2a3a', '#b070ff'];

/**
 * Kiest tot `count` panden voor een seksshop uit kandidaten [{id, along: m langs de rosse straat (voor spreiding),
 * length, street}]: lange gevelzijden op Nieuwstad, minstens `minSpacing` m (hemelsbreed) uit elkaar. Volgorde op hash.
 */
export function pickShops(cands, count = 3, minSpacing = 22) {
  const sorted = cands.filter((c) => c.length >= 5 && c.street === 'Nieuwstad').sort((a, b) => h01(`shop:${a.id}`) - h01(`shop:${b.id}`));
  const out = [];
  for (const c of sorted) {
    if (out.length >= count) break;
    if (out.every((o) => Math.hypot(o.x - c.x, o.z - c.z) >= minSpacing)) out.push(c);
  }
  return out;
}

// --- slenterende kijkers --------------------------------------------------------------------------------------

/** Looppad: Nieuwstad-polylijnen (aaneengesloten, ver genoeg uit elkaar om ze apart te nemen). */
export function walkPaths(roads = []) {
  return roads.filter((r) => r.name === 'Nieuwstad' && r.points?.length >= 2).map((r) => {
    const cum = cumulative(r.points);
    return { points: r.points, cum, length: cum.at(-1), half: Math.max(0.4, (r.width ?? 3) / 2 + 1.2) };
  });
}

export const WALKER = { speed: [0.7, 1.1], stopChance: 0.35, stopTime: [3, 9], lateral: 1.4 };

/** Nieuwe kijker op pad p (index), positie t (m), richting dir (±1). */
export function makeWalker(i, paths) {
  const p = paths[Math.floor(h01(`w:path:${i}`) * paths.length) % paths.length];
  const pi = paths.indexOf(p);
  return {
    id: i, path: pi, t: h01(`w:t:${i}`) * p.length, dir: h01(`w:d:${i}`) < 0.5 ? -1 : 1,
    speedBase: WALKER.speed[0] + (WALKER.speed[1] - WALKER.speed[0]) * h01(`w:v:${i}`),
    lat: (h01(`w:l:${i}`) * 2 - 1) * WALKER.lateral, wait: 0, nextStop: 2 + 6 * h01(`w:s:${i}`),
    x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, speed: 0,
  };
}

/** Eén simulatiestap; keert om aan de uiteinden, blijft soms staan (kijken). Zet x/z/heading (+ prev*). */
export function stepWalker(w, paths, dt) {
  const p = paths[w.path];
  w.prevX = w.x; w.prevZ = w.z; w.prevHeading = w.heading;
  if (w.wait > 0) { w.wait -= dt; w.speed = 0; }
  else {
    w.speed = w.speedBase;
    w.t += w.dir * w.speed * dt;
    w.nextStop -= dt;
    if (w.nextStop <= 0) {
      w.nextStop = 4 + 10 * h01(`w:ns:${w.id}:${Math.floor(w.t)}`);
      if (h01(`w:st:${w.id}:${Math.floor(w.t)}`) < WALKER.stopChance) w.wait = WALKER.stopTime[0] + (WALKER.stopTime[1] - WALKER.stopTime[0]) * h01(`w:sw:${w.id}:${Math.floor(w.t)}`);
    }
    if (w.t < 0) { w.t = 0; w.dir = 1; }
    if (w.t > p.length) { w.t = p.length; w.dir = -1; }
  }
  const at = pointAlong(p.points, p.cum, w.t);
  const ahead = pointAlong(p.points, p.cum, Math.min(p.length, Math.max(0, w.t + w.dir * 0.5)));
  let dx = ahead.x - at.x, dz = ahead.z - at.z;
  const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
  w.x = at.x + -dz * w.lat; w.z = at.z + dx * w.lat;
  if (w.speed > 0) w.heading = Math.atan2(dx, -dz);
  return w;
}

/** Aantal zichtbare kijkers (van `total`): overdag een paar, 's nachts allemaal. */
export const walkerCount = (total, night) => Math.round(total * (0.12 + 0.88 * Math.min(1, Math.max(0, night))));
/** Aantal zichtbare portiekfiguren: pas 's avonds. */
export const loiterCount = (total, night) => (night < 0.25 ? 0 : Math.max(1, Math.round(total * Math.min(1, night))));

/**
 * Plek van de echte voordeur van de gevelgenerator (facadegen.js) langs gevelzijde `e` ({a, u, n, length}) van pand `b`:
 * afstand t (m vanaf e.a) of null. Zelfde muurvlak, indeling (layoutPlane) en deur-as als de shader. `positions` = de
 * gedecodeerde bouwdata (meters); zonder (tests) of zonder bijpassend vlak: null.
 */
export function doorPositionOnEdge(b, e, positions) {
  if (!positions || b.wallStart == null || !b.wallCount) return null;
  const fc = decodeFc(b.fc);
  const style = fc?.facade_style ?? styleFromYear(b.bouwjaar, b.id);
  const ph = photoLayout(b.ps);
  const g0 = fc ? Number(fc.ground_floor_type.slice(1)) - 1 : -1;
  const g = g0 >= 0 ? groundWithPhoto(g0, style, ph.shop) : g0;
  const { planes } = wallPlanes(positions.subarray(b.wallStart, b.wallStart + b.wallCount));
  let best = null, bd = Infinity;
  for (const p of planes) {
    if (Math.abs(p.nx * e.n[0] + p.nz * e.n[1]) < 0.98 || p.nx * e.n[0] + p.nz * e.n[1] < 0) continue; // andere kant of richting
    const cx = e.a[0] + e.u[0] * e.length / 2, cz = e.a[1] + e.u[1] * e.length / 2;
    const off = Math.abs(cx * p.nx + cz * p.nz - p.d);
    const along = cx * p.dx + cz * p.dz;
    const gap = Math.max(0, p.u0 - along, along - (p.u0 + p.len));
    const dist = off + gap;
    if (dist < bd) { bd = dist; best = p; }
  }
  if (!best || bd > 1) return null;
  const lay = layoutPlane(best, { style, gType: g >= 0 ? g : 0, id: b.id, bayW: ph.bayW, floorH: ph.floorH });
  if (!lay.nBays) return null;
  const u = best.u0 + (lay.doorBay + 0.5 + lay.shift) * lay.bayW;
  const px = best.nx * best.d + best.dx * u, pz = best.nz * best.d + best.dz * u;
  return (px - e.a[0]) * e.u[0] + (pz - e.a[1]) * e.u[1];
}

/** Sigaretgloed van portiekfiguren: 0 overdag, vol in het donker. */
export const emberLevel = (night) => Math.max(0, Math.min(1, (night - 0.3) / 0.4));
/** Gloed pulseert licht (trek aan de sigaret): 0.55..1 bij tijd t (s) en eigen fase. */
export const emberPulse = (t, phase = 0) => 0.55 + 0.45 * Math.max(0, Math.sin(t * 0.9 + phase * 6.283)) ** 3;
/**
 * Rookwolkje: per figuur een cyclus van `period` s, waarvan het wolkje `life` s zichtbaar is.
 * Geeft null buiten het wolkje, anders { rise (m), alpha, size (m), drift (m) } voor leeftijd a in 0..1.
 */
export function smokePuff(t, phase, period = 9, life = 3.2) {
  const c = (((t + phase * period) % period) + period) % period;
  if (c > life) return null;
  const a = c / life;
  return { rise: 0.15 + 0.7 * a, alpha: 0.42 * Math.sin(Math.PI * Math.min(1, a * 1.15)) * (1 - a * 0.4), size: 0.1 + 0.28 * a, drift: 0.25 * a };
}
