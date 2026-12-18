// Grondmasker in wereldruimte voor de gras-/grondshader (src/grass.js) en de 3D-grasplukjes (src/tufts.js).
// Puur: geen THREE. Eén RGBA-raster over city.bounds op `res` m per texel (texelmiddens), bilineair te lezen:
//   r: getekende afstand tot de rand van weg/pad/fietspad: (d + 2) * 20, d in −2 … 10,75 m (negatief = op de weg)
//   g: "buiten de bebouwing": gras als standaardgrond (0 in de binnenstad-rechthoek, oplopend over RAMP m erbuiten,
//      0 tegen panden en op verhard terrein)
//   b: verhard terrein (bedrijventerrein, erf, parkeerplaats; city.rural type 'paved')
//   a: erf/stoep rond panden buiten de binnenstad (1 tegen de gevel, 0 vanaf ~6 m)
// Plus CPU-only `cover` (Uint8 per texel) voor het strooien van grasplukjes: 0 niets, 1 grasgrond, 2 + soort in een
// groenvlak (GREEN_KINDS), 10 slootkant.
import { bboxOf } from './polygon.js';
import { greenKindIndex } from './countryside.js';

export const DIST_MIN = -2, DIST_SCALE = 20;
export const RAMP = 40;
export const COVER = { none: 0, ground: 1, green: 2, ditch: 10 };

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Rechthoekafstand (0 erbinnen). */
const rectDist = (b, x, z) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));

/**
 * Minimaliseer in `field` (w × h, texelmiddens) de afstand tot segment a-b min `pad`, alleen binnen `reach` m.
 */
export function stampSegment(field, grid, a, b, pad, reach) {
  const { w, h, x0, z0, res } = grid;
  const r = pad + reach;
  const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - x0) / res)), i1 = Math.min(w - 1, Math.ceil((Math.max(a[0], b[0]) + r - x0) / res));
  const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - z0) / res)), j1 = Math.min(h - 1, Math.ceil((Math.max(a[1], b[1]) + r - z0) / res));
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  for (let j = j0; j <= j1; j++) {
    const z = z0 + (j + 0.5) * res;
    for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + 0.5) * res;
      let t = l2 > 0 ? ((x - a[0]) * dx + (z - a[1]) * dz) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = a[0] + dx * t - x, ez = a[1] + dz * t - z;
      const d = Math.sqrt(ex * ex + ez * ez) - pad;
      const k = j * w + i;
      if (d < field[k]) field[k] = d;
    }
  }
}

/** Vul de texels waarvan het midden in `poly` ligt met `fn(k)` (scanline, even-oneven). */
export function fillPolygon(grid, poly, fn) {
  const { w, h, x0, z0, res } = grid;
  const b = bboxOf(poly);
  const j0 = Math.max(0, Math.floor((b.minZ - z0) / res)), j1 = Math.min(h - 1, Math.ceil((b.maxZ - z0) / res));
  const xs = [];
  for (let j = j0; j <= j1; j++) {
    const z = z0 + (j + 0.5) * res;
    xs.length = 0;
    for (let p = 0, q = poly.length - 1; p < poly.length; q = p++) {
      const [ax, az] = poly[q], [bx, bz] = poly[p];
      if ((az > z) !== (bz > z)) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
    }
    xs.sort((m, n) => m - n);
    for (let s = 0; s + 1 < xs.length; s += 2) {
      const i0 = Math.max(0, Math.ceil((xs[s] - x0) / res - 0.5)), i1 = Math.min(w - 1, Math.floor((xs[s + 1] - x0) / res - 0.5));
      for (let i = i0; i <= i1; i++) fn(j * w + i);
    }
  }
}

/**
 * @param {object} city  roads, buildings, water, green, rural, bounds, core
 * @param {number} res   m per texel
 * @returns {{data: Uint8Array, cover: Uint8Array, w, h, x0, z0, res, box: {minX,minZ,maxX,maxZ}}}
 */
export function buildGroundMask(city, res = 2) {
  const b = city.bounds;
  const x0 = b.minX, z0 = b.minZ;
  const w = Math.max(1, Math.ceil((b.maxX - b.minX) / res)), h = Math.max(1, Math.ceil((b.maxZ - b.minZ) / res));
  const grid = { w, h, x0, z0, res };
  const n = w * h;
  const core = city.core ?? null;
  const REACH = 11;

  // r: afstand tot de wegrand
  const road = new Float32Array(n).fill(REACH);
  for (const r of city.roads ?? []) {
    if (!r.points || r.points.length < 2) continue;
    const pad = (r.width ?? 4) / 2;
    for (let i = 1; i < r.points.length; i++) stampSegment(road, grid, r.points[i - 1], r.points[i], pad, REACH);
  }
  for (const p of city.plazas ?? []) fillPolygon(grid, p.polygon, (k) => { road[k] = Math.min(road[k], -1); });

  // panden buiten de binnenstad: afstand tot de gevel (binnen = negatief)
  const bld = new Float32Array(n).fill(REACH);
  const outside = (poly) => !core || poly.some(([x, z]) => rectDist(core, x, z) > 0);
  for (const bl of city.buildings ?? []) {
    const fp = bl.footprint;
    if (!fp || fp.length < 4 || !outside(fp)) continue;
    for (let i = 1; i < fp.length; i++) stampSegment(bld, grid, fp[i - 1], fp[i], 0, 8);
    fillPolygon(grid, fp, (k) => { bld[k] = -1; });
  }

  // verhard terrein
  const paved = new Uint8Array(n);
  for (const it of city.rural ?? []) if (it.type === 'paved' && it.polygon?.length > 3) fillPolygon(grid, it.polygon, (k) => { paved[k] = 1; });

  // cover: groenvlakken, water, sloten
  const cover = new Uint8Array(n);
  const water = new Uint8Array(n);
  for (const g of city.green ?? []) if (g.polygon?.length > 3) fillPolygon(grid, g.polygon, (k) => { cover[k] = COVER.green + greenKindIndex(g.kind); });
  // ruig gras (Noorderplantsoen: rond boomstammen en langs het parkwater, lib/plantsoenDecor.js roughPatches): meer plukjes en bloemen
  const rough = COVER.green + greenKindIndex('meadow');
  for (const p of city.roughGreen ?? []) if (p?.length > 2) fillPolygon(grid, p, (k) => { cover[k] = rough; });
  for (const wt of city.water ?? []) if (wt.polygon?.length > 3) fillPolygon(grid, wt.polygon, (k) => { water[k] = 1; });
  const lineWater = new Float32Array(n).fill(REACH);
  for (const wt of city.water ?? []) {
    if (!wt.line || wt.line.length < 2) continue;
    for (let i = 1; i < wt.line.length; i++) stampSegment(lineWater, grid, wt.line[i - 1], wt.line[i], (wt.width ?? 10) / 2, 1);
  }
  const ditch = new Float32Array(n).fill(REACH);
  for (const it of city.rural ?? []) {
    if (it.type !== 'ditch' || !it.points) continue;
    for (let i = 1; i < it.points.length; i++) stampSegment(ditch, grid, it.points[i - 1], it.points[i], (it.width ?? 2) / 2, 3);
  }

  const data = new Uint8Array(n * 4);
  for (let j = 0; j < h; j++) {
    const z = z0 + (j + 0.5) * res;
    for (let i = 0; i < w; i++) {
      const k = j * w + i, x = x0 + (i + 0.5) * res;
      const dRoad = road[k];
      const outCore = core ? smoothstep(0, RAMP, rectDist(core, x, z)) : 1;
      const near = 1 - smoothstep(1, 4, bld[k]);
      const pv = paved[k];
      const rural = outCore * (1 - near) * (1 - pv);
      data[k * 4] = Math.max(0, Math.min(255, Math.round((dRoad - DIST_MIN) * DIST_SCALE)));
      data[k * 4 + 1] = Math.round(255 * rural);
      data[k * 4 + 2] = Math.round(255 * outCore * pv);
      data[k * 4 + 3] = Math.round(255 * outCore * near * (1 - pv));
      // plukjes: niet op wegen/water/in panden; slootkanten krijgen riet
      let c = cover[k];
      if (dRoad < 0.25 || water[k] || lineWater[k] < 0 || bld[k] < 0.3) c = COVER.none;
      else if (ditch[k] < 0) c = COVER.none;
      else if (ditch[k] < 1.6) c = COVER.ditch;
      else if (!c && rural > 0.5) c = COVER.ground;
      cover[k] = c;
    }
  }
  return { data, cover, w, h, x0, z0, res, box: { minX: x0, minZ: z0, maxX: x0 + w * res, maxZ: z0 + h * res } };
}

/** Texel-waarden op wereldpunt (dichtstbijzijnde texel); null buiten het raster. */
export function maskAt(mask, x, z) {
  const i = Math.floor((x - mask.x0) / mask.res), j = Math.floor((z - mask.z0) / mask.res);
  if (i < 0 || j < 0 || i >= mask.w || j >= mask.h) return null;
  const k = j * mask.w + i;
  return {
    roadDist: mask.data[k * 4] / DIST_SCALE + DIST_MIN,
    rural: mask.data[k * 4 + 1] / 255,
    paved: mask.data[k * 4 + 2] / 255,
    yard: mask.data[k * 4 + 3] / 255,
    cover: mask.cover[k],
  };
}

/**
 * Grof "buiten de bebouwing"-raster voor de contextring (alleen panden bekend, geen landgebruik): per cel van
 * `cell` m de afstand tot de dichtstbijzijnde pandhoek (chamfer), als gewicht smoothstep(near, far, d) in 0..255.
 * @param {number[][][]} footprints
 * @returns {{data: Uint8Array, w, h, box}}
 */
export function ruralFromBuildings(footprints, box, { cell = 8, near = 22, far = 55 } = {}) {
  const w = Math.max(1, Math.ceil((box.maxX - box.minX) / cell)), h = Math.max(1, Math.ceil((box.maxZ - box.minZ) / cell));
  const INF = 1e9, d = new Float32Array(w * h).fill(INF);
  for (const fp of footprints) {
    for (const [x, z] of fp) {
      const i = Math.floor((x - box.minX) / cell), j = Math.floor((z - box.minZ) / cell);
      if (i >= 0 && j >= 0 && i < w && j < h) d[j * w + i] = 0;
    }
  }
  const D = Math.SQRT2;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i; let v = d[k];
    if (i > 0) v = Math.min(v, d[k - 1] + 1);
    if (j > 0) { v = Math.min(v, d[k - w] + 1); if (i > 0) v = Math.min(v, d[k - w - 1] + D); if (i < w - 1) v = Math.min(v, d[k - w + 1] + D); }
    d[k] = v;
  }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) {
    const k = j * w + i; let v = d[k];
    if (i < w - 1) v = Math.min(v, d[k + 1] + 1);
    if (j < h - 1) { v = Math.min(v, d[k + w] + 1); if (i < w - 1) v = Math.min(v, d[k + w + 1] + D); if (i > 0) v = Math.min(v, d[k + w - 1] + D); }
    d[k] = v;
  }
  const data = new Uint8Array(w * h);
  for (let k = 0; k < data.length; k++) data[k] = Math.round(255 * smoothstep(near, far, d[k] * cell));
  return { data, w, h, box: { minX: box.minX, minZ: box.minZ, maxX: box.minX + w * cell, maxZ: box.minZ + h * cell } };
}
