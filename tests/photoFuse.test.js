import { describe, it, expect } from 'vitest';
import { weightedMedianIndex, harmonize, fuseLayers, whiteBalance } from '../src/lib/photoFuse.js';
import { rowCoverage, qualityGate, GATE } from '../src/lib/photoQuality.js';

const layer = (n, rgb, valid = 1, weight = 1) => ({ rgb: new Uint8ClampedArray(n * 3).map((_, i) => rgb[i % 3]), valid: new Uint8Array(n).fill(valid), weight });

describe('gewogen mediaan', () => {
  it('kiest het middelste element naar gewicht', () => {
    expect(weightedMedianIndex([10, 20, 30], [1, 1, 1])).toBe(1);
    expect(weightedMedianIndex([10, 20, 30], [5, 1, 1])).toBe(0);
    expect(weightedMedianIndex([10, 20, 30], [0, 0, 0])).toBe(-1);
    expect(weightedMedianIndex([5, 5], [1, 1])).toBe(0);
  });
  it('voorbijganger in één van drie beelden verdwijnt', () => {
    const n = 4;
    const a = layer(n, [100, 100, 100]), b = layer(n, [104, 104, 104]), c = layer(n, [10, 10, 200]);
    const f = fuseLayers([a, b, c], n);
    expect(f.rgb[0]).toBeGreaterThanOrEqual(100);
    expect(f.count[0]).toBe(3);
  });
  it('gemaskerde pixel telt niet mee (gewicht 0)', () => {
    const n = 1;
    const a = layer(n, [50, 50, 50]), b = layer(n, [200, 200, 200]);
    a.wmap = new Float32Array([0]);
    const f = fuseLayers([a, b], n);
    expect(f.rgb[0]).toBe(200); expect(f.count[0]).toBe(1);
    const none = fuseLayers([{ ...a, valid: new Uint8Array(1) }], n);
    expect(none.count[0]).toBe(0);
  });
});

describe('harmonisatie en witbalans', () => {
  it('trekt een donkerdere laag naar de referentie', () => {
    const n = 400;
    const ref = { rgb: new Uint8ClampedArray(n * 3).map((_, i) => 100 + (Math.floor(i / 3) % 20) * 5), valid: new Uint8Array(n).fill(1) };
    const dark = { rgb: new Uint8ClampedArray(n * 3).map((_, i) => 50 + (Math.floor(i / 3) % 20) * 2.5), valid: new Uint8Array(n).fill(1) };
    const p = harmonize([ref, dark], 0, n);
    expect(p[0].gain).toEqual([1, 1, 1]);
    expect(p[1].gain[0]).toBeCloseTo(1.6, 1); // geknepen (zou 2 zijn)
    expect(Math.abs(dark.rgb[30] - ref.rgb[30])).toBeLessThan(10);
  });
  it('witbalans haalt een blauwzweem deels weg, ongedekte pixels blijven', () => {
    const n = 100;
    const rgb = new Uint8ClampedArray(n * 3).map((_, i) => (i % 3 === 2 ? 220 : 200));
    const count = new Uint8Array(n).fill(1); count[0] = 0;
    const k = whiteBalance(rgb, count, n, 1);
    expect(k[0]).toBeCloseTo(1.1, 2); expect(k[2]).toBe(1);
    expect(rgb[0]).toBe(200); expect(rgb[3]).toBe(220);
  });
});

describe('kwaliteitspoort', () => {
  const rowsOf = (H, fn) => Float32Array.from({ length: H }, (_, r) => fn(r));
  const base = { y0: 0, y1: 10, pxPerM: 40, axis: 0.3, consistency: 0.5 };
  it('rowCoverage', () => {
    expect(Array.from(rowCoverage(new Uint8Array([1, 0, 1, 1]), 2, 2))).toEqual([0.5, 1]);
  });
  it('volledige dekking: full, pui mag lager', () => {
    const r = qualityGate({ ...base, rows: rowsOf(100, (i) => (i >= 70 ? 0.5 : 0.95)) });
    expect(r).toMatchObject({ ok: true, mode: 'full', top: 10 });
  });
  it('bovenste verdiepingen ontbreken: partial met top', () => {
    const r = qualityGate({ ...base, rows: rowsOf(100, (i) => (i < 40 ? 0 : 0.95)) });
    expect(r.ok).toBe(true); expect(r.mode).toBe('partial');
    expect(r.top).toBeCloseTo(6, 0);
  });
  it('te laag gedekt, lage resolutie, slechte uitlijning, inconsistent', () => {
    expect(qualityGate({ ...base, rows: rowsOf(100, (i) => (i < 75 ? 0 : 0.9)) }).reason).toBe('te-weinig-dekking');
    expect(qualityGate({ ...base, pxPerM: 10, rows: rowsOf(10, () => 1) }).reason).toBe('lage-resolutie');
    expect(qualityGate({ ...base, axis: 0, rows: rowsOf(10, () => 1) }).reason).toBe('uitlijning');
    expect(qualityGate({ ...base, consistency: 0.05, rows: rowsOf(10, () => 1) }).reason).toBe('inconsistent');
    expect(qualityGate({ ...base, consistency: null, rows: rowsOf(10, () => 1) }).ok).toBe(true);
    expect(qualityGate({ ...base, sources: 1, rows: rowsOf(10, () => 1) }).reason).toBe('een-bron');
    expect(qualityGate({ ...base, rows: rowsOf(10, () => 0) }).reason).toBe('geen-dekking');
    expect(GATE.minCover).toBe(0.85);
  });
});

import { removeSky } from '../src/lib/photoQuality.js';
describe('removeSky', () => {
  it('haalt heldere vlakke lucht bovenaan weg, niet een witte gevel eronder met structuur of een rode baksteen', () => {
    const W = 10, H = 10, rgb = new Uint8ClampedArray(W * H * 3), count = new Uint8Array(W * H).fill(1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const c = y < 3 ? [200, 215, 235] : y < 6 ? [150, 60, 40] : ((x + y) % 2 ? [240, 240, 240] : [120, 120, 120]);
      rgb.set(c, i * 3);
    }
    expect(removeSky(rgb, count, W, H)).toBe(30);
    expect(count[2 * W + 5]).toBe(0);
    expect(count[3 * W + 5]).toBe(1);
    expect(count[8 * W + 5]).toBe(1);
  });
});
