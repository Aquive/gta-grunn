import * as THREE from 'three';
import { RAIN, rainLook, wrapDrop, wetFactor } from './lib/weather.js';
import { hash01 } from './lib/billboards.js';
import { showerTarget, nextWeer, wetStep } from './lib/rain.js';
import { RAIN_UNIFORMS as U } from './rainUniforms.js';
import { createStreetRain } from './streetRain.js';
import { PANE_SKY } from './windowRain.js';

/**
 * Weer. Standaard (Regen & natte stad, naar leuven.site, MIT): drie standen droog/buien/regen (`mode`), regenstrepen
 * rond de camera (src/streetRain.js), regensterkte U.uShower (buien: Leuvense sinusmenging) en natheid U.uWetness
 * (wordt snel nat, droogt in minuten op). Over de daycycle heen: grijze lucht, dichtere mist, natter wegdek.
 * `nieuw: false` (`?regen=0`): het oude weer — 4000 druppels (Points) in een 60 m-kolom, J = aan/uit.
 */
export function createWeather(scene, roadMaterials = [], { rain = false, mode = null, nieuw = true } = {}) {
  const wet = []; // { mat, base: Color } — droog = originele kleur, nat = ×0,75 + blauwgrijze tint
  const registerWetMaterial = (mat) => { if (!wet.some((e) => e.mat === mat)) wet.push({ mat, base: mat.color.clone() }); };
  roadMaterials.forEach(registerWetMaterial);
  const tint = new THREE.Color(), wetMul = new THREE.Color();
  let points, mat, geo, n = 0, streetRain = null;
  if (nieuw) {
    streetRain = createStreetRain(scene);
    points = streetRain.mesh;
  } else {
    n = RAIN.drops;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (hash01(`rx${i}`) - 0.5) * RAIN.column;
      pos[i * 3 + 1] = hash01(`ry${i}`) * RAIN.height;
      pos[i * 3 + 2] = (hash01(`rz${i}`) - 0.5) * RAIN.column;
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    mat = new THREE.PointsMaterial({ color: RAIN.dropColor, size: RAIN.size, transparent: true, opacity: 0, depthWrite: false });
    points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.visible = false;
    points.name = 'regen';
  }

  let weer = mode ?? (rain ? 'regen' : 'droog');
  let on = nieuw ? weer !== 'droog' : rain, w = on ? 1 : 0, lastBase = null, mine = null, elapsed = 0;
  // start meteen op de doelsterkte (geen opbouw bij het laden); natheid: nat bij regen/buien
  if (nieuw) { U.uShower.value = showerTarget(weer, 0); U.uWetness.value = weer === 'droog' ? 0 : Math.max(0.6, U.uShower.value); w = U.uShower.value; }
  const FADE = 1.2; // s

  function restore() {
    if (mine && scene.userData.dayMode === mine) scene.userData.dayMode = lastBase;
    const base = lastBase ?? scene.userData.dayMode;
    if (base && scene.fog) {
      if (!scene.userData.lucht) { scene.background?.set?.(base.fog); scene.fog.color.set(base.fog); }
      scene.fog.near = base.fogNear; scene.fog.far = base.fogFar;
    }
    for (const e of wet) e.mat.color.copy(e.base);
    mine = null;
  }

  return {
    points,
    streetRain,
    registerWetMaterial,
    /** Regent het nu (merkbaar)? (waterspiegeling: ruwer) */
    get raining() { return nieuw ? U.uShower.value > 0.25 : on; },
    /** Stand: 'droog' | 'buien' | 'regen' (oud: alleen regen/droog). */
    get mode() { return nieuw ? weer : (on ? 'regen' : 'droog'); },
    get shower() { return w; },
    get wetness() { return nieuw ? U.uWetness.value : w; },
    setMode(m) { weer = m; on = m !== 'droog'; },
    /** Toets J: nieuw droog → buien → regen → droog; oud aan/uit. Geeft de nieuwe stand terug. */
    toggle() {
      if (!nieuw) { on = !on; return on; }
      weer = nextWeer(weer); on = weer !== 'droog'; return weer;
    },
    update(dt, camera) {
      dt = Math.max(0, dt); // eerste frame kan een negatieve dt hebben (rAF-tijdstempel < performance.now())
      const prev = w;
      let wetW;
      if (nieuw) {
        elapsed += dt;
        const night = Math.min(1, Math.max(0, (scene.userData.dayMode?.windows ?? 0) / 0.8));
        U.uNight.value = night;
        PANE_SKY.value = 1 - night;
        w = streetRain.update(dt, showerTarget(weer, elapsed));
        U.uWetness.value = wetStep(U.uWetness.value, w, dt);
        wetW = U.uWetness.value;
      } else {
        const target = on ? 1 : 0;
        w = w < target ? Math.min(target, w + dt / FADE) : Math.max(target, w - dt / FADE);
        wetW = w;
      }
      scene.userData.rain = w; // ?lucht: daycycle/skyLucht maken er een gesloten wolkendek van (lib/lucht.js)
      if (w < 0.002 && wetW < 0.002) { if (prev > 0 || mine) restore(); if (!nieuw) points.visible = false; return; }
      let base = scene.userData.dayMode;
      if (base === mine) base = lastBase; else lastBase = base; // daycycle schreef een nieuwe basis
      if (!base) return;
      const look = rainLook(w, base);
      mine = { ...base, skyTop: look.skyTop, skyHorizon: look.skyHorizon, fog: look.fog, cloud: look.cloud, cloudOpacity: look.cloudOpacity, clear: 1 - w }; // clear: sterren/zon/maan weg achter de regenwolken
      scene.userData.dayMode = mine;
      if (scene.fog) {
        if (!scene.userData.lucht) { scene.fog.color.set(look.fog); scene.background?.set?.(look.fog); } // lucht: mistkleur komt uit de atmosfeer (daycycle)
        scene.fog.near = look.fogNear; scene.fog.far = look.fogFar;
      }
      for (const e of wet) { tint.copy(e.base).multiply(wetMul.set(...wetFactor(wetW))); e.mat.color.copy(tint); }
      if (nieuw) return;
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
