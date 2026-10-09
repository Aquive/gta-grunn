import * as THREE from 'three';

/** Shape in XY (y = -z); na rotateX(-π/2) komt z met het juiste teken terug. */
export function shapeFromRing(ring) {
  const s = new THREE.Shape();
  ring.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}

/** Vlakke polygon op hoogte y in het XZ-vlak. */
export function flatPolygon(ring, y) {
  const geo = new THREE.ShapeGeometry(shapeFromRing(ring));
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  return geo;
}

/** Footprint opgetrokken tot `height`, basis op y = 0. */
export function extrudeRing(ring, height) {
  const geo = new THREE.ExtrudeGeometry(shapeFromRing(ring), { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Georiënteerde bbox: lengteas = langste zijde van de ring (hoek theta, atan2(dz, dx)).
 * cx, cz = middelpunt in wereldcoördinaten; length langs de as, width dwars erop. Null bij een degeneratie.
 * `longest`: draai de as zo dat length >= width.
 */
export function orientedBox(ring, { longest = false } = {}) {
  let best = 0, theta = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const dx = ring[i + 1][0] - ring[i][0], dz = ring[i + 1][1] - ring[i][1];
    const len = Math.hypot(dx, dz);
    if (len > best) { best = len; theta = Math.atan2(dz, dx); }
  }
  if (best < 0.01) return null;
  const c = Math.cos(theta), s = Math.sin(theta);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const [x, z] of ring) {
    const u = x * c + z * s, v = -x * s + z * c; // ring geroteerd met -θ
    minU = Math.min(minU, u); maxU = Math.max(maxU, u);
    minV = Math.min(minV, v); maxV = Math.max(maxV, v);
  }
  const cu = (minU + maxU) / 2, cv = (minV + maxV) / 2;
  const box = { theta, cx: cu * c - cv * s, cz: cu * s + cv * c, length: maxU - minU, width: maxV - minV };
  if (longest && box.width > box.length) { // lengteas = de langste afmeting, niet per se de langste zijde
    box.theta += Math.PI / 2;
    [box.length, box.width] = [box.width, box.length];
  }
  return box;
}

/**
 * Zadeldak (driehoekig prisma) op de georiënteerde bbox van de footprint, basis op y = `height`.
 * Geeft null bij een hal (te breed/lang) of een degeneratie; `flat: true` betekent: gebruik een plat dak.
 */
export function roofForRing(ring, height) {
  const box = orientedBox(ring);
  if (!box) return null;
  const { theta, cx, cz, length: L, width: B } = box;
  if (L < 0.5 || B < 0.5) return null;
  if (B > 25 || L > 60) return { flat: true };
  const rise = Math.min(B * 0.45, 4);
  const tri = new THREE.Shape();
  tri.moveTo(-B / 2, 0); tri.lineTo(B / 2, 0); tri.lineTo(0, rise);
  const geo = new THREE.ExtrudeGeometry(tri, { depth: L, bevelEnabled: false });
  geo.translate(0, 0, -L / 2);
  geo.rotateY(Math.PI / 2); // lengte langs x, breedte langs z
  geo.rotateY(-theta);      // terug naar wereldoriëntatie
  geo.translate(cx, height, cz);
  return { geo };
}
