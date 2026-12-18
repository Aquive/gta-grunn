// Puur: volumestanden en regenvolume voor src/geluid.js.
export const LEVELS = Object.freeze([0, 0.25, 0.5, 0.75, 1]);
/** Naar de dichtstbijzijnde stand; geen getal = 1. */
export function levelOf(v) {
  if (typeof v !== 'number' || !isFinite(v)) return 1;
  return LEVELS.reduce((best, l) => (Math.abs(l - v) < Math.abs(best - v) ? l : best), 1);
}
/** Volgende stand omhoog, na de hoogste weer 0. */
export function nextLevel(v) {
  const i = LEVELS.indexOf(levelOf(v));
  return LEVELS[(i + 1) % LEVELS.length];
}
/** Regenruis 0..~0.11 uit de regenkracht 0..1 (onder 0,05 stil). */
export function rainGain(rain) {
  const r = Math.max(0, Math.min(1, Number(rain) || 0));
  return r < 0.05 ? 0 : 0.03 + 0.08 * r;
}
