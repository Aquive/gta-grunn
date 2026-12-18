// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/wetPaving.ts en
// de plasrimpels/voetstappen uit web/src/engine/post.ts (ripple, uFootfalls), aangepast voor GTA Grunn.
//
// GLSL voor de natte bestrating (src/groundPaving.js):
// - wetHeadlights: de spiegeling van een lage lamp ligt op de lijn van lamp naar kijker; de plek op die lijn hangt af
//   van beide hoogtes boven het wegvlak; het reliëf van de stenen breekt de strook op (Leuven, ongewijzigd);
// - rainRipple: een willekeurig getimede capillaire golf per wereldcel in staand water (Leuven post.ts `ripple`;
//   daar in de schermruimte-plassen, hier op de normaal van de plassen in de bestratingsshader);
// - footfallRipple: kringen om de laatste vier voetstappen van de speler in een plas.
import { COVER_GLSL } from './rainCover.js';

export const WET_PAVING_GLSL = /* glsl */ `
uniform int uWetLampCount;
uniform vec4 uWetLamps[4];
uniform vec3 uWetLines[4];
uniform float uShower, uRainClock;
uniform vec4 uFootfalls[4];
uniform sampler2D uRainNoise;
${COVER_GLSL}
vec3 wetHeadlights(vec3 world,vec3 normal,vec3 surface,float film,float grain) {
  vec3 sum = vec3(0.);
  float eyeHeight = dot(cameraPosition - world,normal);
  if(eyeHeight < .12) return vec3(0.);
  for (int i=0; i<4; i++) {
    if(i>=uWetLampCount) break;
    vec4 lamp = uWetLamps[i];
    vec3 line = uWetLines[i];
    vec2 delta = world.xz-lamp.xz;
    float along = dot(delta,line.xy);
    float across = dot(delta,vec2(-line.y,line.x));
    if(abs(across)>.68 || along<.12 || along>min(line.z,14.)) continue;
    float h = dot(lamp.xyz-world,normal);
    if(h<.08 || h>1.6) continue;
    float centre = line.z*h/(h+eyeHeight);
    float depth = (along-centre)/(.44+.58*centre);
    float width = (.103+.011*along)*(.74+.52*grain);
    float lateral = (across+.24*dot((surface-normal).xz,vec2(-line.y,line.x)))/width;
    float falloff = exp(-1.5*depth*depth-1.6*lateral*lateral);
    float breakup = .19+1.07*smoothstep(.32,.68,grain+1.8*dot((surface-normal).xz,line.xy));
    vec3 tint = lamp.w < 0. ? vec3(1.,.026,.009) : vec3(1.,.945,.81);
    sum += tint*abs(lamp.w)*falloff*breakup*smoothstep(.12,.6,along)*(1.-smoothstep(9.,14.,along));
  }
  return sum*film;
}
vec2 rainRipple(vec2 p){
  vec2 cell=floor(p);
  vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
  vec2 d=fract(p)-(.32+.36*seed.xy);
  float r=length(d),age=fract(uRainClock*.97+seed.z);
  float wave=r-age*.32;
  float envelope=(1.-smoothstep(.2,.32,r))*(1.-age)*smoothstep(0.,.09,age);
  return d/max(.001,r)*sin(wave*150.)*exp(-abs(wave)*35.)*envelope;
}
// plas (Leuven post.ts: diepte uit drie schalen van dezelfde ruis als tyreSpray.ts waterDepth), 0–1 × natheid
float rainPool(vec2 w, float wet){
  float fine=texture(uRainNoise,w*.63).r-.5;
  float basin=texture(uRainNoise,w*.039).r+.32*texture(uRainNoise,w.yx*.17).r+.15*fine;
  return smoothstep(.695,.84,basin+wet*.116)*wet;
}
// rimpels in een plas op wereldpunt w op afstand z van de camera (0 buiten 14 m of onder een dak)
vec2 puddleRipples(vec3 w,float z){
  vec2 rain=vec2(0.);
  if(z>14. || underCover(w)) return rain;
  if(uShower>.01) rain=(rainRipple(w.xz*1.6)+rainRipple(w.zx*2.15+.38).yx)*uShower*(1.-smoothstep(6.,14.,z));
  if(z<10.){
    for(int i=0;i<4;i++){
      vec4 foot=uFootfalls[i];
      float age=mod(uRainClock-foot.z+3600.,3600.);
      if(foot.w<=0.||age>.95)continue;
      vec2 offset=w.xz-foot.xy;
      float r=length(offset),dr=r-.065-.59*age;
      float wake=cos(91.*dr)*exp(-abs(dr)*19.)*foot.w*(1.-age);
      rain+=offset/max(.01,r)*wake;
    }
  }
  return rain;
}
`;
