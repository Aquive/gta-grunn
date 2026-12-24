import * as THREE from 'three';
import { surfaceAlong, surfaceY } from './lib/surface.js';
import {
  ATLAS, BASE_SAMPLES, CYCLE, IDLE_SECONDS, PEOPLE_LOD, SKIN_SAMPLES, advancePhase, cellPalette, figureClip, pickVariant, recolorCell,
  selectLod, skinRegion, lineupFigures,
} from './lib/people.js';
import { createLeuvenBackend } from './peopleLeuven.js';
import { PEOPLE_MODEL } from './lib/peopleLeuven.js';

// Mensfiguren (voetgangers + fietsers). Standaard de Leuven-figuren (src/peopleLeuven.js: leuven.site, MIT, met
// skinning uit een bottextuur; fietsers inclusief hun fiets); met ?mensen=0 het oude Kenney-model hieronder.
// Kenney: mensfiguren als vertex-animatietextuur (VAT): scripts/bake-people.mjs bakt het Kenney-
// personage (loop-, idle- en trapcyclus) naar een half-float textuur; hier tekent één InstancedMesh per LOD alle
// figuren. De vertexshader leest per instance clip + fase uit `aAnim` en interpoleert tussen twee frames.
// Draw calls: 2 (LOD 0 < 60 m volledig, LOD 1 < 230 m geclusterd), schaduwloos zoals de vorige capsules.
// Variaties: textuuratlas van 48 cellen (3 Kenney-skins × kleurensets; volwassenen, ouderen, kinderen), lengte,
// losse onderdelen per bitmasker (rugzak, schoudertas, rok, lang haar, knot, stok, pet), groter hoofd voor kinderen,
// gebogen romp voor ouderen — alles op id (lib/people.js pickLook) of per figuur via `a.look` (lib/crowd.js-groepjes).
// Figuren met `a.hidden` worden overgeslagen. addUpdater(fn) hangt extra tekenwerk (src/crowdProps.js) aan update().

const ROOT = './models/people/';
const url = (f) => new URL(ROOT + f, document.baseURI).href;
const SKIN_FILES = { criminalMaleA: '../character/criminalMaleA.png', skaterMaleA: 'skaterMaleA.png', skaterFemaleA: 'skaterFemaleA.png' };
const MAX = { 0: 400, 1: 480 };

function loadImage(src) {
  return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
}

/** Hertint de cellen in een Web Worker (zelfde recolorCell, dus dezelfde pixels); null bij een fout. */
function recolorInWorker(jobs) {
  if (typeof Worker === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let worker;
    const done = (v) => { worker?.terminate(); resolve(v); };
    try {
      worker = new Worker(new URL('./peopleAtlasWorker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => done(e.data);
      worker.onerror = () => done(null);
      const copies = jobs.map((j) => ({ ...j, px: j.px.slice() })); // origineel blijft heel voor de terugval
      worker.postMessage(copies, copies.map((j) => j.px.buffer));
    } catch { done(null); }
  });
}

/** Atlas: per cel de basisskin op 256 px (rand = uitgerekte kopie tegen mipmap-bloeden), daarna hertint (worker, anders hier). */
async function buildAtlas(images) {
  const { cols, rows, cell, gutter } = ATLAS, inner = cell - 2 * gutter;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cell; canvas.height = rows * cell;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const refsOf = new Map(), jobs = [], pos = [];
  for (let c = 0; c < ATLAS.cells; c++) {
    const pal = cellPalette(c), img = images[pal.base];
    const x0 = (c % cols) * cell, y0 = Math.floor(c / cols) * cell;
    ctx.drawImage(img, x0, y0, cell, cell);
    ctx.drawImage(img, x0 + gutter, y0 + gutter, inner, inner);
    const data = ctx.getImageData(x0, y0, cell, cell);
    if (!refsOf.has(pal.base)) {
      const refs = {};
      for (const [k, [sx, sy]] of Object.entries({ ...SKIN_SAMPLES, ...BASE_SAMPLES[pal.base] })) {
        const px = Math.round(gutter + sx * inner), py = Math.round(gutter + sy * inner), i = (py * cell + px) * 4;
        refs[k] = [data.data[i], data.data[i + 1], data.data[i + 2]];
      }
      refsOf.set(pal.base, refs);
    }
    jobs.push({ px: data.data, refs: refsOf.get(pal.base), pal });
    pos.push([x0, y0]);
  }
  const done = await recolorInWorker(jobs);
  jobs.forEach((j, c) => {
    const px = done?.[c] ?? recolorCell(j.px, j.refs, j.pal);
    ctx.putImageData(new ImageData(px, cell, cell), pos[c][0], pos[c][1]);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const timeUniform = { value: 0 }; // seconden; voor het haarbriesje
function createMaterial(atlas, vatTex, rowsPerFrame, pivots) {
  const mat = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.86, metalness: 0, flatShading: true });
  mat.userData.snow = false; // geen sneeuw op hoofd en schouders (snow.js)
  const { cols, rows, cell, gutter } = ATLAS;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uVat = { value: vatTex };
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform highp sampler2D uVat;
uniform float uTime;
attribute vec4 aAnim;   // clipstart, frames, fase 0..1, atlascel
attribute vec4 aAcc;    // tas-kleur (lineair), masker zichtbare onderdelen (bit part-1)
attribute vec4 aLook;   // kledingkleur rok/pet (lineair), voorover buigen (rad)
attribute vec4 aHair;   // haarkleur (lineair), hoofdschaal
attribute float aPart;  // 0 lichaam, 1 rugzak, 2 schoudertas, 3 rok, 4 lang haar, 5 knot, 6 stok, 7 pet
attribute float aHead;  // 1 = hoort bij het hoofd (schaalt mee)
varying float vPart;
varying vec3 vAccColor;
vec3 vatPos(int v, int f) {
  int w = textureSize(uVat, 0).x;
  return texelFetch(uVat, ivec2(v % w, f * ${rowsPerFrame} + v / w), 0).xyz;
}`)
      .replace('#include <begin_vertex>', `
float fr = aAnim.z * aAnim.y;
float f0 = floor(fr), ft = fr - f0;
int i0 = int(aAnim.x + mod(f0, aAnim.y));
int i1 = int(aAnim.x + mod(f0 + 1.0, aAnim.y));
vec3 transformed = mix(vatPos(gl_VertexID, i0), vatPos(gl_VertexID, i1), ft);
if (aHead > 0.5 && aHair.w != 1.0) { // kinderhoofd: schalen rond de hoofdspil
  vec3 hp = mix(vatPos(${pivots.head}, i0), vatPos(${pivots.head}, i1), ft);
  transformed = hp + (transformed - hp) * aHair.w;
}
if (aLook.w > 0.0) { // ouderen: romp voorover rond de heup, overgang over ~25 cm
  vec3 hip = mix(vatPos(${pivots.hips}, i0), vatPos(${pivots.hips}, i1), ft);
  float a = aLook.w * smoothstep(hip.y - 0.05, hip.y + 0.2, transformed.y);
  float dy = transformed.y - hip.y, dz = transformed.z - hip.z, ca = cos(a), sa = sin(a);
  transformed.y = hip.y + dy * ca + dz * sa;
  transformed.z = hip.z - dy * sa + dz * ca;
}
if (aPart > 3.5 && aPart < 4.5) { // lang haar: de lok onder het hoofd zwiept na met de pas (2 stappen per cyclus) en een zacht briesje
  vec3 hp2 = mix(vatPos(${pivots.head}, i0), vatPos(${pivots.head}, i1), ft);
  float w = clamp((hp2.y + 0.1 - transformed.y) / 0.2, 0.0, 1.0);
  float amp = abs(aAnim.y - 16.0) < 0.5 ? 1.0 : abs(aAnim.y - 12.0) < 0.5 ? 1.4 : 0.2; // lopen/duwen/lijn : fietsen (tegenwind) : staan
  float gait = 6.2832 * aAnim.z;
  transformed.z += w * amp * (0.022 * sin(2.0 * gait + 0.8) + 0.012);
  transformed.x += w * amp * 0.012 * sin(gait + 1.7);
  transformed.y -= w * amp * 0.008 * (1.0 - cos(2.0 * gait));
  transformed.x += w * 0.006 * sin(uTime * 1.7 + aAnim.w * 2.3);
}
if (aPart > 0.5 && mod(floor(aAcc.w / exp2(aPart - 1.0)), 2.0) < 0.5) transformed = vec3(0.0); // onderdeel niet gekozen: ontaard
vPart = aPart;
vAccColor = aPart < 2.5 ? aAcc.rgb : (aPart < 3.5 || aPart > 6.5) ? aLook.rgb : aPart < 5.5 ? aHair.rgb : vec3(0.09, 0.05, 0.025);`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
{
  vec2 cxy = vec2(mod(aAnim.w, ${cols}.0), floor(aAnim.w / ${cols}.0));
  vec2 px = cxy * ${cell}.0 + ${gutter}.0 + vec2(uv.x, 1.0 - uv.y) * ${cell - 2 * gutter}.0;
  vMapUv = vec2(px.x / ${cols * cell}.0, 1.0 - px.y / ${rows * cell}.0);
}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPart;\nvarying vec3 vAccColor;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (vPart > 0.5) diffuseColor.rgb = vAccColor;');
  };
  mat.customProgramCacheKey = () => `people-vat-${rowsPerFrame}-${pivots.head}-${pivots.hips}`;
  return mat;
}

/** Kenney-backend (?mensen=0): het oorspronkelijke VAT-model, één mesh per LOD voor voetgangers én fietsers. */
function createKenneyBackend(group) {
  let meshes = null, meta = null;
  async function load() {
    const [metaRes, binRes, ...imgs] = await Promise.all([
      fetch(url('people.json')), fetch(url('people.bin')),
      ...Object.values(SKIN_FILES).map((f) => loadImage(url(f))),
    ]);
    meta = await metaRes.json();
    const bin = await binRes.arrayBuffer();
    const view = (name, Type) => { const b = meta.buffers[name]; return new Type(bin, b.offset, b.length); };
    const vatTex = new THREE.DataTexture(view('vat', Uint16Array), meta.layout.width, meta.layout.height, THREE.RGBAFormat, THREE.HalfFloatType);
    vatTex.needsUpdate = true;
    const images = Object.fromEntries(Object.keys(SKIN_FILES).map((k, i) => [k, imgs[i]]));
    const material = createMaterial(await buildAtlas(images), vatTex, meta.layout.rowsPerFrame, meta.pivots);
    meshes = [0, 1].map((lod) => {
      const geo = new THREE.InstancedBufferGeometry();
      // posities komen uit de VAT; het position-attribuut levert alleen het aantal vertices en de bounding box
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(meta.vertexCount * 3), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(view('uv', Float32Array), 2));
      geo.setAttribute('aPart', new THREE.BufferAttribute(Float32Array.from(view('part', Uint8Array)), 1));
      geo.setAttribute('aHead', new THREE.BufferAttribute(Float32Array.from(view('head', Uint8Array)), 1));
      geo.setIndex(new THREE.BufferAttribute(view(`index${lod}`, Uint16Array), 1));
      const anim = new THREE.InstancedBufferAttribute(new Float32Array(MAX[lod] * 4), 4).setUsage(THREE.DynamicDrawUsage);
      const acc = new THREE.InstancedBufferAttribute(new Float32Array(MAX[lod] * 4), 4).setUsage(THREE.DynamicDrawUsage);
      const look = new THREE.InstancedBufferAttribute(new Float32Array(MAX[lod] * 4), 4).setUsage(THREE.DynamicDrawUsage);
      const hair = new THREE.InstancedBufferAttribute(new Float32Array(MAX[lod] * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAnim', anim);
      geo.setAttribute('aAcc', acc);
      geo.setAttribute('aLook', look);
      geo.setAttribute('aHair', hair);
      const mesh = new THREE.InstancedMesh(geo, material, MAX[lod]);
      mesh.name = `people-lod${lod}`;
      mesh.frustumCulled = false; // CPU-selectie hieronder
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      group.add(mesh);
      return { mesh, anim, acc, look, hair, n: 0 };
    });
  }
  return {
    name: 'kenney',
    ready: load(),
    lod: PEOPLE_LOD,
    drawsBikes: false,
    variant: (id, kind) => pickVariant(id, { rider: kind === 'rider' }),
    clipOf: (kind, a, v) => a.clip ?? figureClip(kind, a.speed ?? 0, v.clip === 'ride' ? 'walk' : v.clip),
    cycle: (kind, clip, sc) => CYCLE[clip] * (clip === 'ride' ? 1 : sc),
    idleSeconds: () => IDLE_SECONDS,
    scaleOf: (kind, v) => (kind === 'rider' ? 1 + (v.scale - 1) * 0.35 : v.scale), // fietsers passen op het zadel
    radius: () => 1.2,
    begin() { if (meshes) for (const m of meshes) m.n = 0; },
    write(kind, lod, matrix, clipName, phase, v) {
      if (!meshes) return false;
      const M = meshes[lod];
      if (M.n >= MAX[lod]) return false;
      const k = M.n++, c = meta.clips[clipName] ?? meta.clips.walk;
      M.mesh.setMatrixAt(k, matrix);
      M.anim.setXYZW(k, c.start, c.frames, phase, v.cell);
      M.acc.setXYZW(k, v.bagRGB[0], v.bagRGB[1], v.bagRGB[2], v.mask);
      M.look.setXYZW(k, v.garmentRGB[0], v.garmentRGB[1], v.garmentRGB[2], kind === 'rider' ? 0 : v.stoop);
      M.hair.setXYZW(k, v.hairRGB[0], v.hairRGB[1], v.hairRGB[2], v.headScale);
      return true;
    },
    end(now) {
      timeUniform.value = (now / 1000) % 1000;
      if (!meshes) return [0, 0];
      return meshes.map((M) => {
        M.mesh.count = M.n; M.mesh.visible = M.n > 0;
        M.mesh.instanceMatrix.needsUpdate = true;
        M.anim.needsUpdate = M.acc.needsUpdate = M.look.needsUpdate = M.hair.needsUpdate = true;
        return M.n;
      });
    },
  };
}


function createPeople() {
  const group = new THREE.Group();
  group.name = 'people';
  const sources = [];
  let last = null;
  const backend = PEOPLE_MODEL === 'kenney' ? createKenneyBackend(group) : createLeuvenBackend(group);
  const ready = backend.ready.catch((e) => console.warn('people: model kon niet laden; geen voetgangers/fietsers zichtbaar', e));

  /**
   * Bron van figuren. list: objecten met x/z/heading/prev*, speed; kind 'ped' of 'rider'; idBase scheidt de variaties.
   */
  function addSource({ list, kind, idBase = 0, visible = () => true, treadmill = false, priority = 0 }) {
    const variants = list.map((a) => backend.variant(idBase + (a.id ?? 0), kind));
    const phase = new Float32Array(list.length), lastX = new Float32Array(list.length), lastZ = new Float32Array(list.length);
    list.forEach((a, i) => { phase[i] = (((variants[i].scale ?? 1) * 7.31) + (idBase + (a.id ?? 0)) * 0.137) % 1; lastX[i] = NaN; });
    sources.push({ list, kind, visible, variants, phase, lastX, lastZ, treadmill, idBase, priority });
    // hoge prioriteit eerst: bronnen met veel mensen (festival, ±340) mogen het gedeelde budget (MAX per LOD) niet leegtrekken
    sources.sort((p, q) => q.priority - p.priority);
  }
  const updaters = [];
  /** Extra tekenwerk per frame na de figuren: fn(camera, alpha, dt, frustum). */
  function addUpdater(fn) { updaters.push(fn); }

  const qt = new THREE.Quaternion(), tipAxis = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  const stats = { lod0: 0, lod1: 0, culled: 0, model: backend.name };

  function update(camera, alpha = 1, now = performance.now()) {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    camera.updateMatrixWorld();
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv, camera.coordinateSystem, camera.reversedDepth);
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    stats.culled = 0;
    backend.begin();
    for (const s of sources) {
      const show = s.visible();
      sphere.radius = backend.radius(s.kind);
      for (let i = 0; i < s.list.length; i++) {
        const a = s.list[i];
        if (a.hidden) { s.lastX[i] = NaN; continue; }
        const v = a.look ?? s.variants[i];
        const forced = a.clip ?? null; // optioneel: vaste clip + fase (bv. 'drink' bij studenten, src/students.js)
        const clip = backend.clipOf(s.kind, a, v);
        const sc = backend.scaleOf(s.kind, v);
        const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
        // fase volgt de werkelijk afgelegde weg (pauze, stilstand en respawn laten voeten/pedalen niet glijden)
        let moved = Math.hypot(x - s.lastX[i], z - s.lastZ[i]);
        if (!(moved < 3)) moved = 0;
        if (s.treadmill) moved = Math.abs(a.speed ?? 0) * dt;
        s.lastX[i] = x; s.lastZ[i] = z;
        // kleinere figuren (kinderen) zetten kortere passen
        const cyc = backend.cycle(s.kind, clip, sc);
        s.phase[i] = forced ? (a.clipPhase ?? 0) : clip === 'idle' ? advancePhase(s.phase[i], dt, backend.idleSeconds(s.kind)) : cyc > 0 ? advancePhase(s.phase[i], moved, cyc) : s.phase[i];
        if (!show) continue;
        const lod = selectLod(Math.hypot(x - cx, 0.9 - cy, z - cz), backend.lod);
        if (lod < 0) continue;
        sphere.center.set(x, 0.9, z);
        if (!frustum.intersectsSphere(sphere)) { stats.culled++; continue; }
        const d = a.heading - a.prevHeading, h = a.prevHeading + Math.atan2(Math.sin(d), Math.cos(d)) * alpha;
        q.setFromAxisAngle(up, -h);
        if (a.orient) q.copy(a.orient); // eigen stand (liggend/rollend, src/dronken.js): vervangt gier + kanteling
        if (a.tip > 0) { qt.setFromAxisAngle(tipAxis.set(a.tipZ ?? 0, 0, -(a.tipX ?? 1)), a.tip); q.premultiply(qt); } // aangereden: kantelt om de voeten (lib/knockdown.js)
        m4.compose(pos.set(x, a.gy ?? surfaceAlong(x, z, h), z), q, scl.set(sc, sc, sc)); // op het wegdek (fietsers: hoogte van hun fiets)
        backend.write(s.kind, lod, m4, clip, s.phase[i], v, a, s.idBase + (a.id ?? 0));
      }
    }
    const [n0, n1] = backend.end(now);
    stats.lod0 = n0; stats.lod1 = n1;
    for (const fn of updaters) fn(camera, alpha, dt, frustum);
  }

  // dev: ?lineup=x,z zet een rij stilstaande/lopende/fietsende figuren neer (variaties en houdingen bekijken)
  const lineup = new URLSearchParams(location.search).get('lineup');
  if (lineup) {
    const { peds, riders } = lineupFigures(...lineup.split(',').map(Number));
    addSource({ kind: 'ped', treadmill: true, list: peds });
    addSource({ kind: 'rider', treadmill: true, idBase: 500, list: riders });
  }

  return { group, addSource, addUpdater, update, ready, stats, lod: backend.lod, drawsBikes: backend.drawsBikes, model: backend.name, sources }; // sources: alleen lezen (src/rainwear.js)
}

let shared = null;
/** Eén gedeelde renderer voor voetgangers (pedestrians.js) en fietsers (traffic.js); pas bij eerste gebruik gemaakt. */
export function getPeople() {
  if (!shared) {
    shared = createPeople();
    globalThis.__gtaPeople = shared; // dev/meting: stats (lod0/lod1/culled) en group.visible vanuit de console
  }
  return shared;
}
