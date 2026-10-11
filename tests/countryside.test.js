import { describe, it, expect } from 'vitest';
import { greenKindOf, greenKindIndex, GREEN_KINDS, ruralKindOf, extractRural, pointsAlong, roadsideTrees, treeRowTrees, pastureFences, barrierParts, shrubScatter, segmentIndex } from '../src/lib/countryside.js';

const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];

describe('greenKindOf / ruralKindOf', () => {
  it('soorten groen', () => {
    expect(greenKindOf({ landuse: 'meadow' })).toBe('meadow');
    expect(greenKindOf({ landuse: 'forest' })).toBe('forest');
    expect(greenKindOf({ natural: 'wood' })).toBe('forest');
    expect(greenKindOf({ leisure: 'pitch' })).toBe('pitch');
    expect(greenKindOf({ landuse: 'grass' })).toBe('lawn');
    expect(greenKindOf({ leisure: 'park' })).toBe('lawn');
    expect(greenKindIndex('forest')).toBe(GREEN_KINDS.indexOf('forest'));
    expect(greenKindIndex(undefined)).toBe(0);
  });
  it('sloten, hekken, bomenrijen, verhard', () => {
    expect(ruralKindOf({ waterway: 'ditch' })).toEqual({ type: 'ditch', width: 2.2 });
    expect(ruralKindOf({ barrier: 'hedge' })).toEqual({ type: 'hedge' });
    expect(ruralKindOf({ barrier: 'fence' })).toEqual({ type: 'fence', sub: 'fence' });
    expect(ruralKindOf({ natural: 'tree_row' })).toEqual({ type: 'treerow' });
    expect(ruralKindOf({ landuse: 'industrial' }, true)).toEqual({ type: 'paved', sub: 'industrial' });
    expect(ruralKindOf({ landuse: 'industrial' }, false)).toBeNull();
    expect(ruralKindOf({ amenity: 'parking', parking: 'underground' }, true)).toBeNull();
    expect(ruralKindOf({ highway: 'primary' }, false)).toBeNull();
  });
  it('extractRural: lijnen als points, vlakken als polygon, onvolledige ways vallen weg', () => {
    const nodes = new Map([['1', { x: 0, z: 0 }], ['2', { x: 10, z: 0 }], ['3', { x: 10, z: 10 }]]);
    const data = { nodes, ways: [
      { nodeIds: ['1', '2'], tags: { waterway: 'ditch' } },
      { nodeIds: ['1', '2', '3', '1'], tags: { landuse: 'industrial' } },
      { nodeIds: ['1', '9'], tags: { barrier: 'fence' } },
      { nodeIds: ['1', '2'], tags: { highway: 'residential' } },
    ] };
    const r = extractRural(data, (n) => [n.x, n.z]);
    expect(r).toEqual([
      { type: 'ditch', width: 2.2, points: [[0, 0], [10, 0]] },
      { type: 'paved', sub: 'industrial', polygon: [[0, 0], [10, 0], [10, 10], [0, 0]] },
    ]);
  });
});

describe('pointsAlong / segmentIndex', () => {
  it('vaste tussenafstand over hoekpunten heen, met zijdelingse offset', () => {
    const p = pointsAlong([[0, 0], [10, 0], [10, 10]], 5, { start: 0 });
    expect(p.map((q) => [q.x, q.z])).toEqual([[0, 0], [5, 0], [10, 0], [10, 5], [10, 10]]);
    const o = pointsAlong([[0, 0], [10, 0]], 10, { start: 5, offset: 2 });
    expect(o[0].x).toBeCloseTo(5); expect(o[0].z).toBeCloseTo(2);
  });
  it('segmentIndex geeft afstand min pad', () => {
    const near = segmentIndex([{ points: [[0, 0], [100, 0]], pad: 3, ref: 'a' }]);
    expect(near(50, 10, 20)).toBeCloseTo(7);
    expect(near(50, 10, 20, (r) => r === 'a')).toBe(Infinity);
    expect(near(50, 100, 5)).toBe(Infinity);
  });
});

describe('roadsideTrees', () => {
  const road = { kind: 'secondary', group: 'road', width: 8, points: [[0, 0], [600, 0]] };
  it('rij aan beide kanten op de berm, met gaten, niet bij een kruising of gebouw', () => {
    const cross = { kind: 'residential', group: 'road', width: 6, points: [[300, -50], [300, 50]] };
    const bld = { footprint: sq(100, 5, 12) };
    const t = roadsideTrees({ roads: [road, cross], buildings: [bld] }, { gapShare: 0 });
    expect(t.length).toBeGreaterThan(70);
    for (const tr of t) {
      expect(Math.abs(Math.abs(tr.z) - 7.2)).toBeLessThan(0.11);
      expect(Math.abs(tr.x - 300)).toBeGreaterThan(5);
      expect(tr.x > 95 && tr.x < 117 && tr.z > 0).toBe(false);
      expect(tr.kind).toBe('tree');
    }
    const withGaps = roadsideTrees({ roads: [road] }, { gapShare: 0.5 });
    expect(withGaps.length).toBeLessThan(t.length);
  });
  it('accept-filter, water en bestaande bomen', () => {
    expect(roadsideTrees({ roads: [road], accept: (x) => x < 0 })).toEqual([]);
    const water = [{ polygon: [[-10, 5], [700, 5], [700, 20], [-10, 20], [-10, 5]] }];
    expect(roadsideTrees({ roads: [road], water }, { gapShare: 0 }).every((tr) => tr.z < 0)).toBe(true);
    const existing = [{ x: 5.5, z: 7.2 }];
    expect(roadsideTrees({ roads: [road], existing }, { gapShare: 0 }).some((tr) => tr.x === 5.5 && tr.z === 7.2)).toBe(false);
  });
  it('alleen hoofdwegen', () => {
    expect(roadsideTrees({ roads: [{ ...road, kind: 'residential' }] })).toEqual([]);
  });
  it('treeRowTrees: om de 8 m', () => {
    expect(treeRowTrees([{ points: [[0, 0], [40, 0]] }]).map((t) => t.x)).toEqual([1, 9, 17, 25, 33]);
  });
});

describe('pastureFences / barrierParts / shrubScatter', () => {
  it('schrikdraad om een weiland, onderbroken waar een weg langs de rand loopt', () => {
    const meadow = { kind: 'meadow', polygon: sq(0, 0, 100) };
    const road = { group: 'road', width: 6, points: [[-10, 0], [110, 0]] };
    const f = pastureFences([meadow], { roads: [road] });
    expect(f.length).toBeGreaterThan(0);
    for (const run of f) for (const [, z] of run.points) expect(z).toBeGreaterThan(3);
    expect(pastureFences([{ kind: 'pitch', polygon: sq(0, 0, 100) }])).toEqual([]);
    expect(pastureFences([{ polygon: sq(0, 0, 30) }])).toEqual([]); // klein gazon
  });
  it('hekdelen: palen + draden; heg als blokken', () => {
    const p = barrierParts([{ type: 'fence', sub: 'wire', points: [[0, 0], [8, 0]] }]);
    expect(p.filter((q) => q.color === 'post')).toHaveLength(3);
    expect(p.filter((q) => q.color === 'tape')).toHaveLength(2);
    const h = barrierParts([{ type: 'hedge', points: [[0, 0], [0, 10]] }]);
    expect(h).toHaveLength(1);
    expect(h[0].sz).toBeCloseTo(10.5);
    expect(h[0].rot).toBeCloseTo(0);
  });
  it('struiken binnen het vlak, deterministisch', () => {
    const s = shrubScatter([sq(0, 0, 30)]);
    expect(s.length).toBeGreaterThan(20);
    for (const q of s) { expect(q.x).toBeGreaterThanOrEqual(-1); expect(q.x).toBeLessThanOrEqual(31); } // rand-struiken hangen ≤ 0,9 m over de rand
    expect(s.some((q) => q.x < 0.5 || q.x > 29.5 || q.z < 0.5 || q.z > 29.5)).toBe(true);
    expect(shrubScatter([sq(0, 0, 30)])).toEqual(s);
  });
});

import { ribbon } from '../src/lib/countryside.js';
describe('ribbon', () => {
  it('twee driehoeken per segment met normaal omhoog', () => {
    const r = ribbon([[0, 0], [10, 0]], -1, 1, 0.5);
    expect(r).toHaveLength(18);
    // kruisproduct van de eerste driehoek: y-component > 0 (normaal omhoog)
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = r;
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    expect(ny).toBeGreaterThan(0);
    void ay; void by; void cy;
    expect(r.filter((_, i) => i % 3 === 1).every((y) => y === 0.5)).toBe(true);
  });
});
