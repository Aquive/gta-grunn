// Globale diepte-instellingen tegen z-fighting (zie ook src/layers.js voor de laagstapel).
//
// De renderer wordt gemaakt met `reversedDepthBuffer: true` (three valt zelf terug op de gewone buffer zonder
// EXT_clip_control). Omgekeerde diepte (1 = dichtbij, 0 = ver) met clip-bereik [0, 1] houdt de precisie op
// 100–1000 m vrijwel gelijk aan die dichtbij; gemeten (headless) verdween het flikkeren van lagen 1–5 cm boven
// elkaar op 300–1100 m volledig, waar de gewone buffer daar 30–100 % fout tekende.

import { REVISION, PCFShadowMap } from 'three';

/** three-revisies waarin WebGLState.setPolygonOffset bij omgekeerde diepte alleen de factor omdraait (zie tests/depth.test.js). */
export const UNITS_BUG_REVISIONS = new Set(['186']);
const patched = new WeakSet();

/**
 * three 0.186 keert bij een omgekeerde dieptebuffer alleen polygonOffsetFactor om, niet polygonOffsetUnits.
 * Daardoor schuift een materiaal met negatieve units (bedoeld: naar de camera) recht van boven gezien juist
 * naar achter (gemeten: coplanaire vlakken 100 % verkeerd om; ook de grachtuitsparing breekt).
 * We keren units op de GL-aanroep om, per aanroep alleen als de buffer op dat moment omgekeerd staat
 * (renderer.resetState() zet hem tijdelijk terug), en alleen voor revisies met de bug.
 */
export function fixReversedPolygonOffset(renderer, revision = REVISION) {
  if (!UNITS_BUG_REVISIONS.has(revision)) {
    console.warn(`depth.js: three r${revision} niet gecontroleerd op de polygonOffset-units-bug; geen patch (zie tests/depth.test.js)`);
    return false;
  }
  const gl = renderer.getContext();
  if (patched.has(gl)) return true;
  const depth = renderer.state.buffers.depth;
  const polygonOffset = gl.polygonOffset.bind(gl);
  gl.polygonOffset = (factor, units) => polygonOffset(factor, depth.getReversed() ? -units : units);
  patched.add(gl);
  return true;
}

/** Schaduw-bias voor de zon: geen acne/strepen op vlakke wegen, zonder zichtbaar loskomende schaduwen. */
export const SUN_SHADOW_BIAS = 0.0004;
/**
 * Teken van de bias: three's PCF-pad doet `shadowCoord.z += shadowBias` óók bij omgekeerde diepte (vergelijking
 * GEQUAL), terwijl BASIC/VSM het teken daar omkeren. Onder omgekeerde diepte + PCF moet de bias dus positief zijn
 * (naar het licht), anders negatief. Zelfde soort three-inconsistentie als bij polygonOffset hierboven.
 */
export function shadowBiasFor(reversed, shadowType) {
  return reversed && shadowType === PCFShadowMap ? SUN_SHADOW_BIAS : -SUN_SHADOW_BIAS;
}
export function configureSunShadow(sun, renderer) {
  const reversed = !!renderer?.capabilities?.reversedDepthBuffer;
  sun.shadow.bias = shadowBiasFor(reversed, renderer?.shadowMap?.type ?? PCFShadowMap);
  sun.shadow.normalBias = 0.04; // ≈ 1/6 schaduwtexel (500 m / 2048 ≈ 0,24 m)
}

/** Alles in één keer vanuit main.js, direct na het maken van renderer en zon. */
export function setupDepth(renderer, sun) {
  fixReversedPolygonOffset(renderer);
  if (sun) configureSunShadow(sun, renderer);
}

/**
 * Randlijnen (LineSegments) liggen precies op de randen van de vlakken eronder en vallen daar half weg.
 * polygonOffset werkt niet op lijnen, dus trekken we ze in de vertex-shader een fractie `k` van de
 * kijkafstand naar de camera (x/y op het scherm blijft exact gelijk): 1 mm op 10 m, 3 cm op 300 m.
 */
export function pullTowardCamera(material, k = 1e-4) {
  const prev = material.onBeforeCompile; // bestaande hook blijft werken
  material.onBeforeCompile = (shader, r) => {
    prev?.call(material, shader, r);
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>\n\tmvPosition.xyz *= ${(1 - k).toFixed(6)};\n\tgl_Position = projectionMatrix * mvPosition;`);
  };
  material.customProgramCacheKey = () => `pull-${k}`;
  return material;
}
