import { describe, expect, it } from 'vitest';
import { contentGate, contentMetrics } from '../src/lib/photoContent.js';

const image = (w, h, pixel) => {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.set(pixel(x, y), (y * w + x) * 4);
  return out;
};

describe('inhoudspoort fotogevels', () => {
  it('weigert een vrijwel egaal bouwpaneel', () => {
    const rgba = image(96, 64, (x, y) => [110 + ((x + y) % 3), 125, 130, 255]);
    expect(contentGate(contentMetrics(rgba, 96, 64)).ok).toBe(false);
  });

  it('accepteert verspreid geveldetail', () => {
    const rgba = image(96, 64, (x, y) => {
      const mortar = x % 12 < 2 || y % 8 < 2;
      const window = x % 32 > 18 && y % 28 > 10;
      return window ? [35, 55, 75, 255] : mortar ? [205, 190, 165, 255] : [145 + (x * 7 + y * 3) % 45, 75, 45, 255];
    });
    expect(contentGate(contentMetrics(rgba, 96, 64)).ok).toBe(true);
  });

  it('weigert een extreem donker vlak', () => {
    const rgba = image(96, 64, (x, y) => [10 + (x + y) % 10, 12, 14, 255]);
    expect(contentGate(contentMetrics(rgba, 96, 64)).reason).toBe('inhoud-donker');
  });

  it('weigert een groot grijs bouwpaneel met wat voorgronddetail', () => {
    const rgba = image(96, 64, (x, y) => y < 44
      ? [110 + (x % 7), 125 + (x % 5), 130 + (x % 3), 255]
      : [30 + (x * 13 + y * 7) % 100, 65, 45, 255]);
    expect(contentGate(contentMetrics(rgba, 96, 64)).ok).toBe(false);
  });
});
