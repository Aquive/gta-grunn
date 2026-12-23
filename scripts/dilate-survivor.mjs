// Dilateert de vier portretbeelden in public/models/character/survivor.glb (kleur buiten het UV-eiland doortrekken,
// zodat de UV-naad over het achterhoofd niet in de mipmaps meekleurt). Idempotent: bewerkte beelden krijgen
// extras.uvDilated en worden overgeslagen. Draai: node scripts/dilate-survivor.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { parseGlb, glbImages, glbMaterialImages } from './lib/glbNode.mjs';
import { dilateImageBytes } from './lib/uvDilate.mjs';

const FILE = new URL('../public/models/character/survivor.glb', import.meta.url);
const buf = readFileSync(FILE);
const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
const jl = dv.getUint32(12, true);
const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jl)));
const bin = buf.subarray(28 + jl, 28 + jl + dv.getUint32(20 + jl, true));

const gltf = await parseGlb(buf);
const imgs = glbImages(buf), mats = glbMaterialImages(buf);
const repl = new Map(); // bufferView → nieuwe bytes
gltf.scene.traverse((m) => {
  if (!/^RunnerPortrait\d$/.test(m.name) || !m.isMesh) return;
  const idx = mats[m.material.name].image, im = json.images[idx];
  if (im.extras?.uvDilated) { console.log(m.name, 'al gedaan'); return; }
  const g = m.geometry;
  const out = dilateImageBytes(imgs[idx].bytes, imgs[idx].mimeType, g.attributes.uv.array, g.index.array);
  repl.set(im.bufferView, out); im.extras = { ...im.extras, uvDilated: true };
  console.log(m.name, imgs[idx].bytes.length, '→', out.length);
});
if (!repl.size) process.exit(0);

// bin opnieuw opbouwen: bufferViews in bronvolgorde, vierbyte-uitgelijnd
const order = json.bufferViews.map((bv, i) => i).sort((a, b) => (json.bufferViews[a].byteOffset ?? 0) - (json.bufferViews[b].byteOffset ?? 0));
const parts = []; let off = 0;
for (const i of order) {
  const bv = json.bufferViews[i], src = repl.get(i) ?? bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
  bv.byteOffset = off; bv.byteLength = src.length; parts.push(Buffer.from(src));
  const pad = (4 - (src.length % 4)) % 4; parts.push(Buffer.alloc(pad)); off += src.length + pad;
}
json.buffers[0].byteLength = off;
const nb = Buffer.concat(parts);
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
const out = Buffer.alloc(12 + 8 + text.length + 8 + nb.length);
out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8);
out.writeUInt32LE(text.length, 12); out.writeUInt32LE(0x4e4f534a, 16); text.copy(out, 20);
out.writeUInt32LE(nb.length, 20 + text.length); out.writeUInt32LE(0x004e4942, 24 + text.length); nb.copy(out, 28 + text.length);
writeFileSync(FILE, out);
console.log('survivor.glb', buf.length, '→', out.length);
