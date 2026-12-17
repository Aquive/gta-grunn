import { distToSegment } from './polygon.js';

/** Richting van segment a→b als rotation.y waarmee lokale +z langs het segment wijst, in [0, π). */
export function segmentHeading(a, b) {
  let rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
  if (rot < 0) rot += Math.PI;
  if (rot >= Math.PI) rot -= Math.PI;
  return rot;
}

const key = (cx, cz) => `${cx},${cz}`;
/** Numerieke celsleutel (zelfde cel als `key`): voor hete lussen, zonder string per opzoeking. */
export const numKey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);

/** Segment-index per gridcel; standaard alleen wegen met naam (`unnamed`: ook naamloze, onder die naam). */
export function createRoadIndex(roads, cellSize = 50, unnamed = null) {
  const cells = new Map(), ncells = new Map();
  for (const r of roads) {
    if (!r.name && !unnamed) continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const seg = { name: r.name ?? unnamed, a: r.points[i], b: r.points[i + 1], points: r.points, width: r.width, oneway: !!r.oneway };
      const minX = Math.min(seg.a[0], seg.b[0]), maxX = Math.max(seg.a[0], seg.b[0]);
      const minZ = Math.min(seg.a[1], seg.b[1]), maxZ = Math.max(seg.a[1], seg.b[1]);
      for (let cx = Math.floor(minX / cellSize); cx <= Math.floor(maxX / cellSize); cx++) {
        for (let cz = Math.floor(minZ / cellSize); cz <= Math.floor(maxZ / cellSize); cz++) {
          const k = key(cx, cz);
          if (!cells.has(k)) { const l = []; cells.set(k, l); ncells.set(numKey(cx, cz), l); }
          cells.get(k).push(seg);
        }
      }
    }
  }
  return { cells, ncells, cellSize }; // ncells: dezelfde lijsten onder numKey (streetWall/streetEdge)
}

export function nearestRoadName(index, x, z, maxDist = 12) {
  const { cells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(x / cellSize), cz0 = Math.floor(z / cellSize);
  let best = null, bestD = maxDist;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      for (const seg of cells.get(key(cx, cz)) ?? []) {
        const d = distToSegment([x, z], seg.a, seg.b);
        if (d < bestD) { bestD = d; best = seg.name; }
      }
    }
  }
  return best;
}

/**
 * Dichtstbijzijnde benoemde wegsegment: {name, a, b, point, dist, rot}. rot = rotation.y waarmee lokale +z
 * langs het segment wijst, genormaliseerd naar [0, π). null als er niets binnen maxDist ligt.
 */
export function nearestRoadSegment(index, x, z, maxDist = 12) {
  const { cells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(x / cellSize), cz0 = Math.floor(z / cellSize);
  let best = null, bestD = maxDist;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      for (const seg of cells.get(key(cx, cz)) ?? []) {
        const d = distToSegment([x, z], seg.a, seg.b);
        if (d < bestD) { bestD = d; best = seg; }
      }
    }
  }
  if (!best) return null;
  const dx = best.b[0] - best.a[0], dz = best.b[1] - best.a[1];
  const len2 = dx * dx + dz * dz;
  const t = len2 ? Math.max(0, Math.min(1, ((x - best.a[0]) * dx + (z - best.a[1]) * dz) / len2)) : 0;
  const rot = segmentHeading(best.a, best.b);
  return { name: best.name, a: best.a, b: best.b, points: best.points, width: best.width, oneway: best.oneway, point: [best.a[0] + t * dx, best.a[1] + t * dz], dist: bestD, rot };
}

/** Alle straatnamen met een segment binnen maxDist van (x, z). */
export function roadNamesNear(index, x, z, maxDist = 12) {
  const { cells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(x / cellSize), cz0 = Math.floor(z / cellSize);
  const names = new Set();
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      for (const seg of cells.get(key(cx, cz)) ?? []) if (distToSegment([x, z], seg.a, seg.b) <= maxDist) names.add(seg.name);
    }
  }
  return names;
}
