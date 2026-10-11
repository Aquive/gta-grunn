import { describe, expect, it } from 'vitest';
import { signalColor } from '../src/lib/signalColors.js';

describe('signalColor', () => {
  it('geeft gedeelde Color-objecten terug (geen allocatie per aanroep)', () => {
    expect(signalColor(0, true, false)).toBe(signalColor(1, true, true));
    expect(signalColor(0, false, true)).toBe(signalColor(1, false, true));
    expect(signalColor(2, true, false)).toBe(signalColor(3, true, true));
  });
  it('kiest remlicht, nachtlicht, knipperlicht', () => {
    expect(signalColor(0, true, false).getHexString()).toBe('ff2418');
    expect(signalColor(0, false, true).getHexString()).toBe('a0140c');
    expect(signalColor(0, false, false).getHexString()).toBe('4a0806');
    expect(signalColor(2, true, false).getHexString()).toBe('ff9f1a');
    expect(signalColor(3, false, false).getHexString()).toBe('241b0b');
  });
});
