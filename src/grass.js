import * as THREE from 'three';
import { VEG_UNIFORMS, VEG_LIGHT_GLSL, SEASON_UNIFORMS } from './materials.js';
import { grassDetailData } from './lib/grassNoise.js';
import { buildGroundMask, DIST_MIN, DIST_SCALE } from './lib/groundMask.js';
import { GREEN_KINDS, greenKindIndex } from './lib/countryside.js';

/**
 * Procedureel gras (en grond) in wereldruimte: losse, herbruikbare materialen.
 *
 *  createGrassMaterial({ kind })            vast grassoort (bv. voor een materiaalslot per grondklasse)
 *  createGrassMaterial({ perVertex: true }) soort per vertex uit het attribuut `aGrassKind` (index in GREEN_KINDS)
 *  createGroundMaterial(color, mask)        effen grond (binnenstad) die buiten de bebouwing overgaat in gras,
 *                                           verhard terrein en erf volgens het grondmasker (lib/groundMask.js)
 *
 * Detail: één naadloze 256²-ruistegel (lib/grassNoise.js), met mipmaps + anisotropie, gelezen op vier schalen
 * (sprietjes 2,7 m, plukjes 11 m, vlekken 71 m, droge plekken 263 m; de grote schalen gedraaid) → geen zichtbare
 * herhaling en geen moiré; de fijnste laag dooft uit met de afstand. Randjes langs paden komen uit het masker
 * (getekende afstand tot de wegrand). Geen extra draw calls: alleen de shader van het bestaande vlak verandert.
 */

/** Kleuren per grassoort (sRGB): basis, droog, aandeel droge plekken. */
export const GRASS_PALETTE = {
  lawn: { base: '#55843f', dry: '#8e9152', dryAmt: 0.3 },
  meadow: { base: '#58873b', dry: '#979455', dryAmt: 0.4 },
  forest: { base: '#4a5a31', dry: '#6e5838', dryAmt: 0.8 },
  pitch: { base: '#4f9a3f', dry: '#7aa64e', dryAmt: 0.15 },
  farmland: { base: '#7a6446', dry: '#8f7f55', dryAmt: 0.6 },
  scrub: { base: '#57703b', dry: '#80794b', dryAmt: 0.5 },
};
const WORN = '#86795a', PAVED = '#8c877d', YARD = '#948d7e';

let detailTex = null;
/** Gedeelde ruistegel (RGBA, RepeatWrapping, mipmaps, anisotropie 8). */
export function grassDetailTexture() {
  if (detailTex) return detailTex;
  const size = 256;
  detailTex = new THREE.DataTexture(grassDetailData(size), size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping;
  detailTex.magFilter = THREE.LinearFilter;
  detailTex.minFilter = THREE.LinearMipmapLinearFilter;
  detailTex.generateMipmaps = true;
  detailTex.anisotropy = 8;
  detailTex.colorSpace = THREE.NoColorSpace;
  detailTex.needsUpdate = true;
  return detailTex;
}

/**
 * Grondmasker als textuur (RGBA, lineair gefilterd) + de CPU-gegevens (voor de grasplukjes).
 * @returns {{tex: THREE.DataTexture, box: THREE.Vector4, cpu: object}|null}
 */
export function createGroundMask(city, res = 2) {
  if (!city?.bounds) return null;
  const cpu = buildGroundMask(city, res);
  const tex = new THREE.DataTexture(cpu.data, cpu.w, cpu.h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return { tex, box: new THREE.Vector4(cpu.box.minX, cpu.box.minZ, cpu.box.maxX, cpu.box.maxZ), cpu };
}

const lin = (hex) => new THREE.Color(hex); // THREE.Color(hex) staat lineair (ColorManagement)

/** Leeg masker (alles 'ver van de weg', geen gras/verhard/erf) voor materialen zonder masker. */
let emptyMask = null;
function noMask() {
  if (!emptyMask) {
    const t = new THREE.DataTexture(new Uint8Array([255, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.needsUpdate = true;
    emptyMask = { tex: t, box: new THREE.Vector4(0, 0, 1, 1) };
  }
  return emptyMask;
}

const GLSL_COMMON = /* glsl */`
uniform sampler2D uGrassTex;
uniform sampler2D uGroundMask;
uniform vec4 uGroundBox;
uniform vec3 uGrassBase[${GREEN_KINDS.length}];
uniform vec3 uGrassDry[${GREEN_KINDS.length}];
uniform float uGrassDryAmt[${GREEN_KINDS.length}];
uniform vec3 uGrassWorn;
uniform float uVegLight;
uniform vec3 uGrassTint;
${VEG_LIGHT_GLSL}
varying vec2 vGrassXZ;
varying float vGrassKind;

vec4 groundMaskAt(vec2 p) {
  return texture2D(uGroundMask, (p - uGroundBox.xy) / (uGroundBox.zw - uGroundBox.xy));
}

// kind: index in GREEN_KINDS; dist: afstand tot de camera; roadD: getekende afstand tot de wegrand (m)
vec3 grassColor(vec2 p, int kind, float dist, float roadD, out float blades) {
  const mat2 R1 = mat2(0.8, -0.6, 0.6, 0.8);
  const mat2 R2 = mat2(0.28, 0.96, -0.96, 0.28);
  float fade = 1.0 - smoothstep(20.0, 140.0, dist);
  blades = texture2D(uGrassTex, p * 0.37).r;
  float clumps = texture2D(uGrassTex, R1 * p * 0.088).g;
  float patchN = texture2D(uGrassTex, p * 0.0141 + 0.31).b;
  float dryN = texture2D(uGrassTex, R2 * p * 0.0038 + 0.57).a;
  float dry = smoothstep(0.48, 0.82, dryN * 0.65 + patchN * 0.35) * uGrassDryAmt[kind];
  vec3 c = mix(uGrassBase[kind], uGrassDry[kind], dry);
  c *= uGrassTint; // seizoen (lente frisser, zomer droger, winter doffer)
  c *= 0.85 + 0.3 * patchN;
  c *= 0.8 + 0.4 * clumps;
  c *= mix(1.0, 0.76 + 0.48 * blades, fade);
  float far = 1.0 - smoothstep(60.0, 260.0, dist);
  if (kind == 3) c *= 1.0 + 0.07 * far * sin(p.x * 0.52); // sportveld: maaibanen
  if (kind == 4) c *= 1.0 + 0.14 * far * sin(dot(p, vec2(0.6, 0.8)) * 4.49); // akker: ploegvoren (1,4 m)
  // padranden: platgetreden, kale rand, iets rafelig door de plukjes
  float worn = (1.0 - smoothstep(0.0, 0.45 + 0.7 * clumps, roadD)) * step(-1.0, roadD);
  c = mix(c, uGrassWorn * (0.8 + 0.4 * mix(0.5, blades, fade)), worn * 0.75);
  return vegLight(c); // 's nachts gedimd (daycycle)
}
`;

function patchShader(mat, { mode, mask, kind = 0, rural = null }) {
  const m = mask ?? noMask();
  const pal = GREEN_KINDS.map((k) => GRASS_PALETTE[k]);
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  const hasPrev = prev !== THREE.Material.prototype.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => {
    if (hasPrev) prev.call(mat, sh, renderer);
    if (rural) Object.assign(sh.uniforms, { uRural: { value: rural.tex }, uRuralBox: { value: rural.box } });
    Object.assign(sh.uniforms, {
      uGrassTex: { value: grassDetailTexture() },
      uGroundMask: { value: m.tex },
      uGroundBox: { value: m.box },
      uGrassBase: { value: pal.map((p) => lin(p.base)) },
      uGrassDry: { value: pal.map((p) => lin(p.dry)) },
      uGrassDryAmt: { value: pal.map((p) => p.dryAmt) },
      uGrassWorn: { value: lin(WORN) },
      uVegLight: VEG_UNIFORMS.uVegLight,
      uGrassTint: SEASON_UNIFORMS.uGrassTint,
      uPaved: { value: lin(PAVED) },
      uYard: { value: lin(YARD) },
    });
    const perVertex = mode === 'perVertex' || mode === 'context';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vGrassXZ;\nvarying float vGrassKind;${perVertex ? '\nattribute float aGrassKind;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvGrassXZ = (modelMatrix * vec4(transformed, 1.0)).xz;\nvGrassKind = ${perVertex ? 'aGrassKind' : `${kind.toFixed(1)}`};`);
    const body = mode === 'context' ? /* glsl */`
  if (vGrassKind > -0.5) { // −1 = geen gras (weg, plein …); 0..5 = groensoort; 9 = grond (gras buiten de bebouwing)
    float blades;
    float dist = length(vViewPosition);
    bool groundV = vGrassKind > 8.5;
    vec3 g = grassColor(vGrassXZ, groundV ? 1 : int(vGrassKind + 0.5), dist, 10.0, blades);
    float wgt = groundV ? texture2D(uRural, (vGrassXZ - uRuralBox.xy) / (uRuralBox.zw - uRuralBox.xy)).r : 1.0;
    diffuseColor.rgb = mix(diffuseColor.rgb, g, wgt);
  }` : mode === 'ground' ? /* glsl */`
  {
    vec4 gm = groundMaskAt(vGrassXZ);
    float roadD = gm.r * ${(255 / DIST_SCALE).toFixed(4)} + ${DIST_MIN.toFixed(1)};
    float dist = length(vViewPosition);
    float blades;
    vec3 grass = grassColor(vGrassXZ, 1, dist, roadD, blades);
    float fade = 1.0 - smoothstep(20.0, 140.0, dist);
    float n2 = texture2D(uGrassTex, vGrassXZ * 0.21).g;
    vec3 paved = uPaved * (0.9 + 0.2 * n2) * mix(1.0, 0.85 + 0.3 * blades, fade);
    vec3 yard = uYard * (0.93 + 0.14 * n2);
    vec3 c = diffuseColor.rgb;
    c = mix(c, paved, gm.b);
    c = mix(c, yard, gm.a);
    c = mix(c, grass, gm.g);
    diffuseColor.rgb = c;
  }` : /* glsl */`
  {
    float roadD = groundMaskAt(vGrassXZ).r * ${(255 / DIST_SCALE).toFixed(4)} + ${DIST_MIN.toFixed(1)};
    float blades;
    diffuseColor.rgb = grassColor(vGrassXZ, int(vGrassKind + 0.5), length(vViewPosition), roadD, blades);
  }`;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_COMMON}\nuniform vec3 uPaved;\nuniform vec3 uYard;${rural ? '\nuniform sampler2D uRural;\nuniform vec4 uRuralBox;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${body}`);
  };
  mat.customProgramCacheKey = () => `${hasPrev ? prevKey.call(mat) : ''}grass-${mode}-${kind}`;
  return mat;
}

/**
 * Grasmateriaal (MeshLambertMaterial). `kind` = soort uit GREEN_KINDS (vast), of `perVertex: true` voor het
 * attribuut aGrassKind. `mask` (createGroundMask) geeft randjes langs paden; zonder masker geen randjes.
 */
export function createGrassMaterial({ kind = 'lawn', perVertex = false, mask = null, ...params } = {}) {
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', ...params });
  return patchShader(mat, { mode: perVertex ? 'perVertex' : 'fixed', mask, kind: greenKindIndex(kind) });
}

/** Grondmateriaal: `color` (binnenstad) → gras/verhard/erf volgens het masker. */
export function createGroundMaterial(color, mask, params = {}) {
  const mat = new THREE.MeshLambertMaterial({ color, ...params });
  return mask ? patchShader(mat, { mode: 'ground', mask }) : mat;
}

/** Voeg aGrassKind (index in GREEN_KINDS) toe aan een geometrie. */
export function setGrassKind(geo, kind) {
  const n = geo.attributes.position.count;
  geo.setAttribute('aGrassKind', new THREE.BufferAttribute(new Float32Array(n).fill(greenKindIndex(kind)), 1));
  return geo;
}

/**
 * Contextring (context.js): vlakken met attribuut aGrassKind (−1 geen gras, 0..5 groensoort, 9 grond) krijgen
 * grasdetail; grond alleen buiten de bebouwing volgens `rural` (lib/groundMask.ruralFromBuildings). Bestaande
 * onBeforeCompile (afsnijden rond het speelgebied) blijft werken.
 */
export function patchContextGrass(mat, ruralCpu) {
  const tex = new THREE.DataTexture(ruralCpu.data, ruralCpu.w, ruralCpu.h, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const b = ruralCpu.box;
  return patchShader(mat, { mode: 'context', rural: { tex, box: new THREE.Vector4(b.minX, b.minZ, b.maxX, b.maxZ) } });
}
