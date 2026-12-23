// Kerstsfeer in de binnenstad (puur, geen three): lichtsnoeren dwars over de winkelstraten, kerstboompjes naast winkeldeuren,
// kransen aan lantaarnpalen. De bouw staat in src/kerstsfeer.js. Los van de sneeuwlaag en van de kerstmarkt (src/kerstmarkt.js).
// Plaatsing deterministisch (hash op straat/pand-id), alles uit city.json (roads, buildings, props).
import { createFootprintIndex, insideOther } from './facadeLayout.js';
import { createRoadIndex, nearestRoadSegment } from './nearestRoad.js';
import { streetEdge } from './streetEdge.js';
import { pointInPolygon, centroid } from './polygon.js';
import { hash01 } from './abriPosters.js';
import { inRingArea } from './lampTypes.js';
import { STREET_SPANDOEKEN } from './spandoek.js';

// ---- schakelaar ----------------------------------------------------------------------------------------------------
export const KERST_MODES = ['auto', 'aan', 'uit'];
export const KERST_KEY = 'gta-grun.kerst';
/** Periode van de kerstmarkt (27 nov t/m 6 jan, speldatum {y,m,d}); `auto` volgt deze. */
export function kerstPeriode(date) {
  if (!date) return false;
  return date.m === 12 || (date.m === 11 && date.d >= 27) || (date.m === 1 && date.d <= 6);
}
/** `?kerst=1|0` (ook aan/uit/auto) gaat voor de opgeslagen stand; onbekend → 'auto'. */
export function kerstMode(param, stored) {
  const norm = (v) => (v === '1' || v === 'aan' || v === 'true' ? 'aan' : v === '0' || v === 'uit' || v === 'false' ? 'uit' : v === 'auto' ? 'auto' : null);
  return norm(param) ?? norm(stored) ?? 'auto';
}
export const nextKerstMode = (m) => KERST_MODES[(KERST_MODES.indexOf(m) + 1) % KERST_MODES.length];
export const kerstActive = (mode, date) => mode === 'aan' || (mode === 'auto' && kerstPeriode(date));

// ---- lichtsnoeren --------------------------------------------------------------------------------------------------
/** Winkelstraten van de binnenstad (OSM-namen); een overspanning komt er alleen als er binnen `DENSITY_R` ≥ `DENSITY_MIN` winkels/horeca staan. */
export const KERST_STREETS = Object.freeze([
  'Herestraat', 'Oosterstraat', 'Folkingestraat', 'Zwanestraat', 'Oude Ebbingestraat', 'Oude Boteringestraat', 'Poelestraat',
  'Peperstraat', 'Kleine Peperstraat', 'Vismarkt', 'Brugstraat', 'Gelkingestraat', 'Guldenstraat', 'Steentilstraat', 'Pelsterstraat',
  'Waagstraat', 'Nieuwe Ebbingestraat', "Oude Kijk in 't Jatstraat", 'Gedempte Zuiderdiep', 'Kleine Rozenstraat', 'Nieuwstad', 'Zuiderdiep',
]);
export const SPAN_STEP = 9;             // m langs de straat tussen twee snoeren
export const SPAN_MIN_GAP = 4.5, SPAN_MAX_GAP = 16, SPAN_SCAN = 10;
export const SPAN_MIN_WALL = 6.2;       // gevels lager dan dit krijgen geen snoer
export const SPAN_MAX_ATTACH = 6.8, SPAN_MIN_ATTACH = 5.6; // ophanghoogte boven de grond (m)
export const CLEARANCE = 4.5;           // doorrijhoogte: het laagste punt blijft hier minstens boven de rijbaan
export const DENSITY_R = 30, DENSITY_MIN = 2;
export const MARKT = { x: 80, z: 72, r: 42 }; // Winterstad (kerstmarkt) blijft met rust
export const BULB_STEP = 0.7;           // m tussen lampjes langs het snoer
export const BULB_PALETTE = Object.freeze(['#ff3b30', '#ffb020', '#3ddc6b', '#3b9bff', '#ffffff', '#ff6fb5']);
export const BULB_WARM = Object.freeze(['#ffd89a', '#ffc470', '#ffe3b8']);

/** Gebouw waarvan het footprint (x, z) bevat (eerste treffer) of null. */
export function buildingAt(index, x, z) {
  const list = index.cells.get(`${Math.floor(x / index.cellSize)},${Math.floor(z / index.cellSize)}`) ?? [];
  for (const { b, box } of list) {
    if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
    if (pointInPolygon([x, z], b.footprint)) return b;
  }
  return null;
}

/** Afstand (m) vanaf (x, z) langs (dx, dz) tot de eerste gevel (stap 0,25 m + bisectie); `{d, b}` of null. */
export function rayToBuilding(index, x, z, dx, dz, max = SPAN_SCAN) {
  let d = 0.3;
  while (d <= max && !buildingAt(index, x + dx * d, z + dz * d)) d += 0.25;
  if (d > max) return null;
  let lo = d - 0.25, hi = d;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (buildingAt(index, x + dx * m, z + dz * m)) hi = m; else lo = m; }
  return { d: lo, b: buildingAt(index, x + dx * hi, z + dz * hi) };
}

/** Hoogte (m boven grond) van een punt op de doorhangende kabel: lineair tussen de ophangpunten min de doorhang (parabool ≈ kettinglijn). */
export const sagY = (yA, yB, sag, t) => yA + (yB - yA) * t - sag * 4 * t * (1 - t);

/** Punten [x, y, z] van een overspanning in n+1 stappen (y = absolute hoogte). */
export function spanPoints(span, n = 16) {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    out.push([span.a[0] + (span.b[0] - span.a[0]) * t, sagY(span.yA, span.yB, span.sag, t), span.a[1] + (span.b[1] - span.a[1]) * t]);
  }
  return out;
}

export const SPAN_STEP_QUIET = 15;      // m tussen snoeren in woonstraten (spaarzamer)
export const SPAN_MIN_DIST = 7.5, SPAN_MIN_DIST_QUIET = 13; // onderlinge afstand (m) tussen snoeren: winkelstraat / woonstraat
export const RICH_MIN = 3;              // ≥ zoveel winkels/horeca binnen DENSITY_R = uitbundige stijl (strikken + ster)
const STREET_SKIP = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'footway', 'path', 'steps', 'platform', 'cycleway', 'track']);

/**
 * Lichtsnoeren dwars over elke straat binnen de Diepenring (`streets` = null) of alleen de genoemde straten: loop elke weg af,
 * schiet loodrecht naar beide gevels, eis gap 4,5–16 m, gevels ≥ 6,2 m, laagste punt ≥ 4,5 m boven de rijbaan. Winkeldichtheid kiest
 * alleen de stijl: `rich` (≥ RICH_MIN winkels/horeca binnen 30 m: elke 9 m, strikken en ster) of `quiet` (elke ~15 m, kale slinger).
 * @returns {{id, street, a:[x,z], b:[x,z], cx, cz, gap, yA, yB, sag, len, style:'multi'|'warm', rich:boolean}[]}
 */
export function planSpans(city, { groundAt = () => 0, index = createFootprintIndex(city.buildings ?? []), streets = null } = {}) {
  const names = streets ? new Set(streets) : null;
  const shops = (city.buildings ?? []).filter((b) => (b.use === 'winkel' || b.use === 'horeca') && b.footprint?.length > 3).map((b) => centroid(b.footprint));
  const avoid = STREET_SPANDOEKEN.map((s) => [s.x, s.z]);
  const spans = [];
  const roads = (city.roads ?? []).filter((r) => r.points?.length > 1 && (names ? r.name && names.has(r.name) : !STREET_SKIP.has(r.kind))).sort((p, q) => p.id - q.id);
  for (const r of roads) {
    let carry = hash01(`kerst|${r.name}|${r.id}`) * SPAN_STEP * 0.6 + 3;
    for (let i = 0; i < r.points.length - 1; i++) {
      const p = r.points[i], q = r.points[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 1e-6) continue;
      const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, nx = -uz, nz = ux;
      let s = carry;
      while (s <= L) {
        const x = p[0] + ux * s, z = p[1] + uz * s;
        const span = names || inRingArea(x, z) === 'in' ? trySpan(x, z, nx, nz, r.name ?? r.kind ?? '', index, { shops, avoid, spans, groundAt, names }) : null;
        if (span) spans.push(span);
        s += span && !span.rich ? SPAN_STEP_QUIET : SPAN_STEP;
      }
      carry = s - L;
    }
  }
  spans.forEach((s, n) => { s.n = n; s.id = `kerstsnoer:${n}`; });
  return spans;
}

function trySpan(x, z, nx, nz, street, index, { shops, avoid, spans, groundAt, names }) {
  if (Math.hypot(x - MARKT.x, z - MARKT.z) < MARKT.r) return null;
  if (buildingAt(index, x, z)) return null; // het hartpunt hoort op straat te liggen
  const l = rayToBuilding(index, x, z, -nx, -nz), r = rayToBuilding(index, x, z, nx, nz);
  if (!l || !r) return null;
  const gap = l.d + r.d;
  if (gap < SPAN_MIN_GAP || gap > SPAN_MAX_GAP) return null;
  const hL = l.b.height ?? 0, hR = r.b.height ?? 0;
  if (hL < SPAN_MIN_WALL || hR < SPAN_MIN_WALL) return null;
  const cx = x + nx * (r.d - l.d) / 2, cz = z + nz * (r.d - l.d) / 2;
  if (!names && inRingArea(cx, cz) !== 'in') return null;
  if (spans.some((s) => Math.hypot(s.cx - cx, s.cz - cz) < SPAN_MIN_DIST)) return null;
  if (avoid.some(([ax, az]) => Math.hypot(ax - cx, az - cz) < 7)) return null;
  let near = 0;
  for (const c of shops) if (Math.abs(c[0] - cx) < DENSITY_R && Math.abs(c[1] - cz) < DENSITY_R && Math.hypot(c[0] - cx, c[1] - cz) < DENSITY_R && ++near >= RICH_MIN) break;
  if (names && near < DENSITY_MIN) return null; // expliciete straatlijst: oude winkeleis
  const rich = near >= RICH_MIN;
  // woonstraat: spaarzamer (grotere onderlinge afstand dan een rijke straat)
  if (!rich && spans.some((s) => Math.hypot(s.cx - cx, s.cz - cz) < SPAN_MIN_DIST_QUIET)) return null;
  // 3 cm vóór de gevel (ophangoog), niet erin
  const a = [x - nx * (l.d - 0.03), z - nz * (l.d - 0.03)], b = [x + nx * (r.d - 0.03), z + nz * (r.d - 0.03)];
  const h = Math.min(SPAN_MAX_ATTACH, Math.min(hL, hR) - 0.6);
  if (h < SPAN_MIN_ATTACH) return null;
  const sag = Math.min(0.85, Math.max(0.45, gap * 0.045));
  const yA = groundAt(a[0], a[1]) + h, yB = groundAt(b[0], b[1]) + h;
  // doorrijhoogte: nergens lager dan CLEARANCE boven de rijbaan
  for (let k = 0; k <= 16; k++) {
    const t = k / 16, px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t;
    if (sagY(yA, yB, sag, t) - groundAt(px, pz) < CLEARANCE) return null;
  }
  return { street, a, b, cx, cz, gap, yA, yB, sag, len: Math.hypot(b[0] - a[0], b[1] - a[1]), rich, style: hash01(`kerststijl|${street}`) < 0.6 ? 'multi' : 'warm' };
}

/** Lampjes langs een overspanning: [{x, y, z, color}], ~elke BULB_STEP m, 8 cm onder de draad. */
export function spanBulbs(span) {
  const n = Math.max(3, Math.round(span.len / BULB_STEP)), out = [];
  const pal = span.style === 'multi' ? BULB_PALETTE : BULB_WARM;
  for (let k = 1; k < n; k++) {
    const t = k / n;
    out.push({ x: span.a[0] + (span.b[0] - span.a[0]) * t, y: sagY(span.yA, span.yB, span.sag, t) - 0.1, z: span.a[1] + (span.b[1] - span.a[1]) * t, color: pal[(k + (span.n ?? 0)) % pal.length] });
  }
  return out;
}

// ---- kerstboompjes -------------------------------------------------------------------------------------------------
export const TREE_SHARE = 0.85, TREE_OFF = 0.58, TREE_BESIDE = 1.05, TREE_HALF = 0.24;
const WALKONLY = new Set(['pedestrian', 'footway', 'path', 'steps', 'platform']);

/**
 * Boompjes naast ~60% van de winkel/horeca-deuren in de binnenstad (hash op pand-id). De deur zit op 1/3 van de straatgevel;
 * een boompje staat weerszijden van de deur waar ruimte is (0,58 m uit de gevel, ster op de top). Niet op de rijbaan
 * (afstand tot hartlijn > halve breedte van een rijweg), niet in een ander pand.
 * @returns {{id, x, z, nx, nz, rot, height}[]}
 */
export function planTrees(city, { index = createFootprintIndex(city.buildings ?? []), share = TREE_SHARE } = {}) {
  const roadsAll = createRoadIndex(city.roads ?? []);
  const roadsVeh = createRoadIndex((city.roads ?? []).filter((r) => !WALKONLY.has(r.kind)));
  const list = (city.buildings ?? []).filter((b) => (b.use === 'winkel' || b.use === 'horeca') && !b.pand3d && b.footprint?.length > 3 && hash01(`kerstboom|${b.id}`) < share)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const out = [];
  for (const b of list) {
    const c = centroid(b.footprint);
    if (inRingArea(c[0], c[1]) !== 'in') continue;
    if (Math.hypot(c[0] - MARKT.x, c[1] - MARKT.z) < MARKT.r - 12) continue;
    const e = streetEdge(b.footprint, roadsAll);
    if (!e || e.length < 4.5) continue;
    const door = e.length / 3;
    const left = door - 0.9 - 0.5, right = e.length - 0.5 - (door + 0.9);
    const sides = [['r', door + TREE_BESIDE], ['l', door - TREE_BESIDE]].filter(([k]) => (k === 'r' ? right : left) >= 0.55);
    if (!sides.length) sides.push(right >= left ? ['l', door - TREE_BESIDE] : ['r', door + TREE_BESIDE]); // smalle pui: één boompje (kant met de meeste ruimte)
    // de eerste (grote) kant behoudt het oude gedrag; de tweede komt erbij waar het past
    if (right < left) sides.reverse();
    for (const [side, t] of sides) {
      if (t < 0.5 || t > e.length - 0.5) continue;
      const x = e.a[0] + e.u[0] * t + e.n[0] * TREE_OFF, z = e.a[1] + e.u[1] * t + e.n[1] * TREE_OFF;
      if (treeSquare(x, z).slice(0, 4).some((p) => insideOther(index, null, p))) continue; // geen hoek in een pand (ook niet het eigen pand)
      const seg = nearestRoadSegment(roadsVeh, x, z, 12);
      if (seg && seg.dist < (seg.width ?? 6) / 2 + 0.3) continue; // op/langs de rijbaan zonder stoep
      out.push({ id: `${b.id}${side}`, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, nx: e.n[0], nz: e.n[1], rot: hash01(`kerstrot|${b.id}${side}`) * Math.PI * 2, height: 1.8 + hash01(`kersth|${b.id}${side}`) * 0.4 });
    }
  }
  return out;
}

// ---- lichtsnoeren langs puien --------------------------------------------------------------------------------------
export const PUI_Y = 3.15, PUI_OUT = 0.1, PUI_STEP = 0.45;

/**
 * Lichtpuntjes langs de bovenkant van winkel-/horecapuien binnen de Diepenring: langs de straatgevel (streetEdge) op ~3,15 m
 * (of de gevelhoogte − 0,3 als het pand lager is), 10 cm voor de gevel, om de 0,55 m. Alleen panden met `use` winkel/horeca.
 * @returns {{x, y, z, color}[]} y = hoogte boven de grond (nog zonder groundAt)
 */
export function planPuiLights(city, { index = createFootprintIndex(city.buildings ?? []) } = {}) {
  const roadsAll = createRoadIndex(city.roads ?? []);
  const out = [];
  const list = (city.buildings ?? []).filter((b) => (b.use === 'winkel' || b.use === 'horeca') && b.footprint?.length > 3).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  for (const b of list) {
    const c = centroid(b.footprint);
    if (inRingArea(c[0], c[1]) !== 'in') continue;
    if (Math.hypot(c[0] - MARKT.x, c[1] - MARKT.z) < MARKT.r - 12) continue;
    const e = streetEdge(b.footprint, roadsAll);
    if (!e || e.length < 3) continue;
    const y = Math.min(PUI_Y, (b.height ?? PUI_Y + 0.3) - 0.3);
    if (y < 2.4) continue;
    const warm = hash01(`puistijl|${b.id}`) < 0.5;
    const pal = warm ? BULB_WARM : BULB_PALETTE;
    const n = Math.max(2, Math.floor((e.length - 0.4) / PUI_STEP));
    for (let k = 0; k <= n; k++) {
      const t = 0.2 + (e.length - 0.4) * (k / n);
      const x = Math.round((e.a[0] + e.u[0] * t + e.n[0] * PUI_OUT) * 100) / 100, z = Math.round((e.a[1] + e.u[1] * t + e.n[1] * PUI_OUT) * 100) / 100;
      if (buildingAt(index, x, z)) continue;
      out.push({ x, y: y - 0.04 * Math.sin(k * 1.3), z, color: pal[k % pal.length], id: b.id });
    }
  }
  return out;
}

// ---- kransen aan lantaarnpalen -------------------------------------------------------------------------------------
export const WREATH_Y = 2.55, WREATH_R = 0.27, WREATH_NEAR = 16;

/**
 * Kransen aan lantaarns in de binnenstad: palen binnen de Diepenring die ≤ 16 m van een straat staan (geen hoofdwegen/voetpaden).
 * `lamps` = props.lampSites (zelfde indexen als lamps.breakLamp). Krans hangt aan de straatkant, vlak langs de straatrichting.
 * @returns {{lamp:number, x, z, dx, dz}[]}  (dx, dz) = eenheidsvector langs de straat (vlak van de krans); x/z = middelpunt van de krans
 */
export function planWreaths(lamps, city, { streets = null } = {}) {
  const names = streets ? new Set(streets) : null;
  const index = createRoadIndex((city.roads ?? []).filter((r) => (names ? names.has(r.name) : !STREET_SKIP.has(r.kind))));
  const out = [];
  lamps.forEach((l, i) => {
    if (inRingArea(l.x, l.z) !== 'in') return;
    const seg = nearestRoadSegment(index, l.x, l.z, WREATH_NEAR);
    if (!seg) return;
    const dx = seg.b[0] - seg.a[0], dz = seg.b[1] - seg.a[1], len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
    // kant van de weg: richting van paal naar het dichtstbijzijnde wegpunt
    let px = seg.point[0] - l.x, pz = seg.point[1] - l.z; const pl = Math.hypot(px, pz) || 1; px /= pl; pz /= pl;
    out.push({ lamp: i, x: l.x + px * (WREATH_R + 0.1), z: l.z + pz * (WREATH_R + 0.1), dx: ux, dz: uz });
  });
  return out;
}

/** Botsvlak van een boompje (vierkant, gesloten ring). */
export function treeSquare(x, z, h = TREE_HALF) {
  return [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h], [x - h, z - h]];
}

// ---- grote kerstbomen op pleinen -----------------------------------------------------------------------------------
/** Grote bomen (10–14 m) op open pleinen; de Grote Markt blijft bij de kerstmarkt (Winterstad). x/z uit het hart van de plein-wegen, vrije plek gecontroleerd. */
export const PLEIN_TREES = Object.freeze([
  { name: 'Vismarkt', x: -76.4, z: 225.3, height: 12 },
  { name: 'Akerkhof', x: -259.2, z: 301.8, height: 13 },
  { name: 'Waagplein', x: -15.2, z: 91.6, height: 11 },
]);
export const PLEIN_TREE_RADIUS = 0.8;
