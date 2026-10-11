import { describe, expect, it } from 'vitest';
import { createFramePerf, median, percentile } from '../src/lib/framePerf.js';

describe('framePerf', () => {
  it('median/percentile', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBe(0);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.9)).toBe(10);
  });
  it('telt per onderdeel, frametijd, intervallen en gemiste vsyncs', () => {
    let t = 0;
    const perf = createFramePerf(() => t);
    const guard = (name, fn) => fn();
    guard.failed = new Set();
    const safe = perf.wrapGuard(guard);
    expect(safe.failed).toBe(guard.failed);
    for (let f = 0; f < 4; f++) {
      t = f * 16;
      perf.begin();
      safe('verkeer', () => { t += 2; });
      safe('verkeer', () => { t += 1; });
      perf.time('render', () => { t += 5; });
      perf.end();
    }
    t = 3 * 16 + 30; perf.begin(); perf.end(); // één trage frame (interval 30 ms)
    const r = perf.report();
    expect(r.frames).toBe(5);
    expect(r.parts.verkeer).toBeCloseTo(12 / 5);
    expect(r.parts.render).toBeCloseTo(20 / 5);
    expect(r.cpuMedian).toBe(8);
    expect(r.slow).toBe(1);
    expect(r.worst).toBe(30);
    perf.reset();
    expect(perf.report().frames).toBe(0);
  });
});
