import { numKey } from './nearestRoad.js';
import { distToSegment, pointInPolygon, signedArea2 } from './polygon.js';

/** Zijde van de footprint telt als straatzijde als een benoemde weg ≤ STREET_MAX_DIST m voor de zijde ligt. */
export const STREET_MAX_DIST = 25;

/** Afstand van punt p tot de dichtstbijzijnde benoemde weg in de roadIndex (Infinity als > maxDist). */
function roadDistance(index, [x, z], maxDist) {
  const { cells, ncells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(x / cellSize), cz0 = Math.floor(z / cellSize);
  let best = Infinity;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      const list = ncells ? ncells.get(numKey(cx, cz)) : cells.get(`${cx},${cz}`);
      if (!list) continue;
      for (const seg of list) {
        // snelle ondergrens: afstand tot de omhullende van het segment; alleen als die kan winnen exact rekenen
        const { a, b } = seg;
        const ex = Math.max(Math.min(a[0], b[0]) - x, 0, x - Math.max(a[0], b[0]));
        const ez = Math.max(Math.min(a[1], b[1]) - z, 0, z - Math.max(a[1], b[1]));
        if (ex * ex + ez * ez > (best + 1e-6) * (best + 1e-6)) continue; // marge tegen afronding
        best = Math.min(best, distToSegment([x, z], a, b));
      }
    }
  }
  return best <= maxDist ? best : Infinity;
}

/**
 * Straatzijde: de footprint-zijde (≥ 2 m) waarvan het punt 1 m vóór het midden het dichtst bij een benoemde weg ligt,
 * mits de weg aan de buitenkant ligt (vóór de zijde dichterbij dan op het midden zelf).
 * @returns {{a, b, length, u:[ux,uz], n:[nx,nz], dist}|null}  n = naar buiten gerichte normaal.
 */
export function streetEdge(footprint, roadIndex, maxDist = STREET_MAX_DIST) {
  const sgn = signedArea2(footprint) >= 0 ? 1 : -1;
  let best = null;
  for (let i = 0; i < footprint.length - 1; i++) {
    const a = footprint[i], b = footprint[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < 2) continue;
    const u = [dx / length, dz / length];
    let n = [u[1] * sgn, -u[0] * sgn];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pointInPolygon([mid[0] + n[0] * 0.3, mid[1] + n[1] * 0.3], footprint)) n = [-n[0], -n[1]];
    const probe = [mid[0] + n[0], mid[1] + n[1]];
    const dist = roadDistance(roadIndex, probe, maxDist);
    if (!Number.isFinite(dist) || dist >= roadDistance(roadIndex, mid, maxDist + 1)) continue;
    if (!best || dist < best.dist) best = { a, b, length, u, n, mid, dist };
  }
  return best;
}

