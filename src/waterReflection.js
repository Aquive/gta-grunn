// Deels naar leuven.site (https://github.com/bart6114/leuven.site), MIT-licentie, Copyright (c) 2026 Living Boston contributors.
// Spiegelreflectie van de stad in het grachtwater (naar leuven.site, MIT: zie src/credits.js).
// De stad wordt een tweede keer getekend vanuit een camera die in het waterpeil gespiegeld is: halve resolutie,
// om het andere frame, met een schuin nabij-vlak (geen shadervarianten met clipping planes) en alleen als er water
// in beeld is. Het watermateriaal (src/waterMaterial.js) leest het beeld via een texture-matrix uit, zodat een beeld
// van een frame eerder nog op de juiste plek in de wereld ligt.
// Kleine en bewegende dingen (mensen, meeuwen, regen, grasplukjes) en het water zelf doen niet mee.
// ?water=0 = oud water, ?water=sky = nieuwe shader zonder spiegelpass, ?waterres=0.35 = resolutie (deel van het scherm).
import * as THREE from 'three';
import { WATER_UNIFORMS, setWaterOld } from './waterMaterial.js';
import {
  waterCells, pickWaterPlane, reflectionDue, reflectionSize, obliqueReversed, obliqueStandard, planeToView,
  mirrorPose, lightThreshold, daylight, matchesSkip, tinyInMirror, reflectionEvery,
} from './lib/waterReflection.js';
import { nightOf } from './lib/crowd.js';

const _box = new THREE.Box3(), _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4(), _v = new THREE.Vector3();
const _dir = new THREE.Vector3(), _up = new THREE.Vector3(), _size = new THREE.Vector2(), _sph = new THREE.Sphere(), _cd = new THREE.Vector3();
const _lastPos = new THREE.Vector3(1e9, 0, 0), _lastDir = new THREE.Vector3();
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * @param {{ renderer: THREE.WebGLRenderer, scene: THREE.Scene, material: THREE.Material, positions: ArrayLike<number>,
 *   sun?: THREE.DirectionalLight, weather?: { raining?: boolean }, mode?: 'mirror'|'sky', scale?: number,
 *   every?: number }} o
 */
export function createWaterReflection({ renderer, scene, material, positions, sun, weather, mode = 'mirror', scale = 0.5, every = 2, far = 450 }) {
  const clampExt = renderer.extensions.get('EXT_depth_clamp'); // lucht en wolken voorbij `far` niet wegknippen
  const gl = renderer.getContext();
  const cells = waterCells(positions, 64);
  const mirror = new THREE.PerspectiveCamera();
  mirror.matrixAutoUpdate = true;
  const rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, depthBuffer: true, samples: 0 });
  rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
  rt.texture.generateMipmaps = false;
  rt.texture.name = 'water-reflectie';
  WATER_UNIFORMS.uReflTex.value = rt.texture;
  const explicit = [], hidden = []; // objecten die niet weerspiegelen: exclude() + namen uit REFL_SKIP
  const small = []; // kandidaten voor tinyInMirror: meshes met een kleine omhullende bol (perf-ronde)
  let scanned = -1e9;
  function rescan() { // tegels kunnen meshes toevoegen: af en toe opnieuw
    hidden.length = 0;
    hidden.push(...explicit);
    scene.traverse((o) => { if (o !== scene && matchesSkip(o.name) && !hidden.includes(o)) hidden.push(o); });
    stats.hiddenObjects = hidden.length;
    small.length = 0;
    scene.traverse((o) => {
      if (!(o.isMesh || o.isPoints) || o.isBatchedMesh || o.frustumCulled === false || hidden.includes(o)) return;
      const bs = o.isInstancedMesh ? o.boundingSphere ?? (o.computeBoundingSphere(), o.boundingSphere) : o.geometry?.boundingSphere ?? (o.geometry?.computeBoundingSphere(), o.geometry?.boundingSphere);
      if (bs && bs.radius >= 0 && bs.radius < 60) small.push(o);
    });
    stats.smallCandidates = small.length;
    scanned = frame;
  }
  const stats = { clamp: !!clampExt, mode, renders: 0, skipped: 0, calls: 0, triangles: 0, ms: 0, plane: null, size: [0, 0], visible: false };
  let frame = 0, last = -1, low = false, enabled = mode === 'mirror';
  const t0 = performance.now();

  const visibleBox = (b) => { _box.min.set(b[0], b[1] - 0.5, b[2]); _box.max.set(b[3], b[4] + 0.5, b[5]); return _frustum.intersectsBox(_box); };

  function resize() {
    renderer.getDrawingBufferSize(_size);
    const [w, h] = reflectionSize(_size.x, _size.y, scale);
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    stats.size = [w, h];
  }

  function setupMirror(camera, h) {
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements;
    _v.set(e[12], e[13], e[14]);
    camera.getWorldDirection(_dir);
    _up.set(e[4], e[5], e[6]);
    const p = mirrorPose([_v.x, _v.y, _v.z], [_v.x + _dir.x, _v.y + _dir.y, _v.z + _dir.z], [_up.x, _up.y, _up.z], h);
    mirror.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mirror.up.set(p.up[0], p.up[1], p.up[2]);
    mirror.lookAt(p.target[0], p.target[1], p.target[2]);
    mirror.far = clampExt ? Math.min(camera.far, far) : camera.far; mirror.near = camera.near; mirror.fov = camera.fov; mirror.aspect = camera.aspect;
    mirror.layers.mask = camera.layers.mask;
    mirror.updateMatrixWorld();
    mirror._reversedDepth = camera.reversedDepth; // anders zet de renderer de projectie terug
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    // texture-matrix met de onveranderde projectie (xy en w), daarna het schuine nabij-vlak = waterpeil
    WATER_UNIFORMS.uReflMat.value.copy(BIAS).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    const C = planeToView([0, 1, 0, -(h - 0.03)], mirror.matrixWorld.elements); // 3 cm onder het peil: geen naad
    (camera.reversedDepth ? obliqueReversed : obliqueStandard)(mirror.projectionMatrix.elements, C);
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  }

  /** Vóór de hoofdrender aanroepen (main.js). */
  function update(camera, dt = 0) {
    frame++;
    const U = WATER_UNIFORMS;
    U.uWTime.value = (performance.now() - t0) / 1000;
    const day0 = sun ? daylight(sun.intensity, sun.position.y > sun.target.position.y ? Math.min(1, (sun.position.y - sun.target.position.y) / sun.position.distanceTo(sun.target.position)) : -1) : 1;
    const day = day0 * (1 - nightOf(scene.userData.dayMode)); // maanlicht telt niet als dag
    U.uLightThr.value = lightThreshold(day); stats.day = +day.toFixed(2);
    const rain = weather?.raining ? 1 : 0;
    U.uChop.value += ((1 + 0.9 * rain) - U.uChop.value) * Math.min(1, dt * 0.5);
    if (!enabled || low) { U.uReflOn.value = 0; stats.visible = false; return; }
    _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_pm, camera.coordinateSystem, camera.reversedDepth);
    camera.getWorldPosition(_v);
    const pick = pickWaterPlane(cells, visibleBox, _v.x, _v.z);
    stats.visible = !!pick;
    if (!pick || _v.y < pick.y + 0.1) { U.uReflOn.value = 0; stats.skipped++; return; }
    camera.getWorldDirection(_cd);
    const ev = reflectionEvery(every, _v.distanceTo(_lastPos), _cd.dot(_lastDir)); // stilstaande camera: minder vaak
    if (!reflectionDue(frame, last, ev) && Math.abs(pick.y - U.uReflPlane.value) < 0.05) return; // oud beeld blijft geldig (texture-matrix)
    _lastPos.copy(_v); _lastDir.copy(_cd);
    if (frame - scanned > 600) rescan();
    resize();
    setupMirror(camera, pick.y);
    U.uReflPlane.value = pick.y;
    stats.plane = +pick.y.toFixed(2);
    // tekenen zonder schaduwpass (de kaarten van de hoofdpass blijven gebonden) en zonder uitgesloten objecten
    const sm = renderer.shadowMap, smRender = sm.render, prevTarget = renderer.getRenderTarget();
    const autoClear = renderer.autoClear, info = renderer.info, reset = info.autoReset;
    // kleine, verre objecten deze keer overslaan (tinyInMirror); ze komen na de pass terug
    const tiny = [];
    for (const o of small) {
      if (!o.visible) continue;
      const bs = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere;
      _sph.copy(bs).applyMatrix4(o.matrixWorld);
      if (tinyInMirror(_sph.center.x, _sph.center.y, _sph.center.z, _sph.radius, _v.x, _v.y, _v.z)) tiny.push(o);
    }
    stats.tiny = tiny.length;
    const all = tiny.length ? [...hidden, ...tiny] : hidden;
    const was = all.map((o) => o.visible);
    const matVis = material.visible;
    const tStart = performance.now();
    try {
      sm.render = () => {};
      for (const o of all) o.visible = false;
      material.visible = false;
      info.autoReset = false; info.reset();
      renderer.autoClear = true;
      renderer.setRenderTarget(rt);
      renderer.state.buffers.depth.setMask(true);
      if (clampExt) gl.enable(clampExt.DEPTH_CLAMP_EXT);
      const dbg = globalThis.__waterDebug ? {} : null, rbd = renderer.renderBufferDirect;
      if (dbg) renderer.renderBufferDirect = function (cam, sc, geo, mat, obj, group) { const k = obj.name || obj.parent?.name || obj.type; const ix = geo.index ? geo.index.count : geo.attributes.position.count; dbg[k] = (dbg[k] ?? 0) + (obj.isInstancedMesh ? ix * obj.count : ix) / 3; return rbd.apply(this, arguments); };
      renderer.render(scene, mirror);
      if (dbg) { renderer.renderBufferDirect = rbd; globalThis.__waterDebug = Object.entries(dbg).sort((a, b) => b[1] - a[1]).slice(0, 120).map(([k, v]) => `${k}:${Math.round(v / 1000)}k`).join(' '); }
      stats.calls = info.render.calls; stats.triangles = info.render.triangles;
    } finally {
      if (clampExt) gl.disable(clampExt.DEPTH_CLAMP_EXT);
      renderer.setRenderTarget(prevTarget);
      renderer.autoClear = autoClear; info.autoReset = reset;
      material.visible = matVis;
      all.forEach((o, i) => { o.visible = was[i]; });
      sm.render = smRender;
    }
    stats.ms = +(performance.now() - tStart).toFixed(2);
    stats.renders++;
    last = frame;
    U.uReflOn.value = 1;
  }

  /** Programma's voor het reflectiedoel alvast compileren (andere uitvoerkleurruimte dan het scherm). */
  function precompile(camera) {
    if (!enabled || low) return;
    const prev = renderer.getRenderTarget();
    const matVis = material.visible;
    try { material.visible = false; renderer.setRenderTarget(rt); renderer.compile(scene, camera); } catch (e) { console.warn('water: voorcompileren mislukt', e); }
    finally { renderer.setRenderTarget(prev); material.visible = matVis; }
  }

  return {
    update, precompile, stats, renderTarget: rt, mirror,
    /** Objecten die niet in het water weerspiegelen (mensen, meeuwen, regen, plukjes). */
    exclude(...objs) { for (const o of objs) if (o && !explicit.includes(o)) explicit.push(o); scanned = -1e9; },
    /** Kwaliteit laag: oud water, geen pass. */
    setLow(v) { low = !!v; setWaterOld(material, low); if (low) WATER_UNIFORMS.uReflOn.value = 0; },
    setEnabled(v) { enabled = !!v && mode === 'mirror'; },
    dispose() { rt.dispose(); },
  };
}
