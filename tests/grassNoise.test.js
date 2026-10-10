import { describe, it, expect } from 'vitest';
import { hash2, tileNoise, tileFbm, grassDetailData, channelMeans } from '../src/lib/grassNoise.js';

describe('grassNoise', () => {
  it('hash2 is deterministisch en in [0,1)', () => {
    for (let i = -50; i < 50; i++) {
      const v = hash2(i, i * 7, 3);
      expect(v).toBe(hash2(i, i * 7, 3));
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    expect(hash2(1, 2, 3)).not.toBe(hash2(1, 2, 4));
  });
  it('tileNoise en tileFbm zijn naadloos (u = 0 en u = 1 geven hetzelfde)', () => {
    for (const v of [0, 0.13, 0.5, 0.77]) {
      expect(tileNoise(0, v, 8, 1)).toBeCloseTo(tileNoise(1, v, 8, 1), 9);
      expect(tileNoise(v, 0, 8, 1, 4)).toBeCloseTo(tileNoise(v, 1, 8, 1, 4), 9);
      expect(tileFbm(0, v, 4, 3, 2)).toBeCloseTo(tileFbm(1, v, 4, 3, 2), 9);
    }
  });
  it('detailtegel: vier kanalen rond 0,5 en met variatie', () => {
    const d = grassDetailData(64, 7);
    expect(d.length).toBe(64 * 64 * 4);
    const m = channelMeans(d);
    for (const c of m) { expect(c).toBeGreaterThan(0.35); expect(c).toBeLessThan(0.65); }
    for (let ch = 0; ch < 4; ch++) {
      let lo = 255, hi = 0;
      for (let i = ch; i < d.length; i += 4) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); }
      expect(hi - lo).toBeGreaterThan(120);
    }
  });
});
