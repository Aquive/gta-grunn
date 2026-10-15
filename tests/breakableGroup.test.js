import { describe, it, expect, vi } from 'vitest';
import { createFallGroup, dispatchBreak, createVertexTilt, FALL_TIME } from '../src/lib/breakable.js';

describe('createFallGroup', () => {
  it('zet onBreak op de polygonen en laat objecten omvallen en weer opstaan', () => {
    const place = vi.fn(), touch = vi.fn();
    const polys = [[[0, 0]], [[1, 1]]];
    const g = createFallGroup(2, { place, touch, polys });
    expect(polys.every((p) => p.breakable && typeof p.onBreak === 'function')).toBe(true);
    expect(dispatchBreak(polys[1], 1, 0)).toBe(true);
    expect(g.isBroken(1)).toBe(true);
    g.step(FALL_TIME + 0.1);
    expect(place).toHaveBeenCalledWith(1, expect.any(Number), { x: 1, z: 0 });
    expect(touch).toHaveBeenCalled();
    polys[1].broken = true;
    place.mockClear();
    g.reset();
    expect(place).toHaveBeenCalledWith(1);
    expect(polys[1].broken).toBe(false);
    expect(g.isBroken(1)).toBe(false);
  });
  it('dispatchBreak negeert polygonen zonder handler', () => {
    expect(dispatchBreak([[0, 0]], 1, 0)).toBe(false);
  });
});

describe('createVertexTilt', () => {
  it('kantelt een punt boven het voetpunt in de valrichting en herstelt het', () => {
    const pos = new Float32Array([0, 2, 0, 0, 0, 0]);
    const t = createVertexTilt(pos);
    t.add(0, 0, 2, [0, 0, 0]);
    t.apply(0, Math.PI / 2, { x: 1, z: 0 });
    expect(pos[0]).toBeCloseTo(2); expect(pos[1]).toBeCloseTo(0); expect(pos[2]).toBeCloseTo(0);
    expect(pos[3]).toBeCloseTo(0); // voetpunt blijft
    t.apply(0, Math.PI / 2, { x: 0, z: 1 });
    expect(pos[2]).toBeCloseTo(2);
    t.restore(0);
    expect(Array.from(pos)).toEqual([0, 2, 0, 0, 0, 0]);
  });
});

import { fallDirectionFrom } from '../src/lib/breakable.js';
describe('fallDirectionFrom', () => {
  it('valt van de auto af en draait bij een frontale klap 35 graden opzij', () => {
    const car = { x: 0, z: 0, heading: 0, speed: 6 }; // noord = -z
    const head = fallDirectionFrom(car, 0, -2);
    expect(head.z).toBeLessThan(-0.7); expect(Math.abs(head.x)).toBeGreaterThan(0.4);
    const right = fallDirectionFrom(car, 2, -0.2); // paal rechts naast de auto
    expect(right.x).toBeGreaterThan(0.9);
    expect(Math.hypot(head.x, head.z)).toBeCloseTo(1);
  });
});
