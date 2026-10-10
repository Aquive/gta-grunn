// Wegengraaf voor verkeer (pure, geen three). Knopen waar wegen een punt delen (snap 0,5 m) en op wegeinden;
// gerichte kanten per rijrichting, punten al verschoven naar de rijstrook (NL: rechts rijden).

import { laneOffset } from './laneOffset.js';
import { densify, scanKerbs, reverseKerbs, laneProfile } from './carriageway.js';

/** Oude vaste waarden; nog gebruikt door parkeerlogica (T26). Verkeer gebruikt laneOffset(). */
export const LANE_OFFSET = { road: 1.6, cycleway: 0.8 };

const SNAP = 0.5;
const key = ([x, z]) => `${Math.round(x / SNAP)},${Math.round(z / SNAP)}`;

/** Rechts = (-dz, dx) bij heading-conventie 0 = -z (zie car.js). `d`: getal of een offset per punt. */
export function offsetPolyline(pts, d) {
  if (!d || (d.length !== undefined && !d.some(Boolean))) return pts.map(([x, z]) => [x, z]);
  const n = pts.length;
  const normals = [];
  for (let i = 0; i + 1 < n; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
    const l = Math.hypot(dx, dz) || 1;
    normals.push([-dz / l, dx / l]);
  }
  return pts.map(([x, z], i) => {
    const a = normals[Math.max(0, i - 1)], b = normals[Math.min(normals.length - 1, i)];
    let nx = a[0] + b[0], nz = a[1] + b[1];
    const l = Math.hypot(nx, nz);
    if (l < 1e-6) { nx = b[0]; nz = b[1]; } else { nx /= l; nz /= l; }
    const cos = Math.max(0.5, nx * b[0] + nz * b[1]); // miter, begrensd op 2×
    const di = typeof d === 'number' ? d : d[i];
    return [x + (nx * di) / cos, z + (nz * di) / cos];
  });
}

function cumulative(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

/**
 * @param {Array<{group:string, kind?:string, oneway?:boolean, points:number[][]}>} roads
 * @param {{roadAt?: (x:number, z:number) => boolean}} [opts]  roadAt: punt ligt op de BGT-rijbaan → rijstroken blijven daarbinnen (lib/carriageway.js)
 * @returns {{nodes: {x:number,z:number}[], edges: object[], out: number[][]}}
 *   edge: {from, to, length, points, cum, kind: 'road'|'cycleway', hw, seg, oneway, access: 'all'|'dest'|'psv'|'bus'|'taxi'|'none'}
 */
export function buildRoadGraph(roads, { roadAt = null } = {}) {
  const usable = roads.filter((r) => (r.group === 'road' || r.group === 'cycleway') && r.points.length >= 2);
  const count = new Map();
  for (const r of usable) for (const p of r.points) count.set(key(p), (count.get(key(p)) ?? 0) + 1);

  const nodes = [];
  const nodeOf = new Map();
  const nodeAt = (p) => {
    const k = key(p);
    if (!nodeOf.has(k)) { nodeOf.set(k, nodes.length); nodes.push({ x: p[0], z: p[1] }); }
    return nodeOf.get(k);
  };

  const edges = [];
  let seg = 0;
  for (const r of usable) {
    const last = r.points.length - 1;
    let start = 0;
    for (let i = 1; i <= last; i++) {
      if (i !== last && count.get(key(r.points[i])) < 2) continue;
      const center = r.points.slice(start, i + 1);
      const a = nodeAt(r.points[start]), b = nodeAt(r.points[i]);
      start = i;
      const len = cumulative(center).at(-1);
      if (len < 0.5) continue;
      const kind = r.group;
      const std = laneOffset(r.width, r.oneway, kind);
      // rijstrook binnen de BGT-rijbaan (alleen auto's/bussen: wegen met roadAt); anders de standaardligging
      // erven en afgesloten wegen blijven op de standaardligging (weinig verkeer, bespaart laadtijd)
      const fit = roadAt && kind === 'road' && r.access !== 'none' && r.kind !== 'service';
      const dense = fit ? densify(center) : center;
      const kerbs = fit ? scanKerbs(dense, roadAt) : null;
      const add = (from, to, pts, access, off) => {
        const points = offsetPolyline(pts, off ?? std);
        const cum = cumulative(points);
        edges.push({ from, to, length: cum.at(-1), points, cum, off: off ?? null, kind, hw: r.kind ?? null, width: r.width ?? null, seg, oneway: !!r.oneway, access });
      };
      const access = r.access ?? 'all';
      const rev = [...dense].reverse();
      add(a, b, dense, access, kerbs && laneProfile(kerbs, r, dense, roadAt, { right: r.parking === 'right' || r.parking === 'both', left: r.parking === 'left' || r.parking === 'both' }));
      // tegenrichting: rechts en links wisselen mee; het profiel is dan de linkerkant van de heenrichting
      if (!r.oneway) add(b, a, rev, r.accessBack ?? access, kerbs ? laneProfile(reverseKerbs(kerbs), r, rev, roadAt, { right: r.parking === 'left' || r.parking === 'both', left: r.parking === 'right' || r.parking === 'both' }) : undefined);
      seg++;
    }
  }
  const out = nodes.map(() => []);
  edges.forEach((e, i) => out[e.from].push(i));
  return { nodes, edges, out };
}

/** Punt en richting op afstand s langs een polyline met cumulatieve lengtes. `out` (optioneel) wordt hergebruikt. */
export function pointAlong(points, cum, s, out = { x: 0, z: 0, dx: 0, dz: 0 }) {
  const n = points.length;
  if (s <= 0) return seg(points, 0, 0, out);
  if (s >= cum[n - 1]) return seg(points, n - 2, 1, out);
  let i = 0;
  while (i < n - 2 && cum[i + 1] < s) i++;
  const l = cum[i + 1] - cum[i];
  return seg(points, i, l > 0 ? (s - cum[i]) / l : 0, out);
}

function seg(points, i, f, out) {
  const p0 = points[i], p1 = points[i + 1];
  const x0 = p0[0], z0 = p0[1];
  const dx = p1[0] - x0, dz = p1[1] - z0;
  const l = Math.hypot(dx, dz) || 1;
  out.x = x0 + dx * f; out.z = z0 + dz * f; out.dx = dx / l; out.dz = dz / l;
  return out;
}

export { cumulative };

/**
 * Sterk samenhangende componenten van de deelgraaf met kanten waarvoor `allow(edge)` geldt (iteratieve Tarjan).
 * @param {number} [minLength]  componenten met minder rijlengte (m) vallen weg (de grootste blijft altijd)
 * @returns {Uint8Array} per kant 1 als die binnen één component van minstens minLength m ligt: daarin kan een
 *   voertuig altijd verder en altijd terug, dus geen vastlopen op doodlopende stukjes of eenrichtingsfuiken.
 *   Kanten tússen componenten vallen weg (anders loopt een auto een component uit en komt niet terug).
 */
export function strongCore(graph, allow, minLength = 300) {
  const { nodes, edges, out } = graph;
  const n = nodes.length;
  const index = new Int32Array(n).fill(-1), low = new Int32Array(n), comp = new Int32Array(n).fill(-1);
  const onStack = new Uint8Array(n);
  const stack = [];
  let idx = 0, nComp = 0;
  const ok = edges.map((e) => !!allow(e));
  for (let s = 0; s < n; s++) {
    if (index[s] >= 0) continue;
    const work = [[s, 0]];
    index[s] = low[s] = idx++; stack.push(s); onStack[s] = 1;
    while (work.length) {
      const top = work[work.length - 1];
      const v = top[0];
      const list = out[v];
      if (top[1] < list.length) {
        const ei = list[top[1]++];
        if (!ok[ei]) continue;
        const w = edges[ei].to;
        if (index[w] < 0) { index[w] = low[w] = idx++; stack.push(w); onStack[w] = 1; work.push([w, 0]); }
        else if (onStack[w]) low[v] = Math.min(low[v], index[w]);
      } else {
        work.pop();
        if (work.length) { const u = work[work.length - 1][0]; low[u] = Math.min(low[u], low[v]); }
        if (low[v] === index[v]) {
          let w;
          do { w = stack.pop(); onStack[w] = 0; comp[w] = nComp; } while (w !== v);
          nComp++;
        }
      }
    }
  }
  const size = new Float64Array(nComp);
  edges.forEach((e, i) => { if (ok[i] && comp[e.from] === comp[e.to]) size[comp[e.from]] += e.length; });
  const min = Math.min(minLength, Math.max(0, ...size)) || Infinity; // de grootste component telt altijd mee
  return Uint8Array.from(edges, (e, i) => (ok[i] && comp[e.from] === comp[e.to] && size[comp[e.from]] >= min ? 1 : 0));
}
