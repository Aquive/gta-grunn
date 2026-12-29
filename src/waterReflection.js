// Deels naar leuven.site (https://github.com/bart6114/leuven.site), MIT-licentie, Copyright (c) 2026 Living Boston contributors.
// Spiegelreflectie van de stad in het grachtwater (naar leuven.site, MIT: zie src/credits.js).
// De stad wordt een tweede keer getekend vanuit een camera die in het waterpeil gespiegeld is: halve resolutie,
// om het andere frame, met een schuin nabij-vlak (geen shadervarianten met clipping planes) en alleen als er water
// in beeld is. Het watermateriaal (src/waterMaterial.js) leest het beeld via een texture-matrix uit, zodat een beeld
// van een frame eerder nog op de juiste plek in de wereld ligt.
// Kleine en bewegende dingen (mensen, meeuwen, regen, grasplukjes) en het water zelf doen niet mee.
// ?water=0 = oud water, ?water=sky = nieuwe shader zonder spiegelpass, ?waterres=0.35 = resolutie (deel van het scherm).
// ?spiegel=2 (naar Volta, MIT, zie src/lib/spiegel.js): occlusion query op het water (achter gevels = geen pass), het
// grootste watervlak in beeld krijgt de spiegel, een vooraf gefilterde lijst (geen specks, niets plats, niets onder de
// verre oever) wordt getekend in plaats van de hele scène, en de diepte van het spiegelbeeld laat verre gevels meer
// wiegen dan wat aan de waterlijn staat. Ook de cubemap rond de speler (src/carProbe.js) hangt hier aan (`probe`).
import * as THREE from 'three';
const NOOP = () => {};
import { WATER_UNIFORMS, setWaterOld } from './waterMaterial.js';
import {
  waterCells, pickWaterPlane, reflectionDue, reflectionSize, obliqueReversed, obliqueStandard, planeToView,
  mirrorPose, lightThreshold, daylight, matchesSkip, tinyInMirror, reflectionEvery,
} from './lib/waterReflection.js';
import { nightOf } from './lib/crowd.js';
import { largestSheet, speck, sunkInMirror, flatOnGround, mirrorHolds, STRIDE, SWING, SPIEGEL_SKIP, DAY_SKIP } from './lib/spiegel.js';

/** ?spiegel=2: seconden tussen twee keer de spiegellijst opstellen, m waarna meteen; frames dat water na de laatste
 *  positieve query nog als zichtbaar telt; vervaging (aandeel/s); ooghoogte boven het water waarboven de spiegel uitgaat. */
const AGAIN = 0.4, LEAP = 15, LINGER = 20, FADE = 4, HIGH = [26, 40];

const _box = new THREE.Box3(), _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4(), _v = new THREE.Vector3();
const _dir = new THREE.Vector3(), _up = new THREE.Vector3(), _size = new THREE.Vector2(), _sph = new THREE.Sphere(), _cd = new THREE.Vector3();
const _lastPos = new THREE.Vector3(1e9, 0, 0), _lastDir = new THREE.Vector3();
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * @param {{ renderer: THREE.WebGLRenderer, scene: THREE.Scene, material: THREE.Material, positions: ArrayLike<number>,
 *   sun?: THREE.DirectionalLight, weather?: { raining?: boolean }, mode?: 'mirror'|'sky', scale?: number,
 *   every?: number }} o
 */
export function createWaterReflection({ renderer, scene, material, positions, sun, weather, mode = 'mirror', scale = 0.5, every = 2, far = 450, v2 = false, probe = null, occlusion = true }) {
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
  // ?spiegel=2 (Volta `copy`): het spiegelbeeld gaat met zijn diepte door een kleine kopieerpass naar `out`, die in de
  // alpha 1/afstand tot het weerspiegelde zet (0 = lucht). Zo leest het water de afstand zonder extra texture-eenheid.
  let out = null, copy = null, v2On = v2;
  if (v2) {
    rt.depthTexture = new THREE.DepthTexture(64, 64, THREE.FloatType);
    out = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, depthBuffer: false, samples: 0 });
    out.texture.minFilter = out.texture.magFilter = THREE.LinearFilter;
    out.texture.generateMipmaps = false;
    out.texture.name = 'water-reflectie-afstand';
    WATER_UNIFORMS.uReflTex.value = out.texture;
    const cm = new THREE.ShaderMaterial({
      uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, invP: { value: new THREE.Matrix4() }, rev: { value: renderer.capabilities.reversedDepthBuffer ? 1 : 0 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tC, tD; uniform mat4 invP; uniform float rev; varying vec2 vUv;
        void main() {
          vec3 c = min(texture2D(tC, vUv).rgb, vec3(64.0));
          if (any(isnan(c))) c = vec3(0.0);
          float z = texture2D(tD, vUv).r;
          bool sky = rev > 0.5 ? z <= 0.0 : z >= 1.0;
          vec4 q = invP * vec4(vUv * 2.0 - 1.0, rev > 0.5 ? z : z * 2.0 - 1.0, 1.0);
          gl_FragColor = vec4(c, sky ? 0.0 : 1.0 / max(length(q.xyz / q.w), 0.05));
        }`,
      depthTest: false, depthWrite: false, toneMapped: false,
    });
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const qm = new THREE.Mesh(tri, cm); qm.frustumCulled = false;
    copy = { scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(), mat: cm };
    copy.scene.add(qm);
    material.defines ??= {}; material.defines.GTA_WATER_V2 = 1; material.needsUpdate = true;
  }
  const explicit = [], hidden = []; // objecten die niet weerspiegelen: exclude() + namen uit REFL_SKIP
  const small = []; // kandidaten voor tinyInMirror: meshes met een kleine omhullende bol (perf-ronde)
  let scanned = -1e9;
  function rescan() { // tegels kunnen meshes toevoegen: af en toe opnieuw
    hidden.length = 0;
    hidden.push(...explicit);
    scene.traverse((o) => { if (o !== scene && matchesSkip(o.name) && !hidden.includes(o)) hidden.push(o); });
    // elk ander water met het spiegelbeeld (watermateriaal van een andere kaarttegel, of de kloon van cellCull als BatchedMesh
    // per cel): material.visible = false geldt daar niet, en dan leest het water zijn eigen spiegelbeeld terwijl erin
    // getekend wordt (Feedback loop bij de Hoge der A, fix-vschaduw2)
    scene.traverse((o) => { if (o.material?.userData?.waterPatched && o.material !== material && !hidden.includes(o)) hidden.push(o); });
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
  const stats = { clamp: !!clampExt, mode, renders: 0, skipped: 0, calls: 0, triangles: 0, ms: 0, plane: null, size: [0, 0], visible: false, v2 };
  if (v2) Object.assign(stats, { occluded: 0, held: 0, listed: 0, shown: 0, looks: 0, query: false, k: 0 });
  let frame = 0, last = -1, low = false, enabled = mode === 'mirror';
  const t0 = performance.now();

  const visibleBox = (b) => { _box.min.set(b[0], b[1] - 0.5, b[2]); _box.max.set(b[3], b[4] + 0.5, b[5]); return _frustum.intersectsBox(_box); };

  function resize() {
    renderer.getDrawingBufferSize(_size);
    const [w, h] = reflectionSize(_size.x, _size.y, scale);
    if (rt.width !== w || rt.height !== h) {
      if (rt.depthTexture) { rt.depthTexture.dispose(); rt.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); copy.mat.uniforms.tD.value = rt.depthTexture; }
      rt.setSize(w, h);
      out?.setSize(w, h);
    }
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
    if (copy) copy.mat.uniforms.invP.value.copy(mirror.projectionMatrixInverse);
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
    if (!enabled || low) { U.uReflOn.value = 0; stats.visible = false; if (!low) probe?.update(camera, false); return; }
    if (v2On) { const drew = updateV2(camera, dt); probe?.update(camera, drew); return; }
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


  // ---------- ?spiegel=2 (naar Volta, MIT) ----------
  const KIND = gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
  let proxy = null, query = null, asking = false, qOpen = false, seenFrame = -1e9, watchTried = false, mainCam = null;
  let sheetKey = null, sheetY = 0, shore = 0, k = 0, drawnY = NaN, lookWait = 0, lookKey = null;
  const lookAt = new THREE.Vector3(1e9, 0, 0), town = [], shown = [];
  let tLast = performance.now();
  /** Zichtbaarheid van het water: een kopie van de dieptevuller op straatpeil ('grond-uitsparing') als laatste in de
   *  hoofdpass, zonder kleur of diepte schrijven, in een occlusion query. Het antwoord komt een paar frames later. */
  function ensureWatch(camera) {
    mainCam = camera;
    if (watchTried) return;
    watchTried = true;
    if (!occlusion) return; // ?wq=0 (meting): alleen de frustumtoets
    const cut = scene.getObjectByName('grond-uitsparing');
    if (!cut?.isMesh || cut.isBatchedMesh || cut.isInstancedMesh || typeof gl.createQuery !== 'function') { stats.query = false; return; }
    cut.updateWorldMatrix(true, false);
    proxy = new THREE.Mesh(cut.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    proxy.name = 'water-zicht';
    proxy.matrixAutoUpdate = false; proxy.matrix.copy(cut.matrixWorld);
    proxy.renderOrder = 1e6; proxy.castShadow = proxy.receiveShadow = false; proxy.userData.snow = false; proxy.userData.noLift = true;
    proxy.onBeforeRender = (r, sc, cam) => {
      if (cam !== mainCam) return;
      if (asking && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) { if (gl.getQueryParameter(query, gl.QUERY_RESULT)) seenFrame = frame; asking = false; }
      if (!asking) { gl.beginQuery(KIND, query ??= gl.createQuery()); qOpen = true; }
    };
    proxy.onAfterRender = () => { if (qOpen) { gl.endQuery(KIND); qOpen = false; asking = true; } };
    scene.add(proxy);
    proxy.updateMatrixWorld(true);
    stats.query = true;
  }
  const _bb = new THREE.Box3(), _arr = [0, 0, 0, 0, 0, 0];
  /** Wereld-doos van een object in _arr, of false als we hem niet kunnen beoordelen (dan altijd meedoen). */
  function worldBox(o) {
    if (o.isBatchedMesh || o.isSkinnedMesh || (o.isInstancedMesh && o.frustumCulled === false)) return false; // gewone mesh zonder culling: doos van de geometrie telt wel
    let bb;
    if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); bb = o.boundingBox; }
    else { const g = o.geometry; if (!g) return false; if (!g.boundingBox) g.computeBoundingBox(); bb = g.boundingBox; }
    if (!bb || bb.isEmpty()) return false;
    _bb.copy(bb).applyMatrix4(o.matrixWorld);
    _arr[0] = _bb.min.x; _arr[1] = _bb.min.y; _arr[2] = _bb.min.z; _arr[3] = _bb.max.x; _arr[4] = _bb.max.y; _arr[5] = _bb.max.z;
    return true;
  }
  /** Wat het spiegelen waard is vanaf hier (Volta `look`): geen specks, niets plats, niets onder de verre oever. */
  function look(eye, y) {
    lookWait = AGAIN; lookAt.copy(eye); lookKey = sheetKey; town.length = 0; stats.looks++;
    if (frame - scanned > 600) rescan();
    const skip = new Set(hidden);
    const pxPerUnit = Math.max(64, rt.height) * (mainCam?.projectionMatrix.elements[5] ?? 1.7) / 2;
    const reach = shore * 1.15 + LEAP; // het oog beweegt tot de volgende look
    const byDay = (stats.day ?? 1) > 0.5;
    const note = (o) => {
      if (!o.visible || skip.has(o) || o === proxy) return;
      if (o.name && (matchesSkip(o.name) || matchesSkip(o.name, SPIEGEL_SKIP) || (byDay && matchesSkip(o.name, DAY_SKIP)))) return;
      if (o.isLight || o.isLOD) { town.push(o); return; }
      if (!o.material) { for (const c of o.children) note(c); return; }
      if (o.isPoints || o.isLine || o.isSprite) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m === material || m.colorWrite === false || m.visible === false) return;
      if (worldBox(o)) {
        const cx = (_arr[0] + _arr[3]) / 2, cy = (_arr[1] + _arr[4]) / 2, cz = (_arr[2] + _arr[5]) / 2;
        const r = Math.hypot(_arr[3] - _arr[0], _arr[4] - _arr[1], _arr[5] - _arr[2]) / 2;
        if (speck(r, Math.hypot(cx - eye.x, cy - eye.y, cz - eye.z), pxPerUnit)) return;
        if (flatOnGround(_arr, y) || sunkInMirror(_arr, eye.x, eye.y, eye.z, y, reach)) return;
      }
      town.push(o);
    };
    const tl = performance.now();
    for (const o of scene.children) note(o);
    stats.listed = town.length; stats.lookMs = +(performance.now() - tl).toFixed(2);
  }
  /** Wat daarvan nu zichtbaar is (ouders kunnen sindsdien verborgen zijn). */
  function present() {
    shown.length = 0;
    outer: for (const o of town) {
      for (let q = o; q; q = q.parent) { if (!q.visible) continue outer; if (q === scene) { shown.push(o); continue outer; } }
    }
    stats.shown = shown.length;
    return shown;
  }
  function drawV2(camera, y) {
    if (lookWait <= 0 || lookKey !== sheetKey || lookAt.distanceTo(_v) > LEAP) look(_v, y);
    resize();
    setupMirror(camera, y);
    const list = present();
    const sm = renderer.shadowMap, smRender = sm.render, prevTarget = renderer.getRenderTarget();
    const autoClear = renderer.autoClear, info = renderer.info, reset = info.autoReset;
    const children = scene.children, mwa = scene.matrixWorldAutoUpdate, obr = scene.onBeforeRender;
    const tStart = performance.now();
    try {
      sm.render = () => {};
      scene.children = list; scene.matrixWorldAutoUpdate = false;
      scene.onBeforeRender = NOOP; // cellCull (instances per cel) niet opnieuw voor deze camera: de selectie van het vorige hoofdbeeld blijft
      info.autoReset = false; info.reset();
      renderer.autoClear = true;
      renderer.setRenderTarget(rt);
      renderer.state.buffers.depth.setMask(true);
      if (clampExt) gl.enable(clampExt.DEPTH_CLAMP_EXT);
      const dbg = globalThis.__waterDebug ? {} : null, rbd = renderer.renderBufferDirect;
      if (dbg) renderer.renderBufferDirect = function (cam, sc, geo, mat, obj) { const k = obj.name || obj.parent?.name || obj.type; const ix = geo.index ? geo.index.count : geo.attributes.position.count; dbg[k] = (dbg[k] ?? 0) + (obj.isInstancedMesh ? ix * obj.count : ix) / 3; return rbd.apply(this, arguments); };
      renderer.render(scene, mirror);
      if (dbg) { renderer.renderBufferDirect = rbd; globalThis.__waterDebug = Object.entries(dbg).sort((a, b) => b[1] - a[1]).slice(0, 120).map(([n, v]) => `${n}:${Math.round(v / 1000)}k`).join(' '); }
      if (clampExt) gl.disable(clampExt.DEPTH_CLAMP_EXT);
      scene.children = children; scene.matrixWorldAutoUpdate = mwa; scene.onBeforeRender = obr;
      renderer.setRenderTarget(out); // kleur + 1/afstand in de alpha
      renderer.render(copy.scene, copy.cam);
      stats.calls = info.render.calls; stats.triangles = info.render.triangles;
    } finally {
      if (clampExt) gl.disable(clampExt.DEPTH_CLAMP_EXT);
      scene.children = children; scene.matrixWorldAutoUpdate = mwa; scene.onBeforeRender = obr;
      renderer.setRenderTarget(prevTarget);
      renderer.autoClear = autoClear; info.autoReset = reset;
      sm.render = smRender;
    }
    stats.ms = +(performance.now() - tStart).toFixed(2);
    stats.renders++;
    last = frame; drawnY = y;
    _lastPos.copy(_v); camera.getWorldDirection(_lastDir);
  }
  /** Eén frame van ?spiegel=2; true als de spiegelpass dit frame getekend is. */
  function updateV2(camera, dt) {
    const U = WATER_UNIFORMS, now = performance.now();
    const fdt = Math.min(0.1, dt || (now - tLast) / 1000); tLast = now;
    lookWait -= fdt;
    ensureWatch(camera);
    _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_pm, camera.coordinateSystem, camera.reversedDepth);
    camera.getWorldPosition(_v);
    const seen = !proxy || frame - seenFrame <= LINGER;
    const pick = seen ? largestSheet(cells, visibleBox, _v.x, _v.y, _v.z, sheetKey == null ? null : sheetY) : null;
    if (!seen) stats.occluded++;
    stats.visible = !!pick;
    const same = !!pick && pick.key === sheetKey;
    if (!same && k <= 0) { sheetKey = pick ? pick.key : null; }
    if (pick && pick.key === sheetKey) { sheetY = pick.y; shore = pick.shore; }
    k = Math.min(1, Math.max(0, k + (pick && pick.key === sheetKey ? fdt : -fdt) * FADE));
    stats.k = +k.toFixed(2);
    if (sheetKey == null || k <= 0) { U.uReflOn.value = 0; stats.skipped++; return false; }
    const above = _v.y - sheetY;
    const share = k * (1 - THREE.MathUtils.smoothstep(above, HIGH[0], HIGH[1]));
    if (share <= 0 || above < 0.1) { U.uReflOn.value = 0; stats.skipped++; return false; }
    camera.getWorldDirection(_cd);
    const moved = _v.distanceTo(_lastPos), turned = _cd.dot(_lastDir);
    const ev = reflectionEvery(every, moved, turned);
    const fresh = Math.abs(sheetY - drawnY) < 0.05 && mirrorHolds(frame - last, moved, turned, ev, STRIDE, SWING); // oud beeld klopt nog (texture-matrix)
    let drew = false;
    if (!fresh) { drawV2(camera, sheetY); drew = true; } else stats.held++;
    U.uReflPlane.value = drawnY;
    stats.plane = +drawnY.toFixed(2);
    U.uReflOn.value = share;
    return drew;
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
    update, precompile, stats, renderTarget: rt, mirror, probe,
    /** Objecten die niet in het water weerspiegelen (mensen, meeuwen, regen, plukjes). */
    exclude(...objs) { for (const o of objs) if (o && !explicit.includes(o)) explicit.push(o); scanned = -1e9; },
    /** Kwaliteit laag: oud water, geen pass. */
    setLow(v) { low = !!v; setWaterOld(material, low); if (low) WATER_UNIFORMS.uReflOn.value = 0; probe?.setEnabled(!low); },
    setEnabled(v) { enabled = !!v && mode === 'mirror'; },
    /** Dev/meting (alleen als gemaakt met v2): tussen het oude en het ?spiegel=2-pad wisselen in dezelfde pagina. */
    setV2(on) {
      if (!v2) return;
      v2On = !!on; stats.v2 = v2On;
      WATER_UNIFORMS.uReflTex.value = v2On ? out.texture : rt.texture;
      material.defines ??= {};
      if (v2On) material.defines.GTA_WATER_V2 = 1; else delete material.defines.GTA_WATER_V2;
      material.needsUpdate = true;
      if (proxy) proxy.visible = v2On;
      sheetKey = null; k = 0; drawnY = NaN; last = -1;
    },
    dispose() { rt.dispose(); rt.depthTexture?.dispose(); out?.dispose(); copy?.mat.dispose(); probe?.dispose(); if (proxy) { proxy.removeFromParent(); proxy.material.dispose(); } if (query) gl.deleteQuery(query); },
  };
}
