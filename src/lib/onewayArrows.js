// Eenrichtingspijlen op de rijbaan (pure). De puntvolgorde van een oneway-weg is de rijrichting (osm.js draait oneway=-1 om).
// Pijlen staan op de middenlijn (bij `lanes` ≥ 2 één pijl per rijstrook, midden van elke strook): eerst kort na elk kruispunt/wegbegin, daarna om de ~55 m, niet vlak voor het einde.
// Niet op klinkerstraten (BGT/OSM-bestrating), woonerven en busbanen: daar zijn geen pijlen en oogt het onecht.

import { noMarkings } from './streetProfiles.js';
export const ARROW = { length: 3.4, headW: 1.0, stemW: 0.3, headL: 1.2, afterJunction: 9, spacing: 55, minRun: 16, endGap: 8 };
const COBBLE = new Set(['paving_stones', 'sett', 'cobblestone', 'unhewn_cobblestone', 'cobblestone:flattened', 'brick', 'bricks', 'clinker']);

const key = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1);

/** Mag deze weg pijlen krijgen? */
export function arrowRoad(r) {
  return !!r.oneway && r.group === 'road' && r.points?.length >= 2 && r.access !== 'none'
    && !['service', 'busway', 'living_street', 'track'].includes(r.kind) && !COBBLE.has(r.surface) && !noMarkings(r.name);
}

/** Puntlijst op afstand s: {x, z, dx, dz (eenheidsrichting)}. */
function at(points, cum, s) {
  let i = 0;
  while (i < points.length - 2 && cum[i + 1] < s) i++;
  const l = cum[i + 1] - cum[i], f = l > 0 ? (s - cum[i]) / l : 0;
  const a = points[i], b = points[i + 1];
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, dx: (b[0] - a[0]) / (l || 1), dz: (b[1] - a[1]) / (l || 1) };
}

/** Aantal rijstroken met een eigen pijl: de lanes-tag (max 4), alleen als elke strook ≥ 2,5 m breed is. */
export function arrowLanes(r) {
  const n = Math.min(4, r.lanes ?? 1);
  return n >= 2 && (r.width ?? 0) / n >= 2.5 ? n : 1;
}

/** Pijlposities {x, z, dx, dz} voor alle eenrichtingswegen. `roads` = alle wegen (voor de kruispunttelling). */
export function onewayArrows(roads, opts = {}) {
  const A = { ...ARROW, ...opts };
  const count = new Map();
  for (const r of roads) if (r.group === 'road' || r.group === 'cycleway' || r.group === 'pedestrian') for (const p of r.points) count.set(key(p), (count.get(key(p)) ?? 0) + 1);
  const out = [];
  for (const r of roads) {
    if (!arrowRoad(r)) continue;
    const n = arrowLanes(r), w = r.width ?? 0;
    const push = (a) => {
      if (n === 1) { out.push(a); return; }
      for (let k = 0; k < n; k++) { const d = -w / 2 + ((k + 0.5) * w) / n; out.push({ ...a, x: a.x - a.dz * d, z: a.z + a.dx * d }); } // rechts = (-dz, dx)
    };
    const pts = r.points, last = pts.length - 1;
    let start = 0;
    for (let i = 1; i <= last; i++) {
      if (i !== last && count.get(key(pts[i])) < 2) continue;
      const run = pts.slice(start, i + 1);
      start = i;
      const cum = [0];
      for (let k = 1; k < run.length; k++) cum.push(cum[k - 1] + Math.hypot(run[k][0] - run[k - 1][0], run[k][1] - run[k - 1][1]));
      const L = cum.at(-1);
      if (L < A.minRun) continue;
      if (L < A.afterJunction + A.endGap + A.length) { push(at(run, cum, L / 2)); continue; }
      for (let s = A.afterJunction; s <= L - A.endGap; s += A.spacing) push(at(run, cum, s));
    }
  }
  return out;
}

/** Eén pijl als 3 driehoeken ([x, z] per hoek): steel (2) + kop (1), punt vooruit. */
export function arrowTris({ x, z, dx, dz }, A = ARROW) {
  const nx = -dz, nz = dx, h = A.length / 2;
  const P = (f, w) => [x + dx * f + nx * w, z + dz * f + nz * w];
  const neck = h - A.headL;
  return [
    [P(-h, -A.stemW / 2), P(neck, -A.stemW / 2), P(neck, A.stemW / 2)],
    [P(-h, -A.stemW / 2), P(neck, A.stemW / 2), P(-h, A.stemW / 2)],
    [P(neck, -A.headW / 2), P(h, 0), P(neck, A.headW / 2)],
  ];
}

/** Kaartpijltjes (minimap/grote kaart): op elke eenrichtingsweg voor auto's om de `spacing` m, te beginnen op spacing/2. */
export function onewayMapArrows(roads, spacing = 90) {
  const out = [];
  for (const r of roads) {
    if (!r.oneway || r.group !== 'road' || r.access === 'none' || r.kind === 'busway' || r.points?.length < 2) continue;
    const pts = r.points, cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const L = cum.at(-1);
    if (L < 25) continue;
    const n = Math.max(1, Math.round(L / spacing));
    for (let j = 0; j < n; j++) out.push(at(pts, cum, ((j + 0.5) * L) / n));
  }
  return out;
}

/** Tekent een pijltje (2D-canvas) op (0,0) in de richting van +x; size = halve lengte in px. */
export function drawMapArrow(g, size) {
  g.beginPath(); g.moveTo(size, 0); g.lineTo(-size * 0.7, -size * 0.75); g.lineTo(-size * 0.3, 0); g.lineTo(-size * 0.7, size * 0.75); g.closePath(); g.fill();
}
