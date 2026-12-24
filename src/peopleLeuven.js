import * as THREE from 'three';
import { courierRiderLook } from './lib/bezorgers.js';
import { boneLayout, leuvenLook, packRGB, riderBits, riderClip, riderLook, RIDER_PARTS, PED_PARTS } from './lib/peopleLeuven.js';
import { figureClip, hexToLinear, pickVariant } from './lib/people.js';

// Leuven-figuren (leuven.site, MIT; bake: scripts/bake-leuven-people.mjs): voetgangers = Survivor.glb met hun
// loopgang, fietsers = hun vier forenzen op hun stadsfiets. Eén InstancedMesh per set en LOD (4 draw calls; de
// losse fietsen van src/traffic.js tekenen dan niet, zie `drawsBikes`). Per frame staan alleen botmatrices in een
// Float32-textuur; de vertexshader skint met 4 invloeden en mengt twee frames (lib/peopleLeuven.js).
// Variatie voetgangers: portret (4), jas geverfd zoals bij Leuven (runnerWear-dye) of als Groningse regenjas,
// broekkleur, onze accessoires (rugzak, tas, rok, lang haar, knot, stok, pet), kinderhoofd, gebogen ouderen.
// Fietsers: berijder (4), fietsstijl (3: heren, omafiets met krat, kinderzitje), framekleur, fietstassen, regenjas.

const ROOT = './models/people/';
const url = (f) => new URL(ROOT + f, document.baseURI).href;
export const LEUVEN_LOD = { near: 45, far: 230 };
const MAX = { ped: [400, 480], rider: [160, 240] };
const PETROL = new THREE.Color(0x435d6d); // grondkleur van de Leuven-werkjas (runnerWear.ts), lineair

async function loadSet(name) {
  const [metaRes, binRes] = await Promise.all([fetch(url(`${name}.json`)), fetch(url(`${name}.bin`))]);
  if (!metaRes.ok || !binRes.ok) throw new Error(`${name}: niet gevonden`);
  const meta = await metaRes.json(), bin = await binRes.arrayBuffer();
  const view = (key) => {
    const b = meta.buffers[key]; if (!b) return null;
    const T = { Float32: Float32Array, Uint8: Uint8Array, Int8: Int8Array, Uint16: Uint16Array, Uint32: Uint32Array }[b.type];
    return new T(bin, b.offset, b.length);
  };
  const layout = boneLayout(meta.bones, meta.frames);
  const bones = new THREE.DataTexture(view('bones'), layout.width, layout.height, THREE.RGBAFormat, THREE.FloatType);
  bones.needsUpdate = true;
  return { meta, view, bones };
}

const SKIN_GLSL = (bonesUniform = 'uBones') => `
uniform highp sampler2D ${bonesUniform};
attribute vec4 aNormal;
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
mat4 boneAt(int b, int f) {
  vec4 r0 = texelFetch(${bonesUniform}, ivec2(b * 3, f), 0);
  vec4 r1 = texelFetch(${bonesUniform}, ivec2(b * 3 + 1, f), 0);
  vec4 r2 = texelFetch(${bonesUniform}, ivec2(b * 3 + 2, f), 0);
  return mat4(vec4(r0.x, r1.x, r2.x, 0.0), vec4(r0.y, r1.y, r2.y, 0.0), vec4(r0.z, r1.z, r2.z, 0.0), vec4(r0.w, r1.w, r2.w, 1.0));
}
mat4 boneMix(int b, int f0, int f1, float t) { return boneAt(b, f0) * (1.0 - t) + boneAt(b, f1) * t; }
mat4 gSkin; int gF0; int gF1; float gT; bool gShow;
void skinFrames(vec4 anim) {
  float fr = anim.z * anim.y, f0 = floor(fr);
  gT = fr - f0;
  gF0 = int(anim.x + mod(f0, anim.y));
  gF1 = int(anim.x + mod(f0 + 1.0, anim.y));
}
mat4 skinMatrix() {
  mat4 s = mat4(0.0);
  for (int k = 0; k < 4; k++) { float w = aSkinWeight[k]; if (w > 0.0) s += boneMix(int(aSkinIndex[k] + 0.5), gF0, gF1, gT) * w; }
  return s;
}
bool bit(float field, float b) { return mod(floor(field / exp2(b)), 2.0) > 0.5; }
vec3 unpackRGB(float p) { return vec3(floor(p / 65536.0), mod(floor(p / 256.0), 256.0), mod(p, 256.0)) / 255.0; }
`;

function pedMaterial(set, atlas) {
  const { meta } = set, { rects, width: AW, height: AH } = meta.atlas;
  const mat = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.8, metalness: 0, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide });
  mat.userData.snow = false; // geen sneeuw op hoofd en schouders (snow.js)
  const P = PED_PARTS, hq = [rects.hands[2] / 2 / AW, rects.hands[3] / 2 / AH];
  const coatRect = [rects.coat[0] / AW, rects.coat[2] / AW];
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uBones: { value: set.bones }, uTime: timeUniform,
      uHeadBind: { value: new THREE.Vector3(...meta.pivots.head) }, uHipBind: { value: new THREE.Vector3(...meta.pivots.hip) },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
${SKIN_GLSL()}
uniform float uTime;
uniform vec3 uHeadBind;
uniform vec3 uHipBind;
attribute vec2 aPartHead; // onderdeel (PED_PARTS), 1 = hoort bij het hoofd
attribute vec4 aAnim;   // clipstart, frames, fase 0..1, portret 0..3
attribute vec4 aAcc;    // tas-kleur (lineair), masker accessoires (bit part-1)
attribute vec4 aHair;   // haarkleur (lineair), hoofdschaal
attribute vec4 aWear;   // jaskleur, broekkleur, rok/pet-kleur (verpakt sRGB), voorover buigen (rad) + 10 bij regenjas
float aPart; float aHead;
varying float vPart;
varying vec3 vAccColor;
varying vec3 vCoatGain;
varying vec3 vPants;
varying float vRain;
varying float vBare;`)
      .replace('#include <uv_vertex>', `aPart = aPartHead.x; aHead = aPartHead.y;
#include <uv_vertex>
if (abs(aPart - ${P.hands}.0) < 0.5) vMapUv += vec2(${hq[0]}, ${hq[1]}) * vec2(mod(aAnim.w, 2.0), floor(aAnim.w / 2.0));`)
      .replace('#include <beginnormal_vertex>', `
skinFrames(aAnim);
float portrait = aAnim.w;
float stoop = mod(aWear.w, 10.0);
gShow = true;
if (aPart > 0.5 && aPart < 7.5) gShow = bit(aAcc.w, aPart - 1.0);
else if (aPart > 7.5 && aPart < 11.5) gShow = abs(aPart - 8.0 - portrait) < 0.5;
else if (abs(aPart - ${P.hair3}.0) < 0.5) gShow = portrait > 2.5 && !bit(aAcc.w, 3.0);
gSkin = skinMatrix();
vec3 objectNormal = normalize(mat3(gSkin) * aNormal.xyz);`)
      .replace('#include <begin_vertex>', `
vec3 bindPos = position;
if (aHead > 0.5 && aHair.w != 1.0) bindPos = uHeadBind + (bindPos - uHeadBind) * aHair.w; // kinderhoofd
vec3 transformed = (gSkin * vec4(bindPos, 1.0)).xyz;
if (stoop > 0.0) { // ouderen: romp voorover rond de heup
  vec3 hip = (boneMix(${meta.pivots.hipBone}, gF0, gF1, gT) * vec4(uHipBind, 1.0)).xyz;
  float a = stoop * smoothstep(hip.y - 0.05, hip.y + 0.2, transformed.y);
  float dy = transformed.y - hip.y, dz = transformed.z - hip.z, ca = cos(a), sa = sin(a);
  transformed.y = hip.y + dy * ca + dz * sa;
  transformed.z = hip.z - dy * sa + dz * ca;
}
if (abs(aPart - 4.0) < 0.5) { // lang haar zwiept na met de pas en een zacht briesje
  vec3 hp = (boneMix(${meta.pivots.headBone}, gF0, gF1, gT) * vec4(uHeadBind, 1.0)).xyz;
  float w = clamp((hp.y - 0.02 - transformed.y) / 0.2, 0.0, 1.0);
  float amp = abs(aAnim.y - ${meta.clips.walk.frames}.0) < 0.5 ? 1.0 : 0.2;
  float gait = 6.2832 * aAnim.z;
  transformed.z += w * amp * (0.022 * sin(2.0 * gait + 0.8) + 0.012);
  transformed.x += w * amp * 0.012 * sin(gait + 1.7);
  transformed.x += w * 0.006 * sin(uTime * 1.7 + aAnim.w * 2.3);
}
if (!gShow) transformed = vec3(0.0);
vPart = aPart;
vec3 garment = unpackRGB(aWear.z);
garment = vec3(pow(garment.r, 2.2), pow(garment.g, 2.2), pow(garment.b, 2.2));
vAccColor = aPart < 2.5 ? aAcc.rgb : (aPart < 3.5 || abs(aPart - 7.0) < 0.5) ? garment : aPart < 5.5 ? aHair.rgb : vec3(0.09, 0.05, 0.025);
vCoatGain = unpackRGB(aWear.x);
vCoatGain = vec3(pow(vCoatGain.r, 2.2), pow(vCoatGain.g, 2.2), pow(vCoatGain.b, 2.2)) / vec3(${PETROL.r}, ${PETROL.g}, ${PETROL.b});
vPants = unpackRGB(aWear.y);
vPants = vec3(pow(vPants.r, 2.2), pow(vPants.g, 2.2), pow(vPants.b, 2.2)) / ${Math.max(0.05, meta.atlas.pantsMean ** 2.2)};
vRain = mod(floor(aWear.w / 10.0), 2.0) > 0.5 ? 1.0 : 0.0;
vBare = aWear.w >= 20.0 ? 1.0 : 0.0;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPart;\nvarying vec3 vAccColor;\nvarying vec3 vCoatGain;\nvarying vec3 vPants;\nvarying float vRain;\nvarying float vBare;')
      .replace('#include <map_fragment>', `#include <map_fragment>
if (vPart > 0.5 && vPart < 7.5) diffuseColor.rgb = vAccColor;
else if (abs(vPart - ${P.coat}.0) < 0.5) {
  // leuven.site runnerCoat: alleen het blauwige katoen verven, niet de stiksels/knopen en de twee stroken rechts
  vec3 cloth = diffuseColor.rgb;
  float cool = (cloth.b - cloth.r) / max(cloth.b, 0.0001);
  float dye = smoothstep(0.10, 0.48, cool);
  float u = (vMapUv.x - ${coatRect[0]}) / ${coatRect[1]};
  if ((u >= 0.825 && u < 0.895) || u >= 0.955) dye = 0.0;
  diffuseColor.rgb = mix(cloth, cloth * vCoatGain, dye);
  if (vBare > 0.5) diffuseColor.rgb = vCoatGain * vec3(${PETROL.r}, ${PETROL.g}, ${PETROL.b}) * (0.92 + 0.16 * cloth.g); // ontbloot bovenlijf: huidkleur (coatRGB) i.p.v. jas
} else if (abs(vPart - ${P.pants}.0) < 0.5) diffuseColor.rgb *= vPants;
else if (vPart < 11.5 || vPart > 12.5) diffuseColor.a = 1.0;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if (abs(vPart - ${P.coat}.0) < 0.5 && vRain > 0.5) roughnessFactor = 0.39;`);
  };
  mat.customProgramCacheKey = () => 'leuven-peds-v2';
  return mat;
}

function riderMaterial(set) {
  const { meta } = set, R = RIDER_PARTS;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
  mat.userData.snow = false; // geen sneeuw op hoofd en schouders (snow.js)
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uBones: { value: set.bones }, uCoatLum: { value: new THREE.Vector4(...meta.coatLum) } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
${SKIN_GLSL()}
uniform vec4 uCoatLum;
attribute float aPart;
attribute vec4 aAnim;  // clipstart, frames, fase 0..1 (trapomwenteling), berijder 0..3
attribute vec4 aBike;  // framekleur, taskleur, jaskleur (verpakt), bits (stijl, tassen, regenjas)
varying vec3 vTint;
varying float vTintOn;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
{
  float bikeStyle = mod(aBike.w, 4.0);
  vTintOn = 0.0;
  if (aPart > ${R.paint0 - 0.5} && aPart < ${R.paint2 + 0.5}) { vTint = unpackRGB(aBike.x); vTintOn = 1.0; }
  else if (abs(aPart - ${R.pannier}.0) < 0.5) { vTint = unpackRGB(aBike.y); vTintOn = 1.0; }
  else if (aPart > ${R.coat0 - 0.5} && aPart < ${R.coat3 + 0.5} && bit(aBike.w, 3.0)) {
    float l = dot(vColor.rgb, vec3(0.3, 0.59, 0.11)) / max(0.02, uCoatLum[int(aPart - ${R.coat0}.0)]);
    vTint = unpackRGB(aBike.z) * clamp(l, 0.45, 1.6); vTintOn = 2.0;
  }
}`)
      .replace('#include <beginnormal_vertex>', `
skinFrames(aAnim);
float bikeStyle = mod(aBike.w, 4.0);
gShow = true;
if (aPart < ${R.rider3 + 0.5}) gShow = abs(aPart - 1.0 - aAnim.w) < 0.5;
else if (aPart < ${R.coat3 + 0.5}) gShow = abs(aPart - 5.0 - aAnim.w) < 0.5;
else if (aPart < ${R.bike2 + 0.5}) gShow = abs(aPart - 9.0 - bikeStyle) < 0.5;
else if (aPart < ${R.paint2 + 0.5}) gShow = abs(aPart - 12.0 - bikeStyle) < 0.5;
else if (abs(aPart - ${R.pannier}.0) < 0.5) gShow = bit(aBike.w, 2.0);
gSkin = skinMatrix();
// wielen draaien om hun as (twee omwentelingen per trapomwenteling: naadloze lus)
float wheelA = 0.0; vec3 hub = vec3(0.0);
if (abs(aPart - ${R.rearWheel}.0) < 0.5 || abs(aPart - ${R.frontWheel}.0) < 0.5) {
  wheelA = -6.2832 * ${meta.wheels.turns}.0 * aAnim.z;
  hub = vec3(0.0, ${meta.wheels.r}, abs(aPart - ${R.rearWheel}.0) < 0.5 ? ${meta.wheels.rear[2]} : ${meta.wheels.front[2]});
}
float wc = cos(wheelA), ws = sin(wheelA);
vec3 n0 = aNormal.xyz;
n0 = vec3(n0.x, n0.y * wc - n0.z * ws, n0.y * ws + n0.z * wc);
vec3 objectNormal = normalize(mat3(gSkin) * n0);`)
      .replace('#include <begin_vertex>', `
vec3 bp = position - hub;
bp = vec3(bp.x, bp.y * wc - bp.z * ws, bp.y * ws + bp.z * wc) + hub;
vec3 transformed = (gSkin * vec4(bp, 1.0)).xyz;
if (!gShow) transformed = vec3(0.0);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTint;\nvarying float vTintOn;')
      .replace('#include <color_fragment>', `#include <color_fragment>
if (vTintOn > 0.5) diffuseColor.rgb = vTint;`);
  };
  mat.customProgramCacheKey = () => 'leuven-riders-v1';
  return mat;
}

const timeUniform = { value: 0 };

function buildMesh(set, material, lod, max, perVertex) {
  const { meta, view } = set;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(view('position'), 3));
  geo.setAttribute('aNormal', new THREE.BufferAttribute(view('normal'), 4, true));
  geo.setAttribute('aSkinIndex', new THREE.BufferAttribute(view('skinIndex'), 4));
  geo.setAttribute('aSkinWeight', new THREE.BufferAttribute(view('skinWeight'), 4, true));
  perVertex(geo);
  geo.setIndex(new THREE.BufferAttribute(view(`index${lod}`), 1));
  const inst = {};
  for (const name of meta.instanceAttributes) {
    inst[name] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, inst[name]);
  }
  const mesh = new THREE.InstancedMesh(geo, material, max);
  mesh.frustumCulled = false; // CPU-selectie in src/people.js
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.visible = false;
  return { mesh, inst, n: 0, max };
}

/** Backend voor src/people.js: laadt beide sets en schrijft per figuur de instance-gegevens. */
export function createLeuvenBackend(group) {
  const sets = {};
  const looks = new WeakMap();
  const ready = (async () => {
    const [peds, riders, atlas] = await Promise.all([
      loadSet('leuven-peds'), loadSet('leuven-riders'),
      new THREE.TextureLoader().loadAsync(url('leuven-peds.webp')),
    ]);
    atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; atlas.needsUpdate = true;
    peds.meta.instanceAttributes = ['aAnim', 'aAcc', 'aHair', 'aWear'];
    riders.meta.instanceAttributes = ['aAnim', 'aBike'];
    const pm = pedMaterial(peds, atlas), rm = riderMaterial(riders);
    sets.ped = { set: peds, meshes: [0, 1].map((lod) => buildMesh(peds, pm, lod, MAX.ped[lod], (geo) => {
      geo.setAttribute('uv', new THREE.BufferAttribute(peds.view('uv'), 2));
      const part = peds.view('part'), head = peds.view('head'), ph = new Float32Array(part.length * 2);
      for (let i = 0; i < part.length; i++) { ph[i * 2] = part[i]; ph[i * 2 + 1] = head[i]; }
      geo.setAttribute('aPartHead', new THREE.BufferAttribute(ph, 2));
    })) };
    sets.rider = { set: riders, meshes: [0, 1].map((lod) => buildMesh(riders, rm, lod, MAX.rider[lod], (geo) => {
      geo.setAttribute('color', new THREE.BufferAttribute(riders.view('color'), 4, true));
      geo.setAttribute('aPart', new THREE.BufferAttribute(Float32Array.from(riders.view('part')), 1));
    })) };
    for (const [k, s] of Object.entries(sets)) s.meshes.forEach((m, lod) => { m.mesh.name = `people-leuven-${k}-lod${lod}`; group.add(m.mesh); });
  })();

  const pedLook = (v, id) => {
    let L = looks.get(v);
    if (!L) {
      const lv = leuvenLook(v, id);
      const srgb = (rgb) => packRGB(rgb.map((c) => c ** (1 / 2.2)));
      // vaste kleding per figuur (src/snackcorner.js): coatRGB/pantsRGB/portrait/rain in het variant gaan voor
      L = { portrait: v.portrait ?? lv.portrait, wear: [srgb(v.coatRGB ?? lv.coatRGB), srgb(v.pantsRGB ?? lv.pantsRGB)], garment: srgb(v.garmentRGB), rain: v.rain ?? lv.rain, bare: !!v.bare, hairRGB: lv.hairRGB };
      looks.set(v, L);
    }
    return L;
  };

  return {
    name: 'leuven',
    ready,
    lod: LEUVEN_LOD,
    drawsBikes: true,
    /** Variant per figuur: voetgangers het gewone (pickVariant) + Leuven-kleding, fietsers riderLook. */
    variant(id, kind) {
      if (kind === 'rider') {
        const r = courierRiderLook(riderLook(id), id);
        return { rider: r, scale: 1, bits: riderBits(r), frame: packRGB(r.frameRGB.map((c) => c ** (1 / 2.2))), bag: packRGB(r.bagRGB.map((c) => c ** (1 / 2.2))), coat: packRGB(r.coatRGB.map((c) => c ** (1 / 2.2))), id };
      }
      return pickVariant(id);
    },
    clipOf(kind, a, v) {
      if (kind === 'rider') return riderClip(a.speed ?? 0);
      return a.clip ?? figureClip('ped', a.speed ?? 0, v.clip === 'ride' ? 'walk' : v.clip);
    },
    /** Meters per lus (afstandsgedreven) of 0; idle loopt op tijd (idleSeconds). */
    cycle(kind, clip, sc) {
      if (!sets.ped) return 0;
      if (kind === 'rider') return clip === 'ride' ? sets.rider.set.meta.cycle.ride : 0;
      return (sets.ped.set.meta.cycle[clip] ?? 0) * sc;
    },
    idleSeconds(kind) { return kind === 'rider' ? 1 : (sets.ped?.set.meta.idleSeconds ?? 9); },
    scaleOf(kind, v) { return kind === 'rider' ? 1 : v.scale; },
    radius(kind) { return kind === 'rider' ? 1.5 : 1.2; },
    begin() { for (const s of Object.values(sets)) for (const m of s.meshes) m.n = 0; },
    /** Eén figuur; false als de LOD vol zit. */
    write(kind, lod, matrix, clip, phase, v, a, idSeed) {
      const s = sets[kind === 'rider' ? 'rider' : 'ped'];
      if (!s) return false;
      const m = s.meshes[lod];
      if (m.n >= m.max) return false;
      const k = m.n++, c = s.set.meta.clips[clip] ?? s.set.meta.clips[kind === 'rider' ? 'ride' : 'idle'];
      m.mesh.setMatrixAt(k, matrix);
      if (kind === 'rider') {
        m.inst.aAnim.setXYZW(k, c.start, c.frames, phase, v.rider.style);
        m.inst.aBike.setXYZW(k, v.frame, v.bag, v.coat, v.bits);
      } else {
        const L = pedLook(v, idSeed);
        m.inst.aAnim.setXYZW(k, c.start, c.frames, phase, L.portrait);
        m.inst.aAcc.setXYZW(k, v.bagRGB[0], v.bagRGB[1], v.bagRGB[2], v.mask);
        m.inst.aHair.setXYZW(k, L.hairRGB[0], L.hairRGB[1], L.hairRGB[2], v.headScale ?? 1);
        m.inst.aWear.setXYZW(k, L.wear[0], L.wear[1], L.garment, Math.min(9, v.stoop ?? 0) + (L.rain ? 10 : 0) + (L.bare ? 20 : 0));
      }
      return true;
    },
    end(now) {
      timeUniform.value = (now / 1000) % 1000;
      const counts = [0, 0];
      for (const s of Object.values(sets)) s.meshes.forEach((m, lod) => {
        m.mesh.count = m.n; m.mesh.visible = m.n > 0; counts[lod] += m.n;
        m.mesh.instanceMatrix.needsUpdate = true;
        for (const a of Object.values(m.inst)) a.needsUpdate = true;
      });
      return counts;
    },
  };
}

export { hexToLinear };
