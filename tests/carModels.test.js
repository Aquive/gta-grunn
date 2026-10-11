import { describe, expect, it } from 'vitest';
import { WHEEL_SPEC, MODEL_SHARE, MODEL_DIMS, PALETTE, STYLES, carModelFor, carPaint, drivingStyle, hashFrac } from '../src/lib/carModels.js';
import { tuningFor } from '../src/lib/car.js';
import { PASSENGER_CAR_KINDS } from '../src/car-mesh.js';

const N = 20000;
const shares = (fn) => { const c = {}; for (let id = 0; id < N; id++) { const k = fn(id); c[k] = (c[k] ?? 0) + 1; } return c; };

describe('wagenpark NL', () => {
  it('verdelingen tellen op tot 1', () => {
    expect(MODEL_SHARE.reduce((s, [, p]) => s + p, 0)).toBeCloseTo(1);
    expect(PALETTE.reduce((s, [p]) => s + p, 0)).toBeCloseTo(1);
  });
  it('carrosserie volgt MODEL_SHARE (±1,5 procentpunt) en is deterministisch', () => {
    const c = shares((id) => carModelFor(id));
    for (const [k, p] of MODEL_SHARE) expect(Math.abs(c[k] / N - p)).toBeLessThan(0.015);
    expect(carModelFor(1234)).toBe(carModelFor(1234));
    expect(carModelFor(7, true)).toBe('taxi');
  });
  it('kleuren: grijs/zilver, zwart en wit domineren, fel is zeldzaam', () => {
    const c = shares((id) => carPaint(id, 'sedan'));
    const named = Object.fromEntries(PALETTE.map(([, hex, name]) => [name, (c[hex] ?? 0) / N]));
    expect(named.zilver + named.grijs + named.antraciet).toBeGreaterThan(0.3);
    expect(named.zwart).toBeGreaterThan(0.18);
    expect(named.wit).toBeGreaterThan(0.12);
    expect(named.geel).toBeLessThan(0.03);
    for (const [p, hex] of PALETTE) expect(Math.abs((c[hex] ?? 0) / N - p)).toBeLessThan(0.012);
  });
  it('bestelauto/MPV is vaker wit', () => {
    const wit = PALETTE.find(([, , n]) => n === 'wit')[1];
    const frac = (m) => shares((id) => carPaint(id, m))[wit] / N;
    expect(frac('mpv')).toBeGreaterThan(frac('sedan') + 0.2);
  });
  it('kleur en carrosserie zijn onafhankelijk (geen gekoppelde hash)', () => {
    const c = {};
    for (let id = 0; id < N; id++) if (carModelFor(id) === 'hatchback') { const p = carPaint(id, 'hatchback'); c[p] = (c[p] ?? 0) + 1; }
    expect(Object.keys(c).length).toBe(PALETTE.length);
  });
  it('hashFrac is gelijkmatig', () => {
    let lo = 0; for (let i = 0; i < N; i++) if (hashFrac(i, 9) < 0.5) lo++;
    expect(Math.abs(lo / N - 0.5)).toBeLessThan(0.02);
  });
  it('elke carrosserie heeft maten en tuning; zwaarder trekt trager op', () => {
    for (const k of PASSENGER_CAR_KINDS) {
      expect(MODEL_DIMS[k]).toBeDefined();
      expect(Math.abs(tuningFor(k).length - MODEL_DIMS[k].length)).toBeLessThan(0.15);
      expect(tuningFor(k).mass).toBeGreaterThan(800);
    }
    // fysica-wielbasis volgt het model (stuurstraal klopt met de getekende wielen)
    for (const k of [...PASSENGER_CAR_KINDS, 'bestelbus']) expect(Math.abs(tuningFor(k).wheelbase - WHEEL_SPEC[k].wheelbase)).toBeLessThan(0.15);
    expect(tuningFor('city').maxSpeed).toBeLessThan(tuningFor('wagon').maxSpeed);
    expect(tuningFor('mpv').accel).toBeLessThan(tuningFor('hatchback').accel);
    expect(tuningFor('suv').grip).toBeLessThan(tuningFor('hatchback').grip);
  });
});

describe('rijstijl', () => {
  it('rustig/normaal/haastig ≈ 25/50/25 % en deterministisch', () => {
    const c = shares((id) => drivingStyle(id).name);
    expect(Math.abs(c.rustig / N - 0.25)).toBeLessThan(0.015);
    expect(Math.abs(c.normaal / N - 0.5)).toBeLessThan(0.015);
    expect(Math.abs(c.haastig / N - 0.25)).toBeLessThan(0.015);
    expect(drivingStyle(55)).toEqual(drivingStyle(55));
  });
  it('doelsnelheid binnen ±15 % (+3 % spreiding); haastig volgt korter en trekt harder op', () => {
    for (let id = 0; id < 2000; id++) {
      const s = drivingStyle(id, 'hatchback');
      expect(s.speed).toBeGreaterThanOrEqual(0.82 - 1e-9);
      expect(s.speed).toBeLessThanOrEqual(1.18 + 1e-9);
    }
    expect(STYLES.haastig.headway).toBeLessThan(STYLES.rustig.headway);
    expect(STYLES.haastig.accel).toBeGreaterThan(STYLES.rustig.accel);
  });
  it('bestelauto/MPV rijdt iets trager dan dezelfde id als personenauto', () => {
    for (const id of [1, 2, 3, 40, 99]) expect(drivingStyle(id, 'mpv').speed).toBeLessThan(drivingStyle(id, 'hatchback').speed);
  });
  it('volgafstand blijft veilig: remweg bij 6 m/s² past binnen de drempel', () => {
    for (const s of Object.values(STYLES)) {
      for (let v = 0; v <= 8 * 1.18; v += 0.5) expect(s.minGap + v * s.headway).toBeGreaterThan(v * v / (2 * 6));
    }
  });
});
