// Seizoen uit de speldatum (pure logica, geen three): bladkleur/-dichtheid van de bomen, graskleur en regenkans.
import { dayOfYear } from './sun.js';

/**
 * Sleutels over het jaar: [dag van het jaar, {autumn, bare, spring, grass}], lineair ertussen (cyclisch).
 * autumn 0..1 = bladverkleuring (geel/oranje/bruin), bare 0..1 = bladval (1 ≈ 90 % weg), spring 0..1 = jong lichtgroen,
 * grass = kleurvermenigvuldiger (lineair RGB) voor het gras. Nederlandse straatbomen: blad uit half april – begin mei,
 * kleuren vanaf half september, kaal eind november.
 */
export const SEASON_KEYS = [
  [1, { autumn: 1, bare: 1, spring: 0, grass: [0.9, 0.9, 0.84] }],
  [85, { autumn: 1, bare: 1, spring: 0, grass: [0.92, 0.94, 0.85] }], // 26 mrt
  [95, { autumn: 0, bare: 0.95, spring: 0.3, grass: [0.97, 1.02, 0.86] }], // 5 apr: knoppen
  [110, { autumn: 0, bare: 0.5, spring: 1, grass: [1.0, 1.08, 0.86] }], // 20 apr
  [128, { autumn: 0, bare: 0, spring: 1, grass: [1.0, 1.08, 0.88] }], // 8 mei: vol blad
  [165, { autumn: 0, bare: 0, spring: 0, grass: [1, 1, 1] }], // half juni
  [205, { autumn: 0, bare: 0, spring: 0, grass: [1.05, 0.98, 0.84] }], // eind juli: droog gras
  [245, { autumn: 0, bare: 0, spring: 0, grass: [1.03, 0.99, 0.88] }],
  [258, { autumn: 0, bare: 0, spring: 0, grass: [1, 1, 0.95] }], // 15 sep
  [290, { autumn: 0.7, bare: 0.05, spring: 0, grass: [0.98, 0.97, 0.9] }], // 17 okt
  [306, { autumn: 1, bare: 0.4, spring: 0, grass: [0.95, 0.94, 0.88] }], // 2 nov
  [335, { autumn: 1, bare: 1, spring: 0, grass: [0.9, 0.9, 0.84] }], // 1 dec
];

const lerp = (a, b, t) => a + (b - a) * t;

/** Seizoenswaarden op `date` ({y, m, d}). */
export function seasonAt(date) {
  const doy = dayOfYear(date);
  const keys = SEASON_KEYS, n = keys.length;
  for (let i = 0; i < n; i++) {
    const [d0, a] = keys[i];
    const [d1raw, b] = keys[(i + 1) % n];
    const d1 = i + 1 < n ? d1raw : d1raw + 365;
    if (doy >= d0 && doy < d1) {
      const t = (doy - d0) / (d1 - d0);
      return {
        autumn: lerp(a.autumn, b.autumn, t), bare: lerp(a.bare, b.bare, t), spring: lerp(a.spring, b.spring, t),
        grass: a.grass.map((v, k) => lerp(v, b.grass[k], t)),
      };
    }
  }
  return { ...keys[0][1], grass: [...keys[0][1].grass] };
}

/** Kans op regen bij het opstarten met `?weather=auto`, per maand (KNMI-achtig: herfst en winter natter). */
export const RAIN_CHANCE = [0.3, 0.25, 0.22, 0.15, 0.15, 0.17, 0.18, 0.2, 0.22, 0.3, 0.35, 0.33];

/** Regent het op deze speldatum? Vast per datum (hash), zodat herladen hetzelfde weer geeft. */
export function rainOnDate(date) {
  let h = Math.imul(date.y, 374761393) ^ Math.imul(date.m, 668265263) ^ Math.imul(date.d, 2147483647);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967296 < RAIN_CHANCE[date.m - 1];
}
