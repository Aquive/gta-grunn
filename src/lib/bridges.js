import { polygonTester, segmentsIntersect, distToSegment, signedArea2, isClosed } from './polygon.js';

const STEP = 0.5;

function distToLine(p, line) {
  let d = Infinity;
  for (let i = 0; i < line.length - 1; i++) d = Math.min(d, distToSegment(p, line[i], line[i + 1]));
  return d;
}

function crossesRing(a, b, ring) {
  for (let i = 0; i < ring.length - 1; i++) if (segmentsIntersect(a, b, ring[i], ring[i + 1])) return true;
  return false;
}

// Omhullende per water (polygoon, of lijn + halve breedte): snelle afwijzing in inWater. Het laden roept inWater
// honderdduizenden keren aan (kades, opritten, grondlap); de meeste punten liggen ver van elk water.
const waterBoxes = new WeakMap();
function waterBox(w) {
  const src = w.polygon ?? w.line;
  let b = waterBoxes.get(w);
  if (b && b.src === src && b.n === src.length && b.width === w.width) return b;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of src) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
  const pad = w.polygon ? 0 : w.width / 2;
  b = { src, n: src.length, width: w.width, minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad,
    test: w.polygon ? polygonTester(w.polygon) : null };
  waterBoxes.set(w, b);
  return b;
}

/** Zit punt p in dit water (polygoon of lijn met breedte)? */
export function inWater(p, w) {
  const b = waterBox(w);
  if (p[0] < b.minX || p[0] > b.maxX || p[1] < b.minZ || p[1] > b.maxZ) return false; // buiten de omhullende: nooit nat
  return w.polygon ? b.test(p[0], p[1]) : distToLine(p, w.line) <= w.width / 2;
}

/**
 * Wegsegment a-b kruist water w: het snijdt een polygoonrand of de hartlijn van een waterlijn;
 * of (alleen voor wegen met "brug" in de naam) het ligt binnen width/2 + 2 van een waterlijn.
 */
export function segmentCrossesWater(a, b, w, name = '') {
  if (w.polygon) return crossesRing(a, b, w.polygon);
  if (crossesRing(a, b, w.line)) return true;
  if (/brug/i.test(name || '')) {
    const near = w.width / 2 + 2;
    return Math.min(distToLine(a, w.line), distToLine(b, w.line)) <= near;
  }
  return false;
}

/** Deel [t0, t1] van segment a-b (parameter 0..1) dat in water ligt, of null. */
function wetRange(a, b, w) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(2, Math.ceil(len / STEP));
  let t0 = null, t1 = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (inWater([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], w)) { if (t0 === null) t0 = t; t1 = t; }
  }
  return t0 === null ? null : [t0, t1];
}

/** Dichtstbijzijnde segment van een waterlijn binnen 6 m van p, of null. */
function nearestLineSegment(p, waters) {
  let best = null, bd = 6;
  for (const w of waters) {
    if (!w.line) continue;
    for (let i = 0; i < w.line.length - 1; i++) {
      const d = distToSegment(p, w.line[i], w.line[i + 1]);
      if (d < bd) { bd = d; best = { a: w.line[i], b: w.line[i + 1], width: w.width }; }
    }
  }
  return best;
}

/**
 * Bruglocaties: voor elk wegsegment dat water kruist een { x, z, rot, length, width, name }.
 * rot = hoek van de wegrichting (atan2(dz, dx)); length = natte lengte + 2 m oplegging aan elke kant.
 * namedPoints [{name,x,z}] (OSM-knopen als Herebrug): de dichtstbijzijnde brug binnen 40 m krijgt die naam.
 * Nabije dubbelen (zelfde plek, < 3 m) worden samengevoegd.
 */
export function findBridges(city, namedPoints = []) {
  const out = [];
  for (const r of city.roads) {
    if (r.group !== 'road' && r.group !== 'pedestrian' && r.group !== 'cycleway') continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i], b = r.points[i + 1];
      for (const w of city.water) {
        if (!segmentCrossesWater(a, b, w, r.name)) continue;
        const range = wetRange(a, b, w);
        if (!range) continue;
        const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const tm = (range[0] + range[1]) / 2;
        const length = Math.max(4, (range[1] - range[0]) * segLen + 4);
        const x = a[0] + (b[0] - a[0]) * tm, z = a[1] + (b[1] - a[1]) * tm;
        const rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 3 && Math.abs(Math.sin(o.rot - rot)) < 0.3)) continue;
        out.push({ x: +x.toFixed(1), z: +z.toFixed(1), rot: +rot.toFixed(3), length: +length.toFixed(1), width: r.width, name: r.name ?? null });
      }
    }
  }
  for (const np of namedPoints) {
    let best = null, bd = 40;
    for (const b of out) { const d = Math.hypot(b.x - np.x, b.z - np.z); if (d < bd) { bd = d; best = b; } }
    if (best) { best.name = np.name; continue; }
    // Geen wegsegment in OSM (Herebrug ligt als losse knoop op het Winschoterdiep): zet een brug dwars op de waterlijn.
    const ln = nearestLineSegment([np.x, np.z], city.water);
    if (!ln) continue;
    const rot = Math.atan2(ln.b[1] - ln.a[1], ln.b[0] - ln.a[0]) + Math.PI / 2;
    out.push({ x: +np.x.toFixed(1), z: +np.z.toFixed(1), rot: +rot.toFixed(3), length: ln.width + 4, width: 6, name: np.name, deck: true });
  }
  return out;
}

/**
 * Kade-stroken: [{ a, b, nx, nz }] met a-b de waterrand en (nx, nz) de eenheidsnormaal naar de landzijde.
 * Polygoon: normaal wijst uit het polygoon (via de windingrichting, ook goed voor concave vormen).
 * Lijn: twee stroken op ±width/2 (links en rechts van de hartlijn).
 */
export function quayEdges(w) {
  const out = [];
  if (w.polygon) {
    const ring = isClosed(w.polygon) ? w.polygon : [...w.polygon, w.polygon[0]];
    const ccw = signedArea2(ring) > 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.3) continue;
      const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
      // rechts van de looprichting (x, z) = (dz, -dx); bij tegen-de-klok-in (in x-z) ligt het binnenste links
      const s = ccw ? 1 : -1;
      out.push({ a, b, nx: dz * s, nz: -dx * s });
    }
  } else {
    const h = w.width / 2;
    for (let i = 0; i < w.line.length - 1; i++) {
      const p = w.line[i], q = w.line[i + 1];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.3) continue;
      const dx = (q[0] - p[0]) / len, dz = (q[1] - p[1]) / len;
      for (const s of [1, -1]) {
        const nx = -dz * s, nz = dx * s;
        out.push({ a: [p[0] + nx * h, p[1] + nz * h], b: [q[0] + nx * h, q[1] + nz * h], nx, nz });
      }
    }
  }
  return out;
}

/**
 * Ligt punt p binnen de rechthoek van brug br? margin = speling rondom; extraLength = extra speling alleen voorbij
 * de brugeinden (langs de weg).
 */
export function onBridge(p, br, margin = 0.5, extraLength = 0) {
  const dx = p[0] - br.x, dz = p[1] - br.z;
  const c = Math.cos(br.rot), s = Math.sin(br.rot);
  const along = dx * c + dz * s, across = -dx * s + dz * c;
  return Math.abs(along) <= br.length / 2 + margin + extraLength && Math.abs(across) <= br.width / 2 + 1 + margin;
}

/**
 * Brug-gat in de kade: op een brug, of op een smalle pijler tussen twee brugdelen (H.N. Werkmanbrug), die anders
 * kade en hek dwars over het pad krijgt. Alleen daar 0,5 m extra lengte: een gewoon brugeinde houdt zijn hek.
 */
export const inBridgeGap = (p, bridges) =>
  bridges.some((br) => onBridge(p, br)) || bridges.filter((br) => onBridge(p, br, 0.5, 0.5)).length >= 2;

/** Knip kadestrook in stukken van max `piece` m en laat de stukken weg die op een brug liggen. */
export function quayPieces(edge, bridges, piece = 2) {
  const len = Math.hypot(edge.b[0] - edge.a[0], edge.b[1] - edge.a[1]);
  const near = bridges.filter((br) => Math.hypot(br.x - (edge.a[0] + edge.b[0]) / 2, br.z - (edge.a[1] + edge.b[1]) / 2) < len / 2 + br.length / 2 + br.width);
  if (!near.length) return [edge];
  const n = Math.max(1, Math.ceil(len / piece));
  const res = [];
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2;
    const m = [edge.a[0] + (edge.b[0] - edge.a[0]) * tm, edge.a[1] + (edge.b[1] - edge.a[1]) * tm];
    if (inBridgeGap(m, near)) continue;
    res.push({ ...edge,
      a: [edge.a[0] + (edge.b[0] - edge.a[0]) * t0, edge.a[1] + (edge.b[1] - edge.a[1]) * t0],
      b: [edge.a[0] + (edge.b[0] - edge.a[0]) * t1, edge.a[1] + (edge.b[1] - edge.a[1]) * t1] });
  }
  return res;
}
