import { describe, it, expect } from 'vitest';
import { cellKey, cellCenter, partitionTriangles, compactTriangles, sortByCell } from '../src/lib/cellGrid.js';

describe('cellKey / cellCenter', () => {
  it('zelfde cel binnen het vak, andere cel erbuiten, ook negatief', () => {
    expect(cellKey(1, 1, 100)).toBe(cellKey(99, 99, 100));
    expect(cellKey(-1, 1, 100)).not.toBe(cellKey(1, 1, 100));
    expect(cellKey(-150, -250, 100)).toBe(cellKey(-101, -201, 100));
  });
  it('midden ligt in de eigen cel', () => {
    for (const [x, z] of [[10, 20], [-130, 450], [-1, -1], [999, -999]]) {
      const k = cellKey(x, z, 160), [cx, cz] = cellCenter(k, 160);
      expect(cellKey(cx, cz, 160)).toBe(k);
      expect(Math.abs(cx - x)).toBeLessThanOrEqual(80);
      expect(Math.abs(cz - z)).toBeLessThanOrEqual(80);
    }
  });
});

describe('partitionTriangles', () => {
  // twee driehoeken: één rond (5,5), één rond (205,5)
  const pos = [0, 0, 0, 10, 0, 0, 5, 0, 15, 200, 0, 0, 210, 0, 0, 205, 0, 15];
  it('niet-geïndexeerd: per zwaartepunt', () => {
    const p = partitionTriangles(pos, null, 100);
    expect(p.size).toBe(2);
    expect([...p.values()].map((l) => l.length)).toEqual([1, 1]);
  });
  it('geïndexeerd: zelfde verdeling, alle driehoeken precies één keer', () => {
    const idx = [0, 1, 2, 3, 4, 5, 0, 2, 1];
    const p = partitionTriangles(pos, idx, 100);
    const all = [...p.values()].flat().sort();
    expect(all).toEqual([0, 1, 2]);
    expect(p.get(cellKey(5, 5, 100))).toEqual([0, 2]);
  });
});

describe('compactTriangles', () => {
  it('neemt alleen gebruikte vertices, index wijst naar dezelfde bronvertices, werkbuffer schoon', () => {
    const index = [0, 1, 2, 2, 1, 3, 4, 5, 6];
    const remap = new Int32Array(7).fill(-1);
    const { verts, index: out } = compactTriangles(index, [1, 2], remap);
    expect(verts.length).toBe(6);
    for (let i = 0; i < out.length; i++) expect(verts[out[i]]).toBe(index[[1, 2][Math.floor(i / 3)] * 3 + (i % 3)]);
    expect([...remap].every((v) => v === -1)).toBe(true);
  });
});

describe('sortByCell', () => {
  it('cellen aaneengesloten, order en pos zijn elkaars inverse', () => {
    const xz = [5, 5, 305, 5, 6, 6, -50, 5, 310, 8];
    const { order, pos, cells } = sortByCell(xz, 100);
    expect(cells.length).toBe(3);
    expect(cells.reduce((a, c) => a + c.end - c.start, 0)).toBe(5);
    for (let i = 0; i < 5; i++) expect(order[pos[i]]).toBe(i);
    for (const c of cells) {
      const keys = new Set();
      for (let k = c.start; k < c.end; k++) keys.add(cellKey(xz[order[k] * 2], xz[order[k] * 2 + 1], 100));
      expect([...keys]).toEqual([c.key]);
    }
  });
});
