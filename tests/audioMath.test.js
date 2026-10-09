import { describe, it, expect } from 'vitest';
import { engineFrequency, engineGain, skidGain, collisionGain, carillonGain, noteFrequency, MELODY, hourStrikes, shouldCrash } from '../src/lib/audioMath.js';

describe('audioMath', () => {
  it('engineFrequency: 55 + |speed|*6, clamped to 220', () => {
    expect(engineFrequency(0)).toBe(55);
    expect(engineFrequency(10)).toBe(115);
    expect(engineFrequency(-10)).toBe(115);
    expect(engineFrequency(100)).toBe(220);
  });
  it('engineGain: 0.06 idle to 0.14 full', () => {
    expect(engineGain(0)).toBeCloseTo(0.06);
    expect(engineGain(1)).toBeCloseTo(0.14);
    expect(engineGain(-1)).toBeCloseTo(0.14);
    expect(engineGain(5)).toBeCloseTo(0.14);
  });
  it('skidGain: lateral and handbrake', () => {
    expect(skidGain(0, false, 10)).toBe(0);
    expect(skidGain(2, false, 10)).toBeCloseTo(0.125);
    expect(skidGain(8, false, 10)).toBeCloseTo(0.25);
    expect(skidGain(0, true, 10)).toBeCloseTo(0.2);
    expect(skidGain(0, true, 2)).toBe(0);
    expect(skidGain(-4, true, -5)).toBeCloseTo(0.45);
  });
  it('collisionGain: min(impact/10,1)*0.8', () => {
    expect(collisionGain(5)).toBeCloseTo(0.4);
    expect(collisionGain(50)).toBeCloseTo(0.8);
  });
  it('carillonGain: silent beyond 180 m, loudest at the tower', () => {
    expect(carillonGain(180)).toBe(0);
    expect(carillonGain(500)).toBe(0);
    expect(carillonGain(0)).toBeCloseTo(0.35);
    expect(carillonGain(90)).toBeCloseTo(0.175);
  });
  it('noteFrequency and melody', () => {
    expect(noteFrequency(69)).toBeCloseTo(440);
    expect(noteFrequency(81)).toBeCloseTo(880);
    expect(noteFrequency(67)).toBeCloseTo(392, 0);
    expect(MELODY).toHaveLength(8);
  });
  it('hourStrikes: 12-hour clock', () => {
    expect(hourStrikes(new Date(2026, 0, 1, 0))).toBe(12);
    expect(hourStrikes(new Date(2026, 0, 1, 15))).toBe(3);
    expect(hourStrikes(new Date(2026, 0, 1, 12))).toBe(12);
  });
  it('shouldCrash: threshold and cooldown', () => {
    expect(shouldCrash(0.3, 10, 0)).toBe(false);
    expect(shouldCrash(5, 10.1, 10)).toBe(false);
    expect(shouldCrash(5, 10.3, 10)).toBe(true);
  });
});
