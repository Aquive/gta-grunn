import { offsetPolyline } from './roadGraph.js';
import { distToSegment } from './polygon.js';
import { noMarkings } from './streetProfiles.js';

// Pure geometrie voor wegdetails: wegmarkering, trottoirbanden. Alle uitvoer is vlak (x/z-paren), y komt van de aanroeper.

const NO_PARKING = new Set(['no', 'no_parking', 'no_stopping', 'no_standing', 'none', 'separate', 'prohibited']);

/** OSM parkeertags → 'left' | 'right' | 'both' | null (zijde t.o.v. de looprichting van de way). */
export function parkingSides(tags) {
  const on = (side) => {
    const v = tags[`parking:lane:${side}`] ?? tags[`parking:${side}`];
    return v !== undefined && !NO_PARKING.has(v);
  };
  const both = on('both');
  const left = both || on('left'), right = both || on('right');
  return left && right ? 'both' : left ? 'left' : right ? 'right' : null;
}

/** Draai links/rechts om (voor oneway=-1, waarbij de punten omgekeerd zijn). */
export const flipSide = (s) => (s === 'left' ? 'right' : s === 'right' ? 'left' : s);

const cellKey = (cx, cz) => `${cx},${cz}`;

/** Segment-index van autowegen (alle, ook zonder naam) voor "ligt dit punt op een andere weg"-vragen. */
export function createSegIndex(roads, cell = 50) {
  const cells = new Map();
  for (const r of roads) {
    if (r.group !== 'road') continue;
    for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i], b = r.points[i + 1];
      const seg = { id: r.id, a, b, half: r.width / 2 };
      for (let cx = Math.floor((Math.min(a[0], b[0]) - 10) / cell); cx <= Math.floor((Math.max(a[0], b[0]) + 10) / cell); cx++) {
        for (let cz = Math.floor((Math.min(a[1], b[1]) - 10) / cell); cz <= Math.floor((Math.max(a[1], b[1]) + 10) / cell); cz++) {
          const k = cellKey(cx, cz);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(seg);
        }
      }
    }
  }
  return { cells, cell };
}

/** Ligt (x, z) binnen `margin` m van het wegdek van een andere weg dan `selfId`? */
export function onOtherRoad(index, x, z, selfId, margin = 0) {
  for (const s of index.cells.get(cellKey(Math.floor(x / index.cell), Math.floor(z / index.cell))) ?? []) {
    if (s.id === selfId) continue;
    const r = s.half + margin + 1e-6; // omhullende + straal: verder weg kan het segment nooit binnen bereik zijn
    if (x < Math.min(s.a[0], s.b[0]) - r || x > Math.max(s.a[0], s.b[0]) + r || z < Math.min(s.a[1], s.b[1]) - r || z > Math.max(s.a[1], s.b[1]) + r) continue;
    if (distToSegment([x, z], s.a, s.b) < s.half + margin) return true;
  }
  return false;
}

function cumulativeLengths(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

/** Punt en eenheidsrichting op afstand s langs een polyline. */
export function sampleAlong(pts, cum, s) {
  let i = 0;
  while (i < pts.length - 2 && cum[i + 1] < s) i++;
  const l = cum[i + 1] - cum[i] || 1;
  const t = Math.min(1, Math.max(0, (s - cum[i]) / l));
  const dx = (pts[i + 1][0] - pts[i][0]) / l, dz = (pts[i + 1][1] - pts[i][1]) / l;
  return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, z: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, dx, dz };
}

/** Rechthoek (lengte `len` langs d, breedte `wid` dwars) rond (cx, cz) als 4 hoekpunten [x, z]. */
export function rectQuad(cx, cz, dx, dz, len, wid) {
  const px = -dz, pz = dx, l = len / 2, w = wid / 2;
  return [
    [cx - dx * l + px * w, cz - dz * l + pz * w], [cx + dx * l + px * w, cz + dz * l + pz * w],
    [cx + dx * l - px * w, cz + dz * l - pz * w], [cx - dx * l - px * w, cz - dz * l - pz * w],
  ];
}

export const DASH = { width: 0.12, on: 1, period: 3, inset: 0.3, minRoad: 6 };

/** Onderbroken witte kantlijnen langs autowegen ≥ 6 m; dashes op kruisende wegen vallen weg. Geeft quads (4 punten). */
export function edgeDashes(roads, index = createSegIndex(roads)) {
  const quads = [];
  for (const r of roads) {
    if (r.group !== 'road' || r.width < DASH.minRoad || r.points.length < 2 || noMarkings(r.name)) continue;
    for (const side of [1, -1]) {
      if (r.bl?.[side === 1 ? 1 : 0]) continue; // fietsstrook aan deze kant: die heeft een eigen lijn (lib/laneMarkings.js)
      const line = offsetPolyline(r.points, side * (r.width / 2 - DASH.inset));
      const cum = cumulativeLengths(line);
      for (let s = 0; s + DASH.on <= cum.at(-1); s += DASH.period) {
        const m = sampleAlong(line, cum, s + DASH.on / 2);
        if (onOtherRoad(index, m.x, m.z, r.id, 0.4)) continue;
        quads.push(rectQuad(m.x, m.z, m.dx, m.dz, DASH.on, DASH.width));
      }
    }
  }
  return quads;
}

export const KERB = { width: 0.25, height: 0.12, piece: 3 };

/**
 * Trottoirbanden: stukken van ≤ 3 m langs beide randen van elke autoweg, als {a, b} (middenlijn in x/z).
 * Stukken op kruisende wegen vallen weg zodat zijstraten open blijven.
 */
export function kerbPieces(roads, index = createSegIndex(roads)) {
  const out = [];
  for (const r of roads) {
    if (r.group !== 'road' || r.points.length < 2) continue;
    for (const side of [1, -1]) {
      const line = offsetPolyline(r.points, side * (r.width / 2 - KERB.width / 2));
      // buitennormaal (van de as af, naar de stoep) volgens de kant van de offsetlijn; de goot ligt aan de rijbaanzijde
      const ax = r.points[1][0] - r.points[0][0], az = r.points[1][1] - r.points[0][1], al = Math.hypot(ax, az) || 1;
      let nx = -az / al, nz = ax / al;
      if ((line[0][0] - r.points[0][0]) * nx + (line[0][1] - r.points[0][1]) * nz < 0) { nx = -nx; nz = -nz; }
      const cum = cumulativeLengths(line);
      const total = cum.at(-1);
      const n = Math.max(1, Math.ceil(total / KERB.piece));
      for (let k = 0; k < n; k++) {
        const s0 = (k / n) * total, s1 = ((k + 1) / n) * total;
        const a = sampleAlong(line, cum, s0), b = sampleAlong(line, cum, s1), m = sampleAlong(line, cum, (s0 + s1) / 2);
        if ([a, m, b].some((p) => onOtherRoad(index, p.x, p.z, r.id, 0.3))) continue;
        out.push({ a: [a.x, a.z], b: [b.x, b.z], nx, nz });
      }
    }
  }
  return out;
}

const norm = (dx, dz) => { const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };

/** Dichtstbijzijnde autoweg-segment bij (x, z) binnen maxDist: {road, dx, dz} (eenheidsrichting in looprichting van de way). */
function nearestCarSegment(roads, x, z, maxDist) {
  let best = null, bestD = maxDist;
  for (const r of roads) {
    if (r.group !== 'road') continue;
    for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i], b = r.points[i + 1];
      if (x < Math.min(a[0], b[0]) - maxDist || x > Math.max(a[0], b[0]) + maxDist) continue;
      if (z < Math.min(a[1], b[1]) - maxDist || z > Math.max(a[1], b[1]) + maxDist) continue;
      const d = distToSegment([x, z], a, b);
      if (d < bestD) { bestD = d; best = { road: r, a, b }; }
    }
  }
  if (!best) return null;
  const [dx, dz] = norm(best.b[0] - best.a[0], best.b[1] - best.a[1]);
  return { road: best.road, dx, dz };
}

const rotOf = (dx, dz) => Math.round(Math.atan2(dx, dz) * 100) / 100;

/**
 * Soort oversteekmarkering uit nodetags: 'b' blokmarkering (verkeerslichten), 'z' zebra, 'f' fietsoversteek (streeplijnen), anders null.
 * Verkeerslichten gaan voor zebra (NL: blokken bij VRI); dots/surface/no/unmarked/informal tekenen we niet.
 */
export function crossingKind(t) {
  const c = t.crossing, mk = t['crossing:markings'];
  if (mk === 'no' || mk === 'dots' || mk === 'surface' || c === 'unmarked' || c === 'informal') return null;
  if (c === 'traffic_signals' || t['crossing:signals'] === 'yes') return 'b';
  if (c === 'zebra' || mk === 'zebra') return 'z';
  if (mk === 'dashes' || mk === 'lines') return 'f';
  if (c === 'marked') return 'z';
  return null;
}

/**
 * Haaientanden (highway=give_way), stopstreep (highway=stop) en oversteken (crossingKind) uit OSM-nodes, geprojecteerd
 * op de dichtstbijzijnde autoweg. rot = rotation.y waarmee lokale +z in rijrichting wijst (voor give_way/stop: de richting van
 * het naderende verkeer); w = wegbreedte. Oversteken binnen 3 m van elkaar tellen als één.
 * @param {Array<{x:number,z:number,tags:Record<string,string>}>} nodes  geprojecteerde nodes mét tags
 * @returns {Array<{k:'g'|'s'|'z'|'b'|'f', x:number, z:number, rot:number, w:number}>}
 */
export function extractMarkings(nodes, roads) {
  const out = [];
  const round1 = (v) => Math.round(v * 10) / 10 + 0;
  const CROSS = new Set(['z', 'b', 'f']);
  for (const n of nodes) {
    const t = n.tags;
    if (!t) continue;
    const approach = t.highway === 'give_way' ? 'g' : t.highway === 'stop' ? 's' : null;
    const kind = approach ?? crossingKind(t);
    if (!kind) continue;
    const seg = nearestCarSegment(roads, n.x, n.z, approach ? 2 : 3);
    if (!seg) continue;
    if (CROSS.has(kind) && out.some((m) => CROSS.has(m.k) && Math.hypot(m.x - n.x, m.z - n.z) < 3)) continue;
    let { dx, dz } = seg;
    if (approach && t.direction === 'backward') { dx = -dx; dz = -dz; }
    out.push({ k: kind, x: round1(n.x), z: round1(n.z), rot: rotOf(dx, dz), w: seg.road.width });
  }
  return out;
}

/**
 * Dwarsbereik [lo, hi] van de markeerbare BGT-rijbaan rond een zebra (stap 0,25 m, max 14 m naar elke kant), of null als
 * het midden niet markeerbaar is (dan blijft de OSM-breedte). `ok1(x, z)` = markable.
 */
export function zebraSpan(m, ok1) {
  const dx = Math.sin(m.rot), dz = Math.cos(m.rot), px = -dz, pz = dx, STEP = 0.25, MAX = 14;
  const at = (o) => ok1(m.x + px * o, m.z + pz * o) && ok1(m.x + px * o + dx * ZEBRA.length / 2, m.z + pz * o + dz * ZEBRA.length / 2)
    && ok1(m.x + px * o - dx * ZEBRA.length / 2, m.z + pz * o - dz * ZEBRA.length / 2);
  let c = null;
  for (let o = 0; o <= 3 && c === null; o += STEP) if (at(o)) c = o; else if (at(-o)) c = -o;
  if (c === null) return null;
  let lo = c, hi = c;
  while (hi - c < MAX && at(hi + STEP)) hi += STEP;
  while (c - lo < MAX && at(lo - STEP)) lo -= STEP;
  return [lo - STEP / 2, hi + STEP / 2];
}

export const ZEBRA = { bar: 0.5, gap: 0.5, length: 3 };
export const TEETH = { base: 0.5, height: 0.6 };

/** Quads van een zebrapad: balken (0,5 m breed, 3 m lang in rijrichting) om de 0,5 m over de wegbreedte. */
export function zebraQuads(m, span = null) {
  const dx = Math.sin(m.rot), dz = Math.cos(m.rot), px = -dz, pz = dx;
  const quads = [];
  // span = [lo, hi] dwarsbereik (m t.o.v. het markeringspunt) als de BGT-rijbaan smaller/breder is dan de OSM-breedte
  const lo = span ? span[0] : -m.w / 2, hi = span ? span[1] : m.w / 2, wid = hi - lo, mid = (lo + hi) / 2;
  const bars = Math.floor((wid + ZEBRA.gap) / (ZEBRA.bar + ZEBRA.gap));
  const start = mid - ((bars * ZEBRA.bar + (bars - 1) * ZEBRA.gap) / 2) + ZEBRA.bar / 2;
  for (let i = 0; i < bars; i++) {
    const o = start + i * (ZEBRA.bar + ZEBRA.gap);
    quads.push(rectQuad(m.x + px * o, m.z + pz * o, dx, dz, ZEBRA.length, ZEBRA.bar));
  }
  return quads;
}

/** Driehoeken van haaientanden: rij over de rechterrijstrook (rechts van de rijrichting), punten naar het naderende verkeer. */
export function teethTriangles(m) {
  const dx = Math.sin(m.rot), dz = Math.cos(m.rot), px = -dz, pz = dx;
  const tris = [];
  const lane = m.w / 2 - 0.2;
  const n = Math.max(1, Math.floor(lane / TEETH.base));
  for (let i = 0; i < n; i++) {
    const l0 = i * TEETH.base, l1 = l0 + TEETH.base, lm = (l0 + l1) / 2;
    // rechts van de rijrichting: (-dz, dx) als dx,dz = rijrichting met rot=atan2(dx,dz) in x/z-coördinaten
    tris.push([
      [m.x + px * l0, m.z + pz * l0], [m.x + px * l1, m.z + pz * l1],
      [m.x + px * lm - dx * TEETH.height, m.z + pz * lm - dz * TEETH.height],
    ]);
  }
  return tris;
}
