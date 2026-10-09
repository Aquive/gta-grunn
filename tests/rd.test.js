import { describe, it, expect } from 'vitest';
import { toRD, localFrame } from '../src/lib/rd.js';
import { ORIGIN, project } from '../src/lib/coords.js';

describe('toRD', () => {
  it('RD-oorsprong Amersfoort wordt (155000, 463000)', () => {
    const p = toRD(52.15517440, 5.38720621);
    expect(Math.abs(p.x - 155000)).toBeLessThan(0.01);
    expect(Math.abs(p.y - 463000)).toBeLessThan(0.01);
  });
  it('Grote Markt Groningen ligt rond (233770, 582065)', () => {
    const p = toRD(53.2194, 6.5665);
    expect(Math.abs(p.x - 233770)).toBeLessThan(5);
    expect(Math.abs(p.y - 582065)).toBeLessThan(5);
  });
  it('noord geeft hogere y, oost hogere x', () => {
    const o = toRD(53.2194, 6.5665);
    expect(toRD(53.2294, 6.5665).y).toBeGreaterThan(o.y);
    expect(toRD(53.2194, 6.5765).x).toBeGreaterThan(o.x);
  });
});

describe('localFrame', () => {
  it('RD van een lat/lon valt samen met de OSM-projectie (incl. ~1° gridconvergentie)', () => {
    const f = localFrame(ORIGIN);
    for (const [lat, lon] of [[53.2135, 6.5565], [53.2235, 6.5755], [53.2194, 6.5665], [53.2150, 6.5740]]) {
      const rd = toRD(lat, lon);
      const [x, z] = f.toLocal(rd.x, rd.y);
      const p = project(lat, lon);
      expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(0.3);
    }
  });
  it('origin is toRD(ORIGIN) en mapt op (0, 0)', () => {
    const f = localFrame(ORIGIN);
    const o = toRD(ORIGIN.lat, ORIGIN.lon);
    expect(f.x).toBeCloseTo(o.x, 6);
    const [x, z] = f.toLocal(o.x, o.y);
    expect(Math.abs(x) + Math.abs(z)).toBeLessThan(1e-6);
  });
});
