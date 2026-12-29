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
import {
  LEVELS, SLOTS, DYN_SLOT, DYN_LEVEL, TELEPORT_HALVES, levelView, levelTarget, levelUrgency, levelUniforms, tileOf,
  afterStaticPlan, dirKey,
} from './lib/shadowLevels.js';

const N_U = LEVELS.length + 1; // uniforms: dichtbij, midden, dynamisch

/** Gedeelde uniforms; via UniformsUtils.clone aan elk ShaderLib-materiaal gehangen (installKeptUniforms). */
export const KEPT_UNIFORMS = {
  gtaKept: { value: new THREE.ExternalTexture(null) },
  gtaKeptMap: { value: Array.from({ length: N_U }, () => new THREE.Vector4(1, 1, 0, 0)) },
  gtaKeptZ: { value: Array.from({ length: N_U }, () => new THREE.Vector4(1, 0, 0, 0)) },
  gtaKeptK: { value: Array.from({ length: N_U }, () => new THREE.Vector4(1, 1, 1, 0.05)) },
};

let uniformsInstalled = false;
function installKeptUniforms() {
  if (uniformsInstalled) return; uniformsInstalled = true;
  const libs = new Set(['lambert', 'phong', 'standard', 'physical', 'toon'].map((k) => THREE.ShaderLib[k]?.uniforms).filter(Boolean));
  const U = THREE.UniformsUtils, clone = U.clone;
  U.clone = (u) => { const o = clone(u); if (libs.has(u)) Object.assign(o, KEPT_UNIFORMS); return o; };
}

// A/B (dev): ?lagen=0 = shader van ?schaduw=2 maar geen kaarten (meet de vaste shaderkosten)
const Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const NO_DRAW = Q.get('lagen') === '0';
// afstemmen (dev): ?lagenk=1|2 tegels per as, ?lagengo=0.3 opnieuw na dit deel van de halve breedte
for (const lv of LEVELS) {
  if (Q.get('lagenk')) lv.tiles = Math.max(1, Math.min(4, Math.round(+Q.get('lagenk')) || lv.tiles));
  if (Q.get('lagengo')) lv.go = Math.max(0.1, Math.min(0.6, +Q.get('lagengo') || lv.go));
}

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {{ reversed: boolean }} o
 */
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

  // per niveau: getekende stand (view, slot) en de klaargezette voor de volgende zonstand (next)
  const L = LEVELS.map((level, i) => ({ i, level, slot: i, view: null, want: null, next: null }));
  const stats = {
    jobs: 0, sync: 0, tiles: 0, calls: 0, ms: 0, lastMs: 0, lastCalls: 0, urgent: 0, on: [0, 0, 0], views: [],
    prep: 0, prepTiles: 0, swaps: 0, dynCalls: 0, dynMs: 0,
  };
  let job = null; // { lv, view, slot, tile, prep }
  let off = null, x = 0, z = 0, vel = null, staticCam = null, syncDue = 'start', dirtyU = true;
  let prepOff = null; // zonstap: lichtstand waarvoor de lagen klaargezet worden
  let dynView = null;

  const spare = () => {
    const u = new Set(); for (const l of L) { u.add(l.slot); if (l.next) u.add(l.next.slot); } if (job) u.add(job.slot);
    for (let s = 0; s < DYN_SLOT; s++) if (!u.has(s)) return s;
    return -1;
  };

  function viewFor(lv, o = off) {
    const t = levelTarget(x, z, vel, lv.level);
    return levelView(o, t.x, t.z, lv.level.half, size);
  }

  function setU(i, view, slot) {
    const Z = KEPT_UNIFORMS.gtaKeptZ.value[i];
    if (!view || !staticCam || view.key !== dirKey(off, size, view.half)) { Z.w = 0; stats.on[i] = 0; return; }
    const u = levelUniforms(staticCam, view, reversed);
    KEPT_UNIFORMS.gtaKeptMap.value[i].set(...u.map);
    Z.set(u.z[0], u.z[1], slot, 1);
    KEPT_UNIFORMS.gtaKeptK.value[i].set(...u.k);
    stats.on[i] = 1;
  }
  function refreshUniforms() { for (const lv of L) setU(lv.i, lv.view, lv.slot); }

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
  }

  function whole(render, sc, camera, lv) {
    const view = viewFor(lv), slot = spare();
    draw(render, sc, camera, view, slot, 0, 1);
    stats.tiles++;
    lv.slot = slot; lv.view = view; lv.want = null;
  }

  const prepDone = (o) => { const k = (lv) => dirKey(o, size, lv.level.half); return L.every((lv) => !lv.view || (lv.next && lv.next.view.key === k(lv))); };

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
    /**
     * Zonstap over frames: zet de lagen klaar voor lichtstand `o` (tegel voor tegel, in work()). True = klaar (of
     * niets te doen); dan kan de lichtstap meteen, zonder dat de lagen in dat frame opnieuw moeten.
     */
    prepare(o) {
      if (!prepOff || dirKey(prepOff, size, 1) !== dirKey(o, size, 1)) {
        prepOff = { x: o.x, y: o.y, z: o.z };
        for (const lv of L) lv.next = null;
        if (job?.prep) job = null;
        stats.prep++;
      }
      return prepDone(o);
    },
    /** Zonstap gaat niet door (grote stap, sync): klaargezette lagen weg. */
    cancelPrep() { prepOff = null; for (const lv of L) lv.next = null; if (job?.prep) job = null; },
    /** Na een hertekening van de statische kaart (cam = camInfo van de statische schaduwcamera). */
    afterStatic(reason, cam) {
      staticCam = cam; dirtyU = true;
      const dirChanged = L.some((lv) => lv.view && lv.view.key !== dirKey(off, size, lv.level.half));
      if (dirChanged && prepOff && prepDone(off)) { // zonstap: klaargezette lagen nemen het over, niets te tekenen
        for (const lv of L) if (lv.next) { lv.slot = lv.next.slot; lv.view = lv.next.view; lv.next = null; }
        prepOff = null; stats.swaps++;
        return;
      }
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
        job = null; prepOff = null; for (const lv of L) lv.next = null;
        for (const lv of L) whole(render, sc, camera, lv);
        stats.sync++; syncDue = null; did = true;
      } else {
        if (!job && prepOff) { // zonstap klaarzetten gaat voor
          const lv = L.find((l) => l.view && !(l.next && l.next.view.key === dirKey(prepOff, size, l.level.half)));
          const slot = lv ? spare() : -1;
          if (lv && slot >= 0) job = { lv, view: viewFor(lv, prepOff), slot, tile: 0, prep: true };
        }
        if (!job && !prepOff) {
          // meest dringende laag eerst (dichtbij gaat voor bij gelijke stand)
          const lv = L.find((l) => l.want), slot = lv ? spare() : -1;
          if (lv && slot >= 0) { job = { lv, view: viewFor(lv), slot, tile: 0, prep: false }; stats.jobs++; }
        }
        if (job) {
          const K = job.lv.level.tiles;
          draw(render, sc, camera, job.view, job.slot, job.tile, K);
          stats.tiles++; if (job.prep) stats.prepTiles++;
          did = true;
          if (++job.tile >= K * K) {
            if (job.prep) job.lv.next = { view: job.view, slot: job.slot };
            else { job.lv.slot = job.slot; job.lv.view = job.view; job.lv.want = null; }
            job = null;
          }
        }
      }
      if (did) { stats.lastCalls = info.calls - c0; stats.lastMs = performance.now() - t0; stats.calls += stats.lastCalls; stats.ms += stats.lastMs; }
      if (did || dirtyU) { refreshUniforms(); dirtyU = false; }
      stats.views = L.map((l) => l.view && [+l.view.cx.toFixed(1), +l.view.cz.toFixed(1), l.slot]);
    },
    /**
     * Dynamische laag: elk frame de bewegende werpers (de rest is verborgen door shadowCache) rond de speler, op het
     * texelrooster. Vervangt de VSM-hulpzon.
     */
    drawDyn(render, sc, camera) {
      if (!off || !staticCam || NO_DRAW) { setU(LEVELS.length, null, DYN_SLOT); return; }
      const info = renderer.info.render, c0 = info.calls, t0 = performance.now();
      dynView = levelView(off, x, z, DYN_LEVEL.half, size);
      draw(render, sc, camera, dynView, DYN_SLOT, 0, 1);
      setU(LEVELS.length, dynView, DYN_SLOT);
      stats.dynCalls = info.calls - c0; stats.dynMs = performance.now() - t0;
    },
    /** Uit (nacht, lage kwaliteit): shader valt terug op de VSM-kaart tot de volgende sync. */
    off() { for (const lv of L) { lv.view = null; lv.next = null; } prepOff = null; dynView = null; refreshUniforms(); setU(LEVELS.length, null, DYN_SLOT); syncDue = 'start'; dirtyU = true; },
  };
}
