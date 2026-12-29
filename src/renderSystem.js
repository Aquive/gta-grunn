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
import { parseAaParam, applyAa } from './lib/taa.js';
import { beeldLook } from './lib/beeld.js';
import { loadSettings } from './menu.js';
import { nightOf } from './lib/crowd.js';
import { createChaseCamera, createDragOrbit } from './camera.js';
import { createCamClip, cityPrismSource, ringBase, camClipEnabled } from './lib/camClip.js';
import { cityEpoch } from './lib/cityVersion.js';
import { botsingPolygons } from './lib/panden.js';
import { landmarkCentre } from './landmarks.js';
import { parseCamPose, applyCamPose } from './lib/camPose.js';
import { surfaceY, groundLowY } from './lib/surface.js';
import { shakeDecay } from './lib/softHit.js';
import { BASE_FOV, drivingFov } from './lib/viewMode.js';

/** Volgcamera te voet (de auto krijgt `chaseFor(carKind)` uit src/extras.js). */
const WALK_CHASE = { back: 5.5, up: 2.65, lookUp: 1.55, rate: 10, lookAhead: 0.1, maxAhead: 1 };

/**
 * Camera-toestand die main.js en de framelus delen: inspectie (`?cam=<landmark>|x,z`, `?campos=`), `?cam=car`,
 * fiets-first-person (`fpCam` = {fov, pivot} van ride.applyCamera of null) en de schok bij omrijden (lib/softHit.js).
 * Inspectiecamera: ?cam=<landmark-id> of ?cam=x,z; vast, auto en HUD verborgen (dat verbergen doet main.js).
 * @returns {{ inspect: null | {x: number, z: number}, carFront: boolean, camPose: object | null, fpCam: null | {fov: number, pivot: object},
 *   shake: number, shakeOff: THREE.Vector3 }}
 */
export function createCamState({ q, city, search = location.search, dev = false }) {
  const st = { inspect: null, carFront: q.get('cam') === 'car', camPose: parseCamPose(search), fpCam: null, shake: 0, shakeOff: new THREE.Vector3() };
  // ?campos=x,h,z&look=x,h,z&fov= (scripts/verify-pand.mjs); verify-pand: ander standpunt zonder herladen,
  // inspect volgt mee: schaduw rond het nieuwe standpunt (scripts/verken-fotos.mjs)
  if (dev && st.camPose) globalThis.__setCamPose = (s) => { st.camPose = parseCamPose(s) ?? st.camPose; if (st.inspect) { st.inspect.x = st.camPose.pos[0]; st.inspect.z = st.camPose.pos[2]; } };
  if (st.camPose && !q.has('cam')) st.inspect = { x: st.camPose.pos[0], z: st.camPose.pos[2] };
  if (q.has('cam') && !st.carFront) {
    const v = q.get('cam');
    const m = v.split(',').map(Number);
    const c = m.length === 2 && v.split(',').every((t) => t.trim() !== '') && m.every(Number.isFinite) ? { x: m[0], z: m[1] } : landmarkCentre(city, v);
    if (c) st.inspect = c;
    else console.warn(`?cam=${v}: onbekend landmark`);
  }
  return st;
}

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
 *   attachCamera(deps): { camera, chase, walkChase, dragOrbit, camClip }, followSun(fx, fz): void,
 *   attachFrame(deps): { updateCamera(dt, view, pose, footY): boolean, drawFrame(dt): void, captures(): void },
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

  const sys = { renderer, scene, sun, postParam, shadowCache, skyEnv, warmCam, sunOffset, SNAP, precompile, attachCamera, attachPost, attachFrame, followSun, afterDraw: null };
  return sys;

  /**
   * Spelcamera + volgcamera's (auto: `chase` met `chaseParams`, te voet: `walkChase`), slepen om te kijken en
   * camClip (camera niet door gebouwen, lib/camClip.js: direct inkorten, langzaam terug; ?camclip=0 = oud gedrag).
   * `placements` = gebakken panden (bordes/trappen als extra botsringen).
   */
  function attachCamera({ city, placements, chaseParams }) {
    const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1.0, 1500);
    const chase = createChaseCamera(camera, chaseParams);
    const walkChase = createChaseCamera(camera, WALK_CHASE);
    const dragOrbit = createDragOrbit(renderer.domElement);
    const camClip = camClipEnabled(location.search) ? createCamClip(cityPrismSource(city, { baseOf: (r) => ringBase(r, groundLowY), epoch: cityEpoch, extraRings: botsingPolygons(placements) })) : null;
    Object.assign(sys, { camera, chase, walkChase, dragOrbit, camClip });
    return { camera, chase, walkChase, dragOrbit, camClip };
  }

  /**
   * Schaduwcamera zonder cache: zon en doel op een 2 m-raster rond (fx, fz). Met de cache springt het doel zelf per
   * ~85 m, vooruit in de rijrichting (shadowCache.update in main.js, ná alle mesh-updates).
   */
  function followSun(fx, fz) {
    if (shadowCache) return;
    const sx = Math.round(fx / SNAP) * SNAP, sz = Math.round(fz / SNAP) * SNAP;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx + sunOffset.x, sunOffset.y, sz + sunOffset.z);
    sun.target.updateMatrixWorld();
  }

  /**
   * Per-frame-deel, na alle systemen die de camera of de tekening raken (vlak vóór de framelus):
   * - `updateCamera(dt, view, pose, footY)`: inspectie (?campos= / ?cam=, vast standpunt; geeft false) of de spelcamera
   *   (slepen, volgcamera of glijden/vrije camera, fiets-FP, camClip, binnen-klem, schok, bekijkmodus-FOV; geeft true).
   * - `drawFrame(dt)`: waterspiegeling + tekenen (met ?perf=1-meting en GPU-timer).
   * - `captures()`: ansichtkaart (Verken), kadermodus (I) en fotomodus-PNG op volle resolutie, opnieuw getekend.
   * `cs` = createCamState; `q` = URL-parameters (&from, &d, &y, &ly bij ?cam=).
   * `player` = createPlayerController (figuur, glijden, fiets, betreedbare panden, auto).
   */
  function attachFrame({ cs, q, freecam, player, interact, safe, waterRefl, perf, gpuTimer, verken, ansicht }) {
    const { camera, chase, walkChase, dragOrbit, camClip, dyn, draw, post } = sys;
    // na een maatwissel begint de TAA-geschiedenis opnieuw: voor een foto een paar keer tekenen tot hij is opgebouwd
    const drawFull = () => { draw(); for (let i = 0; i < 16 && post?.taaSettling; i++) draw(); };
    const { onFoot, glijden, ride, walk, car } = player; // src/playerController.js (alle onderdelen staan er al)
    const { inspect } = cs;
    const updateCamera = (dt, view, pose, footY) => {
      if (inspect && cs.camPose) { applyCamPose(camera, cs.camPose, surfaceY); return false; }
      if (inspect) {
        // 110 m vanuit het zuidwesten (west = -x, zuid = +z), 60 m hoog, kijkend naar 20 m boven het centroid
        // optioneel &from=n|ne|e|se|s|sw|w|nw (standaard sw) voor als het zuidwesten door een ander gebouw geblokkeerd is
        const dirs = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] };
        const fromKey = q.get('from');
        const [dx, dz] = Object.hasOwn(dirs, fromKey) ? dirs[fromKey] : dirs.sw;
        // optioneel &d=<afstand m>&y=<hoogte m> voor close-ups (standaard 110 / 60, kijkdoel 20 m hoog, bij lage y op y/2)
        const dist = Number(q.get('d')) > 0 ? Number(q.get('d')) : 110;
        const camY = Number(q.get('y')) > 0 ? Number(q.get('y')) : 60;
        const d = dist / Math.hypot(dx, dz);
        camera.position.set(inspect.x + dx * d, camY, inspect.z + dz * d);
        camera.lookAt(inspect.x, Number(q.get('ly')) || Math.min(20, camY / 2), inspect.z); // &ly=<kijkhoogte m>
        return false;
      }
      dragOrbit.update(dt);
      camera.position.sub(cs.shakeOff); cs.shakeOff.set(0, 0, 0); // schok van vorige frame eraf vóór de volgcamera
      camClip?.restore(camera);
      if (!freecam.active && !(onFoot.active && glijden.camera(camera, view, dt, dragOrbit))) {
        const cc = onFoot.active ? walkChase : chase;
        cc.update(view, dt, dragOrbit);
        // fiets first person (Q): oog op de fiets, ná de volgcamera (die vloeit bij het verlaten vanzelf terug)
        if (ride?.wantsFp && ride.fpWeight === 0) camClip?.idle(camera); // near van camClip eerst terug
        cs.fpCam = ride ? safe('fiets-fp', () => ride.applyCamera(camera, dt, dragOrbit), null) : null;
        if (camClip) safe('camclip', () => cs.fpCam ? camClip.apply(camera, cs.fpCam.pivot, null, dt) : camClip.apply(camera, cc.pivot, cc.look, dt));
      } else { camClip?.idle(camera); cs.fpCam = null; }
      if (onFoot.active && !cs.fpCam && !glijden.active && !freecam.active && walk.clampCamera(camera.position, pose.x, pose.z, footY)) camera.lookAt(pose.x, footY + 1.55, pose.z); // binnen: niet door gevel of plafond; toren: niet in de kern
      cs.shake = shakeDecay(cs.shake, dt);
      if (cs.shake > 0.005 && !freecam.active && !inspect) { cs.shakeOff.set((Math.random() - 0.5) * 2 * cs.shake, (Math.random() - 0.5) * cs.shake, (Math.random() - 0.5) * 2 * cs.shake); camera.position.add(cs.shakeOff); }
      interact.applyCamera(dt, cs.fpCam && !freecam.active ? BASE_FOV + (cs.fpCam.fov - BASE_FOV) * ride.fpWeight : onFoot.active || freecam.active ? BASE_FOV : drivingFov(car.speed)); // bekijkmodus: camera vloeit naar de framing (en terug)
      return true;
    };
    const drawFrame = (dt) => {
      gpuTimer?.begin();
      if (waterRefl) { if (perf) perf.time('water', () => waterRefl.update(camera, dt)); else waterRefl.update(camera, dt); }
      if (perf) perf.time('render', draw); else draw();
      gpuTimer?.end(); gpuTimer?.poll();
    };
    const captures = () => {
      if (verken.pendingCard) { // ansichtkaart van het huidige beeld (vol formaat, zoals de PNG in fotomodus)
        if (dyn.scale < 1) { dyn.apply(1); drawFull(); }
        safe('ansichtkaart', () => verken.capture(renderer.domElement));
        if (dyn.scale < 1) dyn.apply();
      }
      if (ansicht.wantsShot) { // ansichtkaart uit het kader: volle resolutie (min. 2× pixelratio), zonder HUD (src/ansicht.js)
        const hi = Math.min(devicePixelRatio, 2) < 2 || dyn.scale < 1;
        if (hi) { dyn.apply(1, 2); drawFull(); }
        safe('ansicht', () => ansicht.finish(renderer.domElement));
        if (hi) dyn.apply();
      }
      if (freecam.consumeShot()) {
        if (dyn.scale < 1) { dyn.apply(1); drawFull(); } // schermafbeelding altijd op volle resolutie (met post)
        const nm = `gta-grunn-${Math.round(camera.position.x)}-${Math.round(camera.position.z)}.png`;
        renderer.domElement.toBlob((bl) => { if (!bl) return; const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = nm; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
        if (dyn.scale < 1) dyn.apply();
      }
    };
    Object.assign(sys, { updateCamera, drawFrame, captures });
    return { updateCamera, drawFrame, captures };
  }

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
    // ?beeld=2: knoppen per uur (lib/beeld.js beeldLook) uit de luchtstand; alleen opnieuw als zon/regen/dek veranderen
    let lookKey = '', look = null;
    const beeldNow = () => {
      const L = scene.userData.lucht; if (!post.beeld || !L) return null;
      const el = Math.asin(Math.max(-1, Math.min(1, L.sunDir[1]))) * 180 / Math.PI, rain = scene.userData.rain ?? 0, thick = L.sky?.thick ?? 0;
      const key = `${el.toFixed(1)}|${rain.toFixed(2)}|${thick.toFixed(2)}`;
      if (key !== lookKey) { lookKey = key; look = beeldLook(el, rain, thick); }
      return look;
    };
    const draw = () => { post.render(scene, camera, { night: postNight(), time: performance.now() / 1000, fog: scene.fog, look: beeldNow() }); sys.afterDraw?.(); };
    if (debug) {
      window.__post = post;
      // dev-meting: gemiddelde ms per volledige draw() over n beelden, gesynchroniseerd met readPixels (los van vsync)
      window.__postBench = (n = 30) => {
        const gl = renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        draw(); sync(); const t0 = performance.now();
        for (let i = 0; i < n; i++) draw();
        sync(); return (performance.now() - t0) / n;
      };
    }
    const aaParam = parseAaParam(new URLSearchParams(location.search).get('aa'));
    const showEdges = new URLSearchParams(location.search).get('edges') === '1'; // Gebouwranden kunnen flikkeren bij beweging. Alleen aan voor vergelijking.
    const setQuality = (qv) => {
      const low = qv === 'laag';
      const pc = applyAa(postConfig(qv, postParam), aaParam); // ?aa=taa: temporele AA, MSAA uit (lib/taa.js)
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
