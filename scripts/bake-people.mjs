// Bakt het Kenney-personage (public/models/character/) naar een vertex-animatietextuur voor de mensfiguren:
// loopcyclus, idle en een procedurele fietshouding met trapcyclus (2-bot-IK naar stuur en pedalen), plus rugzak en
// schoudertas als extra vertices. Uitvoer: public/models/people/people.json + people.bin. Draai: npm run bake:people
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { createWalkClip, selectAnimationClip } from '../src/character.js';
import { vatLayout, vatTexel, dedupeVertices, clusterDecimate } from '../src/lib/people.js';

// FBXLoader verwacht een DOM voor eventuele ingesloten texturen; die gebruiken we niet.
globalThis.self ??= globalThis;
globalThis.window ??= globalThis;
globalThis.document ??= { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) };
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');

const SRC = new URL('../public/models/character/', import.meta.url);
const OUT = new URL('../public/models/people/', import.meta.url);
const FRAMES = { walk: 16, idle: 8, ride: 12 };
const HEIGHT = 1.76, HEAD_SCALE = 0.72;
// Fietsmaat gelijk aan src/traffic.js (bikeGeometries, op de korte Kenney-benen afgestemd): zadel boven op y 0.6 bij
// z 0.2, stuurhandvatten y 0.82 bij z −0.3, trapas rond z 0. De heup-bone ligt ~5 cm boven het zadel.
const BIKE = { seat: new THREE.Vector3(0, 0.65, 0.2), bar: { y: 0.82, z: -0.3, x: 0.2 }, crankZ: 0, crankR: 0.12 };

const loader = new FBXLoader();
const load = (f) => { const b = readFileSync(new URL(f, SRC)); return loader.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); };
const model = load('characterMedium.fbx');
const clipsOf = (f, name) => selectAnimationClip(load(f).animations, name);
const idleClip = clipsOf('idle.fbx', 'idle'), runClip = clipsOf('run.fbx', 'run');
const walkClip = createWalkClip(runClip, idleClip);

let skinned; model.traverse((o) => { if (o.isSkinnedMesh) skinned = o; });
const bone = (n) => model.getObjectByName(n);
model.rotation.y = Math.PI; // Kenney kijkt naar +z; in de game is vooruit −z
model.updateMatrixWorld(true);
{
  const box = new THREE.Box3().setFromObject(model);
  model.scale.setScalar(HEIGHT / (box.max.y - box.min.y));
  model.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(model), c = b2.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -b2.min.y, -c.z);
}
const basePos = model.position.clone();
const mixer = new THREE.AnimationMixer(model);

// ---------- unieke vertices (positie + uv) en accessoires
const g = skinned.geometry, P = g.attributes.position, U = g.attributes.uv;
const keys = []; for (let i = 0; i < P.count; i++) keys.push([P.getX(i), P.getY(i), P.getZ(i), U.getX(i), U.getY(i)].map((v) => v.toFixed(5)).join());
const { unique, index: bodyIndex } = dedupeVertices(keys);
const bodyCount = unique.length;

function setPose(clip, t) {
  mixer.stopAllAction();
  const a = mixer.clipAction(clip); a.reset().play();
  mixer.setTime(t);
  bone('Head').scale.setScalar(HEAD_SCALE);
  model.position.copy(basePos);
  model.updateMatrixWorld(true);
}
const tmp = new THREE.Vector3();
function bodyPositions() {
  const out = new Float32Array(bodyCount * 3);
  unique.forEach((src, v) => { skinned.getVertexPosition(src, tmp).applyMatrix4(skinned.matrixWorld); tmp.toArray(out, v * 3); });
  return out;
}

// Neutrale pose voor accessoire-plaatsing en de LOD-clustering
setPose(idleClip, 0);
const neutral = bodyPositions();
function extentNear(y0, dy, axis, sign) {
  let m = -Infinity;
  for (let v = 0; v < bodyCount; v++) if (Math.abs(neutral[v * 3 + 1] - y0) < dy) m = Math.max(m, sign * neutral[v * 3 + axis]);
  return sign * m;
}
const wpos = (n) => bone(n).getWorldPosition(new THREE.Vector3());
const chest = wpos('UpperChest'), hips = wpos('Hips');
const backZ = extentNear(chest.y - 0.05, 0.08, 2, 1); // rug = +z
const sideX = extentNear(hips.y, 0.08, 0, 1);
const accessories = [
  // rugzak tegen de rug, star aan UpperChest
  { part: 1, bone: 'UpperChest', geo: new THREE.BoxGeometry(0.3, 0.36, 0.13).translate(0, chest.y - 0.07, backZ + 0.055) },
  // schoudertas op de heup, star aan Hips
  { part: 2, bone: 'Hips', geo: new THREE.BoxGeometry(0.07, 0.2, 0.25).translate(sideX + 0.045, hips.y + 0.04, 0.02) },
];
const accVerts = []; // {part, bone, p0}
const accIndex = [];
for (const acc of accessories) {
  const geo = acc.geo; const base = bodyCount + accVerts.length;
  for (let i = 0; i < geo.attributes.position.count; i++) accVerts.push({ part: acc.part, bone: acc.bone, p0: new THREE.Vector3().fromBufferAttribute(geo.attributes.position, i) });
  for (const i of geo.index.array) accIndex.push(base + i);
}
const accBind = new Map(accessories.map((a) => [a.bone, bone(a.bone).matrixWorld.clone().invert()]));
const vertexCount = bodyCount + accVerts.length;

// ---------- fietshouding: torso voorover, 2-bot-IK voor armen (stuur) en benen (pedalen)
const qWorld = (o) => o.getWorldQuaternion(new THREE.Quaternion());
function rotateWorld(b, q) {
  const parentQ = qWorld(b.parent).invert();
  b.quaternion.copy(parentQ.multiply(q.clone().multiply(qWorld(b))));
  b.updateMatrixWorld(true);
}
function aim(b, from, to) { rotateWorld(b, new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize())); }
function twoBone(rootN, midN, endN, target, pole) {
  const A = wpos(rootN), B = wpos(midN), C = wpos(endN);
  const l1 = A.distanceTo(B), l2 = B.distanceTo(C);
  const d = Math.min(Math.max(A.distanceTo(target), 1e-4), (l1 + l2) * 0.999);
  const dir = target.clone().sub(A).normalize();
  const pd = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const ang = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const Bt = A.clone().add(dir.clone().multiplyScalar(Math.cos(ang) * l1).add(pd.multiplyScalar(Math.sin(ang) * l1)));
  aim(bone(rootN), B.clone().sub(A), Bt.sub(A));
  const B2 = wpos(midN), C2 = wpos(endN);
  aim(bone(midN), C2.clone().sub(B2), target.clone().sub(B2));
}
let crankY = 0;
const legLen = wpos('LeftUpLeg').distanceTo(wpos('LeftLeg')) + wpos('LeftLeg').distanceTo(wpos('LeftFoot'));
function ridePose(phase) {
  setPose(idleClip, 0);
  // heupen op het zadel
  model.position.add(BIKE.seat.clone().sub(wpos('Hips')));
  model.updateMatrixWorld(true);
  const X = new THREE.Vector3(1, 0, 0);
  rotateWorld(bone('Spine'), new THREE.Quaternion().setFromAxisAngle(X, -0.38));
  rotateWorld(bone('Neck'), new THREE.Quaternion().setFromAxisAngle(X, 0.26));
  // crank zo hoog dat het been onderin nog licht gebogen is
  const hip = wpos('LeftUpLeg');
  crankY = hip.y - Math.sqrt(Math.max(0.01, (legLen * 0.93) ** 2 - (hip.z - BIKE.crankZ) ** 2)) + BIKE.crankR;
  for (const [side, off] of [['Left', 0], ['Right', 0.5]]) {
    const sx = Math.sign(wpos(`${side}UpLeg`).x) || 1;
    const a = (phase + off) * Math.PI * 2;
    const pedal = new THREE.Vector3(sx * 0.13, crankY + BIKE.crankR * Math.cos(a), BIKE.crankZ - BIKE.crankR * Math.sin(a));
    twoBone(`${side}UpLeg`, `${side}Leg`, `${side}Foot`, pedal, new THREE.Vector3(sx * 0.15, 0.2, -1));
    const hx = Math.sign(wpos(`${side}Hand`).x) || 1;
    twoBone(`${side}Arm`, `${side}ForeArm`, `${side}Hand`, new THREE.Vector3(hx * BIKE.bar.x, BIKE.bar.y, BIKE.bar.z), new THREE.Vector3(hx * 0.6, -0.3, 0.6));
  }
  model.updateMatrixWorld(true);
}

// ---------- frames bakken
const clipList = [['walk', (f, n) => setPose(walkClip, (walkClip.duration * f) / n), true],
  ['idle', (f, n) => setPose(idleClip, (idleClip.duration * f) / n), true],
  ['ride', (f, n) => ridePose(f / n), false]];
const totalFrames = clipList.reduce((s, [n]) => s + FRAMES[n], 0);
const layout = vatLayout(vertexCount, totalFrames, 2048);
const vat = new Uint16Array(layout.width * layout.height * 4);
const clips = {}; let start = 0;
for (const [name, pose, ground] of clipList) {
  clips[name] = { start, frames: FRAMES[name] };
  for (let f = 0; f < FRAMES[name]; f++) {
    pose(f, FRAMES[name]);
    const body = bodyPositions();
    let lift = 0;
    if (ground) { let minY = Infinity; for (let v = 0; v < bodyCount; v++) minY = Math.min(minY, body[v * 3 + 1]); lift = -minY; }
    const write = (v, x, y, z) => {
      const [tx, ty] = vatTexel(layout, v, start + f), o = (ty * layout.width + tx) * 4;
      vat[o] = THREE.DataUtils.toHalfFloat(x); vat[o + 1] = THREE.DataUtils.toHalfFloat(y + lift); vat[o + 2] = THREE.DataUtils.toHalfFloat(z); vat[o + 3] = THREE.DataUtils.toHalfFloat(1);
    };
    for (let v = 0; v < bodyCount; v++) write(v, body[v * 3], body[v * 3 + 1], body[v * 3 + 2]);
    const rel = new Map([...accBind].map(([n, inv]) => [n, bone(n).matrixWorld.clone().multiply(inv)]));
    accVerts.forEach((a, i) => { tmp.copy(a.p0).applyMatrix4(rel.get(a.bone)); write(bodyCount + i, tmp.x, tmp.y, tmp.z); });
  }
  start += FRAMES[name];
}

// ---------- geometrie: uv + deel per vertex, indexbuffers voor LOD 0 en LOD 1
const uv = new Float32Array(vertexCount * 2), part = new Uint8Array(vertexCount);
unique.forEach((src, v) => { uv[v * 2] = U.getX(src); uv[v * 2 + 1] = U.getY(src); });
accVerts.forEach((a, i) => { part[bodyCount + i] = a.part; uv[(bodyCount + i) * 2] = 0.5; uv[(bodyCount + i) * 2 + 1] = 0.5; });
const index0 = Uint16Array.from([...bodyIndex, ...accIndex]);
const neutralAll = new Float32Array(vertexCount * 3); neutralAll.set(neutral);
accVerts.forEach((a, i) => a.p0.toArray(neutralAll, (bodyCount + i) * 3));
const index1 = clusterDecimate(neutralAll, index0, 0.075, part);

// ---------- wegschrijven (alles 4-byte uitgelijnd)
const chunks = [], meta = { vertexCount, bodyCount, layout, clips, height: HEIGHT, legLength: +legLen.toFixed(3), buffers: {} };
let offset = 0;
const add = (name, arr, type) => {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  const pad = (4 - (bytes.length % 4)) % 4;
  meta.buffers[name] = { offset, length: arr.length, type };
  chunks.push(bytes, new Uint8Array(pad)); offset += bytes.length + pad;
};
add('vat', vat, 'Uint16'); add('uv', uv, 'Float32'); add('part', part, 'Uint8'); add('index0', index0, 'Uint16'); add('index1', index1, 'Uint16');
mkdirSync(OUT, { recursive: true });
writeFileSync(new URL('people.bin', OUT), Buffer.concat(chunks));
writeFileSync(new URL('people.json', OUT), JSON.stringify(meta, null, 1) + '\n');
console.log(`people: ${vertexCount} vertices (${bodyCount} lichaam), ${totalFrames} frames, VAT ${layout.width}×${layout.height},`
  + ` trapas y ${crankY.toFixed(2)}, LOD0 ${index0.length / 3} / LOD1 ${index1.length / 3} driehoeken, ${(offset / 1024).toFixed(0)} kB`);
