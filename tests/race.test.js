import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { pickCheckpoints, createRaceRun, sortClockwise, polylineMidpoint, angleAround, formatTime } from '../src/lib/race.js';
import { debounce, shareQuery } from '../src/lib/debounce.js';

describe('race', () => {
  it('midpoint langs lengte', () => {
    expect(polylineMidpoint([[0, 0], [10, 0], [10, 10]])).toEqual([10, 0]);
    expect(polylineMidpoint([[0, 0], [10, 0]])).toEqual([5, 0]);
  });
  it('checkpoints gelijkmatig verdeeld op een synthetische ring', () => {
    const roads = [{ id: 1, name: 'Turfsingel', group: 'road', points: Array.from({ length: 72 }, (_, i) => [300 * Math.cos(i * Math.PI / 36), 300 * Math.sin(i * Math.PI / 36)]) }];
    const pts = pickCheckpoints(roads);
    expect(pts.length).toBe(12);
    const a = pts.map((p) => angleAround(p));
    expect([...a].sort((x, y) => x - y)).toEqual(a);
  });
  it('echte data: 12 checkpoints, grootste sprong < 2,5x gemiddelde', () => {
    const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));
    const pts = pickCheckpoints(city.roads);
    expect(pts.length).toBe(12);
    const d = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]); });
    const avg = d.reduce((x, y) => x + y) / d.length;
    expect(Math.max(...d)).toBeLessThan(2.5 * avg);
    expect(Math.min(...d)).toBeGreaterThan(100);
  });
  it('racetijd staat stil bij pauze (dt 0)', () => {
    const run = createRaceRun([[100, 0], [200, 0]]);
    run.tick({ x: 0, z: 0 }, 0.5);
    run.tick({ x: 0, z: 0 }, 0); run.tick({ x: 0, z: 0 }, 0);
    expect(run.elapsed).toBeCloseTo(0.5);
    expect(run.tick({ x: 100, z: 0 }, 0.1)).toBe(true);
    expect(run.idx).toBe(1);
    run.tick({ x: 200, z: 0 }, 0.1);
    expect(run.done).toBe(true);
    const t = run.elapsed; run.tick({ x: 0, z: 0 }, 5);
    expect(run.elapsed).toBe(t);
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
