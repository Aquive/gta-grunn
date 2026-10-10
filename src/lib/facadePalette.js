/**
 * Gevel- en dakkleur per pand, puur en deterministisch (hash op id, geen Math.random).
 *
 * Bron van de verdeling (aannames, geen telling): de historische binnenstad van Groningen binnen de Diepenring
 * (Rijksmonumentenregister-beschrijvingen, Cultuurhistorische waardenkaart gemeente Groningen, Stenvert e.a.
 * "Monumenten in Nederland: Groningen", algemene kennis van Noord-Nederlandse baksteen):
 *  - tot ~1700: Groninger handvorm (oranjerood/rood), gele/geelbruine 'Friese' en IJsselsteen, trapgevels;
 *  - 1700–1850: veel gepleisterde of geschilderde lijstgevels (wit, crème, zandkleur, soms pastel) naast rood;
 *  - 1850–1915: machinale steen in donkerrood en paarsbruin, ook geel, met pleisterbanden; nog veel stucwerk;
 *  - 1915–1945: Amsterdamse School / zakelijk: donkerbruin en paarsbruin (gesmoorde) steen;
 *  - 1945–1975: wederopbouw: lichte gele/grijze steen, beton, licht;
 *  - na 1975: divers (rood, bruin, donkere steen, zink, licht).
 * Winkels en horeca hebben vaker een gepleisterde of geschilderde bovengevel (winkelstraten).
 */
import { photoFacadeChoice } from './facadeStyleData.js';

/** Gevelpaletten (sRGB-hex zoals de gevel er overdag uit moet zien), 6–12 kleuren per categorie. */
export const FACADE_PALETTES = {
  // Groninger handvorm: oranjerood tot rood
  redOrange: { material: 'brick', red: true, colors: ['#b8603f', '#a8523a', '#c06a45', '#9e4a35', '#b25a3c', '#c4744e', '#a3503b', '#ae5d43', '#b9684a'] },
  // donkerrood (machinale steen eind 19e eeuw)
  deepRed: { material: 'brick', red: true, colors: ['#8e3f2f', '#7f3a2c', '#94463a', '#863b30', '#9a4a38', '#7a3428', '#8a4636'] },
  // donker paarsbruin / bruin (eind 19e eeuw, Amsterdamse School)
  purpleBrown: { material: 'brick', colors: ['#6e4436', '#5e3b31', '#7a4a3a', '#664038', '#5a3a34', '#73503f', '#6b3f3a', '#4f3530', '#5f4438'] },
  // geelbruin, gele Friese steen en IJsselsteen
  yellowBrown: { material: 'brick', colors: ['#b89a6a', '#c2a476', '#a8895c', '#c9ae7e', '#b39064', '#d0b685', '#9f8158', '#bfa070'] },
  // grijsbruin
  greyBrown: { material: 'brick', colors: ['#8a7b6c', '#7d6f62', '#958676', '#6f645a', '#a09080', '#867566', '#7a6a5e'] },
  // lichte wederopbouwsteen: geel en grijs
  lightBrick: { material: 'brick', colors: ['#cdbf9c', '#bfb49a', '#d6c9a6', '#b3aa98', '#c8bca0', '#a9a294', '#c2b38e'] },
  // donkere steen, zink, antraciet (modern)
  darkModern: { material: 'brick', colors: ['#4c4a48', '#5a5652', '#3f3d3c', '#66605a', '#555a5e', '#4a4f55'] },
  // gepleisterd/geschilderd: wit, crème, lichtgrijs, zandkleur; ook gesausde baksteen
  plasterLight: { material: 'plaster', colors: ['#efebe2', '#e9e2d2', '#f2eee6', '#e2dccf', '#d9d4ca', '#e6dcc4', '#ddd0b4', '#ece4d0', '#d4d2cc', '#f0e8d6'] },
  // pastel: lichtblauwgrijs, saliegroen, oker, zand
  plasterPastel: { material: 'plaster', colors: ['#c9d1d3', '#bcc6bf', '#d9c18e', '#cfc0a8', '#b7c2c8', '#c7cbb4', '#e0cfa2', '#d6c3b0'] },
  // beton (wederopbouw/modern), via de pleister-bucket
  concrete: { material: 'plaster', colors: ['#b4b1aa', '#a8a59e', '#c2bfb7', '#9d9a94', '#bbb6ab', '#8f8c87'] },
};
export const CATEGORIES = Object.keys(FACADE_PALETTES);
export const RED_CATEGORIES = new Set(CATEGORIES.filter((c) => FACADE_PALETTES[c].red));

/** Bouwperiode-sleutel. */
export function periodOf(bouwjaar) {
  if (!Number.isFinite(bouwjaar)) return 'unknown';
  if (bouwjaar < 1700) return 'p1700';
  if (bouwjaar < 1850) return 'p1850';
  if (bouwjaar < 1915) return 'p1915';
  if (bouwjaar < 1945) return 'p1945';
  if (bouwjaar < 1975) return 'p1975';
  return 'modern';
}

/** Kansen per categorie per periode (som ≈ 1; wordt toch genormaliseerd). */
export const PERIOD_WEIGHTS = {
  p1700: { redOrange: 0.40, deepRed: 0.06, yellowBrown: 0.18, greyBrown: 0.07, purpleBrown: 0.04, plasterLight: 0.19, plasterPastel: 0.06 },
  p1850: { redOrange: 0.30, deepRed: 0.08, yellowBrown: 0.10, greyBrown: 0.04, plasterLight: 0.36, plasterPastel: 0.12 },
  p1915: { redOrange: 0.20, deepRed: 0.25, purpleBrown: 0.16, yellowBrown: 0.11, greyBrown: 0.05, plasterLight: 0.18, plasterPastel: 0.05 },
  p1945: { redOrange: 0.16, deepRed: 0.22, purpleBrown: 0.32, yellowBrown: 0.07, greyBrown: 0.10, plasterLight: 0.10, plasterPastel: 0.03 },
  p1975: { lightBrick: 0.30, concrete: 0.20, redOrange: 0.08, deepRed: 0.06, greyBrown: 0.10, purpleBrown: 0.06, plasterLight: 0.12, darkModern: 0.08 },
  modern: { redOrange: 0.18, deepRed: 0.14, purpleBrown: 0.12, yellowBrown: 0.07, greyBrown: 0.09, lightBrick: 0.09, concrete: 0.07, darkModern: 0.12, plasterLight: 0.12 },
};
PERIOD_WEIGHTS.unknown = PERIOD_WEIGHTS.p1915;
const HISTORIC = new Set(['p1700', 'p1850', 'p1915', 'p1945', 'unknown']);

/** FNV-1a op (id, salt) → [0, 1). */
export function hash01(id, salt = 0) {
  let h = 2166136261 ^ Math.imul(salt + 1, 0x9e3779b1);
  for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Gewichten voor een pand: periode, bijgesteld voor gebruik (winkel/horeca → meer pleister, kantoor na 1945 → beton/donker). */
export function weightsFor(bld) {
  const period = periodOf(bld.bouwjaar);
  const w = { ...PERIOD_WEIGHTS[period] };
  const add = (k, v) => { w[k] = (w[k] ?? 0) + v; };
  if ((bld.use === 'winkel' || bld.use === 'horeca') && HISTORIC.has(period)) { add('plasterLight', 0.14); add('plasterPastel', 0.06); }
  if (bld.use === 'kantoor' && (period === 'p1975' || period === 'modern')) { add('concrete', 0.08); add('darkModern', 0.06); }
  return w;
}

function pickWeighted(w, u, filter) {
  const keys = Object.keys(w).filter((k) => w[k] > 0 && (!filter || filter(k)));
  const total = keys.reduce((s, k) => s + w[k], 0);
  let acc = 0;
  for (const k of keys) { acc += w[k] / total; if (u < acc) return k; }
  return keys[keys.length - 1];
}

const hexRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
export function luminance(hex) { const [r, g, b] = hexRgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
export function colorDistance(a, b) { const x = hexRgb(a), y = hexRgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }

/** Helderheid × (1 + db) en verzadiging × (1 + ds) rond de grijswaarde van de kleur. */
export function adjustColor(hex, db, ds) {
  const rgb = hexRgb(hex);
  const grey = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return rgbHex(rgb.map((v) => (grey + (v - grey) * (1 + ds)) * (1 + db)));
}

/** Lichte variatie per pand: helderheid ±6 %, verzadiging ±12 %. */
function jitter(hex, id) {
  return adjustColor(hex, 0.06 * (2 * hash01(id, 11) - 1), 0.12 * (2 * hash01(id, 12) - 1));
}

const PLASTER_MATERIALS = new Set(['plaster', 'stucco', 'render', 'concrete', 'stone', 'sandstone', 'limestone']);
/** Kleur bij OSM-materiaal als er geen expliciete kleur is (null: baksteen uit het periodepalet). */
export const WALL_MATERIAL_COLORS = { concrete: '#b9b5ad', stone: '#cfc4a8', sandstone: '#d8c69a', limestone: '#ddd6c4', wood: '#8a6a4a', metal: '#9aa0a6' };
const BRICK_CATS = CATEGORIES.filter((c) => FACADE_PALETTES[c].material === 'brick');

/**
 * Rijksmonument-materiaal (src/lib/monumenten.js: pleister | zandsteen | natuursteen) → vaste gevelkleur. Dezelfde
 * kleur krijgen de geveltoppen in facades.js (MATERIAL_COLORS), zodat top en gevel gelijk zijn. Zandsteen en
 * natuursteen in de baksteen-bucket (voegen), met een eigen lichtgeel-grijze resp. grijze tint.
 */
export const MONUMENT_MATERIAL_COLORS = { zandsteen: '#c9b48a', pleister: '#e8e2d4', natuursteen: '#8f8f8a' };
const MONUMENT_MATERIAL_BUCKET = { zandsteen: 'brick', pleister: 'plaster', natuursteen: 'brick' };

/** Monumentregister-materiaalhint (vrije tekst) → categorie, of null. */
export function monumentCategory(text) {
  if (!text) return null;
  const t = String(text).toLowerCase();
  if (/pleister|stuc|gepleisterd|gesausd|geschilderd|wit/.test(t)) return 'plasterLight';
  if (/geel|gele|ijssel|fries/.test(t)) return 'yellowBrown';
  if (/beton/.test(t)) return 'concrete';
  if (/natuursteen|zandsteen|hardsteen|bentheimer/.test(t)) return 'stone';
  if (/baksteen|brick|steen/.test(t)) return 'brick';
  return null;
}

/**
 * Basiskeuze voor één pand, zonder buren: { material: 'brick'|'plaster', category, index, hex, source }.
 * Voorrang: gemeten fotokleur (bld.ps, public/facade-styles.json) → OSM building:colour → OSM building:material →
 * monument-materiaalhint → periode + gebruik.
 */
export function facadeChoice(bld) {
  const id = bld.id;
  const photo = photoFacadeChoice(bld.ps);
  if (photo) return photo;
  if (bld.colour) {
    const material = PLASTER_MATERIALS.has(bld.material) || (bld.material !== 'brick' && luminance(bld.colour) > 0.6) ? 'plaster' : 'brick';
    return { material, category: 'osm', index: 0, hex: bld.colour, source: 'osm' };
  }
  const u = hash01(id, 1);
  let category = null;
  if (bld.material) {
    if (bld.material === 'brick') category = pickWeighted(weightsFor(bld), u, (k) => BRICK_CATS.includes(k));
    else if (bld.material === 'plaster' || bld.material === 'stucco' || bld.material === 'render') category = 'plasterLight';
    else if (bld.material === 'concrete') category = 'concrete';
    else if (WALL_MATERIAL_COLORS[bld.material]) {
      return { material: PLASTER_MATERIALS.has(bld.material) ? 'plaster' : 'brick', category: 'osm', index: 0, hex: WALL_MATERIAL_COLORS[bld.material], source: 'osm' };
    }
    if (category) return pickInCategory(category, id, 'osm');
  }
  const mm = bld.monument?.materiaal;
  if (MONUMENT_MATERIAL_COLORS[mm]) return { material: MONUMENT_MATERIAL_BUCKET[mm], category: 'monument', index: 0, hex: MONUMENT_MATERIAL_COLORS[mm], source: 'monument' };
  const hint = monumentCategory(bld.monument?.materiaal ?? bld.monument?.material);
  if (hint === 'stone') return { material: 'plaster', category: 'stone', index: 0, hex: jitter(WALL_MATERIAL_COLORS.stone, id), source: 'monument' };
  if (hint === 'brick') return pickInCategory(pickWeighted(weightsFor(bld), u, (k) => BRICK_CATS.includes(k)), id, 'monument');
  if (hint) return pickInCategory(hint, id, 'monument');
  return pickInCategory(pickWeighted(weightsFor(bld), u), id, 'period');
}

function pickInCategory(category, id, source, shift = 0) {
  const pal = FACADE_PALETTES[category];
  const index = (Math.floor(hash01(id, 2) * pal.colors.length) + shift) % pal.colors.length;
  return { material: pal.material, category, index, hex: jitter(pal.colors[index], id), source };
}

/** Minimaal kleurverschil (RGB-afstand 0–441) tussen aangrenzende panden. */
export const NEIGHBOUR_MIN_DISTANCE = 22;

function bbox(fp) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of fp) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return [x0, z0, x1, z1];
}

/**
 * Keuze voor alle panden, met buren: in lijstvolgorde; als een eerder pand met een (1 m vergrote) overlappende
 * bbox bijna dezelfde kleur kreeg, schuift de kleurindex binnen de categorie door (en daarna eventueel naar een
 * tweede categorie). OSM- en fotokleuren schuiven nooit. Geeft Map id → keuze.
 */
export function assignFacades(buildings, { cell = 30, pad = 1 } = {}) {
  const out = new Map();
  const grid = new Map();
  const key = (i, j) => `${i},${j}`;
  for (const bld of buildings) {
    let choice = facadeChoice(bld);
    if (!bld.footprint?.length) { out.set(bld.id, choice); continue; }
    const [x0, z0, x1, z1] = bbox(bld.footprint);
    const bx = [x0 - pad, z0 - pad, x1 + pad, z1 + pad];
    const i0 = Math.floor(bx[0] / cell), i1 = Math.floor(bx[2] / cell), j0 = Math.floor(bx[1] / cell), j1 = Math.floor(bx[3] / cell);
    const neigh = new Set();
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      for (const o of grid.get(key(i, j)) ?? []) {
        if (o.bx[0] <= bx[2] && o.bx[2] >= bx[0] && o.bx[1] <= bx[3] && o.bx[3] >= bx[1]) neigh.add(o);
      }
    }
    if (choice.source !== 'osm' && choice.source !== 'photo' && neigh.size) { // gemeten kleuren schuiven nooit
      const tooClose = (c) => [...neigh].some((o) => o.choice.material === c.material && colorDistance(o.choice.hex, c.hex) < NEIGHBOUR_MIN_DISTANCE);
      const pal = FACADE_PALETTES[choice.category];
      for (let s = 1; pal && s < pal.colors.length && tooClose(choice); s++) choice = pickInCategory(choice.category, bld.id, choice.source, s);
      if (pal && tooClose(choice)) { // hele categorie te dichtbij: tweede keuze uit de periodeweging (zelfde materiaal)
        const w = weightsFor(bld);
        const alt = pickWeighted(w, hash01(bld.id, 3), (k) => k !== choice.category && FACADE_PALETTES[k].material === choice.material);
        if (alt) choice = pickInCategory(alt, bld.id, choice.source);
      }
    }
    const rec = { bx, choice };
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i, j);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(rec);
    }
    out.set(bld.id, choice);
  }
  return out;
}

/* ------------------------------------------------------------------ daken ------------------------------------------------------------------ */

/** Dakpannen (en leien) voor schuine daken; platte daken grijs/bitumen. */
export const ROOF_PALETTES = {
  red: ['#8c3f2c', '#7e3a2a', '#96462f', '#843d2e'],
  orange: ['#9c5232', '#a5593a', '#934a2f'],
  anthracite: ['#3e3f42', '#46474a', '#36383b'],
  blackGlazed: ['#232427', '#2b2c30', '#1d1e21'],
  blueGrey: ['#4f5761', '#5a626b', '#48505a'], // blauw gesmoorde pannen
  slate: ['#3f4650', '#474e58', '#394049'],
  flatGrey: ['#7a7873', '#8a8780', '#6d6b67', '#94918a'],
  bitumen: ['#3a3836', '#33312f', '#423f3c', '#2e2d2c'],
};
/** Verdeling schuine daken per periode. */
export const PITCHED_WEIGHTS = {
  p1700: { red: 0.34, orange: 0.22, blueGrey: 0.18, anthracite: 0.08, blackGlazed: 0.08, slate: 0.10 },
  p1850: { red: 0.30, orange: 0.18, blueGrey: 0.16, anthracite: 0.10, blackGlazed: 0.10, slate: 0.16 },
  p1915: { red: 0.22, orange: 0.10, blueGrey: 0.12, anthracite: 0.18, blackGlazed: 0.16, slate: 0.22 },
  p1945: { red: 0.24, orange: 0.10, blueGrey: 0.12, anthracite: 0.22, blackGlazed: 0.18, slate: 0.14 },
  p1975: { red: 0.18, orange: 0.08, anthracite: 0.40, blackGlazed: 0.14, blueGrey: 0.10, slate: 0.10 },
  modern: { red: 0.20, orange: 0.10, anthracite: 0.40, blackGlazed: 0.16, blueGrey: 0.08, slate: 0.06 },
};
PITCHED_WEIGHTS.unknown = PITCHED_WEIGHTS.p1915;

/* ---- luchtfoto (bld.roofColor) als classificatiesignaal ---- */

/**
 * Gemiddelde van alle luchtfoto-dakkleuren in city.json (PDOK, 6338 panden, gemeten 2026-10-09): een groene
 * zweem (g ≈ 8 hoger dan r en b) door bomen/beeldverwerking. Witbalans: elk kanaal × (grijs / gemiddelde).
 */
export const AERIAL_MEAN = [113, 122, 112];
const AERIAL_GREY = (AERIAL_MEAN[0] + AERIAL_MEAN[1] + AERIAL_MEAN[2]) / 3;
export const AERIAL_WB = AERIAL_MEAN.map((m) => AERIAL_GREY / m);
/** Mediaan-luminantie na witbalans (schuine daken), referentie voor de helderheidsvariatie. */
export const AERIAL_L_MEDIAN = 115;

/** Witbalans + kenmerken: L (0–255), W warmte (r−b)/L, G groenheid (g−(r+b)/2)/L, sat (max−min)/max. */
export function aerialFeatures(hex) {
  const v = hexRgb(hex).map((x, k) => x * AERIAL_WB[k]);
  const L = (v[0] + v[1] + v[2]) / 3 || 1;
  const mx = Math.max(...v), mn = Math.min(...v);
  return { L, W: (v[0] - v[2]) / L, G: (v[1] - (v[0] + v[2]) / 2) / L, sat: mx > 0 ? (mx - mn) / mx : 0 };
}

/**
 * Dakklasse uit een luchtfotokleur: 'red' (rood/oranje pannen), 'brown' (bruin/paars), 'dark' (antraciet/zwart/
 * leien), 'light' (licht grijs: bitumen/grind/plat), 'green' (alleen bij duidelijk groen en verzadigd: sedum/koper).
 * Drempels afgestemd op de kwantielen van de data (na witbalans is de mediane verzadiging maar 0,05, dus de
 * signalen zijn zwak; we gebruiken relatieve warmte en helderheid).
 */
export function roofClassFromAerial(hex) {
  const f = aerialFeatures(hex);
  if (f.G > 0.12 && f.sat > 0.2) return 'green';
  if (f.W >= 0.01) return 'red';
  if (f.W >= -0.025 && f.L < 115) return 'brown';
  if (f.L > 135) return 'light';
  if (f.L < 110 || f.W < -0.05) return 'dark';
  return f.W >= 0 ? 'red' : 'dark'; // neutraal middengrijs: licht warm → pannen, anders donker
}

/** Paletten per dakklasse: schuin en plat. */
export const ROOF_CLASS_PALETTES = {
  red: { pitched: ['red', 'red', 'orange'], flat: ['bitumen', 'flatGrey'] },
  brown: { pitched: ['brown'], flat: ['bitumen', 'flatGrey'] },
  dark: { pitched: ['anthracite', 'blackGlazed', 'slate', 'blueGrey'], flat: ['bitumen'] },
  light: { pitched: ['lightTile'], flat: ['flatGrey', 'gravel'] },
  green: { pitched: ['green'], flat: ['green'] },
};
Object.assign(ROOF_PALETTES, {
  brown: ['#5e3a2c', '#6a4232', '#553428', '#4e3a33'], // paarsbruin gesmoorde pannen
  lightTile: ['#7d7e80', '#8a8b8c', '#727476'], // betonpannen/zink, licht
  gravel: ['#9a968c', '#8f8b82', '#a5a196'],
  green: ['#55704a', '#5f7a52', '#5f9a85'], // sedum, koper
});

const pickHex = (pal, id, salt, db) => adjustColor(pal[Math.floor(hash01(id, salt) * pal.length)], db, 0);

/**
 * Dakkleur per pand (deterministisch): { pitched, flat, kind, cls }. Met luchtfoto (bld.roofColor): klasse uit de
 * foto, kleur uit het palet van die klasse, helderheid ±12 % naar de luchtfotoluminantie. Zonder: palet per periode.
 */
export function roofChoice(bld) {
  if (bld.roofColor) {
    const cls = roofClassFromAerial(bld.roofColor);
    const { L } = aerialFeatures(bld.roofColor);
    const db = Math.max(-0.12, Math.min(0.12, 0.5 * (L - AERIAL_L_MEDIAN) / AERIAL_L_MEDIAN)) + 0.04 * (2 * hash01(bld.id, 23) - 1);
    const cp = ROOF_CLASS_PALETTES[cls];
    let kind = cp.pitched[Math.floor(hash01(bld.id, 21) * cp.pitched.length)];
    if (cls === 'dark' && L < 95) kind = 'blackGlazed';
    const flatKind = cp.flat[Math.floor(hash01(bld.id, 24) * cp.flat.length)];
    return { pitched: pickHex(ROOF_PALETTES[kind], bld.id, 22, db), flat: pickHex(ROOF_PALETTES[flatKind], bld.id, 25, db * 0.7), kind, cls };
  }
  const kind = pickWeighted(PITCHED_WEIGHTS[periodOf(bld.bouwjaar)], hash01(bld.id, 21));
  const pitched = pickHex(ROOF_PALETTES[kind], bld.id, 22, 0.08 * (2 * hash01(bld.id, 23) - 1));
  const flatPal = hash01(bld.id, 24) < 0.55 ? ROOF_PALETTES.bitumen : ROOF_PALETTES.flatGrey;
  const flat = adjustColor(flatPal[Math.floor(hash01(bld.id, 25) * flatPal.length)], 0.06 * (2 * hash01(bld.id, 26) - 1), 0);
  return { pitched, flat, kind, cls: null };
}
