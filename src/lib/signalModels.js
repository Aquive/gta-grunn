// Nederlandse verkeerslichten (VRI): geometrie van mast/kasten en van de lampen, plus de pure keuzes (variant, kant,
// instancekleur). furniture.js bouwt er per variant twee InstancedMeshes van: `verkeerslichten-<v>` (mast, kasten,
// achterplaten, kappen, drukknopkastje; MeshStandardMaterial met vertexkleuren) en `verkeerslichten-<v>-lampen` (alle
// lampen; eigen shader, zie signalLampMaterial). Zo blijven het 4 draw calls (eerst: paal + rood + geel + groen).
//
// Lokaal: voet op y = 0, ±z = langs de weg (de hoofdkasten kijken beide kanten op), +x = naar de rijbaan (arm, voetgangerslicht).
// Lampen dragen een vertexattribuut `aSlot` (vec4: gewichten voor [rood, geel, groen] van de autofase + vaste term) en `aDot`
// (wachttijdvoorspeller: fractie 0..1 van de stip in de ring, −1 = geen stip). De instancekleur codeert de fase:
// r = rood (0,5 + 0,5 × resterende roodtijd), g = geel, b = groen (signalInstanceColour).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Masthoogte van de gewone paal en van de armmast; armlengte over de rijbaan (m). */
export const SIGNAL_POST_H = 3.55;
export const SIGNAL_ARM_MAST_H = 6.3;
/** Hoogte van de bovenarm; de armkast hangt eronder (onderkant ~4,6 m boven de weg). */
export const SIGNAL_ARM_Y = 6.0;
export const SIGNAL_ARM_LENGTH = 4.6;
/** Rijbaanbreedte (m) vanaf waar een kruising een mast met bovenarm krijgt. */
export const SIGNAL_ARM_MIN_WIDTH = 9;

/** Hoogtes (m) van de lampen in de hoofdkast (rood boven) en in de fietskast. */
export const MAIN_LAMP_Y = Object.freeze([3.33, 3.05, 2.77]);
export const BIKE_LAMP_Y = Object.freeze([2.6, 2.36, 2.12]);
export const PED_LAMP_Y = Object.freeze([1.92, 1.68]);
/** Aantal stippen in de wachttijdvoorspeller rond het rode fietslicht. */
export const WAIT_DOTS = 12;

const BLACK = '#121314', PLATE = '#0c0c0d', RIM = '#f2f2ee', MAST = '#5f6569', DARK = '#2a2d30', BOX = '#c8c6bb', LENS = '#060606';
const LIT = Object.freeze({ red: '#ff2a12', amber: '#ffae12', green: '#14e07a', wacht: '#ffe2c0', dot: '#fff1c8' });
/** aSlot-waarden: rood/geel/groen volgen de autofase; voetganger rood = niet-rood van de auto, voetganger groen = rood van de auto. */
export const SLOT = Object.freeze({ red: [1, 0, 0, 0], amber: [0, 1, 0, 0], green: [0, 0, 1, 0], pedRed: [-1, 0, 0, 1], pedGreen: [1, 0, 0, 0] });

// ---- pure keuzes -----------------------------------------------------------------------------------------------

/** 'arm' (mast met bovenarm) bij brede rijbanen, anders 'post'. */
export const signalVariant = (roadWidth) => (roadWidth >= SIGNAL_ARM_MIN_WIDTH ? 'arm' : 'post');

/** Minimale afstand (m) tussen twee armmasten: per kruising hooguit een paar, de rest blijft een gewone paal. */
export const SIGNAL_ARM_SPACING = 18;

/** Variant per verkeerslicht ({x, z, roadWidth}): 'arm' bij brede rijbanen, maar niet binnen SIGNAL_ARM_SPACING van een andere arm. */
export function signalVariants(signals, spacing = SIGNAL_ARM_SPACING) {
  const arms = [];
  return signals.map((s) => {
    if (signalVariant(s.roadWidth ?? 0) !== 'arm' || arms.some((a) => Math.hypot(a.x - s.x, a.z - s.z) < spacing)) return 'post';
    arms.push(s);
    return 'arm';
  });
}

/**
 * Rotatie om y zodat lokale ±z langs de weg (fx, fz) ligt en lokale +x naar de rijbaan wijst; (nx, nz) = normaal van de weg
 * naar de paal (placement.js toRoadside). Zonder normaal: alleen langs de weg.
 */
export function signalRotation(fx, fz, nx = 0, nz = 0) {
  const th = Math.atan2(fx, fz);
  // lokale +x in wereld-xz na Ry(th) = (cos th, −sin th) = (fz, −fx); de rijbaan ligt in richting −n
  const toward = fz * -nx + -fx * -nz;
  return toward < 0 ? th + Math.PI : th;
}

/** Instancekleur [r, g, b] voor de lampenshader: fase + resterende roodtijd (0..1, voor de wachttijdvoorspeller). */
export function signalInstanceColour(state, redLeft = 0) {
  return [state === 'red' ? 0.5 + 0.5 * Math.max(0, Math.min(1, redLeft)) : 0, state === 'amber' ? 1 : 0, state === 'green' ? 1 : 0];
}

/** Welke lampen branden bij deze instancekleur (zelfde formule als de shader; voor tests en debug). */
export function lampOn(slot, colour, dot = -1) {
  const f = colour.map((c) => (c >= 0.5 ? 1 : 0));
  let on = Math.max(0, Math.min(1, f[0] * slot[0] + f[1] * slot[1] + f[2] * slot[2] + slot[3]));
  if (dot >= 0) on *= dot <= Math.max(0, Math.min(1, (colour[0] - 0.5) * 2)) ? 1 : 0;
  return on;
}

// ---- geometrie -------------------------------------------------------------------------------------------------

function finish(geo, colour, slot = null, dot = -1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  const n = g.attributes.position.count, c = new THREE.Color(colour), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (slot) {
    const s = new Float32Array(n * 4), d = new Float32Array(n).fill(dot);
    for (let i = 0; i < n; i++) s.set(slot, i * 4);
    g.setAttribute('aSlot', new THREE.BufferAttribute(s, 4));
    g.setAttribute('aDot', new THREE.BufferAttribute(d, 1));
  }
  return g;
}
const box = (w, h, d, x, y, z, colour) => finish(new THREE.BoxGeometry(w, h, d).translate(x, y, z), colour);
const cyl = (rt, rb, h, x, y, z, colour, seg = 10) => finish(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z), colour);
const merge = (parts) => mergeGeometries(parts);

/** Zet een geometrie die naar +z kijkt (lensvlak) om naar richting `face` ('+z' | '-z' | '+x' | '-x') en schuift haar naar (x, y, z). */
function facing(g, face, x, y, z) {
  const ry = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[face];
  return g.rotateY(ry).translate(x, y, z);
}

/** Rechthoekje in het lensvlak (x, y), gedraaid om z. */
const bar = (w, h, x, y, a = 0) => new THREE.PlaneGeometry(w, h).rotateZ(a).translate(x, y, 0);
/** Staafje tussen twee punten in het lensvlak. */
const stroke = (x0, y0, x1, y1, w) => bar(Math.hypot(x1 - x0, y1 - y0), w, (x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, x1 - x0));
/** Ring van `n` staafjes in het lensvlak. */
function ring(r, w, cx, cy, n = 8) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
    out.push(stroke(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, w));
  }
  return out;
}
const flat = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));

/** Fietssymbool (silhouet, ~0,11 m breed) in het lensvlak rond (0, 0). */
export function bikeSymbol() {
  const w = 0.011, rw = 0.021;
  return flat([
    ...ring(rw, w, -0.03, -0.014, 8), ...ring(rw, w, 0.03, -0.014, 8),
    stroke(-0.03, -0.014, -0.004, 0.012, w), stroke(-0.004, 0.012, 0.022, 0.012, w), stroke(0.022, 0.012, 0.03, -0.014, w), // achtervork, bovenbuis, voorvork
    stroke(-0.03, -0.014, 0.004, -0.014, w), stroke(0.004, -0.014, -0.004, 0.012, w), // ketting- en zitbuis
    stroke(-0.012, 0.024, 0.004, 0.024, w), stroke(0.022, 0.012, 0.02, 0.03, w), stroke(0.014, 0.03, 0.028, 0.03, w), // zadel, stuurpen, stuur
  ]);
}

/** Staand (rood) of lopend (groen) poppetje in het lensvlak rond (0, 0), ~0,15 m hoog. */
export function pedSymbol(walking) {
  const w = 0.02;
  if (!walking) {
    return flat([
      new THREE.CircleGeometry(0.016, 8).translate(0, 0.058, 0),
      bar(0.036, 0.062, 0, 0.012), // romp
      bar(0.012, 0.058, -0.025, 0.012), bar(0.012, 0.058, 0.025, 0.012), // armen langs het lijf
      bar(0.014, 0.06, -0.009, -0.048), bar(0.014, 0.06, 0.009, -0.048), // benen
    ]);
  }
  return flat([
    new THREE.CircleGeometry(0.016, 8).translate(0.006, 0.058, 0),
    stroke(0.004, 0.038, -0.004, -0.012, 0.03), // romp licht voorover
    stroke(0.0, 0.03, 0.03, 0.006, w * 0.6), stroke(0.0, 0.03, -0.028, 0.008, w * 0.6), // armen zwaaien
    stroke(-0.004, -0.012, 0.03, -0.072, w * 0.75), stroke(-0.004, -0.012, -0.03, -0.072, w * 0.75), // benen gespreid
  ]);
}

/** Hoofdkast met achterplaat (witte rand) en kappen, twee kanten (±z), midden op hoogte yc en positie x. */
function mainHead(x, yc, ys) {
  const parts = [
    box(0.56, 1.16, 0.02, x, yc, 0, RIM), // achterplaat: witte rand
    box(0.5, 1.1, 0.032, x, yc, 0, PLATE), // zwart vlak
    box(0.3, 0.9, 0.36, x, yc, 0, BLACK), // twee kasten rug aan rug
  ];
  for (const y of ys) for (const s of [1, -1]) {
    parts.push(box(0.23, 0.012, 0.15, x, y + 0.11, s * 0.255, BLACK)); // kap: dak
    parts.push(box(0.012, 0.11, 0.15, x - 0.11, y + 0.055, s * 0.255, BLACK), box(0.012, 0.11, 0.15, x + 0.11, y + 0.055, s * 0.255, BLACK)); // kap: zijkanten
  }
  return parts;
}
/** Lenzen van een hoofdkast (lampen-mesh), beide kanten. */
function mainLenses(x, ys) {
  const out = [];
  ys.forEach((y, k) => {
    const [col, slot] = [[LIT.red, SLOT.red], [LIT.amber, SLOT.amber], [LIT.green, SLOT.green]][k];
    for (const face of ['+z', '-z']) out.push(finish(facing(new THREE.CircleGeometry(0.1, 14), face, x, y, face === '+z' ? 0.182 : -0.182), col, slot));
  });
  return out;
}

/** Mast, kasten, platen, kappen en drukknopkastje (poles-mesh). `arm`: mast met bovenarm over de rijbaan (+x). */
export function signalPoleGeometry({ arm = false } = {}) {
  const h = arm ? SIGNAL_ARM_MAST_H : SIGNAL_POST_H;
  const parts = [
    cyl(0.13, 0.13, 0.06, 0, 0.03, 0, DARK, 10), // voetplaat
    cyl(arm ? 0.075 : 0.055, arm ? 0.095 : 0.06, h, 0, h / 2, 0, MAST, 10), // mast
    cyl(arm ? 0.08 : 0.06, arm ? 0.08 : 0.06, 0.03, 0, h + 0.015, 0, DARK, 10), // kopdop
    ...mainHead(0, 3.05, MAIN_LAMP_Y),
    // fietskast (twee kanten) met zwarte lensschijven
    box(0.26, 0.76, 0.2, 0, 2.36, 0, BLACK),
    // voetgangerskast (naar de rijbaan, +x) met kappen
    box(0.18, 0.56, 0.24, 0.145, 1.8, 0, BLACK),
    // drukknopkastje (naar de stoep, −x): kast, zwarte knopschijf, tekstvlak
    box(0.1, 0.3, 0.13, -0.105, 1.1, 0, BOX),
    finish(facing(new THREE.CircleGeometry(0.03, 10), '-x', -0.157, 1.04, 0), DARK),
  ];
  for (const y of BIKE_LAMP_Y) for (const face of ['+z', '-z']) {
    parts.push(finish(facing(new THREE.CircleGeometry(y === BIKE_LAMP_Y[0] ? 0.115 : 0.075, 14), face, 0, y, face === '+z' ? 0.101 : -0.101), LENS));
  }
  for (const y of PED_LAMP_Y) {
    parts.push(finish(facing(new THREE.CircleGeometry(0.1, 14), '+x', 0.236, y, 0), LENS));
    parts.push(box(0.15, 0.012, 0.23, 0.31, y + 0.11, 0, BLACK)); // kap
  }
  if (arm) {
    const L = SIGNAL_ARM_LENGTH, ya = SIGNAL_ARM_Y;
    const a = new THREE.CylinderGeometry(0.05, 0.06, L, 8).rotateZ(-Math.PI / 2).translate(L / 2, ya, 0);
    parts.push(finish(a, MAST));
    const brace = new THREE.CylinderGeometry(0.03, 0.03, 1.55, 6).rotateZ(-Math.atan2(1.4, 0.6)).translate(0.7, ya - 0.3, 0);
    parts.push(finish(brace, MAST));
    parts.push(box(0.04, 0.2, 0.04, L - 0.3, ya - 0.1, 0, DARK)); // ophangbeugel
    parts.push(...mainHead(L - 0.3, ya - 0.78, MAIN_LAMP_Y.map((y) => y - 3.05 + ya - 0.78)));
  }
  return merge(parts);
}

/** Alle lampen (lampen-mesh) met aSlot/aDot; lit = vertexkleur. */
export function signalLampGeometry({ arm = false } = {}) {
  const parts = [...mainLenses(0, MAIN_LAMP_Y)];
  // fietslichten: fietssymbool in de fasekleur; rond het rode licht de wachttijdvoorspeller
  const bikeSlots = [[LIT.red, SLOT.red], [LIT.amber, SLOT.amber], [LIT.green, SLOT.green]];
  BIKE_LAMP_Y.forEach((y, k) => {
    for (const face of ['+z', '-z']) {
      const z = face === '+z' ? 0.103 : -0.103;
      parts.push(finish(facing(bikeSymbol().scale(1.05, 1.05, 1), face, 0, y, z), bikeSlots[k][0], bikeSlots[k][1]));
      if (k === 0) {
        for (let d = 0; d < WAIT_DOTS; d++) {
          const a = Math.PI / 2 - (d / WAIT_DOTS) * Math.PI * 2; // met de klok mee vanaf boven
          const dot = new THREE.CircleGeometry(0.011, 6).translate(Math.cos(a) * 0.094, Math.sin(a) * 0.094, 0);
          parts.push(finish(facing(dot, face, 0, y, z), LIT.dot, SLOT.red, (d + 0.5) / WAIT_DOTS));
        }
      }
    }
  });
  // voetgangerslichten (+x): rood staand, groen lopend; drukknop "WACHT"-lampje (−x) brandt zolang voetgangers rood hebben
  parts.push(finish(facing(pedSymbol(false), '+x', 0.238, PED_LAMP_Y[0], 0), LIT.red, SLOT.pedRed));
  parts.push(finish(facing(pedSymbol(true), '+x', 0.238, PED_LAMP_Y[1], 0), LIT.green, SLOT.pedGreen));
  parts.push(finish(facing(new THREE.PlaneGeometry(0.07, 0.03), '-x', -0.157, 1.17, 0), LIT.wacht, SLOT.pedRed));
  if (arm) {
    const L = SIGNAL_ARM_LENGTH, ya = SIGNAL_ARM_Y;
    parts.push(...mainLenses(L - 0.3, MAIN_LAMP_Y.map((y) => y - 3.05 + ya - 0.78)));
  }
  return mergeGeometries(parts);
}

/**
 * Materiaal voor de lampen-mesh: onverlicht (MeshBasic), niet tone-mapped zodat brandende lampen ook 's nachts verzadigd
 * en fel zijn; de shader kiest per hoekpunt aan/uit uit instancekleur × aSlot (en aDot voor de wachttijdstippen).
 */
export function signalLampMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aSlot;\nattribute float aDot;')
      .replace('#include <color_vertex>', `#include <color_vertex>
  {
    vec3 ic = vec3(0.0);
    #ifdef USE_INSTANCING_COLOR
      ic = instanceColor.xyz;
    #endif
    vec3 f = step(vec3(0.5), ic);
    float on = clamp(dot(f, aSlot.xyz) + aSlot.w, 0.0, 1.0);
    if (aDot >= 0.0) on *= step(aDot, clamp((ic.r - 0.5) * 2.0, 0.0, 1.0));
    vColor.xyz = color * mix(0.06, 1.35, on);
  }`);
  };
  m.customProgramCacheKey = () => 'signal-lamps-v1';
  return m;
}
