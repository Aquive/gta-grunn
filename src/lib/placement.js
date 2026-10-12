import { createRoadIndex, nearestRoadSegment } from './nearestRoad.js';
import { pointInPolygon, bboxOf, distToSegment } from './polygon.js';

const EDGE_OFFSET = 0.5; // m buiten de rijbaanrand
const OUT_OFFSET = 0.3; // m buiten een gebouw-footprint

/**
 * Plaatsing van straatmeubilair t.o.v. rijbanen (group 'road') en BAG-footprints.
 * Rijbaanbreedte uit road.width; de weg-as is de polyline.
 */
export function createPlacer(roads, buildings) {
  const carriage = roads.filter((r) => r.group === 'road' && r.points.length >= 2);
  const half = new Map(carriage.map((r) => [String(r.id), (r.width ?? 6) / 2]));
  const oneway = new Map(carriage.map((r) => [String(r.id), !!r.oneway]));
  const index = createRoadIndex(carriage.map((r) => ({ ...r, name: String(r.id) })));
  const boxes = buildings.map((b) => ({ ring: b.footprint, box: bboxOf(b.footprint) }));
  // rooster op de omhullenden (panden in oorspronkelijke volgorde per cel): footprintAt geeft zo nog steeds het eerste
  // pand in de lijst, wallDist het minimum over dezelfde panden — alleen zonder alle panden langs te lopen
  const CELL = 32, grid = new Map(), gk = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
  boxes.forEach((b) => {
    for (let cx = Math.floor(b.box.minX / CELL); cx <= Math.floor(b.box.maxX / CELL); cx++) {
      for (let cz = Math.floor(b.box.minZ / CELL); cz <= Math.floor(b.box.maxZ / CELL); cz++) {
        const k = gk(cx, cz), l = grid.get(k);
        if (l) l.push(b); else grid.set(k, [b]);
      }
    }
  });

  const footprintAt = (x, z) => {
    const list = grid.get(gk(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return null;
    for (const { ring, box } of list) {
      if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
      if (pointInPolygon([x, z], ring)) return ring;
    }
    return null;
  };
  const wallDist = (x, z, reach = 3) => {
    let best = reach;
    if (x !== x || z !== z) return boxes.length ? NaN : best; // NaN: zoals de volledige lus (Math.min met NaN)
    if (!Number.isFinite(x) || !Number.isFinite(z)) return best; // oneindig ver: geen pand binnen bereik
    for (let cx = Math.floor((x - reach) / CELL); cx <= Math.floor((x + reach) / CELL); cx++) {
      for (let cz = Math.floor((z - reach) / CELL); cz <= Math.floor((z + reach) / CELL); cz++) {
        for (const { ring, box } of grid.get(gk(cx, cz)) ?? []) { // een pand in meer cellen: min telt hem gewoon opnieuw
          if (x < box.minX - reach || x > box.maxX + reach || z < box.minZ - reach || z > box.maxZ + reach) continue;
          for (let i = 0; i < ring.length - 1; i++) best = Math.min(best, distToSegment([x, z], ring[i], ring[i + 1]));
        }
      }
    }
    return best;
  };

  /** Dichtstbijzijnde rijbaan: {half, dx, dz (eenheidsrichting a→b), dist, point, oneway} of null. */
  function road(x, z, reach = 25) {
    const seg = nearestRoadSegment(index, x, z, reach);
    if (!seg) return null;
    const dx = seg.b[0] - seg.a[0], dz = seg.b[1] - seg.a[1];
    const len = Math.hypot(dx, dz) || 1;
    return { half: half.get(seg.name), dx: dx / len, dz: dz / len, dist: seg.dist, point: seg.point, oneway: oneway.get(seg.name) };
  }
  const onRoadway = (x, z) => { const r = road(x, z, 20); return !!r && r.dist < r.half; };

  /**
   * Verschuif een punt dat op of vlak bij de rijbaan ligt naar de rand (half + 0,5 m loodrecht op het segment):
   * rechterkant in rijrichting, tenzij die dicht bij of in een gebouw ligt en links verder ervandaan.
   * @returns {{x,z,nx,nz,moved,road}} (nx,nz) = eenheidsnormaal weg → object (de buitenkant)
   */
  function toRoadside(x, z) {
    const r = road(x, z);
    if (!r) return { x, z, nx: 0, nz: 0, moved: false, road: null };
    if (r.dist >= r.half + 0.3) {
      const ox = x - r.point[0], oz = z - r.point[1], l = Math.hypot(ox, oz) || 1;
      return { x, z, nx: ox / l, nz: oz / l, moved: false, road: r };
    }
    const d = r.half + EDGE_OFFSET;
    const right = [-r.dz, r.dx];
    const cand = (s) => [r.point[0] + s * right[0] * d, r.point[1] + s * right[1] * d];
    const score = (p) => (footprintAt(p[0], p[1]) ? -1 : wallDist(p[0], p[1]));
    const pr = cand(1), pl = cand(-1);
    const s = score(pr) >= score(pl) - 0.5 ? 1 : -1;
    const p = s > 0 ? pr : pl;
    return { x: p[0], z: p[1], nx: s * right[0], nz: s * right[1], moved: true, road: r };
  }

  /** Punt in een footprint → dichtstbijzijnde punt erbuiten + 0,3 m; anders ongewijzigd. */
  function pushOut(x, z) {
    const ring = footprintAt(x, z);
    if (!ring) return [x, z];
    let best = null, bestD = Infinity;
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1];
      const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
      const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2)) : 0;
      const q = [a[0] + t * ex, a[1] + t * ez];
      const d = Math.hypot(q[0] - x, q[1] - z);
      if (d < bestD) { bestD = d; best = q; }
    }
    const dx = best[0] - x, dz = best[1] - z, l = Math.hypot(dx, dz) || 1;
    return [best[0] + (dx / l) * OUT_OFFSET, best[1] + (dz / l) * OUT_OFFSET];
  }

  /**
   * Dichtstbijzijnde gevel binnen `reach` m (ook vanuit een punt in het pand): {x, z (punt op de gevel), nx, nz (uitwaartse
   * normaal), dist} of null.
   */
  function nearestWall(x, z, reach = 3) {
    let best = null;
    for (let cx = Math.floor((x - reach) / CELL); cx <= Math.floor((x + reach) / CELL); cx++) {
      for (let cz = Math.floor((z - reach) / CELL); cz <= Math.floor((z + reach) / CELL); cz++) {
        for (const { ring, box } of grid.get(gk(cx, cz)) ?? []) {
          if (x < box.minX - reach || x > box.maxX + reach || z < box.minZ - reach || z > box.maxZ + reach) continue;
          for (let i = 0; i < ring.length - 1; i++) {
            const a = ring[i], b = ring[i + 1];
            const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
            if (!l2) continue;
            const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2));
            const qx = a[0] + t * ex, qz = a[1] + t * ez, d = Math.hypot(qx - x, qz - z);
            if (d >= reach || (best && d >= best.dist)) continue;
            const l = Math.sqrt(l2);
            let nx = ez / l, nz = -ex / l;
            if (pointInPolygon([qx + nx * 0.3, qz + nz * 0.3], ring)) { nx = -nx; nz = -nz; }
            best = { x: qx, z: qz, nx, nz, dist: d };
          }
        }
      }
    }
    return best;
  }

  return { road, onRoadway, toRoadside, pushOut, footprintAt, nearestWall };
}
