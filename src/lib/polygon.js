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

export function bboxOf(points) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of points) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

/** Even-odd ray casting; polygon mag open of gesloten zijn. */
export function pointInPolygon([px, pz], polygon) {
  let inside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [xi, zi] = polygon[i], [xj, zj] = polygon[j];
    const crosses = (zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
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
