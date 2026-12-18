// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/masonry.ts, aangepast voor GTA Grunn
// Letterlijke port van de twee materialen (TS → JS). Aangepast: `U.uNight` komt uit onze RAIN_UNIFORMS (zelfde
// betekenis: 0 dag … 1 nacht) en `vStreetWorld` (bij Leuven een gedeelde varying uit env.ts) zetten we hier zelf in
// de vertexshader. Onze generatorgevels, gebakken panden en daken gebruiken de korrel en het steenverband via
// src/lib/metselwerk.js (zelfde formules, met uitfaden op afstand); deze materialen zijn er voor modellen met
// vertexkleuren en een attribuut `finishKind` (0 = korrel, 1 = baksteen, 2 = licht).
import * as T from 'three';
import { RAIN_UNIFORMS as U } from './rainUniforms.js';

export function wallFinish() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  mat.customProgramCacheKey = () => 'plein masonry';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float finishKind; varying vec3 vWall; varying float vKind;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n vWall=position; vKind=finishKind;',
      );
    shader.fragmentShader =
      'varying vec3 vWall; varying float vKind;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 face = vec2(vWall.x+vWall.z,vWall.y);
        float grain=fract(sin(dot(floor(face*36.),vec2(4.151,8.334)))*4223.);
        vec2 row=face/vec2(.243,.087);
        row.x+=.5*mod(floor(row.y),2.);
        vec2 aa=fwidth(row);
        if(vKind>.5 && vKind<1.5){
          vec2 seam=abs(fract(row)-.5);
          vec2 joint=smoothstep(vec2(.478,.441)-aa*.5,vec2(.478,.441)+aa*.5+.002,seam);
          float detail=1.-smoothstep(.46,2.,aa.y);
          float brick=fract(sin(dot(floor(row),vec2(21.3,96.2)))*3899.);
          diffuseColor.rgb*=1.+detail*(brick*.38-.19);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.51,.42),.095+.52*detail*(max(joint.x,joint.y)-.19));
        }
        diffuseColor.rgb*=.963+grain*.074;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        if(vKind>1.5) outgoingLight+=diffuseColor.rgb*1.94;
        #include <opaque_fragment>`,
        );
  };
  return mat;
}

export function carvedFinish() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61 });
  mat.customProgramCacheKey = () => 'plein carved windows';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTwilight = U.uNight;
    // GTA Grunn: vStreetWorld (wereldpositie) zelf meegeven; bij Leuven komt die uit de gedeelde env-chunks.
    shader.vertexShader = 'varying vec3 vStreetWorld;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n vStreetWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
    );
    shader.fragmentShader =
      'uniform float uTwilight;\nvarying vec3 vStreetWorld;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // The blue glass in the Blender bays reflects the sky. Individual
      // rooms light up after dusk, in the same pattern on each visit.
      if(vColor.b > vColor.r+.047 && vColor.g > vColor.r+.025){
        vec3 wc=vStreetWorld;
        vec2 cell=floor(vec2(wc.x+wc.z,wc.y)/vec2(2.7,3.8));
        float lit=step(.49,fract(sin(dot(cell,vec2(24.79,4.17)))*4123.));
        float blind=smoothstep(.86,.95,fract(wc.y*6.));
        outgoingLight+=vec3(.064,.112,.146)*(.51+.42*fract(wc.y*.26))*(1.-uTwilight);
        outgoingLight+=vec3(.685,.399,.17)*uTwilight*lit*(1.-.18*blind);
      }
      #include <opaque_fragment>`,
      );
  };
  return mat;
}
