import { offsetPolyline, LANE_OFFSET } from './roadGraph.js';
import { createSegIndex, onOtherRoad, sampleAlong } from './roadDetails.js';

// Geparkeerde auto's langs wegen met parking-tags (r.parking = 'left' | 'right' | 'both'): om de 6,5 m een auto, 60 % bezetting.

export const PARKED = { spacing: 6.5, occupancy: 0.6, length: 4.2, width: 1.8, endMargin: 4 };

const frac = (n) => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

/** Dwarsafstand van de auto-as tot de wegas: buiten de rijstrook van het verkeer (LANE_OFFSET.road + halve breedte van beide auto's). */
export function parkOffset(roadWidth) {
  const clearOfLane = LANE_OFFSET.road + PARKED.width / 2 + PARKED.width / 2 + 0.05;
  return Math.max(clearOfLane, roadWidth / 2 - 1.0);
}

/** Hoekpunten (gesloten ring, 5 punten) van de botsingsrechthoek (standaard 4,2 × 1,8) op (x, z) met heading (0 = -z). */
export function parkedRing(x, z, heading, length = PARKED.length, width = PARKED.width) {
  const fx = Math.sin(heading), fz = -Math.cos(heading), rx = Math.cos(heading), rz = Math.sin(heading);
  const hl = length / 2, hw = width / 2;
  const pt = (f, r) => [Math.round((x + fx * f + rx * r) * 100) / 100, Math.round((z + fz * f + rz * r) * 100) / 100];
  const ring = [pt(hl, -hw), pt(hl, hw), pt(-hl, hw), pt(-hl, -hw)];
  return [...ring, ring[0]];
}

/**
 * @param {Array} roads  city.roads
 * @param {{blocked?: (ring:number[][]) => boolean, size?: (id:number) => {length:number, width:number}}} opts
 *   blocked: ring overlapt iets (gebouw, kade, ...); size: maten per auto (carrosserie), standaard PARKED
 * @returns {Array<{id:number, x:number, z:number, heading:number, ring:number[][]}>}
 */
export function parkedCars(roads, { blocked = () => false, size = null } = {}) {
  const index = createSegIndex(roads);
  const out = [];
  for (const r of roads) {
    if (r.group !== 'road' || !r.parking || r.points.length < 2) continue;
    const sides = r.parking === 'both' ? [1, -1] : r.parking === 'right' ? [1] : [-1];
    for (const side of sides) {
      const line = offsetPolyline(r.points, side * parkOffset(r.width));
      let total = 0;
      const cum = [0];
      for (let i = 1; i < line.length; i++) { total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); cum.push(total); }
      let k = 0;
      for (let s = PARKED.endMargin + PARKED.length / 2; s <= total - PARKED.endMargin - PARKED.length / 2; s += PARKED.spacing, k++) {
        const id = Math.abs(Math.imul(r.id, 7919) + k * 31 + (side > 0 ? 1 : 2));
        if (frac(id) >= PARKED.occupancy) continue;
        const p = sampleAlong(line, cum, s);
        if (onOtherRoad(index, p.x, p.z, r.id, 1.5)) continue;
        // rechterzijde parkeert in rijrichting, linkerzijde tegen de rijrichting in (zoals het verkeer zelf zou staan)
        const heading = Math.atan2(side * p.dx, -side * p.dz);
        const dims = size?.(id);
        const ring = parkedRing(p.x, p.z, heading, dims?.length, dims?.width);
        if (blocked(ring)) continue;
        out.push({ id, x: p.x, z: p.z, heading, ring });
      }
    }
  }
  return out;
}

/** Id voor de kleurkeuze, onafhankelijk van de bezettingshash (anders alleen grijs/zwart: bezetting en kleur delen dezelfde frac). */
export const parkedColorId = (id) => (Math.imul(id ^ 0x9e3779b9, 2246822519) >>> 0) % 1000003;
