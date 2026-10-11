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

describe('guardedLoop: melden en herstellen', () => {
  it('meldt elke unieke fout één keer, herhalingen niet', () => {
    const queue = [], report = vi.fn();
    let n = 0;
    const frame = guardedLoop(() => { n++; throw new Error(n % 2 ? 'A' : 'B'); }, (cb) => queue.push(cb), report);
    frame(0);
    for (let i = 1; i < 6; i++) queue.shift()(i);
    expect(report).toHaveBeenCalledTimes(2);
    expect(report.mock.calls.map((c) => c[0].message)).toEqual(['A', 'B']);
    expect(report.mock.calls.map((c) => c[1])).toEqual([1, 2]);
  });
  it('draait recover na een mislukte frame en meldt ook een fout daarin', () => {
    const queue = [], report = vi.fn(), recover = vi.fn(() => { throw new Error('render stuk'); });
    const frame = guardedLoop(() => { throw new Error('stap'); }, (cb) => queue.push(cb), report, recover);
    frame(5);
    expect(recover).toHaveBeenCalledWith(5);
    expect(report).toHaveBeenCalledTimes(2);
    expect(queue).toHaveLength(1);
  });
  it('roept recover niet aan bij een goede frame, en een falende report stopt de lus niet', () => {
    const queue = [], recover = vi.fn();
    guardedLoop(() => {}, (cb) => queue.push(cb), vi.fn(), recover)(0);
    expect(recover).not.toHaveBeenCalled();
    const frame = guardedLoop(() => { throw new Error('x'); }, (cb) => queue.push(cb), () => { throw new Error('report'); });
    frame(0);
    expect(queue).toHaveLength(2);
  });
  it('houdt op met melden na 5 verschillende fouten', () => {
    const queue = [], report = vi.fn();
    let n = 0;
    const frame = guardedLoop(() => { throw new Error(`e${n++}`); }, (cb) => queue.push(cb), report);
    frame(0);
    for (let i = 1; i < 10; i++) queue.shift()(i);
    expect(report).toHaveBeenCalledTimes(5);
  });
});
