import { describe, it, expect } from 'vitest';
import { createCamera, projectToPixel } from '../src/lib/photoCamera.js';
import { facadePoint, sampleFacade, sampleBilinear, localPxPerM } from '../src/lib/photoProject.js';
import { facadeMetrics, selectTopK, recencyWeight } from '../src/lib/photoSelect.js';
import { createFootprintIndex } from '../src/lib/photoVisibility.js';

// Camera die naar het noorden kijkt (zie photoCamera.test.js): R-rijen x=(1,0,0), y=(0,0,-1), z=(0,1,0) in ENU.
const NORTH = (() => { const th = Math.PI / 2; return [th, 0, 0]; })(); // 90 graden om x
// Gevel ten noorden van de camera: a links (west), b rechts (oost), normaal naar het zuiden (+z), op z = -10.
const facade = { id: 'F', a: [-5, -10], b: [5, -10], len: 10, normal: [0, 1], mid: [0, -10] };

function cam(opts = {}) {
  return createCamera({ rotation: NORTH, position: [0, 2, 0], focal: 0.5, width: 1000, height: 1000, ...opts });
}

describe('rotatie-hulp', () => {
  it('NORTH kijkt naar -z', () => {
    const p = projectToPixel(cam(), [0, 2, -10]);
    expect(p[0]).toBeCloseTo(499.5); expect(p[1]).toBeCloseTo(499.5);
  });
});

describe('facadePoint / sampleFacade', () => {
  it('gevelpunten liggen op a..b', () => {
    expect(facadePoint(facade, 0, 3)).toEqual([-5, 3, -10]);
    expect(facadePoint(facade, 10, 0, 0.5)).toEqual([5, 0, -9.5]);
  });
  it('bilineair', () => {
    const img = { width: 2, height: 2, channels: 3, data: [0, 0, 0, 100, 100, 100, 0, 0, 0, 100, 100, 100] };
    expect(sampleBilinear(img, 0.5, 0.5, [0, 0, 0])[0]).toBeCloseTo(50);
    expect(sampleBilinear(img, 2, 0, [0, 0, 0])).toBeNull();
  });
  it('frontale camera: gevelpixel valt op de verwachte beeldpixel en kleur', () => {
    const c = cam();
    // beeld: rood = x / 4, groen = y / 4
    const W = 1000, H = 1000, data = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; data[i] = x / 4; data[i + 1] = y / 4; }
    const s = sampleFacade({ width: W, height: H, data }, c, facade, { ppm: 10, y0: 0, y1: 6 });
    expect(s.W).toBe(100); expect(s.H).toBe(60);
    // gevelpixel (kolom 50, rij 40) = u 5,05 m, y = 6 - 4,05 = 1,95 m
    const exp = projectToPixel(c, facadePoint(facade, 5.05, 1.95));
    const o = 40 * 100 + 50;
    expect(s.src[o * 2]).toBeCloseTo(exp[0], 1);
    expect(s.src[o * 2 + 1]).toBeCloseTo(exp[1], 1);
    expect(Math.abs(s.rgb[o * 3] - exp[0] / 4)).toBeLessThan(1);
    expect(s.valid[o]).toBe(1);
  });
  it('masker zet pixels op ongeldig', () => {
    const c = cam();
    const W = 100, H = 100, data = new Uint8ClampedArray(W * H * 4).fill(200);
    const mask = { width: 10, height: 10, data: new Uint8Array(100).fill(1) };
    const s = sampleFacade({ width: W, height: H, data }, createCamera({ rotation: NORTH, position: [0, 2, 0], focal: 0.5, width: 100, height: 100 }), facade, { ppm: 2, y0: 0, y1: 4, mask });
    expect(s.valid.reduce((a, b) => a + b, 0)).toBe(0);
  });
  it('px/m frontaal op 10 m: focal 0,5 * 1000 / 10 = 50', () => {
    expect(localPxPerM(cam(), facade, 5, 2)).toBeCloseTo(50, 0);
  });
});

describe('facadeMetrics / selectie', () => {
  it('goede frontale camera is ok met score', () => {
    const m = facadeMetrics(cam(), facade, { y0: 0, y1: 6 });
    expect(m.ok).toBe(true);
    expect(m.angle).toBeCloseTo(0);
    expect(m.score).toBeGreaterThan(40);
  });
  it('te ver, te schuin, achter de gevel of geblokkeerd', () => {
    expect(facadeMetrics(createCamera({ rotation: NORTH, position: [0, 2, 40], focal: 0.5, width: 1000, height: 1000 }), facade).reason).toBe('afstand');
    expect(facadeMetrics(createCamera({ rotation: NORTH, position: [20, 2, -5], focal: 0.5, width: 1000, height: 1000 }), facade).reason).toBe('kijkhoek');
    const idx = createFootprintIndex([{ id: 'X', footprint: [[-8, -7], [8, -7], [8, -5], [-8, -5], [-8, -7]], height: 20 }]);
    expect(facadeMetrics(cam(), facade, { footprintIndex: idx }).reason).toBe('zichtlijn');
  });
  it('recentheid', () => {
    expect(recencyWeight(Date.UTC(2026, 0, 1))).toBeCloseTo(1, 1);
    expect(recencyWeight(Date.UTC(2010, 0, 1))).toBe(0.5);
    expect(recencyWeight(null)).toBe(0.5);
  });
  it('top-K met hoogstens n per sequence, deterministisch', () => {
    const c = [{ id: 'a', sequence: 's', score: 5 }, { id: 'b', sequence: 's', score: 4 }, { id: 'c', sequence: 's', score: 3 }, { id: 'd', sequence: 't', score: 1 }, { id: 'e', sequence: 't', score: 1 }];
    expect(selectTopK(c, { K: 3, perSequence: 2 }).map((x) => x.id)).toEqual(['a', 'b', 'd']);
  });
  it('camera\'s op (bijna) dezelfde plek tellen één keer', () => {
    const c = [{ id: 'a', sequence: 's', score: 5, x: 0, z: 0 }, { id: 'b', sequence: 's', score: 4, x: 0.5, z: 0 }, { id: 'c', sequence: 't', score: 3, x: 3, z: 0 }];
    expect(selectTopK(c, { K: 3 }).map((x) => x.id)).toEqual(['a', 'c']);
  });
});
