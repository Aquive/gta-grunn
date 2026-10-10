import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ABRI, abriSignQuads, abriFrameGeometry } from '../src/abri.js';

describe('naambord op de haltepaal', () => {
  const { pole: P, sign: N } = ABRI;
  const quads = abriSignQuads();
  it('twee tekstvlakken, elk volledig buiten de paalstraal (met spleet)', () => {
    expect(quads).toHaveLength(2);
    const sides = quads.map((g) => {
      const pos = g.attributes.position;
      const xs = Array.from({ length: pos.count }, (_, i) => pos.getX(i) - P.x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(1e-6); // vlak dwars op de weg (constante x)
      expect(Math.abs(xs[0])).toBeGreaterThan(P.r + N.gap);
      return Math.sign(xs[0]);
    });
    expect(sides.sort()).toEqual([-1, 1]); // één aan elke kant van de paal
  });
  it('normalen wijzen van de paal af en de tekst is van beide kanten niet gespiegeld', () => {
    for (const g of quads) {
      const pos = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
      const side = Math.sign(pos.getX(0) - P.x);
      expect(Math.sign(n.getX(0))).toBe(side);
      // rechterhand van een kijker aan kant `side` die naar de paal kijkt: (0,0,-side)
      const right = new THREE.Vector3(0, 0, -side);
      let a = -1, b = -1; // vertices met u = 0 en u = 1 op dezelfde v
      for (let i = 0; i < uv.count; i++) for (let j = 0; j < uv.count; j++) {
        if (uv.getX(i) === 0 && uv.getX(j) === 1 && uv.getY(i) === uv.getY(j)) { a = i; b = j; }
      }
      const du = new THREE.Vector3(pos.getX(b) - pos.getX(a), 0, pos.getZ(b) - pos.getZ(a));
      expect(du.dot(right)).toBeGreaterThan(0);
    }
  });
  it('de witte borden in het frame snijden de paal niet', () => {
    const geo = abriFrameGeometry(), pos = geo.attributes.position, col = geo.attributes.color;
    const board = new THREE.Color('#e8e8e8');
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(col.getX(i) - board.r) > 1e-4 || Math.abs(pos.getY(i) - N.y) > N.h / 2 + 0.03) continue;
      if (Math.abs(pos.getZ(i) - P.z) > N.w / 2 + 0.03) continue;
      n++;
      expect(Math.abs(pos.getX(i) - P.x)).toBeGreaterThanOrEqual(P.r + N.gap - 1e-6);
    }
    expect(n).toBeGreaterThan(0);
  });
});
