import { describe, it, expect, vi } from 'vitest';
import { createGuard, guardedLoop } from '../src/lib/guard.js';

describe('createGuard', () => {
  it('geeft de waarde van het subsysteem door', () => {
    const safe = createGuard(() => {});
    expect(safe('a', () => 3, 0)).toBe(3);
  });
  it('vangt een fout, meldt één keer en schakelt alleen dat subsysteem uit', () => {
    const report = vi.fn();
    const safe = createGuard(report);
    const bad = vi.fn(() => { throw new TypeError('kapot'); });
    expect(safe('voetgangers', bad, 0)).toBe(0);
    expect(safe('voetgangers', bad, 0)).toBe(0);
    expect(bad).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledTimes(1);
    expect(report.mock.calls[0][0]).toBe('voetgangers');
    expect(safe('verkeer', () => 'ok')).toBe('ok');
    expect([...safe.failed]).toEqual(['voetgangers']);
  });
});

describe('guardedLoop', () => {
  it('vraagt de volgende frame ook aan na een fout (lus stopt niet)', () => {
    const queue = [];
    const report = vi.fn();
    let n = 0;
    const frame = guardedLoop(() => { n++; throw new Error('boem'); }, (cb) => queue.push(cb), report);
    frame(0);
    for (let i = 1; i < 5; i++) queue.shift()(i * 16);
    expect(n).toBe(5);
    expect(queue.length).toBe(1);
    expect(report).toHaveBeenCalledTimes(1);
  });
});
