/**
 * public/context.bin: contextring buiten de speelwereld (LOD laag, alleen om naar te kijken).
 * Gebouwen = 3D BAG-footprint (vereenvoudigd) + goot-/nokhoogte + daktype + bouwjaar; vlakken = OSM-wegen,
 * water, groen, spoor, pleinen en parkeerterreinen. Alles echte data; de geometrie bouwt de client (context.js).
 *
 * Indeling (little-endian):
 *   header 'GCX1' | u16 versie | u16 0 | f32 schaal (m per eenheid) | i16×4 ring (minX, minZ, maxX, maxZ) | u32 #gebouwen | u32 #vlakken
 *   gebouw: u16 n | u16 goot (dm) | u16 top (dm) | u16 bouwjaar (0 = onbekend) | u8 dak (0 plat, 1 schuin)
 *           | u8×3 gevel-rgb | u8×3 schuin-dak-rgb | u8×3 plat-dak-rgb (sRGB, uit facadePalette.js op pand-id) | n × (i16 x, i16 z)
 * v2: kleuren per pand i.p.v. één tint-byte.
 *   vlak:   u8 soort | u8 breedte (dm, 0 = vlak) | u16 n | n × (i16 x, i16 z)
 */
export const CONTEXT_FORMAT = { magic: 'GCX1', version: 2, scale: 0.1 };
/** Vlaksoorten; volgorde = tekenvolgorde (later ligt bovenop). */
export const FLAT_KINDS = ['ground', 'green', 'water', 'paved', 'plaza', 'rail', 'cycleway', 'pedestrian', 'road'];
/** Brugdekken (OSM bridge=* of layer ≥ 1) apart: die tekent context.js op DECK-hoogte boven het verdiepte water. */
export const BRIDGE_KINDS = ['bridge-path', 'bridge-rail', 'bridge-road'];
FLAT_KINDS.push(...BRIDGE_KINDS);

/** Afstand van p tot lijnstuk ab. */
function segDist(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const L2 = dx * dx + dz * dz;
  let t = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

/** Douglas-Peucker op een open polyline (eerste en laatste punt blijven). */
export function simplifyLine(pts, tol = 0.5) {
  if (pts.length <= 2) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop();
    let best = -1, bi = -1;
    for (let k = i + 1; k < j; k++) { const d = segDist(pts[k], pts[i], pts[j]); if (d > best) { best = d; bi = k; } }
    if (best > tol) { keep[bi] = 1; stack.push([i, bi], [bi, j]); }
  }
  return pts.filter((_, k) => keep[k]);
}

/**
 * Douglas-Peucker op een ring (open of gesloten in; open uit, zonder herhaald eindpunt). Splitst op het punt
 * dat het verst van het eerste ligt, zodat de ring niet onnodig instort. null als er < 3 punten overblijven.
 */
export function simplifyRing(ring, tol = 0.5) {
  let pts = ring;
  const f = pts[0], l = pts[pts.length - 1];
  if (pts.length > 1 && f[0] === l[0] && f[1] === l[1]) pts = pts.slice(0, -1);
  if (pts.length < 3) return null;
  let far = 0, fd = -1;
  for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[0][0], pts[k][1] - pts[0][1]); if (d > fd) { fd = d; far = k; } }
  const a = simplifyLine(pts.slice(0, far + 1), tol);
  const b = simplifyLine([...pts.slice(far), pts[0]], tol);
  const out = [...a, ...b.slice(1, -1)];
  return out.length >= 3 ? out : null;
}

/** Oppervlakte (absoluut) van een open of gesloten ring. */
export function ringArea(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  return Math.abs(a / 2);
}

/** FNV-1a over een string → u32. Voor deterministische tint per pand-id (geen Math.random). */
export function hashId(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/**
 * Ontdubbel op identificatie: eerste wint, ids in `exclude` (hoofd-BAG) vallen weg.
 * @returns {{kept: object[], duplicate: number, inMain: number}}
 */
export function dedupeById(items, exclude = new Set()) {
  const seen = new Set(), kept = [];
  let duplicate = 0, inMain = 0;
  for (const it of items) {
    if (exclude.has(it.id)) { inMain++; continue; }
    if (seen.has(it.id)) { duplicate++; continue; }
    seen.add(it.id);
    kept.push(it);
  }
  return { kept, duplicate, inMain };
}

/** '#rrggbb' ↔ [r, g, b] (0..255). */
export function hexRgb(hex) {
  const h = String(hex ?? '#808080').replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);
}
export const rgbHex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

/** Bytes die encodeContext nodig heeft. */
function byteSize({ buildings, flats }) {
  let n = 4 + 2 + 2 + 4 + 8 + 4 + 4;
  for (const b of buildings) n += 18 + b.footprint.length * 4;
  for (const f of flats) n += 4 + f.points.length * 4;
  return n;
}

/**
 * @param {{ring: {minX,minZ,maxX,maxZ}, buildings: {footprint, eave, top, bouwjaar, roof, wall, roofPitched, roofFlat}[], flats: {kind, width, points}[]}} data
 * @returns {ArrayBuffer}
 */
export function encodeContext(data, scale = CONTEXT_FORMAT.scale) {
  const buf = new ArrayBuffer(byteSize(data));
  const v = new DataView(buf);
  let o = 0;
  const max = 32767 * scale;
  const q = (x) => {
    if (!(Math.abs(x) <= max)) throw new Error(`coördinaat ${x} buiten ±${max.toFixed(0)} m`);
    return Math.round(x / scale);
  };
  const u16 = (x) => { v.setUint16(o, Math.max(0, Math.min(65535, Math.round(x))), true); o += 2; };
  const i16 = (x) => { v.setInt16(o, q(x), true); o += 2; };
  const u8 = (x) => { v.setUint8(o, Math.max(0, Math.min(255, Math.round(x)))); o += 1; };
  for (const c of CONTEXT_FORMAT.magic) u8(c.charCodeAt(0));
  u16(CONTEXT_FORMAT.version); u16(0);
  v.setFloat32(o, scale, true); o += 4;
  const r = data.ring;
  i16(r.minX); i16(r.minZ); i16(r.maxX); i16(r.maxZ);
  v.setUint32(o, data.buildings.length, true); o += 4;
  v.setUint32(o, data.flats.length, true); o += 4;
  for (const b of data.buildings) {
    if (b.footprint.length > 65535) throw new Error('footprint te lang');
    u16(b.footprint.length); u16(b.eave * 10); u16(b.top * 10); u16(b.bouwjaar ?? 0); u8(b.roof ? 1 : 0);
    for (const hex of [b.wall, b.roofPitched, b.roofFlat]) for (const c of hexRgb(hex)) u8(c);
    for (const [x, z] of b.footprint) { i16(x); i16(z); }
  }
  for (const f of data.flats) {
    const k = FLAT_KINDS.indexOf(f.kind);
    if (k < 0) throw new Error(`onbekende vlaksoort ${f.kind}`);
    u8(k); u8((f.width ?? 0) * 10); u16(f.points.length);
    for (const [x, z] of f.points) { i16(x); i16(z); }
  }
  return buf;
}

/** Inverse van encodeContext; coördinaten in meters (op de schaal afgerond). */
export function decodeContext(buf) {
  const v = new DataView(buf);
  let o = 0;
  const magic = String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3));
  o = 4;
  if (magic !== CONTEXT_FORMAT.magic) throw new Error(`geen context.bin (${magic})`);
  const version = v.getUint16(o, true); o += 4;
  if (version !== CONTEXT_FORMAT.version) throw new Error(`context.bin versie ${version}`);
  const scale = v.getFloat32(o, true); o += 4;
  const s = (x) => Math.round(x * scale * 1000) / 1000;
  const i16 = () => { const x = v.getInt16(o, true); o += 2; return s(x); };
  const u16 = () => { const x = v.getUint16(o, true); o += 2; return x; };
  const u8 = () => v.getUint8(o++);
  const ring = { minX: i16(), minZ: i16(), maxX: i16(), maxZ: i16() };
  const nb = v.getUint32(o, true); o += 4;
  const nf = v.getUint32(o, true); o += 4;
  const buildings = [], flats = [];
  for (let i = 0; i < nb; i++) {
    const n = u16(), eave = u16() / 10, top = u16() / 10, bj = u16(), roof = u8();
    const [wall, roofPitched, roofFlat] = [0, 1, 2].map(() => rgbHex(u8(), u8(), u8()));
    const footprint = [];
    for (let k = 0; k < n; k++) footprint.push([i16(), i16()]);
    buildings.push({ footprint, eave, top, bouwjaar: bj || null, roof, wall, roofPitched, roofFlat });
  }
  for (let i = 0; i < nf; i++) {
    const kind = FLAT_KINDS[u8()], width = u8() / 10, n = u16();
    const points = [];
    for (let k = 0; k < n; k++) points.push([i16(), i16()]);
    flats.push({ kind, width, points });
  }
  if (o !== buf.byteLength) throw new Error(`context.bin: ${buf.byteLength - o} bytes over`);
  return { ring, buildings, flats };
}
