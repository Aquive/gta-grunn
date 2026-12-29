// Stadslicht overdag (`?licht=2`, three-kant van lib/townLight.js): hemelafscherming, teruggekaatst zonlicht en
// luchtperspectief voor alle belichte materialen via een ShaderChunk-patch. Lichtopzet naar Volta
// (https://github.com/jcllobet/volta, src/light/town.js + chunks.js), MIT-licentie, Copyright (c) 2026 jcllobet
// (volledige licentietekst in src/lib/townLight.js).
//
// Kosten: hoofdpass +0 draw calls, per beeldpunt 1 texture-read (hemel) + 1 overdag (terugkaatsing). Bakken alleen bij
// het verschuiven van het venster (hoogteraster op de CPU + hemelpass) en bij een zonwissel (zon- en terugkaatspass),
// in plakken van 1/12 per frame in een achterbuffer; daarna wisselen. Zonder `?licht=2` wordt er niets gepatcht.
import * as THREE from 'three';
import {
  parseLicht2, TOWN_LIGHT, townWindow, townNeedsRecentre, rasterHeights, sunMoved, aerialStrength,
  BAKE_VS, SKY_FS, SUN_FS, BOUNCE_FS, COPY_FS, patchTownChunks,
} from './lib/townLight.js';

export const licht2On = typeof location === 'undefined' ? false : parseLicht2(location.search);

const flat = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };

/** Gedeelde uniforms (zelfde objecten in elk materiaal). */
export const TOWN_UNIFORMS = {
  uTownSky: { value: flat() },
  uTownBox: { value: new THREE.Vector4(0, 0, 1 / TOWN_LIGHT.size, TOWN_LIGHT.edge) },
  uTownK: { value: new THREE.Vector4(0, TOWN_LIGHT.bounce, 0, 0) },
  uTownSun: { value: new THREE.Vector3() },
  uTownFar: { value: new THREE.Vector4(0, 0, 0, 0) },
};

let installed = false;
export function installTownLight() {
  if (installed) return; installed = true;
  patchTownChunks(THREE.ShaderChunk);
  const libs = new Set(['lambert', 'phong', 'standard', 'physical', 'toon', 'basic'].map((k) => THREE.ShaderLib[k]?.uniforms).filter(Boolean));
  const U = THREE.UniformsUtils, clone = U.clone;
  U.clone = (u) => { const o = clone(u); if (libs.has(u)) Object.assign(o, TOWN_UNIFORMS); return o; };
}
if (licht2On && typeof window !== 'undefined') installTownLight();

/**
 * @param {{renderer: THREE.WebGLRenderer, scene: THREE.Scene, city: object, groundAt: Function}} o
 */
export function createTownLight({ renderer, scene, city, groundAt = () => 0 }) {
  if (!licht2On) return null;
  const R = TOWN_LIGHT.res, N = TOWN_LIGHT.slices;
  const lin = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const atlas = [new THREE.WebGLRenderTarget(R, R * 2, lin), new THREE.WebGLRenderTarget(R, R * 2, lin)];
  const shade = new THREE.WebGLRenderTarget(R, R, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const hTex = new THREE.DataTexture(new Uint8Array(R * R * 4), R, R); hTex.minFilter = hTex.magFilter = THREE.NearestFilter;
  let front = 0;
  const base = { tH: { value: hTex }, uRes: { value: R }, uOff: { value: 0 }, uSize: { value: TOWN_LIGHT.size } };
  const sunU = { value: new THREE.Vector4(0, 1, 0, 0) };
  const mk = (fs, extra = {}) => new THREE.ShaderMaterial({ vertexShader: BAKE_VS, fragmentShader: fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { ...base, ...extra } });
  const mSky = mk(SKY_FS), mSun = mk(SUN_FS, { sun: sunU }), mBounce = mk(BOUNCE_FS, { sun: sunU, tS: { value: shade.texture } });
  const mCopy = new THREE.ShaderMaterial({ vertexShader: BAKE_VS, fragmentShader: COPY_FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { tA: { value: null }, uSz: { value: new THREE.Vector2(R, R * 2) } } });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri, mSky); quad.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sun = scene.children.find((o) => o.isDirectionalLight) ?? null;
  const stats = { bakes: 0, sunBakes: 0, rasterMs: 0, sliceMs: 0, maxSliceMs: 0, filled: 0, job: null, first: {} };

  /** Eén pass in rijen [y0, y1) van doel `to` (regio-offset `off`). */
  function pass(mat, to, off, y0, y1) {
    const t0 = performance.now();
    quad.material = mat; if (mat.uniforms.uOff) mat.uniforms.uOff.value = off;
    const old = renderer.getRenderTarget(), auto = renderer.autoClear, xr = renderer.xr?.enabled;
    if (renderer.xr) renderer.xr.enabled = false;
    renderer.autoClear = false;
    const sm = renderer.shadowMap, smA = sm.autoUpdate, smN = sm.needsUpdate; sm.autoUpdate = false; sm.needsUpdate = false; // de schaduwcache niet storen
    to.viewport.set(0, 0, to.width, to.height); to.scissor.set(0, off + y0, to.width, y1 - y0); to.scissorTest = true;
    renderer.setRenderTarget(to); renderer.render(sc, cam); sm.autoUpdate = smA; sm.needsUpdate = smN;
    renderer.setRenderTarget(old); renderer.autoClear = auto; if (renderer.xr) renderer.xr.enabled = xr;
    const ms = performance.now() - t0; stats.sliceMs = ms; stats.maxSliceMs = Math.max(stats.maxSliceMs, ms);
    const nm = mat === mSky ? 'sky' : mat === mSun ? 'sun' : mat === mBounce ? 'bounce' : 'copy'; if (!(nm in stats.first)) stats.first[nm] = Math.round(ms);
  }
  const rows = (k) => [Math.floor(R * k / N), Math.floor(R * (k + 1) / N)];

  let win = null, backWin = null, gRef = 0, sunDir = null, sunBaked = null, job = null, ready = false;

  function readSun() {
    if (!sun) return null;
    const d = new THREE.Vector3().subVectors(sun.position, sun.target.position);
    if (d.lengthSq() < 1e-9) return null;
    return d.normalize();
  }
  function setSunUniform(d) {
    const l = Math.hypot(d.x, d.z) || 1;
    sunU.value.set(d.x / l, d.y, d.z / l, d.y > 0.01 ? d.y / l : 1e3); // w = tan(hoogte) (zon onder de horizon: alles schaduw)
  }

  /** Taak: (verschuiving → raster + hemel) of (alleen zon → hemel kopiëren), daarna zon + terugkaatsing, dan wisselen. */
  function* work(newWin, d) {
    const back = 1 - front, to = atlas[back];
    if (newWin) {
      const t0 = performance.now();
      const { data, filled } = rasterHeights(city.buildings ?? [], newWin);
      hTex.image.data.set(data); hTex.needsUpdate = true; stats.filled = filled; stats.rasterMs = performance.now() - t0;
      yield;
      for (let k = 0; k < N; k++) { const [a, b] = rows(k); pass(mSky, to, 0, a, b); yield; }
      stats.bakes++;
    } else {
      mCopy.uniforms.tA.value = atlas[front].texture; pass(mCopy, to, 0, 0, R); yield;
    }
    setSunUniform(d);
    for (let k = 0; k < N / 2; k++) { const [a, b] = [Math.floor(R * k * 2 / N), Math.floor(R * (k + 1) * 2 / N)]; pass(mSun, shade, 0, a, b); yield; }
    for (let k = 0; k < N; k++) { const [a, b] = rows(k); pass(mBounce, to, R, a, b); yield; }
    stats.sunBakes++;
    // wisselen
    front = back; sunBaked = d.clone();
    if (newWin) { win = newWin; gRef = groundAt(win.minX + win.size / 2, win.minZ + win.size / 2) || 0; }
    TOWN_UNIFORMS.uTownSky.value = atlas[front].texture;
    TOWN_UNIFORMS.uTownBox.value.set(win.minX, win.minZ, 1 / win.size, TOWN_LIGHT.edge);
    ready = true;
  }

  const fogCol = new THREE.Color();
  const api = {
    stats,
    /** Per frame: hooguit één plak bakken; uniforms van zon en lucht bijwerken (geen hercompilatie). */
    update(pos, mode) {
      const d = readSun();
      if (!job) {
        const moveIt = townNeedsRecentre(win, pos.x, pos.z), sunIt = d && ready && sunMoved(sunBaked, d);
        if ((moveIt || sunIt) && d) { backWin = moveIt ? townWindow(pos.x, pos.z) : null; job = work(backWin, d); stats.job = moveIt ? 'venster' : 'zon'; }
      }
      if (job) {
        // eerste keer: alles in één frame (laden), daarna één plak per frame
        if (!ready) { while (!job.next().done); job = null; stats.job = null; }
        else if (job.next().done) { job = null; stats.job = null; }
      }
      TOWN_UNIFORMS.uTownK.value.set(ready ? 1 : 0, TOWN_LIGHT.bounce, gRef, 0);
      if (sun && d && d.y > 0) {
        const k = sun.intensity * (sun.shadow?.intensity ?? 1);
        TOWN_UNIFORMS.uTownSun.value.set(sun.color.r * k, sun.color.g * k, sun.color.b * k);
      } else TOWN_UNIFORMS.uTownSun.value.set(0, 0, 0);
      const f = scene.fog;
      if (f?.color) {
        const [tr, tg, tb] = TOWN_LIGHT.farTint;
        fogCol.copy(f.color);
        const l0 = fogCol.r * 0.2126 + fogCol.g * 0.7152 + fogCol.b * 0.0722, l1 = fogCol.r * tr * 0.2126 + fogCol.g * tg * 0.7152 + fogCol.b * tb * 0.0722 || 1;
        const s = l0 / l1, k = aerialStrength(Math.max(0, Math.min(1, mode?.head ?? 0)), scene.userData.rain ?? 0);
        TOWN_UNIFORMS.uTownFar.value.set(fogCol.r * tr * s, fogCol.g * tg * s, fogCol.b * tb * s, k);
      }
    },
    /** Debug: hemelwaarden [upLo, sideLo, upHi, sideHi] en terugkaatsing [r, g, b] op (x, z). */
    sample(x, z) {
      if (!win) return null;
      const i = Math.floor((x - win.minX) / win.texel), j = Math.floor((z - win.minZ) / win.texel), a = new Uint8Array(4), b = new Uint8Array(4);
      renderer.readRenderTargetPixels(atlas[front], i, j, 1, 1, a); renderer.readRenderTargetPixels(atlas[front], i, R + j, 1, 1, b);
      return { sky: [...a].map((v) => +(v / 255).toFixed(3)), bounce: [...b].slice(0, 3).map((v) => +((v / 255) ** 2).toFixed(3)) };
    },
    /** Aan/uit voor A/B-metingen zonder hercompilatie (window.__licht2.enabled = false). */
    set enabled(v) { api._off = !v; TOWN_UNIFORMS.uTownFar.value.w = v ? TOWN_UNIFORMS.uTownFar.value.w : 0; },
    get win() { return win; },
  };
  const upd = api.update;
  api.update = (pos, mode) => { if (api._off) { TOWN_UNIFORMS.uTownK.value.x = 0; TOWN_UNIFORMS.uTownFar.value.w = 0; return; } upd(pos, mode); };
  if (typeof window !== 'undefined') window.__licht2 = api;
  return api;
}
