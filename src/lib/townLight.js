// Stadslicht overdag (`?licht=2`): hemelafscherming, teruggekaatst zonlicht en luchtperspectief.
// Pure logica (geen three): parameters, hoogteraster uit de BAG-panden, JS-tweelingen van de shaderformules en de GLSL.
// Three-kant: src/townLight.js.
//
// Lichtopzet (hemelafscherming per hoogte, terugkaatsing van zonnige gevels, luchtperspectief vóór de mist) overgenomen
// en aangepast uit Volta (https://github.com/jcllobet/volta, src/light/town.js en src/light/chunks.js), onder de MIT-licentie:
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
//
// Goedkoop gehouden (Volta zelf is voor onze doelgroep te zwaar): één atlas (RGBA8, 768 × 1536) rond de camera,
// regio 0 = hemel (R/G = open naar boven / opzij op 1,5 m, B/A = idem op 14 m), regio 1 = teruggekaatst zonlicht (√rgb).
// Per beeldpunt hooguit 2 texture-reads (hemel altijd, terugkaatsing alleen overdag). Hemelkaart alleen bij het
// verschuiven van het venster, terugkaatsing alleen bij een zonwissel; beide in plakken verdeeld over frames, in een
// achterbuffer, en pas gewisseld als ze af zijn. Geen schermruimte-passes.

/** `?licht=2` = deze laag aan (bovenop de stadslichtkaart); `?licht=1`/zonder = ongewijzigd. */
export const parseLicht2 = (search = '') => new URLSearchParams(search).get('licht') === '2';

export const TOWN_LIGHT = Object.freeze({
  size: 768, res: 768, recentre: 160, edge: 60,
  maxH: 200, // hoogste hoogte in de kaart (m), opgeslagen als wortel: lage muren blijven precies
  eyeLo: 1.5, eyeHi: 14,
  slices: 12, // plakken per pass (één per frame)
  /** Ondergrens hemellicht in een volledig dichte straat (rest = licht via de gevels), per soort. */
  ambFloor: 0.3, iblFloor: 0.38, specFloor: 0.45,
  bounce: 1.0, // sterkte teruggekaatst zonlicht
  sunStepDeg: 1.0, // zonwissel vanaf deze hoek opnieuw terugkaatsen
  /** Luchtperspectief: begin (m), schaal (m), ontkleuring, menging naar de lucht, sterkte 's nachts / bij regen. */
  farStart: 120, farScale: 1400, farDesat: 0.55, farMix: 0.35, farNight: 0.33, farRain: 0.5,
  farTint: [0.86, 0.97, 1.18], // mistkleur → blauwere lucht (zelfde helderheid)
});

export const encodeHeight = (h, maxH = TOWN_LIGHT.maxH) => Math.round(Math.sqrt(Math.min(1, Math.max(0, h / maxH))) * 255);
export const decodeHeight = (b, maxH = TOWN_LIGHT.maxH) => (b / 255) ** 2 * maxH;

const hash = (s) => { let h = 2166136261; const t = String(s); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

/** Bovenkant van een pand boven zijn maaiveld (m): BAG-goothoogte + iets voor een schuin dak (de nok staat terug). */
export function buildingTop(b) {
  const h = Number(b?.height);
  if (!(h > 0)) return 0;
  return h + (b.dakType === 'slanted' ? 1.2 : 0.2);
}

/** Gevelkleur (sRGB-bytes) voor de terugkaatsing: Groninger baksteen in tinten, een deel licht pleisterwerk. */
export function wallAlbedo(b) {
  const t = hash(b?.id ?? 0);
  if (t < 0.45) return [150, 78, 58]; // rode baksteen
  if (t < 0.7) return [122, 64, 48]; // donkere baksteen
  if (t < 0.85) return [170, 120, 90]; // gele/bruine baksteen
  return [205, 198, 182]; // pleister/natuursteen
}

/** Venster rond (x, z), vastgeklikt op het texelrooster (zelfde als lib/cityLight windowAt). */
export function townWindow(x, z, { size = TOWN_LIGHT.size, res = TOWN_LIGHT.res } = {}) {
  const texel = size / res, snap = (v) => Math.round((v - size / 2) / texel) * texel;
  return { minX: snap(x), minZ: snap(z), size, res, texel };
}

export function townNeedsRecentre(win, x, z, recentre = TOWN_LIGHT.recentre) {
  if (!win) return true;
  return Math.abs(x - (win.minX + win.size / 2)) > recentre || Math.abs(z - (win.minZ + win.size / 2)) > recentre;
}

/**
 * Hoogteraster van het venster: RGBA-bytes, rij j = z (minZ + (j + ½)·texel), kolom i = x. RGB = gevelkleur,
 * A = encodeHeight(bovenkant). Scanline-vulling van elke footprint op de texelmiddens.
 */
export function rasterHeights(buildings, win, { topOf = buildingTop, albedoOf = wallAlbedo } = {}) {
  const { res, texel, minX, minZ } = win, out = new Uint8Array(res * res * 4), maxX = minX + win.size, maxZ = minZ + win.size;
  let filled = 0;
  for (const b of buildings ?? []) {
    const fp = b?.footprint;
    if (!fp || fp.length < 3) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of fp) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (x1 < minX || x0 > maxX || z1 < minZ || z0 > maxZ) continue;
    const top = topOf(b);
    if (!(top > 0.5)) continue;
    const a = encodeHeight(top), [r, g, bl] = albedoOf(b);
    const j0 = Math.max(0, Math.ceil((z0 - minZ) / texel - 0.5)), j1 = Math.min(res - 1, Math.floor((z1 - minZ) / texel - 0.5));
    const xs = [];
    for (let j = j0; j <= j1; j++) {
      const zc = minZ + (j + 0.5) * texel; xs.length = 0;
      for (let k = 0, n = fp.length; k < n; k++) {
        const p = fp[k], q = fp[(k + 1) % n];
        if ((p[1] <= zc) !== (q[1] <= zc)) xs.push(p[0] + (zc - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] - minX) / texel - 0.5)), i1 = Math.min(res - 1, Math.floor((xs[k + 1] - minX) / texel - 0.5));
        for (let i = i0; i <= i1; i++) {
          const o = (j * res + i) * 4;
          if (a > out[o + 3]) { out[o] = r; out[o + 1] = g; out[o + 2] = bl; out[o + 3] = a; filled++; }
        }
      }
    }
  }
  return { data: out, filled };
}

/**
 * JS-tweeling van de hemelpass: hoeveel hemel ziet een punt op ooghoogte `eye` (m), met `heightAt(x, z)` (m).
 * → { up: voor een horizontaal vlak (cos² horizon), side: voor een wand (gemiddeld) }, beide 0..1.
 */
export function skyOpenAt(heightAt, x, z, eye, { dirs = 16, steps = 13 } = {}) {
  const own = heightAt(x, z), y = Math.max(eye, own + 0.5);
  let up = 0, side = 0;
  for (let k = 0; k < dirs; k++) {
    const an = (k + 0.5) / dirs * Math.PI * 2, dx = Math.cos(an), dz = Math.sin(an);
    let t = 0, l = 2.2;
    for (let i = 0; i < steps; i++) { t = Math.max(t, (heightAt(x + dx * l, z + dz * l) - y) / l); l *= 1.37; }
    const el = Math.atan(t), s = Math.sin(el);
    up += 1 - s * s; side += 1 - (el + s * Math.cos(el)) / (Math.PI / 2);
  }
  return { up: up / dirs, side: side / dirs };
}

/** JS-tweeling van skySeen in END_GLSL: a = [upLo, sideLo, upHi, sideHi], hoogte boven maaiveld y, normaal-y ny. */
export function skySeen(a, y, ny) {
  const t = (y + ny - 1.5) / 12.5, k = Math.min(1, Math.max(0, t));
  const up = a[0] + (a[2] - a[0]) * k, side = a[1] + (a[3] - a[1]) * k;
  const w = Math.min(1, Math.max(0, ny * ny + 0.12)), v = side + (up - side) * w;
  return 1 - (1 - v) * Math.exp(-Math.max(t - 1, 0) * 1.15);
}

/** JS-tweeling van het luchtperspectief: aandeel `away` op afstand d (m) bij sterkte k. */
export function aerialAway(d, k = 1, { farStart = TOWN_LIGHT.farStart, farScale = TOWN_LIGHT.farScale } = {}) {
  return k * (1 - Math.exp(-Math.max(d - farStart, 0) / farScale));
}

/** Sterkte van het luchtperspectief: vol overdag, ~⅓ 's nachts, half bij regen. */
export function aerialStrength(night = 0, rain = 0) {
  const n = Math.min(1, Math.max(0, night)), r = Math.min(1, Math.max(0, rain));
  return (1 - (1 - TOWN_LIGHT.farNight) * n) * (1 - (1 - TOWN_LIGHT.farRain) * r);
}

/** Is de zon verder dan `deg` graden gedraaid? (eenheidsvectoren of null) */
export function sunMoved(a, b, deg = TOWN_LIGHT.sunStepDeg) {
  if (!a || !b) return true;
  return a.x * b.x + a.y * b.y + a.z * b.z < Math.cos(deg * Math.PI / 180);
}

// ---------------------------------------------------------------------------------------------------- GLSL: bakpasses
// Alle bakpasses: één schermvullende driehoek in een regio van de atlas (viewport + scissor per plak).
// u = positie in het venster (0..1) uit gl_FragCoord; uOff = rij-offset van de regio in de doeltextuur.
const H_GLSL = /* glsl */ `
uniform sampler2D tH; uniform float uRes, uOff, uSize;
float hh(vec2 q) { float a = texture2D(tH, q).a; return a * a * ${TOWN_LIGHT.maxH.toFixed(1)}; }
vec2 way(vec2 q) { if (hh(q) < 2.5) return q; float b = 9.; vec2 o = q; for (int j = -4; j <= 4; j++) for (int i = -4; i <= 4; i++) { vec2 e = vec2(float(i), float(j)); float l = length(e); if (l < b && hh(q + e / uRes) < 2.5) { b = l; o = q + e / uRes; } } return o; }
vec2 here() { return (gl_FragCoord.xy - vec2(0., uOff)) / uRes; }
`;

export const BAKE_VS = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }';

/** Hemel op 1,5 en 14 m in één mars (16 richtingen × 13 stappen tot ~95 m). */
export const SKY_FS = /* glsl */ `${H_GLSL}
void main() { vec2 q = way(here()); float own = hh(q), y0 = max(${TOWN_LIGHT.eyeLo.toFixed(1)}, own + .5), y1 = max(${TOWN_LIGHT.eyeHi.toFixed(1)}, own + .5);
  vec4 o = vec4(0.);
  for (int k = 0; k < 16; k++) { float an = (float(k) + .5) / 16. * 6.2831853; vec2 d = vec2(cos(an), sin(an)); float t0 = 0., t1 = 0., l = 2.2;
    for (int i = 0; i < 13; i++) { float h = hh(q + d * l / uSize); t0 = max(t0, (h - y0) / l); t1 = max(t1, (h - y1) / l); l *= 1.37; }
    float e0 = atan(t0), s0 = sin(e0), e1 = atan(t1), s1 = sin(e1);
    o += vec4(1. - s0 * s0, 1. - (e0 + s0 * cos(e0)) / 1.5707963, 1. - s1 * s1, 1. - (e1 + s1 * cos(e1)) / 1.5707963); }
  gl_FragColor = o / 16.; }`;

/** Zon: per texel de hoogte waaronder de gevels hier in de schaduw staan (A, /80 m), en of de grond zon heeft (R). */
export const SUN_FS = /* glsl */ `${H_GLSL}
uniform vec4 sun;
void main() { vec2 q = way(here()); float s = 0., l = 1.5; for (int i = 0; i < 40; i++) { s = max(s, hh(q + sun.xz * l / uSize) - l * sun.w); l += 1.5 + l * .03; }
  gl_FragColor = vec4(vec3(1. - smoothstep(.3, 2.5, s)), clamp(s / 80., 0., 1.)); }`;

/** Teruggekaatst zonlicht: zonnige gevels in 12 richtingen (tot ~50 m) + zonnige bestrating eromheen. */
export const BOUNCE_FS = /* glsl */ `${H_GLSL}
uniform vec4 sun; uniform sampler2D tS;
void main() { vec2 q = way(here()); vec3 c = vec3(0.); float g = texture2D(tS, q).r, gw = 1.;
  if (sun.y > 0.) for (int k = 0; k < 12; k++) { float an = (float(k) + .5) / 12. * 6.2831853, l = 2.6; vec2 d = vec2(cos(an), sin(an)), p = q, o = q; float face = max(dot(-d, sun.xz), 0.);
    for (int i = 0; i < 9; i++) { o = p; p = q + d * l / uSize; float h = hh(p);
      if (h > 3.) { float s = texture2D(tS, o).a * 80., lit = clamp((min(h, 26.) - s) / max(l * 1.1, 6.), 0., 1.); vec3 a = texture2D(tH, p).rgb; c += a * a * face * lit * .62; break; }
      g += texture2D(tS, p).r / (1. + l * .1); gw += 1. / (1. + l * .1); l *= 1.45; } }
  c = c / 12. * 1.9 + vec3(.20, .19, .175) * g / gw * max(sun.y, 0.) * .85;
  gl_FragColor = vec4(sqrt(clamp(c, 0., 1.)), 1.); }`;

/** Kopie van regio 0 (hemel) van de voorbuffer naar de achterbuffer (zonwissel zonder verschuiving). */
export const COPY_FS = /* glsl */ `uniform sampler2D tA; uniform vec2 uSz; void main() { gl_FragColor = texture2D(tA, gl_FragCoord.xy / uSz); }`;

// ------------------------------------------------------------------------------------------ GLSL: belichte materialen
/** Declaraties (vóór lights_pars_begin). Box: minX, minZ, 1/size, randzone. K: aan, bounce, maaiveld, -. */
export const PARS_GLSL = /* glsl */ `
#ifndef GTA_TOWN_LIGHT
#define GTA_TOWN_LIGHT
uniform sampler2D uTownSky; uniform vec4 uTownBox; uniform vec4 uTownK; uniform vec3 uTownSun;
#endif
`;

/** Begin van lights_fragment_end: hemel-, env- en glanslicht dimmen in nauwe straten, warm teruggekaatst licht erbij. */
export const END_GLSL = /* glsl */ `
#if defined( GTA_TOWN_LIGHT ) && defined( RE_IndirectDiffuse )
if ( uTownK.x > 0.5 ) {
  vec3 tP = cameraPosition + ( vec4( - vViewPosition, 0. ) * viewMatrix ).xyz;
  vec3 tN = normalize( ( vec4( geometryNormal, 0. ) * viewMatrix ).xyz );
  vec2 tU = ( tP.xz + tN.xz * 3.2 - uTownBox.xy ) * uTownBox.z;
  vec2 tEd = min( tU, 1. - tU ) / ( uTownBox.w * uTownBox.z );
  float tFade = clamp( min( tEd.x, tEd.y ), 0., 1. );
  if ( tFade > 0. ) {
    tU = clamp( tU, vec2( .5 / ${TOWN_LIGHT.res}. ), vec2( 1. - .5 / ${TOWN_LIGHT.res}. ) );
    vec4 tA = texture2D( uTownSky, vec2( tU.x, tU.y * .5 ) );
    float tY = tP.y - uTownK.z, tT = ( tY + tN.y - 1.5 ) / 12.5;
    vec2 tM = mix( tA.rg, tA.ba, clamp( tT, 0., 1. ) );
    float tV = mix( tM.g, tM.r, clamp( tN.y * tN.y + .12, 0., 1. ) );
    tV = 1. - ( 1. - tV ) * exp( - max( tT - 1., 0. ) * 1.15 );
    tV = mix( 1., tV, tFade );
    irradiance *= mix( ${TOWN_LIGHT.ambFloor.toFixed(2)}, 1., tV );
    iblIrradiance *= mix( ${TOWN_LIGHT.iblFloor.toFixed(2)}, 1., tV );
    #ifdef RE_IndirectSpecular
    radiance *= mix( ${TOWN_LIGHT.specFloor.toFixed(2)}, 1., tV );
    #endif
    if ( dot( uTownSun, uTownSun ) > 1e-6 ) {
      vec3 tB = texture2D( uTownSky, vec2( tU.x, .5 + tU.y * .5 ) ).rgb; tB *= tB;
      float tHi = exp( - max( tY - 5., 0. ) * .035 );
      irradiance += mix( vec3( dot( tB, vec3( .3, .59, .11 ) ) ), tB, .55 ) * uTownSun * ( uTownK.y * tHi * tFade * ( 1. - .45 * max( tN.y, 0. ) ) );
    }
  }
}
#endif
`;

/** fog_pars_fragment: kleur (rgb) en sterkte (a) van de lucht ertussen. */
export const FOG_PARS_GLSL = /* glsl */ `
#if defined( USE_FOG ) && ! defined( GTA_TOWN_FAR )
#define GTA_TOWN_FAR
uniform vec4 uTownFar;
#endif
`;

/** Vóór de mist: ver weg minder kleur en naar een blauwige lucht (vanaf ~120 m). */
export const FOG_GLSL = /* glsl */ `
#if defined( USE_FOG ) && defined( GTA_TOWN_FAR )
if ( uTownFar.a > 0. ) {
  float tAway = uTownFar.a * ( 1. - exp( - max( vFogDepth - ${TOWN_LIGHT.farStart.toFixed(1)}, 0. ) / ${TOWN_LIGHT.farScale.toFixed(1)} ) );
  vec3 tC = gl_FragColor.rgb; tC = mix( tC, vec3( dot( tC, vec3( .2126, .7152, .0722 ) ) ), tAway * ${TOWN_LIGHT.farDesat.toFixed(2)} );
  gl_FragColor.rgb = mix( tC, uTownFar.rgb, tAway * ${TOWN_LIGHT.farMix.toFixed(2)} );
}
#endif
`;

/** Patcht de three-chunks (idempotent). */
export function patchTownChunks(chunks) {
  if (!chunks.lights_pars_begin.includes('GTA_TOWN_LIGHT')) chunks.lights_pars_begin = PARS_GLSL + chunks.lights_pars_begin;
  if (!chunks.lights_fragment_end.includes('GTA_TOWN_LIGHT')) chunks.lights_fragment_end = END_GLSL + chunks.lights_fragment_end;
  if (!chunks.fog_pars_fragment.includes('GTA_TOWN_FAR')) chunks.fog_pars_fragment += FOG_PARS_GLSL;
  if (!chunks.fog_fragment.includes('GTA_TOWN_FAR')) chunks.fog_fragment = FOG_GLSL + chunks.fog_fragment;
  return chunks;
}
