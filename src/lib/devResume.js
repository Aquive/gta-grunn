// Dev: na herladen (vite herlaadt bij elke codewijziging) verder op dezelfde plek, kijkrichting, tijd en te voet/rijdend.
// Alleen in de dev-server en alleen zonder expliciete ?x=&z= in de URL; ?fresh=1 negeert de bewaarde stand.
export const RESUME_KEY = 'gta-grun-resume';
export const RESUME_MAX_AGE = 30 * 60 * 1000; // ouder dan 30 min: gewoon de standaard-spawn

/** Stand om te bewaren: positie, kijkrichting, te voet, speltijd. */
export function resumeState({ x, z, heading, foot, hours, date }, now = Date.now()) {
  const r = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  return { x: r(x, 1), z: r(z, 1), h: r(heading, 2), foot: !!foot, hours: r(hours, 2), date: date || null, t: now };
}

/** Bewaarde stand lezen; null als die er niet is, kapot of te oud is. */
export function loadResume(storage, now = Date.now()) {
  try {
    const s = JSON.parse(storage.getItem(RESUME_KEY));
    if (!s || ![s.x, s.z, s.h, s.hours, s.t].every(Number.isFinite)) return null;
    if (now - s.t > RESUME_MAX_AGE || s.t > now + 60_000) return null;
    return s;
  } catch { return null; }
}

export function saveResume(storage, state) {
  try { storage.setItem(RESUME_KEY, JSON.stringify(state)); } catch { /* geen storage */ }
}

/** Gebruikt de dev-sessie de bewaarde stand? Niet bij expliciete spawn, inspectiecamera of ?fresh=1. */
export function wantsResume(q) {
  return !(q.has('x') && q.has('z')) && !q.has('cam') && q.get('fresh') !== '1';
}

/** Spawn-URL voor een stand (zelfde parameters als de gewone spawn). */
export function spawnUrl(origin, s) {
  const p = new URLSearchParams({ x: String(s.x), z: String(s.z), h: String(s.h) });
  p.set('time', formatHours(s.hours));
  if (s.date) p.set('date', s.date);
  return `${origin}/?${p}`;
}

function formatHours(h) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`;
}

/** Datum (YYYY-MM-DD) om te gebruiken: ?date= gaat voor, dan de bewaarde sessiedatum, anders null (= vandaag). */
export function resumeDate(q, resume) {
  const v = q.get('date');
  if (v) return v;
  return resume && typeof resume.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(resume.date) ? resume.date : null;
}
