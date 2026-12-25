import { describe, it, expect } from 'vitest';
import { polygonCircles, createTemporaryObstacles, createBlockerIndex } from '../src/lib/obstacles.js';
import { stallRect } from '../src/market.js';

describe('tijdelijke hindernissen (kramen)', () => {
  it('een kraam (4 × 2 m) wordt een rijtje cirkels dat de kraam dekt', () => {
    const idx = createBlockerIndex(polygonCircles(stallRect(10, 20, 0.7)));
    expect(idx.hit(10, 20)).toBeTruthy();
    expect(idx.hit(10 + 1.9 * Math.cos(0.7), 20 - 1.9 * Math.sin(0.7))).toBeTruthy();
    expect(idx.hit(10, 26)).toBeNull();
  });
  it('alleen polygonen zonder broken tellen; de lijst mag groeien', () => {
    const a = stallRect(0, 0), b = stallRect(30, 0);
    a.broken = true; b.broken = true;
    const polys = [a];
    const t = createTemporaryObstacles(polys);
    expect(t.circles()).toHaveLength(0);
    const s0 = t.signature();
    a.broken = false;
    expect(t.circles().length).toBeGreaterThan(0);
    expect(t.signature()).not.toBe(s0);
    polys.push(b); b.broken = false;
    expect(createBlockerIndex(t.circles()).hit(30, 0)).toBeTruthy();
  });
  it('onregelmatige vorm: één cirkel; te groot (ijsbaan): geen', () => {
    expect(polygonCircles([[0, 0], [2, 0], [1, 2], [0, 0]])).toHaveLength(1);
    expect(polygonCircles([[0, 0], [30, 0], [30, 30], [0, 30], [0, 0]]).length).toBeGreaterThan(0); // vierkant = rechthoek
    expect(polygonCircles([[0, 0], [30, 0], [15, 30], [0, 0]])).toHaveLength(0);
  });
});
