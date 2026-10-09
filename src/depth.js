// Globale diepte-instellingen tegen z-fighting (zie ook src/layers.js voor de laagstapel).
//
// De renderer wordt gemaakt met `reversedDepthBuffer: true` (three valt zelf terug op de gewone buffer zonder
// EXT_clip_control). Omgekeerde diepte (1 = dichtbij, 0 = ver) met clip-bereik [0, 1] houdt de precisie op
// 100–1000 m vrijwel gelijk aan die dichtbij; gemeten (headless) verdween het flikkeren van lagen 1–5 cm boven
// elkaar op 300–1100 m volledig, waar de gewone buffer daar 30–100 % fout tekende.

/**
 * three 0.186 keert bij een omgekeerde dieptebuffer alleen polygonOffsetFactor om, niet polygonOffsetUnits.
 * Daardoor schuift een materiaal met negatieve units (bedoeld: naar de camera) recht van boven gezien juist
 * naar achter (gemeten: coplanaire vlakken 100 % verkeerd om). Hier keren we units op de GL-aanroep om.
 */
export function fixReversedPolygonOffset(renderer) {
  if (!renderer.capabilities.reversedDepthBuffer) return false;
  const gl = renderer.getContext();
  if (gl.__unitsFlipped) return true;
  const polygonOffset = gl.polygonOffset.bind(gl);
  gl.polygonOffset = (factor, units) => polygonOffset(factor, -units);
  gl.__unitsFlipped = true;
  return true;
}

/** Schaduw-bias voor de zon: geen acne/strepen op vlakke wegen, zonder zichtbaar loskomende schaduwen. */
export function configureSunShadow(sun) {
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04; // ≈ 1/6 schaduwtexel (500 m / 2048 ≈ 0,24 m)
}

/** Alles in één keer vanuit main.js, direct na het maken van renderer en zon. */
export function setupDepth(renderer, sun) {
  fixReversedPolygonOffset(renderer);
  if (sun) configureSunShadow(sun);
}

/**
 * Randlijnen (LineSegments) liggen precies op de randen van de vlakken eronder en vallen daar half weg.
 * polygonOffset werkt niet op lijnen, dus trekken we ze in de vertex-shader een fractie `k` van de
 * kijkafstand naar de camera (x/y op het scherm blijft exact gelijk): 1 mm op 10 m, 3 cm op 300 m.
 */
export function pullTowardCamera(material, k = 1e-4) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>\n\tmvPosition.xyz *= ${(1 - k).toFixed(6)};\n\tgl_Position = projectionMatrix * mvPosition;`);
  };
  material.customProgramCacheKey = () => `pull-${k}`;
  return material;
}
