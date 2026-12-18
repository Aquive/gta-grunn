import { describe, it, expect } from 'vitest';
import { tableMix, terraceDiners } from '../src/lib/terraceMix.js';
import { tableware } from '../src/terraceSound.js';
import { setLanterns, terraceLanternPlan, LANTERNS_PER_SET } from '../src/lib/terraceLanterns.js';
import { terraceLanternGeometry } from '../src/terraceLanterns.js';

const seats = (n, x0 = 0) => Array.from({ length: n }, (_, i) => ({ x: x0 + (i % 4) * 1.5, y: 0, z: Math.floor(i / 4) * 1.5 }));
const ear = { x: 3, y: 1.7, z: 2 };
describe('tableMix', () => {
  it('niets zonder tafels in de buurt', () => {
    expect(tableMix(ear, [], 13, () => false)).toBeUndefined();
    expect(tableMix(ear, seats(8, 100), 13, () => false)).toBeUndefined();
  });
  it('stil na middernacht en vroeg in de ochtend, druk rond het diner', () => {
    const s = seats(12);
    expect(tableMix(ear, s, 3, () => false)).toBeUndefined();
    const lunch = tableMix(ear, s, 13, () => false), dinner = tableMix(ear, s, 18.5, () => false);
    expect(dinner.level).toBeGreaterThan(lunch.level);
    expect(dinner.level).toBeGreaterThan(0.1);
  });
  it('achter een gebouw gedempt en zonder geklink', () => {
    const s = seats(12), open = tableMix(ear, s, 18, () => false), wall = tableMix(ear, s, 18, () => true);
    expect(open.muffled).toBe(false); expect(wall.muffled).toBe(true);
    expect(wall.clink).toBe(0); expect(open.clink).toBeGreaterThan(0);
    expect(wall.level).toBeLessThan(open.level);
  });
  it('één gast is geen menigte; veel gasten wel', () => {
    expect(tableMix(ear, seats(1), 18, () => false).level).toBe(0);
    expect(tableMix(ear, seats(12), 18, () => false).level).toBeGreaterThan(0);
  });
  it('terraceDiners: vast patroon, grondhoogte', () => {
    const sets = Array.from({ length: 11 }, (_, i) => ({ x: i * 2, z: 5 }));
    const a = terraceDiners({ sets }, () => 1.5), b = terraceDiners({ sets }, () => 1.5);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(3); expect(a.length).toBeLessThan(11);
    expect(a[0].y).toBe(1.5);
  });
});
describe('tableware', () => {
  const ctx = { createBuffer: (c, n, r) => { const d = new Float32Array(n); return { length: n, sampleRate: r, getChannelData: () => d }; } };
  it('glas en bestek: eindige, niet-stille samples', () => {
    for (const glass of [true, false]) {
      const b = tableware(ctx, glass), d = b.getChannelData(0);
      expect(d.every(Number.isFinite)).toBe(true);
      expect(d.some((v) => Math.abs(v) > 0.01)).toBe(true);
    }
  });
});
describe('terraslantaarns', () => {
  it('12 per set rond de parasol, 5 tinten, verspringend per set', () => {
    const l0 = setLanterns({ x: 10, z: 20, rot: 0 }, 0), l1 = setLanterns({ x: 10, z: 20, rot: 0 }, 1);
    expect(l0).toHaveLength(LANTERNS_PER_SET);
    expect(new Set(l0.map((l) => l.tone)).size).toBe(5);
    for (const l of l0) { expect(Math.hypot(l.x - 10, l.z - 20)).toBeCloseTo(1.12, 5); expect(l.y).toBeGreaterThan(2); expect(l.y).toBeLessThan(2.4); }
    expect(l1[0].x).not.toBeCloseTo(l0[0].x, 3);
  });
  it('geometrie = één mesh met glow en vertexkleur', () => {
    expect(terraceLanternGeometry({ sets: [] }, () => 0)).toBeNull();
    const g = terraceLanternGeometry({ sets: [{ x: 0, z: 0, rot: 0 }, { x: 5, z: 0, rot: 1 }] }, () => 1);
    expect(terraceLanternPlan({ sets: [{ x: 0, z: 0, rot: 0 }] })).toHaveLength(12);
    expect(g.attributes.glow.array.some((v) => v === 1)).toBe(true);
    expect(g.attributes.glow.array.some((v) => v === 0)).toBe(true);
    g.computeBoundingBox(); expect(g.boundingBox.min.y).toBeGreaterThan(1);
  });
});
