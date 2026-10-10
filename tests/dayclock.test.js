import { describe, it, expect } from 'vitest';
import {
  parseTimeHours, parseClock, formatClock, keyBracket, modeAtHour, sunPosition, lightOffset, windowGate, windowOnTime,
  windowOffTime, pedestrianDensity, trafficDensity, MIN_LIGHT_ELEV, hash01,
} from '../src/lib/dayclock.js';
import { MODES, lerpMode, createDayCycle } from '../src/daycycle.js';

describe('?time / ?clock / ?dayminutes', () => {
  it('parseert HH:MM, HH en benoemde tijden', () => {
    expect(parseTimeHours('07:30')).toBeCloseTo(7.5);
    expect(parseTimeHours('2')).toBe(2);
    expect(parseTimeHours('day')).toBe(13);
    expect(parseTimeHours('evening')).toBe(20.5);
    expect(parseTimeHours('night')).toBe(23.5);
    expect(parseTimeHours('25:00')).toBeNull();
    expect(parseTimeHours('xx')).toBeNull();
  });
  it('standaard start 14:00, 24 min per dag; clock=0 bevriest', () => {
    const c = parseClock('');
    expect(c.start).toBe(14);
    expect(c.hoursPerSecond).toBeCloseTo(1 / 60);
    expect(parseClock('?clock=0').hoursPerSecond).toBe(0);
    expect(parseClock('?dayminutes=48').hoursPerSecond).toBeCloseTo(1 / 120);
    expect(parseClock('?time=20:15').start).toBeCloseTo(20.25);
  });
  it('formatClock', () => {
    expect(formatClock(7.5)).toBe('07:30');
    expect(formatClock(25.25)).toBe('01:15');
    expect(formatClock(23.999)).toBe('23:59');
  });
});

describe('tijd -> stand', () => {
  it('sleutelstanden komen overeen met de vaste standen', () => {
    expect(modeAtHour(13, MODES, lerpMode)).toEqual(MODES.day);
    expect(modeAtHour(20.5, MODES, lerpMode)).toEqual(MODES.evening);
    expect(modeAtHour(23.5, MODES, lerpMode)).toEqual(MODES.night);
    expect(modeAtHour(3, MODES, lerpMode)).toEqual(MODES.night);
    expect(modeAtHour(7, MODES, lerpMode)).toEqual(MODES.dawn);
  });
  it('continu: kleine tijdstap = kleine verandering, ook over middernacht', () => {
    for (const h of [6.2, 8, 19.1, 21, 22.4, 23.99, 5.4]) {
      const a = modeAtHour(h, MODES, lerpMode), b = modeAtHour(h + 0.01, MODES, lerpMode);
      expect(Math.abs(a.windows - b.windows)).toBeLessThan(0.02);
      expect(Math.abs(a.sunIntensity - b.sunIntensity)).toBeLessThan(0.06);
    }
  });
  it('bracket loopt cyclisch', () => {
    expect(keyBracket(23).a).toBe('night');
    expect(keyBracket(4).a).toBe('night');
    expect(keyBracket(8).a).toBe('dawn');
  });
});

describe('zonsstand', () => {
  it('oost bij opkomst, zuid rond het middaguur, west bij ondergang', () => {
    expect(sunPosition(6).az).toBeCloseTo(0);
    expect(sunPosition(13.5).az).toBeCloseTo(Math.PI / 2);
    expect(sunPosition(21).az).toBeCloseTo(Math.PI);
    expect(sunPosition(13.5).elev).toBeGreaterThan(sunPosition(18).elev);
    expect(sunPosition(1).elev).toBeLessThan(0);
  });
  it('lichtrichting: ochtend oost (+x), middag zuid (+z), avond west (-x), nooit onder de ondergrens', () => {
    expect(lightOffset(7.5)[0]).toBeGreaterThan(100);
    expect(lightOffset(13.5)[2]).toBeGreaterThan(100);
    expect(lightOffset(19.5)[0]).toBeLessThan(-100);
    for (let h = 0; h < 24; h += 0.25) {
      const [x, y, z] = lightOffset(h);
      expect(Math.asin(y / Math.hypot(x, y, z))).toBeGreaterThan(MIN_LIGHT_ELEV - 0.02);
    }
  });
  it('stabiel: binnen 2 speelminuten dezelfde richting', () => {
    expect(lightOffset(12.001)).toEqual(lightOffset(12.02));
  });
});

describe('raamdrempels', () => {
  const g = (h, hp, hw = 0.5, h2 = 0.5, h3 = 0.9) => windowGate(h, hp, hw, h2, h3);
  it('overdag uit, in de avond aan, per pand gespreid', () => {
    expect(g(14, 0)).toBe(0);
    expect(g(19, 0)).toBe(0);
    expect(g(21, 0.5)).toBe(1);
    expect(g(19.4, 0)).toBeGreaterThan(0);
    expect(g(19.4, 1)).toBe(0); // dit pand komt pas later aan
    expect(windowOnTime(1, 1) - windowOnTime(0, 0)).toBeLessThan(1);
  });
  it('na 0:30 gaan veel ramen uit, een deel blijft', () => {
    let on = 0, n = 400;
    for (let i = 0; i < n; i++) if (windowGate(3.5, hash01(i, 1), hash01(i, 2), hash01(i, 3), hash01(i, 4)) > 0.5) on++;
    expect(on / n).toBeGreaterThan(0.1);
    expect(on / n).toBeLessThan(0.5);
    expect(windowGate(0.25, 0.3, 0.5, 0.9, 0.9)).toBe(1);
    expect(windowOffTime(0.5, 0.1)).toBe(99);
  });
  it('deterministisch', () => { expect(hash01(3, 4, 5)).toBe(hash01(3, 4, 5)); });
});

describe('straatleven', () => {
  it('iets lager bij nacht', () => {
    expect(pedestrianDensity(0)).toBe(1);
    expect(pedestrianDensity(1)).toBeLessThan(0.7);
    expect(trafficDensity(1)).toBeGreaterThan(0.5);
    expect(trafficDensity(1)).toBeLessThan(1);
  });
});

describe('createDayCycle met klok', () => {
  const col = () => ({ set() {} });
  const mk = (search) => {
    const scene = { fog: { color: col(), near: 0, far: 0 }, background: col(), userData: {} };
    const lights = { hemi: { color: col(), groundColor: col() }, ambient: {}, sun: { color: col(), userData: {} } };
    return { scene, day: createDayCycle(scene, lights, [], search) };
  };
  it('loopt door en wikkelt na 24 uur', () => {
    const { day } = mk('?time=23:59&dayminutes=24');
    day.update(120);
    expect(day.hours).toBeCloseTo(1.99, 1);
  });
  it('clock=0 staat stil; T spoelt 3 uur vooruit', () => {
    const { day, scene } = mk('?time=10:00&clock=0');
    day.update(10);
    expect(day.hours).toBe(10);
    day.toggle();
    day.update(5);
    expect(day.hours).toBeCloseTo(13);
    expect(scene.userData.dayHours).toBeCloseTo(13);
  });
});
