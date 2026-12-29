// Bestratingsmateriaal van de BGT-grondlaag (src/ground.js): één Lambert-materiaal voor alle bestrate vlakken, dat per
// vertex (attribuut aPave) de textuur kiest: kinderkopjes (map), winkelklinker, visgraat, baksteen, tegels of korrel
// (asfalt, rood fietspadasfalt, grind). Alle zes
// worden altijd gesampled (uniforme besturing: mipmaps/derivaten blijven kloppen), zodat stoep, rijbaanklinkers,
// winkelstraten, asfalt en de Grote Markt in één draw call gaan. Geen enkel verhard vlak is effen. Kleur per vertex = tint (groundSurface.SURFACE_MATERIALS).
// uv in meters (straatframe, src/lib/groundSurface.js): u langs de straat, v dwars vanaf de as.
//
// Reliëfshader (bestrating=1, reliefPavingMaterial) naar de werkwijze van leuven.site (src/ground.ts):
//   MIT License, Copyright (c) 2026 Living Boston contributors — https://github.com/bart6114/leuven.site
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
//   documentation files, to deal in the Software without restriction, subject to the above copyright notice and this
//   permission notice being included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED
//   "AS IS", WITHOUT WARRANTY OF ANY KIND.
import * as THREE from 'three';
import { cobbleTexture, pavingTextures } from './materials.js';
import { KORREL, WINKEL, VISGRAAT_METERS, VISGRAAT, BAKSTEEN, TEGEL, KEPER_METERS, KEPER } from './lib/paving.js';
import { PAVE_RELIEF, KOPPEN, WAAIER, wetFromColor } from './lib/pavingRelief.js';
import { RAIN } from './lib/weather.js';
import { WET_PAVING_GLSL } from './lib/wetPaving.js'; // leuven.site (MIT): koplampen op nat wegdek, plasrimpels
import { RAIN_UNIFORMS } from './rainUniforms.js';

/**
 * Textuur-id per bestratingstype (aPave). 'asfalt' = korreltextuur + rijsporen, reparatievlakken en haarscheuren.
 * 'waaier' = kinderkopjes in boogverband (pleinen; alleen met bestrating=1, anders gewone kinderkopjes).
 */
export const PAVE_KIND = Object.freeze({ cobble: 0, winkel: 1, visgraat: 2, baksteen: 3, tegel: 4, korrel: 5, asfalt: 6, keper: 7, waaier: 8 });

/** `?bestrating=0` = de oude, vlakke bestratingsshader (A/B); standaard aan: reliëf, parallax, nat, gras in de voegen. */
export const BESTRATING = typeof location === 'undefined' || new URLSearchParams(location.search).get('bestrating') !== '0';

/**
 * GLSL (fragment) voor asfalt en de grote vlekken. Verwacht uPaveKorrel, uPaveKorrelSize, uKorrelMean (lineair) en
 * `w` (wereld-xz, m). macroVar(w): zachte licht/donker-vlekken op twee schalen (29 m en 71 m, gedraaid) uit een grove
 * mip van de korreltextuur, ≈ 0 ± 0,1: geen zichtbare herhaling op afstand.
 */
export const ASPHALT_GLSL = `
float paveMacro( vec2 w ) {
  float a = texture2D( uPaveKorrel, w / 29.0, 3.0 ).g;
  float b = texture2D( uPaveKorrel, mat2( 0.8, 0.6, -0.6, 0.8 ) * w / 71.0, 3.0 ).g;
  return ( a + b ) / ( 2.0 * uKorrelMean ) - 1.0;
}
// middenschaal (10 en 17 m) voor bakstenen bestrating: op > 30 m middelt de textuur uit tot één egale kleur; deze vlekken
// (verschillende partijen klinkers, vocht, slijtage) houden de straat levend. ≈ 0 ± 0,1.
float paveTone( vec2 w ) {
  float a = texture2D( uPaveKorrel, mat2( 0.6, -0.8, 0.8, 0.6 ) * w / 9.7, 3.0 ).g;
  float b = texture2D( uPaveKorrel, mat2( 0.8, 0.6, -0.6, 0.8 ) * w / 17.3 + 5.0, 3.0 ).g;
  return ( a + b ) / ( 2.0 * uKorrelMean ) - 1.0;
}
float paveHash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
// asfalt in straatframe s (u langs, v dwars vanaf de as, m): factor op de korrelkleur
float asphaltShade( vec2 s, vec2 w, float crack, float macro ) {
  float f = 1.0 + 1.1 * macro;
  // rijsporen: iets donkerder in de wielsporen (rijstroken van 3 m, sporen 0,75 m uit het strookmidden)
  float t = mod( abs( s.y ), 3.0 );
  float tr = exp( -pow( ( t - 0.75 ) / 0.3, 2.0 ) ) + exp( -pow( ( t - 2.25 ) / 0.3, 2.0 ) );
  f *= 1.0 - 0.06 * tr * ( 0.7 + 3.0 * max( macro, -0.2 ) );
  // reparatievlakken: hier en daar een rechthoek nieuwer (donkerder) asfalt met een naad eromheen
  vec2 cs = vec2( 9.0, 3.0 ), cell = floor( s / cs ), fr = fract( s / cs );
  float h = paveHash( cell );
  if ( h < 0.07 ) {
    vec2 lo = vec2( 0.1 + 0.2 * paveHash( cell + 3.1 ), 0.12 ), hi = vec2( 0.6 + 0.3 * paveHash( cell + 7.7 ), 0.88 );
    vec2 d2 = min( fr - lo, hi - fr ) * cs;
    float d = min( d2.x, d2.y );
    if ( d > 0.0 ) {
      float fw = max( fwidth( s.x ), fwidth( s.y ) );
      float seam = ( 1.0 - smoothstep( 0.0, 0.04 + fw, d ) ) * clamp( 0.04 / max( fw, 1e-4 ), 0.0, 1.0 );
      f *= ( 0.86 + 0.04 * h / 0.07 ) * ( 1.0 - 0.35 * seam );
    }
  }
  // haarscheuren (alfa van de korreltextuur), alleen in een deel van de grote vlekken: geen herhalend patroon
  float show = smoothstep( 0.02, 0.06, paveMacro( w * 1.7 + 13.0 ) );
  f *= mix( 1.0, 0.55 + 0.45 * crack, show );
  return f;
}`;

let shared = null;
/** Het (gedeelde) bestratingsmateriaal; polygonOffset zet de aanroeper (layers.js). */
export function groundPavingMaterial() {
  if (shared) return shared;
  if (BESTRATING) return (shared = reliefPavingMaterial());
  const { winkel, visgraat, keper, baksteen, tegel, korrel } = pavingTextures();
  const mat = new THREE.MeshLambertMaterial({ map: cobbleTexture(), vertexColors: true });
  const v2 = (t) => new THREE.Vector2(...t.userData.meters);
  const uniforms = {
    uPaveWinkel: { value: winkel }, uPaveVisgraat: { value: visgraat }, uPaveBaksteen: { value: baksteen }, uPaveTegel: { value: tegel }, uPaveKorrel: { value: korrel }, uPaveKeper: { value: keper },
    uPaveWinkelSize: { value: v2(winkel) }, uPaveVisSize: { value: v2(visgraat) }, uPaveBakSize: { value: v2(baksteen) }, uPaveTegelSize: { value: v2(tegel) }, uPaveKorrelSize: { value: v2(korrel) }, uPaveKeperSize: { value: v2(keper) },
    uKorrelMean: { value: korrelMeanLinear() },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPave;\nvarying float vPave;\nvarying vec2 vPaveUv;\nvarying vec2 vPaveW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPave = aPave; vPaveUv = uv; vPaveW = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uPaveWinkel; uniform sampler2D uPaveVisgraat; uniform sampler2D uPaveBaksteen; uniform sampler2D uPaveTegel; uniform sampler2D uPaveKorrel; uniform sampler2D uPaveKeper;
uniform vec2 uPaveWinkelSize; uniform vec2 uPaveVisSize; uniform vec2 uPaveBakSize; uniform vec2 uPaveTegelSize; uniform vec2 uPaveKorrelSize; uniform vec2 uPaveKeperSize;
uniform float uKorrelMean;
varying float vPave; varying vec2 vPaveUv; varying vec2 vPaveW;
${ASPHALT_GLSL}`)
      .replace('#include <map_fragment>', `
  vec4 pv0 = texture2D( map, vMapUv );
  vec4 pv1 = texture2D( uPaveWinkel, vec2( vPaveUv.x / uPaveWinkelSize.x, 0.5 + vPaveUv.y / uPaveWinkelSize.y ) );
  vec4 pv2 = texture2D( uPaveVisgraat, vPaveUv / uPaveVisSize );
  vec4 pv3 = texture2D( uPaveBaksteen, vPaveUv / uPaveBakSize );
  vec4 pv4 = texture2D( uPaveTegel, vPaveUv / uPaveTegelSize );
  vec4 pv5 = texture2D( uPaveKorrel, vPaveUv / uPaveKorrelSize );
  vec4 pv7 = texture2D( uPaveKeper, vPaveUv / uPaveKeperSize );
  float pMacro = paveMacro( vPaveW );
  vec3 pv = vPave > 6.5 ? pv7.rgb : vPave < 0.5 ? pv0.rgb : vPave < 1.5 ? pv1.rgb : vPave < 2.5 ? pv2.rgb : vPave < 3.5 ? pv3.rgb : vPave < 4.5 ? pv4.rgb : pv5.rgb;
  // grote vlekken (slijtage, vocht) op alle bestrating; asfalt daarbij rijsporen, reparaties en scheuren
  float pBrick = ( vPave > 2.5 && vPave < 3.5 ) || vPave > 6.5 || ( vPave > 3.5 && vPave < 4.5 ) ? 1.0 : 0.0;
  float pTone = pBrick > 0.5 ? paveTone( vPaveW ) : 0.0;
  pv *= vPave > 5.5 && vPave < 6.5 ? asphaltShade( vPaveUv, vPaveW, pv5.a, pMacro ) : 1.0 + 0.6 * pMacro + 1.6 * pTone;
  pv *= 1.0 + pBrick * vec3( 0.9, 0.2, -0.7 ) * clamp( pTone, -0.2, 0.2 );
  diffuseColor.rgb *= pv;`);
  };
  mat.customProgramCacheKey = () => 'grond-bestrating-v4';
  mat.name = 'bgt-bestrating';
  shared = mat;
  return mat;
}

/** Lineaire gemiddelde grijswaarde van de korreltextuur (normalisatie van paveMacro en de korreltint). */
export function korrelMeanLinear() { return new THREE.Color(KORREL.mean).r; }

/**
 * Asfalt voor de overgebleven OSM-rijstroken (world.js, zonder BGT): zelfde korrel, rijsporen, reparaties en scheuren,
 * met wereld-uv (x, z) als straatframe. Eén materiaal, geen extra draw calls. `color` = doelkleur (sRGB hex).
 */
export function asphaltStripMaterial(color) {
  const { korrel } = pavingTextures();
  const mat = new THREE.MeshLambertMaterial({ color });
  const uniforms = { uPaveKorrel: { value: korrel }, uPaveKorrelSize: { value: new THREE.Vector2(...korrel.userData.meters) }, uKorrelMean: { value: korrelMeanLinear() } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPaveW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaveW = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uPaveKorrel; uniform vec2 uPaveKorrelSize; uniform float uKorrelMean;
varying vec2 vPaveW;
${ASPHALT_GLSL}`)
      .replace('#include <map_fragment>', `
  vec4 pk = texture2D( uPaveKorrel, vPaveW / uPaveKorrelSize );
  diffuseColor.rgb *= pk.rgb / uKorrelMean * asphaltShade( vPaveW, vPaveW, pk.a, paveMacro( vPaveW ) );`);
  };
  mat.customProgramCacheKey = () => 'osm-asfalt-v1';
  mat.name = 'osm-asfalt';
  return mat;
}

// --- bestrating met reliëf (bestrating=1) ----------------------------------------------------------------------------
// Werkwijze naar leuven.site (src/ground.ts, MIT, © leuven.site-auteurs): één shader voor alle bestrating; per soort een
// kleurtextuur met reliëf; dichtbij normaal + holte + glans uit het reliëf, in de verte weggefilterd; nat = donkerder,
// water in de voegen en plassen, spiegelende kop. Hier: hoogte in het alfakanaal van onze procedurele texturen
// (lib/paving.js, lib/pavingRelief.js), Lambert-belichting met eigen glans/zonneglinstering erbovenop.
// Alleen de textuur van het eigen type wordt gesampled (textureGrad met de afgeleiden van de niet-verschoven uv:
// mipmaps kloppen ook na parallax en op typegrenzen). Geen extra draw calls; kinderkopjes en boogverband delen één
// textuureenheid (sampler2DArray `uPaveKW`, beide 512²): de bestrating zat op 16 en ?licht=2 voegt er één toe.

const f = (v) => v.toFixed(6);
/** Meters per texel per type (voor de eindige verschillen van de normaal). */
const TEXEL = {
  0: KOPPEN.px, 1: WINKEL.px, 2: VISGRAAT_METERS[0] / VISGRAAT.size, 3: BAKSTEEN.px, 4: TEGEL.px, 5: KORREL.px, 6: KORREL.px,
  7: KEPER_METERS[0] / KEPER.size, 8: WAAIER.px,
};
const RELIEF = { 0: PAVE_RELIEF.cobble, 1: PAVE_RELIEF.winkel, 2: PAVE_RELIEF.visgraat, 3: PAVE_RELIEF.baksteen, 4: PAVE_RELIEF.tegel, 5: PAVE_RELIEF.korrel, 6: PAVE_RELIEF.asfalt, 7: PAVE_RELIEF.keper, 8: PAVE_RELIEF.waaier };
const glslTable = (name, t) => `float ${name}( int k ) {\n${Object.entries(t).map(([k, v]) => `  if ( k == ${k} ) return ${f(v)};`).join('\n')}\n  return ${f(t[5])};\n}`;

export const RELIEF_GLSL = `
uniform sampler2D uPaveWinkel; uniform sampler2D uPaveVisgraat; uniform sampler2D uPaveBaksteen; uniform sampler2D uPaveTegel; uniform sampler2D uPaveKorrel; uniform sampler2D uPaveKeper;
uniform highp sampler2DArray uPaveKW; // kinderkopjes (laag 0) en boogverband (1): één textuureenheid (fix-vschaduw2)
uniform vec2 uPaveKoppenSize; uniform vec2 uPaveWinkelSize; uniform vec2 uPaveVisSize; uniform vec2 uPaveBakSize; uniform vec2 uPaveTegelSize; uniform vec2 uPaveKorrelSize; uniform vec2 uPaveKeperSize; uniform vec2 uPaveWaaierSize;
uniform float uKorrelMean; uniform float uPaveWet;
varying float vPave; varying vec2 vPaveUv; varying vec3 vPaveP;
${ASPHALT_GLSL}
${glslTable('paveTexel', TEXEL)}
${glslTable('paveDepth', RELIEF)}
vec2 paveSize( int k ) {
  if ( k == 0 ) return uPaveKoppenSize; if ( k == 1 ) return uPaveWinkelSize; if ( k == 2 ) return uPaveVisSize;
  if ( k == 3 ) return uPaveBakSize; if ( k == 4 ) return uPaveTegelSize; if ( k == 7 ) return uPaveKeperSize;
  if ( k == 8 ) return uPaveWaaierSize; return uPaveKorrelSize;
}
// textuur-uv van een punt m (meters, straatframe); winkel: de as ligt midden in de textuur
vec2 paveTuv( int k, vec2 m ) { vec2 s = paveSize( k ); return k == 1 ? vec2( m.x / s.x, 0.5 + m.y / s.y ) : m / s; }
vec4 paveTex( int k, vec2 m, vec2 gx, vec2 gy ) {
  vec2 t = paveTuv( k, m ), s = paveSize( k );
  vec2 tx = gx / s, ty = gy / s;
  if ( k == 0 ) return textureGrad( uPaveKW, vec3( t, 0.0 ), tx, ty );
  if ( k == 1 ) return textureGrad( uPaveWinkel, t, tx, ty );
  if ( k == 2 ) return textureGrad( uPaveVisgraat, t, tx, ty );
  if ( k == 3 ) return textureGrad( uPaveBaksteen, t, tx, ty );
  if ( k == 4 ) return textureGrad( uPaveTegel, t, tx, ty );
  if ( k == 7 ) return textureGrad( uPaveKeper, t, tx, ty );
  if ( k == 8 ) return textureGrad( uPaveKW, vec3( t, 1.0 ), tx, ty );
  return textureGrad( uPaveKorrel, t, tx, ty );
}
// hoogte 0–1 uit een sample: alfa; korrel (asfalt/grind): grijswaarde, scheuren (alfa) dieper
float paveH( int k, vec4 c ) {
  if ( k == 5 || k == 6 ) return clamp( 0.5 * c.g / uKorrelMean, 0.0, 1.0 ) * mix( 0.3, 1.0, c.a );
  return c.a;
}
float paveHAt( int k, vec2 m, vec2 gx, vec2 gy ) { return paveH( k, paveTex( k, m, gx, gy ) ); }
// grove vlekken met vaste mip (geen afgeleiden nodig: mag in takken, goedkoop): ≈ 0 ± 0,1 zoals paveMacro
float paveBlob( vec2 w ) {
  float a = textureLod( uPaveKorrel, w / 29.0, 4.0 ).g, b = textureLod( uPaveKorrel, mat2( 0.8, 0.6, -0.6, 0.8 ) * w / 71.0, 4.0 ).g;
  return ( a + b ) / ( 2.0 * uKorrelMean ) - 1.0;
}
`;

/** Even grote RGBA8-DataTextures als lagen van één sampler2DArray (zelfde filters, sRGB, herhaling, mipmaps). */
export function textureArray(texs) {
  const { width: w, height: h } = texs[0].image;
  if (texs.some((t) => t.image.width !== w || t.image.height !== h)) throw new Error('textureArray: texturen niet even groot');
  const data = new Uint8Array(w * h * 4 * texs.length);
  texs.forEach((t, i) => data.set(t.image.data, i * w * h * 4));
  const a = new THREE.DataArrayTexture(data, w, h, texs.length);
  a.format = THREE.RGBAFormat; a.type = THREE.UnsignedByteType;
  a.colorSpace = texs[0].colorSpace; a.wrapS = a.wrapT = THREE.RepeatWrapping;
  a.magFilter = THREE.LinearFilter; a.minFilter = THREE.LinearMipmapLinearFilter; a.generateMipmaps = true;
  a.anisotropy = texs[0].anisotropy;
  a.needsUpdate = true;
  return a;
}

export function reliefPavingMaterial() {
  const { winkel, visgraat, keper, baksteen, tegel, korrel, koppen, waaier } = pavingTextures();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const v2 = (t) => new THREE.Vector2(...t.userData.meters);
  const uniforms = {
    uPaveWinkel: { value: winkel }, uPaveVisgraat: { value: visgraat }, uPaveBaksteen: { value: baksteen }, uPaveTegel: { value: tegel }, uPaveKorrel: { value: korrel }, uPaveKeper: { value: keper },
    uPaveKW: { value: textureArray([koppen, waaier]) },
    uPaveKoppenSize: { value: v2(koppen) }, uPaveWinkelSize: { value: v2(winkel) }, uPaveVisSize: { value: v2(visgraat) }, uPaveBakSize: { value: v2(baksteen) }, uPaveTegelSize: { value: v2(tegel) }, uPaveKorrelSize: { value: v2(korrel) }, uPaveKeperSize: { value: v2(keper) }, uPaveWaaierSize: { value: v2(waaier) },
    uKorrelMean: { value: korrelMeanLinear() },
    // regen: weather.js maakt de kleur van dit (witte) materiaal donkerder; daaruit volgt de natheid (lib/pavingRelief.js)
    uPaveWet: { get value() { return wetFromColor(mat.color.g, RAIN.wetMul[1]); } },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, RAIN_UNIFORMS);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPave;\nvarying float vPave;\nvarying vec2 vPaveUv;\nvarying vec3 vPaveP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPave = aPave; vPaveUv = uv; vPaveP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${RELIEF_GLSL}\n${WET_PAVING_GLSL}`)
      .replace('#include <map_fragment>', `
  int pk = int( vPave + 0.01 );
  bool pQuiet = fract( vPave + 0.01 ) > 0.1;
  vec2 pW = vPaveP.xz;
  vec2 pm = vPaveUv;
  vec2 pgx = dFdx( pm ), pgy = dFdy( pm );
  float pPx = max( length( pgx ), length( pgy ) );          // meters per schermpixel
  float pDist = length( vPaveP - cameraPosition );
  float pDetail = ( 1.0 - smoothstep( 14.0, 40.0, pDist ) ) * ( 1.0 - smoothstep( 0.012, 0.06, pPx ) );
  // wereldrichting (xz) van +u en +v: Jacobiaan wereld ← straatframe uit de schermafgeleiden
  mat2 pdM = mat2( pgx, pgy ), pdW = mat2( dFdx( pW ), dFdy( pW ) );
  float pDet = determinant( pdM );
  mat2 pJ = abs( pDet ) > 1e-14 ? pdW * inverse( pdM ) : mat2( 1.0 );
  vec2 pTu = normalize( pJ[ 0 ] + vec2( 1e-6, 0.0 ) ), pTv = normalize( pJ[ 1 ] + vec2( 0.0, 1e-6 ) );
  float pDepth = paveDepth( pk );
  vec3 pV = normalize( cameraPosition - vPaveP );
  // parallax (kinderkopjes, dichtbij): de straal zakt tussen de bolle koppen; 3 stappen met offsetbegrenzing
  vec2 pmP = pm;
  if ( ( pk == 0 || pk == 8 ) && pDetail > 0.0 ) {
    vec2 vt = vec2( dot( pV.xz, pTu ), dot( pV.xz, pTv ) ) / max( pV.y, 0.35 );
    for ( int i = 0; i < 3; i++ ) {
      float h = paveHAt( pk, pmP, pgx, pgy );
      pmP = pm - vt * pDepth * ( 1.0 - h ) * pDetail;
    }
  }
  vec4 pc = paveTex( pk, pmP, pgx, pgy );
  float pH = paveH( pk, pc );
  // normaal uit eindige verschillen (stap ≥ de mip-texel: in de verte vanzelf vlak, geen moiré)
  vec3 paveN = vec3( 0.0, 1.0, 0.0 );
  if ( pDetail > 0.0 ) {
    float e = max( paveTexel( pk ), 0.75 * pPx );
    float hu = paveHAt( pk, pmP + vec2( e, 0.0 ), pgx, pgy ), hv = paveHAt( pk, pmP + vec2( 0.0, e ), pgx, pgy );
    float boost = ( pk == 5 || pk == 6 ) ? 1.0 : 1.6;
    vec2 sl = vec2( hu - pH, hv - pH ) * pDepth / e * boost * pDetail;
    vec2 gw = sl.x * pTu + sl.y * pTv;                     // ∂h/∂x, ∂h/∂z in de wereld
    paveN = normalize( vec3( -gw.x, 1.0, -gw.y ) );
  }
  vec3 pv = pc.rgb;
  float pMacro = paveMacro( pW );
  float pBrick = ( pk == 3 || pk == 7 || pk == 4 ) ? 1.0 : 0.0;
  float pTone = pBrick > 0.5 ? paveTone( pW ) : 0.0;
  if ( pk == 6 ) pv *= asphaltShade( pm, pW, pc.a, pMacro );
  else pv *= 1.0 + 0.6 * pMacro + 1.6 * pTone;
  pv *= 1.0 + pBrick * vec3( 0.9, 0.2, -0.7 ) * clamp( pTone, -0.2, 0.2 );
  // holtes: voegen en de voet van de koppen krijgen minder hemellicht (alleen dichtbij; in de verte zit het in de mip)
  pv *= mix( 1.0, 0.72 + 0.28 * pH, pDetail * ( pk == 5 || pk == 6 ? 0.4 : 0.85 ) );
  // vuil: in de voegen van de rijbaan, vlekken over alles
  float pGrime = smoothstep( -0.02, 0.08, paveBlob( pW * 2.7 + 31.0 ) );
  pv *= 1.0 - ( pQuiet ? 0.06 : 0.14 ) * pGrime * ( 1.0 - pH );
  diffuseColor.rgb *= pv;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  // gras/mos tussen de stenen op rustige plekken (stoep, plein), in plukken; niet op asfalt/grind
  if ( pQuiet && pk != 5 && pk != 6 ) {
    float gn = paveBlob( pW * 3.3 + 17.0 ) + 0.5 * paveBlob( pW * 11.0 + 3.0 );
    float gm = smoothstep( 0.05, 0.11, gn ) * ( 1.0 - smoothstep( 0.18, 0.5, pH ) ) * ( pk == 0 || pk == 8 ? 1.0 : 0.6 );
    vec3 green = vec3( 0.075, 0.13, 0.03 ) * ( 0.7 + 0.6 * pc.g );
    diffuseColor.rgb = mix( diffuseColor.rgb, green, gm * 0.85 );
  }
  // nat: water blijft in de voegen en in lage plekken staan (plassen); daar spiegelt het, de rest krijgt een film
  float pWetJ = uPaveWet * ( 1.0 - smoothstep( 0.2, 0.55, pH ) );
  float pPuddle = uPaveWet > 0.0 ? uPaveWet * smoothstep( 0.02, 0.07, -paveBlob( pW * 1.9 + 7.0 ) - 0.15 * ( pH - 0.5 ) ) : 0.0;
  if ( uPaveWet > 0.0 ) pPuddle = max( pPuddle, rainPool( pW, uPaveWet ) ); // leuven.site-plassen: hier spat ook het water op
  float pWet = clamp( max( max( pWetJ, pPuddle ), 0.45 * uPaveWet ), 0.0, 1.0 );
  diffuseColor.rgb *= 1.0 - 0.3 * pWetJ - 0.2 * pPuddle;
  // regen (leuven.site): rimpels van druppels en voetstappen in de plassen
  vec2 pRip = pPuddle > 0.01 ? puddleRipples( vPaveP, pDist ) : vec2( 0.0 );
  paveN = normalize( mix( paveN, vec3( 0.0, 1.0, 0.0 ), pPuddle ) + vec3( pRip.x, 0.0, pRip.y ) * 0.35 * pPuddle );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  normal = normalize( ( viewMatrix * vec4( paveN, 0.0 ) ).xyz );`)
      .replace('#include <opaque_fragment>', `
  {
    // glans: ruwe steen droog (bijna niets), natte film/plassen spiegelen de lucht; zonneglinstering op natte koppen
    vec3 V = normalize( vViewPosition );
    float NdV = clamp( dot( normal, V ), 0.0, 1.0 );
    float F = 0.03 + 0.97 * pow( 1.0 - NdV, 5.0 );
    float rough = mix( pk == 0 || pk == 8 ? 0.62 : 0.8, 0.08, pWet );
    vec3 dif = max( diffuseColor.rgb, vec3( 0.02 ) );
    vec3 skyL = reflectedLight.indirectDiffuse / dif;       // hemelradiantie (Lambert: indirect = L · albedo)
    #ifdef USE_FOG
      skyL = mix( skyL, fogColor, 0.35 + 0.4 * pWet );     // aan de horizon spiegelt de mistkleur
    #endif
    outgoingLight += skyL * F * ( 1.0 - rough ) * ( 0.25 + 0.9 * pWet ) * ( 0.4 + 0.6 * max( pDetail, pWet ) );
    #if NUM_DIR_LIGHTS > 0
      vec3 Ed = reflectedLight.directDiffuse / dif * PI;    // direct invallend licht (incl. schaduw en N·L)
      vec3 Hh = normalize( directionalLights[ 0 ].direction + V );
      float n = 2.0 / ( rough * rough ) - 2.0;
      float spec = ( n + 8.0 ) / ( 8.0 * PI ) * pow( clamp( dot( normal, Hh ), 0.0, 1.0 ), n );
      outgoingLight += Ed * min( spec, 60.0 ) * F * ( 0.08 + 0.92 * pWet );
    #endif
    // regen (leuven.site): lichte kringen in de plassen en de strepen van koplampen/achterlichten op nat wegdek
    outgoingLight += vec3( 0.15, 0.19, 0.22 ) * pPuddle * length( pRip ) * min( 1.0, 4.0 * dot( skyL, vec3( 0.3, 0.5, 0.2 ) ) );
    if ( uWetLampCount > 0 ) outgoingLight += wetHeadlights( vPaveP, vec3( 0.0, 1.0, 0.0 ), paveN, 0.35 + 0.65 * pWet, pH );
  }
  #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'grond-bestrating-relief-v3';
  mat.name = 'bgt-bestrating';
  return mat;
}
