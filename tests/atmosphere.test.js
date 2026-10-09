import { describe, it, expect } from 'vitest';
import { plinthFactor, roofShade, liftRoofRgb } from '../src/lib/shading.js';
import { findBlindWalls, hash01, AD_TEXTS } from '../src/lib/billboards.js';
import { gullCenters, gullPosition, gullFrame, GULL_COUNT } from '../src/lib/gulls.js';
import { rainLook, wrapDrop, parseWeather, mixHex } from '../src/lib/weather.js';
import { t, resolveLang, STRINGS } from '../src/strings.js';
import { missionText } from '../src/lib/missions.js';

describe('gevelvoet en dak', () => {
  it('plint loopt lineair van 0,78 naar 1 over 1,5 m', () => {
    expect(plinthFactor(0)).toBeCloseTo(0.78);
    expect(plinthFactor(0.75)).toBeCloseTo(0.89);
    expect(plinthFactor(1.5)).toBe(1);
    expect(plinthFactor(10)).toBe(1);
    expect(plinthFactor(-1)).toBeCloseTo(0.78);
  });
  it('steile daken ×0,85, platte ongewijzigd', () => {
    expect(roofShade(true)).toBe(0.85);
    expect(roofShade(false)).toBe(1);
    expect(liftRoofRgb([0.9, 0.1, 0])[0]).toBe(1);
  });
});

describe('muurreclame', () => {
  const sq = (x, z, s, id, height = 12) => ({ id, height, footprint: [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]] });
  const road = (points) => ({ name: 'Weg', points });
  it('hash01 is deterministisch en in [0,1)', () => {
    expect(hash01('a')).toBe(hash01('a'));
    for (const s of ['a', 'b', 'pand:3']) { const h = hash01(s); expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(1); }
  });
  it('vindt muren zonder weg, met naar buiten wijzende normaal', () => {
    const walls = findBlindWalls([sq(0, 0, 10, 'p')], [road([[500, 500], [600, 500]])], { chance: 1 });
    expect(walls).toHaveLength(4);
    for (const w of walls) {
      const out = [w.x + w.nx, w.z + w.nz];
      expect(out[0] < 0 || out[0] > 10 || out[1] < 0 || out[1] > 10).toBe(true);
      expect(AD_TEXTS).toContain(w.text);
    }
  });
  it('slaat straatzijde, lage en smalle panden en muren tegen buurpanden over', () => {
    const near = [road([[-5, -8], [15, -8]])]; // 8 m van het midden van de noordmuur, ≥ 13 m van de rest
    const n = (b, r) => findBlindWalls(b, r, { chance: 1 }).length;
    expect(n([sq(0, 0, 10, 'p')], near)).toBe(3); // noordmuur ligt op 8 m van de weg
    expect(n([sq(0, 0, 10, 'p', 5)], [])).toBe(0);
    expect(n([sq(0, 0, 5, 'p')], [])).toBe(0);
    expect(n([sq(0, 0, 10, 'a'), sq(10, 0, 10, 'b')], [])).toBe(6); // gedeelde muur valt weg: 3 + 3
  });
  it('25 % kans ruwweg, deterministisch', () => {
    const bs = Array.from({ length: 200 }, (_, i) => sq(i * 40, 0, 10, `b${i}`));
    const a = findBlindWalls(bs, []).length, b = findBlindWalls(bs, []).length;
    expect(a).toBe(b);
    expect(a).toBeGreaterThan(800 * 0.15); expect(a).toBeLessThan(800 * 0.35);
  });
});

describe('meeuwen', () => {
  const water = [{ line: [[0, 100], [20, 100]] }, { polygon: [[300, 0], [320, 0], [320, 20], [300, 20]] }, { line: [[1000, 1000], [1010, 1000]] }];
  it('kringen op ≥ 200 m van elkaar, dichtst bij de oorsprong', () => {
    const [a, b] = gullCenters(water);
    expect(a).toEqual([10, 100]);
    expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThanOrEqual(200);
    expect(gullCenters([])).toHaveLength(2);
  });
  it('vliegt op 25 m, straal 40 m en 6 m/s', () => {
    const c = [[0, 0], [300, 0]];
    const p0 = gullPosition(0, 0, c), p1 = gullPosition(0, 1, c);
    expect(Math.hypot(p0.x, p0.z)).toBeCloseTo(40);
    expect(Math.hypot(p1.x - p0.x, p1.z - p0.z)).toBeCloseTo(6, 0);
    expect(p0.y).toBeGreaterThan(22); expect(p0.y).toBeLessThan(28);
    expect(GULL_COUNT).toBe(12);
  });
  it('wisselt 2 vleugelframes met 4 Hz', () => {
    const f = [0, 0.125, 0.25, 0.375].map((s) => gullFrame(0, s));
    expect(new Set(f)).toEqual(new Set([0, 1]));
    expect(gullFrame(0, 0)).not.toBe(gullFrame(0, 0.125));
    expect([gullFrame(0, -0.1), gullFrame(3, -1.3)].every((v) => v === 0 || v === 1)).toBe(true); // negatieve tijd mag geen index -1 geven
  });
});

describe('regen', () => {
  const base = { fog: '#b8c6d4', skyTop: '#7fa7d0', skyHorizon: '#dfe6ec', fogNear: 350, fogFar: 1100, windows: 0, cloud: '#ffffff', cloudOpacity: 0.85 };
  it('w=0 laat alles zoals het was, w=1 geeft regenwaarden', () => {
    const dry = rainLook(0, base);
    expect(dry.roughness).toBeCloseTo(0.9); expect(dry.metalness).toBe(0); expect(dry.fogNear).toBe(350);
    const wet = rainLook(1, base);
    expect(wet.roughness).toBeCloseTo(0.35); expect(wet.metalness).toBeCloseTo(0.25);
    expect([wet.fogNear, wet.fogFar]).toEqual([200, 700]);
    expect(wet.fog).toBe('#8f9aa6');
  });
  it('regenlucht is donkerder bij nacht', () => {
    const night = rainLook(1, { ...base, windows: 0.8 });
    expect(parseInt(night.fog.slice(1, 3), 16)).toBeLessThan(0x40);
  });
  it('druppels wikkelen terug in de kolom', () => {
    expect(wrapDrop(100, 0, 60)).toBeCloseTo(-20);
    expect(wrapDrop(-31, 0, 60)).toBeCloseTo(29);
    expect(wrapDrop(5, 0, 60)).toBe(5);
  });
  it('?weather=rain', () => { expect(parseWeather('?weather=rain')).toBe(true); expect(parseWeather('')).toBe(false); });
  it('mixHex', () => expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080'));
});

describe('strings / Gronings', () => {
  it('nl is standaard, gn via ?lang of opslag', () => {
    expect(resolveLang('', null)).toBe('nl');
    expect(resolveLang('?lang=gn', null)).toBe('gn');
    expect(resolveLang('', 'gn')).toBe('gn');
    expect(resolveLang('?lang=xx', 'zz')).toBe('nl');
  });
  it('vertaalt met variabelen en valt terug op nl', () => {
    expect(t('mission.go', { name: 'X' }, 'nl')).toBe('Rij naar X');
    expect(t('mission.go', { name: 'X' }, 'gn')).toBe('Rie noar X');
    expect(t('mission.deliver', { name: 'X' }, 'gn')).toBe('Haalt op bie X');
    expect(STRINGS.gn['mission.well']).toBe('Goud zo!');
    expect(t('bestaat.niet', {}, 'gn')).toBe('bestaat.niet');
  });
  it('missionText blijft Nederlands standaard', () => expect(missionText('street', 'Ver')).toBe('Rij naar Ver'));
});
