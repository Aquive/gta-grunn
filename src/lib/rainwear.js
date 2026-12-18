// Wie steekt bij regen een paraplu op? (pure logica bij src/rainwear.js; naar leuven.site rainwear.ts, MIT)
import { smoothstep } from './rain.js';

/** Groningse paraplu's: zwart en donkerblauw het meest, verder rood, geruit-groen, geel en wit. */
export const UMBRELLA_COLORS = ['#1b1c20', '#1f2a44', '#1b1c20', '#8e1b1f', '#2f4f3a', '#d9b21c', '#e8e6e0', '#1f2a44', '#5a2a5e'];

/** Aandeel voetgangers met een paraplu bij regensterkte `rain` (0–1): niets bij motregen, ruim de helft bij een bui. */
export const umbrellaShare = (rain) => 0.58 * smoothstep(rain, 0.12, 0.75);

const hash = (n, salt) => {
  let h = Math.imul(n ^ salt, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};

/** Kleurindex van de paraplu van figuur `id`, of −1 (geen). Vast per figuur; fietsers minder vaak (×0,35). */
export function umbrellaFor(id, share, rider = false) {
  if (hash(id, 0x2a) >= share * (rider ? 0.35 : 1)) return -1;
  return Math.floor(hash(id, 0x77) * UMBRELLA_COLORS.length);
}
