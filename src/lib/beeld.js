// Beeld (?beeld=2, standaard uit): camera-curve en HDR-lucht van foto's. Pure delen (geen three): de knoppen per uur,
// de keuze van de luchtfoto, de JS-tweelingen van de shaderformules (film, oog, lucht inhouden / schaduw openen, hoogte-
// vervorming van de foto) en het in-/uitpakken van een HDRI als 8-bit kleur + helderheidskaart.
// GPU-kant: src/post.js (grade-pass, BEELD-define), src/skyLucht.js (koepel + omgevingsmap), scripts/fetch-hdri.mjs.
//
// Opzet naar Volta (https://github.com/jcllobet/volta: src/light/finish.js `film`/`develop`/oog, src/light/hours.js
// TIMES, src/sky.js en tools/hdri.mjs), aangepast; die code valt onder de MIT-licentie:
//
//   MIT License
//   Copyright (c) 2026 jcllobet
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
//   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
//   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
//   to permit persons to whom the Software is furnished to do so, subject to the following conditions:
//   The above copyright notice and this permission notice shall be included in all copies or substantial portions
//   of the Software.
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
//   THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
//   CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
//   DEALINGS IN THE SOFTWARE.

/** `?beeld=2` = aan; al het andere uit. */
export const parseBeeld = (search = typeof location === 'undefined' ? '' : location.search) => new URLSearchParams(search).get('beeld') === '2';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const clamp01 = (x) => clamp(x, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

// ---------------------------------------------------------------------------------------------------------------
// Knoppen per uur (naar Volta TIMES.look). Sleutel = zonhoogte in graden; daartussen lineair.
// con: helling van de curve (1,8 = telefoon, 1,5 = zacht) · sat: kleur · cool: blauw in de schaduw · warm: warm in het
// licht · open: hoe ver diepe schaduw overdag opengaat (0..1) · key: hoe helder het oog de straat wil · grain: korrel in
// het donker. Hollands: iets minder verzadigd dan Barcelona, winterzon laag dus 'ochtend' loopt tot 22°.
export const BEELD_TIMES = [
  { el: -12, con: 1.7, sat: 1.06, cool: 1.0, warm: 0.1, open: 1.0, key: 0.2, grain: 1 },   // nacht
  { el: -4, con: 1.72, sat: 1.06, cool: 1.5, warm: 0.3, open: 0.8, key: 0.2, grain: 0.7 }, // schemer
  { el: 4, con: 1.74, sat: 1.08, cool: 1.6, warm: 0.8, open: 0.8, key: 0.3, grain: 0.2 }, // avondrood / laag
  { el: 22, con: 1.7, sat: 1.12, cool: 1.1, warm: 0.85, open: 0.9, key: 0.4, grain: 0 },   // ochtend / winterdag
  { el: 50, con: 1.64, sat: 1.12, cool: 0.95, warm: 0.5, open: 1.0, key: 0.36, grain: 0 }, // middag
];
/** Regen (en een dicht dek): vlakker, minder kleur, het oog wil het beeld helder (bewolking is het lichtste in de straat). */
export const BEELD_RAIN = { con: 1.5, sat: 0.92, cool: 0.5, warm: 0.1, open: 1.0, key: 0.42 };
const KNOBS = ['con', 'sat', 'cool', 'warm', 'open', 'key', 'grain'];

/** Knoppen voor deze zonhoogte (°), regen 0..1 en wolkendikte 0..1. */
export function beeldLook(elevDeg, rain = 0, thick = 0, table = BEELD_TIMES) {
  const e = Number.isFinite(elevDeg) ? elevDeg : 30;
  let i = 0; while (i < table.length - 2 && e > table[i + 1].el) i++;
  const a = table[i], b = table[i + 1], t = clamp01((e - a.el) / (b.el - a.el));
  const out = {}; for (const k of KNOBS) out[k] = lerp(a[k], b[k], t);
  const wet = clamp01(Math.max(rain, thick * 0.8)) * (1 - 0.6 * clamp01((-e - 2) / 8)); // 's nachts telt het minder
  for (const k of Object.keys(BEELD_RAIN)) out[k] = lerp(out[k], BEELD_RAIN[k], wet);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Camera-curve (Volta `film`): AgX-inset → S-curve (grijs 0,25 in het midden, zonnige steen 0,85–0,95, zwart = zwart)
// → kleur → AgX-outset. GLSL-tweeling: FILM_GLSL hieronder (zelfde getallen).
const M_IN = [0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104];
const M_OUT = [1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116];
/** mat3 in kolomvolgorde (zoals GLSL) × vec3. */
const mul = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];

/** Scènelicht (lineair, na belichting) → beeldwaarde 0..1 (al met de weergavecurve, geen sRGB meer nodig). */
export function film(c, con = 1.66, sat = 1.12) {
  let v = mul(M_IN, c);
  const p = con * 0.84, g = 0.25 ** p * 5.774;
  v = v.map((x) => { const q = Math.max(x, 1e-7) ** p; return Math.min(1.05 * q / (q + g), 1) ** (1 / 2.2); });
  const l = v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722;
  v = v.map((x) => l + (x - l) * sat);
  return mul(M_OUT, v).map(clamp01);
}

export const FILM_GLSL = /* glsl */`
vec3 bFilm(vec3 c, float con, float sat){
  c = mat3(${M_IN.join(', ')})*c;
  float p = con*.84; c = pow(max(c, 1e-7), vec3(p)); c = pow(min(1.05*c/(c + pow(.25, p)*5.774), 1.), vec3(1./2.2));
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, sat);
  return clamp(mat3(${M_OUT.join(', ')})*c, 0., 1.); }
`;

/**
 * Lucht inhouden en diepe schaduw openen (Volta `develop`): `around` = helderheid van de omgeving uit een lage-resolutie
 * gloedkopie (al × belichting × oog). Lucht: tot ~1,6× ingehouden; overdag diepe schaduw tot `maxOpen`× open.
 */
export const BEELD_LOCAL = { heldLo: 0.5, heldHi: 1.7, heldPow: -0.4, openRef: 0.22, openPow: 0.62, maxOpen: 3 };
export function heldSky(around, t = BEELD_LOCAL) { return (clamp(around, t.heldLo, t.heldHi) * 2) ** t.heldPow; }
export function liftedShade(around, open = 1, night = 0, t = BEELD_LOCAL) {
  const full = clamp((t.openRef / Math.max(around, 0.01)) ** t.openPow, 1, t.maxOpen);
  return lerp(full, 1, 1 - (1 - night * 0.8) * open);
}

/** Oog (Volta mEye): gewenste opening uit het log-gemiddelde van de straat; traag (OOG.rate per s) naar die waarde. */
export const OOG = { pow: 0.56, min: 0.6, max: 2.3, rate: 1.1 };
export const eyeWant = (key, logMean, t = OOG) => clamp((key / Math.max(Math.exp(logMean), 1e-4)) ** t.pow, t.min, t.max);
export const eyeStep = (dt, t = OOG) => 1 - Math.exp(-Math.max(0, Math.min(dt, 0.1)) * t.rate);

// ---------------------------------------------------------------------------------------------------------------
// Luchtfoto's. id → bestand in public/sky/ (sky-<id>.webp + sky-<id>-hdr.webp), bronnen in public/sky/hdri.json.
export const SKY_IDS = ['helder', 'half', 'grijs', 'avond', 'nacht'];

/**
 * Welke foto past bij deze stand: zonhoogte (°), bewolking 0..1 (cloudCoverFor/?wolken), regen 0..1, wolkendikte 0..1.
 * Nacht < −7°, avondrood tussen −7 en 9° (niet als het grijs is), grijs bij regen of een dicht dek.
 */
export function pickSky(elevDeg, cover = 0.3, rain = 0, thick = 0) {
  const grey = rain > 0.3 || thick > 0.45 || cover > 0.82;
  if (elevDeg < -7) return grey ? 'grijs' : 'nacht';
  if (grey) return 'grijs';
  if (elevDeg < 9) return 'avond';
  return cover < 0.2 ? 'helder' : 'half';
}

/**
 * Hoogtevervorming (Volta tools/hdri.mjs, hier in de shader): kijkhoogte e (rad) → hoogte in de foto, zodat de zon van
 * de foto (ep) op de hoogte van de spelzon (es) komt; horizon en zenit blijven staan.
 */
export function skyWarp(e, es, ep) {
  const lo = 3 * Math.PI / 180, hi = 80 * Math.PI / 180, s = clamp(es, lo, hi), H = Math.PI / 2;
  return e < s ? e * ep / s : ep + (e - s) * (H - ep) / (H - s);
}
export const WARP_GLSL = /* glsl */`
float bWarp(float e, float es, float ep){ float s = clamp(es, .05236, 1.39626); return e < s ? e*ep/s : ep + (e - s)*(1.5707963 - ep)/(1.5707963 - s); }
`;

// In-/uitpakken: kleur = √(min(c / S, 1)) in 8 bits, helderheid = log2(echt / kleur) in STOPS stappen van 1/255.
export const PACK = { S: 1.8, STOPS: 8 };
/** Lineair rgb → { rgb: [0..255]×3, g: 0..255 }. */
export function packTexel(c, t = PACK) {
  // te fel voor 8 bits: hele kleur omlaag met een (naar boven afgeronde) macht van 2, die gaat in de helderheidskaart
  const top = Math.max(c[0], c[1], c[2], 0) / t.S;
  const g = top > 1 ? Math.min(255, Math.ceil(Math.log2(top) / t.STOPS * 255)) : 0, k = t.S * 2 ** (g / 255 * t.STOPS);
  return { rgb: c.map((v) => Math.round(Math.sqrt(clamp01(Math.max(v, 0) / k)) * 255)), g };
}
/** Uitpakken (zelfde als de shader): (rgb/255)² · S · 2^(g/255 · STOPS). */
export function unpackTexel(rgb, g, t = PACK) {
  const k = t.S * 2 ** (g / 255 * t.STOPS);
  return rgb.map((b) => (b / 255) ** 2 * k);
}

/**
 * Helderheid van de foto in het spel: gemiddelde fotoluminantie `mean` → die van onze eigen lucht (zenit/horizon uit
 * lib/lucht.js skyLight, al met de oog-voorbelichting) en een klein deel van zijn kleur (`tint`, 's nachts meer: de
 * stadsgloed). Geeft [r, g, b] vermenigvuldiger.
 */
export function photoGain(mean, zenith, horizon, night = 0) {
  const sky = zenith.map((v, j) => 0.45 * v + 0.55 * horizon[j]), L = Math.max(lum(sky), 1e-6), k = L / Math.max(mean, 1e-6);
  const tint = 0.25 + 0.45 * clamp01(night);
  return sky.map((v) => k * lerp(1, v / L, tint));
}

/** Overvloeien tussen twee foto's: seconden. */
export const SKY_FADE_S = 4;
