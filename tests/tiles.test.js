import { describe, it, expect } from 'vitest';
import { BBOX } from '../src/lib/coords.js';
import { BASE_BBOX, osmTiles, southStrip, eastStrip } from '../src/lib/tiles.js';
import { project } from '../src/lib/coords.js';

const inside = ([w, s, e, n], lon, lat) => lon >= w && lon <= e && lat >= s && lat <= n;

describe('osmTiles', () => {
  it('BBOX ligt 350 m (0,00315°) zuidelijker dan de basis-bbox', () => {
    expect(BBOX.minLat).toBeCloseTo(BASE_BBOX.minLat - 0.00315, 6);
    expect(BBOX.maxLat).toBe(BASE_BBOX.maxLat);
    expect(BBOX.minLon).toBe(BASE_BBOX.minLon);
  });
  it('BBOX is oostwaarts verbreed tot voorbij De Oosterpoort (footprint tot x = 706 m)', () => {
    expect(project(53.215, BBOX.maxLon).x).toBeGreaterThan(730);
  });
  it('eastStrip: strook ten oosten van de basis-bbox, over de volle (nieuwe) hoogte', () => {
    expect(eastStrip()).toEqual({ minLon: BASE_BBOX.maxLon, maxLon: BBOX.maxLon, minLat: BBOX.minLat, maxLat: BBOX.maxLat });
    expect(eastStrip(BASE_BBOX)).toBeNull();
  });
  it('de eerste vier tegels zijn de ongewijzigde kwadranten van de basis-bbox (cache tile-0..3 blijft geldig)', () => {
    const t = osmTiles();
    expect(t[0]).toEqual([6.556, 53.213, 6.566, 53.2185]);
    expect(t[3]).toEqual([6.566, 53.2185, 6.576, 53.224]);
  });
  it('de tegels dekken de hele BBOX', () => {
    const t = osmTiles();
    for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
      const lon = BBOX.minLon + ((BBOX.maxLon - BBOX.minLon) * i) / 40;
      const lat = BBOX.minLat + ((BBOX.maxLat - BBOX.minLat) * j) / 40;
      expect(t.some((b) => inside(b, lon, lat)), `${lon},${lat}`).toBe(true);
    }
  });
  it('elke tegel blijft ruim onder de OSM-API-grens (0,25 graad²)', () => {
    for (const [w, s, e, n] of osmTiles()) expect((e - w) * (n - s)).toBeLessThan(0.25);
  });
  it('zonder uitbreiding geen extra tegels', () => {
    expect(osmTiles(BASE_BBOX)).toHaveLength(4);
    expect(southStrip(BASE_BBOX)).toBeNull();
    expect(osmTiles()).toHaveLength(8);
  });
  it('southStrip is de strook tussen de nieuwe en de oude zuidrand', () => {
    expect(southStrip()).toEqual({ ...BASE_BBOX, minLat: BBOX.minLat, maxLat: BASE_BBOX.minLat });
    expect(osmTiles()[4]).toEqual([6.556, 53.20985, 6.566, 53.213]); // cache tile-4/5 blijft geldig
  });
});
