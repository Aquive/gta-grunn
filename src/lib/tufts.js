// Grasplukjes, bloemetjes en riet rond de camera (src/tufts.js tekent ze als één InstancedMesh). Puur.
// Deterministisch per wereldcel: dezelfde plek geeft altijd hetzelfde plukje, dus geen geflikker bij het
// opnieuw strooien als de camera beweegt. Dichtheid volgt het grondmasker (lib/groundMask.js): veel langs
// padranden (waar de maaier niet komt), riet langs sloten, weinig midden op gazons en niets op sportvelden.
import { hash2 } from './grassNoise.js';
import { DIST_MIN, DIST_SCALE, COVER } from './groundMask.js';
import { GREEN_KINDS } from './countryside.js';

export const TUFT = { grass: 0, flower: 1, reed: 2 };
export const CELL = 1.1;

const KIND_P = { lawn: 0.06, meadow: 0.2, forest: 0.22, pitch: 0, farmland: 0.04, scrub: 0.3 };
const EDGE_P = 0.6;

/** Kans op een plukje en de soort voor een texel van het masker. */
export function tuftChance(cover, roadDist) {
  if (cover === COVER.none) return { p: 0, reed: false };
  if (cover === COVER.ditch) return { p: 0.75, reed: true };
  const kind = cover >= COVER.green ? GREEN_KINDS[cover - COVER.green] ?? 'lawn' : 'meadow';
  let p = cover === COVER.ground ? 0.16 : KIND_P[kind] ?? 0.06;
  if (roadDist > 0.25 && roadDist < 1.4 && kind !== 'forest') p = Math.max(p, EDGE_P * (1 - (roadDist - 0.25) / 1.6));
  return { p, reed: false, kind };
}

/**
 * Strooi plukjes in een cirkel rond (cx, cz).
 * @param mask  buildGroundMask-uitvoer
 * @returns {{x, z, s, r, v, t}[]}  s = schaal, r = rotatie, v = TUFT-soort, t = toonhash 0..1
 */
export function placeTufts(mask, cx, cz, radius, { max = 6000 } = {}) {
  const out = [];
  const g0 = Math.floor((cx - radius) / CELL), g1 = Math.floor((cx + radius) / CELL);
  const h0 = Math.floor((cz - radius) / CELL), h1 = Math.floor((cz + radius) / CELL);
  const r2 = radius * radius;
  for (let gx = g0; gx <= g1; gx++) {
    for (let gz = h0; gz <= h1; gz++) {
      const x = (gx + hash2(gx, gz, 1)) * CELL, z = (gz + hash2(gx, gz, 2)) * CELL;
      const d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
      if (d2 > r2) continue;
      const i = Math.floor((x - mask.x0) / mask.res), j = Math.floor((z - mask.z0) / mask.res);
      if (i < 0 || j < 0 || i >= mask.w || j >= mask.h) continue;
      const k = j * mask.w + i;
      const { p, reed, kind } = tuftChance(mask.cover[k], mask.data[k * 4] / DIST_SCALE + DIST_MIN);
      if (!p || hash2(gx, gz, 3) >= p) continue;
      const t = hash2(gx, gz, 4);
      // aan de rand van de cirkel krimpen: geen harde LOD-grens
      const fade = Math.min(1, (radius - Math.sqrt(d2)) / (radius * 0.25));
      let v = TUFT.grass, s = 0.7 + 0.6 * hash2(gx, gz, 5);
      if (reed) { v = TUFT.reed; s *= 1.1; }
      else if (kind !== 'forest' && t < (kind === 'meadow' ? 0.18 : 0.1)) { v = TUFT.flower; s *= 0.8; }
      out.push({ x, z, s: s * fade, r: hash2(gx, gz, 6) * Math.PI * 2, v, t });
      if (out.length >= max) return out;
    }
  }
  return out;
}
