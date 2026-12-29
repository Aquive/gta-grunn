import { describe, it, expect } from 'vitest';
import {
  parseLicht2, TOWN_LIGHT, encodeHeight, decodeHeight, buildingTop, townWindow, townNeedsRecentre, rasterHeights,
  skyOpenAt, skySeen, aerialAway, aerialStrength, sunMoved, patchTownChunks, END_GLSL, FOG_GLSL,
} from '../src/lib/townLight.js';

describe('townLight', () => {
  it('schakelaar: alleen ?licht=2', () => {
    expect(parseLicht2('?licht=2')).toBe(true);
    expect(parseLicht2('?licht=1')).toBe(false);
    expect(parseLicht2('')).toBe(false);
    expect(parseLicht2('?licht=0')).toBe(false);
  });

  it('hoogte-codering is wortel: lage muren precies', () => {
    for (const h of [0, 3, 8, 14, 30, 80]) expect(Math.abs(decodeHeight(encodeHeight(h)) - h)).toBeLessThan(h < 20 ? 0.45 : 1.5);
    expect(encodeHeight(500)).toBe(255);
  });

  it('bovenkant: goothoogte plus wat voor een schuin dak', () => {
    expect(buildingTop({ height: 10, dakType: 'slanted' })).toBeCloseTo(11.2);
    expect(buildingTop({ height: 10 })).toBeCloseTo(10.2);
    expect(buildingTop({})).toBe(0);
  });

  it('venster vastgeklikt en verschuiven na 160 m', () => {
    const w = townWindow(10.4, -3.7);
    expect(Number.isInteger(w.minX)).toBe(true);
    expect(w.minX + w.size / 2).toBeCloseTo(10, 0);
    expect(townNeedsRecentre(null, 0, 0)).toBe(true);
    expect(townNeedsRecentre(w, 100, 0)).toBe(false);
    expect(townNeedsRecentre(w, 200, 0)).toBe(true);
  });

  it('raster vult footprint op texelmiddens, hoogste wint', () => {
    const win = { minX: 0, minZ: 0, size: 20, res: 20, texel: 1 };
    const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
    const { data, filled } = rasterHeights([
      { id: 'a', footprint: sq(2, 2, 6, 5), height: 9 },
      { id: 'b', footprint: sq(4, 3, 8, 4), height: 20 },
      { id: 'ver', footprint: sq(100, 100, 110, 110), height: 9 },
    ], win);
    const a = (i, j) => data[(j * 20 + i) * 4 + 3];
    expect(a(2, 2)).toBe(encodeHeight(buildingTop({ height: 9 })));
    expect(a(5, 4)).toBe(encodeHeight(buildingTop({ height: 9 }))); // b dekt rij 3 (z 3,5), niet rij 4 (z 4,5)
    expect(a(5, 3)).toBe(encodeHeight(buildingTop({ height: 20 })));
    expect(a(6, 2)).toBe(0); // x-midden 6,5 valt buiten
    expect(a(1, 1)).toBe(0);
    expect(filled).toBeGreaterThan(10);
  });

  it('hemel: nauwe straat ziet minder hemel dan een plein, en meer op 14 m', () => {
    // straat van 6 m breed (x in [-3, 3]) tussen gevels van 14 m
    const canyon = (x) => (Math.abs(x) > 3 ? 14 : 0);
    const low = skyOpenAt((x) => canyon(x), 0, 0, 1.5), high = skyOpenAt((x) => canyon(x), 0, 0, 14), open = skyOpenAt(() => 0, 0, 0, 1.5);
    expect(open.up).toBeCloseTo(1); expect(open.side).toBeCloseTo(1);
    expect(low.up).toBeLessThan(0.75); expect(low.side).toBeLessThan(0.7);
    expect(high.up).toBeGreaterThan(0.95);
    // skySeen: grond (ny = 1) in de straat donkerder dan een gevel hoog op (ny = 0)
    const a = [low.up, low.side, high.up, high.side];
    expect(skySeen(a, 0, 1)).toBeLessThan(skySeen(a, 13, 0));
    expect(skySeen([1, 1, 1, 1], 0, 1)).toBeCloseTo(1);
    expect(skySeen(a, 40, 1)).toBeGreaterThan(0.97); // ver boven de daken: open
  });

  it('luchtperspectief: niets vóór 120 m, groeit daarna, zwakker bij nacht/regen', () => {
    expect(aerialAway(100)).toBe(0);
    expect(aerialAway(500)).toBeGreaterThan(0.2);
    expect(aerialAway(3000)).toBeGreaterThan(aerialAway(500));
    expect(aerialStrength(0, 0)).toBe(1);
    expect(aerialStrength(1, 0)).toBeCloseTo(TOWN_LIGHT.farNight);
    expect(aerialStrength(0, 1)).toBeCloseTo(TOWN_LIGHT.farRain);
  });

  it('zonwissel vanaf ~1°', () => {
    const a = { x: 0, y: 1, z: 0 }, r = (d) => ({ x: Math.sin(d * Math.PI / 180), y: Math.cos(d * Math.PI / 180), z: 0 });
    expect(sunMoved(a, r(0.5))).toBe(false);
    expect(sunMoved(a, r(1.5))).toBe(true);
    expect(sunMoved(null, a)).toBe(true);
  });

  it('chunkpatch is idempotent en raakt alleen de vier chunks', () => {
    const c = { lights_pars_begin: 'P', lights_fragment_end: 'E', fog_pars_fragment: 'FP', fog_fragment: 'F' };
    patchTownChunks(c); const once = { ...c }; patchTownChunks(c);
    expect(c).toEqual(once);
    expect(c.lights_fragment_end.startsWith(END_GLSL)).toBe(true);
    expect(c.fog_fragment.startsWith(FOG_GLSL)).toBe(true);
    // hooguit 2 texture-reads per beeldpunt in de belichte shaders
    expect((END_GLSL.match(/texture2D\(/g) ?? []).length).toBe(2);
  });
});
