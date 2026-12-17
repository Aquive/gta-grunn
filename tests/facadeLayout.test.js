import { describe, it, expect } from 'vitest';
import { wallPlanes, layoutPlane, CORNICE_HEIGHT, GROUND_HEIGHT, G_SIDE, G_BLANK, createFootprintIndex, insideOther } from '../src/lib/facadeLayout.js';

/** Rechthoekige muur van (ax,az) naar (bx,bz), hoogte h, als 2 driehoeken (9 getallen per driehoek). */
function quad([ax, az], [bx, bz], h, y0 = 0) {
  return [ax, y0, az, bx, y0, bz, bx, h, bz, ax, y0, az, bx, h, bz, ax, h, az];
}
/** Gevel met puntgevel: rechthoek tot goot `eave` + driehoek tot nok `ridge` in het midden. */
function gabled([ax, az], [bx, bz], eave, ridge) {
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  return [...quad([ax, az], [bx, bz], eave), ax, eave, az, bx, eave, bz, mx, ridge, mz];
}

describe('wallPlanes', () => {
  it('kleine normaalruis op grote afstand van de oorsprong knipt de gevel niet (Hoppe, Grote Markt 38)', () => {
    // dezelfde 4,8 m brede gevel op x ≈ 107, z ≈ 123 als drie driehoeken met 0,5° verschillende normalen (dakrand)
    const wall = (x0, x1, z0, z1, y1) => [x0, 0, z0, x1, 0, z1, x1, y1, z1, x0, 0, z0, x1, y1, z1, x0, y1, z0];
    const t = [...wall(104.6, 106.0, 123.4, 123.35, 11.3), ...wall(106.0, 107.2, 123.35, 123.27, 13.1), ...wall(107.2, 109.4, 123.27, 123.1, 9.7)];
    const { planes } = wallPlanes(new Float32Array(t));
    expect(planes.length).toBe(1);
    expect(planes[0].len).toBeGreaterThan(4.7);
  });
  it('groepeert driehoeken per vlak en meet lengte, goot en top', () => {
    // doos 8 × 12 m: vier muren
    const t = [...gabled([0, 0], [8, 0], 9, 13), ...quad([8, 0], [8, 12], 9), ...quad([8, 12], [0, 12], 9), ...quad([0, 12], [0, 0], 9)];
    const { tri, planes } = wallPlanes(new Float32Array(t));
    expect(planes).toHaveLength(4);
    expect(tri).toHaveLength(t.length / 9);
    const front = planes[tri[0]];
    expect(front.len).toBeCloseTo(8);
    expect(front.eave).toBeCloseTo(9);
    expect(front.top).toBeCloseTo(13);
    expect(planes[tri[3]].len).toBeCloseTo(12); // zijmuur
    // alle driehoeken van de puntgevel in hetzelfde vlak
    expect(tri[2]).toBe(tri[0]);
  });
  it('u loopt vanaf het begin van het vlak (0 … len)', () => {
    const { planes } = wallPlanes(new Float32Array(quad([10, 5], [16, 5], 6)));
    const p = planes[0];
    const us = [[10, 5], [16, 5]].map(([x, z]) => x * p.dx + z * p.dz - p.u0);
    expect(Math.min(...us)).toBeCloseTo(0);
    expect(Math.max(...us)).toBeCloseTo(6);
  });
  it('evenwijdige muren op verschillende afstand zijn verschillende vlakken', () => {
    const { planes } = wallPlanes(new Float32Array([...quad([0, 0], [5, 0], 6), ...quad([5, 2], [10, 2], 6)]));
    expect(planes).toHaveLength(2);
  });
});

describe('layoutPlane', () => {
  const plane = (len, eave) => ({ len, eave, top: eave });
  it('geheel aantal raamassen dat precies op de gevel past', () => {
    const l = layoutPlane(plane(9.6, 11.5), { style: 'S03', gType: 0, id: 'a' });
    expect(l.nBays).toBe(3);
    expect(l.bayW).toBeCloseTo(3.2);
  });
  it('smalle strook (< 1,6 m) krijgt geen ramen', () => {
    expect(layoutPlane(plane(1.2, 9), { style: 'S04', gType: 0, id: 'a' }).nBays).toBe(0);
  });
  it('verdiepingen vullen goot − lijst − begane grond exact; laaghoogte ±8 % per pand', () => {
    for (let i = 0; i < 50; i++) {
      const l = layoutPlane(plane(9, 12), { style: 'S03', gType: 0, id: `p${i}` });
      const upper = 12 - CORNICE_HEIGHT.S03 - l.gH;
      expect(l.floors).toBeGreaterThan(0);
      expect(l.fH * l.floors).toBeCloseTo(upper);
      expect(l.fH).toBeGreaterThan(3.6 * 0.75);
      expect(l.fH).toBeLessThan(3.6 * 1.3);
    }
  });
  it('begane grond: winkelpui minstens 3,8 m, woning de stijlhoogte, lage panden houden ruimte voor de lijst', () => {
    expect(layoutPlane(plane(9, 12), { style: 'S07', gType: 2, id: 'a' }).gH).toBeGreaterThanOrEqual(3.8 * 0.92);
    expect(layoutPlane(plane(9, 12), { style: 'S03', gType: 0, id: 'a' }).gH).toBeCloseTo(GROUND_HEIGHT.S03, 0);
    const low = layoutPlane(plane(9, 3.2), { style: 'S03', gType: 0, id: 'a' });
    expect(low.gH).toBeLessThanOrEqual(3.2 - CORNICE_HEIGHT.S03 + 1e-6);
    expect(low.floors).toBe(0);
  });
  it('deur: symmetrische historische gevel met oneven assen in het midden, anders deterministisch per id', () => {
    expect(layoutPlane(plane(16, 12), { style: 'S03', gType: 0, id: 'a' }).doorBay).toBe(2);
    const a = layoutPlane(plane(12, 12), { style: 'S08', gType: 2, id: 'x1' });
    expect(a.doorBay).toBe(layoutPlane(plane(12, 12), { style: 'S08', gType: 2, id: 'x1' }).doorBay);
    expect(a.doorBay).toBeGreaterThanOrEqual(0);
    expect(a.doorBay).toBeLessThan(a.nBays);
  });
  it('raamas-afwijking: S01 onregelmatiger dan S03', () => {
    let s1 = 0, s3 = 0;
    for (let i = 0; i < 100; i++) {
      s1 = Math.max(s1, Math.abs(layoutPlane(plane(9, 9), { style: 'S01', gType: 0, id: `q${i}` }).shift));
      s3 = Math.max(s3, Math.abs(layoutPlane(plane(9, 9), { style: 'S03', gType: 0, id: `q${i}` }).shift));
    }
    expect(s1).toBeGreaterThan(s3);
    expect(s3).toBeLessThanOrEqual(0.03);
  });
  it('zij- en blinde gevels', () => {
    expect(G_SIDE).toBe(6);
    expect(G_BLANK).toBe(7);
  });
});

describe('insideOther (blinde zijmuur naast een buurpand)', () => {
  it('punt in een ander footprint telt, eigen footprint niet', () => {
    const a = { id: 'a', footprint: [[0, 0], [5, 0], [5, 5], [0, 5], [0, 0]] };
    const b = { id: 'b', footprint: [[5, 0], [10, 0], [10, 5], [5, 5], [5, 0]] };
    const idx = createFootprintIndex([a, b]);
    expect(insideOther(idx, a, [5.5, 2])).toBe(true);
    expect(insideOther(idx, a, [2, 2])).toBe(false);
    expect(insideOther(idx, a, [-1, 2])).toBe(false);
  });
});
