import { PANE_RAIN_PARS, paneRainChunk, paneRainUniforms } from './windowRain.js';
import * as THREE from 'three';
import { DAKEN, METSELWERK_GLSL } from './lib/metselwerk.js';
import { SLIJT, SLIJT_GLSL, SL_ON } from './lib/slijt.js';
import { assignFacades, facadeChoice, roofChoice, WALL_MATERIAL_COLORS, FACADE_PALETTES, ROOF_PALETTES } from './lib/facadePalette.js';
import { classifyFarms, farmLook } from './lib/farms.js';
import { paintWinkel, paintVisgraat, paintKeper, paintBaksteen, paintTegel, paintKorrel } from './lib/paving.js';
import { paintKoppen, paintWaaier } from './lib/pavingRelief.js';
import {
  WINDOW_ON_START, WINDOW_ON_SPREAD, WINDOW_ON_JITTER, WINDOW_OFF_START, WINDOW_OFF_SPREAD, WINDOW_STAY_FRACTION, WINDOW_FADE,
} from './lib/dayclock.js';

const BRICK_PALETTE = ['#b5593f', '#c4704f', '#a94e38', '#d08a66', '#e6dccb', '#f1ebe0', '#9c5a44', '#c9825f'];

export function facadeTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); // wit = basiskleur van het materiaal blijft zichtbaar
  g.fillStyle = 'rgba(30,40,60,0.85)'; g.fillRect(40, 28, 48, 64); // raam
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(36, 24, 56, 4); g.fillRect(36, 92, 56, 4); // witte lijsten
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / 6, 1 / 3.2); // één raam per 6 m breed, per verdieping van 3,2 m
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Deterministische hash 0..1 per raam (cel cx,cy) en soort. */
export function windowHash(kind, cx, cy) {
  let h = 2166136261;
  for (const ch of `${kind}:${cx}:${cy}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export const WINDOW_LIT_FRACTION = 0.3;
export const windowLit = (kind, cx, cy) => windowHash(kind, cx, cy) < WINDOW_LIT_FRACTION;

const EMISSIVE_CELLS = 4;
/** Zelfde raamlayout als facadeTexture, maar 4x4 cellen groot; alleen ~30 % van de ramen warmgeel, rest zwart. Zelfde wereldmaat per cel dus zelfde uv. */
export function facadeEmissiveTexture(kind = 'era') {
  const n = EMISSIVE_CELLS;
  const c = document.createElement('canvas');
  c.width = 128 * n; c.height = 128 * n;
  const g = c.getContext('2d');
  g.fillStyle = '#000000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffd890';
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    if (windowLit(kind, cx, cy)) g.fillRect(cx * 128 + 40, cy * 128 + 28, 48, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / (6 * n), 1 / (3.2 * n));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
/** Gedeelde uniform voor de gevelshaders: speltijd in uren (zet de daycycle); per-raam aan/uit rekent hier mee. */
export const WINDOW_UNIFORMS = { uHour: { value: 14 } };
/** Gedeelde uniform voor bomen, gras en plukjes: lichtniveau van het groen (1 overdag, ~0,5 's nachts; daycycle MODES.veg). */
export const VEG_UNIFORMS = { uVegLight: { value: 1 } };
const f = (v) => v.toFixed(4);
/**
 * GLSL: `wgHash(vec3)` (0..1) en `windowGate(uur, hp, hw, h2, h3)`, de GPU-kant van windowGate in lib/dayclock.js
 * (zelfde constanten): aan rond 19:15–20:15 per pand (hp) en raam (hw), na 0:30 gaan veel ramen uit (h2, h3).
 */
export const WINDOW_GATE_GLSL = /* glsl */`
float wgHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float windowGate(float hour, float hp, float hw, float h2, float h3) {
  float t = hour < 12.0 ? hour + 24.0 : hour;
  float on = ${f(WINDOW_ON_START)} + ${f(WINDOW_ON_SPREAD)} * hp + ${f(WINDOW_ON_JITTER)} * hw;
  float off = h3 < ${f(WINDOW_STAY_FRACTION)} ? 99.0 : ${f(WINDOW_OFF_START)} + ${f(WINDOW_OFF_SPREAD)} * h2;
  return clamp((t - on) / ${f(WINDOW_FADE)}, 0.0, 1.0) * clamp((off - t) / ${f(WINDOW_FADE)}, 0.0, 1.0);
}
`;
/**
 * GLSL: `windowTint(h)` — kleur van een verlicht raam als vermenigvuldiger op de warme basisgloed (#ffd890), h = 0..1
 * per raam: ~40 % warm, 20 % oranje, 15 % koel wit (led), 10 % gedimd, 8 % tv-blauw, 7 % fel.
 */
export const WINDOW_TINT_GLSL = /* glsl */`
vec3 windowTint(float h) {
  if (h < 0.40) return vec3(1.0);
  if (h < 0.60) return vec3(0.95, 0.78, 0.58);
  if (h < 0.75) return vec3(0.9, 1.03, 1.45);
  if (h < 0.85) return vec3(0.55);
  if (h < 0.93) return vec3(0.32, 0.48, 1.1);
  return vec3(1.25);
}
`;
/**
 * Seizoen (daycycle zet ze uit lib/season.js): uSeason = (herfstkleur, bladval, lentegroen, -) 0..1, uGrassTint =
 * kleurvermenigvuldiger van het gras. Alleen uniforms: een andere datum herbouwt geen meshes.
 */
export const SEASON_UNIFORMS = { uSeason: { value: new THREE.Vector4(0, 0, 0, 0) }, uGrassTint: { value: new THREE.Vector3(1, 1, 1) } };
/**
 * GLSL: `seasonAmt(v, h)` spreidt het moment per boom (h = boomhash 0..1: vroege en late bomen),
 * `seasonLeaf(c, h)` kleurt bladkleur c (lineair) naar lentegroen of herfstgeel/-oranje/-bruin met behoud van
 * helderheid, `seasonDrop(seed, h)` = dit blad (seed 0..1) is gevallen.
 */
/** GLSL (vertex): boomhash 0..1 uit de wereldpositie van de voet (zelfde in treeModels en treeImpostor). */
export const SEASON_HASH_GLSL = 'float seasonTreeHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n';
export const SEASON_LEAF_GLSL = /* glsl */`
uniform vec4 uSeason;
float seasonAmt(float v, float h) { return clamp(v * 1.4 - h * 0.4, 0.0, 1.0); }
vec3 seasonLeaf(vec3 c, float h) {
  const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
  float l = dot(c, LW);
  c = mix(c, c * vec3(1.2, 1.2, 0.62), uSeason.z);
  float a = seasonAmt(uSeason.x, h);
  vec3 pal = mix(vec3(0.95, 0.6, 0.05), vec3(0.9, 0.26, 0.03), fract(h * 7.31));
  pal = mix(pal, vec3(0.45, 0.2, 0.06), smoothstep(0.7, 1.0, a) * 0.7 * fract(h * 3.7 + 0.2));
  vec3 au = pal * (l / dot(pal, LW)) * 1.15;
  return mix(c, au, a);
}
bool seasonDrop(float seed, float h) { return seed < seasonAmt(uSeason.y, h) * 0.9; }
`;
/** GLSL: groen gedimd en iets blauwer bij weinig licht (uVegLight 1 = overdag ongewijzigd). */
export const VEG_LIGHT_GLSL = 'vec3 vegLight(vec3 c) { return c * uVegLight * mix(vec3(0.78, 0.9, 1.25), vec3(1.0), uVegLight); }';
/** Voegt de groendimming toe aan een shader (in onBeforeCompile): `diffuseColor.rgb` na color_fragment. */
export function patchVegLight(sh) {
  sh.uniforms.uVegLight = VEG_UNIFORMS.uVegLight;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\nuniform float uVegLight;\n${VEG_LIGHT_GLSL}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vegLight(diffuseColor.rgb);');
  return sh;
}

/**
 * Raamverlichting in de tijd voor de eenvoudige gevelmaterialen (emissiveMap met ~30 % gele ramen in 4 × 4 cellen):
 * elk raam (cel in de emissive-uv) krijgt een eigen aan-/uit-tijd; `seed` (GLSL-expressie) maakt het per pand anders.
 */
function gateEmissiveWindows(sh, seed = '0.0') {
  sh.uniforms.uHour = WINDOW_UNIFORMS.uHour;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\nuniform float uHour;\n${WINDOW_GATE_GLSL}${WINDOW_TINT_GLSL}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_EMISSIVEMAP
{
  vec2 wCell = floor(vEmissiveMapUv * ${EMISSIVE_CELLS.toFixed(1)});
  float wSeed = ${seed};
  float wHp = wgHash(vec3(wSeed * 91.0, wSeed * 17.0, 3.0));
  totalEmissiveRadiance *= windowGate(uHour, wHp, wgHash(vec3(wCell, wSeed * 37.0)), wgHash(vec3(wCell + 11.0, wSeed * 7.0)), wgHash(vec3(wCell + 23.0, wSeed * 13.0)));
  totalEmissiveRadiance *= windowTint(wgHash(vec3(wCell + 41.0, wSeed * 19.0)));
}
#endif`);
}
const EMISSIVE = { emissive: '#ffd890', emissiveIntensity: 0 };

let buildingMats = null;
/** Lazy: de canvas-textuur heeft `document` nodig. */
export function getBuildingMaterials() {
  if (!buildingMats) {
    const map = facadeTexture(), emissiveMap = facadeEmissiveTexture('bld');
    buildingMats = BRICK_PALETTE.map((c, i) => {
      const m = new THREE.MeshLambertMaterial({ color: c, map, emissiveMap, ...EMISSIVE });
      m.onBeforeCompile = (sh) => gateEmissiveWindows(sh, `${(i + 1) * 0.37}`); // per kleur een ander ramenpatroon
      m.customProgramCacheKey = () => `bld-ramen-${i}`;
      return m;
    });
  }
  return buildingMats;
}
export function buildingMaterialIndex(id) { return id % BRICK_PALETTE.length; }
export const BUILDING_MATERIAL_COUNT = BRICK_PALETTE.length;

/** Muurkleur per bouwperiode (3D BAG oorspronkelijkbouwjaar); laatste = onbekend. */
export const ERA_COLORS = ['#8d4a33', '#b5593f', '#a94e38', '#c9b79c', '#d8d2c6', '#b0714f'];
export function eraIndex(bouwjaar) {
  if (!Number.isFinite(bouwjaar)) return 5;
  if (bouwjaar < 1800) return 0;
  if (bouwjaar < 1900) return 1;
  if (bouwjaar < 1945) return 2;
  if (bouwjaar < 1980) return 3;
  return 4;
}

/**
 * Dakkleur [pannen, plat] per driehoek op helling (normaal-y), niet per b3_dak_type: vrijwel alle
 * binnenstadspanden heten 'slanted' terwijl ze ook platte delen hebben, die werden anders rood.
 */
export const ROOF_COLORS = ['#8c3f2c', '#5e5650'];
const FLAT_COS = Math.cos((10 * Math.PI) / 180);
export function roofIndex(normalY) {
  return normalY < FLAT_COS ? 0 : 1;
}

/**
 * CC0-foto's van Poly Haven (scripts/fetch-textures.mjs → public/textures/<id>.jpg); `size` = meters per fototegel.
 * De renderer tekent eerst procedureel en wisselt de foto in zodra hij geladen is; ontbreekt het bestand, dan blijft
 * het procedurele beeld staan.
 */
export const TEXTURES = {
  brickRed: { id: 'brick_wall_02', size: 2 },
  brickBrown: { id: 'brick_4', size: 1 }, // Poly Haven noemt 0,5 m, maar ~13 lagen → ~1 m echte maat
  cobble: { id: 'cobblestone_floor_08', size: 2 },
  roofTiles: { id: 'roof_tiles_14', size: 2 },
  plaster: { id: 'plastered_wall_04', size: 3.2 },
};

const photos = new Map();
/** id → Promise<HTMLImageElement|null> (null bij een ontbrekend bestand: procedureel blijft staan). */
export function loadPhoto(id) {
  if (!photos.has(id)) {
    photos.set(id, new Promise((resolve) => {
      if (typeof Image === 'undefined') { resolve(null); return; }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => { console.warn(`textuur ontbreekt: textures/${id}.jpg (procedureel blijft)`); resolve(null); };
      img.src = new URL(`textures/${id}.jpg`, document.baseURI).href;
    }));
  }
  return photos.get(id);
}

const hexRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/**
 * Foto 'neutraal' gemaakt: per kanaal genormaliseerd op het fotogemiddelde (dus de eigen kleur van de steen
 * verdwijnt), daarna gemiddeld naar grijs `grey` (0–255) met `chroma` van de oorspronkelijke kleurafwijking per
 * pixel. Voegen blijven lichter dan stenen, stenen houden een beetje kleurverschil; de echte gevelkleur komt
 * per pand uit de vertexkleur (multiply), zodat geel en bruin net zo schoon worden als rood.
 */
const neutral = new Map();
export function neutralPhoto(img, grey, chroma = 0.35) {
  const key = `${img.src}|${grey}|${chroma}`;
  if (neutral.has(key)) return neutral.get(key);
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const d = data.data, mean = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { mean[0] += d[i]; mean[1] += d[i + 1]; mean[2] += d[i + 2]; }
  const px = d.length / 4;
  const inv = mean.map((m) => px / Math.max(1, m));
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] * inv[0], gg = d[i + 1] * inv[1], b = d[i + 2] * inv[2];
    const L = 0.299 * r + 0.587 * gg + 0.114 * b;
    d[i] = Math.min(255, grey * (L + chroma * (r - L)));
    d[i + 1] = Math.min(255, grey * (L + chroma * (gg - L)));
    d[i + 2] = Math.min(255, grey * (L + chroma * (b - L)));
  }
  g.putImageData(data, 0, 0);
  neutral.set(key, c);
  return c;
}

/** Tegel de (getinte) foto naadloos over w × h px: een geheel aantal fototegels per as, dus licht geschaald. */
export function tilePhoto(g, src, w, h, tilesX, tilesY) {
  const cw = w / tilesX, ch = h / tilesY;
  for (let y = 0; y < tilesY; y++) for (let x = 0; x < tilesX; x++) g.drawImage(src, x * cw, y * ch, cw, ch);
}

const FACADE_W = 6, FACADE_H = 3.2, FACADE_PX = 80; // 6 × 3,2 m per tegel, 80 px/m
const GLASS_TOP = '#40505f', GLASS_BOTTOM = '#18212b';

/** Raamindeling per stijl, in meters (x vanaf links, h vanaf de vloer). Elke bouwperiode z'n eigen gevelritme. */
const WINDOW_STYLES = {
  // < 1800: twee smalle hoge ramen met kruiskozijn en een donkere strek erboven
  oud: { wins: [[1.0, 1.1], [3.9, 1.1]], sill: 0.75, h: 1.85, frame: '#f2efe6', lintel: 'dark', cross: true },
  // 1800–1899: twee hoge ramen, T-kozijn, lichte natuurstenen latei en dorpel
  negentiende: { wins: [[0.95, 1.2], [3.85, 1.2]], sill: 0.7, h: 2.0, frame: '#f4f1ea', lintel: '#e6dfcf', tbar: 0.72 },
  // 1900–1944: drie ramen met bovenlicht, rollaag erboven
  vooroorlogs: { wins: [[0.5, 1.05], [2.48, 1.05], [4.45, 1.05]], sill: 0.8, h: 1.65, frame: '#efe9da', lintel: 'dark', tbar: 0.75 },
  // 1945–1979: doorlopende raamstrook met aluminium stijlen en een betonnen vloerband
  wederopbouw: { wins: [[0.3, 5.4]], sill: 0.9, h: 1.45, frame: '#b9bcbf', mullions: 1.35, band: '#cfcac0' },
  // ≥ 1980: grote glasvlakken met dunne donkere kozijnen
  modern: { wins: [[0.45, 2.4], [3.15, 2.4]], sill: 0.45, h: 2.35, frame: '#4a4e52', mullions: 1.2 },
  // pleisterwerk: hoge ramen met witte omlijsting
  pleister: { wins: [[1.0, 1.15], [3.85, 1.15]], sill: 0.75, h: 1.95, frame: '#ffffff', lintel: '#ffffff', tbar: 0.7 },
};

function darker(hex, f = 0.72) { return `#${hexRgb(hex).map((v) => Math.round(v * f).toString(16).padStart(2, '0')).join('')}`; }

/**
 * Ramen op `g` (details: niet getint door de pandkleur); een donkere strek ('dark') hoort bij het metselwerk en
 * gaat op `wall`, zodat hij meekleurt met de gevel.
 */
function drawWindows(g, style, base, wall = g) {
  const S = WINDOW_STYLES[style];
  const H = FACADE_H * FACADE_PX;
  const R = (x, h0, w, hh, fill, ctx = g) => { ctx.fillStyle = fill; ctx.fillRect(x * FACADE_PX, H - (h0 + hh) * FACADE_PX, w * FACADE_PX, hh * FACADE_PX); };
  if (S.band) R(0, 0, FACADE_W, 0.28, S.band);
  for (const [x, w] of S.wins) {
    const top = S.sill + S.h;
    if (S.lintel === 'dark') R(x - 0.12, top, w + 0.24, 0.2, darker(base), wall);
    else if (S.lintel) R(x - 0.12, top, w + 0.24, 0.2, S.lintel);
    if (S.lintel && S.lintel !== 'dark') R(x - 0.06, S.sill - 0.1, w + 0.12, 0.1, S.lintel); // dorpel
    R(x, S.sill, w, S.h, S.frame);
    const f = 0.07;
    const grad = g.createLinearGradient(0, H - top * FACADE_PX, 0, H - S.sill * FACADE_PX);
    grad.addColorStop(0, GLASS_TOP); grad.addColorStop(1, GLASS_BOTTOM);
    R(x + f, S.sill + f, w - 2 * f, S.h - 2 * f, grad);
    if (S.cross) { R(x + w / 2 - 0.03, S.sill, 0.06, S.h, S.frame); R(x, S.sill + S.h * 0.62, w, 0.06, S.frame); }
    if (S.tbar) { R(x, S.sill + S.h * S.tbar, w, 0.07, S.frame); R(x + w / 2 - 0.03, S.sill, 0.06, S.h * S.tbar, S.frame); }
    if (S.mullions) for (let m = x + S.mullions; m < x + w - 0.2; m += S.mullions) R(m - 0.03, S.sill, 0.06, S.h, S.frame);
  }
}

/** Alfa van ramen/lijsten in de geveltextuur: < 0,75 = detail (niet getint), 1 = muur (× vertexkleur, zie withPui). */
export const DETAIL_ALPHA = 128;

/**
 * Geveltextuur 6 × 3,2 m (uv metrisch, zie addWallUv): muur in neutraal grijs `base` (procedureel: effen; met
 * `photo` zodra de CC0-foto geladen is: neutrale foto), ramen erover in de stijl van de bouwperiode. De muur heeft
 * alfa 1 en krijgt in de shader de pandkleur (vertexkleur); ramen en lijsten hebben alfa DETAIL_ALPHA en blijven
 * zoals ze zijn (wit kozijn blijft wit op een donkerbruine gevel).
 */
function eraFacadeTexture(base, photo, style, grey) {
  const c = document.createElement('canvas');
  c.width = FACADE_W * FACADE_PX; c.height = Math.round(FACADE_H * FACADE_PX);
  const g = c.getContext('2d', { willReadFrequently: true });
  const det = document.createElement('canvas');
  det.width = c.width; det.height = c.height;
  const dg = det.getContext('2d', { willReadFrequently: true });
  const tex = new THREE.CanvasTexture(c);
  tex.premultiplyAlpha = false;
  const paint = (img) => {
    g.globalCompositeOperation = 'copy';
    g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
    if (img) tilePhoto(g, neutralPhoto(img, grey), c.width, c.height, Math.max(1, Math.round(FACADE_W / photo.size)), Math.max(1, Math.round(FACADE_H / photo.size)));
    dg.clearRect(0, 0, det.width, det.height);
    drawWindows(dg, style, base, g);
    const wall = g.getImageData(0, 0, c.width, c.height), dd = dg.getImageData(0, 0, c.width, c.height).data, w = wall.data;
    for (let i = 0; i < w.length; i += 4) {
      const a = dd[i + 3] / 255;
      if (!a) continue;
      for (let k = 0; k < 3; k++) w[i + k] = w[i + k] * (1 - a) + dd[i + k] * a;
      w[i + 3] = 255 - Math.round((255 - DETAIL_ALPHA) * a);
    }
    g.putImageData(wall, 0, 0);
  };
  paint(null);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / FACADE_W, 1 / FACADE_H);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (photo) loadPhoto(photo.id).then((img) => { if (img) { paint(img); tex.needsUpdate = true; } });
  return tex;
}

/**
 * Winkelpui: op panden met aShop > 0 (use winkel = 1, horeca = 2) wordt de begane grond (v < 3,4 m) donker glas
 * met lichte stijlen en een lichte lijst; horeca krijgt een donkerrode luifelband. Eén shader-patch, geen extra merge.
 */
export const PUI_HEIGHT = 3.4;
function withPui(mat) {
  mat.onBeforeCompile = (shader) => {
    paneRainUniforms(shader.uniforms); // regen: druppelsporen op het etalageglas (src/windowRain.js, leuven.site)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShop;\nvarying float vShop;\nvarying vec2 vWallM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShop = aShop;\nvWallM = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vShop;\nvarying vec2 vWallM;\n${PANE_RAIN_PARS}`)
      .replace('#include <opaque_fragment>', `if (puiGlass > 0.5) ${paneRainChunk('vWallM')}\n#include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// pui: geen raamverlichting van de bovenverdiepingen; 's nachts gloeit het etalageglas (emissive = daycycle-intensiteit)
if (puiGlass >= 0.0) {
  float pSeed = dot(vColor.rgb, vec3(0.731, 0.419, 0.277));
  totalEmissiveRadiance = emissive * puiGlass * 0.6 * windowGate(uHour, wgHash(vec3(pSeed * 91.0, 5.0, 1.0)), 0.5, wgHash(vec3(pSeed * 29.0, 2.0, 7.0)), wgHash(vec3(pSeed * 43.0, 9.0, 3.0)));
}`)
      .replace('#include <color_fragment>', `// muur (textuur-alfa 1) × pandkleur, ramen/lijsten (alfa DETAIL_ALPHA) ongetint
#if defined( USE_COLOR )
diffuseColor.rgb *= mix(vec3(1.0), vColor.rgb, step(0.75, diffuseColor.a));
#endif
diffuseColor.a = 1.0;
float puiGlass = -1.0;
if (vShop > 0.5 && vWallM.y < ${PUI_HEIGHT.toFixed(2)}) {
  float h = vWallM.y, u = mod(vWallM.x, 2.8);
  vec3 glass = mix(vec3(0.02, 0.03, 0.04), vec3(0.07, 0.085, 0.10), smoothstep(0.8, 2.4, h)); // spiegeling naar boven
  glass += vec3(0.16, 0.11, 0.05) * (1.0 - smoothstep(0.4, 1.8, h)); // warm verlichte etalage
  vec3 frame = vec3(0.70, 0.69, 0.66);
  vec3 band = vShop > 1.5 ? vec3(0.20, 0.025, 0.02) : vec3(0.05, 0.06, 0.07); // horeca: rode luifel, winkel: donker reclamebord
  vec3 c = glass;
  if (u < 0.1 || h < 0.3 || (h > 2.45 && h < 2.53) || (h > 2.86 && h < 2.94) || h > 3.3) c = frame;
  else if (h > 2.94) c = band;
  diffuseColor.rgb = c;
  puiGlass = c == glass ? 1.0 : 0.0;
}`);
    // ramen per pand in de tijd aan/uit (na de pui-regel ingevoegd, dus vóór de etalage uitgerekend); pandkleur = seed
    gateEmissiveWindows(shader, 'dot(vColor.rgb, vec3(0.731, 0.419, 0.277))');
  };
  return mat;
}

const ERA_PHOTOS = [TEXTURES.brickBrown, TEXTURES.brickRed, TEXTURES.brickBrown, TEXTURES.brickRed, TEXTURES.brickRed, TEXTURES.brickRed];
const ERA_STYLES = ['oud', 'negentiende', 'vooroorlogs', 'wederopbouw', 'modern', 'negentiende'];
/**
 * Neutrale textuurbasis (grijs) van de baksteen- en de pleistergevels; de pandkleur komt als vertexkleur =
 * doelkleur / basis (lineair). Grijs i.p.v. rood, zodat gele, bruine en witte panden geen rode zweem of
 * uitgebeten voegen krijgen.
 */
export const BRICK_BASE = '#a0a0a0';
export const PLASTER_COLOR = '#d4d4d4';
const BRICK_GREY = 0xa0, PLASTER_GREY = 0xd4;

let eraMats = null, roofMats = null, plasterMat = null, roofTileMat = null;
/**
 * Nachtverlichting voor een gevelstijl: zelfde raamindeling als drawWindows over 4 × 4 tegels, ~30 % van de ramen
 * warmgeel (windowLit), de rest zwart. Zelfde wereldmaat per tegel, dus dezelfde metrische uv als de gevel.
 */
const styleEmissive = new Map();
function styleEmissiveTexture(style) {
  if (styleEmissive.has(style)) return styleEmissive.get(style);
  const n = EMISSIVE_CELLS, S = WINDOW_STYLES[style];
  const PX = 20; // 20 px/m volstaat voor een gloeiend raam (480 × 256 px voor 4 × 4 tegels)
  const tw = FACADE_W * PX, th = Math.round(FACADE_H * PX);
  const c = document.createElement('canvas');
  c.width = tw * n; c.height = th * n;
  const g = c.getContext('2d');
  g.fillStyle = '#000000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffd890';
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    S.wins.forEach(([x, w], k) => {
      if (!windowLit(style, cx * S.wins.length + k, cy)) return;
      g.fillRect(cx * tw + x * PX, cy * th + th - (S.sill + S.h) * PX, w * PX, S.h * PX);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / (FACADE_W * n), 1 / (FACADE_H * n));
  tex.colorSpace = THREE.SRGBColorSpace;
  styleEmissive.set(style, tex);
  return tex;
}

const wallMat = (map, style) => withPui(new THREE.MeshLambertMaterial({
  color: '#ffffff', map, vertexColors: true, emissiveMap: styleEmissiveTexture(style), ...EMISSIVE,
}));
/** Lazy (canvas). Per bouwperiode een eigen getinte foto + raamstijl; kleur per pand via vertexColors. */
export function getEraMaterials() {
  if (!eraMats) eraMats = ERA_COLORS.map((_, i) => wallMat(eraFacadeTexture(BRICK_BASE, ERA_PHOTOS[i], ERA_STYLES[i], BRICK_GREY), ERA_STYLES[i]));
  return eraMats;
}
/** Pleister/stuc (OSM building:material, of een lichte building:colour). */
export function getPlasterMaterial() {
  if (!plasterMat) plasterMat = wallMat(eraFacadeTexture(PLASTER_COLOR, TEXTURES.plaster, 'pleister', PLASTER_GREY), 'pleister');
  return plasterMat;
}
/** Materialen met verlichte ramen (voor de daycycle): ook de pleistergevels. */
const extraLit = new Set();
/** Extra materialen met verlichte ramen (gevelgenerator, src/facadegen.js); de daycycle zet hun emissiveIntensity. */
export function registerLitMaterial(m) { extraLit.add(m); }
/** Alleen materialen die echt gemaakt zijn (de periode-/pleistergevels zijn sinds taak 45 vervangen door facadegen). */
export function getLitMaterials() { return [...getBuildingMaterials(), ...(eraMats ?? []), ...(plasterMat ? [plasterMat] : []), ...extraLit]; }
/**
 * Effen daken (schuin effen, plat): vlekken en korrel naar limestone.ts/masonry.ts (leuven.site, lib/metselwerk.js
 * mwRoof) in het dakvlak (wereld-xz), zodat bitumen/grind/zink niet als één vlakke kleur oogt. ?daken=0 = uit.
 */
function roofGrain(m, pitched = false) {
  const sl = SLIJT && pitched; // ?slijt=1: schuin effen (lei, mansarde): tint per vlak/lei, mos aan de goot (lib/slijt.js)
  if (!DAKEN && !sl) return m;
  m.onBeforeCompile = (s) => {
    if (sl) s.uniforms.uSlOn = SL_ON;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vRoofW;${sl ? '\nattribute float aEave;\nvarying float vEave;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvRoofW = (modelMatrix * vec4(transformed, 1.0)).xz;${sl ? ' vEave = aEave;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vRoofW;${sl ? '\nvarying float vEave;' : ''}\n${DAKEN ? METSELWERK_GLSL : ''}${sl ? SLIJT_GLSL : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${DAKEN ? 'diffuseColor.rgb = mwRoof(diffuseColor.rgb, vRoofW, fwidth(vRoofW));' : ''}${sl ? '\n{ vec2 slF = fwidth(vRoofW); diffuseColor.rgb = slRoof(diffuseColor.rgb, vRoofW, vEave, 1.0 - smoothstep(0.03, 0.12, max(slF.x, slF.y))); }' : ''}`);
  };
  m.customProgramCacheKey = () => `dak-vlekken${DAKEN ? '' : '-0'}${sl ? '-slijt' : ''}`;
  return m;
}
export function getRoofMaterials() {
  if (!roofMats) roofMats = ROOF_COLORS.map((_, i) => roofGrain(new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }), i === 0));
  return roofMats;
}
/** Dakpannen-foto, neutraal grijs (ROOF_TILE_BASE; kleur per pand via roofTint), 1 tegel = 2 m (uv metrisch langs het dakvlak). */
export function getRoofTileMaterial() {
  if (!roofTileMat) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const base = ROOF_TILE_BASE;
    const paint = (img) => {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      if (img) tilePhoto(g, neutralPhoto(img, ROOF_TILE_GREY, 0.2), 256, 256, 1, 1);
      else { g.fillStyle = darker(base, 0.8); for (let y = 0; y < 256; y += 16) g.fillRect(0, y, 256, 3); } // procedurele pannenrijen
    };
    paint(null);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1 / TEXTURES.roofTiles.size, 1 / TEXTURES.roofTiles.size);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    loadPhoto(TEXTURES.roofTiles.id).then((img) => { if (img) { paint(img); tex.needsUpdate = true; } });
    roofTileMat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    if (SLIJT) { // ?slijt=1 (lib/slijt.js, naar Volta): tint per pan/vlak, mos en vuil aan de onderrand
      roofTileMat.onBeforeCompile = (s) => {
        s.uniforms.uSlOn = SL_ON;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEave;\nvarying float vEave;\nvarying vec2 vSlUv;')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\nvEave = aEave; vSlUv = uv;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vEave;\nvarying vec2 vSlUv;\n${SLIJT_GLSL}`)
          .replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 slF = fwidth(vSlUv); diffuseColor.rgb = slRoof(diffuseColor.rgb, vSlUv, vEave, 1.0 - smoothstep(0.03, 0.12, max(slF.x, slF.y))); }');
      };
      roofTileMat.customProgramCacheKey = () => 'dakpannen-slijt';
    }
  }
  return roofTileMat;
}

/** Dakdriehoek → 0 pannen-foto (> 25°, of > 10° met roof:material=roof_tiles), 1 schuin effen, 2 plat. */
const TILE_COS = Math.cos((25 * Math.PI) / 180);
export function roofBucket(normalY, roofMaterial) {
  if (roofIndex(normalY) === 1) return 2;
  return normalY < TILE_COS || roofMaterial === 'roof_tiles' ? 0 : 1;
}
/** Basiskleur per dakbucket (waar de vertex-tint ten opzichte van rekent): neutrale pannenfoto, effen wit, effen wit. */
export const ROOF_TILE_BASE = '#8c8c8c';
const ROOF_TILE_GREY = 0x8c;
export const ROOF_BUCKET_COLORS = [ROOF_TILE_BASE, '#ffffff', '#ffffff'];

export { WALL_MATERIAL_COLORS };
export const ROOF_MATERIAL_COLORS = {
  slate: '#4a4f57', metal: '#7d848c', copper: '#5f9a85', glass: '#6f8796', concrete: '#8e8b86', tar_paper: '#3c3a38',
  roofing_felt: '#3c3a38', asphalt: '#3c3a38', gravel: '#8a857c', grass: '#5f8f4a', plants: '#5f8f4a', thatch: '#8c7a4a',
};
/**
 * Gevelkeuze per pand (src/lib/facadePalette.js). prepareFacades(buildings) rekent alles in één keer uit met
 * buurcontrole (aangrenzende panden niet bijna gelijk); zonder voorbereiding valt facadeOf terug op de keuze
 * zonder buren.
 */
let facadeMap = null;
export function prepareFacades(buildings) { facadeMap = assignFacades(buildings.filter((b) => !b.landmark)); return facadeMap; }
export function facadeOf(bld) { return farmLookOf(bld)?.facade ?? facadeMap?.get(bld.id) ?? facadeChoice(bld); }

/**
 * Boerderijen en schuren buiten de kom (src/lib/farms.js): herkend over de hele stad (buren tellen mee), uiterlijk alleen
 * voor panden in een uitbreidingstegel (`tile`, de corridor Hoendiep-Hoogkerk). Loopt via facadeOf/roofHex/farmLookOf, dus
 * door dezelfde gevel- en dakpipeline als elk ander pand.
 */
let farmLooks = new Map();
export function prepareFarms(buildings) {
  const roles = classifyFarms(buildings);
  farmLooks = new Map();
  for (const b of buildings) {
    const r = roles.get(b.id);
    if (r && b.tile) farmLooks.set(b.id, { role: r.role, ...farmLook(b.id, r.role, { FACADE_PALETTES, ROOF_PALETTES }) });
  }
  return farmLooks;
}
/** { role, facade, roof, blank, frame, roofMaterial } van een boerderijpand, anders undefined. */
export function farmLookOf(bld) { return farmLooks.get(bld.id); }

/** Muurmateriaal-bucket van een BAG-pand: 'plaster' (pleister/beton/gesausd) of eraIndex (baksteen, raamstijl per periode). */
export function wallBucket(bld) {
  return facadeOf(bld).material === 'plaster' ? 'plaster' : eraIndex(bld.bouwjaar);
}

/** FNV-1a op de pand-id → [0, 1). */
function hash01(id, salt = 0) {
  let h = 2166136261 ^ salt;
  for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}
/** Per pand ±6 % variatie: helderheid ±4 %, warm/koud ±2 %, zodat buurpanden in dezelfde textuur toch verschillen. */
export function buildingVariation(id) {
  const f = 1 + 0.04 * (2 * hash01(id, 1) - 1), w = 0.02 * (2 * hash01(id, 2) - 1);
  return [f * (1 + w), f, f * (1 - w)];
}

const _a = new THREE.Color(), _b = new THREE.Color();
/** Lineaire vermenigvuldiger die `base` (de textuurkleur) naar `target` brengt; per kanaal begrensd op [0,05, 6]. */
export function tintRatio(target, base) {
  _a.set(target); _b.set(base);
  const r = (t, b) => Math.min(6, Math.max(0.05, t / Math.max(1e-4, b)));
  return [r(_a.r, _b.r), r(_a.g, _b.g), r(_a.b, _b.b)];
}

/** Gevelkleur (hex) van een pand, zoals hij overdag bedoeld is (ook voor geveltoppen in facades.js). */
export function facadeHex(bld) { return facadeOf(bld).hex; }

/** Vertex-kleur (lineair) voor de muren van een pand: gevelkleur (palet of OSM) t.o.v. de neutrale textuurbasis. */
export function wallTint(bld) {
  const f = facadeOf(bld);
  return tintRatio(f.hex, f.material === 'plaster' ? PLASTER_COLOR : BRICK_BASE);
}

/**
 * Dakkleur (hex) van een pand voor bucket 0/1 (schuin) of 2 (plat). Voorrang: OSM roof:colour (expliciet) →
 * luchtfoto-klasse (bld.roofColor als classificatiesignaal, niet letterlijk: de foto heeft een groene zweem en
 * weinig verzadiging, zie roofClassFromAerial) → OSM roof:material → deterministisch palet per periode.
 */
export function roofHex(bld, bucket = 0) {
  if (bld.roofColour) return bld.roofColour;
  const farm = farmLooks.get(bld.id);
  if (farm) return bucket === 2 ? farm.roof.flat : farm.roof.pitched;
  if (!bld.roofColor && ROOF_MATERIAL_COLORS[bld.roofMaterial]) return ROOF_MATERIAL_COLORS[bld.roofMaterial];
  const r = roofChoice(bld); // met luchtfoto: klasse uit de foto, kleur uit het realistische palet
  return bucket === 2 ? r.flat : r.pitched;
}
/** Vertex-kleur voor een dakdriehoek in `bucket` (zie roofBucket): roofHex t.o.v. de bucketbasis. */
export function roofTint(bld, bucket = 0) {
  return tintRatio(roofHex(bld, bucket), ROOF_BUCKET_COLORS[bucket]);
}
/** aShop-waarde: 0 geen pui, 1 winkel, 2 horeca. */
export function shopFlag(bld) { return bld.use === 'horeca' ? 2 : bld.use === 'winkel' ? 1 : 0; }

export const ROAD_COLORS = { road: '#3a3a3c', pedestrian: '#b9a78a', cycleway: '#8c3b2e', cyclewayGrey: '#8b8b8e' };
export const GROUND_COLOR = '#cfc6b4';
export const WATER_COLOR = '#3b6e78';
export const GREEN_COLOR = '#5f8f4a';

/** Kinderkopjes: procedureel, vervangen door de CC0-foto (2 × 2 fototegels op 4 m) zodra die geladen is. */
export function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6b6560';
  g.fillRect(0, 0, 256, 256);
  const size = 16;
  for (let y = 0; y < 256; y += size) {
    for (let x = 0; x < 256; x += size) {
      const off = (y / size) % 2 ? size / 2 : 0;
      const shade = 110 + Math.floor(hash01(`${x},${y}`) * 40); // deterministisch
      g.fillStyle = `rgb(${shade},${shade - 8},${shade - 14})`;
      g.fillRect(x + off + 1, y + 1, size - 2, size - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.25, 0.25); // 1 textuur per 4 m
  tex.colorSpace = THREE.SRGBColorSpace; // vóór de eerste upload, anders blijft het interne formaat lineair
  tex.anisotropy = 4;
  loadPhoto(TEXTURES.cobble.id).then((img) => {
    if (!img) return;
    tilePhoto(g, img, 256, 256, 4 / TEXTURES.cobble.size, 4 / TEXTURES.cobble.size);
    tex.needsUpdate = true;
  });
  return tex;
}

/**
 * Procedurele bestrating (src/lib/paving.js) als DataTexture: winkelklinker (halfsteensverband + blauwgrijze banden),
 * visgraat (Grote Markt), baksteen (stoep, halfsteensverband langs de straat), tegels (30 × 30) en korrel (asfalt, grind). Herhalend, sRGB, met mipmaps en anisotrope filtering tegen moiré op afstand.
 * userData.meters = [u, v]-maat van één tegel in meters. Eén keer gemaakt, gedeeld door alle wereldtegels.
 */
let pavingTex = null, pavingPainted = null;
/**
 * Start het schilderen van de bestratingstexturen in een Web Worker (aanroepen bij het begin van het laden);
 * de promise is klaar als de pixels er zijn. Zonder worker of bij een fout schildert pavingTextures() zelf.
 */
export function preparePavingTextures() {
  if (pavingTex || pavingPainted || typeof Worker === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    let worker;
    const done = (data) => { if (data) pavingPainted = data; worker?.terminate(); resolve(); };
    try {
      worker = new Worker(new URL('./pavingWorker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => done(e.data);
      worker.onerror = () => done(null);
    } catch { done(null); }
  });
}

export function pavingTextures() {
  if (pavingTex) return pavingTex;
  const make = ({ data, width, height, meters }) => {
    const t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.userData.meters = meters;
    t.needsUpdate = true;
    return t;
  };
  const p = pavingPainted ?? {};
  pavingTex = { winkel: make(p.winkel ?? paintWinkel()), visgraat: make(p.visgraat ?? paintVisgraat()), keper: make(p.keper ?? paintKeper()), baksteen: make(p.baksteen ?? paintBaksteen()), tegel: make(p.tegel ?? paintTegel()), korrel: make(p.korrel ?? paintKorrel()) ,
    // kinderkopjes met reliëf (lib/pavingRelief.js; alleen bestrating=1): rijen en boogverband
    koppen: make(p.koppen ?? paintKoppen()), waaier: make(p.waaier ?? paintWaaier()) };
  pavingPainted = null;
  return pavingTex;
}

/** Spitsboogvenster: onderkant y0, hoogte h, breedte w, in tekenmeters. */
function lancet(g, cx, y0, w, h, fill, frame) {
  const shoulder = y0 - h + w * 0.9;
  const path = () => {
    g.beginPath();
    g.moveTo(cx - w / 2, y0);
    g.lineTo(cx - w / 2, shoulder);
    g.quadraticCurveTo(cx - w / 2, shoulder - w * 0.5, cx, y0 - h);
    g.quadraticCurveTo(cx + w / 2, shoulder - w * 0.5, cx + w / 2, shoulder);
    g.lineTo(cx + w / 2, y0);
    g.closePath();
  };
  if (frame) { g.strokeStyle = frame; g.lineWidth = 0.18; path(); g.stroke(); }
  g.fillStyle = fill; path(); g.fill();
}

const SKIN_CACHE = new Map();
const skinTextures = new Map();

/**
 * Procedurele landmark-textuur (256x256). Tekenen gebeurt in meters (g.scale), de repeat zorgt dat
 * één tegel `tw` x `th` meter beslaat; geometrie moet dus uv in meters hebben (zie scaleUv in landmarks.js).
 */
export function skinTexture(kind) {
  if (skinTextures.has(kind)) return skinTextures.get(kind);
  let tw = 6, th = 12;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const paint = (base) => { g.fillStyle = base; g.fillRect(0, 0, tw, th); };
  const hlines = (step, color, lw = 0.05) => {
    g.fillStyle = color;
    for (let y = 0; y < th; y += step) g.fillRect(0, y, tw, lw);
  };
  switch (kind) {
    case 'martinitoren':
    case 'martinikerk': {
      const tall = kind === 'martinitoren';
      th = tall ? 12 : 8;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#d9caa3'); hlines(1.2, '#b9a982');
      lancet(g, tw / 2, tall ? 9 : 6.5, 1.5, tall ? 6 : 4, '#3b3326', '#b9a982');
      break;
    }
    case 'aakerk': {
      th = 12;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#d2b57a'); hlines(0.6, '#b3955c');
      lancet(g, tw / 2, 10.5, 2, 8, '#2f2a24', '#efe2bd');
      break;
    }
    case 'forum': {
      tw = 3; th = 4;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#e3e3df');
      g.fillStyle = '#b4b4b0'; g.fillRect(0, 0, 0.05, th); g.fillRect(0, 0, tw, 0.05); // panelvoegen
      g.fillStyle = '#4a5560';
      g.fillRect(0.55, 0.8, 0.5, 2.4); g.fillRect(1.95, 0.8, 0.5, 2.4);
      break;
    }
    case 'academiegebouw': {
      tw = 4; th = 5.4;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#a94e38'); hlines(0.25, '#8e3f2d', 0.04);
      g.fillStyle = '#f1ede4';
      for (let y = 0; y < th; y += 1.8) g.fillRect(0, y, tw, 0.2); // zandsteen speklagen om de 1,8 m
      g.fillRect(tw / 2 - 0.95, 0.6, 1.9, 4.3); // kozijn: hoog raam op de verdieping
      g.fillStyle = '#2a3140'; g.fillRect(tw / 2 - 0.8, 0.75, 1.6, 4);
      g.fillStyle = '#f1ede4'; g.fillRect(tw / 2 - 0.8, 2.7, 1.6, 0.12); // kalf
      break;
    }
    case 'martinikerk2': {
      tw = 6; th = 25;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#a8553d'); hlines(0.3, '#8a4431', 0.05);
      lancet(g, tw / 2, 22, 2.5, 10, '#2c2a2e', '#d9caa3'); // spitsboograam 2,5 x 10 m
      g.fillStyle = '#d9caa3'; g.fillRect(0, 0, tw, 0.4); g.fillRect(0, th - 3.2, tw, 0.25);
      break;
    }
    case 'korenbeurs': {
      tw = 4; th = 8;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#efe8d8'); hlines(0.5, '#e0d8c3', 0.04);
      g.fillStyle = '#d3cab2'; g.fillRect(0, 0, tw, 0.3); g.fillRect(0, th - 0.2, tw, 0.2);
      g.fillStyle = '#d3cab2'; g.fillRect(tw / 2 - 0.85, 1.5, 1.7, 5);
      g.fillStyle = '#3a3f4a'; g.fillRect(tw / 2 - 0.7, 1.65, 1.4, 4.7);
      break;
    }
    case 'nieuwekerk': {
      tw = 5; th = 18;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#9c4a36'); hlines(0.3, '#7f3a2a', 0.05);
      lancet(g, tw / 2, 14, 1.6, 8, '#2c2a2e', '#d9caa3');
      g.fillStyle = '#d9caa3'; g.fillRect(0, 0, tw, 0.3);
      break;
    }
    case 'prinsenhof': {
      tw = 4; th = 6; // rode baksteen #8c3b2e, witte speklagen om de 1,2 m, kleine ramen
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#8c3b2e'); hlines(0.25, '#762f24', 0.04);
      g.fillStyle = '#f1ede4';
      for (let y = 0; y < th; y += 1.2) g.fillRect(0, y, tw, 0.14);
      g.fillStyle = '#e8e0cf'; g.fillRect(tw / 2 - 0.5, 2.5, 1, 1.6);
      g.fillStyle = '#2a3140'; g.fillRect(tw / 2 - 0.4, 2.6, 0.8, 1.4);
      break;
    }
    case 'ub': {
      tw = 6; th = 3.4; // roodbruine baksteen #9b4a3c, witte betonbanden per verdieping, doorlopende raamstrook
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#9b4a3c'); hlines(0.25, '#823d31', 0.04);
      g.fillStyle = '#2a3340'; g.fillRect(0, 0.75, tw, 1.5);
      g.fillStyle = '#d9d6cc'; g.fillRect(0, 0.7, tw, 0.06); g.fillRect(0, 2.25, tw, 0.06);
      g.fillStyle = '#4a5666'; for (let x = 0; x < tw; x += 1.5) g.fillRect(x, 0.75, 0.05, 1.5); // stijlen
      g.fillStyle = '#ece8de'; g.fillRect(0, 2.95, tw, 0.45); // betonband op verdiepingshoogte
      break;
    }
    case 'stadhuis': {
      tw = 5; th = 6;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#f1ede4');
      g.fillStyle = '#d6d0c2'; g.fillRect(0, 0, tw, 0.08);
      g.fillStyle = '#c6c0b0'; g.fillRect(tw / 2 - 0.95, 0.9, 1.9, 4.2);
      g.fillStyle = '#2a3140'; g.fillRect(tw / 2 - 0.8, 1, 1.6, 4);
      break;
    }
    case 'station': {
      tw = 4.5; th = 5.5; // neorenaissance: rode baksteen, zandstenen banden, rondboogvenster 3 m hoog
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#8c3b2e'); hlines(0.25, '#76301f', 0.04);
      g.fillStyle = '#d9cfb8'; g.fillRect(0, 0, tw, 0.35); g.fillRect(0, th - 0.9, tw, 0.25); // banden
      const ww = 1.8, wy0 = th - 1.2, wy1 = wy0 - 3, cx = tw / 2; // onderkant 1,2 m boven de tegelvoet
      const arch = (w, grow) => {
        g.beginPath();
        g.moveTo(cx - w / 2, wy0 + grow); g.lineTo(cx - w / 2, wy1 + w / 2);
        g.arc(cx, wy1 + w / 2, w / 2, Math.PI, 0); g.lineTo(cx + w / 2, wy0 + grow); g.closePath(); g.fill();
      };
      g.fillStyle = '#d9cfb8'; arch(ww + 0.36, 0.1); // zandstenen omlijsting
      g.fillStyle = '#26303b'; arch(ww, 0);
      g.fillStyle = '#d9cfb8'; g.fillRect(cx - 0.04, wy1 + ww / 2, 0.08, 3 - ww / 2); g.fillRect(cx - ww / 2, wy0 - 1.1, ww, 0.07); // roedes
      break;
    }
    default:
      g.fillStyle = '#cccccc'; g.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / tw, 1 / th);
  tex.colorSpace = THREE.SRGBColorSpace;
  skinTextures.set(kind, tex);
  return tex;
}

export function skinMaterial(kind) {
  if (!SKIN_CACHE.has(kind)) SKIN_CACHE.set(kind, new THREE.MeshLambertMaterial({ map: skinTexture(kind) }));
  return SKIN_CACHE.get(kind);
}

export const QUAY_COLOR = '#5a4034';
/** Baksteen met voegen voor kademuren; uv in meters (1 m × 1 m = 4 stenen × 8 lagen). Wit/grijs: kleur komt van het materiaal. */
export function quayTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#9a9288'; // voeg
  g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 16 : 0;
    for (let col = -1; col < 5; col++) {
      const v = 205 + ((row * 7 + col * 13) % 5) * 10; // lichte variatie per steen
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
/** Tileable hoogteruis (som van sinussen met gehele frequenties) -> normal-map, 256x256. */
let waterNormal = null;
export function waterNormalTexture() {
  if (waterNormal) return waterNormal;
  const N = 256, h = new Float32Array(N * N);
  const waves = [[3, 1, 0.5], [2, 5, 0.9], [7, 3, 2.1], [5, 11, 4.0], [13, 6, 1.3], [9, 17, 5.2]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (const [fx, fy, ph] of waves) v += Math.sin(((fx * x + fy * y) / N) * 2 * Math.PI + ph) / Math.hypot(fx, fy);
    h[y * N + x] = v;
  }
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 12, dy = (at(x, y + 1) - at(x, y - 1)) * 12;
    const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  waterNormal = new THREE.CanvasTexture(c);
  waterNormal.wrapS = waterNormal.wrapT = THREE.RepeatWrapping;
  return waterNormal;
}
/** uv-scroll 0,02 per seconde. */
export function scrollWater(dt) {
  if (!waterNormal) return;
  waterNormal.offset.x = (waterNormal.offset.x + 0.02 * dt) % 1;
}
export const WATER_UV_METERS = 8; // één normal-map tegel per 8 m
