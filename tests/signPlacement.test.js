import { describe, it, expect } from 'vitest';
import { placeSign, signWidth, chainStyle } from '../src/lib/signPlacement.js';

// pand 10x10 op (0..10, 0..10); weg ligt ten zuiden (z=20)
const b = { id: 1, footprint: [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]] };
const roads = [{ points: [[-50, 20], [50, 20]] }];

describe('placeSign', () => {
  it('kiest de zijde naar de weg, normaal naar buiten', () => {
    const s = placeSign({ name: 'Test', kind: 'shop', x: 5, z: 9 }, [b], roads);
    expect(s.cx).toBeCloseTo(5); expect(s.cz).toBeCloseTo(10.05);
    expect(s.nx).toBeCloseTo(0); expect(s.nz).toBeCloseTo(1);
  });
  it('klemt de breedte op 90 % van de gevelzijde', () => {
    const small = { id: 2, footprint: [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]] };
    const s = placeSign({ name: 'Een heel lange winkelnaam hier', kind: 'shop', x: 2, z: 3 }, [small], roads);
    expect(s.width).toBeCloseTo(3.6);
  });
  it('slaat over zonder pand binnen 15 m', () => {
    expect(placeSign({ name: 'Ver', kind: 'shop', x: 100, z: 100 }, [b], roads)).toBeNull();
  });
  it('breedte: 0,5 per teken, 2..8, max 90 % van de gevel', () => {
    expect(signWidth(2, 100)).toBe(2);
    expect(signWidth(10, 100)).toBe(5);
    expect(signWidth(40, 100)).toBe(8);
    expect(signWidth(10, 4)).toBeCloseTo(3.6);
  });
  it('ketenkleuren', () => {
    expect(chainStyle('Albert Heijn', 'shop').bg).toBe('#00a0e2');
    expect(chainStyle('Onbekend', 'cafe').bg).toBe('#1f4d36');
  });
});
