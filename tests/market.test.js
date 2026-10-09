import { describe, it, expect } from 'vitest';
import { stallGrid, terraceSpots, stallRect, hash01 } from '../src/market.js';
import { pointInPolygon, bboxOf } from '../src/lib/polygon.js';

const sq = [[0, 0], [100, 0], [100, 60], [0, 60], [0, 0]];

describe('market placement', () => {
  it('hash01 is deterministisch en in [0,1)', () => {
    expect(hash01(5)).toBe(hash01(5));
    for (let i = 0; i < 50; i++) { const h = hash01(i); expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(1); }
  });
  it('kramen liggen volledig binnen de polygoon op 4 m raster', () => {
    const s = stallGrid(sq);
    expect(s.length).toBeGreaterThan(50);
    for (const [x, z] of s) {
      expect(x % 4).toBe(0); expect(z % 4).toBe(0);
      expect(stallRect(x, z).every((c) => pointInPolygon(c, sq))).toBe(true);
    }
  });
  it('bezetting is ongeveer 70 % en herhaalbaar', () => {
    const full = stallGrid(sq, { occupancy: 1 }).length;
    const part = stallGrid(sq).length;
    expect(part / full).toBeGreaterThan(0.55);
    expect(part / full).toBeLessThan(0.85);
    expect(stallGrid(sq)).toEqual(stallGrid(sq));
  });
  it('zMax beperkt tot noordelijke helft', () => {
    for (const [, z] of stallGrid(sq, { zMax: 30 })) expect(z).toBeLessThanOrEqual(30);
  });
  it('terras ligt in een strook van 8 m langs de zuidrand (+z)', () => {
    const t = terraceSpots(sq);
    expect(t.length).toBeGreaterThan(20);
    for (const [x, z] of t) {
      expect(pointInPolygon([x, z], sq)).toBe(true);
      expect(z).toBeGreaterThanOrEqual(60 - 8);
      expect(z).toBeLessThanOrEqual(60 - 1.5);
      expect(x % 3).toBe(0); expect(z % 3).toBe(0);
    }
    expect(bboxOf(t).maxZ).toBeGreaterThan(54);
  });
});
