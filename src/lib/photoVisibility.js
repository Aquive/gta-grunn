// Ruimtelijke index op BAG-footprints en zichtlijntests (pure functies; spelcoördinaten x oost, z zuid, y omhoog).
import { pointInPolygon, bboxOf } from './polygon.js';

/** Grid-index: cel -> lijst van pand-indices. items: [{id, footprint, height}] */
export function createFootprintIndex(items, cell = 25) {
  const cells = new Map();
  const boxes = items.map((b) => bboxOf(b.footprint));
  boxes.forEach((bx, i) => {
    for (let cx = Math.floor(bx.minX / cell); cx <= Math.floor(bx.maxX / cell); cx++) {
      for (let cz = Math.floor(bx.minZ / cell); cz <= Math.floor(bx.maxZ / cell); cz++) {
        const k = `${cx},${cz}`;
        let l = cells.get(k);
        if (!l) cells.set(k, (l = []));
        l.push(i);
      }
    }
  });
  return { cell, cells, items, boxes };
}

/** Indices van panden waarvan de bbox het rechthoekje [x0..x1]x[z0..z1] raakt (deterministisch gesorteerd). */
export function candidatesIn(index, x0, z0, x1, z1) {
  const { cell, cells, boxes } = index;
  const out = new Set();
  for (let cx = Math.floor(Math.min(x0, x1) / cell); cx <= Math.floor(Math.max(x0, x1) / cell); cx++) {
    for (let cz = Math.floor(Math.min(z0, z1) / cell); cz <= Math.floor(Math.max(z0, z1) / cell); cz++) {
      for (const i of cells.get(`${cx},${cz}`) ?? []) {
        const b = boxes[i];
        if (b.maxX >= Math.min(x0, x1) && b.minX <= Math.max(x0, x1) && b.maxZ >= Math.min(z0, z1) && b.minZ <= Math.max(z0, z1)) out.add(i);
      }
    }
  }
  return [...out].sort((a, b) => a - b);
}

/** Pand-index waarin punt [x, z] ligt (of -1). */
export function buildingAt(index, x, z, excludeId = null) {
  for (const i of candidatesIn(index, x, z, x, z)) {
    const b = index.items[i];
    if (b.id !== excludeId && pointInPolygon([x, z], b.footprint)) return i;
  }
  return -1;
}

/** Parameter t (0..1) van het snijpunt van segment p->q met segment a->b, of null. */
function segT(p, q, a, b) {
  const rx = q[0] - p[0], rz = q[1] - p[1], sx = b[0] - a[0], sz = b[1] - a[1];
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((a[0] - p[0]) * sz - (a[1] - p[1]) * sx) / den;
  const u = ((a[0] - p[0]) * rz - (a[1] - p[1]) * rx) / den;
  return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : null;
}

/**
 * Is de 3D-straal van `from` [x,y,z] naar `to` [x,y,z] geblokkeerd door een ander pand?
 * Een pand blokkeert als de straal zijn footprint-rand kruist op een hoogte onder de pandhoogte.
 * Het laatste stuk (`endMargin` m) bij `to` telt niet mee, zodat de eigen gevel niet blokkeert.
 */
export function rayBlocked(index, from, to, { excludeId = null, endMargin = 0.3 } = {}) {
  const dx = to[0] - from[0], dz = to[2] - from[2];
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return false;
  const tMax = Math.max(0, 1 - endMargin / len);
  const p = [from[0], from[2]], q = [from[0] + dx * tMax, from[2] + dz * tMax];
  for (const i of candidatesIn(index, p[0], p[1], q[0], q[1])) {
    const b = index.items[i];
    if (b.id === excludeId) continue;
    const fp = b.footprint, h = b.height ?? 10;
    for (let k = 0; k < fp.length - 1; k++) {
      const t = segT(p, q, fp[k], fp[k + 1]);
      if (t == null) continue;
      const y = from[1] + (to[1] - from[1]) * t * tMax;
      if (y < h) return true;
    }
  }
  return false;
}

/**
 * Bomen (city.props kind 'tree') als occluders: stam (r 0,4 m tot 3 m) en kroon (r `crown` m van 2,5 tot 9 m).
 * Index: grid op 20 m. Retourneert true als de 3D-straal from->to een boom raakt.
 */
export function createTreeIndex(trees, cell = 20) {
  const cells = new Map();
  for (const t of trees) {
    const k = `${Math.floor(t.x / cell)},${Math.floor(t.z / cell)}`;
    let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push(t);
  }
  return { cell, cells };
}

export function treeBlocked(index, from, to, { crown = 2.2 } = {}) {
  const { cell, cells } = index;
  const x0 = Math.min(from[0], to[0]) - crown, x1 = Math.max(from[0], to[0]) + crown;
  const z0 = Math.min(from[2], to[2]) - crown, z1 = Math.max(from[2], to[2]) + crown;
  const dx = to[0] - from[0], dz = to[2] - from[2], L2 = dx * dx + dz * dz;
  if (L2 < 1e-9) return false;
  for (let cx = Math.floor(x0 / cell); cx <= Math.floor(x1 / cell); cx++) for (let cz = Math.floor(z0 / cell); cz <= Math.floor(z1 / cell); cz++) {
    for (const t of cells.get(`${cx},${cz}`) ?? []) {
      const s = ((t.x - from[0]) * dx + (t.z - from[2]) * dz) / L2;
      if (s <= 0.02 || s >= 0.98) continue; // boom achter de camera of tegen de gevel
      const d = Math.hypot(from[0] + dx * s - t.x, from[2] + dz * s - t.z);
      const y = from[1] + (to[1] - from[1]) * s;
      if ((d < 0.4 && y < 3) || (d < crown && y >= 2.5 && y <= 9)) return true;
    }
  }
  return false;
}
