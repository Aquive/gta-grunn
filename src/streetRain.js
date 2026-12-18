// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/streetRain.ts,
// aangepast voor GTA Grunn.
//
// Regenstrepen rond de camera: 14 000 instanced quads (1 draw call) waarvan de middelpunten herhalen in een
// camera-relatief volume van 26 m; beide uiteinden van een streep delen dezelfde omslag, zodat een grens nooit een
// lange lijn geeft. Aantal = 14 000 × sterkte. Lichter overdag, donkerder 's nachts. Geen druppels onder een dak
// (lib/rainCover.js, i.p.v. Leuvens vaste lijst cafés/perrons) en niet in de bus/auto waar de speler in zit.
// Weggelaten t.o.v. Leuven: de zaklamp (`torch`) en de winkelopeningen (`shopOpening`): die hebben we niet.
import * as THREE from 'three';
import { RAIN_UNIFORMS as U } from './rainUniforms.js';
import { COVER_GLSL } from './lib/rainCover.js';
import { VISIBLE_RAIN, damp } from './lib/rain.js';

export const STREET_DROPS = 14000;

export function createStreetRain(scene, { count = STREET_DROPS, random = Math.random } = {}) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => random()), 4));
  geometry.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      clock: U.uRainClock, rain: U.uShower, night: U.uNight, uCoverTex: U.uCoverTex, uCoverOrigin: U.uCoverOrigin,
      bus: { value: new THREE.Vector4(0, 0, 0, 0) }, busSize: { value: new THREE.Vector2(6.12, 1.34) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    fog: false,
    vertexShader: /* glsl */ `
    ${COVER_GLSL}
    uniform float clock,rain,night;
    uniform vec4 bus;
    uniform vec2 busSize;
    attribute vec4 seed;
    varying vec2 v;
    varying vec3 light;
    void main(){
      vec3 velocity=vec3(1.7+.6*seed.x,-9.-5.*seed.w,.55);
      vec3 delta=mod(seed.xyz*26.+velocity*clock-cameraPosition,26.)-13.;
      vec3 world=delta+cameraPosition;
      vec2 fromBus=world.xz-bus.xy;
      bool aboard=dot(bus.zw,bus.zw)>.5 && abs(dot(bus.zw,fromBus))<busSize.x && abs(dot(vec2(bus.w,-bus.z),fromBus))<busSize.y;
      if(aboard || underCover(world)){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float d=length(delta);
      vec4 view=viewMatrix*vec4(world+position.y*velocity*(.004+.005*seed.w),1.);
      view.x+=position.x*max(.003,d*.00084);
      gl_Position=projectionMatrix*view;
      v=position.xy;
      light=vec3(.62,.77,.94)*(.56-.38*night);
      light*=smoothstep(.65,2.4,d)*(1.-smoothstep(6.,13.,d))*(.19+.23*seed.w)*sqrt(rain);
    }`,
    fragmentShader: /* glsl */ `
    varying vec2 v;
    varying vec3 light;
    void main(){gl_FragColor=vec4(light,(1.-abs(v.x))*(1.-v.y*v.y));}`,
  });
  const drops = new THREE.Mesh(geometry, material);
  drops.name = 'straatregen';
  drops.frustumCulled = false;
  drops.renderOrder = 70;
  drops.visible = false;
  scene.add(drops);
  let step = 0;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    mesh: drops,
    /** Geen druppels in het voertuig van de speler: pos = {x, z, heading (0 = noord)}, halve lengte/breedte. */
    shelter(pos, half = [2.3, 0.95]) {
      const cover = material.uniforms.bus.value;
      // Leuven: bus.zw = (sin, cos) van de koers, langs = dot(zw, Δ); hier vooruit = (sin h, −cos h)
      if (pos) { cover.set(pos.x, pos.z, Math.sin(pos.heading), -Math.cos(pos.heading)); material.uniforms.busSize.value.set(half[0], half[1]); } else cover.set(0, 0, 0, 0);
    },
    /** Voetstap van de speler in een plas (Leuven footprint): kringen in de bestratingsshader. */
    footprint(x, z, yaw, side, speed) {
      if (reduced) return;
      const footprints = U.uFootfalls.value;
      footprints[step].set(x + Math.cos(yaw) * side, z + Math.sin(yaw) * side, U.uRainClock.value, Math.min(1, 0.48 + speed * 0.1));
      step = (step + 1) % footprints.length;
    },
    /** dt in s; target = doelsterkte (lib/rain.js showerTarget). Geeft de huidige sterkte terug. */
    update(dt, target, still = reduced) {
      U.uShower.value = damp(U.uShower.value, target, 2.4, dt);
      if (U.uShower.value < 1e-4 && target === 0) U.uShower.value = 0;
      drops.visible = U.uShower.value > VISIBLE_RAIN;
      if (!still) U.uRainClock.value = (U.uRainClock.value + dt) % 3600;
      // Alle drie de snelheden van de ruitsporen herhalen na twaalf seconden (Leuven); stil bij reduced motion
      if (drops.visible && !still) U.uPaneTime.value = (U.uPaneTime.value + dt) % 12;
      geometry.instanceCount = Math.floor(count * U.uShower.value);
      return U.uShower.value;
    },
    dispose() {
      drops.removeFromParent();
      geometry.dispose();
      material.dispose();
      U.uShower.value = U.uPaneTime.value = 0;
      for (const foot of U.uFootfalls.value) foot.w = 0;
    },
  };
}
