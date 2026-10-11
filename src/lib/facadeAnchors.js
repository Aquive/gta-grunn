// Ankerpunten langs de gevel van panden met info (monument/landmark/Wikidata) voor de interactables-registry (puur).
// Per voldoende lange wand om de ~4 m een punt 0,2 m buiten de gevel met de uitwaartse normaal; wanden die in een ander
// pand uitkomen (gemeenschappelijke muur) vervallen.
import { bboxOf, pointInPolygon } from './polygon.js';

export const ANCHOR_SPACING = 4;
export const MIN_WALL = 2.5;

/** Raster van pandvoetafdrukken voor "ligt dit punt in een pand?". */
export function createFootprintIndex(buildings, cell = 32) {
  const grid = new Map();
  const k = (cx, cz) => `${cx},${cz}`;
  for (const b of buildings) {
    if (!(b.footprint?.length >= 4)) continue;
    const box = bboxOf(b.footprint), e = { b, box };
    for (let cx = Math.floor(box.minX / cell); cx <= Math.floor(box.maxX / cell); cx++)
      for (let cz = Math.floor(box.minZ / cell); cz <= Math.floor(box.maxZ / cell); cz++) (grid.get(k(cx, cz)) ?? grid.set(k(cx, cz), []).get(k(cx, cz))).push(e);
  }
  return {
    /** Een pand dat (x, z) bevat, of null. */
    at(x, z) {
      for (const { b, box } of grid.get(k(Math.floor(x / cell), Math.floor(z / cell))) ?? []) {
        if (x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ && pointInPolygon([x, z], b.footprint)) return b;
      }
      return null;
    },
  };
}

/**
 * Hoe ver (m, hooguit `max`) je vanaf (x, z) langs (dx, dz) kunt gaan voordat je een pand binnenloopt, min `margin`.
 * Voor de bekijkcamera in smalle straten: de camera blijft vóór de eerste gevel.
 */
export function clearDistance(index, x, z, dx, dz, max, { step = 0.4, margin = 0.5 } = {}) {
  const d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  for (let s = step; ; s = Math.min(max, s + step)) {
    if (index.at(x + ux * s, z + uz * s)) return Math.max(0, s - step - margin);
    if (s >= max) return max;
  }
}

/** Ankers {x, z, nx, nz} langs de buitenwanden van één pand. `index.at` filtert wanden die aan een ander pand grenzen. */
export function facadeAnchors(b, index, { spacing = ANCHOR_SPACING, minWall = MIN_WALL } = {}) {
  const fp = b.footprint, out = [];
  for (let i = 0; i < fp.length - 1; i++) {
    const [ax, az] = fp[i], [bx, bz] = fp[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < minWall) continue;
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    let nx = uz, nz = -ux;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (pointInPolygon([mx + nx * 0.3, mz + nz * 0.3], fp)) { nx = -nx; nz = -nz; }
    const n = Math.max(1, Math.round(len / spacing));
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) / n) * len;
      const px = ax + ux * t + nx * 0.2, pz = az + uz * t + nz * 0.2;
      const other = index?.at(px + nx * 0.3, pz + nz * 0.3);
      if (other && other !== b) continue;
      out.push({ x: px, z: pz, nx, nz });
    }
  }
  return out;
}
