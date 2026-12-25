// Puur: beschutting van geluid (regen onder een dak/brug, in een dichte auto) en rolgeluid van eigen fiets/longboard.
// Gebruikt door src/geluid.js; de dakbron is dezelfde als het regendekkingsveld (rainExtras.js topAt → lib/rainCover.js).
import { NO_COVER } from './rainCover.js';

/** Staat het punt (x, y, z) onder een dak? `topAt(x, z)` → dakhoogte of NO_COVER (zelfde test als underCoverAt). */
export function shelteredAt(topAt, x, y, z) {
  const top = topAt(x, z);
  return top > NO_COVER && y < top;
}

/** Regenruis-demping: × gain en lowpass-afkap (Hz). Dak: ×0,3 en 700 Hz; dichte auto: ×0,5 en 1800 Hz; open: onveranderd. */
export function rainMuffle({ sheltered = false, inCar = false } = {}) {
  if (sheltered) return { mul: 0.3, cutoff: 700 };
  if (inCar) return { mul: 0.5, cutoff: 1800 };
  return { mul: 1, cutoff: 20000 };
}

/** Ondergrond-ruwheid voor rolgeluid: klinkers ruw, asfalt glad, gras/zand dof. */
const ROUGH = { street: 0.35, tile: 0.55, square: 1, path: 0.8, grass: 0.5 };
export const roughnessOf = (footing) => ROUGH[footing] ?? 0.55;

/**
 * Rolgeluid van eigen voertuig: { gain, freq, q, cutoff } uit snelheid (m/s) en ondergrond.
 * kind 'bike' = zacht bandgesis; 'board' = wieltjesgerommel (hoger en harder, schaalt sterker met vaart).
 * Stil onder 0,4 m/s; `airborne` = geen contact.
 */
export function rollTone(kind, speed, footing, airborne = false) {
  const v = Math.max(0, Math.min(Math.abs(speed) || 0, 14));
  if (airborne || v < 0.4) return { gain: 0, freq: 600, q: 0.6, cutoff: 3000 };
  const r = roughnessOf(footing), grass = footing === 'grass';
  const s = Math.min(1, v / 8);
  const board = kind === 'board';
  const base = board ? 0.075 : 0.035;
  const gain = base * s * (0.4 + 0.6 * r) * (grass ? 0.6 : 1);
  const freq = (board ? 700 : 520) + (board ? 90 : 60) * v + (footing === 'square' ? 150 : 0);
  const cutoff = (grass ? 1200 : board ? 4200 : 3200) * (0.7 + 0.3 * s);
  return { gain, freq, q: board ? 0.9 : 0.6, cutoff };
}
