// Stadslichtkaart (three-kant van lib/cityLight.js; idee naar Grunn op scheuvels look/src/city-light.ts, MIT,
// Copyright (c) 2026 Luuk-Ros and contributors). Eén half-float-kaart van 768 × 768 m rond de camera met alle lantaarns,
// gevel-/overspanningslampen en etalages; elk belicht materiaal (Lambert/Phong/Standard/Physical/Toon) leest hem met
// één texture-lookup per beeldpunt en telt één gewogen lamp mee via RE_Direct. Geen puntlampen, +0 draw calls in de
// hoofdpass (de bake = 1 draw call, alleen bij het verschuiven van het venster of een omgereden lantaarn).
// `?licht=0` = uit (geen shaderpatch). Moet vóór de eerste shadercompilatie geïmporteerd zijn (main.js, na snow.js).
import * as THREE from 'three';
import { parseLicht, CITY_LIGHT, citySources, windowAt, needsRecentre, sourcesIn, shopLevel, BAKE_VS, BAKE_FS, patchCityLightChunks } from './lib/cityLight.js';
import { shopOpenTexture } from './shopHours.js';

const black = () => { const t = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; return t; };

/** Gedeelde uniforms (zelfde objecten in elk materiaal: aan/uit en sterkte zonder hercompileren). */
export const CITY_LIGHT_UNIFORMS = {
  uCityLight: { value: black() },
  uCityBox: { value: new THREE.Vector4(0, 0, 1 / CITY_LIGHT.size, CITY_LIGHT.edge) },
  uCityLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
};

export const lichtOn = typeof location === 'undefined' ? false : parseLicht(location.search);

let installed = false;
/** ShaderChunks patchen en de uniforms aan elk ShaderLib-materiaal hangen (via UniformsUtils.clone in WebGLPrograms). */
export function installCityLight() {
  if (installed) return; installed = true;
  patchCityLightChunks(THREE.ShaderChunk);
  const libs = new Set(['lambert', 'phong', 'standard', 'physical', 'toon'].map((k) => THREE.ShaderLib[k]?.uniforms).filter(Boolean));
  const U = THREE.UniformsUtils, clone = U.clone;
  U.clone = (u) => { const o = clone(u); if (libs.has(u)) Object.assign(o, CITY_LIGHT_UNIFORMS); return o; };
}
if (lichtOn && typeof window !== 'undefined') installCityLight();

/**
 * @param {{renderer: THREE.WebGLRenderer, city: object, lampSites?: object[], groundAt: Function}} o
 * @returns {{update(pos: {x:number,z:number}, mode: object): void, breakLamp(i:number): void, reset(): void, stats: object}|null}
 */
export function createCityLight({ renderer, city, lampSites = [], groundAt }) {
  if (!lichtOn) return null;
  const t0 = performance.now();
  const sources = citySources({ lamps: lampSites, props: city.props ?? [], pois: city.pois ?? [], buildings: city.buildings ?? [], roads: city.roads ?? [], groundAt });
  for (const s of sources) { s.base = s.power; s.level = 1; s.broken = false; }
  const shops = sources.filter((s) => s.kind === 'shop');
  let lampCount = lampSites.length;
  /** Later binnengekomen lantaarns (lampSites groeit, bv. tegelstreaming): alsnog als bron opnemen. */
  function addNewLamps() {
    if (lampSites.length <= lampCount) return false;
    const extra = citySources({ lamps: lampSites.slice(lampCount), groundAt });
    for (const s of extra) { s.lamp += lampCount; s.base = s.power; s.level = 1; s.broken = false; sources.push(s); }
    lampCount = lampSites.length; stats.sources = sources.length; stats.lateLamps = (stats.lateLamps ?? 0) + extra.length;
    return true;
  }
  /** Etalages volgen de openingstijden (shopHours.js) of de klok; true als er iets veranderde. */
  function updateShops(hours) {
    const openData = shopOpenTexture.image?.data ?? null;
    let changed = false, open = 0;
    for (const s of shops) { const l = shopLevel(s, { openData, hours }); if (l !== s.level) { s.level = l; changed = true; } if (l === 1) open++; }
    stats.shopsOpen = open;
    return changed;
  }
  const refresh = () => { for (const s of sources) s.power = s.broken ? 0 : s.base * s.level; };
  const res = CITY_LIGHT.res;
  const target = new THREE.WebGLRenderTarget(res, res, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const box = new THREE.Vector4();
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { uBox: { value: box } }, vertexShader: BAKE_VS, fragmentShader: BAKE_FS,
    side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('corner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  let cap = 0, atA = null, howA = null;
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
  const scene = new THREE.Scene(); scene.add(mesh);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); // wordt niet gebruikt (clip uit de vertexshader), maar depth.js wil een echte projectie
  let win = null, dirty = true, tick = 0;
  const stats = { sources: sources.length, shops: shops.length, bakes: 0, inWindow: 0, ms: 0, buildMs: Math.round(performance.now() - t0) };

  function bake() {
    const t0 = performance.now();
    const list = sourcesIn(sources, win);
    if (list.length > cap) {
      cap = Math.max(256, list.length * 1.5 | 0);
      atA = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); howA = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
      geo.setAttribute('at', atA); geo.setAttribute('how', howA);
    }
    list.forEach((s, i) => { atA.array.set([s.x, s.y, s.z], i * 3); howA.array.set([s.power, s.reach], i * 2); });
    atA.needsUpdate = true; howA.needsUpdate = true; geo.instanceCount = list.length;
    box.set(win.minX, win.minZ, 1 / win.size, 1 / win.size);
    const old = renderer.getRenderTarget(), auto = renderer.autoClear, col = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    const xr = renderer.xr?.enabled; if (renderer.xr) renderer.xr.enabled = false;
    renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
    if (list.length) renderer.render(scene, cam); else renderer.clear(true, false, false);
    renderer.setRenderTarget(old); renderer.autoClear = auto; renderer.setClearColor(col, alpha); if (renderer.xr) renderer.xr.enabled = xr;
    const U = CITY_LIGHT_UNIFORMS;
    U.uCityLight.value = target.texture;
    U.uCityBox.value.set(win.minX, win.minZ, 1 / win.size, CITY_LIGHT.edge);
    stats.bakes++; stats.inWindow = list.length; stats.ms = performance.now() - t0; stats.minX = win.minX; stats.minZ = win.minZ;
    dirty = false;
  }

  const api = {
    stats,
    /** Per frame: venster volgen (bake alleen bij verschuiven/omrijden), sterkte uit de dagcyclus (m.head 0..1). */
    update(pos, mode, hours) {
      if (needsRecentre(win, pos.x, pos.z)) { win = windowAt(pos.x, pos.z); dirty = true; addNewLamps(); }
      if (tick++ % 30 === 0 && updateShops(Number.isFinite(hours) ? hours : 20)) { refresh(); dirty = true; } // ~2× per s: openingstijden/klok (goedkoop, bake alleen bij verandering)
      const k = Math.max(0, Math.min(1, mode?.head ?? 0));
      const [r, g, b] = CITY_LIGHT.colour, s = CITY_LIGHT.gain * k;
      CITY_LIGHT_UNIFORMS.uCityLamp.value.set(r * s, g * s, b * s, k > 0.01 ? 1 : 0);
      if (dirty && k > 0.01) bake(); // overdag niet bakken (pas bij de eerste schemering)
    },
    /** Omgereden lantaarn (props.lamps.breakLamp): zijn licht gaat uit. */
    breakLamp(i) { for (const s of sources) if (s.lamp === i) { s.broken = true; s.power = 0; } dirty = true; },
    reset() { for (const s of sources) s.broken = false; refresh(); dirty = true; },
  };
  if (typeof window !== 'undefined') window.__licht = api;
  /** Debug: kaartwaarde [R, G, B, A] op wereldpunt (x, z) (leest de GPU terug; alleen voor tests/console). */
  api.sample = (x, z) => {
    if (!win) return null;
    const px = Math.floor((x - win.minX) / win.texel), pz = Math.floor((z - win.minZ) / win.texel), out = new Uint16Array(4);
    renderer.readRenderTargetPixels(target, px, pz, 1, 1, out);
    return [...out].map((v) => THREE.DataUtils.fromHalfFloat(v));
  };
  api.lampSitesNow = () => lampSites.length; // debug: groeit de lantaarnlijst na het laden? (zie addNewLamps)
  api.near = (x, z, r = 20) => sources.filter((s) => Math.hypot(s.x - x, s.z - z) < r);
  return api;
}
