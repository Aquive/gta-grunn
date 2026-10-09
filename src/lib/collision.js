import { rectIntersectsPolygon, bboxOf } from './polygon.js';
import { carCorners } from './car.js';

const key = (cx, cz) => `${cx},${cz}`;

export function createGrid(polygons, cellSize = 50) {
  const cells = new Map();
  for (const poly of polygons) {
    const b = bboxOf(poly);
    for (let cx = Math.floor(b.minX / cellSize); cx <= Math.floor(b.maxX / cellSize); cx++) {
      for (let cz = Math.floor(b.minZ / cellSize); cz <= Math.floor(b.maxZ / cellSize); cz++) {
        const k = key(cx, cz);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(poly);
      }
    }
  }
  return { cells, cellSize };
}

export function queryGrid(grid, corners) {
  const b = bboxOf(corners);
  const out = new Set();
  for (let cx = Math.floor(b.minX / grid.cellSize); cx <= Math.floor(b.maxX / grid.cellSize); cx++) {
    for (let cz = Math.floor(b.minZ / grid.cellSize); cz <= Math.floor(b.maxZ / grid.cellSize); cz++) {
      for (const p of grid.cells.get(key(cx, cz)) ?? []) out.add(p);
    }
  }
  return [...out];
}

export function findCollision(grid, car) {
  const corners = carCorners(car);
  for (const poly of queryGrid(grid, corners)) {
    if (rectIntersectsPolygon(corners, poly)) return poly;
  }
  return null;
}

// Invariant: de vorige pose (prevX, prevZ, prevHeading) was botsingsvrij.
export function resolveCollision(car) {
  car.x = car.prevX;
  car.z = car.prevZ;
  car.heading = car.prevHeading ?? car.heading;
  car.speed *= -0.3;
  car.lateral = 0;
}

/** Bewegende rechthoeken (verkeer): zelfde hit-vorm als findCollision (een ring), met `.agent`. */
export function findDynamicCollision(car, rects) {
  if (!rects.length) return null;
  const corners = carCorners(car);
  for (const ring of rects) {
    if (rectIntersectsPolygon(corners, ring)) return ring;
  }
  return null;
}
