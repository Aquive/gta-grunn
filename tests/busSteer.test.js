import { describe, it, expect } from 'vitest';
import { steerAngle, BUS_MAX_STEER } from '../src/lib/busSteer.js';

describe('steerAngle', () => {
  it('rechtdoor = 0, stilstand = null', () => {
    expect(steerAngle(0, 0.5)).toBe(0);
    expect(steerAngle(0.1, 0)).toBeNull();
  });
  it('teken volgt de koersverandering en groeit met de bocht', () => {
    expect(steerAngle(0.02, 0.5)).toBeGreaterThan(0);
    expect(steerAngle(-0.02, 0.5)).toBeLessThan(0);
    expect(steerAngle(0.04, 0.5)).toBeGreaterThan(steerAngle(0.02, 0.5));
  });
  it('wordt begrensd', () => {
    expect(steerAngle(1, 0.1)).toBe(BUS_MAX_STEER);
    expect(steerAngle(-1, 0.1)).toBe(-BUS_MAX_STEER);
  });
});
