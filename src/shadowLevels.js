// Zonschaduw in lagen (?schaduw=2), three-kant. Pure logica en GLSL: src/lib/shadowLevels.js (daar ook de MIT-kop:
// opzet naar Volta, https://github.com/jcllobet/volta, src/light/kept.js).
//
// Eén depth-array-textuur (DEPTH_COMPONENT16, SLOTS lagen) met eigen framebuffers per laag; three tekent erin via
// een hulplicht (niet in de scène) en renderer.shadowMap.render, zodat customDepthMaterial, BatchedMesh-culling e.d.
// gewoon werken. `shadow.isPointLightShadow = true` op het hulplicht slaat three's VSM-blur over (alleen diepte nodig).
// Aangestuurd vanuit src/shadowCache.js: update() per frame, afterStatic() na elke hertekening van de statische
// kaart, work() in de schaduwpass (één tegel per frame, of alles meteen bij een zonwissel).
//
//   MIT License — Copyright (c) 2026 jcllobet (volledige tekst: src/lib/shadowLevels.js)

import * as THREE from 'three';
import { SHADOW_ONLY } from './layers.js';
import { LEVELS, SLOTS, TELEPORT_HALVES, levelView, levelTarget, levelUrgency, levelUniforms, tileOf, afterStaticPlan, dirKey } from './lib/shadowLevels.js';

/** Gedeelde uniforms; via UniformsUtils.clone aan elk ShaderLib-materiaal gehangen (installKeptUniforms). */
export const KEPT_UNIFORMS = {
  gtaKept: { value: new THREE.ExternalTexture(null) },
  gtaKeptMap: { value: LEVELS.map(() => new THREE.Vector4(1, 1, 0, 0)) },
  gtaKeptZ: { value: LEVELS.map(() => new THREE.Vector4(1, 0, 0, 0)) },
  gtaKeptK: { value: LEVELS.map(() => new THREE.Vector4(1, 1, 1, 0.05)) },
};

let uniformsInstalled = false;
function installKeptUniforms() {
  if (uniformsInstalled) return; uniformsInstalled = true;
  const libs = new Set(['lambert', 'phong', 'standard', 'physical', 'toon'].map((k) => THREE.ShaderLib[k]?.uniforms).filter(Boolean));
  const U = THREE.UniformsUtils, clone = U.clone;
  U.clone = (u) => { const o = clone(u); if (libs.has(u)) Object.assign(o, KEPT_UNIFORMS); return o; };
}

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {{ reversed: boolean }} o
 */
// A/B (dev): ?lagen=0 = shader van ?schaduw=2 maar geen kaarten (meet de vaste shaderkosten)
const NO_DRAW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lagen') === '0';

export function createShadowLevels(renderer, { reversed }) {
  installKeptUniforms();
  const gl = renderer.getContext(), state = renderer.state;
  const size = LEVELS[0].size; // alle lagen even groot (één array)
  const tex = gl.createTexture();
  state.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, size, size, SLOTS);
  for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'],
    ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', reversed ? 'GEQUAL' : 'LEQUAL']]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl['TEXTURE_' + k], gl[v]);
  state.bindTexture(gl.TEXTURE_2D_ARRAY, null);
  const rts = [];
  for (let i = 0; i < SLOTS; i++) {
    const fb = gl.createFramebuffer();
    state.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, 0, i);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    state.buffers.depth.setMask(true); state.buffers.depth.setClear(1); // omgekeerd: three zet dit zelf om naar 0
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false });
    renderer.setRenderTargetFramebuffer(rt, fb);
    rts.push(rt);
  }
  state.bindFramebuffer(gl.FRAMEBUFFER, null);
  KEPT_UNIFORMS.gtaKept.value.sourceTexture = tex;

  const lamp = new THREE.DirectionalLight(0xffffff, 0);
  lamp.name = 'zon-lagen';
  lamp.castShadow = true;
  lamp.matrixAutoUpdate = false;
  lamp.shadow.camera.layers.enable(SHADOW_ONLY);
  lamp.shadow.mapSize.set(size, size);
  lamp.shadow.isPointLightShadow = true; // three: geen VSM-blur na deze pass (WebGLShadowMap.render)
  lamp.shadow.autoUpdate = true;
  const sh = lamp.shadow, cam = sh.camera;

  const L = LEVELS.map((level, i) => ({ i, level, slot: i, view: null, want: null }));
  const stats = { jobs: 0, sync: 0, tiles: 0, calls: 0, ms: 0, lastMs: 0, lastCalls: 0, urgent: 0, on: [0, 0], views: [] };
  let job = null; // { lv, view, slot, tile }
  let off = null, x = 0, z = 0, vel = null, staticCam = null, syncDue = 'start', dirtyU = true;

  const usedSlots = () => new Set([...L.map((l) => l.slot), job?.slot]);
  const spare = () => { const u = usedSlots(); for (let s = 0; s < SLOTS; s++) if (!u.has(s)) return s; return -1; };

  function viewFor(lv) {
    const t = levelTarget(x, z, vel, lv.level);
    return levelView(off, t.x, t.z, lv.level.half, size);
  }

  function refreshUniforms() {
    for (const lv of L) {
      const Z = KEPT_UNIFORMS.gtaKeptZ.value[lv.i];
      if (!lv.view || !staticCam || lv.view.key !== dirKey(off, size, lv.level.half)) { Z.w = 0; stats.on[lv.i] = 0; continue; }
      const u = levelUniforms(staticCam, lv.view, reversed);
      KEPT_UNIFORMS.gtaKeptMap.value[lv.i].set(...u.map);
      Z.set(u.z[0], u.z[1], lv.slot, 1);
      KEPT_UNIFORMS.gtaKeptK.value[lv.i].set(...u.k);
      stats.on[lv.i] = 1;
    }
  }

  /** Eén tegel (of het hele vlak) van `view` in laag `slot` tekenen. */
  function draw(render, sc, camera, view, slot, tile, K) {
    const t = tileOf(view, tile % K, Math.floor(tile / K), K);
    cam.left = t.left; cam.right = t.right; cam.top = t.top; cam.bottom = t.bottom; cam.near = view.near; cam.far = view.far;
    cam.updateProjectionMatrix();
    sh.getViewport(0).set(...t.viewport);
    sh.map = rts[slot];
    lamp.matrixWorld.makeTranslation(view.pos[0], view.pos[1], view.pos[2]);
    lamp.target.matrixWorld.makeTranslation(view.target[0], view.target[1], view.target[2]);
    sh.needsUpdate = true;
    const clear = renderer.clear;
    if (tile > 0) renderer.clear = () => {}; // de andere tegels van deze kaart blijven staan
    try { render([lamp], sc, camera); } finally { renderer.clear = clear; }
    stats.tiles++;
  }

  function whole(render, sc, camera, lv) {
    const view = viewFor(lv), slot = spare();
    draw(render, sc, camera, view, slot, 0, 1);
    lv.slot = slot; lv.view = view; lv.want = null;
  }

  return {
    stats, lamp,
    /** Per frame vanuit shadowCache.update: speler, snelheid en de getekende lichtstand van de statische kaart. */
    update(px, pz, v, ap) {
      x = px; z = pz; vel = v; off = ap;
      for (const lv of L) {
        if (!lv.view) { syncDue ??= 'start'; continue; }
        const t = levelTarget(x, z, vel, lv.level), u = levelUrgency(lv.view, t.x, t.z, lv.level);
        if (u > TELEPORT_HALVES / lv.level.go) syncDue ??= 'sprong';
        else if (u > 1) lv.want ??= 'doel';
      }
    },
    /** Na een hertekening van de statische kaart (cam = camInfo van de statische schaduwcamera). */
    afterStatic(reason, cam) {
      staticCam = cam; dirtyU = true;
      const dirChanged = L.some((lv) => lv.view && lv.view.key !== dirKey(off, size, lv.level.half));
      const plan = afterStaticPlan(reason, dirChanged);
      if (plan === 'sync') syncDue ??= reason;
      else if (plan === 'spread') for (const lv of L) lv.want ??= reason;
    },
    /** In de schaduwpass, na de statische kaart (render = three's eigen shadowMap.render). */
    work(render, sc, camera) {
      if (!off || !staticCam || NO_DRAW) return;
      const info = renderer.info.render, c0 = info.calls, t0 = performance.now();
      let did = false;
      if (syncDue) {
        job = null;
        for (const lv of L) whole(render, sc, camera, lv);
        stats.sync++; syncDue = null; did = true;
      } else {
        if (!job) {
          // meest dringende laag eerst (dichtbij gaat voor bij gelijke stand)
          const lv = L.find((l) => l.want);
          if (lv) { job = { lv, view: viewFor(lv), slot: spare(), tile: 0 }; stats.jobs++; }
        }
        if (job) {
          const K = job.lv.level.tiles;
          draw(render, sc, camera, job.view, job.slot, job.tile, K);
          did = true;
          if (++job.tile >= K * K) { job.lv.slot = job.slot; job.lv.view = job.view; job.lv.want = null; job = null; }
        }
      }
      if (did) { stats.lastCalls = info.calls - c0; stats.lastMs = performance.now() - t0; stats.calls += stats.lastCalls; stats.ms += stats.lastMs; }
      if (did || dirtyU) { refreshUniforms(); dirtyU = false; }
      stats.views = L.map((l) => l.view && [+l.view.cx.toFixed(1), +l.view.cz.toFixed(1), l.slot]);
    },
    /** Uit (nacht, lage kwaliteit): shader valt terug op de VSM-kaart tot de volgende sync. */
    off() { for (const lv of L) { lv.view = null; } refreshUniforms(); syncDue = 'start'; dirtyU = true; },
  };
}
