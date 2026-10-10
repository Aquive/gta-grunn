import { describe, it, expect } from 'vitest';
import { pointInPolygon, polygonTester, anyPolygonContains } from '../src/lib/polygon.js';

// deterministische pseudo-random
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function blob(r, n, cx, cz, closed = true) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, rr = 20 + r() * 30;
    pts.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]);
  }
  pts.push([cx + 50 * r(), cz]); // zelfdoorsnijding/uitstulping
  if (closed) pts.push([...pts[0]]);
  return pts;
}

describe('polygonTester', () => {
  it('geeft exact dezelfde uitkomst als pointInPolygon (ook op hoekpunten, randen en NaN)', () => {
    const r = rng(7);
    for (let k = 0; k < 20; k++) {
      const poly = blob(r, 8 + Math.floor(r() * 200), r() * 100, r() * 100, k % 2 === 0);
      const test = polygonTester(poly);
      const probes = [];
      for (let i = 0; i < 2000; i++) probes.push([-20 + r() * 180, -20 + r() * 180]);
      for (const p of poly) probes.push(p, [p[0] + 1e-9, p[1]], [p[0], p[1] - 1e-9]);
      probes.push([NaN, 10], [10, NaN]);
      for (const [x, z] of probes) expect(test(x, z)).toBe(pointInPolygon([x, z], poly));
    }
  });
  it('werkt voor kleine en ontaarde polygonen', () => {
    for (const poly of [[], [[0, 0]], [[0, 0], [1, 0], [2, 0], [0, 0]], [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]]) {
      const test = polygonTester(poly);
      for (const [x, z] of [[1, 1], [0, 0], [5, 5], [2, 0]]) expect(test(x, z)).toBe(pointInPolygon([x, z], poly));
    }
  });
});

describe('anyPolygonContains', () => {
  it('is gelijk aan some(pointInPolygon)', () => {
    const r = rng(3);
    const polys = Array.from({ length: 30 }, () => blob(r, 6 + Math.floor(r() * 20), r() * 300, r() * 300));
    const any = anyPolygonContains(polys);
    for (let i = 0; i < 3000; i++) {
      const x = -50 + r() * 400, z = -50 + r() * 400;
      expect(any(x, z)).toBe(polys.some((p) => pointInPolygon([x, z], p)));
    }
  });
});
