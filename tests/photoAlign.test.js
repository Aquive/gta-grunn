import { describe, it, expect } from 'vitest';
import { axisScore, ncc, bestShift, gradMag, downsample, toGray } from '../src/lib/photoAlign.js';

function grid(W, H, fn) { const g = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y * W + x] = fn(x, y); return g; }
const windows = (x, y) => ((x % 16 < 8) && (y % 20 < 10) ? 200 : 60); // rechthoekig raampatroon

describe('axisScore', () => {
  it('rechthoekig patroon scoort hoger dan een gedraaid patroon', () => {
    const W = 96, H = 96;
    const straight = axisScore(grid(W, H, windows), W, H);
    const c = Math.cos(0.3), s = Math.sin(0.3);
    const rotated = axisScore(grid(W, H, (x, y) => windows(Math.round(Math.abs(c * x - s * y + 50)), Math.round(Math.abs(s * x + c * y)))), W, H);
    expect(straight).toBeGreaterThan(0.6);
    expect(rotated).toBeLessThan(straight - 0.2);
  });
  it('vlak beeld geeft 0', () => {
    expect(axisScore(new Float32Array(100).fill(5), 10, 10)).toBe(0);
  });
});

describe('ncc / bestShift', () => {
  it('vindt een bekende verschuiving', () => {
    const W = 64, H = 64;
    const f = (x, y) => Math.sin(x * 0.7) * 50 + Math.cos(y * 0.45) * 40 + ((x * 7 + y * 13) % 17);
    const a = grid(W, H, f), b = grid(W, H, (x, y) => f(x - 3, y + 2));
    const v = new Uint8Array(W * H).fill(1);
    const s = bestShift(a, v, b, v, W, H, 4);
    expect([s.dx, s.dy]).toEqual([3, -2]);
    expect(s.r).toBeCloseTo(1, 3);
    expect(s.margin).toBeGreaterThan(0);
  });
  it('te weinig overlap geeft r = -1', () => {
    const v = new Uint8Array(100);
    expect(ncc(new Float32Array(100), v, new Float32Array(100), v, 10, 10).r).toBe(-1);
  });
});

describe('hulpfuncties', () => {
  it('toGray, downsample en gradMag', () => {
    expect(toGray(new Uint8Array([255, 255, 255]), 1)[0]).toBeCloseTo(255);
    const d = downsample(new Float32Array([1, 3, 5, 7, 1, 3, 5, 7]), 4, 2);
    expect(Array.from(d.g)).toEqual([2, 6]);
    const gm = gradMag(grid(5, 5, (x) => x * 10), 5, 5);
    expect(gm[2 * 5 + 2]).toBeCloseTo(20);
  });
});

import { boundaryScore } from '../src/lib/photoAlign.js';
describe('boundaryScore', () => {
  it('hoger als de pandgrens op de beeldrand valt dan verschoven', () => {
    const W = 40, H = 30;
    // pand (helder) van x 0..39, buurpand (donker) erbuiten; rand bij x = 1 vs. verschoven naar x = 6
    const at = (edge) => grid(W, H, (x, y) => (x < edge ? 40 : 160) + (y < 2 ? 0 : 30));
    expect(boundaryScore(at(1), W, H)).toBeGreaterThan(boundaryScore(at(6), W, H));
    expect(boundaryScore(new Float32Array(W * H), W, H)).toBe(0);
  });
});
