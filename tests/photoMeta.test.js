import { describe, it, expect } from 'vitest';
import { metaRecord, cameraHeights, cameraFor } from '../src/lib/photoMeta.js';
import { ORIGIN } from '../src/lib/coords.js';

const raw = (id, seq, t, lonOff, alt) => ({
  id, sequence: seq, captured_at: t, computed_altitude: alt, computed_rotation: [Math.PI / 2, 0, 0], camera_parameters: [0.5, 0, 0],
  camera_type: 'perspective', width: 4000, height: 3000, computed_geometry: { coordinates: [ORIGIN.lon + lonOff, ORIGIN.lat] }, creator: { username: 'u' },
});

describe('metaRecord', () => {
  it('neemt pose en intrinsics over', () => {
    const r = metaRecord({ ...raw(1, 's', 0, 0, 1), quality_score: 0.81 });
    expect(r).toMatchObject({ id: '1', seq: 's', w: 4000, creator: 'u', pano: false, quality: 0.81 });
    expect(r.x).toBeCloseTo(0); expect(r.z).toBeCloseTo(0);
  });
  it('null zonder rotatie of camera_parameters', () => {
    expect(metaRecord({ ...raw(1, 's', 0, 0, 1), computed_rotation: undefined })).toBeNull();
    expect(metaRecord({ ...raw(1, 's', 0, 0, 1), camera_parameters: [] })).toBeNull();
  });
});

describe('cameraHeights', () => {
  it('rijdende sequence 2,0 m, lopende 1,6 m, hoogteverschil binnen sequence telt mee', () => {
    const dLon = 10 / 66700; // ~10 m per stap
    const car = [0, 1, 2, 3].map((i) => metaRecord(raw(`c${i}`, 'car', i * 1000, i * dLon, i === 3 ? 0.5 : 0)));
    const walk = [0, 1, 2].map((i) => metaRecord(raw(`w${i}`, 'walk', i * 5000, i * dLon * 0.5, 0)));
    const h = cameraHeights([...car, ...walk]);
    expect(h.get('c0')).toBe(2.0);
    expect(h.get('c3')).toBe(2.5);
    expect(h.get('w1')).toBe(1.6);
  });
});

describe('cameraFor', () => {
  it('maakt camera in thumb-pixels', () => {
    const c = cameraFor(metaRecord(raw(1, 's', 0, 0, 1)), 2, 2048, 1536);
    expect(c.width).toBe(2048); expect(c.size).toBe(2048); expect(c.pos[1]).toBe(2);
  });
});
