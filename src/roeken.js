// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/skyline.ts (rooks), aangepast voor GTA Grunn.
// Een zwerm van 14 roeken die boven de Martinitoren rondcirkelt: één InstancedBufferGeometry-mesh (+1 draw call), alle
// beweging (cirkel, vleugelslag, hellen) in de vertex-shader, silhouet donker met een snufje mist. Overdag en in de schemering;
// 's nachts slapen ze (verborgen). `?roeken=0` = uit.
import * as THREE from 'three';
import { rookVertices, ROOK_COUNT } from './lib/roeken.js';

export function createRoeken(centre) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(rookVertices(), 3));
  geo.instanceCount = ROOK_COUNT;
  const clock = { value: 0 }, haze = { value: new THREE.Color('#9aa5b0') };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { clock, haze },
    vertexShader: `
      uniform float clock;
      void main(){
        float id=float(gl_InstanceID);
        float drift=clock*.53+id*2.4;
        float t=clock*.19+id*.058+.048*sin(drift);
        float r=37.+sin(id*4.3)*7.+1.6*cos(drift);
        float beat=clock*(19.+2.*sin(id*3.7))+id*4.;
        float effort=smoothstep(-.55,.18,sin(clock*(1.6+.3*cos(id))+id*2.7));
        vec3 p=position;
        // De pols loopt voor op de tippen. Houd de spanwijdte constant door de slag en laat een ondiepe boog staan als de vogel zweeft.
        float arm=clamp(abs(p.x)-.055,0.,.235);
        float hand=max(abs(p.x)-.29,0.);
        float lift=.35+.82*effort*sin(beat);
        float flex=-.27+effort*(.19+1.04*sin(beat-.85));
        p.x+=sign(p.x)*(arm*(cos(lift)-1.)+hand*(cos(flex)-1.));
        p.y+=arm*sin(lift)+hand*sin(flex);
        float bank=.21+.24*cos(drift);
        p.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
        p.y-=.036*effort*sin(beat);
        p.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xz;
        p*=1.-smoothstep(66.,80.,length(cameraPosition.xz-modelMatrix[3].xz));
        p+=vec3(cos(t)*r,24.+sin(id*8.)*2.7+sin(t*3.)*1.8,sin(t)*r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform vec3 haze;
      void main(){gl_FragColor=vec4(vec3(.012)+haze*.18,1.);}
    `,
  }));
  mesh.position.set(centre.x, centre.y ?? 0, centre.z);
  mesh.frustumCulled = false;
  mesh.name = 'roeken';
  return {
    mesh,
    /** t = absolute seconden; fogColor = mistkleur van de scène; night 0..1 (0 = dag): vanaf 0,6 slapen ze. */
    update(t, fogColor, night = 0) {
      clock.value = t % 6283.185; // 2000π: de meeste snelheden zijn veelvouden van 0,01 rad/s, de cirkelstand blijft gelijk bij het vouwen; alleen de vleugelfase springt, onzichtbaar
      if (fogColor) haze.value.copy(fogColor);
      mesh.visible = night < 0.6;
    },
  };
}
