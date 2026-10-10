import * as THREE from 'three';
import { WINDOW_UNIFORMS, WINDOW_GATE_GLSL, WINDOW_TINT_GLSL, registerLitMaterial } from '../materials.js';

/**
 * Procedurele gevels rond de Grote Markt (taak 17).
 *
 * BAG-panden: één atlas-textuur voor alle vier de pleinwand-stijlen, zodat ze samen één mesh (één draw call)
 * vormen. De atlas is TW m breed (herhaalt horizontaal) en heeft per stijl een band van BAND m hoog:
 *   v = band * BAND + PAD + y   voor muurhoogte y ∈ [-PAD, FACADE_TOP)
 *   v ∈ [band * BAND + TRIM_V0, band * BAND + TRIM_V1]  = 'trim' (daklijst/trapgevel-steen), zie trimV().
 * Alles in meters, PX texels per meter; muur-uv komt uit addWallUv (u = meters langs de gevel, v = hoogte).
 *
 * Stadhuis (landmark): eigen textuur, tegel 4,2 x 18 m (pilasterafstand x gevelhoogte), zie stadhuisTexture().
 */
export const PX = 16;
export const TW = 9; // 2 arcadebogen (4,5 m), 3 traveeën van 3 m, 5 ramen van 1,8 m
export const BAND = 48;
const PAD = 4;
export const FACADE_TOP = 40; // hoogste BAG-muur rond het plein: Het Groot Handelshuis, 39,5 m
const TRIM_V0 = PAD + FACADE_TOP + 0.5, TRIM_V1 = BAND - 0.5;

export const STYLES = ['goudkantoor', 'noordwand', 'oostwand', 'zuidwand'];
export const STYLE_COLORS = {
  stadhuis: '#f3efe6', goudkantoor: '#9c3f2c', noordwand: '#8f4e3a', oostwand: '#d9c9ad', zuidwand: '#a8503a',
};
const SANDSTONE = '#e2d4b0';
const CONCRETE = '#d8d2c6';
const GLASS = '#2a3140';
const ARCADE = '#2b2420'; // donkere boogopeningen (noordwand)

/** v-offset die muurhoogte y=0 op de grond van de band van `style` legt. */
export function bandOffset(style) {
  return STYLES.indexOf(style) * BAND + PAD;
}
/** v-bereik [v0, v1] van het trim-vlak van `style` (effen daklijst-/trapgevelsteen). */
export function trimV(style) {
  const b = STYLES.indexOf(style) * BAND;
  return [b + TRIM_V0, b + TRIM_V1];
}

/** Tekenhulp in meters: (u, y) met y omhoog vanaf de grond van de band. */
function painter(g, y0) {
  return {
    rect(color, x, y, w, h) { g.fillStyle = color; g.fillRect(x, y0 + y, w, h); },
    /** Over de hele tegelbreedte herhaald met stap `dx` (start x0). */
    each(dx, x0, fn) { for (let x = x0; x < TW - 1e-6; x += dx) fn(x); },
    arch(color, cx, y, w, h) { // opening w breed, h hoog, halfronde bovenkant
      const r = w / 2;
      g.fillStyle = color;
      g.fillRect(cx - r, y0 + y, w, h - r);
      g.beginPath();
      g.arc(cx, y0 + y + h - r, r, 0, Math.PI);
      g.fill();
    },
  };
}

function paintGoudkantoor(p) {
  const brick = STYLE_COLORS.goudkantoor;
  p.rect(brick, 0, -PAD, TW, BAND);
  // voegen en speklagen ook in het trim-vlak (trapgevel-treden)
  for (let y = 0.5; y < BAND - PAD; y += 0.5) p.rect('#86351f', 0, y, TW, 0.03);
  for (let y = 1.5; y < BAND - PAD; y += 1.5) p.rect(SANDSTONE, 0, y - 0.12, TW, 0.24); // speklagen om de 1,5 m
  // kruiskozijnen 1,3 x 2,2 m in zandstenen omlijsting, 3 traveeën per tegel, verdiepingen om de 3,5 m
  p.each(3, 0, (x) => {
    for (let fl = 0; fl * 3.5 + 0.9 + 2.4 < FACADE_TOP; fl++) { // niet in het trim-vlak (trapgevel)
      const cx = x + 1.5, y = fl * 3.5 + 0.9;
      p.rect(SANDSTONE, cx - 0.85, y - 0.2, 1.7, 2.6);
      p.rect(GLASS, cx - 0.65, y, 1.3, 2.2);
      p.rect(SANDSTONE, cx - 0.06, y, 0.12, 2.2); // kruis
      p.rect(SANDSTONE, cx - 0.65, y + 1.4, 1.3, 0.1);
    }
  });
}

function paintNoordwand(p) {
  const brick = STYLE_COLORS.noordwand;
  p.rect(brick, 0, -PAD, TW, BAND);
  for (let y = 0.6; y < FACADE_TOP; y += 0.6) p.rect('#7d4332', 0, y, TW, 0.03);
  // arcade: donkere boogopeningen 3 m breed om de 4,5 m, tot 4 m hoog; betonnen lijst erboven
  p.each(4.5, 0, (x) => p.arch(ARCADE, x + 2.25, -PAD, 3, 4 + PAD));
  p.rect(CONCRETE, 0, 4.3, TW, 0.3);
  // daarboven lagen ramen 1,2 x 1,8 m in een regelmatig raster (1,5 m), verdiepingen van 3,2 m
  p.each(1.5, 0, (x) => {
    for (let y = 5.4; y + 1.8 < FACADE_TOP; y += 3.2) {
      p.rect(CONCRETE, x + 0.1, y - 0.1, 1.3, 0.1); // betonnen onderdorpel
      p.rect(GLASS, x + 0.15, y, 1.2, 1.8);
    }
  });
}

function paintOostwand(p) {
  p.rect(STYLE_COLORS.oostwand, 0, -PAD, TW, BAND);
  for (let y = 0.3; y < FACADE_TOP; y += 0.3) p.rect('#cdbc9f', 0, y, TW, 0.02);
  // grote ramen 2 x 2,4 m in een strak raster van 3 x 3,2 m, geen lijsten
  p.each(3, 0, (x) => {
    for (let y = 0.4; y + 2.4 < FACADE_TOP; y += 3.2) p.rect(GLASS, x + 0.5, y, 2, 2.4);
  });
}

function paintZuidwand(p) {
  p.rect(STYLE_COLORS.zuidwand, 0, -PAD, TW, BAND);
  for (let y = 0.5; y < FACADE_TOP; y += 0.5) p.rect('#8f4230', 0, y, TW, 0.03);
  for (let y = 3; y < FACADE_TOP; y += 3) p.rect('#eadfc8', 0, y - 0.15, TW, 0.3); // lichte banden om de 3 m
  // kleine ramen 1 x 1,6 m, 5 per tegel, één per band van 3 m
  p.each(1.8, 0, (x) => {
    for (let y = 0.7; y + 1.6 < FACADE_TOP; y += 3) p.rect(GLASS, x + 0.4, y, 1, 1.6);
  });
}

const PAINT = { goudkantoor: paintGoudkantoor, noordwand: paintNoordwand, oostwand: paintOostwand, zuidwand: paintZuidwand };
const TRIM = { goudkantoor: null, noordwand: CONCRETE, oostwand: '#cfc0a4', zuidwand: '#eadfc8' };

let atlas = null;
/** Lazy (canvas). RepeatWrapping in u, ClampToEdge in v. */
export function groteMarktAtlas() {
  if (atlas) return atlas;
  const H = STYLES.length * BAND;
  const c = document.createElement('canvas');
  c.width = TW * PX; c.height = H * PX;
  const g = c.getContext('2d');
  STYLES.forEach((style, i) => {
    g.save();
    // canvas-y omlaag; v omhoog: spiegel zodat (u, v) in meters direct tekent
    g.setTransform(PX, 0, 0, -PX, 0, H * PX);
    g.beginPath(); g.rect(0, i * BAND, TW, BAND); g.clip();
    PAINT[style](painter(g, i * BAND + PAD));
    if (TRIM[style]) { g.fillStyle = TRIM[style]; g.fillRect(0, i * BAND + PAD + FACADE_TOP, TW, BAND - PAD - FACADE_TOP); }
    g.restore();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1 / TW, 1 / H);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  atlas = tex;
  return tex;
}

/**
 * Raamindeling per stijl voor de nachtverlichting (meters): [raamas, verdiepingshoogte, hoogte waar de eerste
 * verdieping begint]. Elke cel (as × verdieping) bevat precies één raam, zie de paint-functies hierboven.
 */
export const WINDOW_GRID = { goudkantoor: [3, 3.5, 0.5], noordwand: [1.5, 3.2, 5.0], oostwand: [3, 3.2, 0], zuidwand: [1.8, 3, 0.3] };
/** Aandeel ramen dat 's avonds aangaat (de rest blijft donker). */
export const GM_LIT_FRACTION = 0.45;

/** Hash 0..1 van een pand-id (voor het attribuut aSeed: per pand andere raamtijden). */
export function buildingSeed(id) {
  let h = Math.imul((Number(id) | 0) ^ 0x9e3779b9, 2654435761);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Nachtversie van de atlas: rood = raamglas, groen = winkels achter de arcade; de rest zwart. */
function glowAtlas() {
  const src = groteMarktAtlas().image;
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  const gc = rgb(GLASS), ac = rgb(ARCADE);
  const near = (i, col) => Math.abs(d[i] - col[0]) + Math.abs(d[i + 1] - col[1]) + Math.abs(d[i + 2] - col[2]) < 12;
  for (let i = 0; i < d.length; i += 4) {
    const w = near(i, gc), a = !w && near(i, ac);
    d[i] = w ? 255 : 0; d[i + 1] = a ? 255 : 0; d[i + 2] = 0; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.copy(groteMarktAtlas().repeat);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

const cfgGlsl = (k) => `vec3(${WINDOW_GRID[k].map((v) => v.toFixed(2)).join(', ')})`;
let atlasMat = null;
/**
 * Pleinwanden: atlas + 's nachts verlichte ramen. Per raam (cel uit WINDOW_GRID) en per pand (attribuut aSeed)
 * een eigen aan-/uit-tijd (windowGate, zelfde als de gevelgenerator); de daycycle zet de emissiveIntensity.
 */
export function groteMarktMaterial() {
  if (atlasMat) return atlasMat;
  atlasMat = new THREE.MeshLambertMaterial({ map: groteMarktAtlas(), emissiveMap: glowAtlas(), emissive: '#ffd890', emissiveIntensity: 0 });
  atlasMat.name = 'grotemarkt-gevels';
  atlasMat.onBeforeCompile = (sh) => {
    sh.uniforms.uHour = WINDOW_UNIFORMS.uHour;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSeed;\nvarying float vSeed;\nvarying vec2 vGmUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeed = aSeed;\nvGmUv = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uHour;\nvarying float vSeed;\nvarying vec2 vGmUv;\n${WINDOW_GATE_GLSL}${WINDOW_TINT_GLSL}`)
      .replace('#include <emissivemap_fragment>', `
{
  vec2 gmG = texture2D(emissiveMap, vEmissiveMapUv).rg;
  float band = floor(vGmUv.y / ${BAND.toFixed(1)});
  float y = vGmUv.y - band * ${BAND.toFixed(1)} - ${PAD.toFixed(1)};
  vec3 cfg = band < 0.5 ? ${cfgGlsl('goudkantoor')} : band < 1.5 ? ${cfgGlsl('noordwand')} : band < 2.5 ? ${cfgGlsl('oostwand')} : ${cfgGlsl('zuidwand')};
  vec2 cell = vec2(floor(vGmUv.x / cfg.x), floor((y - cfg.z) / cfg.y));
  float s = vSeed * 251.0;
  float gate = windowGate(uHour, vSeed, wgHash(vec3(cell, s)), wgHash(vec3(cell + 11.0, s)), wgHash(vec3(cell + 23.0, s)));
  float lit = step(wgHash(vec3(cell + 5.0, s + 3.0)), ${GM_LIT_FRACTION.toFixed(2)});
  // winkels onder de arcade: per boog (4,5 m) aan, de meeste tot sluitingstijd
  float bay = floor(vGmUv.x / 4.5);
  float shop = windowGate(uHour, vSeed, wgHash(vec3(bay, 1.0, s)), wgHash(vec3(bay, 2.0, s)), wgHash(vec3(bay, 3.0, s)));
  totalEmissiveRadiance *= gmG.r * lit * gate * windowTint(wgHash(vec3(cell + 41.0, s))) + gmG.g * 0.55 * shop;
}`);
  };
  atlasMat.customProgramCacheKey = () => 'grotemarkt-ramen';
  registerLitMaterial(atlasMat);
  return atlasMat;
}

let stadhuisTex = null;
/**
 * Stadhuis: wit pleister, rustica-voegen om de 0,6 m op de begane grond, lichtgrijze pilasters om de 4,2 m,
 * hoge ramen 1,4 x 3,2 m met donkere kozijnen op 2 verdiepingen. Tegel 4,2 x 18 m (extrude-uv: meters).
 */
export function stadhuisTexture() {
  if (stadhuisTex) return stadhuisTex;
  const tw = 4.2, th = 18, px = 32;
  const c = document.createElement('canvas');
  c.width = Math.round(tw * px); c.height = th * px;
  const g = c.getContext('2d');
  g.setTransform(c.width / tw, 0, 0, -px, 0, th * px);
  const rect = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  rect(STYLE_COLORS.stadhuis, 0, 0, tw, th);
  for (let y = 0.6; y < 5; y += 0.6) rect('#c9c2b2', 0, y - 0.03, tw, 0.06); // rustica
  rect('#e4dfd3', 0, 4.9, tw, 0.35); // waterlijst boven de begane grond
  rect('#dcd8cf', 0, 5.25, 0.6, th - 5.25); // pilaster (begint boven de rustica)
  rect('#c9c4b8', 0.6, 5.25, 0.04, th - 5.25);
  rect('#e4dfd3', 0, 16.4, tw, 0.6); // kroonlijst
  const cx = tw / 2 + 0.3;
  const win = (y, h) => {
    rect('#e9e4d8', cx - 0.95, y - 0.25, 1.9, h + 0.5); // lichte omlijsting
    rect('#2b2b2e', cx - 0.7, y, 1.4, h); // donker kozijn
    rect('#55657a', cx - 0.58, y + 0.12, 1.16, h - 0.24); // glas
    rect('#2b2b2e', cx - 0.03, y, 0.06, h);
    for (let k = 1; k < 4; k++) rect('#2b2b2e', cx - 0.7, y + (k * h) / 4, 1.4, 0.05);
  };
  win(1.4, 2.4); // begane grond in de rustica
  win(6.3, 3.2);
  win(11.3, 3.2);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / tw, 1 / th);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  stadhuisTex = tex;
  return tex;
}

let stadhuisMat = null;
export function stadhuisMaterial() {
  if (!stadhuisMat) stadhuisMat = new THREE.MeshLambertMaterial({ map: stadhuisTexture() });
  return stadhuisMat;
}

/**
 * Doos langs een gevelzijde a→b: lengte langs de zijde, `depth` loodrecht (normaal n naar buiten, middelpunt
 * `out` m buiten de muurlijn), y0..y1. Non-indexed met normaal en uv in het trim-vlak van `style`
 * (u = meters langs de doos, v = trimV + hoogte binnen de doos, geklemd op het trim-vlak).
 */
export function edgeBox(a, b, n, { y0, y1, depth, out = 0, extend = 0, style }) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  const geo = new THREE.BoxGeometry(len + 2 * extend, y1 - y0, depth).toNonIndexed();
  geo.rotateY(-Math.atan2(dz, dx));
  geo.translate((a[0] + b[0]) / 2 + n[0] * out, (y0 + y1) / 2, (a[1] + b[1]) / 2 + n[1] * out);
  const [v0, v1] = trimV(style);
  const pos = geo.attributes.position.array, uv = geo.attributes.uv.array;
  const ux = dx / len, uz = dz / len;
  for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
    uv[j] = pos[i] * ux + pos[i + 2] * uz;
    uv[j + 1] = Math.min(v1, v0 + (pos[i + 1] - y0));
  }
  return geo;
}
