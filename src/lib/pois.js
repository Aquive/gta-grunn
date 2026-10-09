import { project } from './coords.js';
import { centroid } from './polygon.js';

const AMENITIES = new Set(['cafe', 'restaurant', 'bar', 'pub', 'fast_food', 'bank', 'pharmacy', 'cinema', 'theatre']);
const round1 = (v) => Math.round(v * 10) / 10 + 0;

/** kind: 'shop' voor elke shop=*, anders de amenity-waarde; null als het geen bord-POI is. */
function kindOf(tags) {
  if (!tags?.name) return null;
  if (tags.shop && tags.shop !== 'no') return 'shop';
  if (AMENITIES.has(tags.amenity)) return tags.amenity;
  return null;
}

/**
 * Winkel- en horeca-POI's uit de samengevoegde OSM-data (nodes met tags + ways), binnen bounds,
 * dichtst bij `origin` ([x, z]) eerst, maximaal `limit`. Dubbele namen binnen 8 m (punt + gebouw) vallen samen.
 * @returns {{name: string, kind: string, x: number, z: number}[]}
 */
export function extractPois(merged, bounds, { limit = 600, origin = [0, 0] } = {}) {
  const raw = [];
  for (const n of merged.nodes.values()) {
    const kind = kindOf(n.tags);
    if (!kind) continue;
    const { x, z } = project(n.lat, n.lon);
    raw.push({ name: n.tags.name, kind, x, z });
  }
  for (const w of merged.ways) {
    const kind = kindOf(w.tags);
    if (!kind) continue;
    const pts = w.nodeIds.map((id) => merged.nodes.get(id)).filter(Boolean).map((n) => { const p = project(n.lat, n.lon); return [p.x, p.z]; });
    if (pts.length < 3) continue;
    const [x, z] = centroid(pts);
    raw.push({ name: w.tags.name, kind, x, z });
  }
  const dist = (p) => Math.hypot(p.x - origin[0], p.z - origin[1]);
  const inside = raw
    .filter((p) => p.x >= bounds.minX && p.x <= bounds.maxX && p.z >= bounds.minZ && p.z <= bounds.maxZ)
    .sort((a, b) => dist(a) - dist(b) || a.name.localeCompare(b.name));
  const out = [];
  for (const p of inside) {
    if (out.some((q) => q.name === p.name && Math.hypot(q.x - p.x, q.z - p.z) < 8)) continue;
    out.push({ name: p.name, kind: p.kind, x: round1(p.x), z: round1(p.z) });
    if (out.length >= limit) break;
  }
  return out;
}
