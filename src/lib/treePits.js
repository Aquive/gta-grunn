/**
 * Boomspiegels: de BGT tekent het onverharde vak rond een straatboom als klein 'onverhard' vlakje (halfverhard) in de
 * bestrating; OSM-bomen (natural=tree) liggen er een paar meter naast (puntnauwkeurigheid). snapTreesToPits zet elke
 * boom in het midden van zijn dichtstbijzijnde spiegel, zodat de boom in zijn eigen gat staat.
 */
export const PIT_MAX_AREA = 6;
export const PIT_MIN_AREA = 0.3;
export const PIT_MAX_EXTENT = 3.2;
export const PIT_SNAP_RADIUS = 3;

function ringStats(r) {
  let a = 0, cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], f = p[0] * q[1] - q[0] * p[1];
    a += f; cx += (p[0] + q[0]) * f; cz += (p[1] + q[1]) * f;
    x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]);
  }
  a /= 2;
  const w = x1 - x0, h = z1 - z0;
  const c = Math.abs(a) > 1e-6 ? [cx / (6 * a), cz / (6 * a)] : [(x0 + x1) / 2, (z0 + z1) / 2];
  return { area: Math.abs(a), c, w, h };
}

/** Middelpunten [{x, z, area}] van de boomspiegels in de BGT-grondvlakken (klein, compact, onverhard, geen eiland-gaten). */
export function treePits(ground) {
  const out = [];
  for (const it of ground ?? []) {
    if (it.cls !== 'halfverhard' || it.surf !== 'onverhard' || it.rings.length !== 1) continue;
    const s = ringStats(it.rings[0]);
    const ext = Math.max(s.w, s.h), min = Math.min(s.w, s.h);
    if (s.area < PIT_MIN_AREA || s.area > PIT_MAX_AREA || ext > PIT_MAX_EXTENT || min <= 0 || ext / min >= 2) continue;
    out.push({ x: s.c[0], z: s.c[1], area: s.area });
  }
  return out;
}

/** Eén-op-één koppeling (dichtste paren eerst, binnen `radius`): [{tree, pit, d}]. */
export function matchTreesToPits(trees, pits, radius = PIT_SNAP_RADIUS) {
  const cell = 4, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  pits.forEach((p, i) => { const k = key(p.x, p.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); });
  const pairs = [];
  trees.forEach((t, ti) => {
    const cx = Math.floor(t.x / cell), cz = Math.floor(t.z / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const pi of grid.get((cx + dx) + ',' + (cz + dz)) ?? []) {
        const d = Math.hypot(pits[pi].x - t.x, pits[pi].z - t.z);
        if (d <= radius) pairs.push({ ti, pi, d });
      }
    }
  });
  pairs.sort((a, b) => a.d - b.d);
  const tu = new Set(), pu = new Set(), out = [];
  for (const { ti, pi, d } of pairs) {
    if (tu.has(ti) || pu.has(pi)) continue;
    tu.add(ti); pu.add(pi); out.push({ tree: trees[ti], pit: pits[pi], d });
  }
  return out;
}

/** Nieuwe boomlijst met bomen in het midden van hun spiegel (andere eigenschappen blijven); volgorde ongewijzigd. */
export function snapTreesToPits(trees, ground, radius = PIT_SNAP_RADIUS) {
  const pits = treePits(ground);
  if (!pits.length) return trees;
  const moved = new Map(matchTreesToPits(trees, pits, radius).map((m) => [m.tree, m.pit]));
  return trees.map((t) => { const p = moved.get(t); return p ? { ...t, x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 } : t; });
}
