// OSM `opening_hours` (puur): kleine parser voor de gangbare syntaxis + `isOpen(spec, date, minuten, dagtype)`.
// Ondersteund: `24/7`, `off`/`closed`, `Mo-Fr 09:00-18:00; Sa 10:00-17:00`, dagenlijsten (`Mo,We,Fr`), omlopende dagbereiken (`Fr-Mo`),
// meerdere tijdvakken (`09:00-12:00,13:00-18:00`), `PH` (feestdagen uit dayType.js), tijden over middernacht (`22:00-03:00`),
// `sunrise`/`sunset` (benaderd), `24:00`. Een regel na `;` overschrijft de dagen die hij raakt, een regel na `,` voegt toe.
// Niet ondersteund (regel wordt overgeslagen): maanden/datums/weeknummers/`[n]`/`SH`; blijft er niets bruikbaars over, dan geldt `FALLBACK`.
import { isHoliday } from './dayType.js';

const DAYS = { Mo: 0, Tu: 1, We: 2, Th: 3, Fr: 4, Sa: 5, Su: 6 };
const DAY_RE = '(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)';
const SUN = { sunrise: '07:30', sunset: '19:30' }; // benadering: het spel kent dit alleen als vaste tijden

/** Terugval als een spec onleesbaar is: ma-za 9-18. */
export const FALLBACK = 'Mo-Sa 09:00-18:00';

const toMin = (h, m) => Number(h) * 60 + Number(m);

/** 'HH:MM-HH:MM' (evt. met sunrise/sunset, '+' = open einde) → [start, eind] in minuten, eind > 1440 = over middernacht; null bij onleesbaar. */
function parseSpan(text) {
  const t = text.trim().replace(/sunrise|sunset/g, (w) => SUN[w]).replace(/\s+/g, '');
  let m = /^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})(?:\/\d+)?\+?$/.exec(t);
  if (m) {
    const a = toMin(m[1], m[2]);
    let b = toMin(m[3], m[4]);
    if (a > 1440 || b > 1440 || m[2] > 59 || m[4] > 59) return null;
    if (b <= a) b += 1440; // 22:00-03:00, 07:00-01:59; 00:00-00:00 = hele dag
    return [a, b];
  }
  m = /^(\d{1,2}):(\d{2})\+?$/.exec(t); // '10:00+' = tot sluitingstijd onbekend: tot 22:00 (of +2 u)
  if (m) { const a = toMin(m[1], m[2]); return [a, Math.max(a + 120, 22 * 60)]; }
  return null;
}

/** Dagdeel van een regel ('Mo-Fr,Su,PH') → { days: Set(0..6) | null, ph: bool } of null bij onleesbaar. */
function parseDays(text) {
  const days = new Set();
  let ph = false, any = false;
  for (const part of text.split(',')) {
    const p = part.trim();
    if (!p) continue;
    if (p === 'PH') { ph = true; continue; }
    if (p === 'SH') return null;
    const m = /^(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?$/.exec(p);
    if (!m) return null;
    any = true;
    const a = DAYS[m[1]], b = m[2] ? DAYS[m[2]] : a;
    for (let d = a; ; d = (d + 1) % 7) { days.add(d); if (d === b) break; }
  }
  return { days: any ? days : null, ph };
}

/** Eén regel (zonder ';' en zonder losse ','-regel) → { days, ph, spans } (spans [] = dicht) of null. */
function parseRule(text) {
  let t = text.trim();
  if (!t) return null;
  if (t === '24/7') return { days: new Set([0, 1, 2, 3, 4, 5, 6]), ph: true, spans: [[0, 1440]] };
  let days = null, ph = false;
  const dm = new RegExp(`^(${DAY_RE}(?:-${DAY_RE})?(?:\\s*,\\s*${DAY_RE}(?:-${DAY_RE})?)*)\\s*(.*)$`).exec(t);
  if (dm) {
    const d = parseDays(dm[1]);
    if (!d) return null;
    ({ days, ph } = d);
    t = dm[2].trim();
  } else if (/^[A-Za-z]{3}\b/.test(t) && !/^(off|closed|open|sunrise|sunset)/.test(t)) return null; // maand/datum/week: niet ondersteund
  // geen dagen genoemd = elke dag (incl. feestdagen)
  if (!dm) { days = new Set([0, 1, 2, 3, 4, 5, 6]); ph = true; }
  t = t.replace(/\s*"[^"]*"\s*$/, '').trim(); // commentaar
  if (t === '') return null;
  if (t === 'off' || t === 'closed') return { days, ph, spans: [] };
  if (t === 'open') return { days, ph, spans: [[0, 1440]] };
  if (t === '24/7') return { days, ph, spans: [[0, 1440]] };
  const spans = [];
  for (const piece of t.split(',')) {
    const s = parseSpan(piece);
    if (!s) return null;
    spans.push(s);
  }
  return { days, ph, spans };
}

const cache = new Map();

/** Parseert een spec naar { rules: [{days, ph, spans, add}] }; null als er niets bruikbaars in zit. */
export function parseOpeningHours(spec) {
  if (typeof spec !== 'string') return null;
  if (cache.has(spec)) return cache.get(spec);
  const rules = [];
  for (const block of spec.split(';')) {
    // ',' direct na een tijd/off en vóór een dagnaam = nieuwe (toevoegende) regel; 'Fr,Sa 09:00' en '09:00-12:00,13:00-18:00' blijven heel
    const parts = block.split(/(?<=\d|off|closed)\s*,\s*(?=[A-Z][a-z])/);
    parts.forEach((p, i) => {
      const r = parseRule(p);
      if (r) rules.push({ ...r, add: i > 0 });
    });
  }
  const out = rules.length ? { rules } : null;
  cache.set(spec, out);
  return out;
}

/** Tijdvakken [start, eind] (minuten; eind kan > 1440) die op een kalenderdag gelden. */
function spansOn(parsed, weekday, holiday) {
  let spans = [], phSpans = null;
  for (const r of parsed.rules) {
    const hitDay = r.days?.has(weekday);
    if (r.ph && holiday) { phSpans = r.add && phSpans ? [...phSpans, ...r.spans] : r.spans; }
    if (hitDay) spans = r.add ? [...spans, ...r.spans] : r.spans;
  }
  return holiday && phSpans ? phSpans : spans;
}

const weekdayMo = (y, m, d) => (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // 0 = maandag
const shift = ({ y, m, d }, n) => { const t = new Date(Date.UTC(y, m - 1, d + n)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };

/**
 * Is `spec` open op `date` {y, m, d} om `minutes` (0..1439, minuten na middernacht)? Feestdagen (`PH`) volgen `isHoliday`
 * (lib/dayType.js); `dayType` ('wk'|'sa'|'su') is een hint voor datums zonder jaar-info en mag ontbreken.
 * Onleesbare of ontbrekende spec: `FALLBACK`.
 */
export function isOpen(spec, date, minutes, dayType) {
  const parsed = parseOpeningHours(spec) ?? parseOpeningHours(FALLBACK);
  const day = (dt, hint) => {
    const w = weekdayMo(dt.y, dt.m, dt.d);
    return spansOn(parsed, w, isHoliday(dt) || (hint === 'su' && w !== 6)); // 'su' op een doordeweekse dag = feestdag
  };
  for (const [a, b] of day(date, dayType)) if (minutes >= a && minutes < Math.min(b, 1440)) return true;
  // stukken van gisteren die na middernacht doorlopen
  for (const [a, b] of day(shift(date, -1))) if (b > 1440 && minutes < b - 1440) return true;
  return false;
}

/** Standaardopeningstijden per soort als OSM niets weet (winkel ma-za 9-18, café tot laat, restaurant 17-22). */
const DEFAULTS = {
  cafe: 'Mo-Su 10:00-01:00',
  bar: 'Mo-Th,Su 16:00-01:00; Fr,Sa 16:00-03:00',
  pub: 'Mo-Th,Su 16:00-01:00; Fr,Sa 16:00-03:00',
  nightclub: 'Th-Sa 23:00-05:00',
  restaurant: 'Mo-Su 17:00-22:00',
  fast_food: 'Mo-Su 11:00-22:00',
  ice_cream: 'Mo-Su 12:00-20:00',
  supermarket: 'Mo-Sa 08:00-21:00; Su 12:00-20:00',
  convenience: 'Mo-Su 07:00-22:00',
  bakery: 'Mo-Sa 07:00-17:30',
  shop: 'Mo-Sa 09:00-18:00',
};

/** Spec voor een OSM-object: eigen `opening_hours`, anders de standaard van zijn soort; undefined voor niet-winkel/horeca. */
export function openingSpecFor(tags = {}) {
  if (tags.opening_hours) return String(tags.opening_hours);
  if (DEFAULTS[tags.amenity]) return DEFAULTS[tags.amenity];
  if (tags.shop && tags.shop !== 'no') return DEFAULTS[tags.shop] ?? DEFAULTS.shop;
  return undefined;
}

/**
 * Verzamelt de `oh`-strings van panden tot een tabel: `m.oh` (string) wordt een index (1-based) in de teruggegeven lijst;
 * hoogstens `max` verschillende specs (daarna geen tijden). 0 = geen tijden. Muteert `items`.
 */
export function internOpening(items, max = 1022) {
  const table = [], idx = new Map();
  for (const m of items) {
    if (!m.oh) { delete m.oh; continue; }
    let i = idx.get(m.oh);
    if (!i) {
      if (table.length >= max) { delete m.oh; continue; }
      table.push(m.oh); i = table.length; idx.set(m.oh, i);
    }
    m.oh = i;
  }
  return table;
}
