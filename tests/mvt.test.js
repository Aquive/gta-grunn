import { describe, it, expect } from 'vitest';
import { decodeGeometry, decodeTile, detectionRings, rasterizeRings, shouldMask } from '../src/lib/mvt.js';

// Kleine protobuf-encoder voor fixtures.
const varint = (n) => { const o = []; while (n > 127) { o.push((n & 127) | 128); n = Math.floor(n / 128); } o.push(n); return o; };
const field = (f, wt, payload) => [...varint((f << 3) | wt), ...(wt === 2 ? [...varint(payload.length), ...payload] : varint(payload))];
const zig = (n) => (n < 0 ? -2 * n - 1 : 2 * n);
function tile(cmds, extent = 4096, name = 'mpy-or') {
  const geom = cmds.flatMap(varint);
  const feature = [...field(1, 0, 7), ...field(3, 0, 3), ...field(4, 2, geom)];
  const layer = [...field(15, 0, 2), ...field(1, 2, [...new TextEncoder().encode(name)]), ...field(2, 2, feature), ...field(5, 0, extent)];
  return new Uint8Array(field(3, 2, layer));
}
// vierkant (1024,1024)-(3072,3072): MoveTo(1) + LineTo(3) + ClosePath
const SQ = [9, zig(1024), zig(1024), (3 << 3) | 2, zig(2048), 0, 0, zig(2048), zig(-2048), 0, 15];

describe('mvt', () => {
  it('geometrie-commando\'s', () => {
    expect(decodeGeometry(SQ)).toEqual([[[1024, 1024], [3072, 1024], [3072, 3072], [1024, 3072], [1024, 1024]]]);
  });
  it('tegel -> laag, extent en ringen', () => {
    const f = decodeTile(tile(SQ));
    expect(f).toHaveLength(1);
    expect(f[0].layer).toBe('mpy-or'); expect(f[0].extent).toBe(4096);
  });
  it('base64 -> genormaliseerde ringen', () => {
    const b64 = Buffer.from(tile(SQ)).toString('base64');
    expect(detectionRings(b64)[0][2]).toEqual([0.75, 0.75]);
  });
  it('echte Mapillary-detectie decodeert binnen 0..1', () => {
    const r = detectionRings('GkV4AgoGbXB5LW9yKIAgEjYIARgDIjAJ4gqIF6IBBhgAIgMYCw4DCgUEKwAVCRMLBwsBCQMDBQ8BOwgPFA0MATQCCAYCCA8=');
    expect(r.length).toBeGreaterThan(0);
    for (const [x, y] of r[0]) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1); }
  });
  it('rasteren vult het midden, niet de rand', () => {
    const m = rasterizeRings([[[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]]], 8, 8, 0);
    expect(m.data[4 * 8 + 4]).toBe(1);
    expect(m.data[0]).toBe(0);
    expect(m.data.reduce((a, b) => a + b, 0)).toBe(16);
    expect(rasterizeRings([[[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]]], 8, 8, 1).data.reduce((a, b) => a + b, 0)).toBe(36);
  });
  it('maskerklassen', () => {
    expect(shouldMask('human--person--individual')).toBe(true);
    expect(shouldMask('object--vehicle--car')).toBe(true);
    expect(shouldMask('construction--structure--building')).toBe(false);
    expect(shouldMask('object--sign--store')).toBe(false);
  });
});
