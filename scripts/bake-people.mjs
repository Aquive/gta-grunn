// Bakt het Kenney-personage (public/models/character/) naar een vertex-animatietextuur voor de mensfiguren:
// loopcyclus, idle, een procedurele fietshouding met trapcyclus (2-bot-IK naar stuur en pedalen), 'push' (lopen met
// beide handen aan een duwbeugel: kinderwagen/rollator) en 'hold' (lopen met de rechterhand vóór: hondenlijn/stok),
// plus losse onderdelen als extra vertices: rugzak, schoudertas, rok, lang haar, knot, wandelstok, pet. Twee
// spilvertices (hoofd, heup) staan niet in de indexbuffer: de shader schaalt er het hoofd (kinderen) en buigt er de
// romp (ouderen) omheen. Uitvoer: public/models/people/people.json + people.bin. Draai: npm run bake:people
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { createWalkClip, selectAnimationClip } from '../src/character.js';
import { vatLayout, vatTexel, dedupeVertices, clusterDecimate, PARTS, THIGH_R, legAxisAt, triangleClearance } from '../src/lib/people.js';
import { HOLD_HAND, PUSH_HAND } from '../src/lib/crowd.js';
import { drinkHand } from '../src/lib/students.js';

// FBXLoader verwacht een DOM voor eventuele ingesloten texturen; die gebruiken we niet.
globalThis.self ??= globalThis;
globalThis.window ??= globalThis;
globalThis.document ??= { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) };
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');

const SRC = new URL('../public/models/character/', import.meta.url);
const OUT = new URL('../public/models/people/', import.meta.url);
const FRAMES = { walk: 16, idle: 8, ride: 12, push: 16, hold: 16, drink: 24 };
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
// hoofdvertices: zwaarste bot = Head (kinderen krijgen in de shader een groter hoofd)
const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, boneNames = skinned.skeleton.bones.map((b) => b.name);
const isHead = unique.map((src) => {
  let best = 0, bw = -1;
  for (let k = 0; k < 4; k++) { const w = SW.getComponent(src, k); if (w > bw) { bw = w; best = SI.getComponent(src, k); } }
  return boneNames[best] === 'Head';
});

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
// hoofdkader in neutrale pose (met HEAD_SCALE) voor haar en pet
const hb = new THREE.Box3();
for (let v = 0; v < bodyCount; v++) if (isHead[v]) hb.expandByPoint(tmp.fromArray(neutral, v * 3));
const hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
const hipHalf = Math.abs(wpos('LeftUpLeg').x - hips.x) + 0.085; // benen, niet de hangende armen
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const skirtAxis = (h) => ({ x: h.x, z: h.z + 0.01 }); // rokas (zie de cilinder hieronder: 0,01 naar achteren)
const skirtTop = hips.y + 0.05, skirtBot = Math.max(0.2, hips.y - 0.14);
console.log(`heup y ${hips.y.toFixed(2)}, heupbreedte/2 ${hipHalf.toFixed(2)}, hoofd ${hs.toArray().map((v) => v.toFixed(2))}`);
const accessories = [
  // rugzak tegen de rug, star aan UpperChest
  { part: PARTS.backpack, bone: 'UpperChest', geo: box(0.3, 0.36, 0.13, 0, chest.y - 0.07, backZ + 0.055) },
  // schoudertas op de heup, star aan Hips
  { part: PARTS.shoulderbag, bone: 'Hips', geo: box(0.07, 0.2, 0.25, sideX + 0.045, hips.y + 0.04, 0.02) },
  // rok: open kegelmantel van de taille tot boven de knie, star aan Hips (wijd genoeg voor de loopbeweging)
  { part: PARTS.skirt, bone: 'Hips', geo: new THREE.CylinderGeometry(hipHalf + 0.02, hipHalf + 0.085, skirtTop - skirtBot, 28, 5, true).scale(1, 1, 0.9).translate(0, (skirtTop + skirtBot) / 2, 0.01) },
  // lang haar: afgeronde achterschaal (halve ellipsoïde, 16×10) om achterhoofd en zijkanten + een taps toelopende lok
  // (halve kegelmantel, 12 segmenten) tot op de schouders
  { part: PARTS.longhair, bone: 'Head', head: true, geo: longHairGeo() },
  // knot achter op het hoofd
  { part: PARTS.bun, bone: 'Head', head: true, geo: new THREE.SphereGeometry(0.075, 8, 6).scale(1, 0.9, 1).translate(hc.x, hb.max.y - 0.04, hb.max.z + 0.03) },
  // wandelstok: per frame van de rechterhand naar de grond (zie caneFrame), hier alleen de topologie
  { part: PARTS.cane, bone: null, geo: new THREE.CylinderGeometry(0.016, 0.016, 1, 5).translate(0, 0.5, 0) },
  // pet: platte bol met klep naar voren
  { part: PARTS.cap, bone: 'Head', head: true, geo: mergeBoxes([box(hs.x + 0.03, 0.07, hs.z + 0.03, hc.x, hb.max.y + 0.01, hc.z + 0.01), box(hs.x * 0.8, 0.025, 0.1, hc.x, hb.max.y - 0.015, hb.min.z - 0.04)]) },
];
function longHairGeo() {
  const rx = hs.x / 2 + 0.03, ry = hs.y * 0.55, rz = hs.z / 2 + 0.03;
  const cy = hb.max.y - hs.y * 0.45;
  const cap = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI, 0, Math.PI * 0.72).scale(rx, ry, rz).translate(hc.x, cy, hc.z);
  const tailTop = cy - ry * 0.55, tailH = 0.2;
  const tail = new THREE.CylinderGeometry(rx * 0.92, rx * 0.62, tailH, 12, 2, true, -Math.PI / 2, Math.PI).scale(1, 1, 0.55).translate(0, 0, 0);
  tail.translate(hc.x, tailTop - tailH / 2, hc.z + rz * 0.55);
  return mergeBoxes([cap, tail]);
}
function mergeBoxes(geos) {
  const pos = [], idx = []; let base = 0;
  for (const gg of geos) { pos.push(...gg.attributes.position.array); for (const i of gg.index.array) idx.push(base + i); base += gg.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setIndex(idx); return out;
}
const accVerts = []; // {part, bone, p0, head}
const accIndex = [];
for (const acc of accessories) {
  const geo = acc.geo; const base = bodyCount + accVerts.length;
  for (let i = 0; i < geo.attributes.position.count; i++) accVerts.push({ part: acc.part, bone: acc.bone, head: !!acc.head, p0: new THREE.Vector3().fromBufferAttribute(geo.attributes.position, i) });
  for (const i of geo.index.array) accIndex.push(base + i);
}
// spilpunten (niet getekend): hoofd en heup
const pivots = { head: bodyCount + accVerts.length, hips: bodyCount + accVerts.length + 1 };
accVerts.push({ part: 0, bone: 'Head', head: false, p0: wpos('Head') }, { part: 0, bone: 'Hips', head: false, p0: hips.clone() });
const accBind = new Map(['UpperChest', 'Hips', 'Head'].map((n) => [n, bone(n).matrixWorld.clone().invert()]));
const vertexCount = bodyCount + accVerts.length;

/**
 * Rok: duw een vertex langs zijn eigen straal vanuit de rokas naar buiten tot hij uit beide benen (as door heup-knie-voet, straal ~dij)
 * is: de rok bolt dan voor het knie-/dijbeen uit in plaats van er als tent omheen te vallen (vertices aan weerszijden van een been
 * zouden anders met hun driehoek dwars door het been lopen). Gemeten door triangleClearance (zie onderaan).
 */
function pushOutOfLegs(p, legs, center) {
  let ux = p.x - center.x, uz = p.z - center.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
  for (let pass = 0; pass < 3; pass++) for (const leg of legs) {
    const ax = legAxisAt(p, leg), qx = p.x - ax.x, qz = p.z - ax.z, q2 = qx * qx + qz * qz;
    if (q2 >= ax.r * ax.r) continue;
    const bq = qx * ux + qz * uz, s = -bq + Math.sqrt(Math.max(0, bq * bq - (q2 - ax.r * ax.r)));
    p.x += ux * s; p.z += uz * s;
  }
}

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

// ---------- lopen met handen vóór: beide aan de duwbeugel (push) of de rechter aan lijn/stok (hold)
let handMiss = 0;
function walkWithHands(t, hands) {
  setPose(walkClip, t);
  for (const [side, target] of hands) {
    const hx = Math.sign(wpos(`${side}Hand`).x) || 1;
    twoBone(`${side}Arm`, `${side}ForeArm`, `${side}Hand`, target(hx), new THREE.Vector3(hx * 0.6, -0.5, 0.5));
    handMiss = Math.max(handMiss, wpos(`${side}Hand`).distanceTo(target(hx)));
  }
  model.updateMatrixWorld(true);
}
/** Slokje (student met glas): stilstaan, rechterhand van de heup naar de mond en terug; fase 0 en 1 = rust. */
function drinkPose(phi) {
  setPose(idleClip, 0);
  const h = drinkHand(phi);
  const hx = Math.sign(wpos('RightHand').x) || 1;
  twoBone('RightArm', 'RightForeArm', 'RightHand', new THREE.Vector3(hx * Math.abs(h.x), h.y, h.z), new THREE.Vector3(hx * 0.6, -0.5, 0.5));
  handMiss = Math.max(handMiss, wpos('RightHand').distanceTo(new THREE.Vector3(hx * Math.abs(h.x), h.y, h.z)));
  model.updateMatrixWorld(true);
}
const pushTarget = (hx) => new THREE.Vector3(hx * PUSH_HAND.x, PUSH_HAND.y, PUSH_HAND.z);
const holdTarget = () => new THREE.Vector3(HOLD_HAND.x, HOLD_HAND.y, HOLD_HAND.z);
/** Stok van de rechterhand naar de grond (iets vóór de hand), in de ruimte vóór de grond-lift. */
function caneFrame(groundY) {
  const top = wpos('RightHand');
  const bot = new THREE.Vector3(top.x + 0.02, groundY, top.z - 0.12);
  const d = top.clone().sub(bot), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (p0) => p0.clone().multiply(new THREE.Vector3(1, len, 1)).applyQuaternion(q).add(bot);
}

// ---------- frames bakken
const clipList = [['walk', (f, n) => setPose(walkClip, (walkClip.duration * f) / n), true],
  ['idle', (f, n) => setPose(idleClip, (idleClip.duration * f) / n), true],
  ['ride', (f, n) => ridePose(f / n), false],
  ['push', (f, n) => walkWithHands((walkClip.duration * f) / n, [['Left', pushTarget], ['Right', pushTarget]]), true],
  ['hold', (f, n) => walkWithHands((walkClip.duration * f) / n, [['Right', holdTarget]]), true],
  ['drink', (f, n) => drinkPose(f / n), true]];
const totalFrames = clipList.reduce((s, [n]) => s + FRAMES[n], 0);
const layout = vatLayout(vertexCount, totalFrames, 2048);
const vat = new Uint16Array(layout.width * layout.height * 4);
const clips = {}; let start = 0;
const skirtFrames = []; // per frame: rokvertices en benen, voor de snijmeting hieronder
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
    const cane = caneFrame(-lift);
    const legs = ['Left', 'Right'].map((sd) => [wpos(`${sd}UpLeg`), wpos(`${sd}Leg`), wpos(`${sd}Foot`)]);
    const skirtFrame = { v: {}, legs: legs.map((l) => l.map((q) => ({ x: q.x, y: q.y, z: q.z }))), clip: name };
    accVerts.forEach((a, i) => {
      if (a.part === PARTS.cane) tmp.copy(cane(a.p0)); // p0 = vertex van de eenheidscilinder
      else tmp.copy(a.p0).applyMatrix4(rel.get(a.bone));
      if (a.part === PARTS.skirt) pushOutOfLegs(tmp, legs, skirtAxis(hips));
      write(bodyCount + i, tmp.x, tmp.y, tmp.z);
      if (a.part === PARTS.skirt) (skirtFrame.v[i] = { x: tmp.x, y: tmp.y, z: tmp.z });
    });
    skirtFrames.push(skirtFrame);
  }
  start += FRAMES[name];
}

// ---------- geometrie: uv + deel per vertex, indexbuffers voor LOD 0 en LOD 1
const uv = new Float32Array(vertexCount * 2), part = new Uint8Array(vertexCount), head = new Uint8Array(vertexCount);
isHead.forEach((h, v) => { head[v] = h ? 1 : 0; });
accVerts.forEach((a, i) => { head[bodyCount + i] = a.head ? 1 : 0; });
unique.forEach((src, v) => { uv[v * 2] = U.getX(src); uv[v * 2 + 1] = U.getY(src); });
accVerts.forEach((a, i) => { part[bodyCount + i] = a.part; uv[(bodyCount + i) * 2] = 0.5; uv[(bodyCount + i) * 2 + 1] = 0.5; });
const index0 = Uint16Array.from([...bodyIndex, ...accIndex]);
const neutralAll = new Float32Array(vertexCount * 3); neutralAll.set(neutral);
accVerts.forEach((a, i) => a.p0.toArray(neutralAll, (bodyCount + i) * 3));
const index1 = clusterDecimate(neutralAll, index0, 0.075, part);

// ---------- meting: snijdt de rok in enig frame (LOD 0 en LOD 1) door de benen? (lopen/duwen/lijn/idle; speling = afstand tot de beenas − dijstraal)
const skirtClearance = {};
for (const [lodName, index] of [['LOD0', index0], ['LOD1', index1]]) {
  let worst = Infinity, where = '';
  for (const fr of skirtFrames) {
    if (fr.clip === 'ride' || fr.clip === 'drink') continue;
    for (let t = 0; t < index.length; t += 3) {
      const ids = [index[t], index[t + 1], index[t + 2]].map((v) => v - bodyCount);
      if (!ids.every((i) => accVerts[i]?.part === PARTS.skirt)) continue;
      const m = triangleClearance(ids.map((i) => fr.v[i]), fr.legs);
      if (m < worst) { worst = m; where = fr.clip; }
    }
  }
  skirtClearance[lodName.toLowerCase()] = +worst.toFixed(4);
  console.log(`rok-speling ${lodName}: ${(worst * 100).toFixed(1)} cm (${where})`);
}

// ---------- wegschrijven (alles 4-byte uitgelijnd)
const chunks = [], meta = { vertexCount, bodyCount, pivots, layout, clips, height: HEIGHT, legLength: +legLen.toFixed(3), skirtClearance, buffers: {} };
let offset = 0;
const add = (name, arr, type) => {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  const pad = (4 - (bytes.length % 4)) % 4;
  meta.buffers[name] = { offset, length: arr.length, type };
  chunks.push(bytes, new Uint8Array(pad)); offset += bytes.length + pad;
};
add('vat', vat, 'Uint16'); add('uv', uv, 'Float32'); add('part', part, 'Uint8'); add('head', head, 'Uint8'); add('index0', index0, 'Uint16'); add('index1', index1, 'Uint16');
mkdirSync(OUT, { recursive: true });
writeFileSync(new URL('people.bin', OUT), Buffer.concat(chunks));
writeFileSync(new URL('people.json', OUT), JSON.stringify(meta, null, 1) + '\n');
console.log(`people: ${vertexCount} vertices (${bodyCount} lichaam), ${totalFrames} frames, VAT ${layout.width}×${layout.height},`
  + ` trapas y ${crankY.toFixed(2)}, hand mist duwbeugel/lijn max ${(handMiss * 100).toFixed(1)} cm, LOD0 ${index0.length / 3} / LOD1 ${index1.length / 3} driehoeken, ${(offset / 1024).toFixed(0)} kB`);
