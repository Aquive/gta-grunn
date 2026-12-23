import { describe, it, expect } from 'vitest';
import { uvDilate, rasterMask } from '../scripts/lib/uvDilate.mjs';

// 8x8 beeld; driehoek in de linkerbovenhoek (v=0 is boven): (0,0) (0.5,0) (0,0.5)
const W = 8, H = 8;
const uv = [0, 0, 0.5, 0, 0, 0.5], index = [0, 1, 2];
const img = () => { const a = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) a.set([200, 100, 50, 255], i * 4); return a; };

describe('uvDilate', () => {
  it('masker ligt boven (v=0 bovenin) en dekt de driehoek', () => {
    const m = rasterMask(W, H, uv, index);
    expect(m[0]).toBe(1);               // linksboven binnen
    expect(m[7 * W + 7]).toBe(0);       // rechtsonder buiten
    expect(m[4 * W + 0]).toBe(0);       // (0.5,4.5) ligt buiten
  });
  it('pixels buiten het masker krijgen de kleur van het eiland, binnen blijft exact gelijk', () => {
    const a = img(); a.fill(0);
    const m = rasterMask(W, H, uv, index);
    for (let i = 0; i < W * H; i++) if (m[i]) a.set([200, 100, 50, 255], i * 4); else a.set([0, 255, 0, 255], i * 4);
    const { data } = uvDilate(a, W, H, uv, index);
    for (let i = 0; i < W * H; i++) {
      expect([...data.slice(i * 4, i * 4 + 4)]).toEqual([200, 100, 50, 255]);
    }
  });
  it('maxDist begrenst de vulling', () => {
    const a = img(); a.fill(7);
    const { data } = uvDilate(a, W, H, uv, index, { maxDist: 1 });
    expect(data[(7 * W + 7) * 4]).toBe(7); // ver weg: ongemoeid
  });
});
