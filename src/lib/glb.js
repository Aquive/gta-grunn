// Kleine GLB-schrijver en -lezer voor de gebakken panden (docs/panden.md), puur en zonder dependencies.
// Formaat: glTF 2.0 binair, één knoop per gevel(deel), per knoop één mesh met één primitive per materiaalgroep;
// attributen POSITION/NORMAL (float32), COLOR_0 (uint8 genormaliseerd, VEC3, sRGB-waarden zoals getekend),
// indices uint16 of uint32. Materialen: naam + pbrMetallicRoughness (ruwheid/metaal) + evt. emissiveFactor.
// De lezer leest alleen wat de schrijver maakt (geen sparse, geen textures), maar wel elke geldige GLB van die vorm.
// Gecomprimeerd (writeGlb met `encoder`, sinds de perf-ronde de standaard van scripts/bake/pandData.mjs save()):
// KHR_mesh_quantization (POSITION uint16 met een uniforme schaal + verschuiving in de knoop, NORMAL int8 genormaliseerd)
// + EXT_meshopt_compression (meshoptimizer, MIT; encoder alleen in Node, decoder uit three/addons). readGlb leest beide
// vormen en geeft altijd float32-posities/-normalen terug, dus oude en nieuwe GLB's zijn voor de loader gelijk.
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

await MeshoptDecoder.ready; // WASM: één keer bij het laden van de module, daarna is readGlb synchroon

const GLB_MAGIC = 0x46546c67, CHUNK_JSON = 0x4e4f534a, CHUNK_BIN = 0x004e4942;
const FLOAT = 5126, BYTE = 5120, UBYTE = 5121, SHORT = 5122, USHORT = 5123, UINT = 5125;
const MESHOPT = 'EXT_meshopt_compression', QUANT = 'KHR_mesh_quantization';
const pad4 = (n) => (n + 3) & ~3;

/**
 * @param {{nodes: {name: string, prims: {material: string, positions: Float32Array, normals: Float32Array, colors: Uint8Array, indices: Uint16Array|Uint32Array}[]}[],
 *   materials: Record<string, {roughness?: number, metalness?: number, emissive?: number[]}>, extras?: object}} model
 * @returns {Uint8Array}
 */
export function writeGlb(model, { encoder = null } = {}) {
  if (encoder) return writeGlbCompressed(model, encoder);
  const matNames = Object.keys(model.materials);
  const json = {
    asset: { version: '2.0', generator: 'gta-grunn bake (scripts/bake/kit.mjs)' },
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [],
    materials: matNames.map((name) => {
      const m = model.materials[name];
      const out = { name, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: m.metalness ?? 0, roughnessFactor: m.roughness ?? 0.9 } };
      if (m.emissive) out.emissiveFactor = m.emissive;
      return out;
    }),
  };
  if (model.extras) json.extras = model.extras;
  const parts = [];
  let offset = 0;
  const view = (arr, target) => {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.byteLength, ...(arr.stride4 ? { byteStride: 4 } : {}), ...(target ? { target } : {}) });
    parts.push({ offset, bytes });
    offset = pad4(offset + bytes.byteLength);
    return json.bufferViews.length - 1;
  };
  const accessor = (arr, type, componentType, extra = {}) => {
    const n = { VEC3: 3, SCALAR: 1 }[type];
    json.accessors.push({ bufferView: view(arr, type === 'SCALAR' ? 34963 : 34962), componentType, count: arr.length / n, type, ...extra });
    return json.accessors.length - 1;
  };
  for (const node of model.nodes) {
    const primitives = [];
    for (const p of node.prims) {
      if (!p.indices.length) continue;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { const v = p.positions[i + k]; if (v < min[k]) min[k] = v; if (v > max[k]) max[k] = v; }
      const attributes = {
        POSITION: accessor(p.positions, 'VEC3', FLOAT, { min, max }),
        NORMAL: accessor(p.normals, 'VEC3', FLOAT),
        COLOR_0: accessor(pad4Bytes(p.colors), 'VEC3', UBYTE, { normalized: true, count: p.colors.length / 3 }),
      };
      const idx = accessor(p.indices, 'SCALAR', p.indices instanceof Uint32Array ? UINT : USHORT);
      primitives.push({ attributes, indices: idx, material: matNames.indexOf(p.material), mode: 4 });
    }
    if (!primitives.length) continue;
    json.meshes.push({ name: node.name, primitives });
    json.nodes.push({ name: node.name, mesh: json.meshes.length - 1 });
    json.scenes[0].nodes.push(json.nodes.length - 1);
  }
  json.buffers.push({ byteLength: offset });
  const bin = new Uint8Array(offset);
  for (const p of parts) bin.set(p.bytes, p.offset);
  let jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = pad4(jsonBytes.length);
  const total = 12 + 8 + jsonLen + 8 + bin.length;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, GLB_MAGIC, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jsonLen, true); dv.setUint32(16, CHUNK_JSON, true);
  out.fill(0x20, 20, 20 + jsonLen); out.set(jsonBytes, 20);
  const b0 = 20 + jsonLen;
  dv.setUint32(b0, bin.length, true); dv.setUint32(b0 + 4, CHUNK_BIN, true);
  out.set(bin, b0 + 8);
  jsonBytes = null;
  return out;
}

// COLOR_0 als uint8 VEC3: elke vertex moet op 4 bytes uitlijnen (glTF-eis voor vertex-attributen) → stride 4 zou
// nodig zijn. Eenvoudiger: we schrijven de kleuren als losse bufferView; een validator accepteert VEC3 uint8 alleen
// met byteStride 4. Daarom vullen we hier aan tot RGBX en zetten byteStride in de view.
function pad4Bytes(colors) {
  const n = colors.length / 3, out = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { out[i * 4] = colors[i * 3]; out[i * 4 + 1] = colors[i * 3 + 1]; out[i * 4 + 2] = colors[i * 3 + 2]; out[i * 4 + 3] = 255; }
  out.stride4 = true;
  return out;
}

/**
 * Gecomprimeerde GLB (zie kop): per knoop een uniforme schaal + verschuiving voor de uint16-posities, normalen int8,
 * kleuren uint8 (RGBX), indices in vertexcache-volgorde; elke bufferView meshopt-gecodeerd (modus ATTRIBUTES/TRIANGLES,
 * bitstroomversie 0 zoals EXT_meshopt_compression voorschrijft). Driehoeken en hun samenhang blijven gelijk (geen
 * weld: glassPanes leest ruiten uit gedeelde hoekpunten), alleen de volgorde en ~1,5 mm per 100 m knoopmaat veranderen.
 * @param {object} model  zoals writeGlb
 * @param {object} encoder  MeshoptEncoder uit het npm-pakket `meshoptimizer` (na `await MeshoptEncoder.ready`)
 */
export function writeGlbCompressed(model, encoder) {
  const matNames = Object.keys(model.materials);
  const json = {
    asset: { version: '2.0', generator: 'gta-grunn bake (scripts/bake/kit.mjs, meshopt)' },
    extensionsUsed: [MESHOPT, QUANT], extensionsRequired: [MESHOPT, QUANT],
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [],
    materials: matNames.map((name) => {
      const m = model.materials[name];
      const out = { name, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: m.metalness ?? 0, roughnessFactor: m.roughness ?? 0.9 } };
      if (m.emissive) out.emissiveFactor = m.emissive;
      return out;
    }),
  };
  if (model.extras) json.extras = model.extras;
  const parts = [];
  let packed = 0, plain = 0; // packed = gecomprimeerde buffer (BIN-chunk), plain = ongecomprimeerde (fallback) layout
  const view = (raw, count, stride, mode, target) => {
    const enc = encoder.encodeGltfBuffer(raw, count, stride, mode);
    json.bufferViews.push({
      buffer: 1, byteOffset: plain, byteLength: raw.byteLength, ...(mode === 'ATTRIBUTES' ? { byteStride: stride } : {}), target,
      extensions: { [MESHOPT]: { buffer: 0, byteOffset: packed, byteLength: enc.byteLength, byteStride: stride, count, mode } },
    });
    parts.push({ offset: packed, bytes: enc });
    packed = pad4(packed + enc.byteLength);
    plain = pad4(plain + raw.byteLength);
    return json.bufferViews.length - 1;
  };
  const accessor = (bufferView, componentType, count, type, extra = {}) => {
    json.accessors.push({ bufferView, componentType, count, type, ...extra });
    return json.accessors.length - 1;
  };
  for (const node of model.nodes) {
    const prims = node.prims.filter((p) => p.indices.length);
    if (!prims.length) continue;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const p of prims) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { const v = p.positions[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const scale = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-6) / 65535;
    const primitives = [];
    for (const p of prims) {
      const n = p.positions.length / 3;
      // hoekpunten in volgorde van eerste gebruik (comprimeert beter); de driehoeksvolgorde blijft gelijk (bij gelijke
      // diepte beslist die wat bovenop ligt, bv. letters op een gevelplaat)
      const ix = new Uint32Array(p.indices);
      const [remap, unique] = encoder.reorderMesh(ix, false, false);
      const idx = n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix);
      const pos = new Uint16Array(unique * 4), nor = new Int8Array(unique * 4), col = new Uint8Array(unique * 4);
      const qmin = [65535, 65535, 65535], qmax = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        const j = i < remap.length ? remap[i] : 0xffffffff;
        if (j === 0xffffffff) continue; // hoekpunt zonder driehoek
        for (let k = 0; k < 3; k++) {
          const q = Math.max(0, Math.min(65535, Math.round((p.positions[i * 3 + k] - lo[k]) / scale)));
          pos[j * 4 + k] = q;
          if (q < qmin[k]) qmin[k] = q; if (q > qmax[k]) qmax[k] = q;
          nor[j * 4 + k] = Math.max(-127, Math.min(127, Math.round(p.normals[i * 3 + k] * 127)));
          col[j * 4 + k] = p.colors ? p.colors[i * 3 + k] : 204;
        }
        col[j * 4 + 3] = 255;
      }
      const u8 = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
      const attributes = {
        POSITION: accessor(view(u8(pos), unique, 8, 'ATTRIBUTES', 34962), USHORT, unique, 'VEC3', { min: qmin, max: qmax }),
        NORMAL: accessor(view(u8(nor), unique, 4, 'ATTRIBUTES', 34962), BYTE, unique, 'VEC3', { normalized: true }),
        COLOR_0: accessor(view(u8(col), unique, 4, 'ATTRIBUTES', 34962), UBYTE, unique, 'VEC3', { normalized: true }),
      };
      const isz = idx.BYTES_PER_ELEMENT;
      const indices = accessor(view(u8(idx), idx.length, isz, 'TRIANGLES', 34963), isz === 4 ? UINT : USHORT, idx.length, 'SCALAR');
      primitives.push({ attributes, indices, material: matNames.indexOf(p.material), mode: 4 });
    }
    json.meshes.push({ name: node.name, primitives });
    json.nodes.push({ name: node.name, mesh: json.meshes.length - 1, translation: lo, scale: [scale, scale, scale] });
    json.scenes[0].nodes.push(json.nodes.length - 1);
  }
  json.buffers.push({ byteLength: packed }, { byteLength: plain, extensions: { [MESHOPT]: { fallback: true } } });
  const bin = new Uint8Array(packed);
  for (const p of parts) bin.set(p.bytes, p.offset);
  return packGlb(json, bin);
}

function packGlb(json, bin) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = pad4(jsonBytes.length);
  const total = 12 + 8 + jsonLen + 8 + bin.length;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, GLB_MAGIC, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jsonLen, true); dv.setUint32(16, CHUNK_JSON, true);
  out.fill(0x20, 20, 20 + jsonLen); out.set(jsonBytes, 20);
  const b0 = 20 + jsonLen;
  dv.setUint32(b0, bin.length, true); dv.setUint32(b0 + 4, CHUNK_BIN, true);
  out.set(bin, b0 + 8);
  return out;
}

/** Is deze GLB gecomprimeerd (EXT_meshopt_compression)? Alleen de JSON-chunk wordt gelezen. */
export function glbCompressed(data) {
  const u8 = data instanceof Uint8Array ? data : new Uint8Array(data);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.byteLength < 20 || dv.getUint32(0, true) !== GLB_MAGIC) return false;
  const json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + dv.getUint32(12, true))));
  return (json.extensionsUsed ?? []).includes(MESHOPT);
}

/**
 * GLB lezen → { json, nodes: [{name, prims: [{material, positions, normals, colors(Uint8, 3 per vertex), indices}]}], materials }.
 * Leest ook gecomprimeerde GLB's (EXT_meshopt_compression + KHR_mesh_quantization): posities en normalen komen altijd
 * als float32 terug (posities met schaal/verschuiving van de knoop), kleuren als uint8.
 * @param {ArrayBuffer|Uint8Array} data
 */
export function readGlb(data) {
  const u8 = data instanceof Uint8Array ? data : new Uint8Array(data);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint32(0, true) !== GLB_MAGIC) throw new Error('geen GLB');
  let p = 12, json = null, bin = null;
  while (p < u8.byteLength) {
    const len = dv.getUint32(p, true), type = dv.getUint32(p + 4, true);
    const chunk = u8.subarray(p + 8, p + 8 + len);
    if (type === CHUNK_JSON) json = JSON.parse(new TextDecoder().decode(chunk));
    else if (type === CHUNK_BIN) bin = chunk;
    p += 8 + len;
  }
  if (!json || !bin) throw new Error('GLB zonder JSON of BIN');
  const decoded = new Map(); // bufferView → ontcijferde bytes (meshopt)
  const viewBytes = (vi) => {
    const v = json.bufferViews[vi], ext = v.extensions?.[MESHOPT];
    if (!ext) return { buf: bin.buffer, start: bin.byteOffset + (v.byteOffset ?? 0), stride: v.byteStride ?? 0 };
    let out = decoded.get(vi);
    if (!out) {
      out = new Uint8Array(ext.count * ext.byteStride);
      MeshoptDecoder.decodeGltfBuffer(out, ext.count, ext.byteStride, bin.subarray(ext.byteOffset ?? 0, (ext.byteOffset ?? 0) + ext.byteLength), ext.mode, ext.filter ?? 'NONE');
      decoded.set(vi, out);
    }
    return { buf: out.buffer, start: 0, stride: v.byteStride ?? 0 };
  };
  const read = (ai) => {
    const a = json.accessors[ai];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], count = a.count * n;
    const { buf, start: s0, stride } = viewBytes(a.bufferView);
    const start = s0 + (a.byteOffset ?? 0);
    if (a.componentType === FLOAT) return copyTyped(Float32Array, buf, start, count, n, stride, 4);
    if (a.componentType === USHORT) return copyTyped(Uint16Array, buf, start, count, n, stride, 2);
    if (a.componentType === SHORT) return copyTyped(Int16Array, buf, start, count, n, stride, 2);
    if (a.componentType === UINT) return copyTyped(Uint32Array, buf, start, count, n, stride, 4);
    if (a.componentType === UBYTE) return copyTyped(Uint8Array, buf, start, count, n, stride, 1);
    if (a.componentType === BYTE) return copyTyped(Int8Array, buf, start, count, n, stride, 1);
    throw new Error(`componentType ${a.componentType} niet ondersteund`);
  };
  // KHR_mesh_quantization terug naar float32: posities × schaal + verschuiving van de knoop, genormaliseerde gehele
  // getallen (normalen) / max
  const toFloat = (ai, arr, node) => {
    if (arr instanceof Float32Array) return arr;
    const a = json.accessors[ai], out = new Float32Array(arr.length);
    const div = !a.normalized ? 1 : arr instanceof Int8Array ? 127 : arr instanceof Uint8Array ? 255 : arr instanceof Int16Array ? 32767 : 65535;
    if (a.normalized) for (let i = 0; i < arr.length; i++) out[i] = Math.max(-1, arr[i] / div);
    else out.set(arr);
    if (node) {
      const t = node.translation ?? [0, 0, 0], s = node.scale ?? [1, 1, 1];
      for (let i = 0; i < out.length; i += 3) for (let k = 0; k < 3; k++) out[i + k] = out[i + k] * s[k] + t[k];
    }
    return out;
  };
  const materials = (json.materials ?? []).map((m) => ({
    name: m.name, roughness: m.pbrMetallicRoughness?.roughnessFactor ?? 1, metalness: m.pbrMetallicRoughness?.metallicFactor ?? 1, emissive: m.emissiveFactor ?? null,
  }));
  const nodes = (json.nodes ?? []).filter((n) => n.mesh != null).map((n) => ({
    name: n.name ?? json.meshes[n.mesh].name,
    prims: json.meshes[n.mesh].primitives.map((pr) => ({
      material: materials[pr.material]?.name ?? 'standaard',
      positions: toFloat(pr.attributes.POSITION, read(pr.attributes.POSITION), n.translation || n.scale ? n : null),
      normals: toFloat(pr.attributes.NORMAL, read(pr.attributes.NORMAL)),
      colors: pr.attributes.COLOR_0 != null ? read(pr.attributes.COLOR_0) : null,
      indices: read(pr.indices),
    })),
  }));
  return { json, nodes, materials };
}

/** Kopie met evt. stride (bytes per element) → aaneengesloten array van `count` waarden (n per element). */
function copyTyped(T, buf, start, count, n, stride, size) {
  if (!stride || stride === n * size) {
    if (start % size === 0) return new T(buf.slice(start, start + count * size));
    return new T(new Uint8Array(buf, start, count * size).slice().buffer);
  }
  const out = new T(count);
  if (start % size === 0 && stride % size === 0) { // uitgelijnd (altijd bij meshopt): rechtstreeks uit een getypeerde view
    const step = stride / size, src = new T(buf, start, (count / n - 1) * step + n);
    for (let i = 0, j = 0; i < count; i += n, j += step) for (let k = 0; k < n; k++) out[i + k] = src[j + k];
    return out;
  }
  const dv = new DataView(buf);
  const signed = T === Int8Array || T === Int16Array;
  const get = { 1: signed ? (o) => dv.getInt8(o) : (o) => dv.getUint8(o), 2: signed ? (o) => dv.getInt16(o, true) : (o) => dv.getUint16(o, true), 4: T === Float32Array ? (o) => dv.getFloat32(o, true) : (o) => dv.getUint32(o, true) }[size];
  for (let i = 0; i < count / n; i++) for (let k = 0; k < n; k++) out[i * n + k] = get(start + i * stride + k * size);
  return out;
}
