// Kleurpad gebakken panden: het baksteenpatroon houdt gemiddeld de vertexkleur (fix-kleur, roze baksteen).
import { describe, it, expect } from 'vitest';
import { brickMortar, MATTE_SPEC_K } from '../src/panden.js';
import * as THREE from 'three';

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

describe('baksteen: voeg + steen gemiddeld = vertexkleur', () => {
  for (const hex of ['#563830', '#6c3027', '#8a4a3a', '#a0583c', '#c9b08a', '#e8e2d6', '#34373d']) {
    it(hex, () => {
      const col = lin(hex);
      const { stone, mortar, mA } = brickMortar(col);
      expect(mA).toBeGreaterThan(0.15);
      expect(mA).toBeLessThan(0.22);
      for (let i = 0; i < 3; i++) {
        expect((1 - mA) * stone[i] + mA * mortar[i]).toBeCloseTo(col[i], 5);
        expect(stone[i]).toBeGreaterThan(0);
      }
      // voeg lichter en grijzer dan de steen (zichtbaar dichtbij)
      const l = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      if (l(col) < 0.15) expect(l(mortar)).toBeGreaterThan(l(stone));
    });
  }
  it('matte steen spiegelt minder (factor tussen 0 en 1)', () => {
    expect(MATTE_SPEC_K).toBeGreaterThan(0);
    expect(MATTE_SPEC_K).toBeLessThan(1);
  });
});
