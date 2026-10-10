// Straatgevels voor fotogevels: muursegmenten van BAG-panden die naar een straat of plein kijken (pure functies).
import { pointInPolygon, distToSegment, bboxOf } from './polygon.js';
import { buildingAt } from './photoVisibility.js';

/** Horizontale buitennormaal (eenheid) van rand a->b van footprint fp. */
export function outwardNormal(fp, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
  let n = [dz / len, -dx / len];
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (pointInPolygon([mid[0] + n[0] * 0.2, mid[1] + n[1] * 0.2], fp)) n = [-n[0], -n[1]];
  return n;
}

/** Voeg opeenvolgende, (bijna) collineaire randen samen (afwijking ≤ tol m van de lijn). Retourneert [{a, b, i0, i1}] met footprint-indices. */
export function mergeCollinear(fp, tol = 0.25) {
  const n = fp.length - 1; // gesloten ring
  const out = [];
  let i = 0;
  while (i < n) {
    let j = i + 1;
    while (j < n) {
      const a = fp[i], b = fp[j + 1];
      let ok = true;
      for (let k = i + 1; k <= j; k++) if (distToSegment(fp[k], a, b) > tol) { ok = false; break; }
      if (!ok) break;
      j++;
    }
    out.push({ a: fp[i], b: fp[j], i0: i, i1: j });
    i = j;
  }
  return out;
}

/** Wegsegment-grid: [{a, b, half}] met half = halve wegbreedte. */
export function createRoadStripIndex(roads, cell = 25) {
  const cells = new Map();
  for (const r of roads) {
    const half = (r.width ?? 4) / 2;
    for (let i = 0; i < r.points.length - 1; i++) {
      const s = { a: r.points[i], b: r.points[i + 1], half };
      const x0 = Math.min(s.a[0], s.b[0]) - half, x1 = Math.max(s.a[0], s.b[0]) + half;
      const z0 = Math.min(s.a[1], s.b[1]) - half, z1 = Math.max(s.a[1], s.b[1]) + half;
      for (let cx = Math.floor(x0 / cell); cx <= Math.floor(x1 / cell); cx++) {
        for (let cz = Math.floor(z0 / cell); cz <= Math.floor(z1 / cell); cz++) {
          const k = `${cx},${cz}`;
          let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push(s);
        }
      }
    }
  }
  return { cell, cells };
}

const onRoad = (ri, x, z) => (ri.cells.get(`${Math.floor(x / ri.cell)},${Math.floor(z / ri.cell)}`) ?? []).some((s) => distToSegment([x, z], s.a, s.b) <= s.half);

/**
 * Straatgevels van alle panden. Een (samengevoegd) muursegment telt als het ≥ minLen m lang is en een straal vanuit
 * het midden langs de buitennormaal binnen maxDist m een weg(strook) of plein raakt vóórdat hij een ander pand raakt.
 * @param buildings [{id, footprint, height}], skip: Set van id's (landmarks, Grote Markt-skins)
 * @returns [{key, id, seg, a, b, len, normal, mid, dist}] (deterministische volgorde)
 */
export function streetFacades(buildings, { roads = [], plazas = [], footprintIndex, skip = new Set(), maxDist = 12, minLen = 3, step = 0.5 } = {}) {
  const ri = createRoadStripIndex(roads);
  const plazaPolys = plazas.map((p) => ({ poly: p.polygon, box: bboxOf(p.polygon) }));
  const inPlaza = (x, z) => plazaPolys.some(({ poly, box }) => x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ && pointInPolygon([x, z], poly));
  const out = [];
  for (const b of buildings) {
    if (skip.has(b.id) || !b.footprint || b.footprint.length < 4) continue;
    const segs = mergeCollinear(b.footprint);
    segs.forEach((seg, si) => {
      let s = seg;
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      if (len < minLen) return;
      const normal = outwardNormal(b.footprint, s.a, s.b);
      // a links, b rechts gezien van buitenaf (kijkrichting -normaal; rechts = (nz, -nx)), anders spiegelt de textuur
      const ltr = (s.b[0] - s.a[0]) * normal[1] - (s.b[1] - s.a[1]) * normal[0] >= 0;
      if (!ltr) s = { ...s, a: s.b, b: s.a };
      const mid = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
      // drie stralen (midden en op 1/4, 3/4) zodat een smalle steeg naast het midden niet beslist
      let hit = Infinity;
      for (const f of [0.5, 0.25, 0.75]) {
        const o = [s.a[0] + (s.b[0] - s.a[0]) * f, s.a[1] + (s.b[1] - s.a[1]) * f];
        for (let d = step; d <= maxDist; d += step) {
          const x = o[0] + normal[0] * d, z = o[1] + normal[1] * d;
          if (footprintIndex && buildingAt(footprintIndex, x, z, b.id) >= 0) break;
          if (onRoad(ri, x, z) || inPlaza(x, z)) { hit = Math.min(hit, d); break; }
        }
        if (hit < Infinity) break;
      }
      if (hit === Infinity) return;
      out.push({ key: `${b.id}:${si}`, id: b.id, seg: si, a: s.a, b: s.b, len, normal, mid, dist: hit });
    });
  }
  return out;
}

/**
 * Gootshoogte van een muursegment uit 3D BAG-muurvertices [[x,y,z]]: de laagste van de twee hoek-tops
 * (hoogste vertex binnen r m van elke hoek). Valt terug op `fallback` als er geen vertices zijn.
 */
export function segmentEaveHeight(verts, a, b, fallback = 10, r = 0.6) {
  const top = (p) => {
    let t = -Infinity;
    for (const v of verts) if (Math.hypot(v[0] - p[0], v[2] - p[1]) < r && v[1] > t) t = v[1];
    return t;
  };
  const h = Math.min(top(a), top(b));
  return Number.isFinite(h) && h > 1 ? h : fallback;
}

/**
 * Hoe ver staat de echte 3D BAG-muur vóór (+) of achter (−) de footprint-rand a-b (meter langs de buitennormaal)?
 * Mediaan van de normaalafstand van muurvertices die binnen `tol` m van de rand liggen (en tussen a en b). 0 zonder vertices.
 */
export function segmentWallOffset(verts, a, b, normal, tol = 0.6) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  if (L2 < 1e-9) return 0;
  const d = [];
  for (const v of verts) {
    const t = ((v[0] - a[0]) * dx + (v[2] - a[1]) * dz) / L2;
    if (t < 0.02 || t > 0.98) continue;
    const off = (v[0] - a[0]) * normal[0] + (v[2] - a[1]) * normal[1];
    if (Math.abs(off) <= tol) d.push(off);
  }
  if (!d.length) return 0;
  d.sort((p, q) => p - q);
  return d[Math.floor(d.length / 2)];
}
