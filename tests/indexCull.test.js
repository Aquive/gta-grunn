import { describe, it, expect } from 'vitest';
import { cellKey, planCells, fillIndex, sameSet, distToBox } from '../src/lib/indexCull.js';

describe('indexCull', () => {
  it('groepeert items per cel en geeft aaneengesloten hoekpuntbereiken', () => {
    const items = [{ x: 1, z: 1, count: 3 }, { x: 100, z: 1, count: 6 }, { x: 2, z: 3, count: 9 }, { x: 101, z: 2, count: 3 }];
    const { order, cells } = planCells(items, 48);
    expect(order).toEqual([0, 2, 1, 3]);
    expect(cells).toEqual([{ key: cellKey(1, 1, 48), start: 0, count: 12 }, { key: cellKey(100, 1, 48), start: 12, count: 9 }]);
  });
  it('schrijft alleen de zichtbare cellen in de indexbuffer', () => {
    const cells = [{ start: 0, count: 3 }, { start: 3, count: 3 }, { start: 6, count: 3 }];
    const idx = new Uint32Array(9);
    expect(fillIndex(idx, cells, [0, 2])).toBe(6);
    expect([...idx.slice(0, 6)]).toEqual([0, 1, 2, 6, 7, 8]);
    expect(fillIndex(idx, cells, [])).toBe(0);
  });
  it('sameSet en distToBox', () => {
    expect(sameSet([1, 2], [1, 2])).toBe(true);
    expect(sameSet([1, 2], [1, 3])).toBe(false);
    const b = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
    expect(distToBox(b, 5, 5)).toBe(0);
    expect(distToBox(b, 13, 14)).toBe(5);
  });
});
