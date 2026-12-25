// RenderSystem (stap 3 van 'main.js opknippen'): renderer, diepte, schaduw(cache), omgevingsmap, voorcompileren,
// post-processing, dynamische resolutie en kwaliteit. main.js roept de delen aan op precies de plekken waar die code
// eerst stond: de aanmaakvolgorde van three-objecten bepaalt ids en daarmee de sortering (doorzichtig) — niet verplaatsen
// zonder A/B (`node scripts/ab-render.mjs`, docs/map.md).
import * as THREE from 'three';
import { setupDepth } from './depth.js';
import { installShadowCache } from './shadowCache.js';
import { shadowCacheEnabled } from './lib/shadowCache.js';
import { skyEnvironment } from './sky.js';
import { installContextGuard } from './contextLoss.js';
import { createDynRes, effectiveRatio } from './lib/dynRes.js';
import { createPost } from './post.js';
import { parsePostParam, postConfig, postSizes } from './lib/post.js';
import { loadSettings } from './menu.js';
import { nightOf } from './lib/crowd.js';

/** Schaduwdoel zonder cache: 2 m-raster (anders springt de cache zelf per ~85 m, src/shadowCache.js). */
const SNAP = 2;

/**
 * Deel 1, vóór de scène: de WebGL-renderer (reversed depth, VSM-schaduw) aan het canvas.
 * Wereldbrede depth-precision; valt in Three.js automatisch terug als EXT_clip_control ontbreekt (zie src/depth.js).
 * post-processing (src/post.js): ?post=0 = oude directe render, ?post=ao,bloom,agx,cas[,msaa] = losse stappen; anders per kwaliteit.
 * Met post tekent de scène in een eigen (MSAA-)doel; het canvas zelf heeft dan geen MSAA nodig.
 */
export function createRenderer(search = location.search) {
  const postParam = parsePostParam(new URLSearchParams(search).get('post'));
  const renderer = new THREE.WebGLRenderer({ antialias: !postConfig(loadSettings().quality, postParam), reversedDepthBuffer: true });
  renderer.info.autoReset = false; // meerdere render()-aanroepen per frame (post): telling per frame in frameStep
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  document.getElementById('app').appendChild(renderer.domElement);
  installContextGuard(renderer.domElement); // contextverlies: melding + herladen (src/contextLoss.js)
  return { renderer, postParam };
}

/**
 * Deel 2, direct na `createAtmosphere(scene)`: diepte/zon, schaduwcache, omgevingsmap en voorcompileren.
 * Later (na camera en `game`) `attachPost(...)` voor post, dynamische resolutie, `draw` en `setQuality`.
 * @returns {{ renderer, scene, sun, postParam, shadowCache, skyEnv, warmCam, sunOffset: THREE.Vector3, precompile(): void,
 *   attachPost(deps): { post, dyn, draw(): void, setQuality(q: string): void }, afterDraw: null | (() => void) }}
 */
export function createRenderSystem({ renderer, postParam, scene, sun }) {
  setupDepth(renderer, sun);
  const sunOffset = sun.userData.offset = sun.position.clone(); // daycycle past dit aan
  // schaduwcache (src/shadowCache.js): statische kaart alleen hertekenen als nodig + kleine kaart voor bewegende werpers; ?shadowcache=0 = uit
  const shadowCache = shadowCacheEnabled() ? installShadowCache(renderer, scene, sun) : null;
  if (shadowCache) globalThis.__shadowcache = Object.assign(shadowCache.stats, { invalidate: shadowCache.invalidate });
  // Shaders voorcompileren terwijl de stad nog gebouwd wordt: renderer.compile maakt de programma's aan zonder op de
  // GPU te wachten (de driver compileert parallel), zodat het eerste frame niet op de compilatie blokkeert. De
  // omgevingsmap staat er al vóór, anders tellen de MeshStandardMaterials straks een andere shadervariant.
  const skyEnv = skyEnvironment(renderer);
  scene.environment = skyEnv;
  const warmCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1.0, 1500);
  const precompile = () => { try { renderer.compile(scene, warmCam); } catch (e) { console.warn('voorcompileren mislukt', e); } };

  const sys = { renderer, scene, sun, postParam, shadowCache, skyEnv, warmCam, sunOffset, SNAP, precompile, attachPost, afterDraw: null };
  return sys;

  /**
   * Post, dynamische resolutie en kwaliteit. `game.paused` remt de regelaar; `waterRefl` (of null) volgt de kwaliteit;
   * `debug` zet window.__post. `sys.afterDraw` (bv. video-opname) draait direct na elke `draw()`.
   */
  function attachPost({ camera, game, waterRefl, debug }) {
    // dynamische resolutie: ?dynres=0 uit, ?dynres=<schaal> vast (A/B), anders regelaar (alleen kwaliteit hoog)
    const dynParam = new URLSearchParams(location.search).get('dynres');
    const dynFixed = dynParam != null && dynParam !== '' && +dynParam > 0 ? Math.min(1, Math.max(0.3, +dynParam)) : null;
    const dyn = {
      low: false, off: dynParam === '0', fixed: dynFixed, ctl: createDynRes(dynFixed != null ? { initial: dynFixed } : {}),
      scale: dynFixed ?? 1, prev: 0,
      ratio() { return this.low ? 1 : effectiveRatio(Math.min(devicePixelRatio, 2), this.scale); },
      // met post: canvas op volle basisratio, alleen de scène (intern doel) op dynRes-schaal; CAS schaalt op (src/post.js)
      apply(scale = this.scale, base = Math.min(devicePixelRatio, 2)) {
        if (post.config) {
          renderer.setPixelRatio(base); renderer.setSize(innerWidth, innerHeight);
          post.configure(post.config, postSizes(innerWidth, innerHeight, base, scale));
        } else { renderer.setPixelRatio(this.low ? 1 : effectiveRatio(base, scale)); renderer.setSize(innerWidth, innerHeight); }
      },
      // per frame: frametijd aan de regelaar; wijziging = setPixelRatio + setSize (hooguit ~1×/s)
      tick(now) {
        const ms = this.prev ? now - this.prev : 0; this.prev = now;
        if (this.low || this.off || dynFixed != null || !ms || game.paused) return;
        const s = this.ctl.push(now, ms);
        if (s != null) { this.scale = s; this.apply(); }
      },
    };
    const post = createPost(renderer);
    const postNight = () => nightOf(scene.userData.dayMode);
    const draw = () => { post.render(scene, camera, { night: postNight(), time: performance.now() / 1000, fog: scene.fog }); sys.afterDraw?.(); };
    if (debug) window.__post = post;
    const showEdges = new URLSearchParams(location.search).get('edges') === '1'; // Gebouwranden kunnen flikkeren bij beweging. Alleen aan voor vergelijking.
    const setQuality = (qv) => {
      const low = qv === 'laag';
      const pc = postConfig(qv, postParam);
      post.configure(pc, postSizes(innerWidth, innerHeight, Math.min(devicePixelRatio, 2), dyn.scale));
      renderer.shadowMap.enabled = !low;
      waterRefl?.setLow(low); // laag: oud water, geen spiegelpass
      dyn.low = low; dyn.apply(); // pixelratio: laag = 1, anders basis × dynamische schaal (lib/dynRes.js)
      sun.castShadow = !low;
      scene.traverse((o) => {
        if (o.isLineSegments) o.visible = showEdges && !low;
        if (o.material) o.material.needsUpdate = true;
      });
    };
    Object.assign(sys, { post, dyn, draw, setQuality });
    return { post, dyn, draw, setQuality };
  }
}
