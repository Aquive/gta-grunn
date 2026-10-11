// Busroutes uit OSM `relation route=bus` (pure). Ways in member-volgorde aaneen; gaten splitsen de route.
import { distToSegment } from './polygon.js';
import { clipPolylineToRing } from './playArea.js';

/**
 * Voeg ways (node-id-lijsten, in volgorde) aaneen tot ketens; een way wordt zo nodig omgekeerd.
 * Past de volgende way niet aan het eind, dan begint een nieuwe keten.
 * @param {string[][]} parts
 * @returns {string[][]}
 */
export function joinWays(parts) {
  const chains = [];
  let chain = null, single = false;
  for (const raw of parts) {
    if (raw.length < 2) continue;
    const p = [...raw];
    if (chain) {
      const touches = (id) => p[0] === id || p[p.length - 1] === id;
      // eerste way van een keten mag nog omdraaien als de tweede op zijn begin aansluit
      if (single && !touches(chain[chain.length - 1]) && touches(chain[0])) chain.reverse();
      const e = chain[chain.length - 1];
      if (p[0] === e) { chain.push(...p.slice(1)); single = false; continue; }
      if (p[p.length - 1] === e) { chain.push(...p.reverse().slice(1)); single = false; continue; }
    }
    chain = p;
    single = true;
    chains.push(chain);
  }
  return chains;
}

const len = (pts) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
};

/** Langste aaneengesloten deel van een polyline binnen de bounds. */
function clipLongest(pts, b) {
  let best = [], cur = [];
  const inside = ([x, z]) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
  for (const p of pts) {
    if (inside(p)) cur.push(p);
    else { if (len(cur) > len(best)) best = cur; cur = []; }
  }
  return len(cur) > len(best) ? cur : best;
}

const normRef = (ref) => String(ref ?? '').trim().replace(/^0+(?=\d)/, '').toUpperCase();

/** Aandeel punten van `c` dat dicht bij een segment van `o` ligt dat dezelfde kant op loopt (dezelfde rijrichting). */
function sharedSameDirection(c, o, reach = 15) {
  if (!c.length) return 0;
  let hit = 0;
  for (let k = 0; k < c.length; k++) {
    const p = c[k], q = c[Math.min(k + 1, c.length - 1)], r = c[Math.max(k - 1, 0)];
    const dx = q[0] - r[0], dz = q[1] - r[1];
    for (let i = 1; i < o.length; i++) {
      if (distToSegment(p, o[i - 1], o[i]) > reach) continue;
      if ((o[i][0] - o[i - 1][0]) * dx + (o[i][1] - o[i - 1][1]) * dz > 0) { hit++; break; }
    }
  }
  return hit / c.length;
}

/** Langste aaneengesloten deel binnen de speelgebied-polygoon. */
function clipRing(pts, ring) {
  let best = [];
  for (const piece of pts.length >= 2 ? clipPolylineToRing(pts, ring) : []) if (len(piece) > len(best)) best = piece;
  return best;
}

/**
 * @param {{nodes: Map, ways: Array, relations: Array}} data
 * @param {(node) => [number, number]} toXZ  projectie van een node naar [x, z]
 * @param {{bounds, ring?: number[][], lines?: Iterable<string>, max?: number, minLength?: number, stopRadius?: number}} opts
 *   `ring`: speelgebied-polygoon (knipt daarop i.p.v. de rechthoek). `lines`: refs van lijnen die rijden (GTFS); dan komen
 *   alle varianten van die lijnen in beide richtingen (zonder dubbelen) in aanmerking, tot `max`; zonder `lines` de oude keuze.
 * @returns {{ref, name, points, stops}[]}
 */
export function buildBusRoutes(data, toXZ, { bounds, ring = null, lines = null, max = 6, minLength = 300, stopRadius = 12 } = {}) {
  const byId = new Map(data.ways.map((w) => [w.id, w]));
  const stopNodes = [];
  for (const n of data.nodes.values()) if (n.busStop) stopNodes.push(toXZ(n));
  const candidates = [];
  for (const rel of data.relations ?? []) {
    if (rel.tags.type !== 'route' || rel.tags.route !== 'bus') continue;
    const parts = rel.members.filter((m) => m.type === 'way' && !/platform/.test(m.role) && byId.has(m.ref)).map((m) => byId.get(m.ref).nodeIds);
    let best = [];
    for (const chain of joinWays(parts)) {
      // ontbrekende nodes breken de keten
      let cur = [];
      const flush = () => { const c = ring ? clipRing(cur, ring) : clipLongest(cur, bounds); if (len(c) > len(best)) best = c; cur = []; };
      for (const id of chain) {
        const n = data.nodes.get(id);
        if (!n) { flush(); continue; }
        const [x, z] = toXZ(n);
        cur.push([Math.round(x * 10) / 10 + 0, Math.round(z * 10) / 10 + 0]);
      }
      flush();
    }
    const length = len(best);
    if (length < minLength) continue;
    candidates.push({ ref: rel.tags.ref ?? null, name: rel.tags.name ?? null, points: best, length });
  }
  candidates.sort((a, b) => b.length - a.length);
  const rank = lines ? new Map([...lines].map((r, i) => [normRef(r), i]).reverse()) : null; // eerste ref = hoogste prioriteit
  const want = rank;
  // Eerst routes over een eigen tracé (≤ 60 % gedeeld met een gekozen route), daarvan het restant aanvullen.
  const near = (p, pts) => { for (let i = 1; i < pts.length; i++) if (distToSegment(p, pts[i - 1], pts[i]) <= 15) return true; return false; };
  const shared = (c, chosen) => Math.max(0, ...chosen.map((o) => c.points.filter((p) => near(p, o.points)).length / c.points.length));
  const seen = new Set(), picked = [];
  if (want) {
    // Rijdende lijnen (op volgorde van `lines`): alle varianten en beide richtingen, maar geen tweede variant over hetzelfde tracé in dezelfde richting.
    const ranked = candidates.filter((c) => want.has(normRef(c.ref))).sort((a, b) => want.get(normRef(a.ref)) - want.get(normRef(b.ref)) || b.length - a.length);
    for (const c of ranked) {
      if (picked.length >= max) break;
      if (picked.some((o) => normRef(o.ref) === normRef(c.ref) && sharedSameDirection(c.points, o.points) > 0.8)) continue;
      picked.push(c);
    }
    picked.sort((a, b) => normRef(a.ref).localeCompare(normRef(b.ref), 'nl', { numeric: true }) || b.length - a.length);
  }
  for (const distinct of want ? [] : [true, false]) {
    for (const c of candidates) {
      if (picked.length >= max) break;
      if ((c.ref && seen.has(c.ref)) || picked.includes(c)) continue;
      if (distinct && shared(c, picked) > 0.6) continue;
      seen.add(c.ref);
      picked.push(c);
    }
  }
  const out = [];
  for (const c of picked) {
    const stops = stopNodes.filter((s) => {
      for (let i = 1; i < c.points.length; i++) if (distToSegment(s, c.points[i - 1], c.points[i]) <= stopRadius) return true;
      return false;
    }).map(([x, z]) => [Math.round(x * 10) / 10 + 0, Math.round(z * 10) / 10 + 0]);
    out.push({ ref: c.ref, name: c.name, points: c.points, stops });
  }
  return out;
}
