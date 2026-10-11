// Bestratingsmateriaal van de BGT-grondlaag (src/ground.js): één Lambert-materiaal voor alle bestrate vlakken, dat per
// vertex (attribuut aPave) de textuur kiest: kinderkopjes (map), winkelklinker, visgraat, baksteen, tegels of korrel
// (asfalt, rood fietspadasfalt, grind). Alle zes
// worden altijd gesampled (uniforme besturing: mipmaps/derivaten blijven kloppen), zodat stoep, rijbaanklinkers,
// winkelstraten, asfalt en de Grote Markt in één draw call gaan. Geen enkel verhard vlak is effen. Kleur per vertex = tint (groundSurface.SURFACE_MATERIALS).
// uv in meters (straatframe, src/lib/groundSurface.js): u langs de straat, v dwars vanaf de as.
import * as THREE from 'three';
import { cobbleTexture, pavingTextures } from './materials.js';
import { KORREL } from './lib/paving.js';

/** Textuur-id per bestratingstype (aPave). 'asfalt' = korreltextuur + rijsporen, reparatievlakken en haarscheuren. */
export const PAVE_KIND = Object.freeze({ cobble: 0, winkel: 1, visgraat: 2, baksteen: 3, tegel: 4, korrel: 5, asfalt: 6, keper: 7 });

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
