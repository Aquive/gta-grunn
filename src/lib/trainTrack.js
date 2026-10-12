// Rijlijnen voor de treinen bij Groningen hoofdstation (puur, geen three).
// Uit `city.railways` (OSM railway=rail, lib/rails.js): spoorgraaf met knopen op de eindpunten en op gedeelde
// tussenpunten (wissels). Per GTFS-spoor 1..7: een kern (het OSM-stuk dat de stationsas kruist) met per kant (west:
// richting Noord/Leeuwarden, oost: Europapark/Zwolle/Veendam) een aanloop naar de kaartrand. Rechtsrijden: wie de
// stad uit rijdt neemt het rechter hoofdspoor (out), wie binnenkomt het linker (in). Een kopspoor (buffer, spoor 4-7
// aan de westkant) heeft geen open westkant.
// Spoornummer: OSM `railway:track_ref` (`r.track`, extractRailways bewaart hem sinds deze taak), anders de volgorde
// noord → zuid van de sporen die de stationsas (x = STATION.x) kruisen (gecontroleerd tegen OSM: spoor 1 noord … 7 zuid).
// Afstanden `s` zijn ankergebonden: s = 0 aan het westeinde van de kern, oplopend naar het oosten, op elk pad gelijk.

export const STATION = { x: -166, z: 990 };
const MAX_TURN = (40 * Math.PI) / 180; // grootste knik in een wissel (OSM-geometrie is grof)
const EXTEND = 100; // m rechtdoor voorbij een open einde (buiten de kaartrand): daar verschijnen/verdwijnen de treinen
const PLATFORM_GAP = 4.5; // m: spoorhart tot perronrand
const STEP = 2;
const ZONE = 30; // m rond een wissel of kruising die als één bezettingsvak telt (1:9-wissel: 3 m uit elkaar na ~27 m)

const key = (p) => `${p[0]},${p[1]}`;
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const dirOf = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const angle = (u, v) => Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
const polyLen = (pts) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);

/** Polylijnen gesplitst op knopen: eindpunten van alle sporen, plus tussenpunten die ook in een ander spoor liggen (wissel, kruising). */
export function railGraph(railways) {
  const rails = railways.map((r, i) => ({ ...r, i })).filter((r) => r.kind === 'rail' && r.points?.length >= 2);
  const ends = new Set(), seen = new Map(); // knopen: eindpunten en punten die in meer dan één spoor voorkomen (kruising)
  for (const r of rails) {
    ends.add(key(r.points[0])); ends.add(key(r.points[r.points.length - 1]));
    for (const p of new Set(r.points.map(key))) seen.set(p, (seen.get(p) ?? 0) + 1);
  }
  for (const [k, n] of seen) if (n > 1) ends.add(k);
  const edges = [], nodes = new Map();
  const node = (p) => { const k = key(p); let n = nodes.get(k); if (!n) { n = { k, p, edges: [] }; nodes.set(k, n); } return n; };
  for (const r of rails) {
    let cur = [r.points[0]];
    for (let j = 1; j < r.points.length; j++) {
      cur.push(r.points[j]);
      if (j === r.points.length - 1 || ends.has(key(r.points[j]))) {
        const e = { id: edges.length, rail: r.i, track: r.track ?? null, points: cur, a: node(cur[0]), b: node(cur[cur.length - 1]) };
        e.a.edges.push(e); e.b.edges.push(e);
        edges.push(e);
        cur = [r.points[j]];
      }
    }
  }
  // kruisingen (X zonder gedeelde knoop, bv. twee overloopwissels door elkaar): positie langs elke kant vanaf a
  for (const e of edges) e.crossings = [];
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const e = edges[i], f = edges[j];
    if (e.a === f.a || e.a === f.b || e.b === f.a || e.b === f.b) continue;
    let se = 0;
    for (let k = 1; k < e.points.length; k++) {
      let sf = 0;
      for (let m = 1; m < f.points.length; m++) {
        const t = segX(e.points[k - 1], e.points[k], f.points[m - 1], f.points[m]);
        if (t) {
          const id = `c${e.id}-${f.id}`;
          e.crossings.push({ id, at: se + t[0] * dist(e.points[k - 1], e.points[k]) });
          f.crossings.push({ id, at: sf + t[1] * dist(f.points[m - 1], f.points[m]) });
        }
        sf += dist(f.points[m - 1], f.points[m]);
      }
      se += dist(e.points[k - 1], e.points[k]);
    }
  }
  return { nodes, edges };
}

/** Snijpunt van twee segmenten als [t, u] (0..1 langs elk), anders null. */
function segX(a, b, c, d) {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const qx = c[0] - a[0], qz = c[1] - a[1], t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den;
  return t > 0 && t < 1 && u > 0 && u < 1 ? [t, u] : null;
}

const zAtX = (pts, x) => {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return null;
};

/**
 * Spoornummer → index in `railways` van het spoor langs het perron. OSM-`track` wint; zonder tags de sporen die
 * x = station.x kruisen binnen ±60 m van station.z, noord (kleine z) → zuid, genummerd 1..n.
 * @returns {{tracks: Record<string, number>, source: 'osm'|'order'}}
 */
export function assignTracks(railways, station = STATION) {
  const tagged = {};
  railways.forEach((r, i) => {
    if (r.kind !== 'rail' || !r.track) return;
    const z = zAtX(r.points, station.x);
    if (z !== null && Math.abs(z - station.z) < 60 && tagged[r.track] === undefined) tagged[r.track] = i;
  });
  railways.forEach((r, i) => { if (r.kind === 'rail' && r.track && tagged[r.track] === undefined) tagged[r.track] = i; });
  if (Object.keys(tagged).length) return { tracks: tagged, source: 'osm' };
  const crossing = [];
  railways.forEach((r, i) => {
    if (r.kind !== 'rail') return;
    const z = zAtX(r.points, station.x);
    if (z !== null && Math.abs(z - station.z) < 60) crossing.push([z, i]);
  });
  crossing.sort((a, b) => a[0] - b[0]);
  return { tracks: Object.fromEntries(crossing.map(([, i], n) => [String(n + 1), i])), source: 'order' };
}

/** Punten van een kant, georiënteerd vanaf knoop `from`. */
const oriented = (e, from) => (e.a === from ? e.points : [...e.points].reverse());

/**
 * Alle vloeiende voortzettingen voorbij knoop `at` (binnengekomen met richting `tin`), tot een einde zonder vervolg.
 * @returns {{edges: object[], pts: number[][], end: object}[]} pts begint met at.p
 */
function continuations(at, tin, exclude, maxDepth = 40) {
  const out = [];
  const walk = (node, dirIn, path, pts, depth) => {
    const options = depth < maxDepth ? node.edges.filter((n) => !exclude.has(n) && !path.some((x) => x.e === n)).filter((n) => {
      const s = oriented(n, node);
      return angle(dirIn, dirOf(s[0], s[1])) < MAX_TURN;
    }) : [];
    if (!options.length) { out.push({ edges: path, pts, end: node }); return; }
    for (const n of options) {
      const s = oriented(n, node), end = n.a === node ? n.b : n.a;
      walk(end, dirOf(s[s.length - 2], s[s.length - 1]), path.concat({ e: n, from: node, to: end }), pts.concat(s.slice(1)), depth + 1);
    }
  };
  walk(at, tin, [], [at.p], 0);
  return out;
}

/** Afstand van punt tot polygoonrand (0 binnen). */
function polyDist(p, poly) {
  let inside = false, d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0;
    d = Math.min(d, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz));
  }
  return inside ? 0 : d;
}

/** Kant georiënteerd van `from` naar `to`: lengte, eindknoop als die een wissel is (≥ 3 kanten) en kruisingen (afstand vanaf `from`). */
function edgeInfo(e, from, to) {
  const len = polyLen(e.points), fwd = e.a === from;
  return { id: e.id, len, to: to.edges.length >= 3 ? to.k : null, crossings: e.crossings.map((c) => ({ id: c.id, at: fwd ? c.at : len - c.at })) };
}

/**
 * Aanloop aan één kant: { open, in, out }; in/out = { pts (vanaf het kerneinde naar buiten, zonder het kernpunt),
 * edges: [{id, len}] (naar buiten), end } plus een doorgetrokken stuk van `extend` m als het einde open is.
 */
function sideParts(node, tin, exclude, open, extend) {
  const cands = continuations(node, tin, exclude);
  const isOpen = (c) => open(c.end.p);
  const opens = cands.filter(isOpen);
  const make = (c) => {
    if (!c) return { pts: [], edges: [], end: null };
    const pts = c.pts.slice(1), edges = c.edges.map(({ e, from, to }) => edgeInfo(e, from, to));
    if (isOpen(c) && extend > 0 && c.pts.length >= 2) {
      const p = c.pts[c.pts.length - 1], d = dirOf(c.pts[c.pts.length - 2], p);
      pts.push([p[0] + d[0] * extend, p[1] + d[1] * extend]);
      edges.push({ id: `x${c.end.k}`, len: extend, to: null, crossings: [] });
    }
    return { pts, edges, end: c.end.k };
  };
  if (!opens.length) { // kopspoor: de langste voortzetting tot de buffer
    const c = cands.reduce((b, x) => (!b || polyLen(x.pts) > polyLen(b.pts) ? x : b), null);
    const part = make(c);
    return { open: false, in: part, out: part };
  }
  // per eindknoop de kortste; zijdelingse volgorde t.o.v. de rijrichting naar buiten (rechts = out)
  const byEnd = new Map();
  for (const c of opens) { const b = byEnd.get(c.end.k); if (!b || polyLen(c.pts) < polyLen(b.pts)) byEnd.set(c.end.k, c); }
  const ends = [...byEnd.values()];
  const mean = ends.reduce((a, c) => [a[0] + c.end.p[0] / ends.length, a[1] + c.end.p[1] / ends.length], [0, 0]);
  const h = dirOf(node.p, mean), right = [-h[1], h[0]]; // x oost, z zuid: rechts van (dx, dz) is (-dz, dx)
  const lat = (c) => c.end.p[0] * right[0] + c.end.p[1] * right[1];
  ends.sort((a, b) => lat(b) - lat(a)); // meest rechts eerst
  return { open: true, out: make(ends[0]), in: make(ends[1] ?? ends[0]) };
}

/**
 * Rijlijnen per spoor: { track, core: {pts, edge} (west → oost), w/e: {open, in, out} (zie sideParts),
 * platform: [s0, s1] (ankergebonden, langs het perron), platformIdx (railways-indexen van de perrons ernaast),
 * platformFrom (spoor waarvan het perronbereik geleend is als er geen perronpolygoon langs ligt), source }.
 */
export function trackRoutes(railways, { station = STATION, extend = EXTEND } = {}) {
  const graph = railGraph(railways);
  const { tracks, source } = assignTracks(railways, station);
  const platforms = railways.map((r, i) => ({ ...r, i })).filter((r) => r.kind === 'platform');
  const xs = graph.edges.flatMap((e) => e.points.map((p) => p[0]));
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const routes = {};
  for (const [track, railIdx] of Object.entries(tracks)) {
    const seed = graph.edges.find((e) => e.rail === railIdx && zAtX(e.points, station.x) !== null) ?? graph.edges.find((e) => e.rail === railIdx);
    if (!seed) continue;
    const wNode = seed.points[0][0] <= seed.points[seed.points.length - 1][0] ? seed.a : seed.b;
    const eNode = wNode === seed.a ? seed.b : seed.a;
    const core = oriented(seed, wNode);
    const ex = new Set([seed]);
    const w = sideParts(wNode, dirOf(core[1], core[0]), ex, (p) => p[0] < minX + 60, extend);
    const e = sideParts(eNode, dirOf(core[core.length - 2], core[core.length - 1]), ex, (p) => p[0] > maxX - 60, extend);
    const route = { track, core: { pts: core, edge: seed.id, len: polyLen(core), info: edgeInfo(seed, wNode, eNode), wNode: wNode.edges.length >= 3 ? wNode.k : null }, w, e, source, _paths: new Map() };
    // perronbereik langs het standaardpad (w.in + kern + e.out): aaneengesloten stuk binnen PLATFORM_GAP van een perron
    const path = trainPath(route, 'w', 'e');
    let best = null, run = null;
    for (let s = path.sMin; s <= path.sMax; s += STEP) {
      const [x, z] = pointAt(path, s);
      const hit = platforms.filter((pl) => polyDist([x, z], pl.polygon) < PLATFORM_GAP);
      if (hit.length) { if (!run) run = { s0: s, s1: s, pl: new Set() }; run.s1 = s; for (const hp of hit) run.pl.add(hp.i); }
      else if (run) { if (!best || run.s1 - run.s0 > best.s1 - best.s0) best = run; run = null; }
    }
    if (run && (!best || run.s1 - run.s0 > best.s1 - best.s0)) best = run;
    route.platform = best ? [best.s0, best.s1] : null;
    route.platformIdx = best ? [...best.pl].sort((a, b) => a - b) : [];
    routes[track] = route;
  }
  // spoor zonder perronpolygoon (spoor 1: het zijperron aan het stationsgebouw staat niet als vlak in OSM):
  // het perronbereik van het dichtstbijzijnde spoor, geprojecteerd op deze rijlijn
  for (const route of Object.values(routes)) {
    if (route.platform) continue;
    const nb = Object.values(routes).filter((r) => r.platform).sort((a, b) => Math.abs(a.track - route.track) - Math.abs(b.track - route.track))[0];
    if (!nb) continue;
    const mine = trainPath(route, 'w', 'e'), theirs = trainPath(nb, 'w', 'e');
    const proj = (s) => { const [x, z] = pointAt(theirs, s); return nearestS(mine, x, z); };
    const a = proj(nb.platform[0]), b = proj(nb.platform[1]);
    route.platform = [Math.min(a, b), Math.max(a, b)];
    route.platformFrom = nb.track;
  }
  return routes;
}

/**
 * Pad voor een rit: west-aanloop + kern + oost-aanloop als polylijn west → oost, met ankergebonden s (0 = westeinde
 * kern). Binnenkomen van west: w.in, vertrekken naar west: w.out (idem oost). `entry`/`exit` 'w'|'e'; voor één pad
 * kiest de kant die niet gebruikt wordt de andere richting. Gecachet per spoor.
 * @returns {{points, s, sMin, sMax, spans: {id, s0, s1}[]}}
 */
export function trainPath(route, entry, exit) {
  const wp = entry === 'w' ? 'in' : exit === 'w' ? 'out' : 'in';
  const ep = entry === 'e' ? 'in' : exit === 'e' ? 'out' : 'out';
  const k = wp + ep;
  let p = route._paths?.get(k);
  if (p) return p;
  const W = route.w[wp], E = route.e[ep], core = route.core.pts;
  const points = [...[...W.pts].reverse(), ...core, ...E.pts];
  const s = [];
  const westLen = polyLen([...[...W.pts].reverse(), core[0]]);
  let acc = -westLen;
  for (let i = 0; i < points.length; i++) { if (i) acc += dist(points[i - 1], points[i]); s.push(acc); }
  // bezettingsvakken: elke kant, plus ±ZONE m rond elke knoop (wissel: takken lopen daar door elkaar) en kruising
  const spans = [], zone = (id, c) => spans.push({ id, s0: c - ZONE, s1: c + ZONE });
  let at = 0;
  for (const e of W.edges) {
    spans.push({ id: e.id, s0: at - e.len, s1: at });
    for (const c of e.crossings) zone(c.id, at - c.at);
    at -= e.len;
    if (e.to) zone(`n${e.to}`, at);
  }
  spans.push({ id: route.core.edge, s0: 0, s1: route.core.len });
  for (const c of route.core.info.crossings) zone(c.id, c.at);
  if (route.core.wNode) zone(`n${route.core.wNode}`, 0);
  if (route.core.info.to) zone(`n${route.core.info.to}`, route.core.len);
  at = route.core.len;
  for (const e of E.edges) {
    spans.push({ id: e.id, s0: at, s1: at + e.len });
    for (const c of e.crossings) zone(c.id, at + c.at);
    at += e.len;
    if (e.to) zone(`n${e.to}`, at);
  }
  p = { points, s, sMin: s[0], sMax: s[s.length - 1], spans };
  route._paths?.set(k, p);
  return p;
}

/** s op het pad het dichtst bij (x, z). */
export function nearestS(path, x, z) {
  let best = Infinity, bs = 0;
  const p = path.points;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0;
    const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    if (d < best) { best = d; bs = path.s[i - 1] + t * (path.s[i] - path.s[i - 1]); }
  }
  return bs;
}

/**
 * Punt en richting op `s` langs het pad (voorbij de uiteinden rechtdoor doorgetrokken).
 * @returns {number[]} [x, z, dx, dz] (eenheidsrichting in oplopende s)
 */
export function pointAt(path, s) {
  const { points: p, s: cs } = path, n = p.length;
  let i;
  if (s <= cs[0]) i = 1;
  else if (s >= cs[n - 1]) i = n - 1;
  else { let lo = 1, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cs[m] < s) lo = m + 1; else hi = m; } i = lo; }
  const a = p[i - 1], b = p[i], l = cs[i] - cs[i - 1] || 1, t = (s - cs[i - 1]) / l;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
}

/**
 * Stopplaats van de kop bij aankomst in rijrichting `dir` (+1 oostwaarts) voor een trein van `len` m: midden op het
 * perron (daar zijn de trappen naar de tunnel), hooguit tot 6 m voor het perroneinde.
 */
export function stopHead(route, dir, len = 0) {
  if (!route.platform) return route.core.len / 2;
  const [s0, s1] = route.platform, mid = (s0 + s1) / 2;
  return dir > 0 ? Math.min(s1 - 6, mid + len / 2) : Math.max(s0 + 6, mid - len / 2);
}

/** Perronlengte langs het spoor (m). */
export const platformLength = (route) => (route.platform ? route.platform[1] - route.platform[0] : 0);
