export function isClosed(points) {
  if (points.length < 4) return false;
  const [a, b] = [points[0], points[points.length - 1]];
  return a[0] === b[0] && a[1] === b[1];
}

export function centroid(points) {
  const ring = isClosed(points) ? points.slice(0, -1) : points;
  let x = 0, z = 0;
  for (const p of ring) { x += p[0]; z += p[1]; }
  return [x / ring.length, z / ring.length];
}

// Hete functies hieronder lezen p[0]/p[1] in plaats van te destructuren ([x, z] = p): zelfde uitkomst, maar V8
// destructureert arrays via de iterator en dat is hier 3–12× trager (laadtijd).
export function bboxOf(points) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i], x = p[0], z = p[1];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

/** Even-odd ray casting; polygon mag open of gesloten zijn. */
export function pointInPolygon(p, polygon) {
  const px = p[0], pz = p[1];
  let inside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const a = polygon[i], b = polygon[j], xi = a[0], zi = a[1], xj = b[0], zj = b[1];
    const crosses = (zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

/**
 * Snelle pointInPolygon voor grote polygonen die vaak getest worden (water, BGT-vlakken): de randen worden per
 * horizontale band (z) gebucket, zodat per test alleen de randen in de band van het punt tellen. Zelfde
 * kruisingstest per rand als pointInPolygon (en XOR is volgorde-onafhankelijk), dus exact dezelfde uitkomst.
 * Het polygoon mag daarna niet meer veranderen.
 */
export function polygonTester(polygon) {
  const n = polygon.length;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < n; i++) { const z = polygon[i][1]; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
  const bands = Math.max(1, Math.min(1024, n >> 1));
  const h = (maxZ - minZ) / bands;
  if (!(h > 0) || n < 16) return (x, z) => pointInPolygon([x, z], polygon);
  const lists = Array.from({ length: bands }, () => []);
  const band = (z) => Math.min(bands - 1, Math.max(0, Math.floor((z - minZ) / h)));
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const zi = polygon[i][1], zj = polygon[j][1];
    if (zi === zj) continue; // horizontale rand kruist nooit
    for (let b = band(Math.min(zi, zj)), b1 = band(Math.max(zi, zj)); b <= b1; b++) lists[b].push(polygon[i][0], zi, polygon[j][0], zj);
  }
  const edges = lists.map((l) => Float64Array.from(l));
  return (px, pz) => {
    if (!(pz >= minZ && pz <= maxZ)) return false; // buiten de z-omvang kruist geen rand (en NaN telt niet)
    const e = edges[band(pz)];
    let inside = false;
    for (let k = 0; k < e.length; k += 4) {
      const xi = e[k], zi = e[k + 1], xj = e[k + 2], zj = e[k + 3];
      if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
}

/**
 * Test "ligt (x, z) in een van deze polygonen?" met een omhullende per polygoon als snelle afwijzing;
 * zelfde uitkomst als polys.some((p) => pointInPolygon([x, z], p)).
 */
export function anyPolygonContains(polys) {
  const items = polys.map((p) => ({ p, ...bboxOf(p) }));
  return (x, z) => {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ && pointInPolygon([x, z], it.p)) return true;
    }
    return false;
  };
}

function cross(o, a, b) {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

export function segmentsIntersect(a, b, c, d) {
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}

/** rect: 4 hoekpunten in volgorde. polygon: ring. */
export function rectIntersectsPolygon(rect, polygon) {
  for (const corner of rect) if (pointInPolygon(corner, polygon)) return true;
  for (const v of polygon) if (pointInPolygon(v, rect)) return true;
  const n = polygon.length;
  for (let i = 0; i < 4; i++) {
    const a = rect[i], b = rect[(i + 1) % 4];
    for (let j = 0; j < n - 1; j++) {
      if (segmentsIntersect(a, b, polygon[j], polygon[j + 1])) return true;
    }
  }
  return false;
}

/** Kortste afstand van punt [px, pz] tot segment a-b. */
export function distToSegment(p, a, b) {
  const px = p[0], pz = p[1], ax = a[0], az = a[1], bx = b[0], bz = b[1];
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}

/** Tweemaal de getekende oppervlakte van een gesloten ring (shoelace; > 0 = tegen de klok in in x-z). */
export function signedArea2(ring) {
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return a;
}

export const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
