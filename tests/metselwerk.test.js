import { describe, expect, it } from 'vitest';
import { mwSeed, mwStain, mwGrain, mwWeather, METSELWERK_GLSL, AGE, METSEL, DAKEN } from '../src/lib/metselwerk.js';

describe('metselwerk (naar masonry.ts / limestone.ts)', () => {
  it('hash en vlekken blijven in [0, 1], ook bij wereldcoördinaten', () => {
    for (let i = 0; i < 2000; i++) {
      const x = (i * 37.13) % 9000 - 4500, y = (i * 11.7) % 40;
      const s = mwSeed(Math.floor(x * 36), Math.floor(y * 36));
      expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(1);
      const t = mwStain(x, y);
      expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThanOrEqual(1);
    }
  });
  it('korrel: gemiddeld ~1, hooguit ±3,7 %, ver weg precies 1', () => {
    let sum = 0, n = 0;
    for (let i = 0; i < 4000; i++) {
      const g = mwGrain(i * 0.0137 + 3, i * 0.0071);
      expect(Math.abs(g - 1)).toBeLessThanOrEqual(0.037 + 1e-9);
      sum += g; n++;
    }
    expect(Math.abs(sum / n - 1)).toBeLessThan(0.01);
    expect(mwGrain(1.2, 3.4, 0)).toBe(1);
  });
  it('verwering: begrensd en de voet donkerder dan 3 m hoog', () => {
    let low = 0, high = 0;
    for (let i = 0; i < 500; i++) {
      const x = i * 0.31;
      const a = mwWeather(x, 0.1, 0.1, AGE.gevel), b = mwWeather(x, 3.1, 3.1, AGE.gevel);
      for (const c of [...a, ...b]) { expect(c).toBeGreaterThan(0.4); expect(c).toBeLessThan(1.4); }
      low += a[0]; high += b[0];
    }
    expect(low / 500).toBeLessThan(high / 500 * 0.9);
  });
  it('GLSL bevat de functies en standaard staat alles aan', () => {
    for (const f of ['mwSeed', 'mwStain', 'mwDetail', 'mwGrain', 'mwWeather', 'mwRoof', 'mwLimestone']) expect(METSELWERK_GLSL).toContain(`${f}(`);
    expect(METSEL).toBe(true); expect(DAKEN).toBe(true);
  });
});
