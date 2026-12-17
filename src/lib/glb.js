// Kleine GLB-schrijver en -lezer voor de gebakken panden (docs/panden.md), puur en zonder dependencies.
// Formaat: glTF 2.0 binair, één knoop per gevel(deel), per knoop één mesh met één primitive per materiaalgroep;
// attributen POSITION/NORMAL (float32), COLOR_0 (uint8 genormaliseerd, VEC3, sRGB-waarden zoals getekend),
// indices uint16 of uint32. Materialen: naam + pbrMetallicRoughness (ruwheid/metaal) + evt. emissiveFactor.
// De lezer leest alleen wat de schrijver maakt (geen sparse, geen textures), maar wel elke geldige GLB van die vorm.

const GLB_MAGIC = 0x46546c67, CHUNK_JSON = 0x4e4f534a, CHUNK_BIN = 0x004e4942;
const FLOAT = 5126, UBYTE = 5121, USHORT = 5123, UINT = 5125;
const pad4 = (n) => (n + 3) & ~3;

/**
 * @param {{nodes: {name: string, prims: {material: string, positions: Float32Array, normals: Float32Array, colors: Uint8Array, indices: Uint16Array|Uint32Array}[]}[],
 *   materials: Record<string, {roughness?: number, metalness?: number, emissive?: number[]}>, extras?: object}} model
 * @returns {Uint8Array}
 */
export function writeGlb(model) {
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
 * GLB lezen → { json, nodes: [{name, prims: [{material, positions, normals, colors(Uint8, 3 per vertex), indices}]}], materials }.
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
  const read = (ai) => {
    const a = json.accessors[ai], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], count = a.count * n;
    const start = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const buf = bin.buffer;
    const stride = v.byteStride ?? 0;
    if (a.componentType === FLOAT) return copyTyped(Float32Array, buf, start, count, n, stride, 4);
    if (a.componentType === USHORT) return copyTyped(Uint16Array, buf, start, count, n, stride, 2);
    if (a.componentType === UINT) return copyTyped(Uint32Array, buf, start, count, n, stride, 4);
    if (a.componentType === UBYTE) return copyTyped(Uint8Array, buf, start, count, n, stride, 1);
    throw new Error(`componentType ${a.componentType} niet ondersteund`);
  };
  const materials = (json.materials ?? []).map((m) => ({
    name: m.name, roughness: m.pbrMetallicRoughness?.roughnessFactor ?? 1, metalness: m.pbrMetallicRoughness?.metallicFactor ?? 1, emissive: m.emissiveFactor ?? null,
  }));
  const nodes = (json.nodes ?? []).filter((n) => n.mesh != null).map((n) => ({
    name: n.name ?? json.meshes[n.mesh].name,
    prims: json.meshes[n.mesh].primitives.map((pr) => ({
      material: materials[pr.material]?.name ?? 'standaard',
      positions: read(pr.attributes.POSITION),
      normals: read(pr.attributes.NORMAL),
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
  const out = new T(count), dv = new DataView(buf);
  const get = { 1: (o) => dv.getUint8(o), 2: (o) => dv.getUint16(o, true), 4: T === Float32Array ? (o) => dv.getFloat32(o, true) : (o) => dv.getUint32(o, true) }[size];
  for (let i = 0; i < count / n; i++) for (let k = 0; k < n; k++) out[i * n + k] = get(start + i * stride + k * size);
  return out;
}
