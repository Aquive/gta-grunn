/**
 * NDW-verkeersborden → props voor city.json. Pure logica (geen three); tekenen staat in rvvDraw.js, het mesh in
 * src/verkeersborden.js. Bron: `npm run fetch:verkeersborden` (.cache/verkeersborden/borden.json, rijen uit scripts/fetch-verkeersborden.mjs).
 *
 * Prop: { kind:'bord', x, z, p: [[tegelsleutel, rot, ...onderbordsleutels], ...] }
 *   tegelsleutel  `CODE[:param][/zone]`, bv. 'C02', 'A01:30/B' (zonebord 30), 'H01:Groningen' (zie plateKey)
 *   rot           draaiing om y (rad) van het voorvlak; -kijkrichting, zie faceRot
 *   onderbord     'tekst|iconen' (iconen: f = fietsen, b = bromfietsen), bv. 'uitgezonderd|f'
 * Kijkrichting: NDW `bearing` is de rijrichting van de weggebruiker die het bord ziet (C2 "inrijden verboden" ligt ~180° tegen de
 * toegestane eenrichting in, C3 "eenrichting" erlangs; gemeten op de OSM-eenrichtingswegen). De meeste borden hebben maar 4 kompas-
 * waarden: die worden op de wegrichting ernaast gesnapt.
 */
import { rdToWgs } from './rdToWgs.js';
import { distToSegment } from './polygon.js';
import { filterTrees } from './trees.js';

/** Een NDW-punt telt pas als "op de rijbaan" als het meer dan dit (m) binnen de nominale wegrand ligt (zoals gemeente-objecten). */
export const ROAD_MARGIN = 2.5;
/** Borden binnen deze afstand (m) staan op dezelfde paal. */
export const POLE_RADIUS = 0.9;
/** Een OSM-verkeersbord binnen deze afstand (m) van een NDW-paal is dezelfde paal. */
export const OSM_DEDUP_RADIUS = 8;
/** Maximale hoogte (m) van één stapel bord + onderborden op een paal. */
export const MAX_STACK_H = 2.1;
/** Meer platen dan in één kolom passen komen in kolommen naast elkaar (max. MAX_COLS, tussenruimte COL_GAP m). */
export const MAX_COLS = 3, COL_GAP = 0.04;
/** Wegrichting wordt gebruikt tot deze afstand (m) en hoek (rad) tussen kompaswaarde en wegrichting. */
export const SNAP_DIST = 15;
export const SNAP_ANGLE = 55 * Math.PI / 180;
/** Afstand (m) waarbinnen een weg met oneway:bicycle=no bij een bord hoort. */
export const BIKE_CONTRA_DIST = 12;

const SPEEDS = new Set([5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 120, 130]);
const REGEX_TOKENS = { fietser: 'f', bromfietser: 'b' };

// ---- tegelsleutels ------------------------------------------------------------------------------------------------

/** Codes met een vaste tegel (zonder parameter). 'C09' enz. zijn de getrimde RVV-codes ('C9' → 'C09'). */
const FIXED = new Set(['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'C01', 'C02', 'C03', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16',
  'D01', 'D04', 'E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'E07', 'E08', 'E09', 'E10', 'E11', 'E12', 'E13', 'F01', 'F02', 'F05', 'F06', 'F07', 'F08',
  'G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G11', 'G12', 'G12E', 'G13', 'G14', 'L02', 'L08', 'D03', 'F03', 'F04', 'J24', ...Array.from({ length: 39 }, (_, i) => `J${String(i + 1).padStart(2, '0')}`)]);
/** Codes die ook als zonebord (/B begin of herhaling, /E einde) voorkomen. */
export const ZONE_CODES = new Set(['E01', 'E02', 'E03', 'E09', 'G07', 'C01', 'C07']);

/** 'C2' → 'C02', 'G12a' → 'G12', 'G12b' → 'G12E'; null als de code leeg of onbekend is. */
export function normalizeCode(code) {
  const m = /^([A-Z])(\d{1,2})([a-z]?)$/.exec(String(code ?? '').trim());
  if (!m) return null;
  const base = `${m[1]}${m[2].padStart(2, '0')}`;
  if (base === 'G12') return m[3] === 'b' ? 'G12E' : 'G12';
  return base;
}

/**
 * Tegelsleutel van een NDW-rij ({code, black, zone}) of null als we dat bord niet tekenen.
 * Zone: ZB/ZH/ZO = zonebord, ZE = einde zone; alleen waar de vorm bestaat (ZONE_CODES, A01/A02 apart).
 */
export function plateKey(row) {
  const code = normalizeCode(row.code);
  if (!code) return null;
  const zone = row.zone === 'ZE' ? 'E' : row.zone ? 'B' : '';
  const black = row.black == null ? '' : String(row.black).trim();
  const num = Number(black.replace(',', '.'));
  if (code === 'A01') return Number.isFinite(num) && SPEEDS.has(num) ? (zone === 'E' ? `A02:${num}` : zone ? `A01:${num}/B` : `A01:${num}`) : null;
  if (code === 'A02') return Number.isFinite(num) && SPEEDS.has(num) ? `A02:${num}` : null;
  if (code === 'A04') return Number.isFinite(num) && SPEEDS.has(num) ? `A04:${num}` : null;
  if (code === 'C04' || code === 'D05' || code === 'D06') return /^[LR]$/.test(black) ? `${code}:${black}` : null;
  if (code === 'C17' || code === 'C18' || code === 'C19') return Number.isFinite(num) && num > 0 && num <= 30 ? `${code}:${num}` : null;
  if (code === 'C20' || code === 'C21') return Number.isFinite(num) && num > 0 && num <= 100 ? `${code}:${num}` : null;
  if (code === 'D02') return /^[LR]O$/.test(black) ? `D02:${black}` : 'D02:RO';
  if (code === 'H01' || code === 'H02') return black && black.length <= 40 ? `${code}:${black}` : null;
  if (!FIXED.has(code)) return null;
  if (zone && ZONE_CODES.has(code)) return `${code}/${zone}`;
  return code;
}

/** Sleutel → { code, param, zone }. */
export function parseKey(key) {
  const [head, zone = ''] = key.split('/');
  const i = head.indexOf(':');
  return { code: i < 0 ? head : head.slice(0, i), param: i < 0 ? '' : head.slice(i + 1), zone };
}

// ---- onderborden --------------------------------------------------------------------------------------------------

/** Hoofdletterwoorden ("UITGEZONDERD taxi", "SCHOOL") → kleine letters; gewone tekst blijft zoals getypt. */
function tidy(text) {
  const letters = text.replace(/[^A-Za-zÀ-ÿ]/g, '');
  const upper = letters.replace(/[^A-ZÀ-Ý]/g, '').length;
  if (/^uitgezonderd/i.test(text)) return text.toLowerCase();
  return letters.length > 3 && upper / letters.length > 0.55 ? text.toLowerCase() : text;
}

/**
 * NDW-onderbord {type, text} → 'tekst|iconen' of null (pictogram-onderbord zonder tekst: het pictogram zit alleen in de foto,
 * niet in de data). "uitgezonderd" zonder object krijgt het fietspictogram als er een fietsdoorsteek is (bikeOk).
 */
export function subKey(sub, bikeOk = false) {
  let text = String(sub?.text ?? '').replace(/\s+/g, ' ').trim();
  let icons = '';
  text = text.replace(/\[\[(\w+)\]\]/g, (_, w) => { icons += REGEX_TOKENS[w.toLowerCase()] ?? ''; return ''; }).replace(/\s+/g, ' ').trim();
  if (/^(onleesbaar|onbekend)$/i.test(text)) return null;
  if (!text && !icons) return null;
  if (/^uitgezonderd$/i.test(text) && !icons && bikeOk) icons = 'f';
  if (text.length > 90) return null;
  return `${tidy(text)}|${icons}`;
}

// ---- kijkrichting -------------------------------------------------------------------------------------------------

const TAU = Math.PI * 2;
const wrap = (a) => ((a % TAU) + TAU + Math.PI) % TAU - Math.PI;

/** Draaiing om y van het voorvlak voor een weggebruiker die in kompasrichting `bearingDeg` rijdt (0 = noord, +z = zuid). */
export const faceRot = (bearingDeg) => Math.round(wrap(-bearingDeg * Math.PI / 180) * 100) / 100;

/** Kompasrichting (graden) van een lokaal richtingsvector (dx = oost, dz = zuid). */
export const compassOf = (dx, dz) => ((Math.atan2(dx, -dz) * 180 / Math.PI) % 360 + 360) % 360;

/**
 * Kompaswaarden van 4 richtingen (0/90/180/270 met een enkele zijde N/O/Z/W) zijn afgerond: snap ze naar de wegrichting ernaast
 * (voor- of achterwaarts, ≤ SNAP_ANGLE). `roadDir(x, z)` → kompashoek (0..360) van de dichtstbijzijnde weg of null.
 */
export function viewBearing(row, roadDir) {
  const b = row.bearing;
  if (!Number.isFinite(b)) return null;
  const rounded = b % 90 === 0 && /^[NOZW]$/.test(row.side ?? '');
  if (!rounded || !roadDir) return b;
  const r = roadDir(row.x, row.z);
  if (r == null) return b;
  for (const cand of [r, (r + 180) % 360]) {
    const d = Math.abs(wrap((cand - b) * Math.PI / 180));
    if (d <= SNAP_ANGLE) return cand;
  }
  return b;
}

/** Codes die in de praktijk rechts van de rijrichting staan voor wie ze bedoelen (geen parkeer-/afslagborden die ook links kunnen staan). */
const RIGHT_SIDE = new Set(['A01', 'A02', 'A04', 'B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'C01', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'H01', 'H02']);
/** Het bord moet naar het aankomende verkeer kijken en rechts van de weg staan: staat het op een tweerichtingsweg duidelijk links van de bedoelde rijrichting, dan is die richting omgekeerd. */
export const SIDE_MIN = 1.0, SIDE_MAX = 9;

/**
 * Moet de kijkrichting 180° gedraaid worden? Alleen op een tweerichtingsweg (`line` = {a,b,oneway}) met de weg ongeveer parallel aan
 * de rijrichting (≤ 35°), het bord tussen SIDE_MIN en SIDE_MAX m naast de as en links van de rijrichting `bearingDeg`.
 */
export function shouldFlip(code, bearingDeg, x, z, line) {
  if (!line || line.oneway || !RIGHT_SIDE.has(code) || !Number.isFinite(bearingDeg)) return false;
  const [ax, az] = line.a, [bx, bz] = line.b;
  const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
  if (!len2) return false;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
  const ox = x - (ax + t * dx), oz = z - (az + t * dz);
  const b = bearingDeg * Math.PI / 180;
  const lateral = ox * Math.cos(b) + oz * Math.sin(b); // > 0 = rechts van de rijrichting (+x oost, +z zuid)
  const along = Math.abs(wrap((compassOf(dx, dz) - bearingDeg) * Math.PI / 180));
  const par = Math.min(along, Math.PI - along) <= 35 * Math.PI / 180;
  return par && lateral < -SIDE_MIN && lateral > -SIDE_MAX;
}

// ---- paal-indeling ------------------------------------------------------------------------------------------------

/** Rijen (met x,z) binnen `radius` m van elkaar → groepen (union-find over een raster). */
export function groupByPole(rows, radius = POLE_RADIUS) {
  const parent = rows.map((_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const cells = new Map();
  const cell = (v) => Math.floor(v / radius);
  rows.forEach((r, i) => {
    const cx = cell(r.x), cz = cell(r.z);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const j of cells.get((cx + dx) + ',' + (cz + dz)) ?? []) {
        if (Math.hypot(rows[j].x - r.x, rows[j].z - r.z) <= radius) parent[find(i)] = find(j);
      }
    }
    const k = cx + ',' + cz;
    (cells.get(k) ?? cells.set(k, []).get(k)).push(i);
  });
  const groups = new Map();
  rows.forEach((r, i) => { const f = find(i); (groups.get(f) ?? groups.set(f, []).get(f)).push(r); });
  return [...groups.values()];
}

/** Grofweg volgorde in een stapel: verbod/gebod boven, zone- en parkeerborden eronder. */
const ORDER = 'ABCDFGHJLE';

/**
 * Eén paal uit een groep rijen {x, z, key, rot, subs[]}: plaat per rij (zelfde plaat + rot + onderborden maar één keer),
 * gesorteerd per kijkrichting zodat borden op één paal samen een stapel vormen.
 * @returns {{kind:'bord', x:number, z:number, p:Array}}
 */
export function poleFromRows(rows) {
  const x = Math.round(rows.reduce((a, r) => a + r.x, 0) / rows.length * 10) / 10 + 0;
  const z = Math.round(rows.reduce((a, r) => a + r.z, 0) / rows.length * 10) / 10 + 0;
  const seen = new Set(), p = [];
  for (const r of [...rows].sort((a, b) => a.rot - b.rot || ORDER.indexOf(a.key[0]) - ORDER.indexOf(b.key[0]) || a.key.localeCompare(b.key))) {
    const id = `${r.key}|${r.rot}|${r.subs.join('~')}`;
    if (seen.has(id)) continue;
    seen.add(id);
    p.push([r.key, r.rot, ...r.subs.slice(0, 2)]);
  }
  return { kind: 'bord', x, z, p };
}

/** Platen die dezelfde kijkrichting hebben (binnen ~0,5 rad) staan in één stapel; geeft groepen platen terug. */
export function stacksOf(plates) {
  const stacks = [];
  for (const pl of plates) {
    const s = stacks.find((st) => Math.abs(wrap(st[0][1] - pl[1])) < 0.5);
    if (s) s.push(pl); else stacks.push([pl]);
  }
  return stacks;
}

// ---- omzetten van NDW-rijen naar props ----------------------------------------------------------------------------

/**
 * Ruwe rij uit het cachebestand (scripts/fetch-verkeersborden.mjs) → { x, z, key, rot-bron ... } of null.
 * `project(lat, lon)` → {x, z}; `accept(x, z)` = in het speelgebied.
 */
export function signFromRow(row, project, accept = () => true) {
  const key = plateKey(row);
  if (!key) return null;
  const w = rdToWgs(row.x, row.y);
  const p = project(w.lat, w.lon);
  const x = Math.round(p.x * 10) / 10 + 0, z = Math.round(p.z * 10) / 10 + 0;
  if (!accept(x, z)) return null;
  return { x, z, key, bearing: row.bearing, side: row.side, sub: row.sub ?? [] };
}

/** Rasterindex van lijnstukken [[x1,z1,x2,z2]...] voor "dichtstbijzijnde"-vragen. */
export function createLineIndex(lines, cell = 40) {
  const grid = new Map();
  const add = (k, l) => (grid.get(k) ?? grid.set(k, []).get(k)).push(l);
  for (const l of lines) {
    const x0 = Math.floor(Math.min(l.a[0], l.b[0]) / cell), x1 = Math.floor(Math.max(l.a[0], l.b[0]) / cell);
    const z0 = Math.floor(Math.min(l.a[1], l.b[1]) / cell), z1 = Math.floor(Math.max(l.a[1], l.b[1]) / cell);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) add(cx + ',' + cz, l);
  }
  /** Dichtstbijzijnde lijn binnen maxD of null. */
  return (x, z, maxD) => {
    let best = null;
    const r = Math.ceil(maxD / cell);
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      for (const l of grid.get((Math.floor(x / cell) + dx) + ',' + (Math.floor(z / cell) + dz)) ?? []) {
        const d = distToSegment([x, z], l.a, l.b);
        if (d <= maxD && (!best || d < best.d)) best = { d, line: l };
      }
    }
    return best?.line ?? null;
  };
}

const lineSegments = (roads) => roads.flatMap((r) => r.points.slice(1).map((p, i) => ({ a: r.points[i], b: p, oneway: !!r.oneway })));

/**
 * @param {object[]} rows rijen uit het cachebestand
 * @param {{props: object[], roads: object[], buildings: object[], water: object[]}} city
 * @param {(lat:number, lon:number)=>{x:number,z:number}} project
 * @param {(x:number,z:number)=>boolean} accept speelgebied
 * @param {Array<{a:number[], b:number[]}>} bikeContra lijnstukken van eenrichtingswegen waar fietsers tegen de richting in mogen
 * @returns {{props: object[], stats: object}} city.props met de borden erin
 */
export function buildVerkeersborden(rows, city, project, accept, bikeContra = []) {
  const stats = { rows: rows.length, kept: 0, dropped: { code: 0, area: 0, region: 0 }, poles: 0, plates: 0, byKey: {}, osmDropped: 0, bikeSubs: 0, flipped: 0 };
  const conv = [];
  for (const r of rows) {
    const key = plateKey(r);
    if (!key) { stats.dropped.code++; continue; }
    const s = signFromRow(r, project, accept);
    if (!s) { stats.dropped.area++; continue; }
    conv.push(s);
  }
  const roadIdx = createLineIndex(lineSegments((city.roads ?? []).filter((r) => (r.group ?? 'road') === 'road')));
  const roadDir = (x, z) => { const l = roadIdx(x, z, SNAP_DIST); return l ? compassOf(l.b[0] - l.a[0], l.b[1] - l.a[1]) : null; };
  const bikeIdx = createLineIndex(bikeContra.map((l) => ({ a: l.a, b: l.b })));
  const prepared = conv.map((s) => {
    const bikeOk = !!bikeIdx(s.x, s.z, BIKE_CONTRA_DIST);
    const subs = s.sub.map((t) => subKey(t, bikeOk)).filter(Boolean);
    // Geen (bruikbaar) onderbord maar OSM zegt fietsers uitgezonderd: onderbord toevoegen bij inrijden verboden / eenrichting
    if (!subs.length && bikeOk && /^C0[23]/.test(s.key)) { subs.push('uitgezonderd|f'); stats.bikeSubs++; }
    else if (subs.some((k) => k.endsWith('|f'))) stats.bikeSubs++;
    let b = viewBearing(s, roadDir);
    if (b != null && shouldFlip(parseKey(s.key).code, b, s.x, s.z, roadIdx(s.x, s.z, SNAP_DIST))) { b = (b + 180) % 360; stats.flipped++; }
    return { x: s.x, z: s.z, key: s.key, rot: b == null ? 0 : faceRot(b), subs: [...new Set(subs)] };
  });
  const poles = groupByPole(prepared).map(poleFromRows);
  // Niet in gebouwen/water/op de rijbaan (de NDW-punten zijn exact, de OSM-wegbreedte een schatting)
  const { kept, removed } = filterTrees(poles, { roads: city.roads, buildings: city.buildings, water: city.water, minSpacing: 0, roadMargin: ROAD_MARGIN });
  stats.dropped.region = removed.building + removed.water + removed.road + removed.keepout;
  stats.removed = removed;
  stats.poles = kept.length;
  for (const p of kept) for (const pl of p.p) { stats.plates++; stats.byKey[pl[0]] = (stats.byKey[pl[0]] ?? 0) + 1; }
  stats.kept = stats.plates;
  // Generieke OSM-verkeersborden vervallen waar een NDW-paal staat (de NDW-paal heeft het echte bord)
  const idx = createLineIndex(kept.map((p) => ({ a: [p.x, p.z], b: [p.x, p.z] })));
  const osm = [];
  for (const q of city.props) {
    if (q.kind === 'sign' && idx(q.x, q.z, OSM_DEDUP_RADIUS)) stats.osmDropped++;
    else if (q.kind !== 'bord') osm.push(q);
  }
  return { props: [...osm, ...kept], stats };
}

/** Lijnstukken van eenrichtingswegen waar fietsers tegen de richting in mogen (OSM oneway:bicycle=no / cycleway=opposite*). */
export function bikeContraLines(ways, nodes, project) {
  const out = [];
  for (const w of ways) {
    const t = w.tags ?? {};
    if (!t.highway) continue;
    const oneway = t.oneway === 'yes' || t.oneway === '1' || t.oneway === 'true' || t.oneway === '-1';
    if (!oneway) continue;
    const contra = t['oneway:bicycle'] === 'no' || /^opposite/.test(t.cycleway ?? '') || /^opposite/.test(t['cycleway:left'] ?? '') || /^opposite/.test(t['cycleway:right'] ?? '');
    if (!contra) continue;
    const pts = (w.nodeIds ?? []).map((id) => nodes.get(id)).filter(Boolean).map((n) => { const p = project(n.lat, n.lon); return [p.x, p.z]; });
    for (let i = 1; i < pts.length; i++) out.push({ a: pts[i - 1], b: pts[i] });
  }
  return out;
}
