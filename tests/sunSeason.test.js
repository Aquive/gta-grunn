import { describe, it, expect } from 'vitest';
import { parseDateParam, dayOfYear, utcOffset, solarPosition, sunTimes, refHours, createSunDay } from '../src/lib/sun.js';
import { seasonAt, rainOnDate } from '../src/lib/season.js';
import { shadowFrustum, GROUND_R } from '../src/lib/shadowFrustum.js';
import { lightState, lightOffset, MIN_LIGHT_ELEV, keyBracket } from '../src/lib/dayclock.js';

const deg = (r) => r * 180 / Math.PI;
const D = (s) => parseDateParam(`?date=${s}`);

describe('speldatum (?date=)', () => {
  it('leest YYYY-MM-DD, anders vandaag', () => {
    expect(D('2026-06-21')).toEqual({ y: 2026, m: 6, d: 21 });
    const now = new Date(2026, 9, 11, 15);
    expect(parseDateParam('?date=2026-02-30', now)).toEqual({ y: 2026, m: 10, d: 11 });
    expect(parseDateParam('', now)).toEqual({ y: 2026, m: 10, d: 11 });
  });
  it('dag van het jaar en zomertijd', () => {
    expect(dayOfYear(D('2026-01-01'))).toBe(1);
    expect(dayOfYear(D('2026-12-31'))).toBe(365);
    expect(utcOffset(D('2026-03-28'))).toBe(1); // zomertijd vanaf zo 29 maart 2026
    expect(utcOffset(D('2026-03-29'))).toBe(2);
    expect(utcOffset(D('2026-10-24'))).toBe(2); // tot zo 25 oktober 2026
    expect(utcOffset(D('2026-10-25'))).toBe(1);
  });
});

describe('zon boven Groningen', () => {
  it('zonsop- en ondergang volgen de datum (±10 min)', () => {
    const jun = sunTimes(D('2026-06-21')), dec = sunTimes(D('2026-12-21'));
    expect(jun.rise).toBeCloseTo(5 + 4 / 60, 0); // ~5:04 CEST
    expect(Math.abs(jun.rise - (5 + 4 / 60))).toBeLessThan(10 / 60);
    expect(Math.abs(jun.set - (22 + 6 / 60))).toBeLessThan(10 / 60);
    expect(Math.abs(dec.rise - (8 + 48 / 60))).toBeLessThan(10 / 60);
    expect(Math.abs(dec.set - (16 + 27 / 60))).toBeLessThan(10 / 60);
  });
  it('middaghoogte: ~60° in juni, ~13° in december; zuid om de middag', () => {
    const jun = solarPosition(D('2026-06-21'), sunTimes(D('2026-06-21')).noon);
    const dec = solarPosition(D('2026-12-21'), sunTimes(D('2026-12-21')).noon);
    expect(deg(jun.elev)).toBeCloseTo(60.2, 0);
    expect(deg(dec.elev)).toBeCloseTo(13.3, 0);
    expect(jun.az).toBeCloseTo(Math.PI / 2, 1);
  });
  it('ochtend oostelijk, avond westelijk, nacht onder de horizon', () => {
    const d = D('2026-09-22');
    expect(Math.cos(solarPosition(d, 9).az)).toBeGreaterThan(0.3); // x = oost
    expect(Math.cos(solarPosition(d, 18).az)).toBeLessThan(-0.3);
    expect(solarPosition(d, 1).elev).toBeLessThan(0);
  });
  it('referentie-uur: opkomst → 6, ondergang → 21, middernacht in de nacht', () => {
    expect(refHours(8.8, 8.8, 16.45)).toBeCloseTo(6);
    expect(refHours(16.45, 8.8, 16.45)).toBeCloseTo(21);
    const m = refHours(0, 8.8, 16.45);
    expect(m > 21 || m < 6).toBe(true);
    // december 17:30 = al schemer/avond in de sleutelstanden
    expect(['evening', 'dusk', 'night']).toContain(keyBracket(createSunDay(D('2026-12-21')).ref(17.5)).a);
  });
});

describe('licht en schaduw met datum', () => {
  it('lichtrichting nooit lager dan MIN_LIGHT_ELEV (~3,5°)', () => {
    const day = createSunDay(D('2026-12-21'));
    for (let h = 0; h < 24; h += 0.25) {
      const s = lightState(h, day);
      expect(s.elev).toBeGreaterThan(MIN_LIGHT_ELEV - 1e-6);
      expect(s.shadow).toBeGreaterThanOrEqual(0);
      expect(s.shadow).toBeLessThanOrEqual(1);
    }
    expect(deg(MIN_LIGHT_ELEV)).toBeLessThanOrEqual(5);
  });
  it('schaduw dooft uit rond zonsondergang, volle schaduw midden op de dag', () => {
    const day = createSunDay(D('2026-06-21'));
    expect(lightState(14, day).shadow).toBeCloseTo(1);
    expect(lightState(day.set + 0.05, day).shadow).toBeLessThan(0.2);
  });
  it('zonder datum werkt lightOffset als vroeger (referentiedag)', () => {
    expect(lightOffset(13.5)[2]).toBeGreaterThan(100);
  });
});

describe('schaduwfrustum', () => {
  it('grondtexel blijft gelijk van 60° tot 3,5°', () => {
    const hi = shadowFrustum(60 * Math.PI / 180, 320), lo = shadowFrustum(3.5 * Math.PI / 180, 320);
    expect(hi.texelGround).toBeLessThan(0.3);
    expect(lo.texelGround).toBeLessThan(0.7);
    expect(hi.right - hi.left).toBe(2 * GROUND_R);
  });
  it('lage zon: langere reikwijdte stroomopwaarts, bias en normalBias begrensd', () => {
    const hi = shadowFrustum(50 * Math.PI / 180, 320), lo = shadowFrustum(4 * Math.PI / 180, 320);
    expect(lo.near).toBeLessThan(hi.near);
    expect(lo.normalBias).toBeLessThan(hi.normalBias);
    expect(lo.biasM).toBeLessThan(1);
    expect(hi.far - hi.near).toBeLessThan(1200);
  });
});

describe('seizoenen', () => {
  it('zomer groen, herfst kleurt, winter kaal, lente fris', () => {
    const z = seasonAt(D('2026-07-15')), h = seasonAt(D('2026-10-20')), w = seasonAt(D('2026-01-15')), l = seasonAt(D('2026-04-25'));
    expect(z.autumn + z.bare + z.spring).toBe(0);
    expect(h.autumn).toBeGreaterThan(0.6);
    expect(w.bare).toBe(1);
    expect(l.spring).toBeGreaterThan(0.9);
    expect(l.bare).toBeLessThan(0.5);
    expect(seasonAt(D('2026-12-31')).bare).toBeCloseTo(1);
  });
  it('regen per datum is vast', () => {
    expect(rainOnDate(D('2026-11-02'))).toBe(rainOnDate(D('2026-11-02')));
  });
});
