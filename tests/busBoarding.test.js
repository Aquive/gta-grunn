import { describe, it, expect } from 'vitest';
import { boardingPlan, doorOpen, passengersAt, DWELL_MIN, DWELL_MAX, MAX_PASSENGERS, HW } from '../src/lib/busBoarding.js';

describe('busBoarding', () => {
  it('haltetijd ligt tussen 8 en 20 s en groeit met reizigers', () => {
    let lo = Infinity, hi = 0, few = [], many = [];
    for (let id = 0; id < 300; id++) for (let s = 0; s < 4; s++) {
      const p = boardingPlan(id, s);
      expect(p.dwell).toBeGreaterThanOrEqual(DWELL_MIN); expect(p.dwell).toBeLessThanOrEqual(DWELL_MAX);
      expect(p.board).toBeLessThanOrEqual(MAX_PASSENGERS); expect(p.alight).toBeLessThanOrEqual(MAX_PASSENGERS);
      lo = Math.min(lo, p.dwell); hi = Math.max(hi, p.dwell);
      (p.board + p.alight <= 1 ? few : many).push(p.dwell);
    }
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    expect(avg(many)).toBeGreaterThan(avg(few));
    expect(hi - lo).toBeGreaterThan(5);
  });
  it('is deterministisch', () => { expect(boardingPlan(5, 2)).toEqual(boardingPlan(5, 2)); });
  it('deuren: dicht, open, dicht', () => {
    expect(doorOpen(0, 10)).toBe(0);
    expect(doorOpen(10, 10)).toBe(0);
    expect(doorOpen(5, 10)).toBe(1);
    expect(doorOpen(0.5, 10)).toBeGreaterThan(0);
    expect(doorOpen(0.5, 10)).toBeLessThan(1);
    expect(doorOpen(0.1, 10)).toBe(0);
  });
  it('instappers lopen naar de voordeur en verdwijnen; uitstappers komen uit de middendeur', () => {
    const plan = { board: 2, alight: 2 };
    const total = 16;
    const d0 = passengersAt(plan, total, 0, 0, 0, 0);
    expect(d0.filter((p) => p.role === 'in')).toHaveLength(2);
    const startDist = Math.min(...d0.filter((p) => p.role === 'in').map((p) => p.x));
    expect(startDist).toBeGreaterThan(HW + 3);
    // bus heading 0: vooruit = -z, rechts = +x; voordeur op z=-4,7
    const mid = passengersAt(plan, total, 8, 0, 0, 0).filter((p) => p.role === 'in');
    for (const p of mid) expect(p.x).toBeLessThan(startDist + 5);
    expect(passengersAt(plan, total, total, 0, 0, 0).filter((p) => p.role === 'in')).toHaveLength(0);
    const out = passengersAt(plan, total, 3, 0, 0, 0).filter((p) => p.role === 'out');
    expect(out.length).toBeGreaterThan(0);
    expect(Math.abs(out[0].z + 0.9)).toBeLessThan(2.5);
    expect(passengersAt(plan, total, total, 0, 0, 0)).toHaveLength(0);
  });
  it('alle instappers zijn voor het sluiten van de deuren binnen', () => {
    for (const total of [8, 10, 20]) {
      const gone = passengersAt({ board: 3, alight: 0 }, total, total - 1.2, 0, 0, 0);
      expect(gone).toHaveLength(0);
    }
  });
});
