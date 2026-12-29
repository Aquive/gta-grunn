// Schaduwcache van de zon (three-kant; pure logica in lib/shadowCache.js, ontwerp: fix-schaduwcache-report.md).
//
// 1. Statische kaart (de bestaande zon, 2560², VSM, zelfde texeldichtheid als 2048² met ±262 m): `shadow.autoUpdate =
//    false`; opnieuw getekend als de speler meer dan RECENTRE_M (85 m) van het midden is (het nieuwe midden ligt dan
//    vooruit in de rijrichting), de zon verandert (kleine stappen gebundeld, hoogstens ZON_DELAY_MS uitgesteld; tot
//    dan blijven lichtrichting en schaduwcamera op de getekende stand), de stad verandert (zichtbaarheid of instances
//    van schaduwmeshes, tegels, impostor-bake, geparkeerde auto in/uit) of de kwaliteit wisselt. De bewegende
//    werpers zijn in die pass verborgen. Een statisch object dat een paar frames achter elkaar verandert (vallende
//    lantaarn, brugval) gaat tijdelijk naar de dynamische laag (createMotionTracker): 2 hertekeningen per val.
// 2. Dynamische kaart: tweede DirectionalLight (intensiteit 0, zelfde richting) met een kaart van DYN_MAP² rond de
//    speler, elk frame, met alléén de bewegende werpers. De shaderpatch (lights_fragment_begin) neemt voor de zon
//    min(statisch, dynamisch) en slaat de lus van de hulpzon over. Buiten ±DYN_R dooft de dynamische schaduw uit.
// Beide passes lopen via renderer.shadowMap.render (omwikkeld), zodat customDepthMaterial (VAT, wind, tegel-dither),
// BatchedMesh-culling met de schaduwcamera en cellCull gewoon blijven werken.

import * as THREE from 'three';
import { shadowFrustum } from './lib/shadowFrustum.js';
import { SHADOW_ONLY } from './layers.js';
import {
  nextCentre, shadowParamsKey, redrawDecision, dynRadius, patchLightsChunk, patchShadowParsChunk, proxyMapping,
  trackVelocity, lightAngleDeg, zonDue, createMotionTracker, recordRedraw, staticMapSize, staticRadius, recentreFor,
  DYN_R, DYN_MAP, DYN_FADE, PROXY_K,
} from './lib/shadowCache.js';
import { schaduwLevelsOn, patchShadowParsChunkLevels, LEVELS_CALL, LEVELS_COND, zonStepPlan, ZON_JUMP_DEG } from './lib/shadowLevels.js';
import { createShadowLevels } from './shadowLevels.js';

let chunksPatched = false;
function patchChunks(levels, reversed) {
  if (chunksPatched) return;
  // ?schaduw=2: lagen dichtbij/midden met contact-hardening (src/shadowLevels.js); anders ongewijzigd
  THREE.ShaderChunk.lights_fragment_begin = levels
    ? patchLightsChunk(THREE.ShaderChunk.lights_fragment_begin, LEVELS_CALL, LEVELS_COND)
    : patchLightsChunk(THREE.ShaderChunk.lights_fragment_begin);
  THREE.ShaderChunk.shadowmap_pars_fragment = levels
    ? patchShadowParsChunkLevels(THREE.ShaderChunk.shadowmap_pars_fragment, DYN_FADE, reversed, new URLSearchParams(location.search).get('lagen') === 'pen')
    : patchShadowParsChunk(THREE.ShaderChunk.shadowmap_pars_fragment, DYN_FADE);
  chunksPatched = true;
}

const REBUILD_FRAMES = 30; // lijst van statische schaduwmeshes opnieuw opbouwen (nieuwe tegels/context) elke ~0,5 s

/**
 * Installeert de cache. Roep aan direct na het maken van de zon (vóór het voorcompileren van de shaders).
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {THREE.DirectionalLight} sun  zon met castShadow (wordt in de scène verwacht)
 */
export function installShadowCache(renderer, scene, sun) {
  const reversed = !!renderer.capabilities?.reversedDepthBuffer;
  const levels = schaduwLevelsOn() ? createShadowLevels(renderer, { reversed }) : null;
  patchChunks(!!levels, reversed);
  const mapSize = staticMapSize();
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.userData.groundR = staticRadius(mapSize); // daycycle.applySunShadow → shadowFrustum(..., R)
  const recentre = recentreFor(mapSize);
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;

  const dyn = new THREE.DirectionalLight(0xffffff, 0);
  dyn.name = 'zon-dynamisch';
  dyn.castShadow = sun.castShadow;
  dyn.shadow.mapSize.set(DYN_MAP, DYN_MAP);
  dyn.shadow.blurSamples = sun.shadow.blurSamples;
  dyn.shadow.autoUpdate = true;
  dyn.shadow.camera.layers.enable(SHADOW_ONLY);
  // ?schaduw=2: de bewegende werpers gaan in een laag van de depth-array (src/shadowLevels.js drawDyn); de hulpzon
  // blijft dan buiten de scène (geen tweede schaduwkaart, geen VSM-blur, geen sampler directionalShadowMap[1])
  if (!levels) scene.add(dyn, dyn.target); // ná de zon: three sorteert stabiel, de zon blijft index 0

  const dynamic = new Set(); // wortels van bewegende werpers (addDynamic)
  const autoDyn = new Set(); // statische schaduwmeshes die nu bewegen (createMotionTracker), tijdelijk dynamisch
  const movers = createMotionTracker();
  const proxy = levels ? null : createGroundProxy(reversed); // PCF-laag heeft geen grondproxy nodig
  if (proxy) { scene.add(proxy); dynamic.add(proxy); } // alleen zichtbaar tijdens de dynamische pass
  const stats = {
    enabled: true, redraws: 0, frames: 0, lastReason: null, reasons: {}, staticCalls: 0, staticMs: 0,
    dynCalls: 0, dynMs: 0, watched: 0, centre: null, lastChanged: null, changed: {},
    // fix-schaduwhik: duur per reden ({n, ms, max}; CPU-ms van de pass), laatste hertekeningen, kaartmaat/venster,
    // snelheid/voorsprong, uitgestelde lichtstap, objecten die nu tijdelijk dynamisch zijn
    byReason: {}, recent: [], mapSize, recentre, lead: null, zonPending: 0, moving: [], movedToDyn: 0,
    levels: levels?.stats ?? null, // ?schaduw=2: tegels/hertekeningen van de lagen dichtbij/midden
  };

  let centre = null, paramsKey = '', moved = false, forced = null, enabledKey = '';
  let vel = null, lastT = 0;
  // lichtstap uitstellen: `applied` = stand van de laatste hertekening (lichtrichting, frustum, bias), `pendingP` = nieuwere
  // stand van daycycle die nog wacht; tot de volgende hertekening zet update() de zon terug op `applied`
  let applied = null, pendingP = null, pendingSince = 0, writtenKey = '';
  let prepP = null, prepFrames = 0; // ?schaduw=2: lichtstand waarvoor de lagen nu klaargezet worden
  const snapParams = () => { const c = sun.shadow.camera, o = sun.userData.offset ?? sun.position;
    return { off: { x: o.x, y: o.y, z: o.z }, left: c.left, right: c.right, top: c.top, bottom: c.bottom, near: c.near, far: c.far,
      bias: sun.shadow.bias, normalBias: sun.shadow.normalBias }; };
  const writeParams = (p) => { const c = sun.shadow.camera;
    if (c.left !== p.left || c.right !== p.right || c.top !== p.top || c.bottom !== p.bottom || c.near !== p.near || c.far !== p.far) {
      c.left = p.left; c.right = p.right; c.top = p.top; c.bottom = p.bottom; c.near = p.near; c.far = p.far; c.updateProjectionMatrix();
    }
    sun.shadow.bias = p.bias; sun.shadow.normalBias = p.normalBias; };
  const liveKey = () => shadowParamsKey(sun.userData.offset ?? sun.position, sun.shadow.camera, sun.shadow.bias, sun.shadow.normalBias, sun.shadow.mapSize.x);
  let dirtyReason = 'start';
  const invalidate = (reason = 'extern') => { forced ??= reason; };

  // --- inhoud van de stad: zichtbaarheid + instances van statische schaduwmeshes ---
  let watched = [], frame = 0, rebuildKey = '';
  const underDynamic = (o) => { for (let x = o; x; x = x.parent) if (dynamic.has(x)) return true; return false; };
  const underLod = (o) => { for (let x = o.parent; x; x = x.parent) if (x.isLOD) return true; return false; }; // THREE.LOD wisselt op cameraafstand
  function rebuild() {
    const list = [];
    scene.traverse((o) => {
      if (!(o.isMesh || o.isLine || o.isPoints) || !(o.castShadow || o.receiveShadow)) return;
      if (o.userData.shadowLod || underLod(o) || underDynamic(o)) return; // LOD rond de camera (plukjes, woonboten): gaat mee bij de volgende hertekening
      list.push(o);
    });
    watched = list;
    stats.watched = list.length;
    return list.map((o) => o.id).join(',');
  }
  const effVisible = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  let prevV = new Float64Array(0), prevIds = '';
  const changedNow = new Set();
  function contentHash() {
    let h = 0;
    changedNow.clear();
    const ids = rebuildKey;
    if (prevV.length !== watched.length || ids !== prevIds) { prevV = new Float64Array(watched.length).fill(NaN); prevIds = ids; } // nieuwe lijst: alleen opnieuw vullen
    for (let i = 0; i < watched.length; i++) {
      const o = watched[i];
      let v = effVisible(o) ? 1 : 2;
      if (o.isInstancedMesh) v += o.userData.cellCull ? (o.userData.contentVersion ?? 0) * 7 : o.instanceMatrix.version * 7 + o.count * 131;
      else if (o.isBatchedMesh) v += (o._matricesTexture?.version ?? 0) * 7;
      if (v !== prevV[i]) { if (prevV[i] === prevV[i]) { stats.lastChanged = o.name || o.parent?.name || o.type; changedNow.add(o); } prevV[i] = v; }
      h = (Math.imul(h, 31) + v) | 0;
    }
    return h;
  }

  // --- verbergen per pass ---
  const hidden = [], was = [];
  const hide = (...lists) => { hidden.length = 0; was.length = 0; for (const list of lists) for (const o of list) { hidden.push(o); was.push(o.visible); o.visible = false; } };
  const restore = () => { for (let i = 0; i < hidden.length; i++) hidden[i].visible = was[i]; hidden.length = 0; was.length = 0; };
  // dynamische pass: alles verbergen behalve de takken naar de bewegende werpers
  const staticSiblings = [];
  function computeStaticSiblings() {
    staticSiblings.length = 0;
    const anc = new Set([scene]);
    for (const set of [dynamic, autoDyn]) for (const r of set) for (let x = r.parent; x; x = x.parent) anc.add(x);
    for (const a of anc) for (const c of a.children) if (!anc.has(c) && !dynamic.has(c) && !autoDyn.has(c) && !c.isLight) staticSiblings.push(c);
  }

  const sm = renderer.shadowMap;
  const render = sm.render.bind(sm);
  const sunOnly = [sun], dynOnly = [dyn], rest = [];
  const info = renderer.info.render;
  let passFrame = -1; // lagen en dynamische laag hoogstens één keer per frame (update() telt de frames)
  sm.render = function (lights, sc, camera) {
    if (sc !== scene || !lights.includes(sun)) return render(lights, sc, camera);
    const firstPass = passFrame !== stats.frames; passFrame = stats.frames;
    rest.length = 0;
    for (const l of lights) if (l !== sun && l !== dyn) rest.push(l);
    if (rest.length) render(rest, sc, camera);
    const on = (sun.shadow.intensity ?? 1) > 0;
    if (on && (dirtyReason || !sun.shadow.map)) {
      const c0 = info.calls, t0 = performance.now();
      hide(dynamic, autoDyn);
      sun.shadow.needsUpdate = true;
      try { render(sunOnly, sc, camera); } finally { restore(); }
      stats.staticCalls = info.calls - c0; stats.staticMs = performance.now() - t0;
      stats.redraws++;
      const r = dirtyReason ?? 'start';
      stats.lastReason = r; stats.reasons[r] = (stats.reasons[r] ?? 0) + 1;
      recordRedraw(stats, r, stats.staticMs, stats.staticCalls);
      staticCam = camInfo(sun.shadow.camera); // grondproxy: stand van deze hertekening
      levels?.afterStatic(r, staticCam);
      dirtyReason = null;
    }
    if (on && levels && firstPass) { // schaduwlagen (?schaduw=2): zonder bewegende werpers, zoals de statische kaart
      hide(dynamic, autoDyn);
      try { levels.work(render, sc, camera); } finally { restore(); }
      const c0 = info.calls, t0 = performance.now();
      computeStaticSiblings();
      hide(staticSiblings); // dynamische laag: alleen de bewegende werpers
      try { levels.drawDyn(render, sc, camera); } finally { restore(); }
      stats.dynCalls = info.calls - c0; stats.dynMs = performance.now() - t0;
    }
    if (on && !levels && lights.includes(dyn) && dynamic.size) {
      const c0 = info.calls, t0 = performance.now();
      computeStaticSiblings();
      hide(staticSiblings);
      const proxyOn = updateProxy();
      proxy.visible = proxyOn;
      try { render(dynOnly, sc, camera); } finally { restore(); proxy.visible = false; }
      stats.dynCalls = info.calls - c0; stats.dynMs = performance.now() - t0;
    }
  };

  // grondproxy: uniforms uit beide schaduwcamera's (statisch = stand van de laatste hertekening)
  const camInfo = (cam) => ({ pos: [cam.matrixWorld.elements[12], cam.matrixWorld.elements[13], cam.matrixWorld.elements[14]],
    left: cam.left, right: cam.right, top: cam.top, bottom: cam.bottom, near: cam.near, far: cam.far, axes: cam.matrixWorld.elements.slice(0, 12) });
  let staticCam = null;
  function updateProxy() {
    const tex = sun.shadow.map?.texture;
    if (!tex || !staticCam) return false;
    dyn.shadow.updateMatrices(dyn); // dezelfde stand die de pass zo meteen gebruikt
    const e = staticCam.axes;
    const m = proxyMapping(staticCam, camInfo(dyn.shadow.camera), [e[0], e[1], e[2]], [e[4], e[5], e[6]], [-e[8], -e[9], -e[10]], reversed);
    const u = proxy.customDepthMaterial.uniforms;
    u.uStatic.value = tex; u.uScale.value.set(m.scale[0], m.scale[1]); u.uOffset.value.set(m.offset[0], m.offset[1]);
    u.uA.value = m.a; u.uB.value = m.b; u.uRes.value.set(DYN_MAP, DYN_MAP);
    return true;
  }

  // dynamische frustum uit de lichtstand (elev, afstand) van de zon
  function applyDynFrustum(off) {
    const dist = Math.hypot(off.x, off.y, off.z);
    const elev = Math.atan2(off.y, Math.hypot(off.x, off.z));
    const f = shadowFrustum(elev, dist, DYN_MAP, DYN_R);
    const cam = dyn.shadow.camera;
    cam.left = f.left; cam.right = f.right; cam.top = f.top; cam.bottom = f.bottom; cam.near = f.near; cam.far = f.far;
    cam.updateProjectionMatrix();
    dyn.shadow.bias = Math.sign(sun.shadow.bias || -1) * f.bias;
    dyn.shadow.normalBias = f.normalBias;
    const sc = sun.shadow.camera;
    const staticTexel = (sc.right - sc.left) / sun.shadow.mapSize.x, dynTexel = (f.right - f.left) / DYN_MAP;
    dyn.shadow.radius = dynRadius(sun.shadow.radius, staticTexel, dynTexel);
  }

  return {
    sun, dyn, stats,
    /** Bewegende werper (wortel); staat niet in de statische kaart. */
    addDynamic(obj) { if (obj) { dynamic.add(obj); autoDyn.delete(obj); rebuildKey = ''; } },
    /** Werper weer statisch (ligt stil): één hertekening met het object erin. */
    removeDynamic(obj) { if (obj && dynamic.delete(obj)) { rebuildKey = ''; invalidate('stil'); } },
    invalidate,
    /**
     * Elk frame vóór renderer.render: zon en hulpzon op hun plek, beslissen of de statische kaart opnieuw moet.
     * @param {number} x  speler/inspectiepunt (x)
     * @param {number} z
     */
    update(x, z) {
      stats.frames++;
      const now = performance.now();
      // a) doel: snelheid → voorsprong in de rijrichting
      vel = trackVelocity(vel, x, z, lastT ? (now - lastT) / 1000 : 0);
      lastT = now;
      const n = nextCentre(centre, x, z, { vx: vel.vx, vz: vel.vz, recentre });
      moved = n.moved;
      if (moved) { centre = { x: n.x, z: n.z }; stats.lead = [+(n.x - x).toFixed(1), +(n.z - z).toFixed(1)]; }
      stats.centre = centre;
      // b) zon (frustum/richting/bias, daycycle.applySunShadow): nieuwe stand onthouden, nog niet per se tekenen
      const lk = liveKey();
      if (lk !== writtenKey) { pendingP = snapParams(); pendingSince ||= now; }
      // c) stad
      if (++frame % REBUILD_FRAMES === 1 || !rebuildKey) {
        const k = rebuild();
        if (k !== rebuildKey) { if (rebuildKey) forced ??= 'stad'; rebuildKey = k; }
      }
      contentHash(); // vult changedNow (objecten waarvan zichtbaarheid of instances veranderden)
      // d) kwaliteit/schaduwtype
      const ek = `${renderer.shadowMap.enabled}|${sun.castShadow}|${renderer.shadowMap.type}`;
      const enabledChanged = ek !== enabledKey;
      enabledKey = ek;
      dyn.castShadow = sun.castShadow;
      // lichtstap meteen bij een grote stap of de eerste keer, anders hooguit ZON_DELAY_MS later of met een andere hertekening mee
      const other = !!forced || moved || enabledChanged;
      const zonNow = !!pendingP && (!applied || zonDue(now - pendingSince, lightAngleDeg(applied.off, pendingP.off)));
      // bewegende objecten (vallende lantaarn e.d.) tijdelijk in de dynamische laag
      const mv = movers.step(changedNow, other || zonNow);
      for (const o of mv.start) { autoDyn.add(o); stats.movedToDyn++; }
      for (const o of mv.stop) autoDyn.delete(o);
      if (mv.start.length || mv.stop.length) stats.moving = [...autoDyn].map((o) => o.name || o.type);
      if (mv.reason) stats.changed[stats.lastChanged] = (stats.changed[stats.lastChanged] ?? 0) + 1;
      let due = !!pendingP && (zonNow || other || !!mv.reason);
      if (due && levels && applied) {
        // ?schaduw=2: kleine lichtstap pas als de lagen al met de nieuwe richting klaarstaan (over frames getekend)
        prepP ??= pendingP;
        const big = lightAngleDeg(applied.off, pendingP.off) > ZON_JUMP_DEG; // sprong (T, middernacht): meteen
        const plan = zonStepPlan({ due, big, ready: !big && levels.prepare(prepP.off), frames: prepFrames++ });
        if (plan === 'prep') due = false;
        else if (plan === 'apply' && prepP !== pendingP) { // klaargezette stand toepassen; de nieuwere wacht opnieuw
          applied = prepP; prepP = null; prepFrames = 0; pendingSince = now; due = false;
        } else if (plan === 'now') levels.cancelPrep();
      }
      if (due) { applied = pendingP; pendingP = null; pendingSince = 0; prepP = null; prepFrames = 0; }
      // zon en schaduwcamera op de getekende stand: sun.position bepaalt lichtrichting én schaduwmatrix (cellCull zet die elk frame)
      const ap = applied ?? snapParams();
      writeParams(ap);
      writtenKey = liveKey();
      stats.zonPending = pendingP ? Math.round(now - pendingSince) : 0;
      const pk = shadowParamsKey(ap.off, sun.shadow.camera, ap.bias, ap.normalBias, sun.shadow.mapSize.x);
      const paramsChanged = pk !== paramsKey;
      if (paramsChanged) { paramsKey = pk; applyDynFrustum(ap.off); }
      levels?.update(x, z, vel, ap.off);
      sun.target.position.set(centre.x, 0, centre.z);
      sun.position.set(centre.x + ap.off.x, ap.off.y, centre.z + ap.off.z);
      sun.target.updateMatrixWorld();
      const d = redrawDecision({ dirty: forced, moved, paramsChanged, enabledChanged, motion: mv.reason });
      forced = null;
      if (d.redraw) dirtyReason ??= d.reason;
      // hulpzon: rond de speler, zelfde richting en sterkte
      dyn.target.position.set(x, 0, z);
      dyn.position.set(x + ap.off.x, ap.off.y, z + ap.off.z);
      dyn.target.updateMatrixWorld();
      dyn.shadow.intensity = sun.shadow.intensity;
    },
  };
}

/**
 * Volbeelddriehoek die in de dynamische kaart de statische diepte zet (iets naar achteren: gemiddelde − PROXY_K·σ uit
 * de VSM-momenten), zodat de halfschaduw van bewegende werpers op 'grond' valt zoals in de statische kaart. Werpt zelf
 * (vrijwel) geen schaduw: hij ligt achter de echte oppervlakken. +1 draw call in de dynamische pass.
 */
function createGroundProxy(reversed) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0.5, 3, -1, 0.5, -1, 3, 0.5]), 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  mesh.name = 'schaduwcache-grondproxy';
  mesh.visible = false; mesh.castShadow = true; mesh.frustumCulled = false; mesh.renderOrder = -1;
  mesh.customDepthMaterial = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, depthTest: true, depthWrite: true,
    uniforms: {
      uStatic: { value: null }, uScale: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2() },
      uA: { value: 1 }, uB: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.5, 1.0 ); }',
    fragmentShader: `
      uniform sampler2D uStatic; uniform vec2 uScale, uOffset, uRes; uniform float uA, uB;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes * uScale + uOffset;
        if ( uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 ) discard;
        vec2 m = texture2D( uStatic, uv ).rg; // VSM: gemiddelde diepte, standaardafwijking
        float ds = m.x ${reversed ? '-' : '+'} ${PROXY_K.toFixed(2)} * m.y; // naar achteren (weg van het licht)
        if ( ${reversed ? 'ds <= 0.0' : 'ds >= 1.0'} ) discard; // leeg in de statische kaart
        gl_FragDepth = clamp( uA * ds + uB, 0.0, 1.0 );
        gl_FragColor = vec4( 1.0 );
      }`,
  });
  return mesh;
}
