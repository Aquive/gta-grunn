import { describe, it, expect } from 'vitest';
import { solveHomography, applyH, rectify, estimateFacadeCorners } from '../src/lib/homography.js';

describe('solveHomography', () => {
  it('identiteit', () => {
    const sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const H = solveHomography(sq, sq);
    expect(applyH(H, 3, 7)[0]).toBeCloseTo(3);
    expect(applyH(H, 3, 7)[1]).toBeCloseTo(7);
  });
  it('perspectief: hoeken landen op doel, midden binnen', () => {
    const src = [[0, 0], [100, 0], [100, 100], [0, 100]];
    const dst = [[10, 5], [90, 15], [80, 95], [20, 80]];
    const H = solveHomography(src, dst);
    src.forEach((p, i) => { const q = applyH(H, ...p); expect(q[0]).toBeCloseTo(dst[i][0]); expect(q[1]).toBeCloseTo(dst[i][1]); });
  });
  it('geeft null bij gedegenereerde punten', () => {
    expect(solveHomography([[0, 0], [1, 1], [2, 2], [3, 3]], [[0, 0], [1, 0], [1, 1], [0, 1]])).toBeNull();
  });
});

describe('rectify', () => {
  it('haalt een schuine quad met kleurvlakken terug naar een frontaal beeld', () => {
    // 40x40 beeld: linkerhelft rood, rechterhelft groen binnen quad (10,10)-(30,10)-(30,30)-(10,30)
    const W = 40, img = { width: W, height: W, data: new Uint8ClampedArray(W * W * 4) };
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; img.data[o] = x < 20 ? 255 : 0; img.data[o + 1] = x < 20 ? 0 : 255; img.data[o + 3] = 255; }
    const out = rectify(img, [[10, 10], [30, 10], [30, 30], [10, 30]], 20, 20);
    const px = (x, y) => out.data[(y * 20 + x) * 4];
    expect(px(2, 10)).toBeGreaterThan(200);
    expect(px(17, 10)).toBeLessThan(50);
    expect(out.data[3]).toBe(255);
  });
  it('maakt pixels buiten het bronbeeld transparant', () => {
    const img = { width: 4, height: 4, data: new Uint8ClampedArray(64).fill(255) };
    const out = rectify(img, [[-10, -10], [20, -10], [20, 20], [-10, 20]], 4, 4);
    expect(out.data[3]).toBe(0);
  });
});

describe('estimateFacadeCorners', () => {
  it('frontale gevel: links boven/onder staat links van het midden en boven de horizon', () => {
    // camera op (0,20) kijkt naar noord (heading 0), gevel op z=0 van x=-5..5, 10 m hoog
    const q = estimateFacadeCorners({ x: 0, z: 20, h: 2, heading: 0 }, { a: [5, 0], b: [-5, 0], height: 10 }, 1000, 800, 70);
    const [tl, tr, br, bl] = q;
    expect(tl[0]).toBeLessThan(500); expect(tr[0]).toBeGreaterThan(500);
    expect(tl[1]).toBeLessThan(400); expect(bl[1]).toBeGreaterThan(400);
    expect(tl[0]).toBeCloseTo(bl[0]); // verticalen blijven verticaal
    expect((500 - tl[0])).toBeCloseTo(tr[0] - 500);
  });
  it('null als de gevel achter de camera ligt', () => {
    expect(estimateFacadeCorners({ x: 0, z: 20, h: 2, heading: 180 }, { a: [5, 0], b: [-5, 0], height: 10 }, 1000, 800)).toBeNull();
  });
});
