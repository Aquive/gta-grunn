const key = (cx, cz) => `${cx},${cz}`;

/** Segment-index per gridcel; alleen wegen met naam. */
export function createRoadIndex(roads, cellSize = 50) {
  const cells = new Map();
  for (const r of roads) {
    if (!r.name) continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const seg = { name: r.name, a: r.points[i], b: r.points[i + 1] };
      const minX = Math.min(seg.a[0], seg.b[0]), maxX = Math.max(seg.a[0], seg.b[0]);
      const minZ = Math.min(seg.a[1], seg.b[1]), maxZ = Math.max(seg.a[1], seg.b[1]);
      for (let cx = Math.floor(minX / cellSize); cx <= Math.floor(maxX / cellSize); cx++) {
        for (let cz = Math.floor(minZ / cellSize); cz <= Math.floor(maxZ / cellSize); cz++) {
          const k = key(cx, cz);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(seg);
        }
      }
    }
  }
  return { cells, cellSize };
}

function distToSegment(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const qx = ax + t * dx, qz = az + t * dz;
  return Math.hypot(px - qx, pz - qz);
}

export function nearestRoadName(index, x, z, maxDist = 12) {
  const { cells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(x / cellSize), cz0 = Math.floor(z / cellSize);
  let best = null, bestD = maxDist;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      for (const seg of cells.get(key(cx, cz)) ?? []) {
        const d = distToSegment(x, z, seg.a, seg.b);
        if (d < bestD) { bestD = d; best = seg.name; }
      }
    }
  }
  return best;
}
