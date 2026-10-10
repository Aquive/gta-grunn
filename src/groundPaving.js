// Bestratingsmateriaal van de BGT-grondlaag (src/ground.js): één Lambert-materiaal voor alle bestrate vlakken, dat per
// vertex (attribuut aPave) de textuur kiest: kinderkopjes (map), winkelklinker, visgraat, baksteen of tegels. Alle vijf
// worden altijd gesampled (uniforme besturing: mipmaps/derivaten blijven kloppen), zodat stoep, rijbaanklinkers,
// winkelstraten en de Grote Markt in één draw call gaan. Kleur per vertex = tint (groundSurface.SURFACE_MATERIALS).
// uv in meters (straatframe, src/lib/groundSurface.js): u langs de straat, v dwars vanaf de as.
import * as THREE from 'three';
import { cobbleTexture, pavingTextures } from './materials.js';

/** Textuur-id per bestratingstype (aPave). */
export const PAVE_KIND = Object.freeze({ cobble: 0, winkel: 1, visgraat: 2, baksteen: 3, tegel: 4 });

let shared = null;
/** Het (gedeelde) bestratingsmateriaal; polygonOffset zet de aanroeper (layers.js). */
export function groundPavingMaterial() {
  if (shared) return shared;
  const { winkel, visgraat, baksteen, tegel } = pavingTextures();
  const mat = new THREE.MeshLambertMaterial({ map: cobbleTexture(), vertexColors: true });
  const v2 = (t) => new THREE.Vector2(...t.userData.meters);
  const uniforms = {
    uPaveWinkel: { value: winkel }, uPaveVisgraat: { value: visgraat }, uPaveBaksteen: { value: baksteen }, uPaveTegel: { value: tegel },
    uPaveWinkelSize: { value: v2(winkel) }, uPaveVisSize: { value: v2(visgraat) }, uPaveBakSize: { value: v2(baksteen) }, uPaveTegelSize: { value: v2(tegel) },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPave;\nvarying float vPave;\nvarying vec2 vPaveUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPave = aPave; vPaveUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uPaveWinkel; uniform sampler2D uPaveVisgraat; uniform sampler2D uPaveBaksteen; uniform sampler2D uPaveTegel;
uniform vec2 uPaveWinkelSize; uniform vec2 uPaveVisSize; uniform vec2 uPaveBakSize; uniform vec2 uPaveTegelSize;
varying float vPave; varying vec2 vPaveUv;`)
      .replace('#include <map_fragment>', `
  vec4 pv0 = texture2D( map, vMapUv );
  vec4 pv1 = texture2D( uPaveWinkel, vec2( vPaveUv.x / uPaveWinkelSize.x, 0.5 + vPaveUv.y / uPaveWinkelSize.y ) );
  vec4 pv2 = texture2D( uPaveVisgraat, vPaveUv / uPaveVisSize );
  vec4 pv3 = texture2D( uPaveBaksteen, vPaveUv / uPaveBakSize );
  vec4 pv4 = texture2D( uPaveTegel, vPaveUv / uPaveTegelSize );
  diffuseColor *= vPave < 0.5 ? pv0 : vPave < 1.5 ? pv1 : vPave < 2.5 ? pv2 : vPave < 3.5 ? pv3 : pv4;`);
  };
  mat.customProgramCacheKey = () => 'grond-bestrating-v1';
  mat.name = 'bgt-bestrating';
  shared = mat;
  return mat;
}
