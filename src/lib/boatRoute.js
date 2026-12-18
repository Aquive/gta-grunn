// Vaarroutes op het grachtenwater (puur, geen three): wateraster met afstand tot de oever, A* langs het midden van de
// vaargeul en afstanden langs een routelijn. Het raster wordt alleen offline gebruikt (scripts/build-boat-route.mjs
// bakt de rondvaartroute naar lib/boatRouteData.js) en in tests; tijdens het spel is er geen padzoeken.

/** Wateraster: inWater(x, z) → { x0, z0, nx, nz, cell, wet, clear } met clear = afstand (m) tot de dichtstbijzijnde oever. */
export function createWaterGrid(inWater, { minX, maxX, minZ, maxZ }, cell = 4) {
  const nx = Math.ceil((maxX - minX) / cell) + 1, nz = Math.ceil((maxZ - minZ) / cell) + 1;
  const wet = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) wet[j * nx + i] = inWater(minX + i * cell, minZ + j * cell) ? 1 : 0;
  // tweepas-chamfer (3-4): afstand in cellen tot land
  const INF = 1e9, d = new Float32Array(nx * nz);
  for (let k = 0; k < d.length; k++) d[k] = wet[k] ? INF : 0;
  const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : d[j * nx + i]); // buiten het raster = land
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (!d[k]) continue;
    d[k] = Math.min(d[k], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.414, at(i + 1, j - 1) + 1.414);
  }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const k = j * nx + i;
    if (!d[k]) continue;
    d[k] = Math.min(d[k], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.414, at(i - 1, j + 1) + 1.414);
  }
  const clear = new Float32Array(nx * nz);
  for (let k = 0; k < d.length; k++) clear[k] = wet[k] ? Math.max(0.5, d[k] - 0.5) * cell : 0;
  return { x0: minX, z0: minZ, nx, nz, cell, wet, clear };
}

export const cellOf = (g, x, z) => [Math.round((x - g.x0) / g.cell), Math.round((z - g.z0) / g.cell)];

/** Dichtstbijzijnde vaarbare cel (clear ≥ minClear) bij (x, z) binnen maxR m, of null. → [x, z]. */
export function nearestNavigable(g, x, z, minClear = 3, maxR = 80) {
  const [ci, cj] = cellOf(g, x, z), R = Math.ceil(maxR / g.cell);
  let best = null, bd = Infinity;
  for (let j = Math.max(0, cj - R); j <= Math.min(g.nz - 1, cj + R); j++) {
    for (let i = Math.max(0, ci - R); i <= Math.min(g.nx - 1, ci + R); i++) {
      if (g.clear[j * g.nx + i] < minClear) continue;
      const dd = (i - ci) ** 2 + (j - cj) ** 2;
      if (dd < bd) { bd = dd; best = [g.x0 + i * g.cell, g.z0 + j * g.cell]; }
    }
  }
  return best;
}

/** Binaire min-heap op [prioriteit, index]. */
function heap() {
  const a = [];
  return {
    get size() { return a.length; },
    push(p, v) {
      a.push([p, v]);
      let i = a.length - 1;
      while (i > 0) { const q = (i - 1) >> 1; if (a[q][0] <= a[i][0]) break; [a[q], a[i]] = [a[i], a[q]]; i = q; }
    },
    pop() {
      const top = a[0], last = a.pop();
      if (a.length) {
        a[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < a.length && a[l][0] < a[m][0]) m = l;
          if (r < a.length && a[r][0] < a[m][0]) m = r;
          if (m === i) break;
          [a[m], a[i]] = [a[i], a[m]]; i = m;
        }
      }
      return top;
    },
  };
}

/**
 * A* van `from` naar `to` ([x, z]) over cellen met clear ≥ minClear. Kost = afstand × (1 + straf dicht bij de oever),
 * zodat de route het midden van de gracht houdt. → [[x, z], …] (celmiddens) of null.
 */
export function findWaterPath(g, from, to, { minClear = 3.2, comfort = 9 } = {}) {
  const [si, sj] = cellOf(g, ...from), [ti, tj] = cellOf(g, ...to);
  const ok = (i, j) => i >= 0 && j >= 0 && i < g.nx && j < g.nz && g.clear[j * g.nx + i] >= minClear;
  if (!ok(si, sj) || !ok(ti, tj)) return null;
  const n = g.nx * g.nz, cost = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
  const h = heap(), s = sj * g.nx + si, t = tj * g.nx + ti;
  cost[s] = 0; h.push(0, s);
  const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  while (h.size) {
    const [pr, k] = h.pop();
    if (k === t) break;
    if (pr > cost[k] + Math.hypot((k % g.nx) - ti, Math.floor(k / g.nx) - tj) * g.cell + 1e-3) continue; // verouderde invoer
    const i = k % g.nx, j = (k - i) / g.nx;
    for (const [di, dj, w] of nb) {
      const ni = i + di, nj = j + dj;
      if (!ok(ni, nj)) continue;
      if (di && dj && (!ok(i + di, j) || !ok(i, j + dj))) continue; // niet door een hoek snijden
      const nk = nj * g.nx + ni, c = g.clear[nk];
      const step = w * g.cell * (1 + 2 * Math.max(0, (comfort - c) / comfort));
      const nc = cost[k] + step;
      if (nc < cost[nk]) {
        cost[nk] = nc; prev[nk] = k;
        h.push(nc + Math.hypot(ti - ni, tj - nj) * g.cell, nk);
      }
    }
  }
  if (prev[t] < 0 && t !== s) return null;
  const out = [];
  for (let k = t; k >= 0; k = prev[k]) { const i = k % g.nx, j = (k - i) / g.nx; out.push([g.x0 + i * g.cell, g.z0 + j * g.cell]); if (k === s) break; }
  return out.reverse();
}

/** Dunt een routelijn uit tot hoekpunten die de lijn tot op `tol` m volgen (Douglas-Peucker). */
export function simplifyLine(pts, tol = 1.5) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const dx = pts[b][0] - pts[a][0], dz = pts[b][1] - pts[a][1], l2 = dx * dx + dz * dz;
      const t = l2 ? Math.max(0, Math.min(1, ((pts[i][0] - pts[a][0]) * dx + (pts[i][1] - pts[a][1]) * dz) / l2)) : 0;
      const d = Math.hypot(pts[i][0] - pts[a][0] - dx * t, pts[i][1] - pts[a][1] - dz * t);
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Lengte van een polylijn. */
export const lineLength = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

/**
 * Punt op afstand `s` langs een lus (laatste punt = eerste): → { x, z, heading (rad, vaarrichting als cos/sin), seg }.
 * Een afgeronde bocht komt van de route zelf (celmiddens); we mengen de richting van de omliggende segmenten zacht.
 */
export function pointOnLoop(cum, pts, s) {
  const total = cum[cum.length - 1];
  s = ((s % total) + total) % total;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const t = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
  const a = pts[lo], b = pts[hi];
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, heading: Math.atan2(b[1] - a[1], b[0] - a[0]), seg: lo };
}

/** Cumulatieve afstanden langs een polylijn. */
export function cumulative(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

/**
 * Chaikin-afronding van een open polylijn (`rounds` keer): bochten worden vloeiend, begin- en eindpunt blijven staan.
 * `ok(x0, z0, x1, z1)` bewaakt de oever (rechte lijn vrij water?): een hoek wordt alleen afgesneden als de nieuwe lijnstukken ok zijn.
 */
export function smoothLine(pts, rounds = 2, ok = () => true) {
  let cur = pts;
  for (let r = 0; r < rounds; r++) {
    if (cur.length < 3) return cur;
    const next = [cur[0]];
    for (let i = 1; i < cur.length - 1; i++) {
      const a = cur[i - 1], b = cur[i], c = cur[i + 1];
      const p = [0.75 * b[0] + 0.25 * a[0], 0.75 * b[1] + 0.25 * a[1]], q = [0.75 * b[0] + 0.25 * c[0], 0.75 * b[1] + 0.25 * c[1]];
      // beide kortere zijden (vorige→p, q→volgende) en de afgesneden hoek p→q moeten vrij water zijn
      if (ok(a[0], a[1], p[0], p[1]) && ok(p[0], p[1], q[0], q[1]) && ok(q[0], q[1], c[0], c[1])) next.push(p, q); else next.push(b);
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}
