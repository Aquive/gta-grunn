import { describe, it, expect } from 'vitest';
import { isClosed, centroid, pointInPolygon, segmentsIntersect, rectIntersectsPolygon, bboxOf } from '../src/lib/polygon.js';

const square = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
const lShape = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10], [0, 0]];

describe('polygon', () => {
  it('isClosed herkent gesloten en open ringen', () => {
    expect(isClosed(square)).toBe(true);
    expect(isClosed(square.slice(0, 4))).toBe(false);
    expect(isClosed([[0, 0], [1, 1]])).toBe(false);
  });
  it('centroid van vierkant is het midden', () => {
    const [x, z] = centroid(square);
    expect(x).toBeCloseTo(5);
    expect(z).toBeCloseTo(5);
  });
  it('pointInPolygon werkt ook voor concave vorm', () => {
    expect(pointInPolygon([2, 2], lShape)).toBe(true);
    expect(pointInPolygon([8, 8], lShape)).toBe(false);
    expect(pointInPolygon([20, 20], square)).toBe(false);
  });
  it('segmentsIntersect', () => {
    expect(segmentsIntersect([0, 0], [10, 10], [0, 10], [10, 0])).toBe(true);
    expect(segmentsIntersect([0, 0], [1, 1], [5, 5], [6, 6])).toBe(false);
  });
  it('rectIntersectsPolygon: raak via overlap, via omsluiting, en niet raak', () => {
    const rectInside = [[1, 1], [3, 1], [3, 2], [1, 2]];
    const rectCrossing = [[8, 8], [12, 8], [12, 9], [8, 9]];
    const rectOutside = [[20, 20], [24, 20], [24, 22], [20, 22]];
    const rectAround = [[-1, -1], [11, -1], [11, 11], [-1, 11]];
    expect(rectIntersectsPolygon(rectInside, square)).toBe(true);
    expect(rectIntersectsPolygon(rectCrossing, square)).toBe(true);
    expect(rectIntersectsPolygon(rectOutside, square)).toBe(false);
    expect(rectIntersectsPolygon(rectAround, square)).toBe(true);
  });
  it('bboxOf', () => {
    expect(bboxOf(lShape)).toEqual({ minX: 0, maxX: 10, minZ: 0, maxZ: 10 });
  });
});
