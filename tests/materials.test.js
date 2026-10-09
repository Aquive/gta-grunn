import { describe, it, expect } from 'vitest';
import { eraIndex, ERA_COLORS, roofIndex, ROOF_COLORS } from '../src/materials.js';

describe('bouwjaar-palet', () => {
  it('buckets: <1800, 1800–1899, 1900–1944, 1945–1979, ≥1980, onbekend', () => {
    const color = (y) => ERA_COLORS[eraIndex(y)];
    expect(color(1650)).toBe('#8d4a33');
    expect(color(1799)).toBe('#8d4a33');
    expect(color(1800)).toBe('#b5593f');
    expect(color(1899)).toBe('#b5593f');
    expect(color(1900)).toBe('#a94e38');
    expect(color(1944)).toBe('#a94e38');
    expect(color(1945)).toBe('#c9b79c');
    expect(color(1979)).toBe('#c9b79c');
    expect(color(1980)).toBe('#d8d2c6');
    expect(color(2021)).toBe('#d8d2c6');
    expect(color(null)).toBe('#b0714f');
    expect(color(undefined)).toBe('#b0714f');
  });
  it('daken per driehoek op helling: schuin (> 10°) → pannen, vlak → plat', () => {
    const tilt = (deg) => Math.cos((deg * Math.PI) / 180);
    expect(ROOF_COLORS[roofIndex(tilt(45))]).toBe('#8c3f2c');
    expect(ROOF_COLORS[roofIndex(tilt(12))]).toBe('#8c3f2c');
    expect(ROOF_COLORS[roofIndex(tilt(5))]).toBe('#5e5650');
    expect(ROOF_COLORS[roofIndex(1)]).toBe('#5e5650');
  });
});
