import { describe, it, expect } from 'vitest';
import { project, ORIGIN, BBOX } from '../src/lib/coords.js';

describe('project', () => {
  it('oorsprong Grote Markt wordt (0,0)', () => {
    const p = project(ORIGIN.lat, ORIGIN.lon);
    expect(p.x).toBeCloseTo(0, 6);
    expect(p.z).toBeCloseTo(0, 6);
  });
  it('1 km noord geeft z ≈ -1000', () => {
    const p = project(ORIGIN.lat + 1000 / 111320, ORIGIN.lon);
    expect(p.x).toBeCloseTo(0, 6);
    expect(Math.abs(p.z + 1000)).toBeLessThan(2);
  });
  it('oost geeft positieve x', () => {
    const p = project(ORIGIN.lat, ORIGIN.lon + 0.001);
    expect(p.x).toBeGreaterThan(60);
    expect(p.x).toBeLessThan(70);
  });
  it('bbox omsluit de oorsprong', () => {
    expect(ORIGIN.lat).toBeGreaterThan(BBOX.minLat);
    expect(ORIGIN.lat).toBeLessThan(BBOX.maxLat);
    expect(ORIGIN.lon).toBeGreaterThan(BBOX.minLon);
    expect(ORIGIN.lon).toBeLessThan(BBOX.maxLon);
  });
});
