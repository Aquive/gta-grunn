/**
 * Spawnpool rond de speler (Hoogkerk-uitbreiding, T33): verkeer en voetgangers worden alleen geplaatst op items
 * (wegkanten, looproutes) waarvan de bbox binnen `radius` m van de speler ligt — de "actieve tegels" voor
 * agenten. Zonder dit zou bij een kaart van 5 km het merendeel van de willekeurige pogingen ver weg vallen.
 * Gecachet per cel van `cell` m; deterministisch (volgorde = oorspronkelijke indexvolgorde).
 */
import { rectDistance } from './cityTiles.js';

/** bbox {minX, maxX, minZ, maxZ} van punten [[x, z], ...]. */
export function boxOfPoints(pts) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of pts) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
  return { minX, maxX, minZ, maxZ };
}

/**
 * @param {number[]} indices  kandidaat-indexen
 * @param {(i: number) => {minX,maxX,minZ,maxZ}} boxOf
 * @param {{cell?: number, radius?: number, weightOf?: (i: number) => number}} opts
 * @returns {(x: number, z: number) => {idx: number[], cum: Float64Array|null, total: number}}
 */
export function createNearPool(indices, boxOf, { cell = 100, radius = 550, weightOf = null } = {}) {
  const boxes = new Map(indices.map((i) => [i, boxOf(i)]));
  const cache = new Map();
  return (x, z) => {
    const key = `${Math.round(x / cell)},${Math.round(z / cell)}`;
    let hit = cache.get(key);
    if (hit) return hit;
    if (cache.size > 256) cache.clear();
    const idx = indices.filter((i) => rectDistance(boxes.get(i), x, z) <= radius);
    let cum = null, total = idx.length;
    if (weightOf) {
      cum = new Float64Array(idx.length);
      let acc = 0;
      idx.forEach((i, k) => { acc += weightOf(i); cum[k] = acc; });
      total = acc;
    }
    hit = { idx, cum, total };
    cache.set(key, hit);
    return hit;
  };
}
