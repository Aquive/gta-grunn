import { describe, it, expect } from 'vitest';
import { easterSunday, dayTypeOf, weekdayLife, dirPerHour, perHourOn, holidayDays } from '../src/lib/dayType.js';
import { departureText } from '../src/lib/departures.js';

describe('dagtype van de speldatum', () => {
  it('Pasen', () => {
    expect(easterSunday(2026)).toEqual({ m: 4, d: 5 });
    expect(easterSunday(2024)).toEqual({ m: 3, d: 31 });
    expect(easterSunday(2025)).toEqual({ m: 4, d: 20 });
  });
  it('werkdag, zaterdag, zondag', () => {
    expect(dayTypeOf({ y: 2026, m: 10, d: 13 })).toBe('wk'); // dinsdag
    expect(dayTypeOf({ y: 2026, m: 10, d: 17 })).toBe('sa');
    expect(dayTypeOf({ y: 2026, m: 10, d: 18 })).toBe('su');
  });
  it('feestdagen 2026 zijn zondag', () => {
    for (const [m, d] of [[1, 1], [4, 6], [4, 27], [5, 14], [5, 25], [12, 25], [12, 26]]) expect(dayTypeOf({ y: 2026, m, d })).toBe('su');
    expect(dayTypeOf({ y: 2026, m: 4, d: 3 })).toBe('wk'); // Goede Vrijdag = gewone dienst
    expect(dayTypeOf({ y: 2026, m: 5, d: 5 })).toBe('wk');
  });
  it('Koningsdag op zondag schuift naar 26 april (2025: zondag 27 -> 26 = zaterdag, telt als zondag)', () => {
    expect(holidayDays(2020).size).toBe(9);
    expect(dayTypeOf({ y: 2025, m: 4, d: 26 })).toBe('su');
  });
});

describe('weekendfactoren en frequentie', () => {
  it('werkdag = 1, weekend lager, zondagochtend stil', () => {
    expect(weekdayLife('wk', 10)).toEqual({ ped: 1, car: 1, bike: 1 });
    expect(weekdayLife('su', 9).ped).toBeLessThan(weekdayLife('sa', 9).ped + 0.01);
    expect(weekdayLife('su', 10).ped).toBeLessThan(0.6);
    expect(weekdayLife('sa', 14).ped).toBe(1);
    for (const t of ['sa', 'su']) for (let h = 0; h < 24; h += 0.5) for (const v of Object.values(weekdayLife(t, h))) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1); }
  });
  const enc = (mins) => mins.map((m, i) => (i ? m - mins[i - 1] : m));
  const every = (step) => Array.from({ length: Math.floor(1440 / step) }, (_, i) => i * step);
  const dir = (extra = {}) => ({ perHour: 4, t: { wk: [enc(every(15))], ...extra } });
  it('dirPerHour telt ritten 7-19 u', () => {
    expect(dirPerHour(dir({ sa: [enc(every(30))] }), 'sa')).toBe(2);
    expect(dirPerHour(dir(), 'su')).toBe(null);
  });
  it('perHourOn: eigen data, nul als lijn dagtype wel heeft, anders factor', () => {
    const a = dir({ sa: [enc(every(30))] }), b = dir();
    const line = { dirs: [a, b] };
    expect(perHourOn(line, a, 'sa')).toBe(2);
    expect(perHourOn(line, b, 'sa')).toBe(0);
    expect(perHourOn(line, b, 'su')).toBe(2); // geen su-data: 4 * 0,5
    expect(perHourOn(line, b, 'wk')).toBe(4);
  });
  it('departureText: zaterdag/zondagtekst en benadering geschaald', () => {
    const board = [{ ref: '5', perHour: 4, dests: [{ dest: 'Annen' }], times: { sa: [600, 700, 800] } }];
    expect(departureText(board, 9.5, { dayType: 'sa' })).toContain('zaterdag');
    expect(departureText(board, 9.5, { dayType: 'su' })).toContain('Lijn 5');
  });
});
