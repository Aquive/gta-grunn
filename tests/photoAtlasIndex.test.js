import { describe, it, expect } from 'vitest';
import { packShelves, fitScale } from '../src/lib/atlasPack.js';
import { encodeIndex, decodeIndex } from '../src/lib/photoIndex.js';

const overlap = (a, b) => a.atlas === b.atlas && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('atlas-packing', () => {
  it('geen overlap, binnen de atlas, deterministisch', () => {
    const rects = Array.from({ length: 60 }, (_, i) => ({ key: `k${i}`, w: 50 + ((i * 37) % 200), h: 40 + ((i * 53) % 150) }));
    const p = packShelves(rects, 512, 2);
    const list = [...p.placements.values()];
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      expect(a.x + a.w).toBeLessThanOrEqual(510); expect(a.y + a.h).toBeLessThanOrEqual(510);
      for (let j = i + 1; j < list.length; j++) expect(overlap(a, list[j])).toBe(false);
    }
    expect(p.atlases).toBeGreaterThan(1);
    expect([...packShelves([...rects].reverse(), 512, 2).placements.entries()].sort()).toEqual([...p.placements.entries()].sort());
  });
  it('te grote rechthoek gooit', () => {
    expect(() => packShelves([{ key: 'x', w: 600, h: 10 }], 512)).toThrow();
  });
  it('fitScale verkleint tot het maximum aantal atlassen', () => {
    const rects = Array.from({ length: 40 }, (_, i) => ({ key: `k${i}`, w: 400, h: 300 }));
    const r = fitScale(rects, { size: 1024, maxAtlases: 2 });
    expect(r.packed.atlases).toBeLessThanOrEqual(2);
    expect(r.scale).toBeLessThan(1);
    expect(fitScale(rects.slice(0, 2), { size: 1024, maxAtlases: 2 }).scale).toBe(1);
  });
});

describe('index-encoding', () => {
  const images = new Map([['111', { creator: 'bob', t: Date.UTC(2020, 5, 1) }], ['222', { creator: 'ann', t: null }]]);
  const facades = [
    { id: 'P2', seg: 1, a: [1.234, 2], b: [5, 6], normal: [0, -1], y0: 0, top: 9.876, fade: 0, mode: 'full', atlas: 0, x: 10, y: 20, w: 100, h: 50, q: 0.91, sources: ['222', '111'] },
    { id: 'P1', seg: 0, a: [0, 0], b: [3, 0], normal: [0, 1], y0: 0, top: 6, fade: 1.5, mode: 'partial', atlas: 1, x: 2, y: 2, w: 30, h: 60, q: 0.5, sources: ['111'] },
  ];
  it('round-trip met uv-rechthoek (flipY) en bronnen', () => {
    const enc = encodeIndex({ size: 1000, atlases: ['atlas-0.webp', 'atlas-1.webp'], facades, images });
    const json = JSON.parse(JSON.stringify(enc));
    expect(json.creators).toEqual(['ann', 'bob']);
    const d = decodeIndex(json);
    expect(d.facades.map((f) => f.id)).toEqual(['P1', 'P2']);
    const p2 = d.facades[1];
    expect(p2.a).toEqual([1.23, 2]); expect(p2.top).toBe(9.88);
    expect(p2.uv).toEqual([0.01, 1 - 0.07, 0.11, 1 - 0.02]);
    expect(p2.sources.sort()).toEqual(['111', '222']);
    expect(json.images.find((i) => i[0] === '111')[2]).toBe('2020-06-01');
  });
  it('onbekende versie of kapotte rij gooit', () => {
    expect(() => decodeIndex({ v: 99 })).toThrow();
    expect(() => decodeIndex({ v: 1, atlases: [], f: [[1, 2]] })).toThrow();
  });
});
