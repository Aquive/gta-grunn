import { describe, it, expect } from 'vitest';
import {
  sunMoon, moonAt, gameMs, gameAz, transmittance, scatter, skyLight, lampLevel, moonStrength, cloudCoverFor,
  envNeedsBake, ENV_RULES, adaptation, ADAPT, luchtOn, siderealRad, moonWeightAtSun, SCATTER_GLSL, ATMO, cloudThickness,
} from '../src/lib/lucht.js';
import { solarPosition } from '../src/lib/sun.js';
import { lightState, skyDirs } from '../src/lib/dayclock.js';
import { createSunDay } from '../src/lib/sun.js';

const RAD = Math.PI / 180;
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe('maanefemeride', () => {
  it('zon uit de efemeride klopt met de NOAA-zonnestand (< 0,6°)', () => {
    for (const [date, h] of [[{ y: 2026, m: 6, d: 21 }, 12], [{ y: 2026, m: 12, d: 1 }, 10.5], [{ y: 2027, m: 3, d: 15 }, 17]]) {
      const { sun } = sunMoon(gameMs(date, h));
      const ref = solarPosition(date, h);
      expect(Math.abs(sun.alt * RAD - ref.elev) / RAD).toBeLessThan(0.6);
      expect(angDiff(gameAz(sun.az), ref.az) / RAD).toBeLessThan(1);
    }
  });
  it('maanfasen: volle maan 3 maart 2026, nieuwe maan 17 februari 2026', () => {
    const full = sunMoon(Date.UTC(2026, 2, 3, 11, 38));
    expect(full.illum).toBeGreaterThan(0.97);
    expect(Math.abs(full.phase - 0.5)).toBeLessThan(0.03);
    const nw = sunMoon(Date.UTC(2026, 1, 17, 12, 1));
    expect(nw.illum).toBeLessThan(0.03);
  });
  it('volle maan staat om middernacht hoog in het zuiden, tegenover de zon', () => {
    const m = moonAt({ y: 2026, m: 3, d: 4 }, 0.5);
    expect(m.elev / RAD).toBeGreaterThan(25);
    expect(angDiff(m.az, Math.PI / 2) / RAD).toBeLessThan(30); // zuid = π/2
  });
  it('gameMs houdt rekening met zomertijd', () => {
    expect(gameMs({ y: 2026, m: 6, d: 21 }, 12)).toBe(Date.UTC(2026, 5, 21, 10));
    expect(gameMs({ y: 2026, m: 1, d: 21 }, 12)).toBe(Date.UTC(2026, 0, 21, 11));
  });
  it('sterrentijd loopt ~361° per dag', () => {
    const a = siderealRad(Date.UTC(2026, 0, 1)), b = siderealRad(Date.UTC(2026, 0, 2));
    const d = ((b - a) / RAD + 360) % 360;
    expect(d).toBeCloseTo(0.9856, 1);
  });
});

describe('atmosfeer', () => {
  it('middag: zenit blauw, lage zon: zonlicht rood/oranje', () => {
    const e = 50 * RAD, zen = scatter([0, 1, 0], [Math.cos(e), Math.sin(e), 0]);
    expect(zen[2]).toBeGreaterThan(zen[1]);
    expect(zen[1]).toBeGreaterThan(zen[0]);
    const hi = transmittance(50 * RAD), lo = transmittance(2 * RAD);
    expect(hi[2] / hi[0]).toBeGreaterThan(0.7);
    expect(lo[2] / lo[0]).toBeLessThan(0.2);
    expect(transmittance(-3 * RAD)).toEqual([0, 0, 0]);
  });
  it('horizon naar de ondergaande zon is warm, zenit blijft blauwer', () => {
    const e = 2 * RAD, sd = [Math.cos(e), Math.sin(e), 0];
    const toward = scatter([1, 0.05, 0], sd), zen = scatter([0, 1, 0], sd);
    expect(toward[0]).toBeGreaterThan(toward[2]);
    expect(zen[2] / zen[0]).toBeGreaterThan(toward[2] / toward[0]);
  });
  it('GLSL gebruikt dezelfde constanten', () => {
    expect(SCATTER_GLSL).toMatch(/vec3 skyScatter\(vec3 dir, vec3 sunDir\)/);
    expect(SCATTER_GLSL).toContain(String(ATMO.betaM));
    expect(SCATTER_GLSL).toContain(ATMO.re.toFixed(1));
  });
});

describe('lichtsterkte (skyLight)', () => {
  it('middag: zon veel sterker dan de hemel, warm-wit; nacht: geen zon', () => {
    const noon = skyLight(60 * RAD, 0.2);
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    expect(lum(noon.sun) / lum(noon.zenith)).toBeGreaterThan(10);
    expect(noon.sun[0]).toBeGreaterThan(noon.sun[2]);
    expect(noon.adapt).toBe(1);
    const night = skyLight(-15 * RAD, 0.2);
    expect(night.sun).toEqual([0, 0, 0]);
    expect(night.night).toBe(1);
    expect(night.lamps).toBe(1);
  });
  it('bewolking dempt en ontkleurt de zon', () => {
    const clear = skyLight(40 * RAD, 0.1), grey = skyLight(40 * RAD, 1);
    expect(grey.sun[1]).toBeLessThan(clear.sun[1] * 0.25);
    expect(Math.abs(grey.zenith[2] - grey.zenith[0]) / grey.zenith[1]).toBeLessThan(0.15);
    expect(cloudThickness(0.3)).toBe(0);
    expect(cloudThickness(0.2, 1)).toBe(1);
  });
  it('adaptatie: 1 overdag, groter in de schemer, begrensd', () => {
    expect(adaptation(ADAPT.ref * 2)).toBe(1);
    expect(adaptation(ADAPT.ref / 10)).toBeGreaterThan(2);
    expect(adaptation(0)).toBe(ADAPT.max);
  });
  it('stadslicht komt op tijdens de zonsondergang, eerder bij een dik wolkendek', () => {
    expect(lampLevel(10)).toBe(0);
    expect(lampLevel(-5)).toBe(1);
    expect(lampLevel(0)).toBeCloseTo(0.5, 5);
    expect(lampLevel(1, 1)).toBeGreaterThan(lampLevel(1, 0));
  });
  it('maanlicht: alleen boven de horizon, sterker bij volle maan', () => {
    expect(moonStrength(-5, 1)).toBe(0);
    expect(moonStrength(30, 1)).toBeGreaterThan(moonStrength(30, 0.1));
    expect(moonStrength(30, 1, 1)).toBeLessThan(0.15);
  });
  it('maangewicht op de zonhoogte', () => {
    expect(moonWeightAtSun(10 * RAD)).toBe(0);
    expect(moonWeightAtSun(-10 * RAD)).toBe(1);
  });
});

describe('bewolking en omgevingsmap', () => {
  it('bewolking deterministisch per dag, ?wolken gaat voor', () => {
    const d = { y: 2026, m: 6, d: 21 };
    expect(cloudCoverFor(d)).toBe(cloudCoverFor(d));
    expect(cloudCoverFor(d, '?wolken=0.8')).toBe(0.8);
    for (let i = 1; i <= 28; i++) { const c = cloudCoverFor({ y: 2026, m: 2, d: i }); expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(1); }
  });
  it('bake: eerste keer altijd, kleine stap pas na minGapS, niets veranderd = nee', () => {
    const base = { sunDir: [0, 1, 0], moonDir: [0, -1, 0], cover: 0.3, lamps: 0, at: 0 };
    expect(envNeedsBake(null, base, 0)).toBe(true);
    const e = 2 * RAD, moved = { ...base, sunDir: [Math.sin(e), Math.cos(e), 0] };
    expect(envNeedsBake(base, moved, ENV_RULES.minGapS - 0.1)).toBe(false);
    expect(envNeedsBake(base, moved, ENV_RULES.minGapS + 0.1)).toBe(true);
    expect(envNeedsBake(base, base, 100)).toBe(false);
    const jump = { ...base, sunDir: [1, 0, 0] };
    expect(envNeedsBake(base, jump, ENV_RULES.fastGapS + 0.01)).toBe(true);
  });
  it('?lucht=0 schakelt uit', () => {
    expect(luchtOn('?lucht=0')).toBe(false);
    expect(luchtOn('')).toBe(true);
  });
});

describe('echte maan in dayclock', () => {
  it('skyDirs en lightState volgen sunDay.moon', () => {
    const date = { y: 2026, m: 3, d: 4 };
    const sd = { ...createSunDay(date), moon: (h) => moonAt(date, h), moonWeight: moonWeightAtSun };
    const { moon } = skyDirs(0.5, sd);
    const m = moonAt(date, 0.5);
    expect(moon[1]).toBeCloseTo(Math.sin(m.elev), 6);
    const l = lightState(0.5, sd);
    expect(l.moon).toBe(1);
    expect(l.offset[1]).toBeGreaterThan(0);
  });
});
