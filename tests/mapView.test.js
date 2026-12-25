import { describe, it, expect } from 'vitest';
import { worldToCanvas, canvasToWorld, zoomAt, panBy, longestSegment, mergeSettings } from '../src/lib/mapView.js';

const view = { cx: 100, cz: -50, scale: 2 };
describe('mapView', () => {
  it('projecteert midden naar canvasmidden', () => {
    expect(worldToCanvas(100, -50, view, 800, 600)).toEqual([400, 300]);
    expect(worldToCanvas(110, -40, view, 800, 600)).toEqual([420, 320]);
  });
  it('canvasToWorld is inverse', () => {
    const [px, py] = worldToCanvas(37, 12, view, 800, 600);
    const [x, z] = canvasToWorld(px, py, view, 800, 600);
    expect(x).toBeCloseTo(37); expect(z).toBeCloseTo(12);
  });
  it('zoom houdt punt onder cursor vast', () => {
    const v = zoomAt(view, 2, 600, 100, 800, 600);
    expect(v.scale).toBe(4);
    const [x, z] = canvasToWorld(600, 100, v, 800, 600);
    const [x0, z0] = canvasToWorld(600, 100, view, 800, 600);
    expect(x).toBeCloseTo(x0); expect(z).toBeCloseTo(z0);
  });
  it('zoom wordt begrensd', () => {
    expect(zoomAt(view, 1000, 0, 0, 800, 600).scale).toBe(8);
    expect(zoomAt(view, 1e-6, 0, 0, 800, 600).scale).toBe(0.1);
  });
  it('pan verschuift tegen sleeprichting', () => {
    expect(panBy(view, 20, -10)).toEqual({ cx: 90, cz: -45, scale: 2 });
  });
  it('longestSegment kiest langste en houdt tekst leesbaar', () => {
    const s = longestSegment([[0, 0], [1, 0], [1, 0], [-9, 0]]);
    expect(s.len).toBe(10);
    expect(Math.abs(s.angle)).toBeLessThanOrEqual(Math.PI / 2);
  });
  it('mergeSettings valt terug op defaults', () => {
    expect(mergeSettings(null)).toEqual({ quality: 'hoog', muted: false, minimap: 'draai', hints: true, eco: true, ecoFrom: null });
    expect(mergeSettings({ quality: 'laag', muted: true, x: 1 })).toEqual({ quality: 'laag', muted: true, minimap: 'draai', hints: true, eco: true, ecoFrom: null });
    expect(mergeSettings({ quality: 'ultra', muted: 'ja', minimap: 'scheef', hints: 1 })).toEqual({ quality: 'hoog', muted: false, minimap: 'draai', hints: true, eco: true, ecoFrom: null });
    expect(mergeSettings({ eco: false, ecoFrom: 'hoog' })).toMatchObject({ eco: false, ecoFrom: 'hoog' });
    expect(mergeSettings({ minimap: 'noord', hints: false })).toMatchObject({ minimap: 'noord', hints: false });
    expect(mergeSettings({ quality: 'standaard' }).quality).toBe('standaard');
  });
});
