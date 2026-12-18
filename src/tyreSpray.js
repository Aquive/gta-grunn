// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/tyreSpray.ts,
// aangepast voor GTA Grunn.
//
// Opspattend water achter de banden: per band worden langs het afgelegde spoor op vaste afstanden (7,3 cm) druppels
// gelanceerd waar een plas staat (lib/rain.js waterDepth, dezelfde ruis als Leuvens plassenpass), met een snelheid
// naar achteren/opzij die met de rijsnelheid groeit. Een ringbuffer van 896 instanced quads (1 draw call); alleen
// het nieuw geschreven stuk gaat naar de GPU. De druppels vliegen ballistisch in de vertexshader.
// Groningen: banden uit de verkeersagenten (x, z, koers, wielbasis/spoorbreedte uit lib/carModels.js) i.p.v.
// Leuvens wheelContacts op het voertuigmodel; geen water onder een dak (lib/rainCover.js).
import * as THREE from 'three';
import { RAIN_UNIFORMS as U } from './rainUniforms.js';
import { COVER_GLSL } from './lib/rainCover.js';
import { VISIBLE_RAIN, waterDepth } from './lib/rain.js';

export const MINI_DROPS = 240;
export const SPRAY_CAPACITY = 896;
export const SPRAY_SPACING = 0.073;

export function createTyreSpray(scene, { noise }) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const capacity = SPRAY_CAPACITY;
  const spawn = new THREE.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(THREE.DynamicDrawUsage);
  const launch = new THREE.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(THREE.DynamicDrawUsage);
  const streams = [spawn, launch];
  geometry.setAttribute('spawn', spawn);
  geometry.setAttribute('launch', launch);
  geometry.instanceCount = 0;
  const clock = { value: 0 };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    side: THREE.DoubleSide,
    uniforms: { clock, night: U.uNight, uCoverTex: U.uCoverTex, uCoverOrigin: U.uCoverOrigin },
    vertexShader: /* glsl */ `
      ${COVER_GLSL}
      uniform float clock,night;
      attribute vec4 spawn,launch;
      varying vec2 uvDrop;
      varying vec4 colour;
      void main(){
        float age=clock-spawn.w;
        vec3 velocity=launch.xyz;
        float fall=age*(velocity.y-4.905*age);
        if(age<0. || fall<0. || launch.w==0. || underCover(spawn.xyz)) {
          gl_Position=vec4(2.,2.,2.,1.); return;
        }
        // Keep the drop in world space after it leaves the moving tread.
        vec3 p=spawn.xyz + vec3(velocity.x*age,fall,velocity.z*age);
        velocity.y-=9.81*age;
        vec4 at=viewMatrix*vec4(p,1.);
        vec2 along=(mat3(viewMatrix)*velocity).xy;
        float streak=length(along);
        along=streak>.001 ? along/streak : vec2(0.,1.);
        // A narrow highlight in the centre of a soft, widening spray.
        float radius=.019+.019*launch.w+.082*age;
        uvDrop=position.xy;
        at.xy+=along*position.y*(radius+.019*streak)+vec2(-along.y,along.x)*position.x*radius;
        float opacity=launch.w*(1.-smoothstep(.28,1.,age*4.905/launch.y));
        colour=vec4(mix(vec3(.735,.851,.937),vec3(.249,.367,.502),night),opacity);
        gl_Position=projectionMatrix*at;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 uvDrop;
      varying vec4 colour;
      void main(){
        float r=dot(uvDrop,uvDrop);
        float core=dot(uvDrop*vec2(4.5,1.9),uvDrop*vec2(4.5,1.9));
        float a=.12*(1.-smoothstep(0.,1.,r))+.55*(1.-smoothstep(0.,1.,core));
        gl_FragColor=vec4(colour.rgb,colour.a*a);
      }`,
  }));
  mesh.name = 'opspattend water';
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const tracks = new WeakMap();
  let frame = 0, head = 0, size = 0, limit = capacity, seed = 13477, end = 0, written = 0;
  // Independent launch speeds break up the regularly spaced tracks.
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function reset() {
    mesh.visible = false;
    head = size = 0;
    clock.value = end = 0;
    geometry.instanceCount = 0;
  }
  function launchAt(x, y, z, vx, vy, vz, alpha, t) {
    const birth = clock.value - t;
    spawn.setXYZW(head, x, y + 0.015, z, birth);
    launch.setXYZW(head, vx, vy, vz, alpha);
    end = Math.max(end, birth + vy / 4.905);
    head = (head + 1) % limit;
    if (size < limit) size++;
    written++;
  }
  const wheel = { x: 0, z: 0, y: 0 };
  /**
   * Eén voertuig: v = { x, z, heading, gy, hl (halve wielbasis), hw (halve spoorbreedte), steer? }.
   * Vier banden: voor/achter × links/rechts; voorwielen draaien mee met `steer` (rad).
   */
  function visit(v, eye, dt, rain) {
    if (v.visible === false) return;
    const ex = v.x - eye.x, ez = v.z - eye.z;
    if (ex * ex + ez * ez > 22 * 22) return;
    let list = tracks.get(v);
    if (!list) { list = [null, null, null, null]; tracks.set(v, list); }
    const s = Math.sin(v.heading), c = Math.cos(v.heading);
    for (let k = 0; k < 4; k++) {
      const lon = k < 2 ? v.hl : -v.hl, lat = k % 2 ? v.hw : -v.hw;
      wheel.x = v.x + s * lon + c * lat;
      wheel.z = v.z - c * lon + s * lat;
      wheel.y = v.gy ?? 0;
      const x = wheel.x, y = wheel.y, z = wheel.z;
      const last = list[k];
      if (!last) { list[k] = { frame, x, y, z, travel: 0 }; continue; }
      if (last.frame === frame) continue;
      const dx = x - last.x, dz = z - last.z;
      const step = Math.hypot(dx, dz);
      const speed = step / dt;
      if (last.frame === frame - 1 && speed > 0.64 && speed < 45 && step < 2.8) {
        const angle = v.heading + (k < 2 ? (v.steer ?? 0) : 0);
        const fs = Math.sin(angle), fc = Math.cos(angle); // vooruit (fs, −fc), rechts (fc, fs)
        const dir = dx * fs - dz * fc > 0 ? 1 : -1;
        const side = Math.sign(lat);
        const energy = Math.min(1, speed / 9);
        // Space samples along the swept track to avoid bursts at low fps.
        let distance = SPRAY_SPACING - last.travel;
        for (; distance <= step; distance += SPRAY_SPACING) {
          const f = distance / step, px = last.x + dx * f, pz = last.z + dz * f;
          const depth = waterDepth(noise, px, pz, rain);
          if (depth < 0.12) continue;
          const out = side * (0.7 + 2.45 * random()) * energy;
          const back = -dir * energy * (0.21 + 2.41 * random());
          const lift = (0.62 + 1.56 * random()) * Math.sqrt(energy) * (0.45 + 0.55 * depth);
          const gain = depth * Math.min(0.93, energy * 1.41) * (0.42 + 0.58 * random());
          launchAt(px, last.y + (y - last.y) * f, pz, fs * back + fc * out, lift, -fc * back + fs * out, gain, dt * (1 - f));
        }
        last.travel = SPRAY_SPACING + step - distance;
      } else last.travel = 0;
      last.frame = frame;
      last.x = x; last.y = y; last.z = z;
    }
  }
  return {
    mesh,
    /** vehicles: lijst voertuigen (zie visit); rain = regensterkte op de plassen (natheid). */
    update(vehicles, driven, eye, dt, rain, reduced = false, mini = false) {
      frame++;
      if (reduced || rain <= VISIBLE_RAIN || dt > 0.15) { reset(); return; }
      if (dt <= 0) return;
      if (mini !== (limit === MINI_DROPS)) { reset(); limit = mini ? MINI_DROPS : capacity; }
      clock.value += dt;
      if (clock.value >= end) reset();
      written = 0;
      if (driven) visit(driven, eye, dt, rain);
      for (const v of vehicles) if (v !== driven) visit(v, eye, dt, rain);
      if (written) {
        // Only transfer the newly written span, split at the end of the ring.
        const count = Math.min(limit, written);
        const first = (head - count + limit) % limit;
        const span = Math.min(count, limit - first);
        for (const attr of streams) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(first * 4, span * 4);
          if (span < count) attr.addUpdateRange(0, (count - span) * 4);
        }
        spawn.needsUpdate = launch.needsUpdate = true;
        geometry.instanceCount = size;
      }
      mesh.visible = size > 0;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.material.dispose();
      geometry.dispose();
    },
  };
}
