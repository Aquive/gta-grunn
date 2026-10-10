import { describe, it, expect } from 'vitest';
import { buildTreeModel } from '../src/treeModels.js';
import { TREE_TYPES } from '../src/lib/treeTypes.js';

/** Geometrische normaal (winding) van elke driehoek moet met de vertexnormaal meewijzen. */
function badTriangles(g, outwardFrom) {
  const p = g.attributes.position, n = g.attributes.normal, idx = g.index.array;
  let bad = 0, total = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    const v = (i) => [p.getX(i), p.getY(i), p.getZ(i)];
    const A = v(a), B = v(b), C = v(c);
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const f = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (Math.hypot(...f) < 1e-12) continue; // gedegenereerd (puntige top)
    total++;
    const vn = [0, 1, 2].map((k) => n.getX(a) * (k === 0) + n.getY(a) * (k === 1) + n.getZ(a) * (k === 2));
    let ok = f[0] * vn[0] + f[1] * vn[1] + f[2] * vn[2] > 0;
    if (ok && outwardFrom && Math.abs(vn[1]) < 0.5) { // kappen (verticale normaal) overslaan
      const cx = (A[0] + B[0] + C[0]) / 3, cz = (A[2] + B[2] + C[2]) / 3;
      const o = outwardFrom(cx, cz);
      if (o) ok = f[0] * o[0] + f[2] * o[1] > 0;
    }
    if (!ok) bad++;
  }
  return { bad, total };
}

describe('stam- en takgeometrie: winding wijst naar buiten', () => {
  for (const type of Object.keys(TREE_TYPES)) {
    it(`${type}: schorsbuizen`, () => {
      const m = buildTreeModel(type, 0);
      const r = badTriangles(m.bark);
      expect(r.total).toBeGreaterThan(0);
      expect(r.bad).toBe(0);
    });
    it(`${type}: farTrunk radiaal naar buiten`, () => {
      const m = buildTreeModel(type, 0);
      const r = badTriangles(m.farTrunk, (x, z) => (Math.hypot(x, z) > 1e-6 ? [x, z] : null));
      expect(r.bad).toBe(0);
    });
  }
});
