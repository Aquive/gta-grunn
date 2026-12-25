// Wegengraaf voor verkeer (pure, geen three). Knopen waar wegen een punt delen (snap 0,5 m) en op wegeinden;
// gerichte kanten per rijrichting, punten al verschoven naar de rijstrook (NL: rechts rijden).

import { laneOffset } from './laneOffset.js';
import { densify, scanKerbs, reverseKerbs, laneProfile } from './carriageway.js';
import { combineAccess } from './access.js';
import { resolveTurns } from './turnRestrictions.js';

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

/** Toegang van wegstuk center (punten start..i van r) met de barrières (paaltjes, bussluizen) die erop liggen. */
function withBarriers(access, r, center) {
  if (!r.bars) return access;
  for (const [x, z, a] of r.bars) {
    if (center.some((p) => Math.abs(p[0] - x) < 0.05 && Math.abs(p[1] - z) < 0.05)) access = combineAccess(access, a);
  }
  return access;
}

/**
 * @param {Array<{group:string, kind?:string, oneway?:boolean, points:number[][]}>} roads
 *   optioneel per weg: access/accessBack, contra ('psv'|'bus'|'taxi': tegenrichting van een eenrichtingsweg voor OV),
 *   bars: [[x, z, access]] barrières op de weg (gelden in beide richtingen voor het hele wegstuk)
 * @param {{roadAt?: (x:number, z:number) => boolean, turns?: object[]}} [opts]
 *   roadAt: punt ligt op de BGT-rijbaan → rijstroken blijven daarbinnen (lib/carriageway.js)
 *   turns: afslagverboden (city.turnRestrictions, zie turnRestrictions.js) → graph.turns
 *   reverseOneway: (politiegraaf) ook een tegenkant voor gewone eenrichtingswegen (contra, geen rotondes), met e.barred bij paaltjes/bussluizen
 * @returns {{nodes: {x:number,z:number}[], edges: object[], out: number[][], turns?: object}}
 *   edge: {from, to, length, points, cum, kind: 'road'|'cycleway', hw, seg, oneway, access: 'all'|'dest'|'psv'|'bus'|'taxi'|'none',
 *     ri: index van de weg in `roads`, dir: 1 heen / -1 terug, contra: tegen de eenrichting in (alleen OV),
 *     nb: [middenlijnpunt naast de from-knoop, middenlijnpunt naast de to-knoop]}
 */
export function buildRoadGraph(roads, { roadAt = null, turns = null, reverseOneway = false, lanes = null } = {}) {
  // lanes: vooraf berekende rijstrookoffsets per kant (src/roadLanesWorker.js, zelfde code) → geen rijbaanscan hier
  const pre = (f) => (lanes ? lanes[edges.length] ?? undefined : f());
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
  for (let ri = 0; ri < roads.length; ri++) {
    const r = roads[ri];
    if (!((r.group === 'road' || r.group === 'cycleway') && r.points.length >= 2)) continue;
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
      // rijstrook binnen de BGT-rijbaan (alle autowegen met roadAt, ook service en access=none: eigen breedte)
      const access = withBarriers(r.access ?? 'all', r, center);
      const barred = access !== (r.access ?? 'all');
      const fit = roadAt && kind === 'road';
      const dense = fit ? densify(center, 2.5) : center;
      const kerbs = fit && !lanes ? scanKerbs(dense, roadAt) : null;
      const n = center.length;
      const add = (from, to, pts, acc, off, dir, base = std) => {
        const points = offsetPolyline(pts, off ?? base);
        const cum = cumulative(points);
        const nb = dir > 0 ? [center[1], center[n - 2]] : [center[n - 2], center[1]];
        const e = { from, to, length: cum.at(-1), points, cum, off: off ?? null, kind, hw: r.kind ?? null, width: r.width ?? null, seg, oneway: !!r.oneway, access: acc, ri, dir, nb };
        if (barred) e.barred = true; // paaltje/bussluis op dit stuk: alleen voor hulpdiensten met zwaailicht
        if (dir < 0 && r.oneway) { e.contra = true; if (r.bikeContra && kind === 'road') e.bikeContra = true; }
        edges.push(e);
      };
      const rev = [...dense].reverse();
      add(a, b, dense, access, lanes ? lanes[edges.length] : kerbs && laneProfile(kerbs, r, dense, roadAt, { right: r.parking === 'right' || r.parking === 'both', left: r.parking === 'left' || r.parking === 'both' }), 1);
      // tegenrichting: rechts en links wisselen mee; het profiel is dan de linkerkant van de heenrichting
      if (!r.oneway) add(b, a, rev, withBarriers(r.accessBack ?? r.access ?? 'all', r, center), pre(() => kerbs ? laneProfile(reverseKerbs(kerbs), r, rev, roadAt, { right: r.parking === 'left' || r.parking === 'both', left: r.parking === 'right' || r.parking === 'both' }) : undefined), -1);
      // eenrichtingsweg met busbaan/taxi in de tegenrichting (oneway:psv=no): eigen kant rechts van de as
      else if (r.contra && kind === 'road') add(b, a, rev, withBarriers(r.contra, r, center), pre(() => kerbs ? laneProfile(reverseKerbs(kerbs), { width: r.width, oneway: false }, rev, roadAt, { right: r.parking === 'left' || r.parking === 'both', left: r.parking === 'right' || r.parking === 'both' }) : undefined), -1, laneOffset(r.width, false, kind));
      // eenrichtingsweg waar fietsers tegen de richting in mogen (oneway:bicycle=no): alleen-fietsen-kant, auto's en bussen niet
      else if (r.bikeContra && kind === 'road') add(b, a, rev, 'none', undefined, -1, laneOffset(r.width, false, kind));
      else if (reverseOneway && kind === 'road' && !r.rb) add(b, a, rev, withBarriers(r.access ?? 'all', r, center), undefined, -1, laneOffset(r.width, false, kind));
      seg++;
    }
  }
  const out = nodes.map(() => []);
  edges.forEach((e, i) => out[e.from].push(i));
  const graph = { nodes, edges, out };
  if (roadAt) Object.defineProperty(graph, 'roadAt', { value: roadAt }); // voor bochtbogen/buslijnen in traffic.js (niet opgeslagen)
  if (turns?.length) graph.turns = resolveTurns(graph, turns, (p) => nodeOf.get(key(p)) ?? -1);
  return graph;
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

/**
 * Als strongCore, maar op de lijngraaf (kant → kant), zodat afslagverboden meetellen: een kant hoort bij de kern als
 * hij in een sterk samenhangende component van kanten ligt (≥ minLength m). Overgang a → b bestaat als allow(b),
 * turnOk(a, b) en b geen keren op hetzelfde wegstuk is, tenzij er vanaf a geen andere toegestane kant is (doodlopend).
 * Zo past de kern precies bij de keuze in traffic.js: in de kern is er altijd een vervolg dat in de kern blijft.
 * @returns {Uint8Array} per kant 1 = in de kern
 */
export function strongCoreTurns(graph, allow, turnOk, minLength = 300) {
  const { edges, out } = graph;
  const n = edges.length;
  const ok = edges.map((e) => !!allow(e));
  const succ = new Array(n);
  for (let a = 0; a < n; a++) {
    if (!ok[a]) { succ[a] = []; continue; }
    const all = out[edges[a].to].filter((b) => ok[b] && turnOk(a, b));
    const fwd = all.filter((b) => edges[b].seg !== edges[a].seg);
    succ[a] = fwd.length ? fwd : all;
  }
  const index = new Int32Array(n).fill(-1), low = new Int32Array(n), comp = new Int32Array(n).fill(-1);
  const onStack = new Uint8Array(n);
  const stack = [];
  let idx = 0, nComp = 0;
  for (let s = 0; s < n; s++) {
    if (!ok[s] || index[s] >= 0) continue;
    const work = [[s, 0]];
    index[s] = low[s] = idx++; stack.push(s); onStack[s] = 1;
    while (work.length) {
      const top = work[work.length - 1];
      const v = top[0];
      const list = succ[v];
      if (top[1] < list.length) {
        const w = list[top[1]++];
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
  // component zonder interne overgang (losse kant zonder lus) telt niet
  const size = new Float64Array(nComp), cyclic = new Uint8Array(nComp);
  for (let a = 0; a < n; a++) {
    if (!ok[a]) continue;
    size[comp[a]] += edges[a].length;
    if (succ[a].some((b) => comp[b] === comp[a])) cyclic[comp[a]] = 1;
  }
  let max = 0;
  for (let c = 0; c < nComp; c++) if (cyclic[c]) max = Math.max(max, size[c]);
  const min = Math.min(minLength, max) || Infinity;
  return Uint8Array.from(edges, (e, i) => (ok[i] && cyclic[comp[i]] && size[comp[i]] >= min ? 1 : 0));
}
