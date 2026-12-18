// Gedeelde reclame-atlas (three.js-kant, §13.1/§13.2 van docs/gta-grunn-reclame-en-uitingen-systeem.md).
// Alle reclameobjecten (abri, reclamezuil, verkiezingsbord, billboard, lantaarnposter) melden hun postervlakken hier aan
// als "bron" (`addSource`). `build(scene, date)` voegt alle vlakken per atlasgroep (lib/adAtlas.js `ATLAS_GROUPS`:
// staand/breed) samen tot één mesh met één materiaal (`reclame-posters`, `reclame-billboards`) en haalt de losse
// postermeshes van de objecten weg. Daarna: campaigns.json één keer laden, elk asset één keer tekenen/laden in zijn
// atlas, per bron kiezen (`pick`, met speldatum) en de UV's zetten.
//
// Per vertex (attribuut `adCtl` = verlicht, ruwheid, wegvalafstand, zichtbaar; `adPos` = midden van het vlak in xz):
// - verlicht 's nachts (emissive × verlicht; abri/zuil/billboard ja, verkiezingsbord/lantaarn nee),
// - ruwheid per bron (uiterlijk gelijk aan de oude losse materialen),
// - wegvallen voorbij een afstand tot de camera (lantaarnposters 70 m), in de vertex-shader: geen CPU-werk per frame,
// - zichtbaar aan/uit per vlak (verkiezingsborden op de speldatum, omgereden lantaarns) zonder de atlas te herbouwen.
import * as THREE from 'three';
import { packAtlas, fitRect, atlasGroupOf, FORMATS } from './lib/adAtlas.js';
import { createCampaignRegistry, dayKey } from './lib/campaigns.js';
import { attachAdsDebug } from './lib/adsDebug.js';
import { createAreaIndex } from './lib/adAreas.js';
import { mixStats, mixKey } from './lib/adMix.js';
import { hasMultiDraw } from './instancedBatch.js';
import { WIND_GAIN } from './wind.js';

const BG = '#202326';
export const AD_MESH_NAMES = Object.freeze({ portrait: 'reclame-posters', wide: 'reclame-billboards', frames: 'reclame-frames' });
const GROUPS = ['portrait', 'wide'];
const AD_TIME = { value: 0 }; // seconden, voor de wapper-animatie (attribuut `adWave`)

/** Vertex-shader: vlak verbergen (buiten het beeld) als het uit staat of verder dan zijn wegvalafstand is. */
function patchMaterial(m, standard) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.adTime = AD_TIME;
    sh.uniforms.adGust = WIND_GAIN; // vlaggen en spandoeken wapperen sterker bij meer wind (wind.js; 1 = oud gedrag)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 adCtl;\nattribute vec2 adPos;\nattribute vec2 adWave;\nuniform float adTime;\nuniform float adGust;\nvarying vec2 vAd;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
	if (adWave.y > 0.0) { float ph = adTime * 4.0 - adWave.x * 5.0 + adPos.x * 0.9 + adPos.y * 0.7; transformed += normal * (sin(ph) + 0.35 * sin(ph * 2.3 + 1.7)) * adWave.x * adWave.y * adGust; }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
	vAd = adCtl.xy;
	if (adCtl.w < 0.5 || (adCtl.z > 0.0 && distance(adPos, cameraPosition.xz) > adCtl.z)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vAd;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vAd.x;');
    if (standard) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = vAd.y;');
  };
  m.customProgramCacheKey = () => `adAtlas-wave-${standard ? 'std' : 'lambert'}-gust`;
  return m;
}

/** Staand: zoals de abri-vitrine (Standard, donker tot de atlas er is). Breed: zoals de billboards (Lambert, dubbelzijdig). */
function makeMaterial(group) {
  const m = group === 'wide'
    ? new THREE.MeshLambertMaterial({ color: BG, vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    : new THREE.MeshStandardMaterial({ color: BG, vertexColors: true, roughness: 0.32, metalness: 0, emissive: '#000000', emissiveIntensity: 0 });
  m.userData.adGroup = group;
  return patchMaterial(m, group !== 'wide');
}

/** Constructies (frames): Standard met vertexkleuren, ruwheid/metaal per vertex (attribuut `adRM`) zoals de oude losse materialen. */
function makeFrameMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.45 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 adRM;\nvarying vec2 vRM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRM = adRM;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRM;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = vRM.y;');
  };
  m.customProgramCacheKey = () => 'adFrames';
  return m;
}

/** Framegeometrie voor de BatchedMesh: zonder index, alleen position/normal/color + adRM (alle delen gelijk). */
function frameGeometry(f) {
  const g = f.geometry.index ? f.geometry.toNonIndexed() : f.geometry.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const rm = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { rm[i * 2] = f.rough; rm[i * 2 + 1] = f.metal; }
  g.setAttribute('adRM', new THREE.BufferAttribute(rm, 2));
  return g;
}

const imageCache = new Map();
function defaultLoadImage(path) {
  if (!imageCache.has(path)) {
    imageCache.set(path, new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => { console.warn(`reclame: ${path} niet geladen`); ok(null); };
      im.src = path.split('/').map(encodeURIComponent).join('/');
    }));
  }
  return imageCache.get(path);
}
const defaultFetch = () => fetch('campaigns.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);

/**
 * @param {{fetchJson?: () => Promise<any>, loadImage?: (path: string) => Promise<any>, dom?: boolean, createCanvas?: () => object}} [opts]
 *   dom = campagnes laden en atlas tekenen (standaard alleen in de browser)
 */
export function createAdAtlas({ fetchJson = defaultFetch, loadImage = defaultLoadImage, dom = typeof document !== 'undefined', createCanvas = () => document.createElement('canvas'), multiDraw = null } = {}) {
  const materials = { portrait: makeMaterial('portrait'), wide: makeMaterial('wide') };
  if (!dom) for (const m of Object.values(materials)) m.color.set('#7a5aa8'); // tests: herkenbare effen kleur
  const sources = [], registries = new Set(), surfaceOwner = new Map(), surfaceQuad = new Map(), changeListeners = [];
  const meshes = {}, layouts = {};
  const frameSources = [];
  let frames = null, framesDirty = true;
  let date = null, built = false, ready = Promise.resolve();
  let areas = createAreaIndex(); // zonder wegen: alleen binnenstad/pleinen; main.js zet de echte via setAreas(city)

  /**
   * Meld postervlakken aan. Geometrie in wereldcoördinaten, 4 vertices per vlak (`quads[i].start`), met index, normal
   * en uv (0/1 per hoek; optioneel `color`). Werkt vóór en na `build` (na build: alleen zichtbaarheid/keuze).
   * @param {object} spec
   *   name, format (FORMATS), style (tekenstijl, sleutel in de atlas), draw(g, rect, asset) = placeholder tekenen,
   *   geo, quads [{start, surfaceId?, extra?}], surfaces (SurfaceRegistry van het object),
   *   pick(registry, {date, filter, areas}) → asset|null per vlak (zelfde volgorde als quads); `areas` = gebiedsindex
   *   (lib/adAreas.js: areasAt/streetAt) voor de verdeler (lib/adMix.js),
   *   tint?(i, asset) → kleur (hex) of null = wit: vermenigvuldigt de textuur van vlak i (winkel-eigen uitingen, lib/shopAds.js),
   *   registry?(json) (eigen register, bv. met placeholders aangevuld), fallback?() (register als er niets bruikbaars is),
   *   imagesOnly? (alleen geladen afbeeldingen, placeholders pas via fallback), scale {image, placeholder} (× FORMATS-slot),
   *   fit ('cover'|'contain'|'stretch'), bg (achtergrond rond 'contain'), lit (0..1), rough, fade (m, 0 = nooit),
   *   wave (m, amplitude van de wapper-animatie; quads[i].wave = gewicht per hoekpunt 0..1, quads[i].waveAmp = eigen amplitude, quads[i].nv = aantal hoekpunten, standaard 4),
   visible (begin), extras {key: {aspect?, slotW?, draw(g, rect), asset?}} (vaste vlakken, bv. dienstregeling)
   */
  function addSource(spec) {
    const uv = spec.geo.attributes.uv;
    const src = {
      lit: 0, rough: 0.45, fade: 0, wave: 0, fit: 'contain', scale: { image: 1, placeholder: 0.75 }, extras: {}, ...spec,
      group: atlasGroupOf(spec.format), reg: null, entries: [], slotOf: new Map(), slotKey: null,
    };
    if (!src.group) throw new Error(`reclame: onbekend formaat ${spec.format}`);
    src.quads = spec.quads.map((q) => { const nv = q.nv ?? 4; return { ...q, nv, uv0: Array.from({ length: nv * 2 }, (_, k) => (k & 1 ? uv.getY(q.start + (k >> 1)) : uv.getX(q.start + (k >> 1)))), m: -1 }; });
    src.vis = new Uint8Array(src.quads.length).fill(spec.visible === false ? 0 : 1);
    if (spec.surfaces) {
      registries.add(spec.surfaces);
      for (const q of src.quads) if (q.surfaceId) surfaceOwner.set(q.surfaceId, spec.surfaces);
    }
    src.quads.forEach((q, i) => { if (q.surfaceId) surfaceQuad.set(q.surfaceId, [src, i]); });
    sources.push(src);
    const handle = {
      name: src.name,
      /** Alle vlakken van deze bron aan/uit (bv. verkiezingsborden buiten de verkiezingsweken). */
      setVisible(on) { src.vis.fill(on ? 1 : 0); writeCtl(src); },
      /** Eén vlak aan/uit (index in quads). */
      setQuadVisible(i, on) { if (src.vis[i] !== (on ? 1 : 0)) { src.vis[i] = on ? 1 : 0; writeCtl(src); } },
      isVisible: (i) => !!src.vis[i],
    };
    src.handle = handle;
    return handle;
  }

  /**
   * Meld constructies (frames) aan: één geometrie (lokaal) met een matrix per exemplaar. Bij `build` (met WEBGL_multi_draw)
   * komen alle frames in één BatchedMesh `reclame-frames` (1 draw call + 1 schaduw, culling per exemplaar) en verdwijnt
   * de losse InstancedMesh van het object; zonder multi_draw blijft die staan (cel-culling zoals voorheen).
   * @param {{name: string, geometry: THREE.BufferGeometry, matrices: THREE.Matrix4[], colors?: THREE.Color[], rough?: number,
   *   metal?: number, fade?: number, visible?: boolean}} spec  fade = voorbij deze afstand (m, xz) weg, 0 = nooit
   */
  function addFrames(spec) {
    const f = { rough: 0.5, metal: 0.4, fade: 0, colors: null, ...spec, ids: null, shown: null };
    f.vis = new Uint8Array(spec.matrices.length).fill(spec.visible === false ? 0 : 1);
    if (f.matrices.length) frameSources.push(f);
    return {
      name: f.name,
      setVisible(on) { f.vis.fill(on ? 1 : 0); syncFrames(); },
      setInstanceVisible(i, on) { f.vis[i] = on ? 1 : 0; syncFrames(); },
      /** Matrix van exemplaar i (omrijden: kantelen, instanceFall.js); ook vóór build. */
      getMatrixAt(i, m) { return m.copy(f.matrices[i]); },
      setMatrixAt(i, m) { f.matrices[i].copy(m); if (frames && f.ids) frames.setMatrixAt(f.ids[i], m); },
      userData: {},
      get batched() { return !!frames; },
    };
  }

  function syncFrames(cam = null) {
    framesDirty = true;
    if (!frames) return;
    for (const f of frameSources) f.ids.forEach((id, i) => {
      let want = !!f.vis[i];
      if (want && f.fade && cam) { const m = f.matrices[i].elements; want = Math.hypot(m[12] - cam[0], m[14] - cam[1]) <= f.fade; }
      else if (want && f.fade && !cam) want = f.shown[i]; // zonder camera: afstandsstand houden
      if (f.shown[i] !== want) { f.shown[i] = want; frames.setVisibleAt(id, want); }
    });
  }

  function buildFrames(scene, stage) {
    if (!frameSources.length || !(multiDraw ?? hasMultiDraw())) return;
    const geos = frameSources.map(frameGeometry);
    const nInst = frameSources.reduce((a, f) => a + f.matrices.length, 0);
    const nVert = geos.reduce((a, g) => a + g.attributes.position.count, 0);
    const bm = new THREE.BatchedMesh(nInst, nVert, 0, makeFrameMaterial());
    const white = new THREE.Color(1, 1, 1);
    frameSources.forEach((f, k) => {
      const gid = bm.addGeometry(geos[k]);
      f.shown = new Array(f.matrices.length).fill(true);
      f.ids = f.matrices.map((m, i) => {
        const id = bm.addInstance(gid);
        bm.setMatrixAt(id, m);
        bm.setColorAt(id, f.colors?.[i] ?? white);
        return id;
      });
      stage.add(f.geometry);
    });
    bm.name = AD_MESH_NAMES.frames;
    bm.castShadow = true;
    bm.sortObjects = false; // ondoorzichtig: volgorde om het even
    bm.frustumCulled = false; // culling per exemplaar (perObjectFrustumCulled)
    bm.userData.lifted = bm.userData.noLift = true; // staan al op surfaceY
    let last = null;
    bm.onBeforeRender = function (renderer, sc, camera, ...rest) {
      if (sc && camera) { // hoofdcamera (schaduwpassen geven geen scène mee): afstandswegval bijwerken na ≥ 3 m
        const e = camera.matrixWorld.elements, c = [e[12], e[14]];
        if (framesDirty || !last || Math.abs(c[0] - last[0]) + Math.abs(c[1] - last[1]) > 3) { last = c; framesDirty = false; syncFrames(c); framesDirty = false; }
      }
      return THREE.BatchedMesh.prototype.onBeforeRender.call(this, renderer, sc, camera, ...rest);
    };
    frames = bm;
    syncFrames(null);
    for (const f of frameSources) if (f.fade) f.ids.forEach((id, i) => { f.shown[i] = false; bm.setVisibleAt(id, false); }); // tot de eerste frame
    framesDirty = true;
    scene?.add(bm);
  }

  function writeCtl(src) {
    const mesh = meshes[src.group];
    if (!mesh || !built) return;
    const a = mesh.geometry.attributes.adCtl;
    src.quads.forEach((q, i) => { for (let j = 0; j < q.nv; j++) a.array[(q.m + j) * 4 + 3] = src.vis[i]; });
    a.needsUpdate = true;
  }

  /** Eén mesh per atlasgroep uit alle aangemelde vlakken; losse postermeshes van de objecten verdwijnen uit de scène. */
  function build(scene, d = null) {
    date = d;
    const stage = new Set();
    for (const group of GROUPS) {
      const list = sources.filter((s) => s.group === group);
      const nq = list.reduce((a, s) => a + s.quads.length, 0);
      if (!nq) continue;
      const nvTotal = list.reduce((a, s) => a + s.quads.reduce((b, q) => b + q.nv, 0), 0); // vlakken met meer dan 4 hoekpunten (strook, `nv`)
      const pos = new Float32Array(nvTotal * 3), nor = new Float32Array(nvTotal * 3), uvs = new Float32Array(nvTotal * 2);
      const col = new Float32Array(nvTotal * 3).fill(1), ctl = new Float32Array(nvTotal * 4), cp = new Float32Array(nvTotal * 2), wav = new Float32Array(nvTotal * 2);
      const index = [];
      let v = 0;
      for (const src of list) {
        const g = src.geo, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index;
        if (!I) throw new Error(`reclame: ${src.name} heeft geen index`);
        stage.add(g);
        const quadOf = new Int32Array(P.count).fill(-1);
        src.quads.forEach((q, i) => {
          q.m = v;
          let cx = 0, cz = 0;
          for (let j = 0; j < q.nv; j++) {
            const s = q.start + j, t = v + j;
            quadOf[s] = i;
            pos[t * 3] = P.getX(s); pos[t * 3 + 1] = P.getY(s); pos[t * 3 + 2] = P.getZ(s);
            if (N) { nor[t * 3] = N.getX(s); nor[t * 3 + 1] = N.getY(s); nor[t * 3 + 2] = N.getZ(s); }
            if (C) { col[t * 3] = C.getX(s); col[t * 3 + 1] = C.getY(s); col[t * 3 + 2] = C.getZ(s); }
            uvs[t * 2] = q.uv0[j * 2]; uvs[t * 2 + 1] = q.uv0[j * 2 + 1];
            ctl.set([src.lit, src.rough, src.fade, src.vis[i]], t * 4);
            cx += P.getX(s) / q.nv; cz += P.getZ(s) / q.nv;
            if (q.wave) wav.set([q.wave[j], q.waveAmp ?? src.wave], t * 2); // wapper: gewicht per hoekpunt × amplitude (m) van de bron
          }
          for (let j = 0; j < q.nv; j++) cp.set([cx, cz], (v + j) * 2);
          v += q.nv;
        });
        for (let k = 0; k < I.count; k++) {
          const s = I.getX(k), i = quadOf[s];
          if (i >= 0) index.push(src.quads[i].m + (s - src.quads[i].start));
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('adCtl', new THREE.BufferAttribute(ctl, 4));
      geo.setAttribute('adPos', new THREE.BufferAttribute(cp, 2));
      geo.setAttribute('adWave', new THREE.BufferAttribute(wav, 2));
      geo.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
      geo.userData.lifted = true; // staat al op surfaceY/liftY; per-vertexoffsets (quads.m): terrain.js mag niet optillen
      const mesh = new THREE.Mesh(geo, materials[group]);
      mesh.name = AD_MESH_NAMES[group];
      mesh.onBeforeRender = () => { AD_TIME.value = performance.now() / 1000; };
      mesh.frustumCulled = false; // stadsbreed; ver weg/uit gebeurt per vlak in de vertex-shader
      mesh.userData.lifted = true;
      meshes[group] = mesh;
      scene?.add(mesh);
    }
    buildFrames(scene, stage);
    // losse postermeshes en frames van de objecten (zelfde geometrie) uit de scène halen
    const drop = [];
    scene?.traverse((o) => { if (o.isMesh && stage.has(o.geometry)) drop.push(o); });
    for (const o of drop) o.parent.remove(o);
    built = true;
    if (dom && typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === '1') {
      for (const r of registries) attachAdsDebug(window, r);
      window.__ads.atlas = api;
      window.__ads.stats = (o) => api.stats(o);
    }
    if (dom) ready = load();
    return meshes;
  }

  async function entriesOf(src, reg, imagesOnly = src.imagesOnly) {
    const list = reg.assets(src.format);
    const ims = await Promise.all(list.map((a) => (a.path ? loadImage(a.path) : null)));
    return list.map((asset, i) => ({ asset, image: ims[i] })).filter((e) => e.image || (!imagesOnly && e.asset.placeholder));
  }

  async function load() {
    const json = await fetchJson();
    const base = createCampaignRegistry(json);
    for (const e of base.errors) console.warn(`reclame: ${e}`);
    for (const src of sources) {
      let reg = src.registry ? src.registry(json) : base;
      let entries = await entriesOf(src, reg);
      if (!entries.length && src.fallback) { reg = src.fallback(); entries = await entriesOf(src, reg, false); }
      src.reg = reg; src.entries = entries;
    }
    for (const group of GROUPS) if (meshes[group]) paint(group);
    for (const src of sources) applyPicks(src);
  }

  /** Teken de atlas van één groep: elk asset één keer per (tekenstijl, formaat, slotmaat), vaste vlakken apart. */
  function paint(group) {
    const slots = new Map();
    for (const src of sources.filter((s) => s.group === group)) {
      const images = src.entries.some((e) => e.image);
      const slotW = Math.round(FORMATS[src.format].slot[0] * (images ? src.scale.image : src.scale.placeholder));
      const key = `${src.style}|${src.format}|${slotW}`;
      if (!slots.has(key)) slots.set(key, { spec: { key, format: src.format, slotW }, items: [], ids: new Map() });
      const S = slots.get(key);
      src.slotKey = key; src.slotOf = new Map();
      for (const e of src.entries) {
        const id = `${e.asset.campaignId}|${e.asset.path ?? ''}`;
        if (!S.ids.has(id)) { S.ids.set(id, S.items.length); S.items.push({ ...e, src }); }
        src.slotOf.set(e.asset, S.ids.get(id));
      }
      for (const [k, x] of Object.entries(src.extras)) {
        const ek = `extra|${src.name}|${k}`;
        slots.set(ek, { spec: { key: ek, format: src.format, aspect: x.aspect, slotW: x.slotW ?? slotW }, items: [{ draw: x.draw }] });
      }
    }
    const L = packAtlas([...slots.values()].filter((S) => S.items.length).map((S) => ({ ...S.spec, count: S.items.length })), { maxSize: 4096 });
    const c = createCanvas();
    c.width = L.width; c.height = L.height;
    const g = c.getContext('2d');
    g.fillStyle = BG; g.fillRect(0, 0, c.width, c.height);
    for (const [key, S] of slots) S.items.forEach((it, i) => {
      const r = L.rect(key, i);
      if (!r) return;
      if (it.image) {
        g.fillStyle = it.src.bg ?? BG; g.fillRect(r.x, r.y, r.w, r.h);
        const k = fitRect(it.image.naturalWidth, it.image.naturalHeight, r.w, r.h, it.src.fit);
        g.drawImage(it.image, k.sx, k.sy, k.sw, k.sh, r.x + k.dx, r.y + k.dy, k.dw, k.dh);
      } else if (it.src) it.src.draw(g, r, it.asset);
      else it.draw(g, r);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = materials[group], old = m.map;
    m.color.set('#ffffff'); m.emissive.set('#ffffff');
    m.map = tex; m.emissiveMap = tex; m.needsUpdate = true;
    old?.dispose();
    layouts[group] = L;
  }

  /** Kies per vlak een asset (speldatum, alleen uit de atlas) en zet de UV's en de surface-asset. */
  function applyPicks(src) {
    const L = layouts[src.group], mesh = meshes[src.group];
    if (!src.reg || !L || !mesh) return;
    const picks = src.pick(src.reg, { date: dayKey(date), filter: (a) => src.slotOf.has(a), areas });
    src.picked = picks;
    const uv = mesh.geometry.attributes.uv, col = mesh.geometry.attributes.color, white = new THREE.Color(1, 1, 1), tc = new THREE.Color();
    src.quads.forEach((q, i) => {
      let asset, r;
      if (q.extra) { asset = src.extras[q.extra]?.asset ?? null; r = L.uv(`extra|${src.name}|${q.extra}`, 0); }
      else { asset = picks[i] ?? null; r = L.uv(src.slotKey, asset ? src.slotOf.get(asset) : 0); }
      if (q.surfaceId) surfaceOwner.get(q.surfaceId)?.assign(q.surfaceId, asset);
      if (src.tint) {
        const t = asset ? src.tint(i, asset) : null, c = t ? tc.set(t) : white;
        for (let j = 0; j < q.nv; j++) col.setXYZ(q.m + j, c.r, c.g, c.b);
        col.needsUpdate = true;
      }
      if (!r) return;
      const lerp = (a, b, f) => (f === 0 ? a : f === 1 ? b : a + (b - a) * f);
      for (let j = 0; j < q.nv; j++) uv.setXY(q.m + j, lerp(r.u0, r.u1, q.uv0[j * 2]), lerp(r.v0, r.v1, q.uv0[j * 2 + 1]));
    });
    uv.needsUpdate = true;
  }

  const api = {
    materials,
    get meshes() { return meshes; },
    get layouts() { return layouts; },
    /** Belofte die vervult als campagnes, atlas en keuzes klaar zijn. */
    get ready() { return ready; },
    get sources() { return sources.map((s) => ({ name: s.name, format: s.format, group: s.group, quads: s.quads.length, visible: s.vis.reduce((a, b) => a + b, 0), entries: s.entries.length })); },
    addSource,
    addFrames,
    get frames() { return frames; },
    build,
    /** Speldatum gewijzigd (na middernacht): alleen opnieuw kiezen als er campagnes met een geldigheidsdatum zijn. */
    setDate(d) {
      date = d;
      for (const src of sources) if (src.reg?.dated) applyPicks(src);
      for (const cb of changeListeners) cb(d);
    },
    onChange(cb) { changeListeners.push(cb); },
    /** Gebiedsindex voor de verdeler: een city (→ lib/adAreas.js `createAreaIndex(city)`) of een kant-en-klare index; vóór de reclamebouw zetten. */
    setAreas(x) { areas = x?.areasAt ? x : createAreaIndex(x ?? {}); },
    get areas() { return areas; },
    /**
     * Verdelingscijfers (`__ads.stats()`): per drager (bron) het aantal objecten en per campagne (merk) het aantal, en de
     * grootste groep van dezelfde campagne op dezelfde drager binnen 60 m (lib/adMix.js `mixStats`); plus de atlasmaten.
     */
    stats({ link } = {}) {
      const items = [];
      for (const src of sources) {
        const mesh = meshes[src.group];
        if (!mesh || !src.picked) continue;
        const cp = mesh.geometry.attributes.adPos, seen = new Set();
        src.quads.forEach((q, i) => {
          const a = src.picked[i];
          if (!a || q.extra) return;
          const obj = q.surfaceId ? q.surfaceId.split(':').slice(0, Math.max(2, q.surfaceId.split(':').length - 1)).join(':') + `|${mixKey(a)}` : `${src.name}:${i}`;
          if (seen.has(obj)) return; // beide zijden van één bord tellen één keer
          seen.add(obj);
          items.push({ carrier: src.name, campaign: mixKey(a), x: cp.getX(q.m), z: cp.getY(q.m) });
        });
      }
      const atlas = Object.fromEntries(Object.entries(layouts).map(([g, L]) => [g, { width: L.width, height: L.height, scale: Math.round(L.scale * 1000) / 1000 }]));
      return { ...mixStats(items, link ? { link } : {}), atlas };
    },
    /** Huidige asset op een surface (bekijkmodus). */
    assetOf: (id) => surfaceOwner.get(id)?.get(id)?.asset ?? null,
    /** Alle aangemelde surfaces (alle objecten). */
    surfaces: () => [...registries].flatMap((r) => r.list()),
    /** Is surface `id` nu zichtbaar (bron/vlak aan)? */
    surfaceVisible(id) { const e = surfaceQuad.get(id); return !!e && !!e[0].vis[e[1]]; },
  };
  return api;
}

let shared = null;
/** De gedeelde atlas van het spel (één per pagina). */
export function getAdAtlas() { return (shared ??= createAdAtlas()); }
/** Alleen voor tests: nieuwe gedeelde atlas. */
export function resetAdAtlas(opts) { shared = createAdAtlas(opts); return shared; }
