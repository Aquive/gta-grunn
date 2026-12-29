import { describe, it, expect } from 'vitest';
import { generateTree, treeSeed, parseBomenParam, heartMesh, TREE_FULL } from '../src/lib/treeGen.js';
import { TREE_TYPE_NAMES } from '../src/lib/treeTypes.js';

describe('?bomen=2: vollere kronen', () => {
  it('schakelaar: alleen 2 zet hem aan', () => {
    expect(parseBomenParam('2')).toBe(2);
    expect(parseBomenParam(null)).toBe(1);
    expect(parseBomenParam('1')).toBe(1);
  });
  it('zelfde skelet, gewone boom ongewijzigd, ~1,3–1,8× zoveel kaarten', () => {
    for (const t of TREE_TYPE_NAMES) {
      const a = generateTree(t, treeSeed(t, 1)), a2 = generateTree(t, treeSeed(t, 1), { full: false }), b = generateTree(t, treeSeed(t, 1), { full: true });
      expect(a2.leaves).toEqual(a.leaves);
      expect(b.branches).toEqual(a.branches);
      const k = b.leaves.length / a.leaves.length;
      expect(k).toBeGreaterThan(1.2);
      expect(k).toBeLessThan(1.9);
    }
  });
  it('extra kaarten blijven binnen ~1 m van de gewone kroon (impostor-omvang gelijk)', () => {
    for (const t of TREE_TYPE_NAMES) {
      const a = generateTree(t, treeSeed(t, 2)), b = generateTree(t, treeSeed(t, 2), { full: true });
      const rMax = (l) => Math.max(...l.map((x) => Math.hypot(x.c[0], x.c[2])));
      const yMax = (l) => Math.max(...l.map((x) => x.c[1]));
      expect(rMax(b.leaves)).toBeLessThan(rMax(a.leaves) + 1.1);
      expect(yMax(b.leaves)).toBeLessThan(yMax(a.leaves) + 1.1);
    }
  });
  it('hart: gesloten ellipsoïde binnen de kroon, normalen naar buiten', () => {
    const crown = { cy: 6, ry: 3, r: 2.5 };
    const h = heartMesh(crown);
    expect(h.index.length / 3).toBe(80);
    for (let i = 0; i < h.pos.length; i += 3) {
      const x = h.pos[i] / crown.r, y = (h.pos[i + 1] - crown.cy) / crown.ry, z = h.pos[i + 2] / crown.r;
      expect(Math.hypot(x, y, z)).toBeCloseTo(TREE_FULL.heart, 5);
      expect(h.nor[i] * x + h.nor[i + 1] * y + h.nor[i + 2] * z).toBeGreaterThanOrEqual(-1e-9);
    }
  });
});

describe('?bomen=2: model', () => {
  it('bladgeometrie = hart (80 driehoeken, vooraan) + alle kaarten; schors gelijk', async () => {
    const { buildTreeModel } = await import('../src/treeModels.js');
    const a = buildTreeModel('linde', 0, false), b = buildTreeModel('linde', 0, true);
    expect(b.bark.attributes.position.count).toBe(a.bark.attributes.position.count);
    expect(b.leaves.index.count).toBe(80 * 3 + b.cards * 6);
    expect(b.leaves.attributes.leafSeed.getX(0)).toBeCloseTo(0.35);
    expect(b.cards).toBeGreaterThan(a.cards);
  });
});
