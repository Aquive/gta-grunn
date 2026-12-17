// Straatreferentie (docs/straatref.md): straten in de binnenstad → panden → beste Mapillary-beelden per pand.
// Puur (geen fs/netwerk): scripts/straatref.mjs leest de bestanden en schrijft .cache/straatref/<slug>/index.json.
import { nearestRoadSegment } from './nearestRoad.js';
import { centroid, pointInPolygon, distToSegment } from './polygon.js';

/** 'Grote Markt' → 'grote-markt'; diakrieten weg, alles behalve a-z0-9 wordt '-'. */
export function streetSlug(name) {
  return String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * Straatnaam van een gevel uit select-diepenring.json ({mid, a, b, normal}): de dichtstbijzijnde benoemde weg vóór
 * de gevel (middelpunt 1 m naar buiten geschoven) die ongeveer evenwijdig loopt (|cos| ≥ minCos). null als er geen is.
 */
export function streetOfFacade(f, roadIndex, { maxDist = 16, minCos = 0.6 } = {}) {
  const x = f.mid[0] + f.normal[0], z = f.mid[1] + f.normal[1];
  const seg = nearestRoadSegment(roadIndex, x, z, maxDist);
  if (!seg) return null;
  const fx = f.b[0] - f.a[0], fz = f.b[1] - f.a[1], sx = seg.b[0] - seg.a[0], sz = seg.b[1] - seg.a[1];
  const cos = Math.abs(fx * sx + fz * sz) / ((Math.hypot(fx, fz) * Math.hypot(sx, sz)) || 1);
  // de weg moet aan de buitenkant liggen (niet achter het pand)
  const out = (seg.point[0] - f.mid[0]) * f.normal[0] + (seg.point[1] - f.mid[1]) * f.normal[1];
  return cos >= minCos && out > -0.5 ? seg.name : null;
}

/**
 * Index per straat. `facades` = select-diepenring.json `facades` (key `id:seg`, picks gesorteerd op score);
 * `forced` = Map buildingId → straatnaam die voorgaat (bv. de pleinwand van de Grote Markt, die geen weg is).
 * @returns {Map<string, {name, buildings: [{id, name, use, bouwjaar, height, centroid, facades: [{key, len, mid, normal, picks}]}]}>}
 */
export function buildStreetIndex({ facades, buildings, roadIndex, forced = new Map(), picksPerFacade = 3, minLen = 2.5 }) {
  const byId = new Map(buildings.map((b) => [String(b.id), b]));
  const streets = new Map();
  for (const f of facades) {
    if (f.len < minLen) continue;
    const id = String(f.id);
    const b = byId.get(id);
    if (!b) continue;
    const street = forced.get(id) ?? streetOfFacade(f, roadIndex);
    if (!street) continue;
    let s = streets.get(street);
    if (!s) streets.set(street, (s = { name: street, byId: new Map() }));
    let e = s.byId.get(id);
    if (!e) {
      const c = centroid(b.footprint);
      s.byId.set(id, (e = { id, name: b.name ?? null, landmark: b.landmark ?? null, use: b.use ?? null, bouwjaar: b.bouwjaar ?? null, height: b.height ?? null, centroid: [round1(c[0]), round1(c[1])], facades: [] }));
    }
    e.facades.push({ key: f.key, len: round1(f.len), mid: f.mid, normal: f.normal.map((v) => Math.round(v * 1000) / 1000), picks: f.picks.slice(0, picksPerFacade).map(pickRef) });
  }
  const out = new Map();
  for (const [name, s] of streets) out.set(name, { name, slug: streetSlug(name), buildings: orderAlong([...s.byId.values()]) });
  return out;
}

const round1 = (v) => Math.round(v * 10) / 10;
const pickRef = (p) => ({ id: String(p.id), score: Math.round(p.score * 10) / 10, angle: Math.round(p.angle ?? 0), dist: round1(p.dist ?? 0), pxPerM: Math.round(p.pxPerM ?? 0) });

/**
 * Sorteer panden langs de hoofdas van de straat (eerste hoofdcomponent van de zwaartepunten) en geef elk een
 * `side` ('L'/'R' t.o.v. die as) en `order` (0..n-1): handig om in de spec van noord naar zuid te werken.
 */
export function orderAlong(list) {
  if (list.length < 2) return list.map((b, i) => ({ ...b, order: i, side: 'L' }));
  const n = list.length;
  const mx = list.reduce((s, b) => s + b.centroid[0], 0) / n, mz = list.reduce((s, b) => s + b.centroid[1], 0) / n;
  let xx = 0, xz = 0, zz = 0;
  for (const { centroid: [x, z] } of list) { xx += (x - mx) ** 2; xz += (x - mx) * (z - mz); zz += (z - mz) ** 2; }
  const ang = 0.5 * Math.atan2(2 * xz, xx - zz);
  let ux = Math.cos(ang), uz = Math.sin(ang);
  if (uz < 0 || (Math.abs(uz) < 1e-9 && ux < 0)) { ux = -ux; uz = -uz; } // as wijst naar het zuiden (z+): noord → zuid
  return list
    .map((b) => ({ b, t: (b.centroid[0] - mx) * ux + (b.centroid[1] - mz) * uz, s: (b.centroid[0] - mx) * -uz + (b.centroid[1] - mz) * ux }))
    .sort((p, q) => p.t - q.t || p.b.id.localeCompare(q.b.id))
    .map(({ b, s }, i) => ({ ...b, order: i, side: s >= 0 ? 'L' : 'R' }));
}

/** Unieke beeld-id's van een straatindex, best scorende eerst per gevel, hooguit `perBuilding` per pand. */
export function imagesToFetch(street, perBuilding = 2) {
  const ids = [];
  const seen = new Set();
  for (const b of street.buildings) {
    const picks = b.facades.flatMap((f) => f.picks).sort((p, q) => q.score - p.score);
    let k = 0;
    for (const p of picks) {
      if (k >= perBuilding) break;
      k++;
      if (!seen.has(p.id)) { seen.add(p.id); ids.push(p.id); }
    }
  }
  return ids;
}

/**
 * Welke panden staan waar in een beeld? Projecteer per pand het midden van elke straatgevel (op 3 m) met
 * `project(p) → [px, py] | null` (photoCamera.projectToPixel met de camera van het beeld) en houd wat binnen het
 * beeld valt en vóór de camera ligt. Zo kun je bij het bekijken elk pand op het beeld terugvinden.
 * @returns {[{order, id, px, py}]} gesorteerd van links naar rechts
 */
export function labelsInImage(buildings, project, width, height, { y = 3, blocked = null } = {}) {
  const out = [];
  for (const b of buildings) {
    let best = null;
    for (const f of b.facades) {
      const p = project([f.mid[0] + f.normal[0] * 0.1, y, f.mid[1] + f.normal[1] * 0.1]);
      if (!p || p[0] < 0 || p[0] > width - 1 || p[1] < 0 || p[1] > height - 1) continue;
      if (blocked && blocked(b, [f.mid[0] + f.normal[0] * 0.3, y, f.mid[1] + f.normal[1] * 0.3])) continue; // achter een ander pand
      if (!best || f.len > best.len) best = { len: f.len, px: Math.round(p[0]), py: Math.round(p[1]) };
    }
    if (best) out.push({ order: b.order, id: b.id, px: best.px, py: best.py });
  }
  return out.sort((a, b) => a.px - b.px);
}

/** Kortste afstand van p tot de rand van een ring (0 als p erin ligt). */
export function distToFootprint(p, ring) {
  if (pointInPolygon(p, ring)) return 0;
  let d = Infinity;
  for (let i = 0; i + 1 < ring.length; i++) d = Math.min(d, distToSegment(p, ring[i], ring[i + 1]));
  return d;
}

/**
 * Koppel punten ({x, z, ...}) aan panden: het pand waar het punt in ligt, anders het dichtstbijzijnde binnen maxDist.
 * @returns {Map<buildingId, object[]>}
 */
export function matchPointsToBuildings(points, buildings, maxDist = 3) {
  const out = new Map();
  for (const p of points) {
    let best = null, bestD = maxDist;
    for (const b of buildings) {
      const c = b.centroid ?? centroid(b.footprint);
      if (Math.abs(c[0] - p.x) > 60 || Math.abs(c[1] - p.z) > 60) continue;
      const d = distToFootprint([p.x, p.z], b.footprint);
      if (d < bestD || (d === 0 && bestD === 0 && !best)) { bestD = d; best = b; }
      if (d === 0) break;
    }
    if (!best) continue;
    const id = String(best.id);
    if (!out.has(id)) out.set(id, []);
    out.get(id).push(p);
  }
  return out;
}

/** OSM-XML → knooppunten met adres en/of naam: [{lat, lon, tags}]. Eenvoudige regex-parser (alleen <node> met tags). */
export function parseOsmNodes(xml, keep = (t) => t['addr:housenumber'] || t.name) {
  const out = [];
  const re = /<node\b([^>]*)>([\s\S]*?)<\/node>/g;
  let m;
  while ((m = re.exec(xml))) {
    const lat = Number(/\blat="([^"]+)"/.exec(m[1])?.[1]), lon = Number(/\blon="([^"]+)"/.exec(m[1])?.[1]);
    const tags = {};
    for (const t of m[2].matchAll(/<tag k="([^"]+)" v="([^"]*)"\s*\/>/g)) tags[t[1]] = t[2].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    if (Number.isFinite(lat) && Number.isFinite(lon) && keep(tags)) out.push({ lat, lon, tags });
  }
  return out;
}

/** Huisnummers sorteren als getal ('12a' na '12'). Adreslijst → 'Herestraat 25-27' (aaneengesloten reeks) of 'Herestraat 25, 31'. */
export function addressLabel(addrs) {
  const byStreet = new Map();
  for (const { street, nr } of addrs) { if (!street || !nr) continue; if (!byStreet.has(street)) byStreet.set(street, new Set()); byStreet.get(street).add(nr); }
  return [...byStreet].map(([s, set]) => {
    const nrs = [...set].sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));
    return `${s} ${nrs.length > 2 && nrs.every((n) => /^\d+$/.test(n)) ? `${nrs[0]}-${nrs[nrs.length - 1]}` : nrs.join(', ')}`;
  }).join('; ') || null;
}

/** Overzicht voor `--list`: [{name, slug, buildings, withPhoto}] gesorteerd op aantal panden. */
export function streetSummary(index) {
  return [...index.values()]
    .map((s) => ({ name: s.name, slug: s.slug, buildings: s.buildings.length, withPhoto: s.buildings.filter((b) => b.facades.some((f) => f.picks.length)).length }))
    .sort((a, b) => b.buildings - a.buildings || a.name.localeCompare(b.name));
}
