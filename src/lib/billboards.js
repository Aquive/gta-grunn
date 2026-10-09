import { pointInPolygon, bboxOf, signedArea2 } from './polygon.js';
import { createRoadIndex, nearestRoadSegment } from './nearestRoad.js';

export const AD_TEXTS = ['Groningen, er gaat niets boven', 'Moi!', 'Stad', 'Martini', "Nait soez'n"];
export const AD_CHANCE = 0.25, MIN_WIDTH = 6, MIN_HEIGHT = 7, STREET_DIST = 10, VISIBLE_DIST = 25;

/** Deterministische hash → [0, 1) (geen Math.random). */
export function hash01(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * Blinde muren: footprint-rand > 6 m breed bij een pand > 7 m hoog, zonder weg binnen 10 m van het midden, maar met een weg binnen 25 m in de richting van de normaal
 * (zichtbaar vanaf een straat), en niet tegen een ander pand aan (achter-/binnenplaatsmuren). 25 % kans, deterministisch op id + rand.
 * -> [{ id, x, z, nx, nz, width, height, text }], (nx, nz) = naar buiten wijzende eenheidsnormaal.
 */
export function findBlindWalls(buildings, roads, { chance = AD_CHANCE } = {}) {
  const index = createRoadIndex(roads.map((r) => ({ name: 'x', points: r.points })));
  const boxes = buildings.map((b) => bboxOf(b.footprint));
  const out = [];
  const insideOther = (x, z, skip) => {
    for (let j = 0; j < buildings.length; j++) {
      if (j === skip) continue;
      const k = boxes[j];
      if (x < k.minX || x > k.maxX || z < k.minZ || z > k.maxZ) continue;
      if (pointInPolygon([x, z], buildings[j].footprint)) return true;
    }
    return false;
  };
  buildings.forEach((b, bi) => {
    if (b.landmark || !(b.height > MIN_HEIGHT) || b.footprint.length < 4) return;
    const ring = b.footprint;
    const ccw = signedArea2(ring) > 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (len <= MIN_WIDTH) continue;
      if (hash01(`${b.id}:${i}`) >= chance) continue; // goedkoopste filter eerst
      // normaal naar buiten: rechts van de looprichting bij ccw (in x/z-vlak met z zuid), anders links
      let nx = dz / len, nz = -dx / len;
      if (!ccw) { nx = -nx; nz = -nz; }
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (nearestRoadSegment(index, mx, mz, STREET_DIST)) continue; // geen straatzijde
      // wel zichtbaar vanaf een straat: weg binnen 25 m, in de richting van de normaal
      const seen = nearestRoadSegment(index, mx, mz, VISIBLE_DIST);
      if (!seen || (seen.point[0] - mx) * nx + (seen.point[1] - mz) * nz < 0.5 * seen.dist) continue;
      // vrije zichtlijn: 0,6 m uit de muur en elke 2 m richting de weg geen ander pand
      const px = mx + nx * 0.6, pz = mz + nz * 0.6;
      const [rx, rz] = seen.point, steps = Math.max(1, Math.floor(Math.hypot(rx - px, rz - pz) / 2));
      let blocked = false;
      for (let k = 0; k <= steps && !blocked; k++) {
        const f = k / steps, qx = px + (rx - px) * f, qz = pz + (rz - pz) * f;
        blocked = insideOther(qx, qz, bi);
      }
      if (blocked) continue;
      const text = AD_TEXTS[Math.floor(hash01(`${b.id}/${i}`) * AD_TEXTS.length)];
      out.push({ id: `${b.id}:${i}`, x: mx, z: mz, nx, nz, width: len, height: b.height, text });
    }
  });
  return out;
}
