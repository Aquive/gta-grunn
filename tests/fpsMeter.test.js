import { describe, it, expect } from 'vitest';
import { createFpsMeter } from '../src/lib/fpsMeter.js';

describe('createFpsMeter', () => {
  it('meet 60 fps bij frames van 16,67 ms', () => {
    const m = createFpsMeter(500);
    let t = 0, updated = false;
    for (let i = 0; i < 40; i++) { updated = m.tick(t) || updated; t += 1000 / 60; }
    expect(updated).toBe(true);
    expect(m.value.fps).toBeCloseTo(60, 0);
    expect(m.value.worstMs).toBeCloseTo(16.67, 1);
  });
  it('rapporteert de traagste frame in het venster', () => {
    const m = createFpsMeter(500);
    const times = [0, 16, 32, 100, 116, 132, 600];
    times.forEach((t) => m.tick(t));
    expect(m.value.worstMs).toBe(468);
  });
  it('geeft 0 voordat er een venster vol is', () => {
    const m = createFpsMeter(500);
    m.tick(0); m.tick(16);
    expect(m.value.fps).toBe(0);
  });
});
