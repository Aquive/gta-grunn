import { distToSegment, bboxOf } from './polygon.js';

export const PLATE_MAX_WALL = 8; // m: verder dan dit van een gevel → bordje op een paaltje
export const CORNER_RADIUS = 3; // m: bordjes binnen deze afstand staan op dezelfde hoek (max. 1 per hoek)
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
  // rooster op de omhullenden (cellen van GRID m): alleen panden in de cellen rond P, in de oorspronkelijke volgorde
  const GRID = 50, grid = new Map(), gkey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
  boxes.forEach(({ box }, i) => {
    if (!(box.minX <= box.maxX && box.minZ <= box.maxZ)) return; // leeg/ongeldig footprint: valt nooit binnen bereik
    for (let cx = Math.floor((box.minX - maxWall) / GRID); cx <= Math.floor((box.maxX + maxWall) / GRID); cx++)
      for (let cz = Math.floor((box.minZ - maxWall) / GRID); cz <= Math.floor((box.maxZ + maxWall) / GRID); cz++) {
        const k = gkey(cx, cz); const l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]);
      }
  });
  const items = [];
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
      const cands = [];
      for (const i of grid.get(gkey(Math.floor(P[0] / GRID), Math.floor(P[1] / GRID))) ?? []) {
        const { b, box } = boxes[i];
        if (P[0] < box.minX - maxWall || P[0] > box.maxX + maxWall || P[1] < box.minZ - maxWall || P[1] > box.maxZ + maxWall) continue;
        const f = b.footprint;
        let best = null;
        for (let i = 0; i < f.length - 1; i++) {
          if (distToSegment(P, f[i], f[i + 1]) > maxWall) continue;
          const hit = closestOnEdge(P, f[i], f[i + 1], 0.5);
          if (hit && hit.d <= maxWall && (!best || hit.d < best.d)) best = hit;
        }
        if (best) cands.push({ x: best.q[0] + best.n[0] * 0.05, z: best.q[1] + best.n[1] * 0.05, rot: Math.atan2(best.n[0], best.n[1]), pole: false, d: best.d });
      }
      cands.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
      if (!cands.length) {
        let dx = P[0] - Pn[0], dz = P[1] - Pn[1];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        const off = (r.width ?? 6) / 2 + 0.4;
        cands.push({ x: P[0] - dz * off, z: P[1] + dx * off, rot: Math.atan2(-dx, -dz), pole: true, d: off });
        cands.push({ x: P[0] + dz * off, z: P[1] - dx * off, rot: Math.atan2(dx, dz), pole: true, d: off });
      }
      items.push({ name: r.name, cands });
    }
  }
  return assignCorners(items);
}

/**
 * Verdeelt bordjes over hoeken: per hoek (posities binnen CORNER_RADIUS) hooguit 1 bord. Elk item heeft kandidaat-hoeken
 * (beste eerst); een bord neemt de eerste vrije, anders vervalt het. Deterministisch: volgorde op afstand van de
 * beste kandidaat, dan naam. Een straatnaam die al op deze hoek hangt telt niet als extra bord.
 * @param {{name:string,cands:{x:number,z:number,rot:number,pole:boolean}[]}[]} items
 */
export function assignCorners(items, radius = CORNER_RADIUS) {
  const order = items.map((it, i) => ({ it, i })).filter(({ it }) => it.cands.length)
    .sort((a, b) => (a.it.cands[0].d ?? 0) - (b.it.cands[0].d ?? 0) || (a.it.name < b.it.name ? -1 : a.it.name > b.it.name ? 1 : 0) || a.i - b.i);
  const taken = [];
  const sites = [];
  for (const { it } of order) {
    const c = it.cands.find((k) => !taken.some((t) => Math.hypot(t.x - k.x, t.z - k.z) < radius));
    if (!c) continue;
    taken.push(c);
    sites.push({ name: it.name, x: c.x, z: c.z, rot: c.rot, pole: c.pole, tier: 0 });
  }
  return sites;
}
