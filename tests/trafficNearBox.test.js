// lib/traffic.js: de bbox-voorselectie van haltes per buslijn (nearBox) mag nooit een halte weggooien die
// projectOnto binnen de straal zou vinden: dezelfde haltes als zonder voorselectie, alleen sneller.
import { describe, it, expect } from 'vitest';
import { polylineBox, nearBox, projectOnto } from '../src/lib/traffic.js';

const cumulative = (pts) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('traffic nearBox', () => {
  it('omhullende rechthoek', () => {
    expect(polylineBox([[1, 5], [-3, 2], [4, -1]])).toEqual({ minX: -3, minZ: -1, maxX: 4, maxZ: 5 });
    expect(nearBox(polylineBox([]), 0, 0, 1e9)).toBe(false); // lege route: nooit een halte (zoals projectOnto: d = ∞)
  });

  it('voorselectie verandert de gevonden haltes niet', () => {
    for (let k = 0; k < 200; k++) {
      const n = 2 + Math.floor(rnd() * 12), pts = [];
      let x = rnd() * 400 - 200, z = rnd() * 400 - 200;
      for (let i = 0; i < n; i++) { pts.push([x, z]); x += rnd() * 80 - 40; z += rnd() * 80 - 40; }
      const cum = cumulative(pts), box = polylineBox(pts), radius = 5 + rnd() * 30;
      for (let j = 0; j < 60; j++) {
        const p = [rnd() * 700 - 350, rnd() * 700 - 350];
        const pr = projectOnto(pts, cum, p);
        if (!nearBox(box, p[0], p[1], radius)) expect(pr.d).toBeGreaterThan(radius);
      }
      // punt precies op de rand van box + radius, recht naast een hoekpunt: blijft binnen
      const i = Math.floor(rnd() * n), q = [pts[i][0], pts[i][1]];
      expect(nearBox(box, q[0], q[1], 0)).toBe(true);
      expect(projectOnto(pts, cum, q).d).toBeCloseTo(0, 9);
    }
  });
});
