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
