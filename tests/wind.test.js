import { describe, it, expect } from 'vitest';
import { streetGust, windPeriod, windVector, windStrength, windDrift, parseWind, parseWindDir, arcOffset, clothBend, STREET_GUST, WIND_BASE } from '../src/lib/wind.js';
import { parseAvond, sunWarmth, warmSunHex, liftHex, tintHex } from '../src/lib/avondlicht.js';
import { rookVertices, ROOK_COUNT } from '../src/lib/roeken.js';

describe('wind (Leuven streetWind)', () => {
  it('windstoot blijft in een begrensd bereik en is 2π/0,01-periodiek', () => {
    for (let t = 0; t < 50; t += 0.37) { const g = streetGust([12, -7], [0.7, 0.7], t); expect(g).toBeGreaterThan(-0.4); expect(g).toBeLessThan(1.3); }
    const a = streetGust([3, 4], [1, 0], 5), b = streetGust([3, 4], [1, 0], 5 + windPeriod);
    expect(b).toBeCloseTo(a, 6);
  });
  it('de front reist stroomafwaarts: zelfde stoot later op een plek verder in de windrichting', () => {
    const dir = [1, 0];
    const here = streetGust([0, 0], dir, 10);
    const later = streetGust([10, 0], dir, 10 + 0.22 * 10 / 2.15); // hoofdterm: 2,15t − 0,22d constant
    expect(Math.abs(later - here)).toBeLessThan(0.5);
  });
  it('GLSL-formule bevat dezelfde constanten', () => {
    for (const c of ['.43', '.47', '2.15', '.22', '.28', '3.74', '.38', '.9', '.12', '5.17', '.47']) expect(STREET_GUST).toContain(c);
  });
  it('windrichting uit het zuidwesten waait naar het noordoosten (x = oost, z = zuid)', () => {
    const [x, z] = windVector(230);
    expect(x).toBeGreaterThan(0.5); expect(z).toBeLessThan(-0.3);
    expect(Math.hypot(x, z)).toBeCloseTo(1, 6);
    const [nx, nz] = windVector(0); // noordenwind waait naar het zuiden
    expect(nx).toBeCloseTo(0, 6); expect(nz).toBeCloseTo(1, 6);
  });
  it('sterkte: bries bij droog weer, storm bij regen, altijd 0..1', () => {
    expect(windStrength(0, 0)).toBeCloseTo(WIND_BASE, 6);
    expect(windStrength(1, 0)).toBeGreaterThan(windStrength(0, 0) + 0.5);
    for (let t = 0; t < 600; t += 3) { const s = windStrength(0.5, windDrift(t)); expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThanOrEqual(1); }
    expect(windStrength(5, 1)).toBeLessThanOrEqual(1);
  });
  it('?wind= en ?winddir=', () => {
    expect(parseWind('')).toEqual({ on: true, fixed: null });
    expect(parseWind('?wind=auto')).toEqual({ on: true, fixed: null });
    expect(parseWind('?wind=0').on).toBe(false);
    expect(parseWind('?wind=x').on).toBe(false);
    expect(parseWind('?wind=0.6')).toEqual({ on: true, fixed: 0.6 });
    expect(parseWind('?wind=3').fixed).toBe(1);
    expect(parseWindDir('')).toBe(230);
    expect(parseWindDir('?winddir=-90')).toBe(270);
  });
  it('doekboog: lengte blijft behouden en de buiging is nul bij hoek 0', () => {
    const [dx, dy] = arcOffset(1, 0.5, 1);
    expect(dx).toBeGreaterThan(0); expect(dy).toBeGreaterThan(0);
    expect(arcOffset(0, 0.5, 1)).toEqual([0, 0]);
    // kleine hoek: continu met de reeksontwikkeling
    const [sx] = arcOffset(0.0005, 0.5, 1), [tx] = arcOffset(0.002, 0.5, 1);
    expect(Math.abs(sx - 0.5 * 0.5 * 0.0005)).toBeLessThan(1e-6); expect(tx).toBeGreaterThan(sx);
  });
  it('clothBend schaalt met de sterkte en wordt begrensd', () => {
    expect(clothBend([0, 0], [0, 1], [0, 1], 3, 0)).toBe(0);
    for (let t = 0; t < 30; t += 0.7) expect(Math.abs(clothBend([4, 2], [0, 1], [0, 1], t, 1))).toBeLessThanOrEqual(1.34);
  });
});

describe('avondlicht (Leuven streetSky)', () => {
  it('?avond=0 zet het uit', () => { expect(parseAvond('')).toBe(true); expect(parseAvond('?avond=0')).toBe(false); });
  it('zon warmer bij lage zon, overdag half zo sterk; rood blijft', () => {
    const hoog = sunWarmth(0), laag = sunWarmth(1);
    expect(laag[0]).toBe(1); expect(laag[1]).toBeCloseTo(0.98, 6); expect(laag[2]).toBeCloseTo(0.95, 6);
    expect(hoog[2]).toBeGreaterThan(laag[2]);
    expect(warmSunHex('#ffffff', 1)).toBe('#fffaf2');
    expect(warmSunHex('#ffffff', 0)).not.toBe('#ffffff');
  });
  it('hex-helpers klemmen en tillen op', () => {
    expect(tintHex('#808080', [2, 2, 2])).toBe('#ffffff');
    expect(liftHex('#000000', [1, 0, 0], 0.5)).toBe('#800000');
  });
});

describe('roeken (Leuven skyline)', () => {
  it('geometrie is een geheel aantal driehoeken, spiegelsymmetrisch in x', () => {
    const v = rookVertices();
    expect(v.length % 9).toBe(0);
    expect(v.length / 9).toBeGreaterThan(30);
    const xs = [];
    for (let i = 0; i < v.length; i += 3) xs.push(v[i]);
    expect(Math.min(...xs)).toBeCloseTo(-Math.max(...xs), 6);
    expect(ROOK_COUNT).toBe(14);
  });
});
