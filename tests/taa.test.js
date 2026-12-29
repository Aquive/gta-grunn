import { describe, it, expect } from 'vitest';
import { parseAaParam, applyAa, halton, taaJitter, jitterProjection, taaAgeK, taaBlend, TAA_TUNING, TAA_JITTER_N } from '../src/lib/taa.js';
import { POST_LEVELS } from '../src/lib/post.js';

describe('parseAaParam / applyAa', () => {
  it('leest taa en msaa, rest null', () => {
    expect(parseAaParam('taa')).toBe('taa'); expect(parseAaParam(' TAA ')).toBe('taa'); expect(parseAaParam('msaa')).toBe('msaa');
    expect(parseAaParam(null)).toBe(null); expect(parseAaParam('1')).toBe(null);
  });
  it('taa zet MSAA uit en laat de rest staan; geen post blijft geen post', () => {
    const c = applyAa(POST_LEVELS.hoog, 'taa');
    expect(c).toMatchObject({ ao: true, bloom: true, cas: true, taa: true, msaa: 0 });
    expect(POST_LEVELS.hoog.msaa).toBe(4); // niet gemuteerd
    expect(applyAa(POST_LEVELS.hoog, null)).toMatchObject({ taa: false, msaa: 4 });
    expect(applyAa(null, 'taa')).toBe(null);
  });
});

describe('jitter', () => {
  it('halton: bekende waarden', () => {
    expect(halton(1, 2)).toBe(0.5); expect(halton(2, 2)).toBe(0.25); expect(halton(3, 2)).toBe(0.75);
    expect(halton(1, 3)).toBeCloseTo(1 / 3); expect(halton(2, 3)).toBeCloseTo(2 / 3); expect(halton(3, 3)).toBeCloseTo(1 / 9);
  });
  it('16 standen binnen ±0,5 px, gemiddeld rond 0, herhaalt', () => {
    let sx = 0, sy = 0; const seen = new Set();
    for (let i = 0; i < TAA_JITTER_N; i++) {
      const j = taaJitter(i); expect(Math.abs(j.x)).toBeLessThan(0.5); expect(Math.abs(j.y)).toBeLessThan(0.5);
      sx += j.x; sy += j.y; seen.add(`${j.x.toFixed(4)},${j.y.toFixed(4)}`);
    }
    expect(seen.size).toBe(TAA_JITTER_N);
    expect(Math.abs(sx / TAA_JITTER_N)).toBeLessThan(0.05); expect(Math.abs(sy / TAA_JITTER_N)).toBeLessThan(0.08);
    expect(taaJitter(TAA_JITTER_N + 3)).toEqual(taaJitter(3)); expect(taaJitter(-1)).toEqual(taaJitter(TAA_JITTER_N - 1));
  });
  it('jitterProjection schuift een punt precies jx/jy pixels op het scherm', () => {
    // three-perspectief (kolom-major), fov 60, aspect 2, near 1, far 100
    const f = 1 / Math.tan(Math.PI / 6), a = 2, n = 1, fa = 100;
    const e = [f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, -(fa + n) / (fa - n), -1, 0, 0, -2 * fa * n / (fa - n), 0];
    const ndc = (m, p) => { const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [x / w, y / w]; };
    const P = [3, -2, -20], W = 1280, H = 720, b = ndc(e, P);
    const was = jitterProjection(e, 0.25, -0.4, W, H), j = ndc(e, P);
    expect((j[0] - b[0]) * W / 2).toBeCloseTo(0.25, 6); expect((j[1] - b[1]) * H / 2).toBeCloseTo(-0.4, 6);
    e[8] = was[0]; e[9] = was[1]; expect(ndc(e, P)[0]).toBeCloseTo(b[0], 9);
  });
});

describe('menggewicht', () => {
  it('opbouw na een reset: 1, 1/2, 1/3 … dan 0', () => {
    expect(taaAgeK(0)).toBe(1); expect(taaAgeK(1)).toBe(0.5); expect(taaAgeK(TAA_TUNING.settle)).toBe(0);
  });
  it('stilstand ≈ kMin, snel ≈ kMax, ver buiten de buurt zwaarder, nooit boven 1', () => {
    expect(taaBlend(0, 1, 0)).toBeCloseTo(TAA_TUNING.kMin);
    expect(taaBlend(50, 1, 0)).toBeCloseTo(TAA_TUNING.kMax);
    expect(taaBlend(0, 1, 3)).toBeCloseTo(TAA_TUNING.kMin * TAA_TUNING.clipBoost);
    expect(taaBlend(0, 0.2, 0)).toBeLessThan(taaBlend(0, 1, 0));
    expect(taaBlend(0, 1, 0, 0)).toBe(1);
    for (const s of [0, 3, 99]) for (const o of [0, 1, 5]) expect(taaBlend(s, 1, o)).toBeLessThanOrEqual(1);
  });
});
