import { describe, it, expect } from 'vitest';
import { LAMP_GEOMETRIES, BENCH_GEOMETRIES, binGeometry, benchVariant } from '../src/lib/furnitureModels.js';

const tris = (g) => g.attributes.position.count / 3;
const bbox = (g) => { g.computeBoundingBox(); return g.boundingBox; };

describe('furnitureModels', () => {
  it('lantaarns: hoogte, arm en driehoekenbudget per stijl', () => {
    const want = { classic: [4.3, 4.8, 0], modern: [5.8, 6.3, 1.0], highway: [8.8, 9.4, 2.0] };
    for (const [n, build] of Object.entries(LAMP_GEOMETRIES)) {
      const g = build(), b = bbox(g), [lo, hi, reach] = want[n];
      expect(b.min.y).toBeGreaterThanOrEqual(-0.001);
      expect(b.max.y).toBeGreaterThan(lo);
      expect(b.max.y).toBeLessThan(hi);
      expect(b.max.x).toBeGreaterThanOrEqual(reach);
      expect(tris(g)).toBeLessThan(700);
      expect(g.attributes.color).toBeDefined();
    }
  });
  it('lantaarns hebben een gloeiend deel (vertexkleur r=1) en een niet-gloeiende mast', () => {
    for (const build of Object.values(LAMP_GEOMETRIES)) {
      const c = build().attributes.color;
      let glow = 0, body = 0;
      for (let i = 0; i < c.count; i++) (c.getX(i) >= 0.99 ? glow++ : body++);
      expect(glow).toBeGreaterThan(0);
      expect(body).toBeGreaterThan(glow);
    }
  });
  it('banken zijn ~1,8 m breed en laag; prullenbak ~1,15 m', () => {
    for (const build of Object.values(BENCH_GEOMETRIES)) {
      const g = build(), b = bbox(g);
      expect(b.max.x - b.min.x).toBeGreaterThan(1.7);
      expect(b.max.x - b.min.x).toBeLessThan(2.0);
      expect(b.max.y).toBeLessThan(1.05);
      expect(tris(g)).toBeLessThan(900);
    }
    const b = bbox(binGeometry());
    expect(b.max.y).toBeGreaterThan(1.0);
    expect(b.max.y).toBeLessThan(1.3);
  });
  it('bankvariant is deterministisch en kent alle varianten', () => {
    expect(benchVariant(10, 5)).toBe(benchVariant(10, 5));
    const seen = new Set(Array.from({ length: 200 }, (_, i) => benchVariant(i * 3.7, i * 1.3, true)));
    expect([...seen].sort()).toEqual(Object.keys(BENCH_GEOMETRIES).sort());
    // buiten pleinen nooit een rugloze blokbank
    expect(Array.from({ length: 200 }, (_, i) => benchVariant(i * 3.7, i * 1.3, false)).includes('concrete')).toBe(false);
    expect(benchVariant(5, 5, false, true)).not.toBe('perforated');
    const n = Array.from({ length: 400 }, (_, i) => benchVariant(i * 3.7, i * 1.3)).filter((v) => v === 'perforated').length;
    expect(n).toBeGreaterThan(250); // standaardbank is de meerderheid
  });
  it('banken met rugleuning (alles behalve de blokbank) hebben latten op -z hoger dan de zitting', () => {
    for (const n of ['classic', 'modern']) {
      const pos = BENCH_GEOMETRIES[n]().attributes.position;
      let backHigh = false;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0.7 && pos.getZ(i) < -0.15) backHigh = true;
      expect(backHigh).toBe(true);
    }
  });
});
