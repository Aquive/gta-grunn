import { describe, it, expect } from 'vitest';
import { terraceSetGeometry, terraceDecorGeometry, styleOf, SET_STYLES, PARASOL_COLORS } from '../src/terraceFurniture.js';

const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const box = (g) => { g.computeBoundingBox(); return g.boundingBox; };

describe('terrasmeubilair', () => {
  it('stijl volgt de zaakkleur, zelfde zaak = zelfde stijl', () => {
    expect(SET_STYLES).toBe(3);
    for (let t = 0; t < 12; t++) expect(styleOf(t)).toBe(t % 3);
    expect(PARASOL_COLORS.length).toBeGreaterThan(3);
  });
  for (let st = 0; st < SET_STYLES; st++) {
    it(`set stijl ${st}: detail, binnen 2,4 m, parasol getint, voet op 0`, () => {
      const g = terraceSetGeometry(st);
      expect(tris(g)).toBeGreaterThan(300);
      expect(tris(g)).toBeLessThan(4000);
      const b = box(g);
      expect(b.min.y).toBeGreaterThanOrEqual(-0.01);
      expect(b.max.y).toBeGreaterThan(2.7);
      expect(Math.max(b.max.x, b.max.z, -b.min.x, -b.min.z)).toBeLessThan(1.6);
      const tint = g.attributes.tint.array;
      expect(tint.some((v) => v === 1)).toBe(true);   // doek
      expect(tint.some((v) => v === 0)).toBe(true);   // vaste delen
      for (const k of ['position', 'normal', 'color', 'tint', 'glow']) expect(g.attributes[k]).toBeTruthy();
    });
  }
  it('stijlen verschillen onderling', () => {
    const t = [0, 1, 2].map((s) => tris(terraceSetGeometry(s)));
    expect(new Set(t).size).toBe(3);
  });
  it('decor: bistro, scherm, plantenbak en heater in één geometrie; heater gloeit', () => {
    const g = terraceDecorGeometry({ bistros: [{ x: 1, z: 2, rot: 0 }], screens: [{ x: 5, z: 2, rot: 0, len: 2.5 }], planters: [{ x: 9, z: 2, rot: 0 }], heaters: [{ x: 12, z: 2 }] }, () => 3);
    expect(tris(g)).toBeGreaterThan(500);
    expect(box(g).min.y).toBeGreaterThanOrEqual(2.99);
    expect(g.attributes.glow.array.some((v) => v === 1)).toBe(true);
    expect(terraceDecorGeometry({}, () => 0)).toBeNull();
    expect(() => terraceDecorGeometry({})).toThrow();
  });
});
