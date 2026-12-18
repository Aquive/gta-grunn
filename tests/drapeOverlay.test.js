import { describe, expect, it } from 'vitest';
import { drapeOverlay, clip, side } from '../src/lib/drapeOverlay.js';

const S = 32767;
describe('drapeOverlay (leuven.site)', () => {
  it('knipt een overlaydriehoek op de terreinvlakken en neemt hun hoogte over', () => {
    // terrein: vierkant 0..1000 (gepakt) in twee driehoeken, hoogte y = x/1000 * S (dus 1 m bij x = 1000)
    const bp = new Int16Array([0, 0, 0, 0, 1000, S, 0, 0, 1000, S, 1000, 0, 0, 0, 1000, 0]);
    const ba = new Uint8Array(16);
    const bi = new Uint16Array([0, 2, 1, 0, 3, 2]);
    // overlay: één driehoek over de diagonaal
    const op = new Float32Array([100, 0, 100, 0, 900, 0, 100, 0, 500, 0, 900, 0]);
    const oa = new Uint8Array(12);
    const oi = new Uint16Array([0, 1, 2]);
    const r = drapeOverlay({ bp, ba, bi, op, oa, oi });
    expect(r.qi.length / 3).toBeGreaterThanOrEqual(2); // over de diagonaal gesplitst
    for (let i = 0; i < r.qp.length; i += 4) {
      const x = r.qp[i], y = r.qp[i + 1];
      expect(y).toBeCloseTo((x * S) / 1000, 4); // terreinhoogte S/1000 per gepakte eenheid x
    }
  });
  it('slaat kademuren (materiaal ≠ 0/20) over en geeft dan niets', () => {
    const bp = new Int16Array([0, 0, 0, 0, 1000, 0, 0, 0, 0, 0, 1000, 0]);
    const ba = new Uint8Array(12).fill(7);
    const r = drapeOverlay({ bp, ba, bi: new Uint16Array([0, 2, 1]), op: new Float32Array([10, 0, 10, 0, 20, 0, 10, 0, 10, 0, 20, 0]), oa: new Uint8Array(12), oi: new Uint16Array([0, 1, 2]) });
    expect(r).toBeUndefined();
  });
  it('clip houdt de linkerkant van een rand', () => {
    const tri = [{ x: 0, z: 0, along: 0, across: 0 }, { x: 10, z: 0, along: 0, across: 0 }, { x: 0, z: 10, along: 0, across: 0 }];
    const out = clip(tri, { x: 5, z: -1 }, { x: 5, z: 11 });
    expect(out.every((p) => side({ x: 5, z: -1 }, { x: 5, z: 11 }, p) >= -1e-9)).toBe(true);
  });
});
