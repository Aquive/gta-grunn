import { describe, it, expect } from 'vitest';
import { photoFacadeBase, photoGeometry } from '../src/photofacades.js';

describe('photoGeometry', () => {
  it('één quad per gevel, 8 cm voor de muur, uv-hoeken uit de index', () => {
    const g = photoGeometry([{ a: [0, 0], b: [10, 0], normal: [0, -1], y0: 0, top: 8, uv: [0.1, 0.2, 0.3, 0.4] }]);
    const p = g.attributes.position.array, uv = g.attributes.uv.array;
    expect(p.length).toBe(18);
    expect(p[2]).toBeCloseTo(-0.08);
    expect([p[3], p[4]]).toEqual([10, 0]);
    expect(p[7]).toBe(8);
    expect(Array.from(uv.slice(0, 6)).map((v) => +v.toFixed(3))).toEqual([0.1, 0.2, 0.3, 0.2, 0.3, 0.4]);
    expect(g.attributes.normal.array[2]).toBe(-1);
  });
});

describe('photoFacadeBase', () => {
  it('laadt een benoemde reviewset en weigert padinjectie', () => {
    expect(photoFacadeBase('?photoSet=gebouwen-test-2')).toBe('photo-facades/sets/gebouwen-test-2/');
    expect(photoFacadeBase('?photoSet=../../x')).toBe('photo-facades/');
  });
});
