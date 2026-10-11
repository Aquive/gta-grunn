import { stopBoard } from './stopBoard.js';
import { perHourOn } from './dayType.js';
// Koppelt OSM-busroutes en -haltes aan de GTFS-uitkomst (public/gtfs.json, zie lib/gtfs.js). Pure, geen three.
// OSM blijft de terugval: zonder GTFS-lijn tonen de bussen het OSM-`ref` en de OSM-eindbestemming.

/** Dichtstbijzijnde punt op een polyline [[x,z],...]: {dist, s (booglengte vanaf het begin)}. */
function nearestOnLine(points, x, z) {
  let best = { dist: Infinity, s: 0 }, acc = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 1e-9) continue;
    const t = Math.max(0, Math.min(L, ((x - a[0]) * dx + (z - a[1]) * dz) / L));
    const d = Math.hypot(x - (a[0] + (dx / L) * t), z - (a[1] + (dz / L) * t));
    if (d < best.dist) best = { dist: d, s: acc + t };
    acc += L;
  }
  return best;
}

/** '075' en '75' zijn dezelfde lijn; hoofdletters maken niet uit. */
export const normRef = (ref) => String(ref ?? '').trim().replace(/^0+(?=\d)/, '').toUpperCase();

/** Eindpunten uit een OSM-routenaam: 'Bus 3: Leek Oostindie => Groningen Ruischerbrug' of met '→'/'-'. */
export function osmEnds(name) {
  const m = /:\s*(.+?)\s*(?:=>|→|->|⇒)\s*(.+)$/.exec(name ?? '');
  const strip = (t) => t.replace(/^Groningen\s+/i, '').replace(/\s+/g, ' ').trim();
  return m ? { from: strip(m[1]), to: strip(m[2]) } : { from: null, to: null };
}

const words = (t) => new Set(String(t ?? '').toLowerCase().replace(/[^a-z0-9à-ÿ ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !['via', 'groningen', 'station', 'het', 'van', 'bus'].includes(w)));

/** 0..1: aandeel gedeelde woorden tussen twee bestemmingen. */
export function nameOverlap(a, b) {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}

/**
 * Loopt de route langs de haltes van een GTFS-richting in dezelfde volgorde? +1 = zelfde richting, -1 = tegengesteld,
 * null = te weinig haltes (< 3) binnen `reach` m van de route om iets te zeggen.
 */
export function orderScore(points, stopIdxs, gtfsStops, reach = 25) {
  const ts = [];
  for (const i of stopIdxs) {
    const s = gtfsStops[i];
    const n = nearestOnLine(points, s.x, s.z);
    if (n.dist <= reach) ts.push(n.s);
  }
  if (ts.length < 3) return null;
  let inc = 0, dec = 0;
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) { if (ts[j] > ts[i] + 5) inc++; else if (ts[j] < ts[i] - 5) dec++; }
  return inc + dec ? (inc - dec) / (inc + dec) : null;
}

/**
 * @param {{ref, name, points}} route OSM-route (in rijrichting)
 * @param {{stops, lines}} gtfs
 * @returns {{ref: string, dest: string, color: string|null, perHour: number|null, source: 'gtfs'|'osm'}}
 */
export function matchBusRoute(route, gtfs) {
  const ends = osmEnds(route.name);
  const fallback = { ref: route.ref ?? '', dest: ends.to ?? '', color: null, perHour: null, source: 'osm' };
  const line = gtfs?.lines?.find((l) => normRef(l.ref) === normRef(route.ref));
  if (!line || !line.dirs.length) return fallback;
  let best = null;
  // Richtingen zonder ritten (bv. 'Hoogkerk dorp' van lijn 8) zijn geen echte dienst: alleen als er niets anders is.
  const active = line.dirs.filter((d) => d.perHour > 0);
  for (const d of active.length ? active : line.dirs) {
    const order = orderScore(route.points, d.stops, gtfs.stops);
    const score = 3 * nameOverlap(d.headsign, ends.to) - 2 * nameOverlap(d.headsign, ends.from)
      + (order == null ? 0 : 3 * order) + 0.1 * Math.log1p(d.perHour);
    if (!best || score > best.score) best = { d, score, order };
  }
  return { ref: line.ref, dest: best.d.headsign, color: line.color, perHour: best.d.perHour, perHourByDay: { wk: best.d.perHour, sa: perHourOn(line, best.d, 'sa'), su: perHourOn(line, best.d, 'su') }, source: 'gtfs', order: best.order, stopIdx: best.d.stops };
}

/** Label (lijn + bestemming) per OSM-route, op volgorde van `routes`. */
export function busLabels(routes, gtfs) {
  return routes.map((r) => matchBusRoute(r, gtfs));
}

const headCache = new WeakMap();
/**
 * Rijrichting (eenheidsvector) van de bussen per GTFS-halte-index: gemiddelde van vorige → volgende halte over alle
 * richtingen van alle lijnen die er stoppen. Haltes zonder buurhalte in de rit ontbreken.
 */
export function stopHeadings(gtfs) {
  if (headCache.has(gtfs)) return headCache.get(gtfs);
  const acc = new Map(), st = gtfs?.stops ?? [];
  for (const line of gtfs?.lines ?? []) for (const d of line.dirs) {
    d.stops.forEach((idx, k) => {
      const a = st[d.stops[Math.max(0, k - 1)]], b = st[d.stops[Math.min(d.stops.length - 1, k + 1)]];
      if (!a || !b) return;
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
      if (l < 5) return;
      const w = Math.max(0.5, d.perHour ?? 1), cur = acc.get(idx) ?? [0, 0];
      acc.set(idx, [cur[0] + (dx / l) * w, cur[1] + (dz / l) * w]);
    });
  }
  const out = new Map();
  for (const [i, [x, z]] of acc) { const l = Math.hypot(x, z); if (l > 1e-6) out.set(i, [x / l, z / l]); }
  headCache.set(gtfs, out);
  return out;
}

/**
 * Rijrichting van de bussen langs een halte: de dichtstbijzijnde busroute (binnen `reach` m) met de halte aan zijn
 * rechterkant (rijden is rechts, dus dat is de route die hier stopt). null zonder zo'n route.
 */
export function routeDirectionAt(routes, x, z, reach = 25) {
  let best = null;
  for (const r of routes ?? []) {
    const pts = r.points;
    for (let i = 1; i < (pts?.length ?? 0); i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 1e-9) continue;
      const t = Math.max(0, Math.min(L, ((x - a[0]) * dx + (z - a[1]) * dz) / L));
      const d = Math.hypot(x - a[0] - (dx / L) * t, z - a[1] - (dz / L) * t);
      const right = (dx * (z - a[1]) - dz * (x - a[0])) / L > -0.5; // offsetPolyline: rechts = (-dz, dx), z naar het zuiden
      if (d <= reach && right && (!best || d < best.d)) best = { d, dir: [dx / L, dz / L] };
    }
  }
  return best?.dir ?? null;
}

/**
 * Koppelt een OSM-bushalte ({x, z, name}) aan een GTFS-halte. Eerst de dichtstbijzijnde binnen `reach` m (bij (bijna)
 * gelijke afstand wint dezelfde naam als OSM, zodat de goede kant van de straat gekozen wordt). Geen treffer: dezelfde
 * naam (overlap > 0,5) binnen `nameReach` m, de dichtstbijzijnde (bv. het busstation, waar de OSM-haltes tot 200 m van
 * de GTFS-perrons liggen). Geen van beide: null en blijft de OSM-naam.
 * @returns {{name, lines: string[], gtfsId: string, idx: number, dist: number, how: 'afstand'|'naam'}|null}
 */
export function gtfsStopFor(stop, gtfs, reach = 40, nameReach = 250, dir = null) {
  let best = null, byName = null;
  const heads = dir ? stopHeadings(gtfs) : null;
  (gtfs?.stops ?? []).forEach((g, idx) => {
    const d = Math.hypot(g.x - stop.x, g.z - stop.z);
    const same = stop.name && nameOverlap(stop.name, g.name) > 0.5;
    // rijrichting: een halte waar de bussen de andere kant op rijden is de overkant van de weg
    const h = heads?.get(idx), wrong = h && h[0] * dir[0] + h[1] * dir[1] < -0.2 ? 30 : 0;
    if (d <= reach) {
      const eff = d - (same ? 12 : 0) + wrong;
      if (!best || eff < best.eff) best = { eff, d, g, idx };
    } else if (same && d <= nameReach && (!byName || d < byName.d)) byName = { d, g, idx };
  });
  const hit = best ? { ...best, how: 'afstand' } : byName ? { ...byName, how: 'naam' } : null;
  return hit ? { name: hit.g.name, lines: hit.g.lines, gtfsId: hit.g.id, idx: hit.idx, dist: Math.round(hit.d * 10) / 10, how: hit.how } : null;
}

/** Zet de GTFS-naam, lijnen en het lijnenbord (lib/stopBoard.js) op de busstop-props. Geeft het aantal hernoemde haltes terug. */
export function applyGtfsStopNames(props, gtfs, reach = 40, routes = null) {
  let n = 0;
  for (const p of props) {
    if (p.kind !== 'busstop') continue;
    const m = gtfsStopFor(p, gtfs, reach, 250, routes ? routeDirectionAt(routes, p.x, p.z) : null);
    if (!m) continue;
    if (p.name !== m.name) n++;
    p.name = m.name; p.lines = m.lines; p.board = stopBoard(gtfs, m.idx); p.gtfsHow = m.how;
  }
  return n;
}
