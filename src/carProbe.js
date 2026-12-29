// Kleine cubemap rond de speler voor autolak en -ruiten (?spiegel=2, standaard uit). Naar het idee van Volta
// (https://github.com/jcllobet/volta, MIT, Copyright (c) 2026 jcllobet; zie src/lib/spiegel.js voor de licentietekst):
// glanzende dingen spiegelen de echte stad in plaats van alleen de lucht.
//
// Goedkoop gehouden: 128² HalfFloat, één vlak per keer (om het andere frame, en niet in een frame waarin de water-
// spiegel al getekend is), stilstaan = geen nieuwe ronde (`probeIdle`, eens per 2 s voor de lucht), alleen gebouwen en lucht (vooraf gefilterde lijst, eens per 0,5 s of 20 m opnieuw), geen
// schaduwpass. Wat de probe niet raakt (straatgaten onder de horizon) houdt alpha 0: daar blijft de gewone omgevingsmap
// (lucht-PMREM) staan. De automaterialen lezen hem via CAR_PROBE (src/carMaterials.js), met een gewicht dat met de
// afstand tot het probe-midden afneemt (alleen auto's in de buurt van de speler).
import * as THREE from 'three';
const NOOP = () => {};
import { CAR_PROBE } from './carMaterials.js';
import { probeFace, probeIdle, speck } from './lib/spiegel.js';

/** Namen (voorvoegsel) van wat in de probe mag: gevels, panden, daken, landmarks, bomen niet (te veel driehoeken). */
const PROBE_NAMES = ['gevels-', 'muren-', 'dak-', 'grotemarkt-gevels', 'panden', 'landmark', 'lucht', 'kerk', 'toren', 'brug'];
const AGAIN = 0.5, LEAP = 20;

/**
 * @param {{ renderer: THREE.WebGLRenderer, scene: THREE.Scene, size?: number, every?: number, far?: number,
 *   names?: string[] }} o
 */
export function createCarProbe({ renderer, scene, size = 128, every = 2, far = 260, names = PROBE_NAMES }) {
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  rt.texture.name = 'auto-probe';
  CAR_PROBE.uProbe.value = rt.texture; CAR_PROBE.uProbeOn.value = 0; // aan na de eerste volle ronde
  renderer.initRenderTarget?.(rt); // opslag mét mipniveaus (generateMipmaps staat hierna alleen bij vlak 5 aan)
  const cube = new THREE.CubeCamera(0.5, far, rt);
  cube.coordinateSystem = renderer.coordinateSystem;
  cube.updateCoordinateSystem();
  const faces = cube.children;
  const center = new THREE.Vector3(1e9, 0, 0), lookAt = new THREE.Vector3(1e9, 0, 0), _v = new THREE.Vector3(), _bb = new THREE.Box3();
  const town = [], shown = [], clear = new THREE.Color();
  const stats = { faces: 0, idle: 0, ms: 0, calls: 0, triangles: 0, listed: 0, looks: 0, on: true };
  let frame = 0, enabled = true, lookWait = 0, done = 0, lastFace = -1e9, cycleFrame = -1e9, tLast = performance.now();
  const match = (n) => !!n && names.some((p) => n.startsWith(p));

  /** Lijst: lichten, de lucht, en grote gebouwmeshes binnen `far` m (naam + doos). */
  function look(eye) {
    lookWait = AGAIN; lookAt.copy(eye); town.length = 0; stats.looks++;
    const pxPerUnit = size / 2; // 90°-vlak: projectie[5] = 1
    const note = (o, named) => {
      if (!o.visible) return;
      if (o.isLight) { town.push(o); return; }
      const ok = named || match(o.name);
      if (!o.material) { for (const c of o.children) note(c, ok); return; }
      if (!ok || o.isPoints || o.isLine || o.isSprite || o.isSkinnedMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.colorWrite === false || m.visible === false || m.transparent) return;
      if (o.frustumCulled !== false && !o.isBatchedMesh) {
        const g = o.geometry, bb = o.isInstancedMesh ? (o.boundingBox ?? (o.computeBoundingBox(), o.boundingBox)) : (g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox));
        if (bb && !bb.isEmpty()) {
          _bb.copy(bb).applyMatrix4(o.matrixWorld);
          const d = _bb.distanceToPoint(eye);
          if (d > far) return;
          _bb.getCenter(_v);
          const r = _bb.min.distanceTo(_bb.max) / 2;
          if (speck(r, _v.distanceTo(eye), pxPerUnit, 2)) return;
        }
      }
      town.push(o);
    };
    const tl = performance.now();
    for (const o of scene.children) note(o, false);
    stats.listed = town.length; stats.lookMs = +(performance.now() - tl).toFixed(2);
    if (globalThis.__probeDebug) globalThis.__probeDebug = town.map((o) => o.name || o.parent?.name || o.type).join(' ');
  }

  function present() {
    shown.length = 0;
    outer: for (const o of town) {
      for (let q = o; q; q = q.parent) { if (!q.visible) continue outer; if (q === scene) { shown.push(o); continue outer; } }
    }
    return shown;
  }

  /**
   * Elk frame na de waterspiegel (src/waterReflection.js). `busy` = de waterspiegel is dit frame al getekend.
   * Rendert hooguit één vlak.
   */
  function update(camera, busy = false) {
    frame++;
    const now = performance.now();
    lookWait -= Math.min(0.1, (now - tLast) / 1000); tLast = now;
    if (!enabled) { CAR_PROBE.uProbeOn.value = 0; return; }
    const face = probeFace(frame, lastFace, done, every, busy);
    if (face < 0) return;
    camera.getWorldPosition(_v);
    if (face === 0 && done > 0 && probeIdle(_v.distanceTo(center), frame - cycleFrame)) { stats.idle++; return; } // stilstaan: oude kubus klopt nog
    if (face === 0 || center.x > 1e8) { center.copy(_v); cycleFrame = frame; } // nieuwe ronde: midden mee met de speler
    if (lookWait <= 0 || lookAt.distanceTo(center) > LEAP) look(center);
    cube.position.copy(center);
    cube.updateMatrixWorld(true);
    const list = present();
    const sm = renderer.shadowMap, smRender = sm.render, prevTarget = renderer.getRenderTarget(), prevFace = renderer.getActiveCubeFace(), prevMip = renderer.getActiveMipmapLevel();
    const autoClear = renderer.autoClear, info = renderer.info, reset = info.autoReset;
    const children = scene.children, mwa = scene.matrixWorldAutoUpdate, obr = scene.onBeforeRender;
    const ca = renderer.getClearAlpha(); renderer.getClearColor(clear);
    const t0 = performance.now();
    try {
      sm.render = () => {};
      scene.children = list; scene.matrixWorldAutoUpdate = false;
      scene.onBeforeRender = NOOP; // cellCull (instances per cel) niet opnieuw voor deze camera: de selectie van het vorige hoofdbeeld blijft
      info.autoReset = false; info.reset();
      renderer.autoClear = true;
      renderer.setClearColor(0x000000, 0); // alpha 0 = niets geraakt → gewone omgevingsmap
      // mipmaps pas na het laatste vlak van een ronde (anders elke keer de hele kubus)
      rt.texture.generateMipmaps = face === 5;
      renderer.setRenderTarget(rt, face);
      const bg = scene.background; scene.background = null;
      try { renderer.render(scene, faces[face]); } finally { scene.background = bg; }
      stats.calls = info.render.calls; stats.triangles = info.render.triangles;
    } finally {
      scene.children = children; scene.matrixWorldAutoUpdate = mwa; scene.onBeforeRender = obr;
      renderer.setClearColor(clear, ca);
      renderer.setRenderTarget(prevTarget, prevFace, prevMip);
      renderer.autoClear = autoClear; info.autoReset = reset;
      sm.render = smRender;
    }
    stats.ms = +(performance.now() - t0).toFixed(2);
    stats.faces++; lastFace = frame; done++;
    if (face === 5) { CAR_PROBE.uProbePos.value.copy(center); CAR_PROBE.uProbeOn.value = 1; }
  }

  return {
    update, stats, renderTarget: rt,
    setEnabled(v) { if (!!v && !enabled) done = 0; enabled = !!v; stats.on = enabled; if (!enabled) CAR_PROBE.uProbeOn.value = 0; }, // weer aan: volle ronde
    dispose() { rt.dispose(); CAR_PROBE.uProbeOn.value = 0; CAR_PROBE.uProbe.value = null; },
  };
}
