// Oriëntatie van banken: de zitkant (lokale +z van het bankmodel) kijkt naar het looppad/plein/water, de rug naar gevel of rijbaan.
// Voorrang: expliciete richting (OSM `direction`, als radialen in `facing`) > water vlakbij > gevel vlakbij (rug tegen de gevel)
// > weg (rug naar de rijbaan, zitkant naar het trottoir) > oude rot-terugval.

export const WATER_REACH = 6; // m: binnen deze afstand tot een waterrand kijkt de bank naar het water
export const WALL_REACH = 2.2; // m: binnen deze afstand tot een gevel zit de rug tegen de gevel

/** Dichtstbijzijnde punt op een open/gesloten polylijn: {dist, px, pz} of null. */
function nearestOnLine(pts, x, z, reach) {
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (Math.min(a[0], b[0]) - reach > x || Math.max(a[0], b[0]) + reach < x || Math.min(a[1], b[1]) - reach > z || Math.max(a[1], b[1]) + reach < z) continue;
    const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
    const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2)) : 0;
    const px = a[0] + t * ex, pz = a[1] + t * ez, dist = Math.hypot(px - x, pz - z);
    if (dist <= reach && (!best || dist < best.dist)) best = { dist, px, pz };
  }
  return best;
}

/**
 * Zitrichting (rotatie om y waarmee lokale +z de zitrichting wordt).
 * @param {{x,z,nx?,nz?,rot?,facing?}} bench  (nx,nz) = buitennormaal weg → bank (van de rijbaan af)
 * @param {{wall?: {px,pz,dist}|null, water?: {px,pz,dist}|null}} near  dichtstbijzijnde gevel- en waterpunt
 */
export function benchFacing(bench, near = {}) {
  const dir = (dx, dz) => Math.atan2(dx, dz);
  if (Number.isFinite(bench.facing)) return bench.facing;
  const { wall, water } = near;
  if (water && water.dist <= WATER_REACH && (!wall || water.dist < wall.dist + 1)) return dir(water.px - bench.x, water.pz - bench.z);
  if (wall && wall.dist <= WALL_REACH) return dir(bench.x - wall.px, bench.z - wall.pz); // weg van de gevel
  if (bench.nx || bench.nz) return dir(bench.nx, bench.nz); // weg van de rijbaan
  return (bench.rot ?? 0) - Math.PI / 2;
}

/** Zoekt voor een bank de dichtstbijzijnde gevel en waterrand (stad-data: buildings[].footprint, water[].polygon/line). */
export function createFacingFinder(buildings = [], water = []) {
  const rings = buildings.map((b) => b.footprint).filter((r) => r?.length > 2);
  const waters = water.map((w) => ({ pts: w.polygon ?? w.line, half: w.polygon ? 0 : (w.width ?? 0) / 2 })).filter((w) => w.pts?.length > 1);
  // omhullende per ring/waterlijn: ligt de bank verder dan het bereik, dan slaat nearestOnLine toch elk segment over
  const boxes = (list) => {
    const out = new Float64Array(list.length * 4);
    list.forEach((pts, i) => {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of pts) { if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minZ) minZ = p[1]; if (p[1] > maxZ) maxZ = p[1]; }
      out[i * 4] = minX; out[i * 4 + 1] = maxX; out[i * 4 + 2] = minZ; out[i * 4 + 3] = maxZ;
    });
    return out;
  };
  const ringBox = boxes(rings), waterBox = boxes(waters.map((w) => w.pts));
  const outside = (bb, i, x, z, reach) => bb[i * 4] - reach > x || bb[i * 4 + 1] + reach < x || bb[i * 4 + 2] - reach > z || bb[i * 4 + 3] + reach < z;
  const probe = (bench) => {
    let wall = null, wat = null;
    for (let i = 0; i < rings.length; i++) {
      if (outside(ringBox, i, bench.x, bench.z, WALL_REACH)) continue;
      const h = nearestOnLine(rings[i], bench.x, bench.z, WALL_REACH); if (h && (!wall || h.dist < wall.dist)) wall = h;
    }
    for (let i = 0; i < waters.length; i++) {
      const w = waters[i];
      if (outside(waterBox, i, bench.x, bench.z, WATER_REACH + w.half)) continue;
      const h = nearestOnLine(w.pts, bench.x, bench.z, WATER_REACH + w.half); if (h && (!wat || h.dist < wat.dist)) wat = { ...h, dist: Math.max(0, h.dist - w.half) };
    }
    return { wall, water: wat };
  };
  const finder = (bench) => benchFacing(bench, probe(bench));
  /** Ligt de bank binnen WATER_REACH van een waterrand? */
  finder.nearWater = (bench) => { const w = probe(bench).water; return !!w && w.dist <= WATER_REACH; };
  return finder;
}
