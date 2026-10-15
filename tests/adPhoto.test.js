import { describe, it, expect } from 'vitest';
import { placePhoto, pngSize } from '../scripts/ads/photo.mjs';

describe('placePhoto', () => {
  it('dekt het vak altijd volledig en clampt', () => {
    for (const o of [{}, { fx: 0.2, px: 0.9 }, { zoom: 1.5, fy: 0.9, py: 0.1 }]) {
      const p = placePhoto(1024, 1536, 800, 700, o);
      expect(p.left).toBeLessThanOrEqual(0);
      expect(p.top).toBeLessThanOrEqual(0);
      expect(p.left + p.width).toBeGreaterThanOrEqual(800 - 1e-6);
      expect(p.top + p.height).toBeGreaterThanOrEqual(700 - 1e-6);
    }
  });
  it('zet het brandpunt op de gevraagde plek als er ruimte is', () => {
    const p = placePhoto(1672, 941, 2048, 1152, { fx: 0.5, fy: 0.5, px: 0.3, py: 0.5, zoom: 1.5 });
    expect(p.left + 0.5 * p.width).toBeCloseTo(0.3 * 2048, 3);
  });
});
describe('pngSize', () => {
  it('leest de IHDR', () => {
    const b = Buffer.alloc(24); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(1024, 16); b.writeUInt32BE(1536, 20);
    expect(pngSize(b)).toEqual([1024, 1536]);
  });
});
