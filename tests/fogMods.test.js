import { describe, it, expect } from 'vitest';
import { setFogMod } from '../src/lib/fogMods.js';

// Torenmodus (×1,7/×1,8) en sneeuw (×0,7/×0,72) passen allebei elk frame de mist aan. Toen elk systeem zelf
// "wat ik schreef ≠ wat er staat → nieuwe basis" deed, zagen ze elkaars schrijfactie als nieuwe basis en groeide
// fog.far elk frame ×1,3 tot daycycle hem terugzette: een knipperende horizon op de Martinitoren.
const scene = () => ({ fog: { near: 100, far: 1000 }, userData: {} });

describe('fogMods', () => {
  it('blijft stabiel als toren en sneeuw elk frame om beurten schalen', () => {
    const s = scene();
    const fars = [];
    for (let i = 0; i < 20; i++) {
      setFogMod(s, 'toren', 1.7, 1.8);
      setFogMod(s, 'sneeuw', 0.7, 0.72);
      fars.push(s.fog.far);
    }
    expect(new Set(fars).size).toBe(1);
    expect(s.fog.far).toBeCloseTo(1000 * 1.8 * 0.72);
    expect(s.fog.near).toBeCloseTo(100 * 1.7 * 0.7);
  });

  it('neemt een nieuwe basis over als daycycle/weer de mist zet', () => {
    const s = scene();
    setFogMod(s, 'toren', 1.7, 1.8);
    s.fog.far = 600; s.fog.near = 50; // daycycle schrijft een nieuwe stand
    setFogMod(s, 'toren', 1.7, 1.8);
    expect(s.fog.far).toBeCloseTo(600 * 1.8);
    expect(s.fog.near).toBeCloseTo(50 * 1.7);
  });

  it('zet de basis terug als een schaal op 1 gaat', () => {
    const s = scene();
    setFogMod(s, 'toren', 1.7, 1.8);
    setFogMod(s, 'sneeuw', 0.7, 0.72);
    setFogMod(s, 'toren', 1, 1);
    expect(s.fog.far).toBeCloseTo(1000 * 0.72);
    setFogMod(s, 'sneeuw', 1, 1);
    expect(s.fog.far).toBe(1000);
    expect(s.fog.near).toBe(100);
  });

  it('doet niets zonder mist', () => {
    const s = { userData: {} };
    expect(() => setFogMod(s, 'toren', 2, 2)).not.toThrow();
  });
});
