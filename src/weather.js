import * as THREE from 'three';
import { RAIN, rainLook, wrapDrop } from './lib/weather.js';
import { hash01 } from './lib/billboards.js';

/**
 * Regen: 4000 druppels (Points) in een 60 m-kolom rond de camera, natter wegdek, dichtere mist, grijze lucht.
 * Werkt over de daycycle heen: leest scene.userData.dayMode als basis, schrijft mist/lucht elke frame zolang het regent.
 */
export function createWeather(scene, roadMaterials = [], { rain = false } = {}) {
  const n = RAIN.drops;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (hash01(`rx${i}`) - 0.5) * RAIN.column;
    pos[i * 3 + 1] = hash01(`ry${i}`) * RAIN.height;
    pos[i * 3 + 2] = (hash01(`rz${i}`) - 0.5) * RAIN.column;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: RAIN.dropColor, size: RAIN.size, transparent: true, opacity: 0, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  points.name = 'regen';

  let on = rain, w = rain ? 1 : 0, lastBase = null, mine = null;
  const FADE = 1.2; // s

  function restore() {
    if (mine && scene.userData.dayMode === mine) scene.userData.dayMode = lastBase;
    const base = lastBase ?? scene.userData.dayMode;
    if (base && scene.fog) {
      scene.background?.set?.(base.fog); scene.fog.color.set(base.fog);
      scene.fog.near = base.fogNear; scene.fog.far = base.fogFar;
    }
    for (const m of roadMaterials) { m.roughness = RAIN.dry.roughness; m.metalness = RAIN.dry.metalness; }
    mine = null;
  }

  return {
    points,
    get raining() { return on; },
    toggle() { on = !on; return on; },
    update(dt, camera) {
      dt = Math.max(0, dt); // eerste frame kan een negatieve dt hebben (rAF-tijdstempel < performance.now())
      const target = on ? 1 : 0;
      const prev = w;
      w = w < target ? Math.min(target, w + dt / FADE) : Math.max(target, w - dt / FADE);
      if (w === 0) { if (prev > 0) restore(); points.visible = false; return; }
      let base = scene.userData.dayMode;
      if (base === mine) base = lastBase; else lastBase = base; // daycycle schreef een nieuwe basis
      if (!base) return;
      const look = rainLook(w, base);
      mine = { ...base, skyTop: look.skyTop, skyHorizon: look.skyHorizon, fog: look.fog, cloud: look.cloud, cloudOpacity: look.cloudOpacity };
      scene.userData.dayMode = mine;
      if (scene.fog) {
        scene.fog.color.set(look.fog); scene.background?.set?.(look.fog);
        scene.fog.near = look.fogNear; scene.fog.far = look.fogFar;
      }
      for (const m of roadMaterials) { m.roughness = look.roughness; m.metalness = look.metalness; }
      mat.opacity = look.dropOpacity;
      points.visible = true;
      const p = geo.attributes.position.array, c = camera.position;
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        p[o] = wrapDrop(p[o], c.x, RAIN.column);
        p[o + 1] -= RAIN.speed * dt;
        if (p[o + 1] < 0) p[o + 1] += RAIN.height; // respawn bovenin
        p[o + 2] = wrapDrop(p[o + 2], c.z, RAIN.column);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
