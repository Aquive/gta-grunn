import { describe, expect, it } from 'vitest';
import { RDW_KLEUR_AANDEEL } from '../src/lib/rdwKleurData.js';
import { RDW_TINTEN, buildPalette } from '../src/lib/rdwKleuren.js';
import { PALETTE, carPaint } from '../src/lib/carModels.js';

const N = 30000;
describe('RDW-kleurverdeling', () => {
  it('data en tinten dekken dezelfde kleuren; aandelen tellen op', () => {
    expect(Object.keys(RDW_KLEUR_AANDEEL).sort()).toEqual(Object.keys(RDW_TINTEN).sort());
    expect(Object.values(RDW_KLEUR_AANDEEL).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 2);
    for (const list of Object.values(RDW_TINTEN)) expect(list.reduce((s, t) => s + t[0], 0)).toBeCloseTo(1, 2);
  });
  it('palet is genormeerd, tinten zijn geen pure kleuren', () => {
    expect(PALETTE.reduce((s, r) => s + r[0], 0)).toBeCloseTo(1);
    for (const [, hex] of PALETTE) expect(['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#000000', '#ffffff']).not.toContain(hex);
  });
  it('lotinggedrag volgt de RDW-aandelen per kleur (±1 procentpunt), deterministisch', () => {
    const hexToRdw = {};
    for (const [k, list] of Object.entries(RDW_TINTEN)) for (const t of list) hexToRdw[t[1]] = k;
    const c = {};
    for (let id = 0; id < N; id++) { const k = hexToRdw[carPaint(id, 'sedan')]; c[k] = (c[k] ?? 0) + 1; }
    for (const [k, p] of Object.entries(RDW_KLEUR_AANDEEL)) expect(Math.abs((c[k] ?? 0) / N - p)).toBeLessThan(0.012);
    expect(carPaint(42, 'sedan')).toBe(carPaint(42, 'sedan'));
  });
  it('buildPalette normeert ook een afwijkende verdeling', () => {
    const pal = buildPalette({ ZWART: 2, WIT: 2 }, { ZWART: RDW_TINTEN.ZWART, WIT: RDW_TINTEN.WIT });
    expect(pal.map((r) => r[0])).toEqual([0.5, 0.5]);
  });
});
