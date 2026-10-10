// OSM-gegevens aan de waterkant voor build-city (pure functies): woonboten en beweegbare bruggen.
import { project } from './coords.js';
import { distToSegment } from './polygon.js';

const toXZ = (n) => { const { x, z } = project(n.lat, n.lon); return [x, z]; };

/**
 * Woonboten (building=houseboat, gesloten way) als georiënteerde rechthoek { x, z, rot, l, w }:
 * richting = langste zijde, maten = uitgestrektheid langs/dwars daarop. `keep(x, z)` filtert (speelgebied).
 */
export function extractHouseboats(data, keep = () => true) {
  const out = [];
  for (const way of data.ways) {
    if (way.tags?.building !== 'houseboat' && way.tags?.['building'] !== 'houseboat') continue;
    const pts = way.nodeIds.map((id) => data.nodes.get(id)).filter(Boolean).map(toXZ);
    if (pts.length < 4) continue;
    let best = 0, rot = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dz);
      if (l > best) { best = l; rot = Math.atan2(dz, dx); }
    }
    const c = Math.cos(rot), s = Math.sin(rot);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of pts) {
      const a = x * c + z * s, b = -x * s + z * c;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
    const x = am * c - bm * s, z = am * s + bm * c;
    if (!keep(x, z)) continue;
    const r1 = (v) => Math.round(v * 10) / 10;
    out.push({ x: r1(x), z: r1(z), rot: Math.round(rot * 1000) / 1000, l: r1(a1 - a0), w: r1(b1 - b0) });
  }
  // dubbelen (zelfde boot in twee tegels) weg
  return out.filter((b, i) => out.findIndex((o) => Math.hypot(o.x - b.x, o.z - b.z) < 1) === i);
}

/** Polylijnen [[x, z], …] van beweegbare bruggen (bridge=movable of bridge:movable=*). */
export function movableBridgeLines(data) {
  const out = [];
  for (const way of data.ways) {
    const t = way.tags ?? {};
    if (!(t.bridge === 'movable' || (t.bridge && t['bridge:movable']))) continue;
    const pts = way.nodeIds.map((id) => data.nodes.get(id)).filter(Boolean).map(toXZ);
    if (pts.length >= 2) out.push(pts);
  }
  return out;
}

/** Zet `movable: true` op brugstukken waarvan het midden binnen `r` m van een beweegbare-brug-way ligt. */
export function markMovable(bridges, lines, r = 6) {
  let n = 0;
  for (const br of bridges) {
    const hit = lines.some((pts) => pts.some((p, i) => i < pts.length - 1 && distToSegment([br.x, br.z], p, pts[i + 1]) <= r));
    if (hit) { br.movable = true; n++; }
  }
  return n;
}
