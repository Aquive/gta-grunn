// Laadt de spelerfiguren in node voor tests (tests/riderPose.test.js): survivor.glb (zonder texturen) en Kenney-FBX,
// elk met hun Idle-clip, zoals src/character.js ze neerzet.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const file = (p) => readFileSync(new URL(`../public/models/character/${p}`, import.meta.url));
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

/** GLB zonder textuurverwijzingen (GLTFLoader wil in node geen beelden laden). */
export function stripTextures(buf) {
  const len = buf.readUInt32LE(12);
  const j = JSON.parse(buf.subarray(20, 20 + len).toString());
  delete j.images; delete j.textures; delete j.samplers;
  for (const m of j.materials ?? []) {
    const p = m.pbrMetallicRoughness ?? {};
    delete p.baseColorTexture; delete p.metallicRoughnessTexture;
    delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; delete m.extensions;
  }
  let s = Buffer.from(JSON.stringify(j));
  s = Buffer.concat([s, Buffer.alloc((4 - (s.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(20);
  buf.copy(head, 0, 0, 12);
  head.writeUInt32LE(s.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const out = Buffer.concat([head, s, buf.subarray(20 + len)]);
  out.writeUInt32LE(out.length, 8);
  return out;
}

export async function survivor() {
  const gltf = await new Promise((res, rej) => new GLTFLoader().parse(ab(stripTextures(file('survivor.glb'))), '', res, rej));
  const model = gltf.scene;
  model.scale.setScalar(0.54); model.rotation.y = Math.PI; // zoals character.js loadLeuven
  return { model, idle: gltf.animations.find((c) => c.name === 'Idle') };
}

export function kenney() {
  const model = new FBXLoader().parse(ab(file('characterMedium.fbx')), '');
  const idleFile = new FBXLoader().parse(ab(file('idle.fbx')), '');
  model.rotation.y = Math.PI;
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
  model.scale.setScalar(1.76 / size.y); // fitHeight
  model.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(model), c = b2.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -b2.min.y, -c.z);
  const idle = idleFile.animations.find((a) => !a.name.toLowerCase().includes('targeting pose')) ?? idleFile.animations[0];
  return { model, idle };
}

/** onFoot.group met het figuur, een mixer op Idle (zoals character.js) en een stap = mixer + houding. */
export function scene({ model, idle }, place = (g) => g.position.set(10, 2, -5)) {
  const group = new THREE.Group();
  const fallback = new THREE.Group(); fallback.visible = false; group.add(fallback); // procedurele fallback (geen botten)
  group.add(model);
  place(group);
  const baseY = model.position.y;
  const mixer = new THREE.AnimationMixer(model);
  mixer.clipAction(idle).play();
  const step = (dt = 1 / 60) => { mixer.update(dt); model.position.y = baseY; group.updateMatrixWorld(true); };
  return { group, model, step };
}

