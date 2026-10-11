import { createRoadIndex, numKey } from './nearestRoad.js';

/** Wegindex voor straatwanden: alle wegen (ook zonder naam), zie nearestRoad.js. */
export function createStreetIndex(roads, cellSize = 50) {
  return createRoadIndex(roads.map((r) => ({ ...r, name: r.name || '-' })), cellSize);
}

function closestOnSegment([px, pz], [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0;
  return [ax + t * dx, az + t * dz];
}

/**
 * Kijkt een wand naar de straat? Ja als de dichtstbijzijnde weg binnen `maxDist` m van het wandmidden ligt én
 * de horizontale buitennormaal ernaartoe wijst (hoek < 60°). Gebruikt voor de winkelpui: alleen straatgevels.
 * @param {[number, number]} mid     wandmidden [x, z]
 * @param {[number, number]} normal  horizontale buitennormaal [nx, nz] (hoeft niet genormaliseerd)
 */
export function facesStreet(index, mid, normal, maxDist = 12) {
  const { cells, ncells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(mid[0] / cellSize), cz0 = Math.floor(mid[1] / cellSize);
  let best = null, bestD = maxDist;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      const list = ncells ? ncells.get(numKey(cx, cz)) : cells.get(`${cx},${cz}`);
      if (!list) continue;
      for (const seg of list) {
        // omhullende van het segment ligt al verder dan de beste: kan niet winnen (marge tegen afronding)
        const a = seg.a, b = seg.b;
        const ex = Math.max(Math.min(a[0], b[0]) - mid[0], 0, mid[0] - Math.max(a[0], b[0]));
        const ez = Math.max(Math.min(a[1], b[1]) - mid[1], 0, mid[1] - Math.max(a[1], b[1]));
        if (ex * ex + ez * ez > (bestD + 1e-6) * (bestD + 1e-6)) continue;
        const p = closestOnSegment(mid, a, b);
        const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
        if (d < bestD) { bestD = d; best = p; }
      }
    }
  }
  if (!best) return false;
  const nl = Math.hypot(normal[0], normal[1]);
  if (nl < 1e-6) return false;
  if (bestD < 0.5) return true; // wand staat (bijna) op de weg-as
  const dot = ((best[0] - mid[0]) * normal[0] + (best[1] - mid[1]) * normal[1]) / (bestD * nl);
  return dot > 0.5;
}
