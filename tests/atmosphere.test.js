import { describe, it, expect } from 'vitest';
import { plinthFactor, roofShade, liftRoofRgb } from '../src/lib/shading.js';
import { findBlindWalls, hash01, AD_TEXTS } from '../src/lib/billboards.js';
import { gullCenters, gullPosition, gullFrame, GULL_COUNT } from '../src/lib/gulls.js';
import { rainLook, wrapDrop, wetFactor, parseWeather, mixHex } from '../src/lib/weather.js';
import { t, resolveLang, STRINGS, nextLang, stripLangParam } from '../src/strings.js';
import { missionText, missionResultText } from '../src/lib/missions.js';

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
  // weg 15 m ten zuiden van het blok [0,10]²: alleen de zuidmuur (midden z=10... normaal +z) kijkt erop uit
  const south = [road([[-50, 25], [60, 25]])];
  it('vindt alleen muren die naar een weg 10-25 m verderop kijken', () => {
    const walls = findBlindWalls([sq(0, 0, 10, 'p')], south, { chance: 1 });
    expect(walls).toHaveLength(1);
    expect(walls[0].nz).toBeCloseTo(1);
    expect(AD_TEXTS).toContain(walls[0].text);
    expect(findBlindWalls([sq(0, 0, 10, 'p')], [road([[500, 500], [600, 500]])], { chance: 1 })).toHaveLength(0); // achtererf: niet zichtbaar
  });
  it('slaat straatzijde, lage en smalle panden en muren tegen buurpanden over', () => {
    const n = (b, r) => findBlindWalls(b, r, { chance: 1 }).length;
    expect(n([sq(0, 0, 10, 'p')], [road([[-50, 14], [60, 14]])])).toBe(0); // weg op 4 m: straatzijde
    expect(n([sq(0, 0, 10, 'p', 5)], south)).toBe(0);
    expect(n([sq(0, 0, 5, 'p')], south)).toBe(0);
    expect(n([sq(0, 0, 10, 'a'), sq(0, 10, 10, 'b')], [road([[-50, 35], [60, 35]])])).toBe(1); // b: zuidmuur, gedeelde muur valt weg
  });
  it('25 % kans ruwweg, deterministisch', () => {
    const bs = Array.from({ length: 200 }, (_, i) => sq(i * 40, 0, 10, `b${i}`));
    const roads = [road([[-50, 25], [8100, 25]])];
    const a = findBlindWalls(bs, roads).length, b = findBlindWalls(bs, roads).length;
    expect(a).toBe(b);
    expect(a).toBeGreaterThan(200 * 0.25 * 0.5); expect(a).toBeLessThan(200 * 0.25 * 1.6);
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
    expect(dry.fogNear).toBe(350);
    const wet = rainLook(1, base);
    expect(wetFactor(0)).toEqual([1, 1, 1]);
    expect(wetFactor(1)[2]).toBeLessThan(wetFactor(1)[0] + 0.2);
    expect(wetFactor(1).every((v) => v < 0.85)).toBe(true);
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
  it('taalwissel: nextLang wisselt en stripLangParam haalt ?lang uit de URL', () => {
    expect(nextLang('nl')).toBe('gn'); expect(nextLang('gn')).toBe('nl');
    expect(stripLangParam('http://x/spel/?lang=gn&time=night#a')).toBe('/spel/?time=night#a');
    expect(stripLangParam('http://x/?lang=gn')).toBe('/');
    // na strippen wint de opslag weer
    expect(resolveLang(new URL('http://x/' + stripLangParam('http://x/?lang=gn')).search, 'nl')).toBe('nl');
  });
  it('missionResultText: Goud zo! alleen in het Gronings', () => {
    expect(missionResultText(120, 40, 1, 'nl')).toBe('+ 120 PUNTEN · gem. 40 km/u');
    expect(missionResultText(120, 40, 2, 'gn')).toBe('Goud zo! + 120 PUNTEN · gem. 40 km/u · combo x2');
  });
  it('alle gn-sleutels bestaan ook in nl (en andersom)', () => {
    const miss = (a, b) => Object.keys(a).filter((k) => !(k in b)).filter((k) => k !== 'mission.well');
    expect(miss(STRINGS.gn, STRINGS.nl)).toEqual([]);
    expect(miss(STRINGS.nl, STRINGS.gn)).toEqual([]);
  });
});
