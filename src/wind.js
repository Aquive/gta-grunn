// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/streetWind.ts en
// web/src/game/canvasWind.ts, aangepast voor GTA Grunn.
//
// Eén stadswind (richting, klok, sterkte) die doek, vlaggetjes en parasols laat wapperen. Geen extra draw calls: elk
// bestaand materiaal krijgt via `windSway(material, soort)` een vertexshader-hook (verschuiving in wereldruimte), dus
// instancing/BatchedMesh blijven gewoon samen één call. De sterkte volgt het weer (lib/wind.js: bries + regen/buien,
// RAIN_UNIFORMS.uShower), er is geen tweede weersysteem. `?wind=0` = alles stil (geen shaderpatch), `?wind=0.6` = vaste
// sterkte, `?winddir=<graden waar de wind vandaan komt>`.
import * as THREE from 'three';
import { RAIN_UNIFORMS } from './rainUniforms.js';
import { STREET_GUST, windPeriod, windVector, windStrength, windDrift, parseWind, parseWindDir } from './lib/wind.js';

const search = typeof location === 'undefined' ? '' : location.search;
export const WIND_CONFIG = { ...parseWind(search), fromDeg: parseWindDir(search) };

/** Gedeeld uniform voor alle shaders: (richting x, richting z, klok s, sterkte 0..1). */
export const WIND = { value: new THREE.Vector4(...windVector(WIND_CONFIG.fromDeg), 0, 0) };
/** Vermenigvuldiger van de vlag-/spandoekwapper in de reclame-atlas (1 = zoals voorheen; wind aan: 0,6 bries … 1,9 storm). */
export const WIND_GAIN = { value: 1 };

/** Windstoot die op 'wereld' w een verplaatsing (m) geeft: weight × sterkte × (stoot × amp langs de wind + ripple × flap omhoog). */
const PUSH = /* glsl */ `
  uniform vec4 uStreetWind;
  ${STREET_GUST}
  vec3 windPush(vec3 w,vec3 root,float weight,float amp,float flap,float lag){
    float s=uStreetWind.w*weight;
    if(s<=0.) return vec3(0.);
    float t=uStreetWind.z-lag;
    float g=streetGust(root.xz,uStreetWind.xy,t);
    float rip=.16*sin(t*6.71+dot(w.xz,vec2(3.13,2.07)))+.074*sin(t*9.12-dot(w.xz,vec2(5.31,1.3)));
    vec2 p=uStreetWind.xy*g*amp;
    return s*vec3(p.x,rip*flap+g*flap*.35,p.y);
  }
`;

// Per soort: GLSL-functie windMove(lokaal, wereld, wortel) → verplaatsing in wereldruimte (m). `pos` is de lokale positie.
const KINDS = {
  // Parasol (terrasset): doek en baleinen wiegen mee met de wind (mast onder 2 m blijft staan), de rand klapt licht.
  parasol: {
    attribute: '',
    move: `
      vec3 windMove(vec3 pos,vec3 w,vec3 root){
        float tilt=smoothstep(2.,2.8,pos.y);
        float rim=step(1.95,pos.y)*step(pos.y,2.2)*step(.5,length(pos.xz));
        return windPush(w,root,tilt,.1,.012,.0)+windPush(w,root,rim,.04,.05,.2);
      }`,
  },
  // Marktkraam: voorrand van de luifel wappert (hangt aan de kap), het schortje onder het blad deint mee.
  canopy: {
    attribute: '',
    move: `
      vec3 windMove(vec3 pos,vec3 w,vec3 root){
        float rim=step(1.1,pos.z)*step(2.2,pos.y)*(1.-smoothstep(2.22,2.4,pos.y));
        float apron=step(.85,pos.z)*step(pos.y,1.)*clamp((.885-pos.y)/.45,0.,1.);
        return windPush(w,w,rim,.12,.05,.0)+windPush(w,w,apron,.05,.03,.1);
      }`,
  },
  // Doek aan een gevel/kap met per vertex een gewicht aSway (0 = vast, 1 = vrije zoom): luifels uit de straatreferentie.
  awning: {
    attribute: 'attribute float aSway;',
    move: `
      vec3 windMove(vec3 pos,vec3 w,vec3 root){
        return windPush(w,w,aSway,.2,.06,.0);
      }`,
  },
  // Vlaggetjes en lampions aan een snoer (festival): gewicht aSway per vertex, lampions pendelen mee.
  bunting: {
    attribute: 'attribute float aSway;',
    move: `
      vec3 windMove(vec3 pos,vec3 w,vec3 root){
        return windPush(w,w,aSway,.26,.1,.0);
      }`,
  },
};
export const WIND_KINDS = Object.keys(KINDS);

/**
 * Laat `material` wapperen volgens `kind` (parasol | canopy | awning | bunting). Werkt op gewone Mesh, InstancedMesh en
 * BatchedMesh (verplaatsing in wereldruimte na project_vertex). Met `?wind=0` doet dit niets (A/B). Geeft het materiaal terug.
 */
export function windSway(material, kind) {
  const def = KINDS[kind];
  if (!def) throw new Error(`windSway: onbekende soort ${kind}`);
  if (!WIND_CONFIG.on || material.userData.windKind) return material;
  material.userData.windKind = kind;
  const previous = material.onBeforeCompile;
  const baseKey = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    shader.uniforms.uStreetWind = WIND;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${def.attribute}\n${PUSH}\n${def.move}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 windLocal=vec4(transformed,1.);
          vec4 windOrigin=vec4(0.,0.,0.,1.);
          #ifdef USE_BATCHING
            windLocal=batchingMatrix*windLocal; windOrigin=batchingMatrix*windOrigin;
          #endif
          #ifdef USE_INSTANCING
            windLocal=instanceMatrix*windLocal; windOrigin=instanceMatrix*windOrigin;
          #endif
          vec3 windWorld=(modelMatrix*windLocal).xyz;
          vec3 windMoved=windMove(transformed,windWorld,(modelMatrix*windOrigin).xyz);
          mvPosition.xyz+=(viewMatrix*vec4(windMoved,0.)).xyz;
          gl_Position=projectionMatrix*mvPosition;
        }`);
  };
  material.customProgramCacheKey = () => `${baseKey}|wind-${kind}`;
  material.needsUpdate = true;
  return material;
}

/**
 * Windklok en -sterkte. `update(dt, reduced)` elk frame: de klok loopt gevouwen op windPeriod, de sterkte volgt zacht het
 * weer (buien = meer wind). Bij `reduced` (prefers-reduced-motion) staat alles stil (sterkte 0).
 */
export function createWind() {
  let t = 0, level = 0, started = false;
  const api = {
    get strength() { return WIND.value.w; },
    get time() { return t; },
    update(dt, reduced = false, shower = RAIN_UNIFORMS.uShower.value) {
      dt = Math.max(0, dt);
      t = (t + dt) % windPeriod;
      const target = reduced || !WIND_CONFIG.on ? 0 : WIND_CONFIG.fixed ?? windStrength(shower, windDrift(t));
      level = started ? level + (target - level) * (1 - Math.exp(-dt / 2.5)) : target; // eerste frame meteen op sterkte, daarna zacht
      started = true;
      WIND.value.set(WIND.value.x, WIND.value.y, t, level);
      WIND_GAIN.value = WIND_CONFIG.on ? 0.6 + 1.3 * level : 1;
    },
  };
  return api;
}
