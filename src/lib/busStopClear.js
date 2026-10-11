// Een bus (12 m) mag bij de halte niet op een kruispuntvlak staan (puur). `clearStop` schuift de stop-t langs de route
// naar achteren of naar voren tot de bus een kruispunt vrij laat.

/** Kruispuntknopen van het wegennet: knopen waar >= 3 verschillende buurknopen aan hangen. */
export function junctionNodes(graph) {
  const nb = new Map();
  for (const e of graph?.edges ?? []) {
    for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) (nb.get(a) ?? nb.set(a, new Set()).get(a)).add(b);
  }
  const out = [];
  for (const [i, set] of nb) if (set.size >= 3 && graph.nodes[i]) out.push({ x: graph.nodes[i].x, z: graph.nodes[i].z });
  return out;
}

function at(points, cum, s) {
  const t = Math.max(0, Math.min(cum.at(-1), s));
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= t) lo = m; else hi = m; }
  const a = points[lo], b = points[Math.min(lo + 1, points.length - 1)], L = cum[Math.min(lo + 1, cum.length - 1)] - cum[lo];
  const f = L > 1e-9 ? (t - cum[lo]) / L : 0;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** Staat een bus met midden op route-afstand `t` (lengte `half` * 2) binnen `radius` m van een kruispuntknoop? */
export function busOnJunction(points, cum, t, junctions, { half = 6, radius = 7 } = {}) {
  for (let s = -half; s <= half + 1e-6; s += 2) {
    const [x, z] = at(points, cum, t + s);
    for (const j of junctions) if (Math.abs(j.x - x) < radius && Math.abs(j.z - z) < radius && Math.hypot(j.x - x, j.z - z) < radius) return true;
  }
  return false;
}

/**
 * Stop-t zonder kruispunt onder de bus: de kleinste verschuiving (stap 1 m, naar achteren eerst) tot `maxShift` m.
 * Is overal een kruispunt (of staat de stop op een korte route), dan blijft `t` ongewijzigd.
 */
export function clearStop(points, cum, t, junctions, { maxShift = 22, ...opts } = {}) {
  if (!junctions.length || !busOnJunction(points, cum, t, junctions, opts)) return t;
  for (let d = 1; d <= maxShift; d++) {
    for (const s of [-d, d]) {
      const c = t + s;
      if (c < 0 || c > cum.at(-1)) continue;
      if (!busOnJunction(points, cum, c, junctions, opts)) return c;
    }
  }
  return t;
}
