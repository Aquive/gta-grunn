/**
 * Glooiend maaiveld van het Noorderplantsoen (de oude vestingwallen) uit AHN4-DTM. Puur, geen three.
 *
 * Bouwen (build-city): `buildParkTerrain({ dtm, park, water, roads })` → raster `{x0, z0, cell, nx, nz, h}` met h =
 * hoogte (m) boven het straatpeil rondom. Straatpeil = IDW van DTM-mediaanpunten langs de wegen net buiten het park;
 * de spelwereld staat op straatpeil y = 0, dus alleen wat daarboven uitsteekt telt (geen kuilen). Aan de parkrand
 * en langs het water loopt de heuvel uit naar 0 (oever/kade van canals.js blijven kloppen).
 *
 * Spel: lib/ramps.js `createLiftField(..., { terrain })` neemt het raster als extra oppervlak (max met de opritten);
 * daarmee volgen grond, paden, bomen, mensen en auto's via surfaceY vanzelf.
 *
 * Bestand: public/plantsoen-terrain.bin = 'PLT1' + Float32 x0, z0, cell + Uint32 nx, nz + Uint8 per cel (4 cm).
 */
import { pointInPolygon, distToSegment } from './polygon.js';

export const TERRAIN_STEP = 0.04; // m per eenheid in het bestand (max 10,2 m)
export const TERRAIN_MAX = 255 * TERRAIN_STEP;
const MAGIC = 0x31544c50; // 'PLT1' little-endian

const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function ringDist(x, z, ring) {
  let d = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const v = distToSegment([x, z], ring[j], ring[i]);
    if (v < d) d = v;
  }
  return d;
}

/** Mediaan van de eindige DTM-waarden in een vierkant van ±r m rond (x, z) (stap 0,5 m), of NaN. */
export function dtmMedian(dtm, x, z, r = 1) {
  const v = [];
  for (let dx = -r; dx <= r + 1e-9; dx += 0.5) for (let dz = -r; dz <= r + 1e-9; dz += 0.5) {
    const h = dtm(x + dx, z + dz);
    if (Number.isFinite(h)) v.push(h);
  }
  if (!v.length) return NaN;
  v.sort((a, b) => a - b);
  return v[v.length >> 1];
}

/** Gaten (NaN) vullen door herhaald middelen van de buren; blijft er niets over, dan 0. */
export function fillNaN(h, nx, nz, maxIter = 200) {
  for (let it = 0; it < maxIter; it++) {
    let left = 0;
    const next = h.slice();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (Number.isFinite(h[k])) continue;
      let s = 0, n = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const v = h[b * nx + a];
        if (Number.isFinite(v)) { s += v; n++; }
      }
      if (n) next[k] = s / n; else left++;
    }
    h.set(next);
    if (!left) return h;
  }
  for (let k = 0; k < h.length; k++) if (!Number.isFinite(h[k])) h[k] = 0;
  return h;
}

/** Scheidbare gauss-blur (sigma in cellen), randen geklemd. */
export function blur(h, nx, nz, sigma) {
  const r = Math.ceil(sigma * 2.5), w = [];
  let ws = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); w.push(v); ws += v; }
  for (let i = 0; i < w.length; i++) w[i] /= ws;
  const tmp = new Float32Array(h.length);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let s = 0;
    for (let t = -r; t <= r; t++) s += w[t + r] * h[j * nx + Math.min(nx - 1, Math.max(0, i + t))];
    tmp[j * nx + i] = s;
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let s = 0;
    for (let t = -r; t <= r; t++) s += w[t + r] * tmp[Math.min(nz - 1, Math.max(0, j + t)) * nx + i];
    h[j * nx + i] = s;
  }
  return h;
}

/**
 * Straatpeil-monsters: punten om de ~10 m op wegen (city.roads.points) die buiten het park liggen maar binnen
 * `reach` m van de rand; per punt de DTM-mediaan. → [[x, z, nap], ...]
 */
export function streetSamples(dtm, park, roads, { reach = 70, step = 10 } = {}) {
  const out = [];
  for (const r of roads) {
    const p = r.points;
    if (!p || p.length < 2) continue;
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
      for (let s = 0; s < n; s++) {
        const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n;
        if (pointInPolygon([x, z], park)) continue;
        if (ringDist(x, z, park) > reach) continue;
        const h = dtmMedian(dtm, x, z, 1.5);
        if (Number.isFinite(h)) out.push([x, z, h]);
      }
    }
  }
  return out;
}

/** IDW (1/d²) van de dichtstbijzijnde monsters binnen `radius`; zonder monster in bereik: alle monsters. */
export function idw(samples, x, z, radius = 160) {
  let s = 0, w = 0;
  for (const [sx, sz, h] of samples) {
    const d2 = (sx - x) ** 2 + (sz - z) ** 2;
    if (d2 > radius * radius) continue;
    const k = 1 / (d2 + 25);
    s += k * h; w += k;
  }
  if (w) return s / w;
  for (const [sx, sz, h] of samples) { const k = 1 / ((sx - x) ** 2 + (sz - z) ** 2 + 25); s += k * h; w += k; }
  return w ? s / w : 0;
}

/**
 * @param {{dtm:(x,z)=>number, park:number[][], water:number[][][], roads:{points:number[][]}[], cell?:number,
 *   edgeFade?:number, waterFade?:number, sigma?:number}} o
 */
export function buildParkTerrain({ dtm, park, water = [], roads = [], cell = 2, edgeFade = 7, waterFade = 4, sigma = 1.6 }) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of park) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  const x0 = Math.floor(minX / cell) * cell - cell, z0 = Math.floor(minZ / cell) * cell - cell;
  const nx = Math.ceil((maxX - x0) / cell) + 2, nz = Math.ceil((maxZ - z0) / cell) + 2;
  const raw = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) raw[j * nx + i] = dtmMedian(dtm, x0 + i * cell, z0 + j * cell, cell / 2);
  fillNaN(raw, nx, nz);
  blur(raw, nx, nz, sigma);
  const samples = streetSamples(dtm, park, roads);
  const wat = water.filter((w) => w.length >= 3);
  const wbb = wat.map((w) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of w) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); } return [a, b, c, d]; });
  const h = new Float32Array(nx * nz);
  let max = 0, cells = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * cell, z = z0 + j * cell;
    if (!pointInPolygon([x, z], park)) continue;
    let f = smoothstep(0, edgeFade, ringDist(x, z, park));
    if (f <= 0) continue;
    for (let k = 0; k < wat.length && f > 0; k++) {
      const [a, b, c, d] = wbb[k];
      if (x < a - waterFade || x > c + waterFade || z < b - waterFade || z > d + waterFade) continue;
      if (pointInPolygon([x, z], wat[k])) { f = 0; break; }
      f *= smoothstep(0, waterFade, ringDist(x, z, wat[k]));
    }
    if (f <= 0) continue;
    const v = Math.min(TERRAIN_MAX, Math.max(0, (raw[j * nx + i] - idw(samples, x, z)) * f));
    h[j * nx + i] = v;
    if (v > 0.05) cells++;
    if (v > max) max = v;
  }
  return { x0, z0, cell, nx, nz, h, stats: { samples: samples.length, cells, max: Math.round(max * 100) / 100 } };
}

/** Raster → ArrayBuffer (zie kop). */
export function encodeTerrain(t) {
  const buf = new ArrayBuffer(24 + t.nx * t.nz);
  const dv = new DataView(buf);
  dv.setUint32(0, MAGIC, true);
  dv.setFloat32(4, t.x0, true); dv.setFloat32(8, t.z0, true); dv.setFloat32(12, t.cell, true);
  dv.setUint32(16, t.nx, true); dv.setUint32(20, t.nz, true);
  const u = new Uint8Array(buf, 24);
  for (let k = 0; k < u.length; k++) u[k] = Math.max(0, Math.min(255, Math.round(t.h[k] / TERRAIN_STEP)));
  return buf;
}

/** ArrayBuffer → raster, of null als het geen PLT1 is. */
export function decodeTerrain(buf) {
  if (!buf || buf.byteLength < 24) return null;
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== MAGIC) return null;
  const x0 = dv.getFloat32(4, true), z0 = dv.getFloat32(8, true), cell = dv.getFloat32(12, true);
  const nx = dv.getUint32(16, true), nz = dv.getUint32(20, true);
  const u = new Uint8Array(buf, 24, nx * nz), h = new Float32Array(nx * nz);
  let max = 0;
  for (let k = 0; k < u.length; k++) { h[k] = u[k] * TERRAIN_STEP; if (h[k] > max) max = h[k]; }
  return { x0, z0, cell, nx, nz, h, max };
}

/**
 * Bilineaire sampler + zone voor lib/ramps.js: { lift(x, z), H (max), zone {minX..maxZ} }. Buiten het raster 0.
 */
export function terrainProfile(t) {
  const { x0, z0, cell, nx, nz, h } = t;
  let H = t.max ?? 0;
  if (!H) for (let k = 0; k < h.length; k++) if (h[k] > H) H = h[k];
  const lift = (x, z) => {
    const fx = (x - x0) / cell, fz = (z - z0) / cell;
    if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return 0;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
    const a = h[k], b = h[k + 1], c = h[k + nx], d = h[k + nx + 1];
    if (a === 0 && b === 0 && c === 0 && d === 0) return 0;
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  return { lift, H, grid: t, zone: { minX: x0, minZ: z0, maxX: x0 + (nx - 1) * cell, maxZ: z0 + (nz - 1) * cell } };
}
