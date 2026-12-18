/**
 * Speelgebied als polygoon (taak Hoogkerk): de unie van de binnenstad-rechthoek, de Hoendiep-corridor en de
 * dorpskern van Hoogkerk. Pure functies in lokale meters (x oost, z zuid).
 *
 * - unionOutline(shapes): unie van rechthoeken en gebufferde polylijnen → één omtrek (ring zonder sluitpunt).
 *   Werkwijze: rasteren op `cell` m, randen tussen binnen- en buitencellen aaneenrijgen tot lussen, de grootste
 *   lus nemen, collineaire punten weg en Douglas-Peucker met `tolerance` m. Robuust voor elke combinatie van
 *   vormen, zonder polygoon-clipping-bibliotheek; de rand ligt binnen ~cell/2 + tolerance van de echte unie.
 * - insideRing / clampToRing / ringEdgeDistance / ringEdgeBrake / ringGlow: de rijgrens tijdens het spel.
 */
import { pointInPolygon } from './polygon.js';

const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};

/** Bbox van alle vormen. */
export function shapesBbox(shapes) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const s of shapes) {
    if (s.type === 'rect') {
      minX = Math.min(minX, s.minX); maxX = Math.max(maxX, s.maxX); minZ = Math.min(minZ, s.minZ); maxZ = Math.max(maxZ, s.maxZ);
    } else { // line: punten ± r; poly: hoekpunten ± r (buffer, r mag 0 zijn)
      for (const [x, z] of s.points) {
        minX = Math.min(minX, x - s.r); maxX = Math.max(maxX, x + s.r); minZ = Math.min(minZ, z - s.r); maxZ = Math.max(maxZ, z + s.r);
      }
    }
  }
  return { minX, minZ, maxX, maxZ };
}

/** Polygoon-vorm {type:'poly', points, r}: binnen de polygoon of binnen r m van de rand. */
function insidePolyShape(s, x, z) {
  if (pointInPolygon([x, z], s.points)) return true;
  const p = s.points, r = s.r ?? 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (segDist(x, z, p[j][0], p[j][1], p[i][0], p[i][1]) <= r) return true;
  return false;
}

/** Ligt (x, z) in een van de vormen? (exact; voor tests en filters) */
export function insideShapes(shapes, x, z) {
  for (const s of shapes) {
    if (s.type === 'rect') { if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) return true; continue; }
    if (s.type === 'poly') { if (insidePolyShape(s, x, z)) return true; continue; }
    const p = s.points;
    for (let i = 1; i < p.length; i++) if (segDist(x, z, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) <= s.r) return true;
    if (p.length === 1 && Math.hypot(x - p[0][0], z - p[0][1]) <= s.r) return true;
  }
  return false;
}

/** Raster van de unie: Uint8Array nx×nz (1 = binnen), cel (i, j) heeft middelpunt (x0 + (i+½)·cell, z0 + (j+½)·cell). */
export function rasterize(shapes, cell) {
  const bb = shapesBbox(shapes);
  const x0 = Math.floor(bb.minX / cell) * cell - 2 * cell, z0 = Math.floor(bb.minZ / cell) * cell - 2 * cell;
  const nx = Math.ceil((bb.maxX - x0) / cell) + 2, nz = Math.ceil((bb.maxZ - z0) / cell) + 2;
  const grid = new Uint8Array(nx * nz);
  const ci = (x) => Math.floor((x - x0) / cell), cj = (z) => Math.floor((z - z0) / cell);
  for (const s of shapes) {
    if (s.type === 'rect') {
      for (let j = Math.max(0, cj(s.minZ)); j <= Math.min(nz - 1, cj(s.maxZ)); j++) {
        const cz = z0 + (j + 0.5) * cell;
        if (cz < s.minZ || cz > s.maxZ) continue;
        for (let i = Math.max(0, ci(s.minX)); i <= Math.min(nx - 1, ci(s.maxX)); i++) {
          const cx = x0 + (i + 0.5) * cell;
          if (cx >= s.minX && cx <= s.maxX) grid[j * nx + i] = 1;
        }
      }
      continue;
    }
    if (s.type === 'poly') { // polygoon met buffer r (Noorderplantsoen): elke cel in de bbox testen
      const r = s.r ?? 0;
      let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
      for (const [px, pz] of s.points) { a = Math.min(a, px - r); c = Math.max(c, px + r); b = Math.min(b, pz - r); d = Math.max(d, pz + r); }
      for (let j = Math.max(0, cj(b)); j <= Math.min(nz - 1, cj(d)); j++) {
        const cz = z0 + (j + 0.5) * cell;
        for (let i = Math.max(0, ci(a)); i <= Math.min(nx - 1, ci(c)); i++) {
          if (!grid[j * nx + i] && insidePolyShape(s, x0 + (i + 0.5) * cell, cz)) grid[j * nx + i] = 1;
        }
      }
      continue;
    }
    const p = s.points.length === 1 ? [s.points[0], s.points[0]] : s.points;
    for (let k = 1; k < p.length; k++) {
      const [ax, az] = p[k - 1], [bx, bz] = p[k];
      const i0 = Math.max(0, ci(Math.min(ax, bx) - s.r)), i1 = Math.min(nx - 1, ci(Math.max(ax, bx) + s.r));
      const j0 = Math.max(0, cj(Math.min(az, bz) - s.r)), j1 = Math.min(nz - 1, cj(Math.max(az, bz) + s.r));
      for (let j = j0; j <= j1; j++) {
        const cz = z0 + (j + 0.5) * cell;
        for (let i = i0; i <= i1; i++) {
          if (grid[j * nx + i]) continue;
          if (segDist(x0 + (i + 0.5) * cell, cz, ax, az, bx, bz) <= s.r) grid[j * nx + i] = 1;
        }
      }
    }
  }
  return { grid, nx, nz, x0, z0, cell };
}

/** Gaten dichten: alles wat vanaf de rand van het raster niet via buitencellen bereikbaar is, wordt binnen. */
export function fillHoles(r) {
  const { grid, nx, nz } = r;
  const seen = new Uint8Array(nx * nz);
  const stack = [];
  const push = (i, j) => { const k = j * nx + i; if (!grid[k] && !seen[k]) { seen[k] = 1; stack.push(k); } };
  for (let i = 0; i < nx; i++) { push(i, 0); push(i, nz - 1); }
  for (let j = 0; j < nz; j++) { push(0, j); push(nx - 1, j); }
  while (stack.length) {
    const k = stack.pop(), i = k % nx, j = (k - i) / nx;
    if (i > 0) push(i - 1, j); if (i < nx - 1) push(i + 1, j);
    if (j > 0) push(i, j - 1); if (j < nz - 1) push(i, j + 1);
  }
  for (let k = 0; k < grid.length; k++) if (!grid[k] && !seen[k]) grid[k] = 1;
  return r;
}

/**
 * Lussen langs de celranden (binnen links van de looprichting in een x-rechts/z-omlaag-raster). Hoekpunt (i, j)
 * = (x0 + i·cell, z0 + j·cell). Bij een zadelpunt (twee diagonale binnencellen) kiest het tracé de bocht die de
 * cellen gescheiden houdt.
 */
export function traceLoops({ grid, nx, nz, x0, z0, cell }) {
  const at = (i, j) => (i >= 0 && j >= 0 && i < nx && j < nz ? grid[j * nx + i] : 0);
  const out = new Map(); // hoekpunt-key → [eind-hoekpunten]
  const key = (i, j) => j * (nx + 1) + i;
  const add = (ai, aj, bi, bj) => { const k = key(ai, aj); const l = out.get(k); const e = [bi, bj, ai, aj]; if (l) l.push(e); else out.set(k, [e]); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (!at(i, j)) continue;
    if (!at(i, j - 1)) add(i + 1, j, i, j);         // boven: van rechts naar links
    if (!at(i - 1, j)) add(i, j, i, j + 1);         // links: omlaag
    if (!at(i, j + 1)) add(i, j + 1, i + 1, j + 1); // onder: naar rechts
    if (!at(i + 1, j)) add(i + 1, j + 1, i + 1, j); // rechts: omhoog
  }
  const loops = [];
  for (const list of out.values()) {
    while (list.length) {
      let e = list.pop();
      const loop = [];
      let guard = 0;
      while (e && guard++ < 4 * nx * nz) {
        const [bi, bj, ai, aj] = e;
        loop.push([x0 + ai * cell, z0 + aj * cell]);
        const next = out.get(key(bi, bj));
        if (!next || !next.length) break;
        let pick = 0;
        if (next.length > 1) { // zadel: neem de scherpste bocht naar binnen (links), dan blijven diagonale cellen los
          const dx = bi - ai, dz = bj - aj;
          let best = -Infinity;
          next.forEach(([ci, cj], idx) => {
            const ex = ci - bi, ez = cj - bj;
            const turn = dx * ez - dz * ex; // < 0 = linksaf in x-rechts/z-omlaag
            const score = -turn;
            if (score > best) { best = score; pick = idx; }
          });
        }
        e = next.splice(pick, 1)[0];
      }
      if (loop.length >= 4) loops.push(loop);
    }
  }
  return loops;
}

/** 2 × getekende oppervlakte (zoals polygon.signedArea2, zonder sluitpunt). */
export function ringArea2(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return s;
}

function dpOpen(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]);
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Douglas-Peucker op een gesloten ring (zonder sluitpunt): splitst op het verste puntenpaar. */
export function simplifyClosed(ring, tol) {
  if (ring.length < 5) return ring;
  let far = 0, fd = -1;
  for (let i = 1; i < ring.length; i++) { const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]); if (d > fd) { fd = d; far = i; } }
  const a = dpOpen(ring.slice(0, far + 1), tol), b = dpOpen([...ring.slice(far), ring[0]], tol);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

/**
 * Unie-omtrek van `shapes` (rect {minX,maxX,minZ,maxZ} | line {points, r}) als ring [[x, z], ...] zonder
 * sluitpunt, afgerond op 0,1 m, met positieve ringArea2. Gaten in de unie (bv. tussen weg- en kanaalbuffer waar
 * die uiteenlopen) worden dichtgemaakt: het speelgebied is de buitenomtrek.
 */
export function unionOutline(shapes, { cell = 3, tolerance = 2.5 } = {}) {
  const loops = traceLoops(fillHoles(rasterize(shapes, cell)));
  if (!loops.length) return [];
  let best = loops[0], ba = 0;
  for (const l of loops) { const a = Math.abs(ringArea2(l)); if (a > ba) { ba = a; best = l; } }
  let ring = simplifyClosed(best, tolerance);
  if (ringArea2(ring) < 0) ring = ring.reverse();
  return ring.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
}

/** Bbox van een ring als {minX, maxX, minZ, maxZ} (zoals city.bounds). */
export function ringBounds(ring) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of ring) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  return { minX, maxX, minZ, maxZ };
}

export const insideRing = (ring, x, z) => pointInPolygon([x, z], ring);

/** Dichtstbijzijnde punt op de rand: {x, z, d, i (randindex), t}. */
export function nearestOnRing(ring, x, z) {
  let best = { x: 0, z: 0, d: Infinity, i: -1, t: 0 };
  for (let i = 0, n = ring.length; i < n; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    const qx = ax + t * dx, qz = az + t * dz, d = Math.hypot(x - qx, z - qz);
    if (d < best.d) best = { x: qx, z: qz, d, i, t };
  }
  return best;
}

/** Afstand tot de rand: positief binnen, negatief buiten (zoals edgeLine.edgeDistance). */
export function ringEdgeDistance(ring, x, z) {
  const d = nearestOnRing(ring, x, z).d;
  return insideRing(ring, x, z) ? d : -d;
}

/**
 * Harde klem: ligt (p.x, p.z) buiten de ring, dan naar het dichtstbijzijnde randpunt, `inset` m naar binnen.
 * Muteert p; true als er geklemd is.
 */
export function clampToRing(ring, p, inset = 0.05) {
  if (insideRing(ring, p.x, p.z)) return false;
  const q = nearestOnRing(ring, p.x, p.z);
  const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
  p.x = q.x + (dx / l) * inset; p.z = q.z + (dz / l) * inset;
  if (!insideRing(ring, p.x, p.z)) { // hoekgeval: naar het midden van de rand trekken
    const [ax, az] = ring[q.i], [bx, bz] = ring[(q.i + 1) % ring.length];
    const s = ringArea2(ring) > 0 ? 1 : -1, el = Math.hypot(bx - ax, bz - az) || 1;
    p.x = q.x - s * ((bz - az) / el) * inset * 4; p.z = q.z + s * ((bx - ax) / el) * inset * 4;
  }
  return true;
}

/**
 * Zacht afremmen tegen een polygoonrand (veralgemening van edgeLine.edgeBrake): per rand binnen `zone` m waarop
 * de auto loodrecht projecteert (0 ≤ t ≤ 1) wordt alleen de snelheidscomponent langs de buitennormaal gedempt.
 * Projecteert het punt buiten de rand (binnenhoek, bv. de monding van de corridor), dan geen demping door die rand.
 * @returns {number} gedempte snelheid (m/s), 0 = niets gedaan
 */
export function ringEdgeBrake(car, ring, dt, zone = 14, k = 5) {
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  const lat = car.lateral ?? 0;
  let vx = fx * car.speed + rx * lat, vz = fz * car.speed + rz * lat;
  let removed = 0;
  const s = ringArea2(ring) > 0 ? 1 : -1;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 1e-6) continue;
    const t = ((car.x - ax) * dx + (car.z - az) * dz) / (L * L);
    if (t < 0 || t > 1) continue;
    // buitennormaal: rechts van de looprichting bij positieve ringArea2 (binnen links)
    const nx = (s * dz) / L, nz = (-s * dx) / L;
    const d = -((car.x - ax) * nx + (car.z - az) * nz); // > 0 binnen
    if (d >= zone || d < -zone) continue;
    const vn = vx * nx + vz * nz;
    if (vn <= 1e-9) continue;
    const w = 1 - Math.max(0, d) / zone;
    const cut = vn * (1 - Math.exp(-k * w * w * dt));
    vx -= nx * cut; vz -= nz * cut; removed += cut;
  }
  if (!removed) return 0;
  car.speed = vx * fx + vz * fz;
  if (car.lateral !== undefined) car.lateral = vx * rx + vz * rz;
  return removed;
}

/** Oplichten bij nadering: 0 verder dan `range` m van de rand, 1 op de rand. */
export function ringGlow(ring, x, z, range = 25) {
  const d = ringEdgeDistance(ring, x, z);
  return d >= range ? 0 : Math.min(1, 1 - Math.max(0, d) / range);
}

/**
 * Masker van de ring voor shaders: Uint8Array w×h over `bounds` (+ marge), 255 binnen, 0 buiten, met per cel
 * eventueel een eigen waarde via `valueAt(x, z)` (bv. tegelnummer). Rij 0 = minZ.
 */
export function ringMask(ring, bounds, w, h, valueAt = () => 255) {
  const data = new Uint8Array(w * h);
  const sx = (bounds.maxX - bounds.minX) / w, sz = (bounds.maxZ - bounds.minZ) / h;
  // scanline: per rij de snijpunten met de ring
  for (let j = 0; j < h; j++) {
    const z = bounds.minZ + (j + 0.5) * sz;
    const xs = [];
    for (let i = 0, n = ring.length; i < n; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n];
      if ((az > z) !== (bz > z)) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - bounds.minX) / sx - 0.5)), i1 = Math.min(w - 1, Math.floor((xs[k + 1] - bounds.minX) / sx - 0.5));
      for (let i = i0; i <= i1; i++) data[j * w + i] = valueAt(bounds.minX + (i + 0.5) * sx, z);
    }
  }
  return data;
}

/**
 * Knip een polylijn op de ring: de delen binnen de ring (of binnen `margin` m buiten de rand), met de
 * snijpunten op de rand als eindpunten (bisectie, ~1 cm). Geeft een lijst van polylijnen met ≥ 2 punten.
 */
export function clipPolylineToRing(points, ring, margin = 0) {
  const ok = (p) => insideRing(ring, p[0], p[1]) || (margin > 0 && nearestOnRing(ring, p[0], p[1]).d <= margin);
  const cross = (a, b) => { // a binnen, b buiten
    let lo = 0, hi = 1;
    for (let k = 0; k < 14; k++) {
      const m = (lo + hi) / 2, p = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
      if (ok(p)) lo = m; else hi = m;
    }
    return [Math.round((a[0] + (b[0] - a[0]) * lo) * 10) / 10, Math.round((a[1] + (b[1] - a[1]) * lo) * 10) / 10];
  };
  const out = [];
  let cur = null;
  for (let i = 0; i < points.length; i++) {
    const p = points[i], inP = ok(p);
    if (inP) {
      if (!cur) { cur = []; if (i > 0) cur.push(cross(p, points[i - 1])); }
      cur.push(p);
    } else if (cur) {
      cur.push(cross(points[i - 1], p));
      if (cur.length >= 2) out.push(cur);
      cur = null;
    }
  }
  if (cur && cur.length >= 2) out.push(cur);
  return out;
}
