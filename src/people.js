import * as THREE from 'three';
import { surfaceY } from './lib/surface.js';
import {
  ATLAS, CYCLE, IDLE_SECONDS, PEOPLE_LOD, SKIN_SAMPLES, advancePhase, cellPalette, figureClip, pickVariant, recolorPixels,
  selectLod, skinRegion, lineupFigures,
} from './lib/people.js';

// Mensfiguren (voetgangers + fietsers) als vertex-animatietextuur (VAT): scripts/bake-people.mjs bakt het Kenney-
// personage (loop-, idle- en trapcyclus) naar een half-float textuur; hier tekent één InstancedMesh per LOD alle
// figuren. De vertexshader leest per instance clip + fase uit `aAnim` en interpoleert tussen twee frames.
// Draw calls: 2 (LOD 0 < 60 m volledig, LOD 1 < 230 m geclusterd), schaduwloos zoals de vorige capsules.
// Variaties: textuuratlas van 32 cellen (3 Kenney-skins × kleurensets), lengte ±8 %, rugzak/schoudertas — alles op id.

const ROOT = './models/people/';
const url = (f) => new URL(ROOT + f, document.baseURI).href;
const SKIN_FILES = { criminalMaleA: '../character/criminalMaleA.png', skaterMaleA: 'skaterMaleA.png', skaterFemaleA: 'skaterFemaleA.png' };
const MAX = { 0: 320, 1: 400 };

function loadImage(src) {
  return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
}

/** Atlas: per cel de basisskin op 256 px (rand = uitgerekte kopie tegen mipmap-bloeden), daarna hertint. */
function buildAtlas(images) {
  const { cols, rows, cell, gutter } = ATLAS, inner = cell - 2 * gutter;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cell; canvas.height = rows * cell;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const refsOf = new Map();
  for (let c = 0; c < ATLAS.cells; c++) {
    const pal = cellPalette(c), img = images[pal.base];
    const x0 = (c % cols) * cell, y0 = Math.floor(c / cols) * cell;
    ctx.drawImage(img, x0, y0, cell, cell);
    ctx.drawImage(img, x0 + gutter, y0 + gutter, inner, inner);
    const data = ctx.getImageData(x0, y0, cell, cell);
    if (!refsOf.has(pal.base)) {
      const refs = {};
      for (const [k, [sx, sy]] of Object.entries(SKIN_SAMPLES)) {
        const px = Math.round(gutter + sx * inner), py = Math.round(gutter + sy * inner), i = (py * cell + px) * 4;
        refs[k] = [data.data[i], data.data[i + 1], data.data[i + 2]];
      }
      refsOf.set(pal.base, refs);
    }
    const clamp01 = (v) => Math.min(0.999, Math.max(0, v));
    recolorPixels(data.data, cell, cell, refsOf.get(pal.base), pal,
      (x, y) => skinRegion(clamp01((x + 0.5 - gutter) / inner), clamp01((y + 0.5 - gutter) / inner)));
    ctx.putImageData(data, x0, y0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMaterial(atlas, vatTex, rowsPerFrame) {
  const mat = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.86, metalness: 0, flatShading: true });
  const { cols, rows, cell, gutter } = ATLAS;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uVat = { value: vatTex };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform highp sampler2D uVat;
attribute vec4 aAnim;   // clipstart, frames, fase 0..1, atlascel
attribute vec4 aAcc;    // tas-kleur (lineair), accessoire 0/1/2
attribute float aPart;  // 0 lichaam, 1 rugzak, 2 schoudertas
varying float vPart;
varying vec3 vAccColor;
vec3 vatPos(int v, int f) {
  int w = textureSize(uVat, 0).x;
  return texelFetch(uVat, ivec2(v % w, f * ${rowsPerFrame} + v / w), 0).xyz;
}`)
      .replace('#include <begin_vertex>', `
float fr = aAnim.z * aAnim.y;
float f0 = floor(fr);
int i0 = int(aAnim.x + mod(f0, aAnim.y));
int i1 = int(aAnim.x + mod(f0 + 1.0, aAnim.y));
vec3 transformed = mix(vatPos(gl_VertexID, i0), vatPos(gl_VertexID, i1), fr - f0);
if (aPart > 0.5 && abs(aPart - aAcc.w) > 0.5) transformed = vec3(0.0); // accessoire niet gekozen: ontaard
vPart = aPart;
vAccColor = aAcc.rgb;`)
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
  mat.customProgramCacheKey = () => `people-vat-${rowsPerFrame}`;
  return mat;
}

function createPeople() {
  const group = new THREE.Group();
  group.name = 'people';
  const sources = [];
  let meshes = null, meta = null, last = null;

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
    const material = createMaterial(buildAtlas(images), vatTex, meta.layout.rowsPerFrame);
    meshes = [0, 1].map((lod) => {
      const geo = new THREE.InstancedBufferGeometry();
      // posities komen uit de VAT; het position-attribuut levert alleen het aantal vertices en de bounding box
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(meta.vertexCount * 3), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(view('uv', Float32Array), 2));
      geo.setAttribute('aPart', new THREE.BufferAttribute(Float32Array.from(view('part', Uint8Array)), 1));
      geo.setIndex(new THREE.BufferAttribute(view(`index${lod}`, Uint16Array), 1));
      const anim = new THREE.InstancedBufferAttribute(new Float32Array(MAX[lod] * 4), 4).setUsage(THREE.DynamicDrawUsage);
      const acc = new THREE.InstancedBufferAttribute(new Float32Array(MAX[lod] * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAnim', anim);
      geo.setAttribute('aAcc', acc);
      const mesh = new THREE.InstancedMesh(geo, material, MAX[lod]);
      mesh.name = `people-lod${lod}`;
      mesh.frustumCulled = false; // CPU-selectie hieronder
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      group.add(mesh);
      return { mesh, anim, acc };
    });
  }
  const ready = load().catch((e) => console.warn('people: VAT kon niet laden; geen voetgangers/fietsers zichtbaar', e));

  /**
   * Bron van figuren. list: objecten met x/z/heading/prev*, speed; kind 'ped' of 'rider'; idBase scheidt de variaties.
   */
  function addSource({ list, kind, idBase = 0, visible = () => true, treadmill = false }) {
    const variants = list.map((a) => pickVariant(idBase + (a.id ?? 0)));
    const accColors = variants.map((v) => new THREE.Color(v.accessoryColor));
    const phase = new Float32Array(list.length), lastX = new Float32Array(list.length), lastZ = new Float32Array(list.length);
    list.forEach((a, i) => { phase[i] = (variants[i].scale * 7.31) % 1; lastX[i] = NaN; });
    sources.push({ list, kind, visible, variants, accColors, phase, lastX, lastZ, treadmill });
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  const stats = { lod0: 0, lod1: 0, culled: 0 };

  function update(camera, alpha = 1, now = performance.now()) {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!meshes) return;
    camera.updateMatrixWorld();
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv, camera.coordinateSystem, camera.reversedDepth);
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    const n = [0, 0];
    stats.culled = 0;
    for (const s of sources) {
      const show = s.visible();
      for (let i = 0; i < s.list.length; i++) {
        const a = s.list[i];
        const clip = figureClip(s.kind, a.speed ?? 0);
        const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
        // fase volgt de werkelijk afgelegde weg (pauze, stilstand en respawn laten voeten/pedalen niet glijden)
        let moved = Math.hypot(x - s.lastX[i], z - s.lastZ[i]);
        if (!(moved < 3)) moved = 0;
        if (s.treadmill) moved = Math.abs(a.speed ?? 0) * dt;
        s.lastX[i] = x; s.lastZ[i] = z;
        s.phase[i] = clip === 'idle' ? advancePhase(s.phase[i], dt, IDLE_SECONDS) : advancePhase(s.phase[i], moved, CYCLE[clip]);
        if (!show || a.hidden) continue;
        const lod = selectLod(Math.hypot(x - cx, 0.9 - cy, z - cz));
        if (lod < 0 || n[lod] >= MAX[lod]) continue;
        sphere.center.set(x, 0.9, z);
        if (!frustum.intersectsSphere(sphere)) { stats.culled++; continue; }
        const v = s.variants[i], c = meta.clips[clip], k = n[lod]++;
        const d = a.heading - a.prevHeading, h = a.prevHeading + Math.atan2(Math.sin(d), Math.cos(d)) * alpha;
        const sc = s.kind === 'rider' ? 1 + (v.scale - 1) * 0.35 : v.scale; // fietsers passen op het zadel
        q.setFromAxisAngle(up, -h);
        m4.compose(pos.set(x, a.gy ?? surfaceY(x, z), z), q, scl.set(sc, sc, sc)); // op het wegdek (fietsers: hoogte van hun fiets)
        const { mesh, anim, acc } = meshes[lod];
        mesh.setMatrixAt(k, m4);
        anim.setXYZW(k, c.start, c.frames, s.phase[i], v.cell);
        const col = s.accColors[i];
        acc.setXYZW(k, col.r, col.g, col.b, v.accessory);
      }
    }
    for (let lod = 0; lod < 2; lod++) {
      const { mesh, anim, acc } = meshes[lod];
      mesh.count = n[lod];
      mesh.visible = n[lod] > 0;
      mesh.instanceMatrix.needsUpdate = true;
      anim.needsUpdate = true;
      acc.needsUpdate = true;
    }
    stats.lod0 = n[0]; stats.lod1 = n[1];
  }

  // dev: ?lineup=x,z zet een rij stilstaande/lopende/fietsende figuren neer (variaties en houdingen bekijken)
  const lineup = new URLSearchParams(location.search).get('lineup');
  if (lineup) {
    const { peds, riders } = lineupFigures(...lineup.split(',').map(Number));
    addSource({ kind: 'ped', treadmill: true, list: peds });
    addSource({ kind: 'rider', treadmill: true, idBase: 500, list: riders });
  }

  return { group, addSource, update, ready, stats, lod: PEOPLE_LOD };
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
