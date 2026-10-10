import { describe, it, expect } from 'vitest';
import { outwardNormal, mergeCollinear, streetFacades, segmentEaveHeight, segmentWallOffset } from '../src/lib/photoFacadeGeom.js';
import { createFootprintIndex, rayBlocked, buildingAt, createTreeIndex, treeBlocked } from '../src/lib/photoVisibility.js';

const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];

describe('outwardNormal / mergeCollinear', () => {
  it('normaal wijst naar buiten, ongeacht oriëntatie', () => {
    const fp = sq(0, 0, 10, 10);
    expect(outwardNormal(fp, [0, 0], [10, 0])).toEqual([0, -1].map((v) => v + 0)); // noordrand -> -z
    const rev = [...fp].reverse();
    const n = outwardNormal(rev, [10, 0], [0, 0]);
    expect(n[0]).toBeCloseTo(0); expect(n[1]).toBeCloseTo(-1);
  });
  it('collineaire randen worden samengevoegd', () => {
    const fp = [[0, 0], [5, 0], [10, 0.05], [10, 10], [0, 10], [0, 0]];
    const s = mergeCollinear(fp);
    expect(s.length).toBe(4);
    expect(s[0]).toMatchObject({ a: [0, 0], b: [10, 0.05] });
  });
});

describe('streetFacades', () => {
  const roads = [{ points: [[-50, -8], [50, -8]], width: 6 }]; // straat ten noorden (z = -8), strook z -11..-5
  it('alleen de rand die naar de straat kijkt', () => {
    const bs = [{ id: 'A', footprint: sq(0, 0, 10, 12), height: 9 }];
    const f = streetFacades(bs, { roads, footprintIndex: createFootprintIndex(bs) });
    expect(f.length).toBe(1);
    expect(f[0]).toMatchObject({ id: 'A', key: 'A:0' });
    expect(f[0].normal[1]).toBeCloseTo(-1);
    expect(f[0].dist).toBeCloseTo(5);
    // van buitenaf (vanaf het noorden, kijkend naar het zuiden) is oost links: a = oost, b = west
    expect(f[0].a[0]).toBeGreaterThan(f[0].b[0]);
  });
  it('a/b-volgorde onafhankelijk van ringoriëntatie', () => {
    const bs = [{ id: 'A', footprint: [...sq(0, 0, 10, 12)].reverse(), height: 9 }];
    const f = streetFacades(bs, { roads });
    expect(f[0].a).toEqual([10, 0]); expect(f[0].b).toEqual([0, 0]);
  });
  it('pand ertussen blokkeert; skip en minLen werken', () => {
    const bs = [{ id: 'A', footprint: sq(0, 0, 10, 12), height: 9 }, { id: 'B', footprint: sq(0, -4, 10, -1), height: 9 }];
    const idx = createFootprintIndex(bs);
    const f = streetFacades(bs, { roads, footprintIndex: idx });
    expect(f.map((x) => x.id)).toEqual(['B']);
    expect(streetFacades(bs, { roads, footprintIndex: idx, skip: new Set(['B']) })).toEqual([]);
    expect(streetFacades([{ id: 'C', footprint: sq(0, 0, 2, 2) }], { roads })).toEqual([]);
  });
  it('plein telt ook als straat', () => {
    const bs = [{ id: 'A', footprint: sq(0, 0, 10, 12), height: 9 }];
    const f = streetFacades(bs, { plazas: [{ polygon: sq(-20, 15, 30, 40) }] });
    expect(f.length).toBe(1);
    expect(f[0].normal[1]).toBeCloseTo(1);
  });
});

describe('segmentEaveHeight', () => {
  it('laagste hoek-top, geveltop telt niet', () => {
    const verts = [[0, 0, 0], [0, 8, 0], [10, 0, 0], [10, 7.5, 0], [5, 12, 0]];
    expect(segmentEaveHeight(verts, [0, 0], [10, 0])).toBe(7.5);
    expect(segmentEaveHeight([], [0, 0], [10, 0], 9)).toBe(9);
  });
});

describe('zichtlijn', () => {
  const bs = [{ id: 'X', footprint: sq(0, 0, 4, 4), height: 6 }, { id: 'T', footprint: sq(20, 0, 30, 10), height: 12 }];
  const idx = createFootprintIndex(bs);
  it('blokkeert onder de pandhoogte, niet erboven', () => {
    expect(rayBlocked(idx, [-5, 2, 2], [20, 2, 2], { excludeId: 'T' })).toBe(true);
    expect(rayBlocked(idx, [-5, 2, 2], [20, 11, 2], { excludeId: 'T' })).toBe(true); // op x=0 nog laag
    expect(rayBlocked(idx, [-5, 10, 2], [20, 11, 2], { excludeId: 'T' })).toBe(false);
  });
  it('vrije lijn en eigen gevel tellen niet', () => {
    expect(rayBlocked(idx, [10, 2, -5], [20, 3, 5], { excludeId: 'T' })).toBe(false);
    expect(buildingAt(idx, 2, 2)).toBe(0);
    expect(buildingAt(idx, 2, 2, 'X')).toBe(-1);
  });
});

describe('bomen als occluder', () => {
  const idx = createTreeIndex([{ x: 5, z: 0 }]);
  it('kroon blokkeert op kroonhoogte, stam laag, niet ernaast', () => {
    expect(treeBlocked(idx, [0, 2, 0], [10, 8, 0])).toBe(true); // y = 5 bij de boom
    expect(treeBlocked(idx, [0, 1.6, 0], [10, 1.6, 0])).toBe(true); // stam
    expect(treeBlocked(idx, [0, 1.6, 0.6], [10, 1.6, 0.6])).toBe(false); // naast de stam, onder de kroon
    expect(treeBlocked(idx, [0, 2, 4], [10, 8, 4])).toBe(false);
    expect(treeBlocked(idx, [0, 9.5, 0], [10, 12, 0])).toBe(false); // boven de kroon
  });
});

describe('segmentWallOffset', () => {
  it('mediaan van de muurvertices langs de normaal, verre vertices tellen niet', () => {
    const verts = [[2, 0, -0.2], [5, 3, -0.2], [8, 6, -0.2], [5, 2, 5]]; // muur 0,2 m naar het noorden (normaal -z)
    expect(segmentWallOffset(verts, [0, 0], [10, 0], [0, -1])).toBeCloseTo(0.2);
    expect(segmentWallOffset([], [0, 0], [10, 0], [0, -1])).toBe(0);
  });
});
