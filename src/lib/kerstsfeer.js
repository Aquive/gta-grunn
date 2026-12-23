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
export const SPAN_STEP = 15;            // m langs de straat tussen twee snoeren
export const SPAN_MIN_GAP = 4.5, SPAN_MAX_GAP = 16, SPAN_SCAN = 10;
export const SPAN_MIN_WALL = 6.2;       // gevels lager dan dit krijgen geen snoer
export const SPAN_MAX_ATTACH = 6.8, SPAN_MIN_ATTACH = 5.6; // ophanghoogte boven de grond (m)
export const CLEARANCE = 4.5;           // doorrijhoogte: het laagste punt blijft hier minstens boven de rijbaan
export const DENSITY_R = 30, DENSITY_MIN = 2;
export const MARKT = { x: 80, z: 72, r: 42 }; // Winterstad (kerstmarkt) blijft met rust
export const BULB_STEP = 0.8;           // m tussen lampjes langs het snoer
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

/**
 * Lichtsnoeren dwars over de winkelstraten: loop elke weg met een naam uit KERST_STREETS af (elke SPAN_STEP m), schiet
 * loodrecht naar beide gevels, eis gap 4,5–16 m, gevels ≥ 6,2 m, winkeldichtheid, laagste punt ≥ 4,5 m boven de rijbaan.
 * @returns {{id, street, a:[x,z], b:[x,z], cx, cz, gap, yA, yB, sag, len, style:'multi'|'warm'}[]}
 */
export function planSpans(city, { groundAt = () => 0, index = createFootprintIndex(city.buildings ?? []), streets = KERST_STREETS } = {}) {
  const names = new Set(streets);
  const shops = (city.buildings ?? []).filter((b) => (b.use === 'winkel' || b.use === 'horeca') && b.footprint?.length > 3).map((b) => centroid(b.footprint));
  const avoid = STREET_SPANDOEKEN.map((s) => [s.x, s.z]);
  const spans = [];
  const roads = (city.roads ?? []).filter((r) => r.name && names.has(r.name) && r.points?.length > 1).sort((p, q) => p.id - q.id);
  for (const r of roads) {
    let carry = hash01(`kerst|${r.name}|${r.id}`) * SPAN_STEP * 0.6 + 3;
    for (let i = 0; i < r.points.length - 1; i++) {
      const p = r.points[i], q = r.points[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 1e-6) continue;
      const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, nx = -uz, nz = ux;
      for (let s = carry; s <= L; s += SPAN_STEP) {
        carry = s + SPAN_STEP;
        const x = p[0] + ux * s, z = p[1] + uz * s;
        const span = trySpan(x, z, nx, nz, r.name, index, { shops, avoid, spans, groundAt });
        if (span) spans.push(span);
      }
      carry -= L;
    }
  }
  spans.forEach((s, n) => { s.n = n; s.id = `kerstsnoer:${n}`; });
  return spans;
}

function trySpan(x, z, nx, nz, street, index, { shops, avoid, spans, groundAt }) {
  if (Math.hypot(x - MARKT.x, z - MARKT.z) < MARKT.r) return null;
  if (buildingAt(index, x, z)) return null; // het hartpunt hoort op straat te liggen
  const l = rayToBuilding(index, x, z, -nx, -nz), r = rayToBuilding(index, x, z, nx, nz);
  if (!l || !r) return null;
  const gap = l.d + r.d;
  if (gap < SPAN_MIN_GAP || gap > SPAN_MAX_GAP) return null;
  const hL = l.b.height ?? 0, hR = r.b.height ?? 0;
  if (hL < SPAN_MIN_WALL || hR < SPAN_MIN_WALL) return null;
  const cx = x + nx * (r.d - l.d) / 2, cz = z + nz * (r.d - l.d) / 2;
  if (spans.some((s) => Math.hypot(s.cx - cx, s.cz - cz) < 11)) return null;
  if (avoid.some(([ax, az]) => Math.hypot(ax - cx, az - cz) < 7)) return null;
  let near = 0;
  for (const c of shops) if (Math.abs(c[0] - cx) < DENSITY_R && Math.abs(c[1] - cz) < DENSITY_R && Math.hypot(c[0] - cx, c[1] - cz) < DENSITY_R && ++near >= DENSITY_MIN) break;
  if (near < DENSITY_MIN) return null;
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
  return { street, a, b, cx, cz, gap, yA, yB, sag, len: Math.hypot(b[0] - a[0], b[1] - a[1]), style: hash01(`kerststijl|${street}`) < 0.6 ? 'multi' : 'warm' };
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
export const TREE_SHARE = 1 / 3, TREE_OFF = 0.58, TREE_BESIDE = 1.05, TREE_HALF = 0.24;
const WALKONLY = new Set(['pedestrian', 'footway', 'path', 'steps', 'platform']);

/**
 * Boompjes naast ~1 op 3 winkel/horeca-deuren in de binnenstad (hash op pand-id). De deur zit op 1/3 van de straatgevel;
 * het boompje staat aan de kant met de minste ruimte (de raamposter neemt de grote kant), 0,58 m uit de gevel.
 * Niet op de rijbaan (afstand tot hartlijn > halve breedte van een rijweg), niet in een ander pand.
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
    const t = right >= left ? door - TREE_BESIDE : door + TREE_BESIDE;
    if (t < 0.5 || t > e.length - 0.5) continue;
    const x = e.a[0] + e.u[0] * t + e.n[0] * TREE_OFF, z = e.a[1] + e.u[1] * t + e.n[1] * TREE_OFF;
    if (treeSquare(x, z).slice(0, 4).some((p) => insideOther(index, null, p))) continue; // geen hoek in een pand (ook niet het eigen pand)
    const seg = nearestRoadSegment(roadsVeh, x, z, 12);
    if (seg && seg.dist < (seg.width ?? 6) / 2 + 0.3) continue; // op/langs de rijbaan zonder stoep
    out.push({ id: b.id, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, nx: e.n[0], nz: e.n[1], rot: hash01(`kerstrot|${b.id}`) * Math.PI * 2, height: 1.25 + hash01(`kersth|${b.id}`) * 0.5 });
  }
  return out;
}

// ---- kransen aan lantaarnpalen -------------------------------------------------------------------------------------
export const WREATH_Y = 2.55, WREATH_R = 0.27, WREATH_NEAR = 16;

/**
 * Kransen aan lantaarns in de binnenstad: palen binnen de Diepenring die ≤ 16 m van een winkelstraat uit KERST_STREETS staan.
 * `lamps` = props.lampSites (zelfde indexen als lamps.breakLamp). Krans hangt aan de straatkant, vlak langs de straatrichting.
 * @returns {{lamp:number, x, z, dx, dz}[]}  (dx, dz) = eenheidsvector langs de straat (vlak van de krans); x/z = middelpunt van de krans
 */
export function planWreaths(lamps, city, { streets = KERST_STREETS } = {}) {
  const names = new Set(streets);
  const index = createRoadIndex((city.roads ?? []).filter((r) => names.has(r.name)));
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
