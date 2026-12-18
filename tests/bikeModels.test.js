import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BIKE_PARTS, BIKE_VARIANTS, bikeVariantFor, encodeBikeColor, decodeBikeColor, partVisible, bikeFrameGeometry, bikeFarGeometry, bikeWheelGeometry, spokeTextureData } from '../src/lib/bikeModels.js';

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
    for (const g of [bikeFrameGeometry(), bikeFarGeometry(), bikeWheelGeometry()]) {
      expect(g.attributes.color.itemSize).toBe(4);
      expect(g.attributes.bpart).toBeTruthy();
      expect(g.attributes.uv).toBeTruthy();
    }
    const g = bikeFrameGeometry({ parts: ['base', 'low', 'fork'] });
    g.computeBoundingBox();
    expect(g.boundingBox.max.y).toBeGreaterThan(0.95);
    expect(g.boundingBox.max.y).toBeLessThan(1.2);
    expect(g.attributes.position.count / 3).toBeLessThan(1400); // driehoeken per fiets binnen budget
  });
  it('rijdende fiets: platte variant zonder bpart, rgb', () => {
    const g = bikeFrameGeometry({ parts: ['base', 'top', 'fork'], plain: true, scale: 0.75 });
    expect(g.attributes.bpart).toBeUndefined();
    expect(g.attributes.color.itemSize).toBe(3);
  });
  it('spakentextuur: dekkende hoek, transparant buiten de velg', () => {
    const { data, size } = spokeTextureData(64);
    expect(data[3]).toBe(255);
    const i = ((size - 1) * size + (size - 1)) * 4; // hoek rechtsonder buiten de cirkel
    expect(data[i + 3]).toBe(0);
    let opaque = 0; for (let k = 3; k < data.length; k += 4) if (data[k]) opaque++;
    expect(opaque / (size * size)).toBeLessThan(0.5);
  });
});
