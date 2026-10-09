import { distToSegment, bboxOf } from './polygon.js';

export const PLATE_MAX_WALL = 8; // m: verder dan dit van een gevel → bordje op een paaltje
const SHARED_END = 1; // m: een eind waar een andere weg met dezelfde naam begint is geen echt straateinde

/** Dichtstbijzijnde punt van p op segment a-b, met t in [tMin, tMax] (fractie) zodat een bordje niet op de hoek valt. */
function closestOnEdge(p, a, b, margin) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 2 * margin + 0.1) return null;
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (len * len);
  t = Math.max(margin / len, Math.min(1 - margin / len, t));
  const q = [a[0] + t * dx, a[1] + t * dz];
  // normaal van de wand aan de kant van p
  let nx = dz / len, nz = -dx / len;
  if ((p[0] - q[0]) * nx + (p[1] - q[1]) * nz < 0) { nx = -nx; nz = -nz; }
  return { q, n: [nx, nz], d: Math.hypot(p[0] - q[0], p[1] - q[1]) };
}

/**
 * Plekken voor 3D-straatnaambordjes: aan beide uiteinden van elke benoemde weg (niet fietspaden), tegen de
 * dichtstbijzijnde gevel binnen PLATE_MAX_WALL, anders op een paaltje naast de weg.
 * @returns {{name:string,x:number,z:number,rot:number,pole:boolean,tier:number}[]}  rot = rotation.y (vlak-normaal +z → richting n)
 */
export function plateSites(roads, buildings, { maxWall = PLATE_MAX_WALL } = {}) {
  const named = roads.filter((r) => r.name && r.group !== 'cycleway' && r.points.length >= 2);
  const byName = new Map();
  for (const r of named) {
    if (!byName.has(r.name)) byName.set(r.name, []);
    byName.get(r.name).push(r);
  }
  const boxes = buildings.map((b) => ({ b, box: bboxOf(b.footprint) }));
  const sites = [];
  const seen = new Set();
  for (const r of named) {
    const pts = r.points;
    for (const end of [0, 1]) {
      const P = end ? pts[pts.length - 1] : pts[0];
      const Pn = end ? pts[pts.length - 2] : pts[1];
      const shared = byName.get(r.name).some((o) => o !== r && [o.points[0], o.points[o.points.length - 1]].some((e) => Math.hypot(e[0] - P[0], e[1] - P[1]) < SHARED_END));
      if (shared) continue;
      const key = `${r.name}|${Math.round(P[0])}|${Math.round(P[1])}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let best = null;
      for (const { b, box } of boxes) {
        if (P[0] < box.minX - maxWall || P[0] > box.maxX + maxWall || P[1] < box.minZ - maxWall || P[1] > box.maxZ + maxWall) continue;
        const f = b.footprint;
        for (let i = 0; i < f.length - 1; i++) {
          if (distToSegment(P, f[i], f[i + 1]) > maxWall) continue;
          const hit = closestOnEdge(P, f[i], f[i + 1], 0.5);
          if (hit && hit.d <= maxWall && (!best || hit.d < best.d)) best = hit;
        }
      }
      if (best) {
        sites.push({ name: r.name, x: best.q[0] + best.n[0] * 0.05, z: best.q[1] + best.n[1] * 0.05, rot: Math.atan2(best.n[0], best.n[1]), pole: false });
      } else {
        let dx = P[0] - Pn[0], dz = P[1] - Pn[1];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        const off = (r.width ?? 6) / 2 + 0.4;
        sites.push({ name: r.name, x: P[0] - dz * off, z: P[1] + dx * off, rot: Math.atan2(-dx, -dz), pole: true });
      }
    }
  }
  // Plekken die (bijna) samenvallen: plaats de bordjes boven elkaar (tier 0, 1, 2…) i.p.v. in elkaar.
  sites.forEach((s, i) => {
    s.tier = sites.slice(0, i).filter((o) => Math.hypot(o.x - s.x, o.z - s.z) < 0.7 && Math.abs(Math.sin(o.rot - s.rot)) < 0.3).length;
  });
  return sites;
}
