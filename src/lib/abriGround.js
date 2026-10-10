import { bboxOf } from './polygon.js';
import { inWater } from './bridges.js';

/**
 * Terreinopvraag voor de plaatsing en controle van bushokjes: BGT-grondklasse op een punt (city.ground uit
 * public/ground.bin), gebouwvoetafdrukken en OSM-water. Zonder grondlaag valt de rijbaan terug op de OSM-wegstroken.
 */

/** Rijbaan (waar de bus rijdt): de stoeprand ligt op de overgang van deze klassen naar iets anders. */
export const CARRIAGEWAY = new Set(['asfalt', 'rijklinker']);
/** Hier mag een abri niet staan (naast rijbaan): fietspad, parkeervlak, spoor, water, oever, kademuur, bos/akker. */
export const FORBIDDEN = new Set(['asfalt', 'rijklinker', 'fietspad', 'fietsklinker', 'parkeren', 'spoor', 'water', 'oever', 'kade', 'bos', 'bouwland']);
const NON_DRIVING = new Set(['pedestrian', 'footway', 'cycleway', 'path', 'steps', 'track', 'bridleway']);

function gridOf(items, boxOf, cell) {
  const cells = new Map();
  for (const it of items) {
    const b = boxOf(it);
    if (!b) continue;
    for (let cx = Math.floor(b.minX / cell); cx <= Math.floor(b.maxX / cell); cx++) {
      for (let cz = Math.floor(b.minZ / cell); cz <= Math.floor(b.maxZ / cell); cz++) {
        const k = cx * 100003 + cz;
        (cells.get(k) ?? cells.set(k, []).get(k)).push(it);
      }
    }
  }
  return (x, z) => cells.get(Math.floor(x / cell) * 100003 + Math.floor(z / cell)) ?? [];
}

/** Even-odd-puntinpolygoon over alle ringen (gaten tellen vanzelf mee), met de randen per 2 m-strook in z voorgesorteerd. */
const ROW = 2;
export function ringsContains(rings) {
  const rows = new Map();
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [x1, z1] = r[j], [x2, z2] = r[i];
      if (z1 === z2) continue;
      for (let k = Math.floor(Math.min(z1, z2) / ROW); k <= Math.floor(Math.max(z1, z2) / ROW); k++) (rows.get(k) ?? rows.set(k, []).get(k)).push(x1, z1, x2, z2);
    }
  }
  return (px, pz) => {
    const e = rows.get(Math.floor(pz / ROW));
    if (!e) return false;
    let inside = false;
    for (let i = 0; i < e.length; i += 4) {
      const xi = e[i + 2], zi = e[i + 3], xj = e[i], zj = e[i + 1];
      if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
}

const pad = (b, m) => ({ minX: b.minX - m, minZ: b.minZ - m, maxX: b.maxX + m, maxZ: b.maxZ + m });
const segD = (px, pz, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2)) : 0;
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
};

/**
 * @param {{ground?: {cls, rings}[], buildings?: {footprint}[], water?: object[], roads?: object[]}} city
 * @returns {{hasGround: boolean, classAt(x, z): string|null, inBuilding(x, z, margin?): boolean, inWater(x, z): boolean}}
 */
export function createSiteIndex({ ground = [], buildings = [], water = [], roads = [] } = {}) {
  const items = ground.filter((g) => g.rings?.[0]?.length > 2).map((g) => ({ cls: g.cls, b: bboxOf(g.rings[0]), rings: g.rings, has: null }));
  const gGrid = gridOf(items, (it) => it.b, 20);
  const blds = buildings.filter((b) => b.footprint?.length > 2).map((b) => ({ fp: b.footprint, b: bboxOf(b.footprint), has: null }));
  const bGrid = gridOf(blds, (it) => pad(it.b, 2), 25);
  const wat = water.filter((w) => w.polygon || w.line).map((w) => ({ polygon: w.polygon, line: w.line, width: w.width, has: null }));
  const wGrid = gridOf(wat, (w) => pad(bboxOf(w.polygon ?? w.line), (w.width ?? 0) / 2), 50);
  const driving = roads.filter((r) => r.group === 'road' && !NON_DRIVING.has(r.kind) && r.points?.length > 1);
  const rGrid = gridOf(driving, (r) => pad(bboxOf(r.points), (r.width ?? 6) / 2), 25);

  function groundAt(x, z) {
    for (const it of gGrid(x, z)) {
      const { b } = it;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      if ((it.has ??= ringsContains(it.rings))(x, z)) return it.cls;
    }
    return null;
  }
  function osmCarriage(x, z) {
    for (const r of rGrid(x, z)) {
      const hw = (r.width ?? 6) / 2;
      for (let i = 1; i < r.points.length; i++) if (segD(x, z, r.points[i - 1], r.points[i]) < hw) return true;
    }
    return false;
  }
  const hasGround = items.length > 0;
  // opvragingen per 5 cm-rastercel onthouden: de plaatsing toetst veel overlappende kandidaten
  const Q = 20, memoC = new Map(), memoB = new Map(), memoW = new Map();
  const qk = (x, z) => Math.round(x * Q) * 4194304 + Math.round(z * Q);
  return {
    hasGround,
    /** BGT-klasse op (x, z) (5 cm-raster); zonder grondlaag 'asfalt' binnen een OSM-rijweg, anders null. */
    classAt(x, z) {
      const k = qk(x, z);
      let c = memoC.get(k);
      if (c === undefined) {
        const px = Math.round(x * Q) / Q, pz = Math.round(z * Q) / Q;
        c = hasGround ? groundAt(px, pz) : (osmCarriage(px, pz) ? 'asfalt' : null);
        memoC.set(k, c);
      }
      return c;
    },
    /** Binnen een gebouw (margin 0: 5 cm-raster) of binnen `margin` m van de gevel. */
    inBuilding(x, z, margin = 0) {
      if (!margin) {
        const k = qk(x, z);
        let r = memoB.get(k);
        if (r === undefined) memoB.set(k, (r = inBld(Math.round(x * Q) / Q, Math.round(z * Q) / Q, 0)));
        return r;
      }
      return inBld(x, z, margin);
    },
    /** In OSM-water (polygoon of lijn met breedte), 5 cm-raster. */
    inWater(x, z) {
      const k = qk(x, z);
      let r = memoW.get(k);
      if (r === undefined) {
        const px = Math.round(x * Q) / Q, pz = Math.round(z * Q) / Q;
        r = wGrid(px, pz).some((w) => (w.polygon ? (w.has ??= ringsContains([w.polygon]))(px, pz) : inWater([px, pz], w)));
        memoW.set(k, r);
      }
      return r;
    },
  };
  function inBld(x, z, margin) {
    for (const it of bGrid(x, z)) {
      const { b, fp } = it;
      if (x < b.minX - margin || x > b.maxX + margin || z < b.minZ - margin || z > b.maxZ + margin) continue;
      if ((it.has ??= ringsContains([fp]))(x, z)) return true;
      if (margin > 0) for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) if (segD(x, z, fp[j], fp[i]) < margin) return true;
    }
    return false;
  }
}
