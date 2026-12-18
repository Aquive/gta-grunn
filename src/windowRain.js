// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/windowRain.ts,
// aangepast voor GTA Grunn.
//
// Druppelsporen op ruiten: per ruit in het eigen vlak een glanzende kraal die langs een ondiep, krom kanaal omlaag
// loopt met een uitdovend spoor erachter. Geen schermtexturen of extra draw calls: een stukje GLSL dat in de
// bestaande glasshaders wordt gezet (gebakken panden, winkelpuien). Leuven: alleen de begane grond van het café
// (vPane.y < 3,48 m); hier alle ruiten, met het vlak uit de wereldpositie en -normaal.
import { RAIN_UNIFORMS as U } from './rainUniforms.js';

/** Declaraties (fragment, na #include <common>). */
export const PANE_RAIN_PARS = /* glsl */ `
uniform float uPaneTime, uPaneRain, uPaneSky;
`;

/**
 * Tekent de sporen op `outgoingLight` (vóór #include <opaque_fragment>); `pane` = (m langs de ruit, m omhoog).
 * Leuven gebruikte uSkyCol.b voor de helderheid van het spoor; hier uPaneSky (0 nacht … 1 dag).
 */
export const paneRainChunk = (pane) => /* glsl */ `
  {
    vec2 vPaneR = ${pane};
    float panePixel = max(fwidth(vPaneR.x), .0005);
    if (uPaneRain > .01 && panePixel < .016) {
      float lane = floor(vPaneR.x * 5.);
      float seed = fract(sin(lane * 34.733) * 2417.13);
      float speed = (1. + floor(seed * 3.)) / 12.;
      float head = 1.65 * fract(vPaneR.y / 1.65 + uPaneTime * speed + seed * 8.7);
      float bend = .012 * sin(vPaneR.y * 11. + lane) + .002 * sin(vPaneR.y * 53.);
      float x = vPaneR.x - (lane + .19 + .62 * seed) * .2 - bend;
      float bead = 1. - smoothstep(.001, .011, head);
      float size = .0018 + .0045 * bead;
      float trail = 1. - smoothstep(.01, .16 + seed * .47, head);
      float stripe = 1. - smoothstep(size * .28, size + panePixel, abs(x));
      float wet = stripe * trail * uPaneRain * (1. - smoothstep(.006, .016, panePixel));
      outgoingLight *= 1. - .32 * wet;
      outgoingLight += vec3(.54,.71,.83) * (.13 + .36 * bead) * wet *
                       smoothstep(-size, size, x) * (.48 + .52 * uPaneSky);
    }
  }
`;

/** Uniforms voor in onBeforeCompile (shader.uniforms). uPaneRain = regensterkte (Leuven uShower). */
export function paneRainUniforms(uniforms) {
  uniforms.uPaneTime = U.uPaneTime;
  uniforms.uPaneRain = U.uShower;
  uniforms.uPaneSky = PANE_SKY;
  return uniforms;
}
/** Dag (1) … nacht (0), gezet door weather.js. */
export const PANE_SKY = { value: 1 };

/**
 * Leuven `windowRain(glass)`: wikkel de bestaande onBeforeCompile van een glasmateriaal met vertex-world-positie
 * `worldVarying` en -normaal `normalVarying` (vec3-varyings die de shader al heeft).
 */
export function windowRain(glass, worldVarying, normalVarying) {
  const reflect = glass.onBeforeCompile;
  const key = glass.customProgramCacheKey?.() ?? '';
  glass.customProgramCacheKey = () => `${key}+regen-op-ruiten`;
  glass.onBeforeCompile = function (shader, renderer) {
    reflect?.call(this, shader, renderer);
    paneRainUniforms(shader.uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PANE_RAIN_PARS}`)
      .replace('#include <opaque_fragment>', `${paneRainChunk(`vec2(dot(${worldVarying}.xz, normalize(vec2(${normalVarying}.z, -${normalVarying}.x) + 1e-5)), ${worldVarying}.y)`)}\n#include <opaque_fragment>`);
  };
  glass.needsUpdate = true;
  return glass;
}
