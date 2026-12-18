import { describe, expect, it } from 'vitest';
import { mwSeed, mwStain, mwGrain, mwWeather, mwPlaster, METSELWERK_GLSL, AGE, METSEL, DAKEN } from '../src/lib/metselwerk.js';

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
    for (const f of ['mwSeed', 'mwStain', 'mwDetail', 'mwGrain', 'mwWeather', 'mwRoof', 'mwLimestone', 'mwPlaster']) expect(METSELWERK_GLSL).toContain(`${f}(`);
    expect(METSEL).toBe(true); expect(DAKEN).toBe(true);
  });
  it('pleister: wit blijft wit (±6 %), geen voegen (geen sprongen tussen punten 1 cm uit elkaar, ver weg), voet iets donkerder', () => {
    let low = 0, high = 0;
    for (let i = 0; i < 2000; i++) {
      const x = i * 0.0137 - 4, y = 1.5 + (i % 400) * 0.02;
      const a = mwPlaster(x, y, y, 0, 0), b = mwPlaster(x + 0.01, y, y, 0, 0), c = mwPlaster(x, y + 0.01, y + 0.01, 0, 0);
      for (const v of a) { expect(v).toBeGreaterThan(0.89); expect(v).toBeLessThan(1.05); }
      // limestone heeft hier voegen (−27 %): pleister verloopt alleen zacht
      for (let k = 0; k < 3; k++) { expect(Math.abs(a[k] - b[k])).toBeLessThan(0.01); expect(Math.abs(a[k] - c[k])).toBeLessThan(0.01); }
    }
    for (let i = 0; i < 300; i++) { low += mwPlaster(i * 0.37, 0.05, 0.05, AGE.pand)[0]; high += mwPlaster(i * 0.37, 3, 3, AGE.pand)[0]; }
    expect(low).toBeLessThan(high);
    expect(low / 300).toBeGreaterThan(0.85); // mild: geen zwarte voet onder een witte gevel
  });
});
