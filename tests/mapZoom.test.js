import { describe, it, expect } from 'vitest';
import { canvasToWorld } from '../src/lib/mapView.js';
import { expandBounds, fitScale, scaleLimits, clampView, zoomClamped, panClamped, centerOn, pinchMetrics, pinchDelta, rectToCanvas } from '../src/lib/mapZoom.js';

const B = { minX: -700, maxX: 760, minZ: -510, maxZ: 1060 };
const W = 1000, H = 800;
describe('mapZoom', () => {
  it('expandBounds en fitScale', () => {
    expect(expandBounds(B, 10).minX).toBe(-710);
    expect(fitScale({ minX: 0, maxX: 100, minZ: 0, maxZ: 50 }, 200, 200)).toBe(2);
  });
  it('scaleLimits: uitzoomen tot alles past', () => {
    const { min, max } = scaleLimits(B, W, H, 250);
    expect(min).toBeCloseTo(H / (1570 + 500));
    expect(max).toBe(8);
  });
  it('clampView houdt venster binnen verruimde rand', () => {
    const v = clampView({ cx: 5000, cz: -5000, scale: 2 }, B, W, H, 250);
    expect(v.cx).toBeCloseTo(760 + 250 - W / 2 / 2);
    expect(v.cz).toBeCloseTo(-510 - 250 + H / 2 / 2);
  });
  it('clampView centreert als de kaart in beeld past', () => {
    const { min } = scaleLimits(B, W, H, 250);
    const v = clampView({ cx: 999, cz: 999, scale: min }, B, W, H, 250);
    expect(v.cx).toBeCloseTo(30);
  });
  it('schaal wordt geklemd', () => {
    expect(clampView({ cx: 0, cz: 0, scale: 100 }, B, W, H).scale).toBe(8);
    expect(clampView({ cx: 0, cz: 0, scale: 0.0001 }, B, W, H).scale).toBeGreaterThan(0.0001);
  });
  it('zoomClamped houdt punt onder cursor vast (binnen grenzen)', () => {
    const v0 = { cx: 0, cz: 300, scale: 1 };
    const v = zoomClamped(v0, 1.25, 600, 300, W, H, B);
    const a = canvasToWorld(600, 300, v0, W, H), b = canvasToWorld(600, 300, v, W, H);
    expect(b[0]).toBeCloseTo(a[0]); expect(b[1]).toBeCloseTo(a[1]);
    expect(v.scale).toBeCloseTo(1.25);
  });
  it('panClamped schuift niet eindeloos', () => {
    let v = { cx: 0, cz: 0, scale: 1 };
    for (let i = 0; i < 100; i++) v = panClamped(v, -5000, 0, W, H, B);
    expect(v.cx).toBeCloseTo(760 + 250 - W / 2);
  });
  it('centerOn', () => {
    const v = centerOn(100, 200, 2, W, H, B);
    expect(v).toEqual({ cx: 100, cz: 200, scale: 2 });
    expect(centerOn(1e6, 0, 2, W, H, B).cx).toBeLessThan(1100);
  });
  it('pinch', () => {
    const p = pinchMetrics({ x: 0, y: 0 }, { x: 100, y: 0 }), n = pinchMetrics({ x: -50, y: 0 }, { x: 150, y: 0 });
    expect(pinchDelta(p, n)).toEqual({ factor: 2, dx: 0, dy: 0 });
    expect(pinchDelta({ dist: 0, mx: 0, my: 0 }, n).factor).toBe(1);
  });
  it('rectToCanvas', () => {
    expect(rectToCanvas({ minX: 0, maxX: 10, minZ: 0, maxZ: 20 }, { cx: 0, cz: 0, scale: 2 }, 100, 100)).toEqual([50, 50, 20, 40]);
  });
});

import { stepMinimapRange } from '../src/lib/mapZoom.js';
describe('stepMinimapRange', () => {
  it('in en uit met grenzen', () => {
    expect(stepMinimapRange(220, 1)).toBeLessThan(220);
    expect(stepMinimapRange(220, -1)).toBeGreaterThan(220);
    expect(stepMinimapRange(80, 1)).toBe(80);
    expect(stepMinimapRange(800, -1)).toBe(800);
  });
});
