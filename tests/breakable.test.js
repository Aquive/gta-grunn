import { describe, it, expect } from 'vitest';
import { canBreak, fallAngle, fallDirection, createBreakables, BREAK_SPEED, FALL_TIME, FALL_END } from '../src/lib/breakable.js';

describe('breakable', () => {
  it('breekt vanaf de drempel, ook achteruit', () => {
    expect(canBreak(BREAK_SPEED - 0.1)).toBe(false);
    expect(canBreak(BREAK_SPEED)).toBe(true);
    expect(canBreak(-6)).toBe(true);
  });
  it('kantelhoek loopt monotoon van 0 naar liggend in FALL_TIME', () => {
    expect(fallAngle(0)).toBe(0);
    let prev = 0;
    for (let t = 0.05; t < FALL_TIME; t += 0.05) { const a = fallAngle(t); expect(a).toBeGreaterThan(prev); prev = a; }
    expect(fallAngle(FALL_TIME)).toBeCloseTo(FALL_END);
    expect(fallAngle(5)).toBeCloseTo(FALL_END);
    expect(FALL_END).toBeLessThan(Math.PI / 2);
  });
  it('valrichting volgt de rijrichting', () => {
    const d = fallDirection(0, 5); // heading 0 = noord (-z)
    expect(d.x).toBeCloseTo(0); expect(d.z).toBeCloseTo(-1);
    const r = fallDirection(0, -5);
    expect(r.z).toBeCloseTo(1);
    expect(Math.hypot(fallDirection(1, 0).x, fallDirection(1, 0).z)).toBeCloseTo(1);
  });
  it('state: breekt één keer, animeert en blijft liggen', () => {
    const b = createBreakables(3);
    expect(b.breakAt(1, 1, 0)).toBe(true);
    expect(b.breakAt(1, 0, 1)).toBe(false);
    expect(b.isBroken(1)).toBe(true);
    expect(b.isBroken(0)).toBe(false);
    expect(b.angle(0)).toBe(0);
    expect(b.update(0.3)).toEqual([1]);
    expect(b.angle(1)).toBeGreaterThan(0);
    b.update(0.4);
    expect(b.angle(1)).toBeCloseTo(FALL_END);
    expect(b.update(0.1)).toEqual([]); // klaar: geen werk meer
    expect(b.brokenCount()).toBe(1);
    b.reset();
    expect(b.isBroken(1)).toBe(false);
  });
});
