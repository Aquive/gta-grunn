import { describe, it, expect } from 'vitest';
import { MODES, createDayCycle, lerpMode, modeAt, parseTimeParam } from '../src/daycycle.js';
import { windowLit, WINDOW_LIT_FRACTION } from '../src/materials.js';

describe('lerpMode', () => {
  it('t=0 en t=1 geven de uiteinden', () => {
    expect(lerpMode(MODES.day, MODES.night, 0)).toEqual(MODES.day);
    expect(lerpMode(MODES.day, MODES.night, 1)).toEqual(MODES.night);
  });
  it('interpoleert kleuren, getallen en vectoren', () => {
    const m = lerpMode({ c: '#000000', i: 2, v: [0, 10] }, { c: '#ffffff', i: 4, v: [10, 20] }, 0.5);
    expect(m.c).toBe('#808080');
    expect(m.i).toBe(3);
    expect(m.v).toEqual([5, 15]);
  });
  it('begrenst t', () => {
    expect(lerpMode(MODES.day, MODES.night, 5)).toEqual(MODES.night);
    expect(lerpMode(MODES.day, MODES.night, -1)).toEqual(MODES.day);
  });
  it('modeAt loopt dag, avond, nacht', () => {
    expect(modeAt(0)).toEqual(MODES.day);
    expect(modeAt(0.5)).toEqual(MODES.evening);
    expect(modeAt(1)).toEqual(MODES.night);
  });
});

describe('?time=', () => {
  it('parseert bekende waarden, anders day', () => {
    expect(parseTimeParam('?time=night')).toBe('night');
    expect(parseTimeParam('?x=1&time=evening')).toBe('evening');
    expect(parseTimeParam('?time=day')).toBe('day');
    expect(parseTimeParam('?time=middag')).toBe('day');
    expect(parseTimeParam('')).toBe('day');
  });
});

describe('verlichte ramen', () => {
  it('deterministisch en ongeveer 30 %', () => {
    let lit = 0, n = 0;
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { n++; if (windowLit('era', x, y)) lit++; }
    expect(windowLit('era', 3, 2)).toBe(windowLit('era', 3, 2));
    expect(Math.abs(lit / n - WINDOW_LIT_FRACTION)).toBeLessThan(0.05);
  });
});

describe('registerEmissive', () => {
  it('ramp 0 (dag) -> onIntensity (nacht)', () => {
    const col = () => ({ set() {} });
    const scene = { fog: { color: col(), near: 0, far: 0 }, background: col(), userData: {} };
    const lights = { hemi: { color: col(), groundColor: col() }, ambient: {}, sun: { color: col(), userData: {} } };
    const day = createDayCycle(scene, lights, [], '?time=day');
    const lamp = { emissiveIntensity: 9 };
    day.registerEmissive(lamp, 2);
    expect(lamp.emissiveIntensity).toBe(0);
    day.nextNamed(); day.nextNamed(); // 13:00 -> 20:30 -> 23:30
    day.update(5);
    expect(lamp.emissiveIntensity).toBeCloseTo(2);
  });
});

describe('speldatum na middernacht', () => {
  const col = () => ({ set() {} });
  const mk = (search) => {
    const scene = { fog: { color: col(), near: 0, far: 0 }, background: col(), userData: {} };
    const lights = { hemi: { color: col(), groundColor: col() }, ambient: {}, sun: { color: col(), userData: {} } };
    return createDayCycle(scene, lights, [], search);
  };
  it('schuift de datum, zon en seizoen door bij 24:00 en meldt het', async () => {
    const { dayTypeOf } = await import('../src/lib/dayType.js');
    const day = mk('?time=23:58&date=2026-12-26'); // zaterdag
    const seen = [];
    day.onDayChange((d) => seen.push(d));
    const sun0 = day.sunDay;
    expect(dayTypeOf(day.date)).toBe('su'); // 2e kerstdag
    day.update(0.01); // klok loopt 1 uur per seconde? ruim genoeg: doe stappen tot na middernacht
    for (let i = 0; i < 400 && !seen.length; i++) day.update(1);
    expect(seen).toHaveLength(1);
    expect(day.date).toEqual({ y: 2026, m: 12, d: 27 });
    expect(day.sunDay).not.toBe(sun0);
    expect(dayTypeOf(day.date)).toBe('su');
  });
  it('addDays loopt door maand- en jaargrens', async () => {
    const { addDays } = await import('../src/lib/sun.js');
    expect(addDays({ y: 2026, m: 12, d: 31 })).toEqual({ y: 2027, m: 1, d: 1 });
    expect(addDays({ y: 2028, m: 2, d: 28 })).toEqual({ y: 2028, m: 2, d: 29 });
  });
});

describe('nightDim (kerstsfeer aan)', () => {
  const col = () => ({ set() {} });
  const mk = (search, nightDim) => {
    const scene = { fog: { color: col(), near: 0, far: 0 }, background: col(), userData: { nightDim } };
    const lights = { hemi: { color: col(), groundColor: col() }, ambient: {}, sun: { color: col(), userData: {} } };
    createDayCycle(scene, lights, [], search);
    return scene;
  };
  it("dimt 's nachts het omgevingslicht, overdag niet", () => {
    const base = mk('?time=night&lucht=0', 0), dim = mk('?time=night&lucht=0', 0.5);
    expect(dim.environmentIntensity).toBeCloseTo(base.environmentIntensity * 0.5, 3);
    const dayBase = mk('?time=day&lucht=0', 0), dayDim = mk('?time=day&lucht=0', 0.5);
    expect(dayDim.environmentIntensity).toBeCloseTo(dayBase.environmentIntensity, 5);
  });
});
