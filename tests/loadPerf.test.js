// Laadtijd-optimalisaties: snellere varianten moeten exact dezelfde uitkomst geven als het origineel.
import { describe, it, expect } from 'vitest';
import { ringCloserThan, distToRing } from '../src/lib/terrace.js';
import { pointInPolygon, distToSegment, bboxOf } from '../src/lib/polygon.js';
import { createLoadTimer } from '../src/lib/loadTiming.js';

const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const ring = (n, closed) => {
  const r = Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; const R = 5 + rnd() * 10; return [Math.cos(t) * R, Math.sin(t) * R]; });
  return closed ? [...r, [...r[0]]] : r;
};

describe('ringCloserThan', () => {
  it('= distToRing(p, ring) < d, open en gesloten ringen', () => {
    for (let k = 0; k < 300; k++) {
      const r = ring(3 + (k % 20), k % 2 === 0);
      const p = [(rnd() - 0.5) * 40, (rnd() - 0.5) * 40], d = rnd() * 6;
      expect(ringCloserThan(p, r, d)).toBe(distToRing(p, r) < d);
    }
  });
  it('punt precies op de rand', () => {
    const r = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]];
    expect(ringCloserThan([2, 0], r, 0.3)).toBe(true);
    expect(ringCloserThan([2, 2], r, 2)).toBe(distToRing([2, 2], r) < 2);
  });
});

describe('polygon-helpers zonder destructuring', () => {
  it('pointInPolygon/distToSegment/bboxOf accepteren ook typed arrays als punt', () => {
    const sq = [[0, 0], [2, 0], [2, 2], [0, 2]];
    expect(pointInPolygon(new Float64Array([1, 1]), sq)).toBe(true);
    expect(distToSegment(new Float32Array([0, 1]), [1, 0], [1, 2])).toBe(1);
    expect(bboxOf([[1, 5], [-2, 3]])).toEqual({ minX: -2, maxX: 1, minZ: 3, maxZ: 5 });
  });
});

describe('createLoadTimer', () => {
  it('meet de tijd sinds de vorige stap', () => {
    let t = 0;
    const perf = { now: () => t, measure: () => {} };
    const { step, times } = createLoadTimer(perf);
    t = 5; step('a'); t = 12; step('b');
    expect(times.map((x) => [x.name, x.ms])).toEqual([['a', 5], ['b', 7]]);
  });
});
