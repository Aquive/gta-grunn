import { describe, it, expect } from 'vitest';
import { onewayArrows } from '../src/lib/onewayArrows.js';
import { zebraQuads, zebraSpan } from '../src/lib/roadDetails.js';

describe('eenrichtingspijlen per rijstrook', () => {
  const base = { id: 1, group: 'road', kind: 'tertiary', oneway: true, access: 'all', points: [[0, 0], [100, 0]] };
  it('1 strook: één pijl op de middenlijn', () => {
    const a = onewayArrows([{ ...base, width: 4, lanes: 1 }]);
    expect(a.every((p) => Math.abs(p.z) < 1e-9)).toBe(true);
  });
  it('2 stroken: twee pijlen per positie, in het midden van elke strook', () => {
    const one = onewayArrows([{ ...base, width: 4 }]).length;
    const a = onewayArrows([{ ...base, width: 7, lanes: 2 }]);
    expect(a.length).toBe(one * 2);
    expect(a.map((p) => p.z).sort((x, y) => x - y).filter((z, i, arr) => arr.indexOf(z) === i)).toEqual([-1.75, 1.75]);
  });
});

describe('zebra beperkt tot de rijbaan', () => {
  const m = { k: 'z', x: 0, z: 0, rot: 0, w: 10 }; // rijrichting +z, dwars = -x
  it('span volgt de markeerbare strook', () => {
    const span = zebraSpan(m, (x) => x >= -2 && x <= 3);
    expect(span[0]).toBeLessThanOrEqual(-1.9 - 0 + 0.5);
    const xs = zebraQuads(m, span).flat().map((p) => p[0]);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-2.2);
    expect(Math.max(...xs)).toBeLessThanOrEqual(3.2);
  });
  it('zonder markeerbaar midden: null', () => { expect(zebraSpan(m, () => false)).toBeNull(); });
});
