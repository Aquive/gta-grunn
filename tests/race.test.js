import { describe, it, expect, vi } from 'vitest';
import { pickCheckpoints, sortClockwise, polylineMidpoint, angleAround, formatTime } from '../src/lib/race.js';
import { debounce, shareQuery } from '../src/lib/debounce.js';

describe('race', () => {
  it('midpoint langs lengte', () => {
    expect(polylineMidpoint([[0, 0], [10, 0], [10, 10]])).toEqual([10, 0]);
    expect(polylineMidpoint([[0, 0], [10, 0]])).toEqual([5, 0]);
  });
  it('checkpoints met oplopende hoek rond origin', () => {
    const mk = (id, name, x, z) => ({ id, name, group: 'road', points: [[x - 5, z], [x + 5, z]] });
    const roads = [mk(1, 'Noorderhaven', 0, -100), mk(2, 'Spilsluizen', 100, 0), mk(3, 'Turfsingel', 0, 100), mk(4, 'Westerhaven', -100, 0),
      mk(5, 'Overig', 50, 50), { id: 6, name: 'Noorderhaven', group: 'road', points: [[0, -50], [0, -52]] }];
    const pts = pickCheckpoints(roads, { count: 12 });
    expect(pts.length).toBe(5 - 1 + 1); // 4 langste + kortere Noorderhaven
    const a = pts.map((p) => angleAround(p));
    expect([...a].sort((x, y) => x - y)).toEqual(a);
  });
  it('vult aan tot count met volgende wegen', () => {
    const roads = Array.from({ length: 5 }, (_, i) => ({ id: i, name: 'Hoge der A', group: 'road', points: [[i * 10, 20 + i], [i * 10 + 5, 20 + i]] }));
    expect(pickCheckpoints(roads, { count: 3 }).length).toBe(3);
  });
  it('sortClockwise + formatTime', () => {
    expect(sortClockwise([[0, 1], [1, 0], [0, -1], [-1, 0]]).map((p) => p.join())).toEqual(['0,-1', '1,0', '0,1', '-1,0']);
    expect(formatTime(75.34)).toBe('1:15.3');
  });
});

describe('debounce', () => {
  it('roept pas na stilte aan, laatste argument', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const d = debounce(fn, 1000);
    d(1); vi.advanceTimersByTime(500); d(2); vi.advanceTimersByTime(999);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledOnce(); expect(fn).toHaveBeenCalledWith(2);
    vi.useRealTimers();
  });
  it('shareQuery', () => { expect(shareQuery({ x: 1.26, z: -3.04, heading: 0.5 })).toBe('?x=1.3&z=-3.0&h=0.5'); });
});
