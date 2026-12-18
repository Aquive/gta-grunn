import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BIKE_PARTS, BIKE_VARIANTS, bikeVariantFor, encodeBikeColor, decodeBikeColor, partVisible, bikeFrameGeometry, bikeFarGeometry } from '../src/lib/bikeModels.js';

describe('bikeModels', () => {
  it('kleur-masker heen en terug', () => {
    for (const [name, mask] of Object.entries(BIKE_VARIANTS)) {
      const c = encodeBikeColor(new THREE.Color(0.42, 0.2, 0.1), mask);
      const d = decodeBikeColor(c.r);
      expect(d.mask, name).toBe(mask);
      expect(d.r).toBeCloseTo(0.42, 4);
    }
  });
  it('varianten tonen de juiste onderdelen', () => {
    const P = BIKE_PARTS;
    expect(partVisible(BIKE_VARIANTS.oma, P.low)).toBe(true);
    expect(partVisible(BIKE_VARIANTS.oma, P.top)).toBe(false);
    expect(partVisible(BIKE_VARIANTS.barrel, P.crate)).toBe(true);
    expect(partVisible(BIKE_VARIANTS.bakfiets, P.fork)).toBe(false);
    expect(partVisible(BIKE_VARIANTS.nietje, P.base)).toBe(false);
    expect(partVisible(BIKE_VARIANTS.nietje, P.hoop)).toBe(true);
  });
  it('variantmix is deterministisch en gevarieerd', () => {
    const seen = new Set();
    for (let k = 0; k < 400; k++) { expect(bikeVariantFor(k, 7)).toBe(bikeVariantFor(k, 7)); seen.add(bikeVariantFor(k, 7)); }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });
  it('geometrieën hebben kleur (rgba), bpart en uv; ware maat', () => {
    for (const g of [bikeFrameGeometry(), bikeFarGeometry()]) {
      expect(g.attributes.color.itemSize).toBe(4);
      expect(g.attributes.bpart).toBeTruthy();
      expect(g.attributes.uv).toBeTruthy();
    }
    const g = bikeFrameGeometry({ parts: ['base', 'low', 'fork'] });
    g.computeBoundingBox();
    expect(g.boundingBox.max.y).toBeGreaterThan(0.95);
    expect(g.boundingBox.max.y).toBeLessThan(1.2);
    expect(g.attributes.position.count / 3).toBeLessThan(4000); // driehoeken per fiets (incl. spaken) binnen budget
  });
  it('Leuvense fiets: wielen r 0,317 op ±0,517 m, voorkant -z', () => {
    const g = bikeFrameGeometry({ parts: ['fork'] }); g.computeBoundingBox();
    expect(g.boundingBox.min.z).toBeLessThan(-0.517 - 0.3);
    expect(g.boundingBox.max.z).toBeLessThan(0);
  });
});
