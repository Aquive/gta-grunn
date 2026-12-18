// GLB in Node parsen zonder beelden: de texturen worden uit de JSON gehaald (GLTFLoader zou een DOM nodig hebben),
// de geometrie, skins en animaties blijven heel. Ingesloten beelden apart ophalen met glbImages().
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function split(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jsonLen)));
  const binLen = dv.getUint32(20 + jsonLen, true);
  const bin = buf.subarray(28 + jsonLen, 28 + jsonLen + binLen);
  return { json, bin };
}

/** Ingesloten beelden: [{name, mimeType, bytes}]. */
export function glbImages(buf) {
  const { json, bin } = split(buf);
  return (json.images ?? []).map((im) => {
    const bv = json.bufferViews[im.bufferView];
    return { name: im.name, mimeType: im.mimeType, bytes: bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength) };
  });
}

/** Materiaalnaam → index van de basiskleurtextuur-afbeelding (en eventuele KHR_texture_transform). */
export function glbMaterialImages(buf) {
  const { json } = split(buf);
  const out = {};
  for (const m of json.materials ?? []) {
    const t = m.pbrMetallicRoughness?.baseColorTexture;
    if (!t) continue;
    out[m.name] = { image: json.textures[t.index].source, transform: t.extensions?.KHR_texture_transform ?? null };
  }
  return out;
}

/** Parse zonder beelden → gltf (scene, animations). */
export async function parseGlb(buf) {
  const { json, bin } = split(buf);
  for (const m of json.materials ?? []) {
    const p = m.pbrMetallicRoughness;
    if (p) delete p.baseColorTexture, delete p.metallicRoughnessTexture;
    delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture;
  }
  delete json.images; delete json.textures; delete json.samplers;
  if (json.extensionsUsed) json.extensionsUsed = json.extensionsUsed.filter((e) => e !== 'KHR_texture_transform');
  if (json.extensionsRequired) json.extensionsRequired = json.extensionsRequired.filter((e) => e !== 'KHR_texture_transform');
  let text = new TextEncoder().encode(JSON.stringify(json));
  const pad = (n) => (4 - (n % 4)) % 4;
  const jl = text.length + pad(text.length), bl = bin.length + pad(bin.length);
  const out = new Uint8Array(12 + 8 + jl + 8 + bl);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4e4f534a, true);
  out.set(text, 20); out.fill(0x20, 20 + text.length, 20 + jl);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004e4942, true);
  out.set(bin, 28 + jl);
  return new Promise((resolve, reject) => new GLTFLoader().parse(out.buffer, '', resolve, reject));
}

/** Wereldpositie van vertex i van een SkinnedMesh in de huidige pose (zoals three hem tekent). */
export function skinnedWorld(mesh, i, out = new THREE.Vector3()) {
  return mesh.getVertexPosition(i, out).applyMatrix4(mesh.matrixWorld);
}
