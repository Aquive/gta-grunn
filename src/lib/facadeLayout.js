/**
 * Modulaire gevelopbouw (taak 45), puur: muurvlakken per pand uit de BAG-driehoeken, en per vlak een indeling in
 * raamassen (geheel aantal dat precies past), begane grond, verdiepingen en lijst. De shader in src/facadegen.js
 * leest dit per vertex en kiest daarmee een cel uit de stijlatlas. Deterministisch per pand-id.
 */
import { hash01, bayTarget, floorHeight } from './facadeClass.js';
import { bboxOf, pointInPolygon } from './polygon.js';

/** Hoogte (m) van de lijst-/daklijstband direct onder de goot, per stijl. */
export const CORNICE_HEIGHT = { S01: 0.3, S02: 0.5, S03: 0.9, S04: 1.0, S05: 0.7, S06: 0.6, S07: 0.4, S08: 0.25 };
/** Nominale hoogte (m) van de begane grond per stijl (woning); winkelpuien minstens SHOP_GROUND. */
export const GROUND_HEIGHT = { S01: 3.4, S02: 3.8, S03: 4.0, S04: 3.9, S05: 3.8, S06: 3.4, S07: 3.4, S08: 3.8 };
export const SHOP_GROUND = 3.8;
/** gType-codes naast G01–G06 (0–5): zijgevel (ramen tot de grond, geen pui) en blinde muur (geen ramen). */
export const G_SIDE = 6, G_BLANK = 7;
const SYMMETRIC = new Set(['S02', 'S03', 'S04']);

/**
 * Muurvlakken van één pand: driehoeken met (bijna) dezelfde horizontale normaal (< 5°) en afstand (< 0,35 m)
 * vormen één vlak. Per vlak: richting (dx, dz) langs de muur, u0 (begin), len, goot (laagste hoektop) en top.
 * @param {Float32Array|number[]} t  muurdriehoeken in meters, 9 getallen per driehoek
 * @returns {{tri: Int32Array, planes: {nx, nz, dx, dz, d, u0, len, eave, top, mid: [number, number]}[]}}  tri = vlakindex per driehoek (−1: horizontaal)
 */
export function wallPlanes(t) {
  const n = Math.floor(t.length / 9);
  const tri = new Int32Array(n).fill(-1);
  const planes = [];
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    const ax = t[o + 3] - t[o], ay = t[o + 4] - t[o + 1], az = t[o + 5] - t[o + 2];
    const bx = t[o + 6] - t[o], by = t[o + 7] - t[o + 1], bz = t[o + 8] - t[o + 2];
    const cx = ay * bz - az * by, cz = ax * by - ay * bx;
    const h = Math.hypot(cx, cz);
    if (h < 1e-6) continue;
    const nx = cx / h, nz = cz / h;
    const d = t[o] * nx + t[o + 2] * nz;
    let p = -1; // eerste passende vlak (zoals findIndex, zonder closure per driehoek)
    // Afstand van de hoekpunten tot het bestaande vlak, niet het verschil van d = p·n: een kleine normaalruis (0,5°) in
    // de dakrand-driehoeken geeft op 100–400 m van de oorsprong al > 0,35 m verschil in d en knipte de gevel van o.a.
    // Grote Markt 38 (Hoppe) in drie stukken van < 1,6 m = blinde wand.
    for (let k = 0; k < planes.length; k++) {
      const q = planes[k];
      if (q.nx * nx + q.nz * nz <= 0.996) continue;
      if (Math.abs(q.nx * t[o] + q.nz * t[o + 2] - q.d) < 0.35 && Math.abs(q.nx * t[o + 3] + q.nz * t[o + 5] - q.d) < 0.35 && Math.abs(q.nx * t[o + 6] + q.nz * t[o + 8] - q.d) < 0.35) { p = k; break; }
    }
    if (p < 0) { p = planes.length; planes.push({ nx, nz, dx: nz, dz: -nx, d, verts: [] }); }
    tri[i] = p;
    for (let k = 0; k < 9; k += 3) planes[p].verts.push(t[o + k], t[o + k + 1], t[o + k + 2]);
  }
  for (const q of planes) {
    let u0 = Infinity, u1 = -Infinity, top = -Infinity;
    const v = q.verts;
    for (let k = 0; k < v.length; k += 3) {
      const u = v[k] * q.dx + v[k + 2] * q.dz;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); top = Math.max(top, v[k + 1]);
    }
    let yA = -Infinity, yB = -Infinity, sx = 0, sz = 0;
    for (let k = 0; k < v.length; k += 3) {
      const u = v[k] * q.dx + v[k + 2] * q.dz;
      if (u < u0 + 0.6) yA = Math.max(yA, v[k + 1]);
      if (u > u1 - 0.6) yB = Math.max(yB, v[k + 1]);
      sx += v[k]; sz += v[k + 2];
    }
    const cnt = v.length / 3;
    // midden op de muur: zwaartepunt van de vertices, op het vlak geprojecteerd
    const mu = (u0 + u1) / 2, cu = (sx * q.dx + sz * q.dz) / cnt;
    q.mid = [sx / cnt + (mu - cu) * q.dx, sz / cnt + (mu - cu) * q.dz];
    q.u0 = u0; q.len = u1 - u0; q.eave = Math.min(yA, yB); q.top = top;
    delete q.verts;
  }
  return { tri, planes };
}

/**
 * Indeling van één muurvlak.
 * @param {{len, eave}} plane
 * @param {{style: string, gType: number, id: string, bayW?: number|null, floorH?: number|null}} o  bayW/floorH: gemeten
 *   aswijdte en verdiepingshoogte (facade-styles.json); zonder: stijlstandaard
 * @returns {{nBays, bayW, gH, fH, floors, cornH, doorBay, shift}}
 */
export function layoutPlane(plane, { style, gType, id, bayW: bayM = null, floorH: floorM = null, bays = null, floors: floorsN = null }) {
  // bays/floors: vaste aantallen uit een straatreferentie-spec (lib/streetRef.js) gaan voor de maten
  const nBays = plane.len < 1.6 ? 0 : bays ? Math.max(1, Math.min(bays, Math.floor(plane.len / 0.9))) : Math.max(1, Math.round(plane.len / (bayM ?? bayTarget(style))));
  const bayW = nBays ? plane.len / nBays : plane.len;
  const cornH = CORNICE_HEIGHT[style] ?? 0.5;
  const varF = floorM ? 1 : 1 + 0.08 * (2 * hash01(id, 'laag') - 1); // verdiepingshoogte ±8 %
  const varG = 1 + 0.06 * (2 * hash01(id, 'grond') - 1);
  const shop = gType >= 1 && gType <= 3;
  let gH = (shop ? Math.max(GROUND_HEIGHT[style] ?? 3.6, SHOP_GROUND) : GROUND_HEIGHT[style] ?? 3.6) * varG;
  gH = Math.min(gH, Math.max(1.5, plane.eave - cornH));
  const fHt = (floorM ?? floorHeight(style)) * varF;
  // spec-lagen gaan voor een lage BAG-goot: begane grond krimpt tot 2,4 m en verdiepingen tot 1,9 m voordat er een laag afvalt
  if (floorsN > 0 && (plane.eave - cornH - gH) / floorsN < 2.4) gH = Math.min(gH, Math.max(2.4, plane.eave - cornH - floorsN * 2.4));
  const avail = plane.eave - cornH - gH;
  const floors = avail < 1.8 ? 0 : floorsN != null ? Math.max(0, Math.min(floorsN, Math.floor(avail / 1.9))) : Math.max(1, Math.round(avail / fHt));
  const fH = floors ? avail / floors : fHt;
  let doorBay = 0;
  if (nBays > 1) {
    doorBay = SYMMETRIC.has(style) && (gType === 0 || gType === 4) && nBays % 2 === 1
      ? (nBays - 1) / 2 : Math.min(nBays - 1, Math.floor(hash01(id, 'deur') * nBays));
  }
  const shift = (style === 'S01' ? 0.08 : 0.03) * (2 * hash01(id, 'as') - 1); // raamas-afwijking (fractie van een as)
  return { nBays, bayW, gH, fH, floors, cornH, doorBay, shift };
}

/** Rooster van footprints (bbox per cel) voor snelle punt-in-buurpand-tests. */
export function createFootprintIndex(buildings, cellSize = 20) {
  const cells = new Map();
  for (const b of buildings) {
    if (!b.footprint || b.footprint.length < 4) continue;
    const box = bboxOf(b.footprint);
    const e = { b, box };
    for (let cx = Math.floor(box.minX / cellSize); cx <= Math.floor(box.maxX / cellSize); cx++) {
      for (let cz = Math.floor(box.minZ / cellSize); cz <= Math.floor(box.maxZ / cellSize); cz++) {
        const k = `${cx},${cz}`;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(e);
      }
    }
  }
  return { cells, cellSize };
}

/** Ligt [x, z] in het footprint van een ander pand dan `self`? */
export function insideOther(index, self, [x, z]) {
  const list = index.cells.get(`${Math.floor(x / index.cellSize)},${Math.floor(z / index.cellSize)}`) ?? [];
  for (const { b, box } of list) {
    if (b === self || (self && b.id === self.id)) continue;
    if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
    if (pointInPolygon([x, z], b.footprint)) return true;
  }
  return false;
}
