/**
 * Wandverlichting en overspanningsverlichting (gemeente Groningen, WFS, CC BY 4.0) en verkeerslichten: pure plaatsingslogica.
 *   walllamp { kind:'walllamp', x, z, nx, nz, hy }          armatuur aan de gevel; (nx,nz) = uitwendige gevelnormaal, hy = montagehoogte (m)
 *   spanlamp { kind:'spanlamp', x, z, a:[x,z,hy], b:[x,z,hy]|null }  lamp aan een kabel tussen twee gevelpunten (b null = één kant)
 *   signal   { kind:'signal', x, z, rot, src:'gem' }         verkeerslicht (zelfde prop als OSM, rot langs de weg)
 * De gevels komen uit city.buildings (footprint, height); de gemeentepunten liggen op of vlak bij de gevel/straat.
 */
import { pointInPolygon } from './polygon.js';
import { createRoadIndex, nearestRoadSegment } from './nearestRoad.js';

export const WALL_SNAP_MAX = 6;        // m: verder van een gevel dan dit is geen wandlamp
export const WALL_LAMP_HEIGHT = 4.5;   // m montagehoogte
export const WALL_MIN_SPACING = 0.8;   // m: dubbele registraties van één armatuur
export const SPAN_REACH = 20;          // m: maximale afstand van lamp tot gevel
export const SPAN_MAX = 34;            // m: maximale overspanning (twee gevels samen)
export const SPAN_ANCHOR_HEIGHT = 7.0; // m ophanghoogte aan de gevel
export const SPAN_MIN_BUILDING = 4.5;  // m: lagere gevels dragen geen kabel
export const SPAN_DIRECTIONS = 16;     // richtingen die op de dwarsrichting van de straat worden geprobeerd (8 tegenoverliggende paren)
const CELL = 30;

/** Rasterindex van gevelranden: { edges, cells }. */
export function edgeIndex(buildings) {
  const cells = new Map();
  const add = (e, ring) => {
    const x0 = Math.min(e.ax, e.bx), x1 = Math.max(e.ax, e.bx), z0 = Math.min(e.az, e.bz), z1 = Math.max(e.az, e.bz);
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
      const k = cx + ',' + cz;
      (cells.get(k) ?? cells.set(k, []).get(k)).push(e);
    }
  };
  for (const b of buildings) {
    const fp = b.footprint;
    if (!(fp?.length > 3)) continue;
    for (let i = 1; i < fp.length; i++) {
      const e = { ax: fp[i - 1][0], az: fp[i - 1][1], bx: fp[i][0], bz: fp[i][1], b };
      if (e.ax === e.bx && e.az === e.bz) continue;
      add(e);
    }
  }
  return { cells };
}

const heightOf = (b) => Number(b.height) > 0 ? Number(b.height) : 8;

/** Dichtstbijzijnde gevelpunt: { x, z, nx, nz, dist, height } (normaal wijst van het gebouw af) of null binnen maxDist. */
export function snapToFacade(x, z, index, maxDist = WALL_SNAP_MAX) {
  const reach = Math.ceil(maxDist / CELL);
  const cx0 = Math.floor(x / CELL), cz0 = Math.floor(z / CELL);
  let best = null;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
    for (const e of index.cells.get(cx + ',' + cz) ?? []) {
      const ex = e.bx - e.ax, ez = e.bz - e.az, l2 = ex * ex + ez * ez;
      const t = Math.max(0, Math.min(1, ((x - e.ax) * ex + (z - e.az) * ez) / l2));
      const px = e.ax + ex * t, pz = e.az + ez * t, d = Math.hypot(x - px, z - pz);
      if (d < maxDist && (!best || d < best.dist)) best = { e, px, pz, dist: d, ex, ez };
    }
  }
  if (!best) return null;
  const l = Math.hypot(best.ex, best.ez);
  let nx = best.ez / l, nz = -best.ex / l;
  // Buitenkant: de kant waar 30 cm van de gevel geen gebouw ligt.
  if (pointInPolygon([best.px + nx * 0.3, best.pz + nz * 0.3], best.e.b.footprint)) { nx = -nx; nz = -nz; }
  return { x: best.px, z: best.pz, nx, nz, dist: best.dist, height: heightOf(best.e.b) };
}

/** Eerste gevel langs de straal (x,z)+t*(dx,dz), t ≤ maxLen: { t, x, z, nx, nz, height } of null. */
export function castToFacade(x, z, dx, dz, index, maxLen = SPAN_REACH) {
  const cells = new Set();
  const n = Math.ceil(maxLen / (CELL / 2));
  for (let s = 0; s <= n; s++) {
    const px = x + dx * maxLen * s / n, pz = z + dz * maxLen * s / n;
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) cells.add((Math.floor(px / CELL) + ox) + ',' + (Math.floor(pz / CELL) + oz));
  }
  let best = null;
  for (const k of cells) for (const e of index.cells.get(k) ?? []) {
    const ex = e.bx - e.ax, ez = e.bz - e.az, den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((e.ax - x) * ez - (e.az - z) * ex) / den, u = ((e.ax - x) * dz - (e.az - z) * dx) / den;
    if (t < 0.3 || t > maxLen || u < 0 || u > 1 || (best && t >= best.t)) continue;
    best = { t, e, ex, ez };
  }
  if (!best) return null;
  const l = Math.hypot(best.ex, best.ez);
  let nx = best.ez / l, nz = -best.ex / l;
  if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } // naar de lamp toe
  return { t: best.t, x: x + dx * best.t, z: z + dz * best.t, nx, nz, height: heightOf(best.e.b) };
}

const anchor = (h, nx, nz) => ({ x: h.x + nx * 0.06, z: h.z + nz * 0.06, hy: Math.min(SPAN_ANCHOR_HEIGHT, h.height - 0.8) });

/**
 * Ophangpunten van een overspanningslamp: het kortste paar tegenoverliggende stralen (dwars op de straat) dat aan beide kanten een
 * gevel van voldoende hoogte raakt. Alleen aan één kant een gevel -> b is null. Geen gevel -> null.
 * @returns {{a: {x,z,hy}, b: {x,z,hy}|null} | null}
 */
export function spanAnchors(x, z, index, { reach = SPAN_REACH, maxSpan = SPAN_MAX } = {}) {
  let bestPair = null, bestSingle = null;
  for (let i = 0; i < SPAN_DIRECTIONS / 2; i++) {
    const th = i * 2 * Math.PI / SPAN_DIRECTIONS, dx = Math.cos(th), dz = Math.sin(th);
    const p = castToFacade(x, z, dx, dz, index, reach), q = castToFacade(x, z, -dx, -dz, index, reach);
    const okP = p && p.height >= SPAN_MIN_BUILDING, okQ = q && q.height >= SPAN_MIN_BUILDING;
    if (okP && okQ && p.t + q.t <= maxSpan && (!bestPair || p.t + q.t < bestPair.len)) bestPair = { len: p.t + q.t, a: anchor(p, p.nx, p.nz), b: anchor(q, q.nx, q.nz) };
    for (const [h, ok] of [[p, okP], [q, okQ]]) if (ok && (!bestSingle || h.t < bestSingle.len)) bestSingle = { len: h.t, a: anchor(h, h.nx, h.nz), b: null };
  }
  const r = bestPair ?? bestSingle;
  return r && { a: r.a, b: r.b };
}

const SOORT = { wand: 'wandverlichting', span: 'overspanningsverlichting', signal: 'verkeerslicht' };
const soortOf = (row) => String(row.LICHTPUNT_SOORT ?? '').toLowerCase();

function localXZ(row, project, accept) {
  const lat = Number(row.lat ?? row.LAT), lon = Number(row.lon ?? row.LON);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const p = project(lat, lon);
  const x = Math.round(p.x * 10) / 10 + 0, z = Math.round(p.z * 10) / 10 + 0;
  return accept(x, z) ? { x, z } : null;
}

/** Wandverlichting-rij -> punt {x, z} (nog zonder gevel) of null. */
export const wallPointFromRow = (row, project, accept = () => true) => soortOf(row) === SOORT.wand ? localXZ(row, project, accept) : null;
export const spanPointFromRow = (row, project, accept = () => true) => soortOf(row) === SOORT.span ? localXZ(row, project, accept) : null;
/** Verkeerslicht-rij (alleen 'Verkeerslicht': geen voetgangerslichten of schakelkasten) -> {kind:'signal', x, z, src}. */
export function signalFromRow(row, project, accept = () => true) {
  if (soortOf(row) !== SOORT.signal) return null;
  const p = localXZ(row, project, accept);
  return p && { kind: 'signal', ...p, src: 'gem' };
}

/** Wandlampen op de gevel zetten; verder dan WALL_SNAP_MAX van een gevel (of dubbel) vervalt. */
export function placeWallLamps(points, index) {
  const out = [], taken = new Map(), rejected = [];
  const stats = { raw: points.length, noFacade: 0, duplicate: 0 };
  for (const p of points) {
    const s = snapToFacade(p.x, p.z, index);
    if (!s) { stats.noFacade++; rejected.push(p); continue; }
    const k = Math.floor(s.x / 2) + ',' + Math.floor(s.z / 2);
    let dup = false;
    for (let dx = -1; dx <= 1 && !dup; dx++) for (let dz = -1; dz <= 1 && !dup; dz++) {
      for (const o of taken.get((Math.floor(s.x / 2) + dx) + ',' + (Math.floor(s.z / 2) + dz)) ?? []) if (Math.hypot(o.x - s.x, o.z - s.z) < WALL_MIN_SPACING) dup = true;
    }
    if (dup) { stats.duplicate++; continue; }
    const r1 = (v) => Math.round(v * 100) / 100;
    const lamp = { kind: 'walllamp', x: r1(s.x + s.nx * 0.05), z: r1(s.z + s.nz * 0.05), nx: r1(s.nx), nz: r1(s.nz), hy: r1(Math.min(WALL_LAMP_HEIGHT, Math.max(2.5, s.height - 0.7))), src: 'gem' };
    (taken.get(k) ?? taken.set(k, []).get(k)).push(lamp);
    out.push(lamp);
  }
  stats.kept = out.length;
  return { lamps: out, stats, rejected };
}

/** Overspanningslampen met ophangpunten; zonder gevel binnen bereik vervalt de lamp. */
export function placeSpanLamps(points, index, isBlocked = () => false) {
  const out = [], rejected = [];
  const stats = { raw: points.length, both: 0, one: 0, none: 0, duplicate: 0 };
  const seen = new Set();
  for (const p of points) {
    const key = Math.round(p.x) + ',' + Math.round(p.z);
    if (seen.has(key)) { stats.duplicate++; continue; }
    seen.add(key);
    const s = spanAnchors(p.x, p.z, index);
    if (!s || isBlocked(p.x, p.z)) { stats.none++; rejected.push(p); continue; }
    stats[s.b ? 'both' : 'one']++;
    const r1 = (v) => Math.round(v * 100) / 100;
    const pt = (a) => a && [r1(a.x), r1(a.z), r1(a.hy)];
    out.push({ kind: 'spanlamp', x: p.x, z: p.z, a: pt(s.a), b: pt(s.b), src: 'gem' });
  }
  stats.kept = out.length;
  return { lamps: out, stats, rejected };
}

/**
 * Wand-/overspanningslampen zonder bruikbare gevel (brede straten, ringwegen) staan in het echt aan een eigen mast: maak er
 * een gewone lantaarn van, tenzij er al een mast binnen `minDist` m staat.
 * @param {{x,z}[]} rejected afgewezen punten; @param {{x,z}[]} masts bestaande lantaarns
 */
export function mastFallbacks(rejected, masts, minDist = 6) {
  const out = [];
  const near = (list, p) => list.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < minDist);
  for (const p of rejected) {
    if (near(masts, p) || near(out, p)) continue;
    out.push({ kind: 'lamp', x: p.x, z: p.z, src: 'gem' });
  }
  return out;
}

/**
 * Gemeente-verkeerslichten samenvoegen met de OSM-installaties: elk gemeentelicht krijgt rot langs de dichtstbijzijnde weg;
 * OSM-signalen binnen `radius` m van een gemeentelicht vervallen (zelfde installatie), de rest blijft.
 */
export function mergeSignals(gem, osm, roads, radius = 15, minSpacing = 1.5) {
  const index = createRoadIndex(roads);
  const kept = [];
  for (const s of gem) {
    if (kept.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < minSpacing)) continue;
    const seg = nearestRoadSegment(index, s.x, s.z, 30);
    kept.push({ ...s, rot: seg ? Math.round(seg.rot * 100) / 100 : 0 });
  }
  const osmKept = osm.filter((o) => !kept.some((g) => Math.hypot(g.x - o.x, g.z - o.z) < radius));
  return { signals: [...kept, ...osmKept], stats: { gemeente: kept.length, osm: osm.length, osmDropped: osm.length - osmKept.length, osmKept: osmKept.length } };
}
