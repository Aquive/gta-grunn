// Bakt de Leuven-figuren (leuven.site, github.com/bart6114/leuven.site, MIT) naar ons instancing-formaat:
//  • voetgangers: Survivor.glb (rig, kleding en vier portretten; CC0-bronnen + MIT, zie src/credits.js) met de
//    loopgang uit hun survivorGait (src/lib/leuven/survivorGait.js), idle uit het bestand en onze eigen clips
//    push/hold/drink (2-bot-IK van de arm, hun fitLimb) plus onze losse accessoires (rugzak, tas, rok, lang haar,
//    knot, stok, pet) als star aan een bot gehangen extra geometrie;
//  • fietsers: de vier forenzen uit Cyclists.glb op hun eigen stadsfiets (livingCycles, drie stijlen), geposeerd
//    met hun zitoplossing (cyclist.ts seat/drive, hieronder overgezet) per trapstand, plus fietstassen.
// Per frame worden alleen botmatrices opgeslagen (src/lib/peopleLeuven.js); de vertexshader skint zelf.
// Uitvoer: public/models/people/leuven-peds.{json,bin}, leuven-riders.{json,bin}, leuven-peds.webp (atlas).
// Draai: npm run bake:leuven-people (haalt de bronbestanden van de vaste commit op naar .cache/leuven-site/).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { parseGlb, glbImages, glbMaterialImages } from './lib/glbNode.mjs';
import { dilateImageBytes } from './lib/uvDilate.mjs';
import { survivorGait, limb, fitLimb, worldPosition, turnJoint } from '../src/lib/leuven/survivorGait.js';
import { reachHand, kneelHand, shrugHand, fleeHand, KNEEL, LAP_HAND, FLEE_CYCLE } from '../src/lib/snackcorner.js';
import { bicycle, propModel, finish as FINISH } from './lib/leuven/bicycle.mjs';
import { boneLayout, writeBone, PED_PARTS, RIDER_PARTS, BIKE, RIDE_CYCLE } from '../src/lib/peopleLeuven.js';
import { HOLD_HAND, PUSH_HAND } from '../src/lib/crowd.js';
import { drinkLift, MOUTH_HAND } from '../src/lib/students.js';

const SHA = '7978403e6984cc50d215cbc84a6c5d1894a31809';
const CACHE = new URL(`../.cache/leuven-site/${SHA.slice(0, 8)}/`, import.meta.url);
const OUT = new URL('../public/models/people/', import.meta.url);
mkdirSync(CACHE, { recursive: true }); mkdirSync(OUT, { recursive: true });

async function source(path) {
  const file = new URL(path.split('/').pop(), CACHE);
  if (!existsSync(file)) {
    const res = await fetch(`https://raw.githubusercontent.com/bart6114/leuven.site/${SHA}/${path}`);
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(file);
}
await MeshoptSimplifier.ready;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wpos = (o) => o.getWorldPosition(V());

/** Vereenvoudig een indexbuffer naar ~ratio van de driehoeken (bestaande vertices blijven; uv/kleur wegen mee). */
function simplify(index, pos, ratio, attrs = null, stride = 0, weights = null) {
  if (ratio >= 1) return Uint32Array.from(index);
  const target = Math.max(3, Math.floor((index.length * ratio) / 3) * 3);
  const idx = Uint32Array.from(index);
  const out = attrs
    ? MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attrs, stride, weights, null, target, 1)[0]
    : MeshoptSimplifier.simplify(idx, pos, 3, target, 1)[0];
  return out;
}

/** Verzamelt vertices (bind-ruimte) met attributen en twee indexlijsten; compacteert tot de gebruikte vertices. */
function createBuilder({ uv = false, color = false }) {
  const P = [], N = [], UV = [], C = [], SI = [], SW = [], PART = [], HEAD = [], I0 = [], I1 = [];
  return {
    count: () => P.length / 3,
    add(v) {
      P.push(...v.p); N.push(...v.n); if (uv) UV.push(...v.uv); if (color) C.push(...v.c);
      SI.push(...v.si); SW.push(...v.sw); PART.push(v.part); HEAD.push(v.head ? 1 : 0);
      return P.length / 3 - 1;
    },
    tri(lod0, lod1) { I0.push(...lod0); I1.push(...lod1); },
    finish() {
      const n = P.length / 3, used = new Int32Array(n).fill(-1);
      let k = 0; for (const i of [...I0, ...I1]) if (used[i] < 0) used[i] = k++;
      const order = new Int32Array(k); used.forEach((m, i) => { if (m >= 0) order[m] = i; });
      const pick = (src, w, T) => { const out = new T(k * w); for (let m = 0; m < k; m++) for (let j = 0; j < w; j++) out[m * w + j] = src[order[m] * w + j]; return out; };
      const IT = k > 65535 ? Uint32Array : Uint16Array;
      const nrm = pick(N, 3, Float32Array), n8 = new Int8Array(k * 4);
      for (let m = 0; m < k; m++) for (let j = 0; j < 3; j++) n8[m * 4 + j] = Math.round(Math.max(-1, Math.min(1, nrm[m * 3 + j])) * 127);
      const sw = pick(SW, 4, Float32Array), sw8 = new Uint8Array(k * 4);
      for (let m = 0; m < k; m++) { // gewichten naar 8 bit, som exact 255
        const w = [0, 1, 2, 3].map((j) => Math.round(sw[m * 4 + j] * 255)); const d = 255 - w.reduce((a, b) => a + b, 0);
        w[w.indexOf(Math.max(...w))] += d; w.forEach((x, j) => { sw8[m * 4 + j] = x; });
      }
      const out = {
        count: k, position: pick(P, 3, Float32Array), normal: n8, skinIndex: pick(SI, 4, Uint8Array), skinWeight: sw8,
        part: pick(PART, 1, Uint8Array), head: pick(HEAD, 1, Uint8Array),
        index0: IT.from(I0, (i) => used[i]), index1: IT.from(I1, (i) => used[i]),
      };
      if (uv) out.uv = pick(UV, 2, Float32Array);
      if (color) { const c = pick(C, 3, Float32Array); out.color = new Uint8Array(k * 4); for (let m = 0; m < k; m++) { for (let j = 0; j < 3; j++) out.color[m * 4 + j] = Math.round(Math.min(1, c[m * 3 + j]) * 255); out.color[m * 4 + 3] = 255; } }
      return out;
    },
  };
}

function writeSet(name, geo, bones, meta) {
  const chunks = []; let offset = 0; meta.buffers = {};
  const add = (key, arr) => {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (bytes.length % 4)) % 4;
    meta.buffers[key] = { offset, length: arr.length, type: arr.constructor.name.replace('Array', '') };
    chunks.push(bytes, new Uint8Array(pad)); offset += bytes.length + pad;
  };
  add('bones', bones);
  for (const k of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight', 'part', 'head', 'index0', 'index1']) if (geo[k]) add(k, geo[k]);
  meta.vertexCount = geo.count; meta.triangles = { lod0: geo.index0.length / 3, lod1: geo.index1.length / 3 };
  writeFileSync(new URL(`${name}.bin`, OUT), Buffer.concat(chunks));
  writeFileSync(new URL(`${name}.json`, OUT), JSON.stringify(meta, null, 1) + '\n');
  console.log(`${name}: ${geo.count} vertices, LOD0 ${meta.triangles.lod0} / LOD1 ${meta.triangles.lod1} driehoeken, ${meta.bones} botten × ${meta.frames} frames, ${(offset / 1024).toFixed(0)} kB`);
}

// =====================================================================================================================
// Voetgangers: Survivor.glb
// =====================================================================================================================
const survivorBuf = await source('cities/leuven/static/game/Survivor.glb');
const gltf = await parseGlb(survivorBuf);
const scene = gltf.scene;
const idleClip = gltf.animations.find((c) => c.name === 'Idle');
const walkClip = survivorGait(scene, idleClip, 'Walk'); // hun pas: 1,53 m per cyclus op schaal 0,54
const runClip = survivorGait(scene, idleClip, 'Run'); // sprint (snackcorner-dief), vóór schaal en draaiing, net als Walk
const SCALE = 0.54; // leuven.site: figure.scale 0.54 (× size); figuur ~1,73 m
scene.scale.setScalar(SCALE);
scene.rotation.y = Math.PI; // Survivor kijkt naar +z; in de game is vooruit −z
scene.updateMatrixWorld(true);
const bone = (n) => scene.getObjectByName(n);
const skinned = []; scene.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
const bones = skinned[0].skeleton.bones, boneInv = skinned[0].skeleton.boneInverses;
const boneIdx = new Map(bones.map((b, i) => [b, i]));
for (const m of skinned) if (m.skeleton.bones.some((b) => !boneIdx.has(b))) throw new Error(`${m.name}: ander skelet`);
const CANE = bones.length; // synthetisch bot voor de wandelstok
const PED_BONES = bones.length + 1;
const headSet = new Set(); bone('head').traverse((o) => headSet.add(o));

const mixer = new THREE.AnimationMixer(scene);
function setPose(clip, t) {
  mixer.stopAllAction();
  mixer.clipAction(clip).reset().play();
  mixer.setTime(t);
  scene.updateMatrixWorld(true);
}
/** Botmatrices (wereld · inverse bind) van de huidige pose, met optionele hoogte-lift. */
function poseMatrices(lift = 0) {
  const L = new THREE.Matrix4().makeTranslation(0, lift, 0);
  return bones.map((b, i) => L.clone().multiply(b.matrixWorld).multiply(boneInv[i]));
}
function skinPoint(F, si, sw, p, out = V()) {
  out.set(0, 0, 0); const t = V();
  for (let k = 0; k < 4; k++) if (sw[k] > 0) out.addScaledVector(t.copy(p).applyMatrix4(F[si[k]]), sw[k]);
  return out;
}

// --- bronmeshes met onderdeel en atlasvak
const AW = 2048, AH = 1024;
const RECT = {
  head0: [0, 0, 512, 512], head1: [512, 0, 512, 512], head2: [0, 512, 512, 512], head3: [512, 512, 512, 512],
  coat: [1024, 0, 1024, 512], hands: [1024, 512, 512, 512], pants: [1536, 512, 256, 256], shoes: [1792, 512, 256, 256],
  hair: [1536, 768, 256, 256], eyes: [1792, 768, 128, 128], white: [1952, 960, 64, 64],
};
const MESHES = [ // naam, onderdeel, atlasvak, materiaal (voor de beeldbron), LOD0-, LOD1-verhouding
  ['shirt', 'coat', 'coat', 'Cotton work coat', 0.3, 0.05],
  ['Tailored_fittings', 'coat', 'coat', 'Cotton work coat', 0.3, 0.04],
  ['manpants', 'pants', 'pants', 'manpants', 0.7, 0.15],
  ['CanvasCourtShoes', 'shoes', 'shoes', 'Canvas court shoes', 0.15, 0.03],
  ['Hands', 'hands', 'hands', 'Working hands', 0.1, 0.02],
  ['Hazel_eyes', 'eyes', 'eyes', 'Hazel iris and sclera', 1, 0],
  ['RunnerPortrait0', 'head0', 'head0', 'Runner 0 photographed skin', 0.22, 0.05],
  ['RunnerPortrait1', 'head1', 'head1', 'Runner 1 photographed skin', 0.22, 0.05],
  ['RunnerPortrait2', 'head2', 'head2', 'Runner 2 photographed skin', 0.22, 0.05],
  ['RunnerPortrait3', 'head3', 'head3', 'Runner 3 photographed skin', 0.22, 0.05],
  ['RunnerPortrait3_Hair', 'hair3', 'hair', 'Combed black hair', 0.4, 0.1],
];

// --- atlas (ImageMagick): elk bronbeeld in zijn vak; het haar houdt zijn alfa (uitknippen)
{
  const imgs = glbImages(survivorBuf), mats = glbMaterialImages(survivorBuf);
  const dir = new URL('atlas/', CACHE); mkdirSync(dir, { recursive: true });
  const args = ['-size', `${AW}x${AH}`, 'xc:rgba(128,128,128,1)'];
  const done = new Set();
  for (const [name, part, rect, mat] of MESHES) {
    if (done.has(rect)) continue; done.add(rect);
    const im = imgs[mats[mat].image], f = new URL(`${rect}.${im.mimeType === 'image/png' ? 'png' : 'jpg'}`, dir);
    let bytes = im.bytes;
    // portretten: de kleur buiten het UV-eiland doortrekken, anders mengt de UV-naad over het achterhoofd in de mipmaps
    if (/^head\d$/.test(part)) {
      const g = skinned.find((s) => s.name === name).geometry;
      bytes = dilateImageBytes(bytes, im.mimeType, g.attributes.uv.array, g.index.array);
    }
    writeFileSync(f, bytes);
    const [x, y, w, h] = RECT[rect];
    args.push('(', f.pathname, '-resize', `${w}x${h}!`, ')', '-geometry', `+${x}+${y}`, '-compose', rect === 'hair' ? 'Copy' : 'Over', '-composite');
  }
  const [wx, wy, ww, wh] = RECT.white;
  args.push('-compose', 'Copy', '(', '-size', `${ww}x${wh}`, 'xc:white', ')', '-geometry', `+${wx}+${wy}`, '-composite');
  args.push('-quality', '86', new URL('leuven-peds.webp', OUT).pathname);
  execFileSync('magick', args);
}
// gemiddelde helderheid van de broektextuur (de shader verft de grijze broek: kleur / gemiddelde)
const pantsMean = (() => {
  const mats = glbMaterialImages(survivorBuf), im = glbImages(survivorBuf)[mats.manpants.image];
  const f = new URL('atlas/pants-mean.jpg', CACHE); writeFileSync(f, im.bytes);
  return +execFileSync('magick', [f.pathname, '-colorspace', 'Gray', '-format', '%[fx:mean]', 'info:']).toString();
})();

// --- neutrale pose (idle t=0, voeten op de grond) voor accessoires en spilpunten
const shoeMesh = skinned.find((m) => m.name === 'CanvasCourtShoes');
function shoeMinY(F) {
  const g = shoeMesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const map = shoeMesh.skeleton.bones.map((b) => boneIdx.get(b));
  let m = Infinity; const p = V(), o = V();
  for (let i = 0; i < P.count; i += 3) {
    p.fromBufferAttribute(P, i);
    skinPoint(F, [0, 1, 2, 3].map((k) => map[SI.getComponent(i, k)]), [0, 1, 2, 3].map((k) => SW.getComponent(i, k)), p, o);
    m = Math.min(m, o.y);
  }
  return m;
}
setPose(idleClip, 0);
const neutralLift = -shoeMinY(poseMatrices());
const neutralF = poseMatrices(neutralLift);
const liftV = V(0, neutralLift, 0);
const B = (n) => wpos(bone(n)).add(liftV); // botpositie in de neutrale pose
// controle: eigen skinning = three's SkinnedMesh
{
  const m = skinned.find((s) => s.name === 'shirt'), map = m.skeleton.bones.map((b) => boneIdx.get(b)), g = m.geometry;
  let worst = 0; const p = V(), a = V(), b2 = V();
  for (let i = 0; i < g.attributes.position.count; i += 97) {
    p.fromBufferAttribute(g.attributes.position, i);
    skinPoint(poseMatrices(), [0, 1, 2, 3].map((k) => map[g.attributes.skinIndex.getComponent(i, k)]), [0, 1, 2, 3].map((k) => g.attributes.skinWeight.getComponent(i, k)), p, a);
    m.getVertexPosition(i, b2).applyMatrix4(m.matrixWorld);
    worst = Math.max(worst, a.distanceTo(b2));
  }
  if (worst > 1e-4) throw new Error(`skinning wijkt af: ${worst}`);
}

const ped = createBuilder({ uv: true });
const neutralPts = { head: [], coat: [] }; // voor de maten van de accessoires
for (const [name, part, rect, , r0, r1] of MESHES) {
  const m = skinned.find((s) => s.name === name);
  if (!m) throw new Error(`Survivor.glb: ${name} ontbreekt`);
  const g = m.geometry, P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const map = m.skeleton.bones.map((b) => boneIdx.get(b));
  const [rx, ry, rw, rh] = RECT[rect];
  const uvScale = part === 'hands' ? 0.5 : 1; // KHR_texture_transform: vier handkaarten, kwadrant per portret (shader)
  const base = ped.count();
  for (let i = 0; i < P.count; i++) {
    const si = [0, 1, 2, 3].map((k) => map[SI.getComponent(i, k)]), sw = [0, 1, 2, 3].map((k) => SW.getComponent(i, k));
    let headW = 0; si.forEach((b, k) => { if (headSet.has(bones[b])) headW += sw[k]; });
    const u = U.getX(i) * uvScale, v = U.getY(i) * uvScale;
    if (u < -0.01 || u > 1.01 || v < -0.01 || v > 1.01) throw new Error(`${name}: uv buiten 0..1 (${u}, ${v})`);
    ped.add({
      p: [P.getX(i), P.getY(i), P.getZ(i)], n: [Nn.getX(i), Nn.getY(i), Nn.getZ(i)],
      uv: [(rx + u * rw) / AW, (ry + v * rh) / AH], si, sw, part: PED_PARTS[part], head: headW > 0.5,
    });
    if (i % 7 === 0 && (part === 'head0' || part === 'coat')) {
      const q = skinPoint(neutralF, si, sw, V(P.getX(i), P.getY(i), P.getZ(i)));
      (part === 'head0' ? (headW > 0.5 ? neutralPts.head : []) : neutralPts.coat).push(q);
    }
  }
  const idx = Array.from(g.index.array);
  const pos = new Float32Array(P.array), uvs = new Float32Array(U.array);
  const lod0 = simplify(idx, pos, r0, uvs, 2, [0.6, 0.6]);
  const lod1 = r1 > 0 ? simplify(Array.from(lod0), pos, r1 / r0, uvs, 2, [0.3, 0.3]) : [];
  ped.tri(Array.from(lod0, (i) => i + base), Array.from(lod1, (i) => i + base));
}

// --- accessoires (onze Kenney-onderdelen, op de Survivor-maten) — modelruimte in de neutrale pose
const chest = B('torso'), hips = B('pelvis'), head = B('head');
const extentNear = (pts, y0, dy, axis, sign) => sign * Math.max(...pts.filter((p) => Math.abs(p.y - y0) < dy).map((p) => sign * p.getComponent(axis)));
const backZ = extentNear(neutralPts.coat, chest.y + 0.08, 0.08, 2, 1); // rug = +z
const sideX = extentNear(neutralPts.coat, hips.y + 0.05, 0.08, 0, 1);
const hb = new THREE.Box3().setFromPoints(neutralPts.head), hc = hb.getCenter(V()), hs = hb.getSize(V());
const hipHalf = Math.abs(B('legupL').x - hips.x) + 0.085;
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const merge = (geos) => { const p = [], ix = []; let b = 0; for (const gg of geos) { const g2 = gg.index ? gg : gg; p.push(...g2.attributes.position.array); for (const i of g2.index.array) ix.push(b + i); b += g2.attributes.position.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(ix); o.computeVertexNormals(); return o; };
const skirtTop = hips.y + 0.06, skirtBot = Math.max(0.3, hips.y - 0.32);
function longHairGeo() {
  const rx = hs.x / 2 + 0.025, ry = hs.y * 0.55, rz = hs.z / 2 + 0.025, cy = hb.max.y - hs.y * 0.45;
  const cap = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI, 0, Math.PI * 0.72).scale(rx, ry, rz).translate(hc.x, cy, hc.z);
  const tailTop = cy - ry * 0.55, tailH = 0.22;
  const tail = new THREE.CylinderGeometry(rx * 0.92, rx * 0.62, tailH, 12, 2, true, -Math.PI / 2, Math.PI).scale(1, 1, 0.55).translate(hc.x, tailTop - tailH / 2, hc.z + rz * 0.55);
  return merge([cap, tail]);
}
/** Pet: bolle kap die om het hoofd sluit (geen platte plaat: bij een gebogen hoofd bleef die als blok boven het haar staan) + gebogen klep voor. */
function capGeo() {
  const rx = hs.x / 2 + 0.018, rz = hs.z / 2 + 0.018, ry = hs.y * 0.44, cy = hb.max.y - ry + 0.012, TH = Math.PI * 0.42;
  const dome = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, TH).scale(rx, ry, rz).translate(hc.x, cy, hc.z);
  const rimY = cy + ry * Math.cos(TH), rimR = Math.sin(TH);
  // klep: halve ring aan de voorkant (−z), iets omhoog gekanteld zodat hij bij een gebogen hoofd het gezicht niet bedekt
  const brim = new THREE.CylinderGeometry(rimR * rz + 0.05, rimR * rz - 0.004, 0.012, 14, 1, false, Math.PI - 0.9, 1.8).scale(rx / rz, 1, 1)
    .translate(0, 0, -rimR * rz * 0.12).rotateX(0.14).translate(hc.x, rimY - 0.004, hc.z);
  return merge([dome, brim]);
}
const ACCESSORIES = [
  { part: 'backpack', bone: 'torso', geo: merge([box(0.3, 0.38, 0.13, 0, chest.y + 0.02, backZ + 0.06)]) },
  { part: 'shoulderbag', bone: 'pelvis', geo: merge([box(0.07, 0.22, 0.26, sideX + 0.04, hips.y + 0.02, 0.0)]) },
  { part: 'skirt', bone: 'pelvis', skirt: true, geo: (() => { const g = new THREE.CylinderGeometry(hipHalf + 0.03, hipHalf + 0.1, skirtTop - skirtBot, 28, 6, true).scale(1, 1, 0.9).translate(hips.x, (skirtTop + skirtBot) / 2, hips.z + 0.01); g.computeVertexNormals(); return g; })() },
  { part: 'longhair', bone: 'head', head: true, geo: longHairGeo() },
  { part: 'bun', bone: 'head', head: true, geo: merge([new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.9, 1).translate(hc.x, hb.max.y - 0.05, hb.max.z + 0.02)]) },
  { part: 'cane', bone: null, geo: merge([new THREE.CylinderGeometry(0.016, 0.016, 1, 6).translate(0, 0.5, 0)]) },
  { part: 'cap', bone: 'head', head: true, geo: capGeo() },
];
{
  const [wx, wy, ww, wh] = RECT.white, white = [(wx + ww / 2) / AW, (wy + wh / 2) / AH];
  const legL = boneIdx.get(bone('legupL')), legR = boneIdx.get(bone('legupR')), pelvisI = boneIdx.get(bone('pelvis'));
  for (const acc of ACCESSORIES) {
    const g = acc.geo, P = g.attributes.position, Nn = g.attributes.normal, base = ped.count();
    for (let i = 0; i < P.count; i++) {
      const p = V().fromBufferAttribute(P, i), n = V().fromBufferAttribute(Nn, i);
      let si = [CANE, 0, 0, 0], sw = [1, 0, 0, 0];
      if (acc.bone) {
        si = [boneIdx.get(bone(acc.bone)), 0, 0, 0];
        if (acc.skirt) { // rok: onderaan meer met het bovenbeen aan dezelfde kant mee (voorkomt dat benen erdoor steken)
          const t = Math.min(1, Math.max(0, (skirtTop - p.y) / (skirtTop - skirtBot)));
          const side = Math.min(1, Math.abs(p.x - hips.x) / hipHalf), w = 0.65 * t * (0.35 + 0.65 * side);
          si = [pelvisI, p.x > hips.x === (B('legupL').x > hips.x) ? legL : legR, 0, 0]; sw = [1 - w, w, 0, 0];
        }
      }
      // bind-ruimte: de inverse van de gemengde botmatrix in de neutrale pose, zodat de vertex daar precies op p staat
      const M = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      if (acc.bone) si.forEach((b, k) => { if (sw[k] > 0) for (let e = 0; e < 16; e++) M.elements[e] += neutralF[b].elements[e] * sw[k]; });
      else M.identity();
      const inv = M.clone().invert(), bind = p.clone().applyMatrix4(inv), nb = n.clone().transformDirection(inv);
      ped.add({ p: bind.toArray(), n: nb.toArray(), uv: white, si, sw, part: PED_PARTS[acc.part], head: !!acc.head });
    }
    const idx = Array.from(g.index.array, (i) => i + base);
    ped.tri(idx, acc.part === 'cane' || acc.part === 'bun' ? idx : Array.from(simplify(Array.from(g.index.array), new Float32Array(P.array), 0.5), (i) => i + base));
  }
}
// --- clips: botmatrices per frame
const FRAMES = { walk: 32, idle: 36, push: 32, hold: 32, drink: 24, reach: 24, shrug: 16, flee: 24, kneel: 24 };
const arms = Object.fromEntries(['L', 'R'].map((s) => { setPose(idleClip, 0); return [s, limb(bone('armup' + s), bone('armlo' + s), bone('ikhand' + s))]; }));
const rightSide = B('ikhandR').x > 0 ? 'R' : 'L', leftSide = rightSide === 'R' ? 'L' : 'R';
let handMiss = 0;
function reach(side, target) {
  const s = Math.sign(B('ikhand' + side).x) || 1;
  fitLimb(arms[side], target.clone().sub(liftV), V(s * 0.6, -0.5, 0.5));
  scene.updateMatrixWorld(true);
  handMiss = Math.max(handMiss, wpos(bone('ikhand' + side)).add(liftV).distanceTo(target));
}
const pushT = (side) => V(Math.sign(B('ikhand' + side).x) * PUSH_HAND.x, PUSH_HAND.y, PUSH_HAND.z);
const holdT = () => V(HOLD_HAND.x, HOLD_HAND.y, HOLD_HAND.z);
const restHand = (() => { setPose(idleClip, 0); return B('ikhand' + rightSide); })();
const clipDefs = [
  ['walk', (f, n) => setPose(walkClip, f / n), false],
  ['idle', (f, n) => setPose(idleClip, (idleClip.duration * f) / n), true],
  ['push', (f, n) => { setPose(walkClip, f / n); reach(leftSide, pushT(leftSide)); reach(rightSide, pushT(rightSide)); }, false],
  ['hold', (f, n) => { setPose(walkClip, f / n); reach(rightSide, holdT()); }, false],
  ['drink', (f, n) => { setPose(idleClip, 0); const k = drinkLift(f / n); reach(rightSide, restHand.clone().lerp(V(MOUTH_HAND.x, MOUTH_HAND.y + 0.08, MOUTH_HAND.z), k)); }, true],
];
// --- snackcorner (src/lib/snackcorner.js): handposities in modelruimte (na de lift), dus eigen lift per frame vooraf
const restPose = (() => { setPose(idleClip, 0); const all = []; scene.traverse((o) => { if (o.isBone) all.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); }); return all; })();
/** Alle botten terug naar de neutrale pose: niet elk bot zit in de idle-clip, dus anders stapelen de aanpassingen op. */
function rest(clip = idleClip, t = 0) {
  for (const [b, p, q, sc] of restPose) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(sc); }
  setPose(clip, t);
}
const legs = Object.fromEntries(['L', 'R'].map((s) => { setPose(idleClip, 0); return [s, limb(bone('legup' + s), bone('leglo' + s), bone('ikfoot' + s))]; }));
const meshMinY = (name, F) => {
  const m = skinned.find((q) => q.name === name), g = m.geometry, map = m.skeleton.bones.map((b) => boneIdx.get(b));
  const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; let lo = Infinity; const p = V(), o = V();
  for (let i = 0; i < P.count; i += 3) {
    p.fromBufferAttribute(P, i);
    skinPoint(F, [0, 1, 2, 3].map((k) => map[SI.getComponent(i, k)]), [0, 1, 2, 3].map((k) => SW.getComponent(i, k)), p, o);
    lo = Math.min(lo, o.y);
  }
  return lo;
};
const H = (h) => V(h.x, h.y, h.z);
const sideSign = (side) => Math.sign(B('ikhand' + side).x) || 1;
/** Hand naar een doel in de gelifte modelruimte; `lift` = de lift die dit frame krijgt. */
function reachLift(side, target, lift) {
  fitLimb(arms[side], target.clone().sub(V(0, lift, 0)), V(sideSign(side) * 0.6, -0.5, 0.5));
  scene.updateMatrixWorld(true);
  handMiss = Math.max(handMiss, wpos(bone('ikhand' + side)).add(V(0, lift, 0)).distanceTo(target));
}
const mirrorX = (h, side) => V(Math.abs(h.x) * sideSign(side), h.y, h.z);
const groundLift = () => -shoeMinY(poseMatrices());
let kneelLift = 0;
function kneelPose(phase) {
  rest();
  // heup omlaag en iets naar achter (zitten op de hielen), romp en hoofd voorover
  for (const n of ['waist', 'pelvis']) { const b = bone(n); worldPosition(b, wpos(b).add(V(0, -KNEEL.drop, KNEEL.back))); }
  scene.updateMatrixWorld(true);
  const fwd = V(0, 0, -1);
  turnJoint(bone('waist'), V(-1, 0, 0), KNEEL.lean); turnJoint(bone('neck'), V(-1, 0, 0), KNEEL.bow);
  scene.updateMatrixWorld(true);
  for (const s of ['L', 'R']) {
    const hip = wpos(bone('legup' + s)), { upper, lower } = legs[s];
    const dy = Math.min(upper - 0.01, hip.y - KNEEL.kneeY), knee = hip.clone().add(fwd.clone().multiplyScalar(Math.sqrt(upper ** 2 - dy ** 2))).setY(KNEEL.kneeY);
    const ay = KNEEL.ankleY - KNEEL.kneeY, ankle = knee.clone().add(V(0, ay, Math.sqrt(Math.max(0, lower ** 2 - ay ** 2))));
    fitLimb(legs[s], ankle, knee.clone().sub(hip).setY(0).add(V(0, -0.2, 0)));
    // voet gestrekt (wreef op de grond): in het verlengde van het scheenbeen
    const foot = bone('ikfoot' + s), parent = foot.parent.getWorldQuaternion(new THREE.Quaternion());
    foot.quaternion.premultiply(parent.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(V(-1, 0, 0), -KNEEL.foot)).multiply(parent));
    scene.updateMatrixWorld(true);
  }
  const F = poseMatrices();
  kneelLift = -Math.min(meshMinY('manpants', F), shoeMinY(F));
  reachLift(leftSide, mirrorX(LAP_HAND, leftSide), kneelLift);
  reachLift(rightSide, mirrorX(kneelHand(phase), rightSide), kneelLift);
}
clipDefs.push(
  ['reach', (f, n) => { rest(); reachLift(rightSide, mirrorX(reachHand(f / n), rightSide), groundLift()); }, true],
  ['shrug', (f, n) => { rest(); const L = groundLift(); for (const s of [leftSide, rightSide]) reachLift(s, mirrorX(shrugHand(1, f / n), s), L); }, true],
  ['flee', (f, n) => {
    rest(runClip, f / n); const L = -Math.min(0, shoeMinY(poseMatrices()));
    for (const s of [leftSide, rightSide]) { const h = fleeHand(s === rightSide ? 1 : -1, f / n); reachLift(s, V(Math.abs(h.x) * sideSign(s), h.y, h.z), L); }
  }, false],
  ['kneel', (f, n) => kneelPose(f / n), 'kneel'],
);
const totalFrames = clipDefs.reduce((s, [n]) => s + FRAMES[n], 0);
const pedLayout = boneLayout(PED_BONES, totalFrames);
const pedBones = new Float32Array(pedLayout.width * pedLayout.height * 4);
const pedClips = {}; let start = 0;
for (const [name, pose, ground] of clipDefs) {
  pedClips[name] = { start, frames: FRAMES[name] };
  for (let f = 0; f < FRAMES[name]; f++) {
    pose(f, FRAMES[name]);
    const lift = ground === 'kneel' ? kneelLift : ground ? -shoeMinY(poseMatrices()) : name === 'walk' ? 0 : -Math.min(0, shoeMinY(poseMatrices()));
    const F = poseMatrices(lift);
    F.forEach((m, b) => writeBone(pedBones, pedLayout, b, start + f, m.elements));
    // wandelstok: eenheidscilinder van de grond (iets vóór de hand) naar de rechterhand
    const top = wpos(bone('ikhand' + rightSide)).add(V(0, lift, 0)), bot = V(top.x + 0.02, 0, top.z - 0.12);
    const d = top.clone().sub(bot), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    writeBone(pedBones, pedLayout, CANE, start + f, new THREE.Matrix4().compose(bot, q, V(1, d.length(), 1)).elements);
  }
  start += FRAMES[name];
}
const pedGeo = ped.finish();
const headBind = V().setFromMatrixPosition(boneInv[boneIdx.get(bone('head'))].clone().invert());
const hipBind = V().setFromMatrixPosition(boneInv[boneIdx.get(bone('pelvis'))].clone().invert());
writeSet('leuven-peds', pedGeo, pedBones, {
  source: `leuven.site@${SHA.slice(0, 8)} Survivor.glb`, bones: PED_BONES, frames: totalFrames, layout: pedLayout, clips: pedClips,
  cycle: { walk: 1.53, push: 1.53, hold: 1.53, flee: FLEE_CYCLE }, idleSeconds: idleClip.duration, height: +(hb.max.y).toFixed(3),
  pivots: { head: headBind.toArray(), headBone: boneIdx.get(bone('head')), hip: hipBind.toArray(), hipBone: boneIdx.get(bone('pelvis')) },
  atlas: { file: 'leuven-peds.webp', width: AW, height: AH, rects: RECT, pantsMean: +pantsMean.toFixed(3) },
});
console.log(`  hand mist duwbeugel/lijn/glas max ${(handMiss * 100).toFixed(1)} cm, kruin ${hb.max.y.toFixed(2)} m`);

// =====================================================================================================================
// Fietsers: Cyclists.glb (vier forenzen) op de stadsfiets (livingCycles)
// =====================================================================================================================
const cyc = await parseGlb(await source('cities/leuven/static/game/Cyclists.glb'));
cyc.scene.updateMatrixWorld(true);
// Leuven: +X vooruit, +Z rechts → game: vooruit −z, rechts +x
const C = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1), Ci = C.clone().invert();
const NAMES = ['Torso', 'Head', ...[-1, 1].flatMap((s) => ['Arm', 'Forearm', 'Palm', 'Thigh', 'Shin', 'Shoe'].map((n) => `${n} ${s}`))];
const CRANKS = NAMES.length, PEDAL = { '-1': CRANKS + 1, 1: CRANKS + 2 }, STATIC = CRANKS + 3, RIDER_BONES = CRANKS + 4;
const rider = createBuilder({ color: true });
const pivots = {}, coatLum = [];
for (let style = 0; style < 4; style++) {
  const m = cyc.scene.getObjectByName(`Commuter${style}`);
  const g = m.geometry, P = g.attributes.position, Nn = g.attributes.normal, Cc = g.attributes.color, Fin = g.attributes._finish, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const map = m.skeleton.bones.map((b) => {
    const name = b.name.replace(/(-?1)$/, ' $1'), i = NAMES.indexOf(name);
    if (i < 0) throw new Error(`Cyclists.glb: onbekend bot ${b.name}`);
    pivots[name] = wpos(b).toArray();
    return i;
  });
  const base = rider.count();
  let lumSum = 0, lumN = 0;
  for (let i = 0; i < P.count; i++) {
    if (Fin && Math.round(Fin.getX(i)) === FINISH.outerwear) { lumSum += 0.3 * Cc.getX(i) + 0.59 * Cc.getY(i) + 0.11 * Cc.getZ(i); lumN++; }
    const p = V().fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(C), n = V().fromBufferAttribute(Nn, i).transformDirection(C);
    const coat = Fin && Math.round(Fin.getX(i)) === FINISH.outerwear;
    rider.add({ p: p.toArray(), n: n.toArray(), c: [Cc.getX(i), Cc.getY(i), Cc.getZ(i)], si: [0, 1, 2, 3].map((k) => map[SI.getComponent(i, k)]), sw: [0, 1, 2, 3].map((k) => SW.getComponent(i, k)), part: RIDER_PARTS[(coat ? 'coat' : 'rider') + style] });
  }
  coatLum.push(+(lumSum / Math.max(1, lumN)).toFixed(4));
  const street = m.userData.streetTriangles ?? g.index.count / 3; // Blender zet het fijne detail achteraan
  const lod0 = Array.from(g.index.array.slice(0, street * 3));
  const pos = new Float32Array(P.array), col = new Float32Array(Cc.array.length / Cc.itemSize * 3);
  for (let i = 0; i < Cc.count; i++) { col[i * 3] = Cc.getX(i); col[i * 3 + 1] = Cc.getY(i); col[i * 3 + 2] = Cc.getZ(i); }
  const lod1 = simplify(lod0, pos, 0.14, col, 3, [0.5, 0.5, 0.5]);
  rider.tri(lod0.map((i) => i + base), Array.from(lod1, (i) => i + base));
}
// fietsen: drie stijlen (frame + vork), wielen en trapas één keer; LOD1 = hun 'verre' versie (close=false)
function addPiece(geo, part, boneI, lodMask) {
  const P = geo.attributes.position, Nn = geo.attributes.normal, Cc = geo.attributes.color, base = rider.count();
  const fin = geo.attributes.finishKind;
  for (let i = 0; i < P.count; i++) {
    const p = V().fromBufferAttribute(P, i).applyMatrix4(C), n = V().fromBufferAttribute(Nn, i).transformDirection(C);
    rider.add({ p: p.toArray(), n: n.toArray(), c: [Cc.getX(i), Cc.getY(i), Cc.getZ(i)], si: [boneI, 0, 0, 0], sw: [1, 0, 0, 0], part: typeof part === 'function' ? part(i, Cc, fin) : part });
  }
  const idx = Array.from(geo.index.array, (i) => i + base);
  rider.tri(lodMask & 1 ? idx : [], lodMask & 2 ? idx : []);
}
const FRAME_RGB = ['#427a86', '#a35036', '#b39245'].map((h) => new THREE.Color(h));
for (const close of [true, false]) {
  const lodMask = close ? 1 : 2;
  for (let style = 0; style < 3; style++) {
    const m = propModel(close), mv = { rear: propModel(close), front: propModel(close), cranks: propModel(close), fork: propModel(close) };
    bicycle(m, 0, style, false, close, mv);
    const paint = (i, Cc, fin) => {
      const c = new THREE.Color(Cc.getX(i), Cc.getY(i), Cc.getZ(i));
      const isPaint = Math.round(fin.getX(i)) === FINISH.enamel && Math.abs(c.r - FRAME_RGB[style].r) + Math.abs(c.g - FRAME_RGB[style].g) + Math.abs(c.b - FRAME_RGB[style].b) < 0.02;
      return RIDER_PARTS[(isPaint ? 'paint' : 'bike') + style];
    };
    addPiece(m.finish(), paint, STATIC, lodMask);
    addPiece(mv.fork.finish(), paint, STATIC, lodMask);
    if (style === 0) {
      addPiece(mv.rear.finish(), RIDER_PARTS.rearWheel, STATIC, lodMask);
      addPiece(mv.front.finish(), RIDER_PARTS.frontWheel, STATIC, lodMask);
      // cranks draaien om de trapas: geometrie rond (axle, 0.318) in de bind-ruimte, bot zet hem op zijn plek
      addPiece(mv.cranks.finish(), RIDER_PARTS.drive, CRANKS, lodMask);
    }
  }
  for (const s of [-1, 1]) {
    const pm = propModel(close);
    pm.box(0, 0, 0, 0.096, 0.019, 0.102, '#1b2020');
    pm.box(0.049, 0, 0, 0.005, 0.012, 0.062, '#d39832');
    addPiece(pm.finish(), RIDER_PARTS.drive, PEDAL[s], lodMask);
  }
  // fietstassen (Groningen): twee tassen aan de drager, kleur per figuur
  const pm = propModel(close);
  for (const s of [-1, 1]) {
    pm.box(-0.56, 0.585, s * 0.15, 0.34, 0.3, 0.12, '#ffffff');
    pm.box(-0.56, 0.74, s * 0.11, 0.3, 0.02, 0.06, '#ffffff'); // klep over de drager
  }
  addPiece(pm.finish(), RIDER_PARTS.pannier, STATIC, lodMask);
}
// cranks: de geometrie staat al op de trapas; het bot draait om (axle, 0.318)
const AXLE = V(-0.02, 0.318, 0);

// --- rijhouding (overgezet uit leuven.site cyclist.ts: drive + seat, stuur recht)
const down = V(0, -1, 0), rollAxis = V(0, 0, 1), stem = 0.42, stroke = 0.161;
function riderPose(angle, support, speed = 4) {
  const T = Object.fromEntries([...NAMES, 'Pedal -1', 'Pedal 1'].map((n) => [n, new THREE.Object3D()]));
  for (const s of [-1, 1]) T[`Pedal ${s}`].position.set(AXLE.x + s * stroke * Math.cos(angle), 0.318 - s * stroke * Math.sin(angle), s * 0.118);
  const torso = T.Torso, headB = T.Head, effort = (1 - support) * Math.min(speed / 3, 1);
  torso.position.set(-0.139, 1.019, 0);
  torso.rotation.set(effort * Math.sin(angle) * 0.016, effort * Math.cos(angle) * 0.026, 0);
  headB.position.set(0.237, 0.588, 0).applyQuaternion(torso.quaternion).add(torso.position);
  headB.rotation.set(0, 0, -0.055);
  const span = V(), hinge = V();
  for (const sign of [-1, 1]) {
    const arm = T[`Arm ${sign}`], forearm = T[`Forearm ${sign}`], palm = T[`Palm ${sign}`];
    const upper = T[`Thigh ${sign}`], lower = T[`Shin ${sign}`], shoe = T[`Shoe ${sign}`], pedal = T[`Pedal ${sign}`];
    const hand = V(0.31 - stem, 1.067, sign * 0.204).add(V(stem, 0, 0));
    palm.position.copy(hand);
    arm.position.set(0.197, 0.424, sign * 0.181).applyQuaternion(torso.quaternion).add(torso.position);
    span.subVectors(hand, arm.position);
    const d = span.length(), a = (0.263 ** 2 - 0.255 ** 2 + d * d) / (2 * d);
    span.normalize();
    hinge.set(-0.75, -0.24, 0.55 * sign);
    hinge.addScaledVector(span, -span.dot(hinge)).normalize().multiplyScalar(Math.sqrt(Math.max(0, 0.263 ** 2 - a * a))).addScaledVector(span, a);
    arm.quaternion.setFromUnitVectors(down, span.copy(hinge).normalize());
    forearm.position.addVectors(arm.position, hinge);
    forearm.quaternion.setFromUnitVectors(down, span.subVectors(hand, forearm.position).normalize());
    const foot = sign > 0 ? support : 0;
    const pitch = -0.066 - sign * (0.096 * Math.sin(angle) + 0.046 * Math.cos(angle));
    const ball = span.set(0.046, -0.1, 0).applyAxisAngle(rollAxis, pitch);
    shoe.position.set(THREE.MathUtils.lerp(pedal.position.x - ball.x, -0.175, foot), THREE.MathUtils.lerp(pedal.position.y - ball.y, 0.197, foot), sign * (0.118 + 0.099 * foot));
    shoe.rotation.z = THREE.MathUtils.lerp(pitch, -0.96, foot);
    upper.position.set(-0.139, 1.019 - 0.02 * foot, sign * 0.118);
    span.subVectors(shoe.position, upper.position);
    const length = span.length();
    span.normalize();
    hinge.set(1, 0, sign * 0.08);
    hinge.addScaledVector(span, -span.dot(hinge)).normalize().multiplyScalar(Math.sqrt(Math.max(0, 0.423 ** 2 - (length / 2) ** 2))).addScaledVector(span, length / 2);
    upper.quaternion.setFromUnitVectors(down, span.copy(hinge).normalize());
    lower.position.addVectors(upper.position, hinge);
    lower.quaternion.setFromUnitVectors(down, span.subVectors(shoe.position, lower.position).normalize());
  }
  const out = [];
  const conv = (M) => C.clone().multiply(M).multiply(Ci);
  for (const n of NAMES) {
    const o = T[n]; o.updateMatrix();
    out.push(conv(o.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(...V(...pivots[n]).negate().toArray()))));
  }
  const crank = new THREE.Matrix4().makeTranslation(AXLE.x, AXLE.y, 0).multiply(new THREE.Matrix4().makeRotationZ(-angle)).multiply(new THREE.Matrix4().makeTranslation(-AXLE.x, -AXLE.y, 0));
  out.push(conv(crank));
  for (const s of [-1, 1]) { T[`Pedal ${s}`].updateMatrix(); out.push(conv(T[`Pedal ${s}`].matrix)); }
  out.push(new THREE.Matrix4());
  return out;
}
const RFRAMES = { ride: 16, stop: 2 };
const riderLayout = boneLayout(RIDER_BONES, RFRAMES.ride + RFRAMES.stop);
const riderBones = new Float32Array(riderLayout.width * riderLayout.height * 4);
for (let f = 0; f < RFRAMES.ride; f++) riderPose((f / RFRAMES.ride) * Math.PI * 2, 0).forEach((m, b) => writeBone(riderBones, riderLayout, b, f, m.elements));
for (let f = 0; f < RFRAMES.stop; f++) riderPose(Math.PI * 0.75, 1).forEach((m, b) => writeBone(riderBones, riderLayout, b, RFRAMES.ride + f, m.elements));
const riderGeo = rider.finish();
writeSet('leuven-riders', riderGeo, riderBones, {
  source: `leuven.site@${SHA.slice(0, 8)} Cyclists.glb + livingCycles`, bones: RIDER_BONES, frames: RFRAMES.ride + RFRAMES.stop, layout: riderLayout,
  clips: { ride: { start: 0, frames: RFRAMES.ride }, stop: { start: RFRAMES.ride, frames: RFRAMES.stop } },
  cycle: { ride: +RIDE_CYCLE.toFixed(4) }, coatLum,
  wheels: { r: BIKE.wheelR, turns: BIKE.wheelTurns, rear: [0, BIKE.wheelR, BIKE.rearZ], front: [0, BIKE.wheelR, BIKE.frontZ] },
});
