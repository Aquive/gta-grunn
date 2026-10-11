// Vertrektijden bij een halte (puur). Met echte ritten-tijden (board[].times uit public/gtfs.json, dirs[].t) zijn het de
// werkelijke vertrekken van een dinsdag (wk), zaterdag (sa) of zondag (su). Zonder die tijden een benadering uit ritten per
// uur (gemiddeld 7-19 u): vaste tussentijd per lijn met een vaste (per lijn/halte gehashte) beginminuut en een dagprofiel
// voor vroeg en laat. De speltijd (lib/dayclock.js) bepaalt wat "eerstvolgend" is.
import { formatClock, wrapHours } from './dayclock.js';
import { DAY_FREQ_FALLBACK } from './dayType.js';

/** Aandeel van de dagfrequentie (7-19 u) per uur van de dag: 0 = geen dienst. */
export function serviceFactor(hours) {
  const h = wrapHours(hours);
  if (h < 5.5) return 0;
  if (h < 7) return 0.5;
  if (h < 19) return 1;
  if (h < 23) return 0.6;
  return 0.3;
}

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

/**
 * Eerstvolgende `n` vertrektijden (speluren) van een lijn met `perHour` ritten per uur (daggemiddelde), vanaf `hours`.
 * @param {string} seed vaste basis voor de beginminuut (bv. lijn + haltenaam)
 * @returns {number[]} speluren (kunnen > 24 zijn na middernacht), leeg zonder dienst in de komende 6 uur
 */
export function nextDepartures(perHour, hours, n = 3, seed = '') {
  if (!(perHour > 0)) return [];
  const phase = hash(String(seed)) * 60, out = [];
  const start = Math.ceil(wrapHours(hours) * 60 - 1e-6), base = hours - wrapHours(hours);
  for (let m = start; m < start + 360 && out.length < n; m++) {
    const f = serviceFactor(m / 60);
    if (!f) continue;
    const H = 60 / (perHour * f);
    if (Math.floor((m - phase) / H) > Math.floor((m - 1 - phase) / H)) out.push(base + m / 60);
  }
  return out;
}

/**
 * Eerstvolgende `n` echte vertrektijden (speluren, kunnen > 24 zijn) uit gesorteerde minuten na middernacht.
 * `prev` = minuten van de dag ervoor: ritten na middernacht (>= 1440) lopen door in de nacht erna.
 */
export function nextScheduled(mins, hours, n = 3, prev = null) {
  const base = Math.floor(hours / 24) * 24, now = wrapHours(hours) * 60 - 1e-6;
  const all = [];
  for (const m of prev ?? []) if (m >= 1440) all.push(m - 1440);
  for (const m of mins ?? []) { all.push(m); if (m + 1440 - now < 360) all.push(m + 1440); } // 's avonds ook de eerste ochtendritten
  all.sort((a, b) => a - b);
  const out = [];
  for (const m of all) { if (m >= now && m - now < 360 && out.length < n) out.push(base + m / 60); }
  return out;
}

/** Per lijn de eerstvolgende drie vertrektijden, als tekstregels ("Lijn 5 → Annen: 14:03, 14:18, 14:33"). */
export function departureText(board, hours, { seed = '', n = 3, dayType = 'wk' } = {}) {
  if (!board?.length || hours == null) return '';
  const real = board.some((l) => l.times?.[dayType]?.length);
  const lines = board.map((l) => {
    const sched = l.times?.[dayType];
    const t = real && sched ? nextScheduled(sched, hours, n, l.times[dayType]) : nextDepartures(l.perHour * (DAY_FREQ_FALLBACK[dayType] ?? 1), hours, n, `${l.ref}|${seed}`);
    return `Lijn ${l.ref} → ${l.dests[0]?.dest ?? ''}: ${t.length ? t.map(formatClock).join(', ') : 'geen vertrek meer'}`;
  });
  const dayName = { wk: 'dienstregeling doordeweeks', sa: 'dienstregeling zaterdag', su: 'dienstregeling zondag' }[dayType] ?? dayType;
  return `Eerstvolgende vertrekken (${formatClock(hours)}, ${real ? dayName : 'benadering uit de ritten per uur'}):\n${lines.join('\n')}`;
}
