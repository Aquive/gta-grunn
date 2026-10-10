import { ABRI_FOOTPRINT } from '../abri.js';
import { placeAbris, abriRing, busStopProps } from './abriPlacement.js';
import { pointInPolygon, distToSegment } from './polygon.js';

/** Vrije marge (m) rond het bushokje voor lantaarns, bankjes, prullenbakken en borden. */
export const PROP_KEEPOUT_MARGIN = 0.6;

/** Grondvlakken (gesloten ringen) van alle bushokjes: dezelfde plaatsing als props.js, bomen en bussen (placeAbris). */
export function abriKeepoutRings(city) {
  return placeAbris(busStopProps(city), city).map((pl) => abriRing(pl, ABRI_FOOTPRINT));
}

/** Is (x, z) binnen een ring of binnen `margin` m ervan? */
export function inRings(rings, x, z, margin = PROP_KEEPOUT_MARGIN) {
  for (const r of rings) {
    let near = false;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [a, b] of r) { if (a < minX) minX = a; if (a > maxX) maxX = a; if (b < minZ) minZ = b; if (b > maxZ) maxZ = b; }
    if (x < minX - margin || x > maxX + margin || z < minZ - margin || z > maxZ + margin) continue;
    if (pointInPolygon([x, z], r)) return true;
    for (let i = 0; i < r.length - 1 && !near; i++) near = distToSegment([x, z], r[i], r[i + 1]) < margin;
    if (near) return true;
  }
  return false;
}

/** Props (met x, z) die niet in een bushokje-zone staan. */
export function withoutAbriProps(props, city) {
  const rings = abriKeepoutRings(city);
  return rings.length ? props.filter((p) => !inRings(rings, p.x, p.z)) : props;
}
