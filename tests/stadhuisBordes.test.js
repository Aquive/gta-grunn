import { describe, it, expect } from 'vitest';
import { stadhuisBordesPolygon } from '../src/landmarks-grotemarkt.js';
import { pointInPolygon } from '../src/lib/polygon.js';

// Rechthoekige footprint 40 x 20 m (lengteas oost-west), voorgevel naar het oosten (Grote Markt) is de korte zijde
const ring = [[-10, -20], [10, -20], [10, 20], [-10, 20], [-10, -20]];
describe('stadhuisBordesPolygon', () => {
  it('geeft een gesloten ring buiten de voorgevel, naar het oosten', () => {
    const p = stadhuisBordesPolygon([ring]);
    expect(p).toHaveLength(5);
    expect(p[0]).toEqual(p[4]);
    const maxX = Math.max(...p.map((q) => q[0]));
    expect(maxX).toBeGreaterThan(10 + 2); // trap steekt buiten de footprint uit
    expect(maxX).toBeLessThan(10 + 4);
    expect(pointInPolygon([11.5, 0], p)).toBe(true);
    expect(pointInPolygon([-5, 0], p)).toBe(false);
  });
});
