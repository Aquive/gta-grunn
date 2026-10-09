import { describe, it, expect } from 'vitest';
import { mapGamepad, applyDeadzone, strongest } from '../src/lib/gamepad.js';

describe('mapGamepad', () => {
  it('deadzone 0,15', () => {
    expect(applyDeadzone(0.1)).toBe(0);
    expect(applyDeadzone(-0.15)).toBe(0);
    expect(applyDeadzone(1)).toBe(1);
    expect(applyDeadzone(-0.575)).toBeCloseTo(-0.5);
  });
  it('knoppen en assen', () => {
    const b = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
    b[7] = { pressed: true, value: 0.8 }; b[6] = { pressed: true, value: 0.2 };
    b[0] = { pressed: true, value: 1 }; b[3] = { pressed: true, value: 1 }; b[9] = { pressed: true, value: 1 };
    const m = mapGamepad([0.5, 0], b);
    expect(m.throttle).toBeCloseTo(0.6);
    expect(m.steer).toBeCloseTo(0.4118, 3);
    expect(m).toMatchObject({ handbrake: true, respawn: true, pause: true });
  });
  it('LT alleen = achteruit, lege invoer = nul', () => {
    expect(mapGamepad([0], [0, 0, 0, 0, 0, 0, 1]).throttle).toBe(-1);
    expect(mapGamepad()).toEqual({ steer: 0, throttle: 0, handbrake: false, respawn: false, pause: false });
  });
  it('grootste absolute waarde wint', () => {
    expect(strongest(0.3, -0.8)).toBe(-0.8);
    expect(strongest(1, 0)).toBe(1);
  });
});
