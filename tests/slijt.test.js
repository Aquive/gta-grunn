import { describe, it, expect } from 'vitest';
import { slStreakRaw, SL_STREAK_MEAN, slWallFactor, slBrickFactor, brickIdChannel, BRICK_B_MIN, SLIJT_GLSL, SL_FOOT } from '../src/lib/slijt.js';

describe('slijt (procedurele slijtage, naar Volta)', () => {
  it('strepen zijn gemiddeld neutraal over een ander stuk gevel', () => {
    let s = 0, n = 0;
    for (let i = 0; i < 300; i++) for (let j = 0; j < 300; j++) { s += slStreakRaw(1000 + i * 0.93, 40 + j * 7.1); n++; }
    expect(Math.abs(s / n - SL_STREAK_MEAN)).toBeLessThan(0.02);
  });
  it('muur boven de voet en zonder lijst: gemiddelde helderheid verschuift < 1 %', () => {
    let s = 0, n = 0;
    for (let i = 0; i < 160; i++) for (let j = 0; j < 80; j++) { s += slWallFactor(-500 + i * 0.21, 1.5 + j * 0.15); n++; }
    expect(Math.abs(s / n - 1)).toBeLessThan(0.01);
  });
  it('voet donkerder dan de muur erboven, roet direct onder de lijst', () => {
    const avg = (f) => { let s = 0; for (let i = 0; i < 400; i++) s += f(i * 0.07); return s / 400; };
    expect(avg((x) => slWallFactor(x, 0.05))).toBeLessThan(avg((x) => slWallFactor(x, SL_FOOT + 1)) - 0.08);
    expect(avg((x) => slWallFactor(x, 6, 0.05))).toBeLessThan(avg((x) => slWallFactor(x, 6)) - 0.08);
    expect(avg((x) => slWallFactor(x, 6, 3))).toBeCloseTo(avg((x) => slWallFactor(x, 6)), 3);
  });
  it('tint per steen: gemiddeld neutraal per kanaal', () => {
    const m = [0, 0, 0], N = 12;
    for (let k = 0; k < N; k++) slBrickFactor((k + 0.5) / N).forEach((v, c) => { m[c] += v / N; });
    for (const v of m) expect(Math.abs(v - 1)).toBeLessThan(0.025);
    let u = [0, 0, 0];
    for (let k = 0; k < 4096; k++) slBrickFactor((k + 0.5) / 4096).forEach((v, c) => { u[c] += v / 4096; });
    for (const v of u) expect(Math.abs(v - 1)).toBeLessThan(0.006);
  });
  it('brickIdChannel: voeg = 0, elke steen één waarde, buren verschillend', () => {
    const w = 64, h = 32, rgba = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 8), xo = (x + (row % 2) * 8) % w;
      const joint = y % 8 === 0 || xo % 16 === 0;
      rgba.set(joint ? [220, 215, 205, 255] : [150, 60, 40, 255], (y * w + x) * 4);
    }
    const b = brickIdChannel(rgba, w, h, { mortarShare: 0.15, minArea: 5 });
    expect(b[0]).toBe(0);
    const v1 = b[3 * w + 3], v2 = b[3 * w + 5];
    expect(v1).toBeGreaterThanOrEqual(BRICK_B_MIN);
    expect(v1).toBe(v2); // zelfde steen
    expect(b[3 * w + 19]).not.toBe(v1); // buursteen rechts
    expect(b[11 * w + 3]).not.toBe(v1); // steen eronder
  });
  it('GLSL bevat de functies', () => {
    for (const f of ['slWall', 'slBrick', 'slRoof', 'slNoise']) expect(SLIJT_GLSL).toContain(`${f}(`);
  });
});
