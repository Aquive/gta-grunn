// PBR-grond (`?grond=2`, standaard uit): CC0-fotoscans (Poly Haven, scripts/fetch-ground-pbr.mjs) met normal map,
// occlusie, ruwheid en hoogte voor keper, baksteen, tegels, asfalt en kinderkopjes, in de bestaande reliëfshader van de
// bestrating (groundPaving.js). Hetzelfde materiaal, dezelfde mesh: geen extra draw call. Twee DataArrayTextures
// (kleur+hoogte, normaal+occlusie+ruwheid; 1024², mipmaps, anisotroop 8) = twee extra textuureenheden.
// Tot de scans binnen zijn (tijdens het laadscherm) zijn die typen effen getint (1×1-plaatshouder): de procedurele
// texturen van die typen worden niet meer gesampled, anders past de shader niet in 16 textuureenheden. De vertextint blijft de kleurcorrectie:
// de scan wordt eerst naar het gemiddelde van de procedurele textuur gebracht (lib/groundPbr.js pbrRatio).
// Opzet naar Volta (https://github.com/jcllobet/volta, MIT, © 2026 jcllobet): CC0-scans als colour/normal/orm-webp.
import * as THREE from 'three';
import { PBR_SCANS, PBR_LAYERS, pbrRatio, meanLinearRgba } from './lib/groundPbr.js';
import { packScans, PBR_SIZE } from './groundPbrPack.js';
import { pavingTextures } from './materials.js';
import { patchPavingFragment, scanUniformArrays } from './lib/groundPbrShader.js';

/** `?grond=2`: PBR-scans op de bestrating. */
export const GROND_PBR = typeof location !== 'undefined' && new URLSearchParams(location.search).get('grond') === '2';

const toSrgb8 = (c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
/** 1×1-plaatshouders per laag tot de scans er zijn: kleur = scangemiddelde (hoogte 0,5), vlakke normaal. */
const placeholder = (kind) => {
  const L = PBR_LAYERS.length, d = new Uint8Array(4 * L);
  PBR_LAYERS.forEach((n, l) => d.set(kind === 'col' ? [...PBR_SCANS[n].mean.map(toSrgb8), 128] : [128, 128, 255, 220], 4 * l));
  const t = new THREE.DataArrayTexture(d, 1, 1, L);
  if (kind === 'col') t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

/** Scans inpakken in een worker (OffscreenCanvas); zonder worker of bij een fout op de hoofddraad. */
function packed() {
  const base = document.baseURI;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return packScans(base);
  return new Promise((resolve, reject) => {
    let w;
    try { w = new Worker(new URL('./groundPbrWorker.js', import.meta.url), { type: 'module' }); } catch { packScans(base).then(resolve, reject); return; }
    w.onmessage = (e) => { w.terminate(); if (e.data.error) packScans(base).then(resolve, reject); else resolve(e.data); };
    w.onerror = () => { w.terminate(); packScans(base).then(resolve, reject); };
    w.postMessage({ base });
  });
}

/** Laadt alle scans als twee DataArrayTextures: col (sRGB kleur + hoogte), nrm (normaal, occlusie, ruwheid). */
async function loadScans() {
  const L = PBR_LAYERS.length, SIZE = PBR_SIZE;
  const { col, nrm } = await packed();
  const mk = (data, colorSpace) => {
    const t = new THREE.DataArrayTexture(data, SIZE, SIZE, L);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8; // three begrenst op renderer.capabilities.getMaxAnisotropy()
    t.colorSpace = colorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { col: mk(col, THREE.SRGBColorSpace), nrm: mk(nrm, THREE.NoColorSpace) };
}

const patched = new WeakSet();
/** Procedurele textuur (materials.js pavingTextures) waarvan elke laag de lichtheid en kleur overneemt. */
const PROC_TEX = { keper: 'keper', baksteen: 'baksteen', tegel: 'tegel', asfalt: 'korrel', cobble: 'koppen' };

/**
 * Zet de PBR-scans op het (gedeelde) bestratingsmateriaal `mat` (groundPaving.js reliefPavingMaterial). De kleurfactor
 * per laag brengt de scan op het echte gemiddelde (met voegen) van de procedurele textuur van dat type, zodat de
 * vertextint dezelfde kleuren en lichtheid geeft.
 */
export function applyGroundPbr(mat) {
  if (patched.has(mat)) return mat;
  patched.add(mat);
  const tex = pavingTextures();
  const ratios = Object.fromEntries(PBR_LAYERS.map((n) => [n, pbrRatio(PBR_SCANS[n].mean, meanLinearRgba(tex[PROC_TEX[n]].image.data, 7))]));
  const { xf, ratio } = scanUniformArrays(ratios);
  const uniforms = {
    uScanCol: { value: placeholder('col') }, uScanNrm: { value: placeholder('nrm') }, uScanBump: { value: 1 },
    uScanXf: { value: xf.map((v) => new THREE.Vector4(...v)) },
    uScanRatio: { value: ratio.map((v) => new THREE.Vector3(...v)) },
  };
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    base.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = patchPavingFragment(shader.fragmentShader);
  };
  const key = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => `${key()}-pbr1`;
  mat.userData.groundPbr = uniforms;
  const t0 = performance.now();
  const stats = (globalThis.__groundPbr = { loaded: false, ms: 0, layers: PBR_LAYERS });
  loadScans().then(({ col, nrm }) => {
    uniforms.uScanCol.value.dispose(); uniforms.uScanNrm.value.dispose();
    uniforms.uScanCol.value = col; uniforms.uScanNrm.value = nrm;
    stats.loaded = true; stats.ms = Math.round(performance.now() - t0);
  }, (e) => console.warn('grond=2: scans niet geladen, procedureel blijft', e));
  return mat;
}
