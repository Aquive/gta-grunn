// Verkiezingsbord (puur): wanneer staat het bord er (verkiezingskalender + `electionWindow`), waar (vaste locaties),
// hoe zijn de posterplaatsen ingedeeld en welke fictieve partij hangt waar (deterministisch per bord).
// Ontwerp: docs/gta-grunn-reclame-en-uitingen-systeem.md §2, §11, §13.4.
import { placementFilter } from './campaigns.js';

/**
 * Verkiezingen vanaf 2026 (datum = stemdag). `sure: true` = vastgestelde datum; anders een aannemelijke datum
 * (reguliere cyclus, nog niet officieel vastgesteld). Alleen voor de speldatum; geen echte partijen in het spel.
 */
export const ELECTIONS = Object.freeze([
  { date: '2026-03-18', kind: 'gemeenteraad', sure: true },
  { date: '2027-03-17', kind: 'provinciale staten', sure: false, note: 'derde woensdag van maart 2027 (cyclus 2023 + 4 jaar); waterschappen op dezelfde dag' },
  { date: '2029-06-07', kind: 'europees parlement', sure: false, note: 'EP-verkiezingen 6-9 juni 2029; Nederland stemt op donderdag' },
  { date: '2029-10-31', kind: 'tweede kamer', sure: false, note: 'vier jaar na de vervroegde verkiezing van 29-10-2025; kan eerder bij een kabinetsval' },
  { date: '2030-03-20', kind: 'gemeenteraad', sure: false, note: 'derde woensdag van maart 2030 (cyclus 2026 + 4 jaar)' },
]);

/** Het bord staat 5 weken vóór en 1 week na een stemdag. */
export const WINDOW_BEFORE_DAYS = 35;
export const WINDOW_AFTER_DAYS = 7;

const DAY_MS = 86400000;
/** {y,m,d} | Date | 'YYYY-MM-DD' → dagnummer (UTC, zonder tijdzone-effecten) of null. */
export function dayNumber(d) {
  if (!d) return null;
  if (typeof d === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS : null;
  }
  if (d instanceof Date) return isNaN(d) ? null : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
  return Number.isFinite(d.y) ? Date.UTC(d.y, d.m - 1, d.d) / DAY_MS : null;
}

/** 'YYYY-MM-DD' van {y,m,d} | Date | string (voor `pickFor({date})`), of null. */
export function dateKey(d) {
  const n = dayNumber(d);
  return n === null ? null : new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Staat het bord er op deze speldatum?
 * @returns {{active: boolean, election: object|null, daysTo: number|null, phase: 'before'|'election'|'after'|null}}
 *   daysTo = dagen tot de stemdag (negatief erna); bij overlappende ramen telt de eerstvolgende/laatste stemdag.
 */
export function electionWindow(date, { before = WINDOW_BEFORE_DAYS, after = WINDOW_AFTER_DAYS, elections = ELECTIONS } = {}) {
  const n = dayNumber(date);
  if (n === null) return { active: false, election: null, daysTo: null, phase: null };
  let best = null;
  for (const e of elections) {
    const daysTo = dayNumber(e.date) - n;
    if (daysTo > before || daysTo < -after) continue;
    if (!best || Math.abs(daysTo) < Math.abs(best.daysTo)) best = { election: e, daysTo };
  }
  if (!best) return { active: false, election: null, daysTo: null, phase: null };
  return { active: true, election: best.election, daysTo: best.daysTo, phase: best.daysTo > 0 ? 'before' : best.daysTo === 0 ? 'election' : 'after' };
}

/**
 * Vaste plekken (x, z in spelmeters, zie public/city.json): op het plein, ≥ 3 m van de plein-rand en ≥ 3,5 m van
 * elke weg. `facing` = hoek θ om de y-as waarbij de voorkant (lokaal +z) naar (sin θ, cos θ) wijst: naar het midden
 * van het plein. Westerhaven en Emmaplein zijn geen pleinvlak in de data; de plekken zijn controle-waardig, niet heilig.
 */
export const BORD_LOCATIONS = Object.freeze([
  { name: 'Grote Markt', x: 87.1, z: 72.0, facing: -1.2 },
  { name: 'Vismarkt', x: -117.5, z: 248.9, facing: 2.09 },
  { name: 'Waagplein', x: 1.0, z: 95.9, facing: 0.32 },
  { name: 'Nieuwe Markt', x: 181.2, z: 66.3, facing: 1.81 },
  { name: 'Ossenmarkt', x: -257.2, z: -274.2, facing: 0.97 },
  { name: 'Stationsplein', x: -252.8, z: 895.6, facing: 1.94 },
  { name: 'Harmonieplein', x: -312.1, z: 19.7, facing: -0.93 },
  { name: 'Poeleplein', x: 293.7, z: 114.8, facing: -1.45 },
].map((l, n) => Object.freeze({ ...l, n })));

/** Afmetingen (m) en indeling van één bord, lokaal: x langs het bord, y vanaf de grond, z naar voren. */
export const BORD = Object.freeze({
  cols: 4, rows: 2, format: 'poster_small',
  frameW: 3.5, frameH: 2.65, frameD: 0.08, plateW: 3.4, plateH: 2.55, plateD: 0.03, plateBottom: 0.35,
  postW: 0.1, postH: 2.7, postX: 1.2,
  posterW: 0.667, posterH: 1.0, gap: 0.12, rowGap: 0.1, posterBottom: 0.45, posterZ: 0.07,
  header: { y0: 2.6, y1: 2.88, w: 3.2, z: 0.07 },
});
export const BORD_SLOTS = BORD.cols * BORD.rows;

/** Midden en maat van posterplaats `slot` (0 = linksboven, rij voor rij) in lokale bordcoördinaten. */
export function slotRect(slot) {
  const { cols, rows, posterW: w, posterH: h, gap, rowGap, posterBottom } = BORD;
  const col = slot % cols, row = Math.floor(slot / cols);
  const totalW = cols * w + (cols - 1) * gap;
  const x = -totalW / 2 + w / 2 + col * (w + gap);
  const y = posterBottom + h / 2 + (rows - 1 - row) * (h + rowGap);
  return { x, y, z: BORD.posterZ, w, h };
}

/** Lokaal punt (lx, lz) van een bord op (bx, bz) met hoek `facing` → wereld xz (draaiing om y zoals THREE rotation.y). */
export function toWorld(loc, lx, lz) {
  const c = Math.cos(loc.facing), s = Math.sin(loc.facing);
  return [loc.x + lx * c + lz * s, loc.z - lx * s + lz * c];
}

export const bordSurfaceId = (n, slot) => `verkiezing:${n}:${slot}`;
const onBord = placementFilter('verkiezingsbord');

/**
 * Posters voor alle plaatsen van bord `n` (campagne-assets van formaat poster_small), deterministisch per bord.
 * Zonder herhaling zolang er genoeg partijen zijn; `date` filtert op `valid.from/to` van de campagnes.
 * @param {{pickFor: Function}} registry CampaignRegistry (lib/campaigns.js)
 */
export function bordPicks(registry, n, { date = null, seed = 'verkiezing', slots = BORD_SLOTS, filter = null } = {}) {
  return registry.pickFor(`verkiezing:${n}`, { format: BORD.format, count: slots, seed, date: dateKey(date), filter: (a) => onBord(a) && (!filter || filter(a)) }); // alleen placement `verkiezingsbord`
}
