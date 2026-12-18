/**
 * BGT (Basisregistratie Grootschalige Topografie, Kadaster/PDOK, CC0) als grondlaag. Pure functies:
 * - ophaalcellen rond het speelgebied (bgtCells) en hun RD-bbox (cellRdBbox),
 * - klassemapping van BGT-objecten naar grondklassen (classifyBgt),
 * - ringvereenvoudiging/afronding (cleanRing, prepareRings),
 * - compacte binaire codering van de grondvlakken (encodeGround / decodeGround → public/ground.bin).
 *
 * Bron: OGC API Features https://api.pdok.nl/lv/bgt/ogc/v1 (opslag in RD, EPSG:28992); de build rekent RD om met
 * rd.js rdGridFrame (zelfde frame als de 3D BAG-gebouwen in Hoogkerk, fout < 1 cm t.o.v. project()).
 */
import { pointInPolygon } from './polygon.js';
import { inWater } from './bridges.js';
import { tileOf } from './cityTiles.js';
import { ORIGIN } from './coords.js';
import { toRD } from './rd.js';

/** Collecties (vlakken) die de grondlaag vormen. */
export const BGT_COLLECTIONS = Object.freeze([
  'wegdeel', 'ondersteunendwegdeel', 'begroeidterreindeel', 'onbegroeidterreindeel',
  'waterdeel', 'ondersteunendwaterdeel', 'scheiding_vlak', 'kunstwerkdeel_vlak', 'overbruggingsdeel',
]);

/**
 * Grondklassen. De BGT is een vlakdekkende partitie, dus de klassen overlappen niet; het spel tekent ze allemaal op
 * de GREEN-hoogte (layers.js) onder de OSM-wegstroken en -pleinen. Volgorde = index in ground.bin (alleen achteraan
 * uitbreiden).
 */
export const GROUND_CLASSES = Object.freeze([
  { id: 'asfalt' },          // rijbaan gesloten verharding
  { id: 'rijklinker' },      // rijbaan open verharding (klinkers)
  { id: 'fietspad' },       // fietspad gesloten verharding (rood asfalt)
  { id: 'fietsklinker' },   // fietspad open verharding
  { id: 'trottoir' },         // voetpad (tegels/betonstenen)
  { id: 'voetgangers' },    // voetgangersgebied (winkelstraten, pleinen)
  { id: 'parkeren' },       // parkeervlak
  { id: 'verhard' },        // overige verharding: inrit, erf, terrein, verkeerseiland
  { id: 'halfverhard' },    // half verhard, onverhard, zand, grind
  { id: 'gras' },           // grasland
  { id: 'plantsoen' },      // groenvoorziening
  { id: 'heesters' },       // struiken, houtwal, riet
  { id: 'bos' },            // loof-/naald-/gemengd bos
  { id: 'bouwland' },       // akker, boom-/fruitteelt
  { id: 'water' },          // waterdeel (alleen waar OSM geen water heeft)
  { id: 'oever' },          // ondersteunend waterdeel (oever, slootkant)
  { id: 'spoor' },          // spoorbaan
  { id: 'kade' },             // scheiding: kademuur, muur, damwand
  { id: 'kunstwerk' },        // kunstwerk/overbrugging op maaiveld: steiger, keermuur, perron
  { id: 'erf' },            // erf (achtererven, binnenterreinen: tuin en bestrating door elkaar)
].map(Object.freeze));
export const CLASS_INDEX = Object.freeze(Object.fromEntries(GROUND_CLASSES.map((c, i) => [c.id, i])));

const GREEN_BY_FYSIEK = {
  'grasland overig': 'gras', 'grasland agrarisch': 'gras', 'groenvoorziening': 'plantsoen',
  'struiken': 'heesters', 'houtwal': 'heesters', 'rietland': 'heesters', 'moeras': 'heesters', 'heide': 'heesters',
  'loofbos': 'bos', 'naaldbos': 'bos', 'gemengd bos': 'bos',
  'bouwland': 'bouwland', 'boomteelt': 'bouwland', 'fruitteelt': 'bouwland', 'kwelder': 'gras', 'duin': 'halfverhard',
  'zand': 'halfverhard',
};

/** Verfijning van groenvoorziening via plus-fysiekVoorkomen (IMGeo). */
const GREEN_BY_PLUS = {
  'heesters': 'heesters', 'bosplantsoen': 'bos', 'gras- en kruidachtigen': 'gras', 'planten': 'plantsoen',
  'struikrozen': 'heesters', 'bodembedekkers': 'plantsoen', 'hagen': 'heesters', 'griend en hakhout': 'bos',
};

/** Is het BGT-object actueel (geen beëindigde registratie of historische versie)? */
export function isCurrent(p) {
  return !p.eind_registratie && !p.termination_date && (p.status ?? 'bestaand') === 'bestaand';
}

const lc = (s) => String(s ?? '').toLowerCase();

/**
 * BGT-object → grondklasse-id, of null (overslaan). `collection` = OGC-collectie-id, `p` = properties.
 * Alleen maaiveld (relatieve_hoogteligging 0): bruggen/viaducten tekent het spel zelf.
 */
export function classifyBgt(collection, p, { anyLevel = false } = {}) {
  if (!p || !isCurrent(p)) return null;
  if (!anyLevel && (p.relatieve_hoogteligging ?? 0) !== 0) return null;
  const fn = lc(p.functie), fys = lc(p.fysiek_voorkomen);
  const hard = fys.includes('gesloten verharding'), open = fys.includes('open verharding');
  const semi = fys.includes('half verhard') || fys.includes('onverhard');
  const green = GREEN_BY_PLUS[lc(p.plus_fysiek_voorkomen)] ?? GREEN_BY_FYSIEK[fys];
  switch (collection) {
    case 'wegdeel': {
      if (fn === 'spoorbaan') return 'spoor';
      if (green) return green;
      if (semi) return 'halfverhard';
      if (fn === 'fietspad') return open ? 'fietsklinker' : 'fietspad';
      if (fn === 'voetpad' || fn === 'voetpad op trap' || fn === 'ruiterpad') return semi ? 'halfverhard' : 'trottoir';
      if (fn === 'voetgangersgebied') return 'voetgangers';
      if (fn === 'parkeervlak') return 'parkeren';
      if (fn === 'inrit' || fn === 'calamiteitendoorsteek') return 'verhard';
      if (fn === 'woonerf') return open ? 'rijklinker' : 'asfalt';
      return open ? 'rijklinker' : 'asfalt'; // rijbanen, OV-baan, overweg, verkeersdrempel
    }
    case 'ondersteunendwegdeel':
      if (green) return green;
      if (semi) return 'halfverhard';
      if (fys === 'transitie' || fys === '') return 'gras';
      return 'verhard'; // verkeerseiland/berm verhard
    case 'begroeidterreindeel':
      return green ?? 'plantsoen';
    case 'onbegroeidterreindeel':
      if (fys === 'erf') return 'erf';
      if (hard || open) return 'verhard';
      return 'halfverhard'; // half verhard, onverhard, zand
    case 'waterdeel':
      return 'water';
    case 'ondersteunendwaterdeel':
      return 'oever';
    case 'scheiding_vlak':
      return 'kade';
    case 'kunstwerkdeel_vlak':
    case 'overbruggingsdeel':
      return 'kunstwerk';
    default:
      return null;
  }
}

/** Fysiek voorkomen (plus-waarde als die er is, bv. "gebakken klinkers") als korte tekst voor `surf`. */
export function surfaceOf(p) {
  const plus = p?.plus_fysiek_voorkomen;
  return lc(plus || p?.fysiek_voorkomen || '');
}

/** Functie (plus-functie als die er is) voor `fn`; begroeid/onbegroeid hebben geen functie → ''. */
export function functionOf(p) {
  return lc(p?.plus_functie || p?.functie || p?.type || '');
}

// --- geometrie ---------------------------------------------------------------------------------------------------

const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};

/** 2 × getekende oppervlakte van een ring zonder sluitpunt. */
export function area2(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return s;
}

function dpOpen(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]);
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Douglas-Peucker op een gesloten ring zonder sluitpunt: splitst op het verste punt van punt 0 (zoals playArea.simplifyClosed). */
function dpClosed(pts, tol) {
  if (pts.length < 4) return pts;
  let far = 0, fd = -1;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > fd) { fd = d; far = i; } }
  const a = dpOpen(pts.slice(0, far + 1), tol), b = dpOpen([...pts.slice(far), pts[0]], tol);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

/** Sleutel van een bronpunt (mm): gedeelde hoekpunten van buurvlakken hebben dezelfde sleutel. */
export const pointKey = ([x, y]) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;

/**
 * Topologie-bewarende vereenvoudiging voor een vlakdekkende partitie (BGT): buurvlakken delen hun grenspunten.
 * Een punt blijft als het (a) een knoop is (≠ 2 verschillende buren over alle ringen samen) of (b) in de
 * Douglas-Peucker (`tol`) van minstens één ring blijft. Elke ring houdt daarna precies de punten uit deze set,
 * dus een gedeelde grens wordt aan beide kanten identiek vereenvoudigd: geen kieren of overlap tussen buren.
 * `rings` = ringen in broncoördinaten (meters); geeft de Set met pointKey's.
 */
export function sharedKeepSet(rings, tol = 0.12) {
  const nb = new Map();
  const link = (a, b) => { let s = nb.get(a); if (!s) nb.set(a, (s = new Set())); s.add(b); };
  const keep = new Set();
  for (const ring of rings) {
    const n = ring.length - (ring.length > 1 && pointKey(ring[0]) === pointKey(ring[ring.length - 1]) ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const a = pointKey(ring[i]), b = pointKey(ring[(i + 1) % n]);
      if (a !== b) { link(a, b); link(b, a); }
    }
    for (const p of dpClosed(ring.slice(0, n), tol)) keep.add(pointKey(p));
  }
  for (const [k, s] of nb) if (s.size !== 2) keep.add(k);
  return keep;
}

/**
 * Ring opschonen: sluitpunt weg, afronden op `grid` m (standaard dm), opeenvolgende dubbele punten weg,
 * Douglas-Peucker met `tol` m (BGT-bogen zijn verdicht tot cm-segmenten). Null als er < 3 punten of
 * (vrijwel) geen oppervlak overblijft.
 */
export function cleanRing(ring, { tol = 0.12, grid = 0.1, simplify = true } = {}) {
  let pts = ring.slice();
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
  if (pts.length < 3) return null;
  if (simplify) pts = dpClosed(pts, tol);
  const r = (v) => Math.round(v / grid) * grid;
  const out = [];
  for (const [x, z] of pts) {
    const q = [Number(r(x).toFixed(3)), Number(r(z).toFixed(3))];
    const last = out[out.length - 1];
    if (last && last[0] === q[0] && last[1] === q[1]) continue;
    out.push(q);
  }
  while (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
  if (out.length < 3 || Math.abs(area2(out)) < 1e-6) return null;
  return out;
}

/**
 * Polygoon (array van ringen in lokale meters, buitenring eerst) → opgeschoonde ringen; buitenring tegen de klok
 * in (positieve area2), gaten met de klok mee. Null als de buitenring kleiner is dan `minArea` m². Gaten kleiner
 * dan `minHole` m² vervallen.
 */
export function prepareRings(rings, { tol = 0.12, grid = 0.1, minArea = 0.5, minHole = 0.5, simplify = true } = {}) {
  const outer = cleanRing(rings[0], { tol, grid, simplify });
  if (!outer || Math.abs(area2(outer)) / 2 < minArea) return null;
  if (area2(outer) < 0) outer.reverse();
  const out = [outer];
  for (const h of rings.slice(1)) {
    const c = cleanRing(h, { tol, grid, simplify });
    if (!c || Math.abs(area2(c)) / 2 < minHole) continue;
    if (area2(c) > 0) c.reverse();
    out.push(c);
  }
  return out;
}

/** GeoJSON-geometrie (Polygon/MultiPolygon) → lijst polygonen (elk een lijst ringen van [x, y]-paren). */
export function geometryPolygons(geom) {
  if (!geom) return [];
  if (geom.type === 'Polygon') return [geom.coordinates];
  if (geom.type === 'MultiPolygon') return geom.coordinates;
  return [];
}

/**
 * Een punt binnen de ring (zwaartepunt als dat erin ligt, anders midden van de breedste binnenstrook op halve hoogte).
 * Met `holes`: buiten de gaten (een ringvormig perk rond een vijver heeft zijn zwaartepunt in de vijver).
 */
export function interiorPoint(ring, holes = []) {
  let sx = 0, sz = 0;
  for (const [x, z] of ring) { sx += x; sz += z; }
  const c = [sx / ring.length, sz / ring.length];
  if (pointInPolygon(c, ring) && !holes.some((h) => pointInPolygon(c, h))) return c;
  let minZ = Infinity, maxZ = -Infinity;
  for (const [, z] of ring) { minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  let best = null, bw = -1;
  for (const f of holes.length ? [0.5, 0.25, 0.75, 0.1, 0.9] : [0.5]) {
    const zm = minZ + (maxZ - minZ) * f + 1e-4;
    const xs = [];
    for (const r of [ring, ...holes]) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, az] = r[j], [bx, bz] = r[i];
        if ((az > zm) !== (bz > zm)) xs.push(ax + ((zm - az) / (bz - az)) * (bx - ax));
      }
    }
    xs.sort((a, b) => a - b);
    if (!holes.length) return xs.length >= 2 ? [(xs[0] + xs[1]) / 2, zm] : c; // zoals vroeger: eerste binnenstrook
    for (let k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > bw) { bw = xs[k + 1] - xs[k]; best = [(xs[k] + xs[k + 1]) / 2, zm]; }
    if (!holes.length) break;
  }
  return best ?? c;
}

const bboxRing = (ring) => {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of ring) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  return { minX, minZ, maxX, maxZ };
};

/**
 * Ruwe BGT-features → grondvlakken voor het spel. `entries` = [{collection, feature}] (GeoJSON in RD),
 * `toLocal(rdX, rdY)` → [x, z]. Filters:
 * - dubbele objecten (zelfde lokaal_id uit buurcellen) één keer;
 * - alleen vlakken die het speelgebied `ring` raken (hoekpunt of binnenpunt binnen `margin` m);
 * - OSM-water (`water`, city.water) heeft voorrang: de grachten liggen verdiept met kademuren (canals.js), dus
 *   BGT-vlakken met hun binnenpunt in OSM-water vallen weg, en BGT-water dat OSM-water raakt ook. Alleen
 *   wegdelen op een brug (relatieve hoogteligging 1) boven OSM-water blijven: het wegdek van de brug.
 * Geeft { items: [{cls, surf, fn, rings}], stats }.
 */
export function groundFromFeatures(entries, { toLocal, ring = null, water = [], margin = 30, simplify = {} } = {}) {
  const seen = new Set();
  const stats = { features: 0, duplicate: 0, skipped: 0, outside: 0, inOsmWater: 0, tiny: 0, bridgeDecks: 0, classes: {} };
  const waters = water.map((w) => ({ w, b: w.polygon ? bboxRing(w.polygon) : (() => { const b = bboxRing(w.line); const r = w.width / 2; return { minX: b.minX - r, minZ: b.minZ - r, maxX: b.maxX + r, maxZ: b.maxZ + r }; })() }));
  const wet = ([x, z]) => waters.some(({ w, b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && inWater([x, z], w));
  const rb = ring && bboxRing(ring);
  const nearRing = (pts) => {
    if (!ring) return true;
    for (const [x, z] of pts) {
      if (x < rb.minX - margin || x > rb.maxX + margin || z < rb.minZ - margin || z > rb.maxZ + margin) continue;
      if (pointInPolygon([x, z], ring)) return true;
    }
    const [x, z] = pts[0];
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      if (segDist(x, z, ring[j][0], ring[j][1], ring[i][0], ring[i][1]) <= margin) return true;
    }
    return false;
  };
  // pas 1: dubbelen en klassen; pas 2 (na de gedeelde vereenvoudiging over alle ringen): vlakken
  const cand = [];
  for (const { collection, feature } of entries) {
    const p = feature.properties ?? {};
    const key = `${collection}:${p.lokaal_id ?? feature.id}`;
    if (seen.has(key)) { stats.duplicate++; continue; }
    seen.add(key);
    stats.features++;
    const level = p.relatieve_hoogteligging ?? 0;
    const raised = level === 1 && (collection === 'wegdeel' || collection === 'ondersteunendwegdeel');
    const cls = classifyBgt(collection, p, { anyLevel: raised });
    if (!cls) { stats.skipped++; continue; }
    for (const poly of geometryPolygons(feature.geometry)) cand.push({ cls, raised, p, poly });
  }
  const tol = simplify.tol ?? 0.12;
  const keep = sharedKeepSet(cand.flatMap((c) => c.poly), tol);
  const items = [];
  for (const { cls, raised, p, poly } of cand) {
    const local = poly.map((r) => r.filter((pt) => keep.has(pointKey(pt))).map(([x, y]) => toLocal(x, y)));
    const rings = prepareRings(local, { ...simplify, simplify: false });
    if (!rings) { stats.tiny++; continue; }
    if (!nearRing(rings[0])) { stats.outside++; continue; }
    const ip = interiorPoint(rings[0], rings.slice(1));
    if (raised) {
      if (!wet(ip)) { stats.skipped++; continue; } // viaduct e.d. boven land: niet als grond
      stats.bridgeDecks++;
    } else if (wet(ip) || (cls === 'water' && rings[0].some(wet))) { stats.inOsmWater++; continue; }
    stats.classes[cls] = (stats.classes[cls] ?? 0) + 1;
    items.push({ cls, surf: surfaceOf(p), fn: functionOf(p), rings });
  }
  // ruimtelijk sorteren (50 m-stroken): kleine deltas in ground.bin
  const key = (it) => { const [x, z] = it.rings[0][0]; return Math.floor(x / 50) * 1e6 + z; };
  items.sort((a, b) => key(a) - key(b));
  return { items, stats };
}

// --- ophaalcellen ----------------------------------------------------------------------------------------------

/** Lokale meters → WGS84 (inverse van coords.project, equirectangulair rond ORIGIN). */
export function unproject(x, z, origin = ORIGIN) {
  const R = 6371000, DEG = Math.PI / 180;
  return { lat: origin.lat - z / (DEG * R), lon: origin.lon + x / (DEG * R * Math.cos(origin.lat * DEG)) };
}

/**
 * Ophaalcellen (lokale meters, `size` m) die het speelgebied `ring` raken, ruim genomen met `margin` m.
 * Test met een raster van steekproefpunten (stap ≤ margin) per cel: binnen de ring of binnen margin van de rand.
 */
export function bgtCells(ring, { size = 500, margin = 60 } = {}) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of ring) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  const x0 = Math.floor((minX - margin) / size) * size, z0 = Math.floor((minZ - margin) / size) * size;
  const near = (x, z) => {
    if (pointInPolygon([x, z], ring)) return true;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      if (segDist(x, z, ring[j][0], ring[j][1], ring[i][0], ring[i][1]) <= margin) return true;
    }
    return false;
  };
  const step = Math.min(margin, size / 4);
  const cells = [];
  for (let cx = x0; cx < maxX + margin; cx += size) {
    for (let cz = z0; cz < maxZ + margin; cz += size) {
      let hit = false;
      for (let x = cx; x <= cx + size && !hit; x += step) for (let z = cz; z <= cz + size && !hit; z += step) hit = near(x, z);
      if (hit) cells.push({ id: `${cx}_${cz}`, minX: cx, minZ: cz, maxX: cx + size, maxZ: cz + size });
    }
  }
  return cells;
}

/** RD-bbox [minX, minY, maxX, maxY] (hele meters, naar buiten afgerond) van een lokale cel. */
export function cellRdBbox(cell, origin = ORIGIN) {
  const pts = [[cell.minX, cell.minZ], [cell.maxX, cell.minZ], [cell.minX, cell.maxZ], [cell.maxX, cell.maxZ]]
    .map(([x, z]) => { const { lat, lon } = unproject(x, z, origin); return toRD(lat, lon); });
  return [
    Math.floor(Math.min(...pts.map((p) => p.x))), Math.floor(Math.min(...pts.map((p) => p.y))),
    Math.ceil(Math.max(...pts.map((p) => p.x))), Math.ceil(Math.max(...pts.map((p) => p.y))),
  ];
}

// --- binaire codering ---------------------------------------------------------------------------------------------
// ground.bin: 'BGT1' | uint32 LE headerlengte | header-JSON (utf-8) | body met zigzag-varints.
// Header: { v: 1, grid: 0.1, count, classes: [...ids], surfs: [...], fns: [...] }.
// Body per vlak: cls, surf, fn, aantal ringen; per ring: aantal punten, dan per punt dx, dz (rasterstappen) t.o.v.
// het vorige punt (lopende cursor over het hele bestand, start 0,0).

export const GROUND_MAGIC = 'BGT1';

function pushVarint(out, n) {
  let v = n >>> 0;
  while (v >= 0x80) { out.push((v & 0x7f) | 0x80); v >>>= 7; }
  out.push(v);
}
const zig = (n) => ((n << 1) ^ (n >> 31)) >>> 0;
const unzig = (n) => (n >>> 1) ^ -(n & 1);

/**
 * Grondvlakken [{cls, surf, fn, rings}] (rings in meters, al opgeschoond) → Uint8Array.
 * cls = klasse-id uit GROUND_CLASSES; surf/fn = vrije tekst (stringtabel).
 */
export function encodeGround(items, { grid = 0.1 } = {}) {
  const surfs = [], fns = [], si = new Map(), fi = new Map();
  const idx = (map, list, s) => { let i = map.get(s); if (i === undefined) { i = list.length; list.push(s); map.set(s, i); } return i; };
  const body = [];
  let cx = 0, cz = 0;
  for (const it of items) {
    const c = CLASS_INDEX[it.cls];
    if (c === undefined) throw new Error(`onbekende grondklasse: ${it.cls}`);
    pushVarint(body, c);
    pushVarint(body, idx(si, surfs, it.surf ?? ''));
    pushVarint(body, idx(fi, fns, it.fn ?? ''));
    pushVarint(body, it.rings.length);
    for (const ring of it.rings) {
      pushVarint(body, ring.length);
      for (const [x, z] of ring) {
        const qx = Math.round(x / grid), qz = Math.round(z / grid);
        pushVarint(body, zig(qx - cx)); pushVarint(body, zig(qz - cz));
        cx = qx; cz = qz;
      }
    }
  }
  const header = new TextEncoder().encode(JSON.stringify({ v: 1, grid, count: items.length, classes: GROUND_CLASSES.map((k) => k.id), surfs, fns }));
  const out = new Uint8Array(8 + header.length + body.length);
  out.set(new TextEncoder().encode(GROUND_MAGIC), 0);
  new DataView(out.buffer).setUint32(4, header.length, true);
  out.set(header, 8);
  out.set(body, 8 + header.length);
  return out;
}

/** Uint8Array/ArrayBuffer uit encodeGround → [{cls, surf, fn, rings}] in meters. Leeg/ongeldig → []. */
export function decodeGround(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (u8.length < 8 || new TextDecoder().decode(u8.subarray(0, 4)) !== GROUND_MAGIC) return [];
  const hl = new DataView(u8.buffer, u8.byteOffset).getUint32(4, true);
  const h = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hl)));
  let p = 8 + hl;
  const read = () => {
    let v = 0, s = 0, b;
    do { b = u8[p++]; v |= (b & 0x7f) << s; s += 7; } while (b & 0x80);
    return v >>> 0;
  };
  const out = [];
  let cx = 0, cz = 0;
  const g = h.grid;
  const k = 1 / g; // dm-raster: deel door 10 (exact) i.p.v. vermenigvuldigen met 0,1
  for (let n = 0; n < h.count; n++) {
    const cls = h.classes[read()], surf = h.surfs[read()], fn = h.fns[read()];
    const nr = read(), rings = [];
    for (let r = 0; r < nr; r++) {
      const np = read(), ring = new Array(np);
      for (let i = 0; i < np; i++) {
        cx += unzig(read()); cz += unzig(read());
        ring[i] = [cx / k, cz / k];
      }
      rings.push(ring);
    }
    out.push({ cls, surf, fn, rings });
  }
  return out;
}

/**
 * Wereldtegel per grondvlak (zoals cityTiles.splitCity voor de andere items): `tile` = tileOf(binnenpunt) of
 * weggelaten in de kern. Muteert en geeft `items` terug.
 */
export function assignGroundTiles(items, core) {
  if (!core) return items;
  for (const it of items) {
    const ip = interiorPoint(it.rings[0]);
    const id = tileOf(ip[0], core, ip[1]);
    if (id) it.tile = id; else delete it.tile;
  }
  return items;
}


