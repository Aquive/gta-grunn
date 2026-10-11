/**
 * Boerderijen en schuren buiten de bebouwde kom (Hoendiep richting Hoogkerk): herkenning en uiterlijk.
 *
 * Herkenning (puur, deterministisch, geen Math.random) uit wat city.json per pand heeft:
 *  - OSM-soort (`kind`: 'farm' = building=farm/farmhouse, 'barn' = barn/farm_auxiliary/cowshed/stable/sty/agricultural),
 *  - BAG-gebruik: bijgebouwen van een boerderij hebben geen woonfunctie (`use` 'overig' of onbekend; stallen zonder
 *    verblijfsobject hebben helemaal geen gebruiksdoel),
 *  - grote footprint met laag volume (≥ 150 m², ≤ ~10 m hoog),
 *  - ligging: weinig andere panden in 90 m (de bebouwde kom en bedrijventerreinen vallen daardoor af).
 * Rollen: 'schuur' (oude Groninger schuur / stal), 'loods' (moderne stal, damwand/golfplaat), 'voorhuis'
 * (woonhuis van het erf: het grootste woonpand binnen 55 m van een schuur/loods).
 * Het uiterlijk loopt via de bestaande gevel- en dakpipeline (materials.js: facadeOf/roofHex; facadegen.js: blinde muren,
 * witte kozijnen), dus zonder extra meshes of draw calls.
 */
import { centroid } from './polygon.js';

export const FARM_ROLES = ['voorhuis', 'schuur', 'loods'];

const OUTBUILDING_KINDS = new Set(['barn']);
const FARMHOUSE_KINDS = new Set(['farm']);

export const FARM = {
  radius: 90,          // m: omgeving voor de dichtheidstest
  maxNeighbours: 7,    // meer panden dan dit binnen `radius` = dorp/stad, geen erf
  minShedArea: 240,    // m² (kleiner: alleen als OSM het als schuur taggt of naast een voorhuis)
  maxShedArea: 2600,   // groter = bedrijfshal, geen boerenschuur
  maxShedHeight: 10.5, // m
  houseRadius: 55,     // m: voorhuis hoort binnen zoveel meter van een schuur
  houseArea: [70, 420],
  bigHouseArea: 280,   // m²: een los, groot woonpand buiten de kom = kop-hals-romp/boerderij
  bigHouseHeight: 8.5, // m
  bigHouseUntil: 1945, // bouwjaar
  outbuildingArea: 50, // m²: bijgebouw bij een voorhuis
  outbuildingRadius: 45,
  modernFrom: 1960,    // bouwjaar vanaf wanneer een schuur 'loods' (damwand/golfplaat) is
};

export function footprintArea(fp) {
  let a = 0;
  for (let i = 0; i < fp.length - 1; i++) a += fp[i][0] * fp[i + 1][1] - fp[i + 1][0] * fp[i][1];
  return Math.abs(a) / 2;
}

/** FNV-1a op (id, salt) → [0, 1). */
export function hash01(id, salt = 0) {
  let h = 2166136261 ^ Math.imul(salt + 1, 0x9e3779b1);
  for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function pick(list, u) { return list[Math.min(list.length - 1, Math.floor(u * list.length))]; }
function pickWeighted(entries, u) {
  const total = entries.reduce((s, e) => s + e[1], 0);
  let acc = 0;
  for (const [v, w] of entries) { acc += w / total; if (u < acc) return v; }
  return entries[entries.length - 1][0];
}

/** Is dit pand een bijgebouw (schuur/stal) van een erf? Niet-woon, groot en laag; `rural` = dun bebouwd. */
export function isShedLike(b, area) {
  if (b.landmark || b.monument) return false;
  if (b.kind === 'church' || b.kind === 'warehouse') return false;
  if (b.use === 'wonen' || b.use === 'winkel' || b.use === 'horeca' || b.use === 'kantoor') return false;
  if (!(b.height <= FARM.maxShedHeight)) return false;
  const minArea = OUTBUILDING_KINDS.has(b.kind) ? 60 : FARM.minShedArea;
  return area >= minArea && area <= FARM.maxShedArea;
}

/**
 * Herken boerderijen. @param {Array} buildings pand-records (footprint, height, use, bouwjaar, dakType, kind).
 * @returns {Map<id, {role, modern?}>} alleen panden die een rol kregen.
 */
export function classifyFarms(buildings, opts = {}) {
  const P = { ...FARM, ...opts };
  const items = [];
  for (const b of buildings) {
    if (!b.footprint?.length || b.landmark) continue;
    const [cx, cz] = centroid(b.footprint);
    items.push({ b, cx, cz, area: footprintArea(b.footprint) });
  }
  const cell = P.radius;
  const grid = new Map();
  const key = (i, j) => `${i},${j}`;
  for (const it of items) {
    const k = key(Math.floor(it.cx / cell), Math.floor(it.cz / cell));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(it);
  }
  const near = (it, r, fn) => {
    const i0 = Math.floor((it.cx - r) / cell), i1 = Math.floor((it.cx + r) / cell);
    const j0 = Math.floor((it.cz - r) / cell), j1 = Math.floor((it.cz + r) / cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      for (const o of grid.get(key(i, j)) ?? []) if (o !== it && Math.hypot(o.cx - it.cx, o.cz - it.cz) <= r) fn(o);
    }
  };
  const density = (it) => { let n = 0; near(it, P.radius, () => n++); return n; };

  const out = new Map();
  const sheds = [];
  for (const it of items) {
    if (!isShedLike(it.b, it.area)) continue;
    const tagged = OUTBUILDING_KINDS.has(it.b.kind);
    if (!tagged && density(it) > P.maxNeighbours) continue;
    it.rural = true;
    const modern = Number.isFinite(it.b.bouwjaar)
      ? it.b.bouwjaar >= P.modernFrom
      : it.b.dakType === 'horizontal' || it.b.dakType === 'multiple horizontal';
    out.set(it.b.id, { role: modern ? 'loods' : 'schuur', modern });
    sheds.push(it);
  }
  // Voorhuis: expliciet building=farm, of het grootste woonpand op het erf bij een schuur.
  const houseOk = (it) => it.area >= P.houseArea[0] && it.area <= P.houseArea[1] && it.b.use !== 'winkel' && it.b.use !== 'horeca' && it.b.use !== 'kantoor' && !it.b.monument;
  for (const it of items) {
    if (FARMHOUSE_KINDS.has(it.b.kind) && houseOk(it) && !out.has(it.b.id)) out.set(it.b.id, { role: 'voorhuis' });
  }
  for (const s of sheds) {
    let best = null;
    near(s, P.houseRadius, (o) => {
      if (out.has(o.b.id) || !houseOk(o) || (o.b.use && o.b.use !== 'wonen') || density(o) > P.maxNeighbours) return;
      if (Number.isFinite(o.b.bouwjaar) && o.b.bouwjaar >= 2000) return; // nieuwbouw naast een boerderij is meestal geen voorhuis
      if (!best || o.area > best.area) best = o;
    });
    if (best) out.set(best.b.id, { role: 'voorhuis' });
  }
  // Groninger kop-hals-romp: één groot, laag woonpand (huis en schuur onder één dak) in het open veld.
  for (const it of items) {
    const b = it.b;
    if (out.has(b.id) || b.use !== 'wonen' || b.monument || b.landmark) continue;
    if (it.area < P.bigHouseArea || !(b.height <= P.bigHouseHeight)) continue;
    if (!Number.isFinite(b.bouwjaar) || b.bouwjaar > P.bigHouseUntil) continue;
    if (density(it) > P.maxNeighbours) continue;
    out.set(b.id, { role: 'voorhuis' });
  }
  // Kleine bijgebouwen (hooiberg, stal, kapschuur) bij een voorhuis: oude schuur.
  for (const it of items) {
    const b = it.b;
    if (out.has(b.id) || b.landmark || b.monument || it.area < P.outbuildingArea || b.use === 'wonen' || b.use === 'winkel' || b.use === 'horeca' || b.use === 'kantoor') continue;
    if (Number.isFinite(b.bouwjaar) && b.bouwjaar >= P.modernFrom) continue;
    let nearHouse = false;
    near(it, P.outbuildingRadius, (o) => { if (out.get(o.b.id)?.role === 'voorhuis') nearHouse = true; });
    if (nearHouse) out.set(b.id, { role: 'schuur', modern: false });
  }
  return out;
}

/* --------------------------------------------------------------- uiterlijk -------------------------------------------------------------- */

/** Voorhuis: Groninger rode baksteen (soms donkerder of wit gepleisterd), wit kozijnwerk. */
const HOUSE_WALLS = [
  ['redOrange', 0.5], ['deepRed', 0.25], ['purpleBrown', 0.05], ['plasterLight', 0.15], ['yellowBrown', 0.05],
];
export const FARM_FRAME = '#f3f0e6';
const HOUSE_ROOFS = [['red', 0.35], ['blackGlazed', 0.30], ['anthracite', 0.15], ['orange', 0.10], ['blueGrey', 0.10]];

/** Oude schuur: donkerrode steen, geteerd (zwart) of verweerd houten gevelbeschot. */
const BARN_WALLS = [
  { hex: '#7f3a2c', material: 'brick', w: 0.3 }, { hex: '#6b3a2e', material: 'brick', w: 0.1 },
  { hex: '#2f2a27', material: 'plaster', w: 0.3 }, // zwart geteerd
  { hex: '#5a4a3c', material: 'plaster', w: 0.15 }, // verweerd bruin hout
  { hex: '#4a5a45', material: 'plaster', w: 0.15 }, // groen geschilderd hout
];
const BARN_ROOFS = [['red', 0.30], ['anthracite', 0.25], ['blackGlazed', 0.25], ['blueGrey', 0.10], ['orange', 0.10]];

/** Moderne stal: damwand/golfplaat in groen, grijs, antraciet of zand. */
const SHED_WALLS = [
  { hex: '#4d6b4a', w: 0.34 }, { hex: '#8d9396', w: 0.26 }, { hex: '#3f4245', w: 0.2 }, { hex: '#b6ae98', w: 0.1 }, { hex: '#5b7a5a', w: 0.1 },
];
const SHED_ROOFS = [{ hex: '#9a9ea0', w: 0.4 }, { hex: '#6f7478', w: 0.3 }, { hex: '#4a4d50', w: 0.15 }, { hex: '#5f7360', w: 0.15 }];

const jit = (hex, id, salt, amt = 0.06) => {
  const f = 1 + amt * (2 * hash01(id, salt) - 1);
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.min(255, Math.max(0, v * f))).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
};
const weighted = (list, u) => pickWeighted(list.map((e) => [e, e.w]), u);

/**
 * Uiterlijk van een boerderij-pand: { facade: {material, category, index, hex, source}|null (null = gewone keuze, wel
 * met roof/frame), roof: {pitched, flat}|null, blank: muren zonder ramen, frame: hex|null, roofMaterial }.
 * `palettes` = { FACADE_PALETTES, ROOF_PALETTES } uit facadePalette.js (meegegeven zodat deze module puur blijft).
 */
export function farmLook(id, role, palettes) {
  const { FACADE_PALETTES, ROOF_PALETTES } = palettes;
  if (role === 'voorhuis') {
    const cat = pickWeighted(HOUSE_WALLS, hash01(id, 301));
    const pal = FACADE_PALETTES[cat];
    const index = Math.floor(hash01(id, 302) * pal.colors.length);
    const rk = pickWeighted(HOUSE_ROOFS, hash01(id, 303));
    return {
      facade: { material: pal.material, category: cat, index, hex: jit(pal.colors[index], id, 304), source: 'farm' },
      roof: { pitched: jit(pick(ROOF_PALETTES[rk], hash01(id, 305)), id, 306, 0.05), flat: jit('#3a3836', id, 307) },
      blank: false, frame: FARM_FRAME, roofMaterial: undefined,
    };
  }
  if (role === 'schuur') {
    const w = weighted(BARN_WALLS, hash01(id, 311));
    const rk = pickWeighted(BARN_ROOFS, hash01(id, 312));
    return {
      facade: { material: w.material, category: 'farm', index: 0, hex: jit(w.hex, id, 313), source: 'farm' },
      roof: { pitched: jit(pick(ROOF_PALETTES[rk], hash01(id, 314)), id, 315, 0.05), flat: jit('#6d6b67', id, 316) },
      blank: true, frame: null, roofMaterial: undefined,
    };
  }
  const w = weighted(SHED_WALLS, hash01(id, 321));
  const r = weighted(SHED_ROOFS, hash01(id, 322));
  return {
    facade: { material: 'plaster', category: 'farm', index: 0, hex: jit(w.hex, id, 323), source: 'farm' },
    roof: { pitched: jit(r.hex, id, 324, 0.05), flat: jit(r.hex, id, 325, 0.05) },
    blank: true, frame: null, roofMaterial: 'metal',
  };
}
