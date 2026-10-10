// Grondlap onder de opritten en waterindex voor kadelijnen (pure functies, geen three).
// Het grote grondvlak (world.js) ligt plat op GROUND; waar het oprit-veld de grond optilt komt er een fijn rooster
// overheen dat alleen het land bedekt: roosterpunten in het water schuiven naar de dichtstbijzijnde waterrand,
// cellen die helemaal in het water liggen vallen weg. Zo steekt de lap niet over de verdiepte gracht.

import { inWater, quayEdges } from './bridges.js';
import { capChords } from './quays.js';
import { bboxOf } from './polygon.js';

/** Waterindex: inWater(x, z) en nearestShore(x, z) → [x, z] op de dichtstbijzijnde waterrand. */
export function createWaterIndex(waters) {
  const items = waters.map((w) => {
    const pts = w.polygon ?? w.line;
    const b = bboxOf(pts), pad = w.polygon ? 0 : w.width / 2;
    return { w, minX: b.minX - pad, maxX: b.maxX + pad, minZ: b.minZ - pad, maxZ: b.maxZ + pad, edges: null };
  });
  const wet = (x, z) => {
    for (const it of items) {
      if (x < it.minX || x > it.maxX || z < it.minZ || z > it.maxZ) continue;
      if (inWater([x, z], it.w)) return true;
    }
    return false;
  };
  // alleen echte oevers: randen tussen twee aangrenzende waterstukken (landzijde ook water) tellen niet
  const edgesOf = (it) => (it.edges ??= [...quayEdges(it.w), ...capChords(it.w)].filter((e) => {
    const mx = (e.a[0] + e.b[0]) / 2 + e.nx * 0.3, mz = (e.a[1] + e.b[1]) / 2 + e.nz * 0.3;
    return !wet(mx, mz);
  }));
  return {
    inWater: wet,
    nearestShore(x, z, maxDist = 30) {
      let best = null, bd = maxDist * maxDist;
      for (const it of items) {
        if (x < it.minX - maxDist || x > it.maxX + maxDist || z < it.minZ - maxDist || z > it.maxZ + maxDist) continue;
        for (const e of edgesOf(it)) {
          const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - e.a[0]) * dx + (z - e.a[1]) * dz) / l2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const px = e.a[0] + dx * t, pz = e.a[1] + dz * t, d = (px - x) ** 2 + (pz - z) ** 2;
          if (d < bd) { bd = d; best = [px, pz]; }
        }
      }
      return best;
    },
  };
}

/**
 * Driehoeken (xyz, non-indexed) van de grondlap: rooster van `cell` m over de zones, y = lift + y0.
 * Cellen met overal lift < `eps` vallen weg (daar ligt het vlakke grondvlak al goed).
 */
export function rampGroundTriangles(zones, lift, water, { cell = 2, eps = 0.004, y0 = 0 } = {}) {
  const seen = new Set(), corner = new Map(), out = [];
  const ck = (i, j) => i * 1000003 + j;
  const at = (i, j) => {
    const k = ck(i, j);
    let c = corner.get(k);
    if (c) return c;
    let x = i * cell, z = j * cell;
    const wet = water.inWater(x, z);
    if (wet) { const s = water.nearestShore(x, z, cell * 1.5); if (s) [x, z] = s; }
    c = { x, z, wet, y: y0 + lift(x, z) };
    corner.set(k, c);
    return c;
  };
  for (const zn of zones) {
    for (let i = Math.floor(zn.minX / cell); i < Math.ceil(zn.maxX / cell); i++) {
      for (let j = Math.floor(zn.minZ / cell); j < Math.ceil(zn.maxZ / cell); j++) {
        const k = ck(i, j);
        if (seen.has(k)) continue;
        seen.add(k);
        if (lift((i + 0.5) * cell, (j + 0.5) * cell) < eps && lift(i * cell, j * cell) < eps && lift((i + 1) * cell, (j + 1) * cell) < eps) continue;
        const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
        if (a.wet && b.wet && c.wet && d.wet) continue;
        if (Math.max(a.y, b.y, c.y, d.y) - y0 < eps) continue;
        // tegen de klok in van boven gezien (normaal omhoog): a, d, c en a, c, b
        for (const [p, q, r] of [[a, d, c], [a, c, b]]) {
          if (p.wet && q.wet && r.wet) continue;
          if ((p.wet || q.wet || r.wet) && water.inWater((p.x + q.x + r.x) / 3, (p.z + q.z + r.z) / 3)) continue; // steekt toch over het water
          out.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
        }
      }
    }
  }
  return Float32Array.from(out);
}
