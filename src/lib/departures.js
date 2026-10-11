// Vertrektijden bij een halte (puur). In public/gtfs.json staan geen ritten-tijden, alleen ritten per uur (gemiddeld 7-19 u),
// dus de tijden zijn een benadering: vaste tussentijd per lijn met een vaste (per lijn/halte gehashte) beginminuut, en een
// dagprofiel voor vroeg en laat. De speltijd (lib/dayclock.js) bepaalt wat "eerstvolgend" is.
import { formatClock, wrapHours } from './dayclock.js';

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

/** Per lijn de eerstvolgende drie vertrektijden, als tekstregels ("Lijn 5 → Annen: 14:03, 14:18, 14:33"). */
export function departureText(board, hours, { seed = '', n = 3 } = {}) {
  if (!board?.length || hours == null) return '';
  const lines = board.map((l) => {
    const t = nextDepartures(l.perHour, hours, n, `${l.ref}|${seed}`);
    return `Lijn ${l.ref} → ${l.dests[0]?.dest ?? ''}: ${t.length ? t.map(formatClock).join(', ') : 'geen vertrek meer'}`;
  });
  return `Eerstvolgende vertrekken (${formatClock(hours)}, benadering uit de ritten per uur):\n${lines.join('\n')}`;
}
