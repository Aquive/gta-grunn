import { describe, it, expect } from 'vitest';
import { groundBuffers } from '../src/lib/groundMesh.js';

describe('groundBuffers', () => {
  const opts = { keyOf: (c) => (c === 'x' ? null : c === 'gras' ? 'effen' : 'bestrat'), heightOf: (c) => (c === 'gras' ? 0.02 : 0.12), colorOf: () => [0.5, 0.5, 0.5] };
  it('trianguleert met gaten, normaal omhoog, per sleutel samengevoegd', () => {
    const items = [
      { cls: 'gras', rings: [[[0, 0], [10, 0], [10, 10], [0, 10]], [[4, 4], [4, 6], [6, 6], [6, 4]]] },
      { cls: 'trottoir', rings: [[[20, 0], [20, 5], [25, 5], [25, 0]]] }, // met de klok mee: wordt omgedraaid
      { cls: 'x', rings: [[[0, 0], [1, 0], [1, 1]]] },
    ];
    const b = groundBuffers(items, opts);
    expect([...b.keys()].sort()).toEqual(['bestrat', 'effen']);
    const g = b.get('effen');
    let area = 0;
    for (let t = 0; t < g.count; t += 3) {
      const p = g.position;
      const ax = p[t * 3], az = p[t * 3 + 2], bx = p[t * 3 + 3], bz = p[t * 3 + 5], cx = p[t * 3 + 6], cz = p[t * 3 + 8];
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      expect(ny).toBeGreaterThan(0);
      area += ny / 2;
      expect(p[t * 3 + 1]).toBeCloseTo(0.02, 6);
    }
    expect(area).toBeCloseTo(100 - 4, 6); // gat uitgespaard
    expect(b.get('bestrat').position[1]).toBeCloseTo(0.12, 6);
    expect(g.uv[0]).toBe(g.position[0]);
    expect(g.uv[1]).toBe(g.position[2]);
  });
});
