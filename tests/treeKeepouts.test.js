import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { filterTrees, KEEPOUT_MARGIN } from '../src/lib/trees.js';
import { treeKeepouts } from '../src/lib/treeKeepouts.js';
import { rectRing } from '../src/lib/terrace.js';
import { bboxOf, distToSegment, pointInPolygon } from '../src/lib/polygon.js';

const T = (x, z) => ({ kind: 'tree', x, z });
const ringDist = (p, ring) => (pointInPolygon(p, ring) ? 0 : Math.min(...ring.slice(1).map((q, i) => distToSegment(p, ring[i], q))));

describe('filterTrees: keepouts', () => {
  const keepouts = [rectRing(0, 0, 0, 4, 2)];
  it('verwijdert bomen in de zone en binnen de marge, laat verdere bomen staan', () => {
    const { kept, removed } = filterTrees([T(0, 0), T(2 + KEEPOUT_MARGIN - 0.1, 0), T(2 + KEEPOUT_MARGIN + 0.1, 0), T(0, 1.9)], { keepouts });
    expect(kept).toEqual([T(2 + KEEPOUT_MARGIN + 0.1, 0)]);
    expect(removed.keepout).toBe(3);
  });
  it('zonder keepouts verandert er niets', () => {
    expect(filterTrees([T(0, 0)], {}).kept).toHaveLength(1);
  });
});

describe('treeKeepouts: echte kaart', () => {
  const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));
  const rings = treeKeepouts(city);
  const trees = city.props.filter((p) => p.kind === 'tree');
  const { kept } = filterTrees(trees, { keepouts: rings });
  it('haltes, Poeleplein en Grote Markt leveren zones op', () => {
    expect(rings.length).toBeGreaterThan(34);
  });
  it('de boom in de abri bij Zuiderdiep is weg', () => {
    const ring = rings.find((r) => r.some(([x, z]) => Math.hypot(x - 6.9, z - 527.9) < 4));
    expect(ring).toBeTruthy();
    expect(kept.filter((t) => ringDist([t.x, t.z], ring) < KEEPOUT_MARGIN)).toEqual([]);
  });
  it('geen overgebleven boom staat binnen de marge van een zone', () => {
    // bbox-voorfilter: een ring verder dan de marge (omhullende) kan de boom niet raken; één expect aan het eind.
    const boxes = rings.map((r) => bboxOf(r));
    const bad = [];
    for (const t of kept) rings.forEach((r, i) => {
      const b = boxes[i];
      if (t.x < b.minX - KEEPOUT_MARGIN || t.x > b.maxX + KEEPOUT_MARGIN || t.z < b.minZ - KEEPOUT_MARGIN || t.z > b.maxZ + KEEPOUT_MARGIN) return;
      const d = ringDist([t.x, t.z], r);
      if (d < KEEPOUT_MARGIN - 1e-6) bad.push([t.x, t.z, d]);
    });
    expect(bad).toEqual([]);
  }, 60000);
});
