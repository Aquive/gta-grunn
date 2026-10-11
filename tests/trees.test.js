import { describe, it, expect } from 'vitest';
import { filterTrees, nearestSpacing, MIN_TREE_SPACING } from '../src/lib/trees.js';
import { TREE_TYPES, treeTypeOf, treeDims, treeVariant } from '../src/lib/treeTypes.js';

const ctx = {
  roads: [
    { kind: 'residential', group: 'road', width: 6, points: [[-100, 0], [100, 0]] },
    { kind: 'pedestrian', group: 'pedestrian', width: 5, points: [[-100, 50], [100, 50]] },
  ],
  buildings: [{ footprint: [[20, 20], [30, 20], [30, 30], [20, 30], [20, 20]] }],
  water: [{ polygon: [[-50, -50], [-40, -50], [-40, -40], [-50, -40], [-50, -50]] }, { line: [[0, 100], [100, 100]], width: 10 }],
};
const T = (x, z, extra) => ({ kind: 'tree', x, z, ...extra });

describe('filterTrees', () => {
  it('laat een boom in de berm (bij de wegrand) staan', () => {
    const { kept } = filterTrees([T(0, 2.9), T(10, -3.4)], ctx);
    expect(kept).toHaveLength(2);
  });
  it('verwijdert een boom midden op de rijbaan, maar niet op een voetgangersgebied', () => {
    const { kept, removed } = filterTrees([T(0, 0.5), T(0, 50.5)], ctx);
    expect(kept).toEqual([T(0, 50.5)]);
    expect(removed.road).toBe(1);
  });
  it('laat gemeentebomen ruimer binnen de wegrand staan dan OSM-bomen', () => {
    // rijbaan 6 m breed: rand op z=3; z=1.5 is 1,5 m binnen de rand
    const { kept, removed } = filterTrees([T(0, 1.5), T(10, 1.5, { src: 'gem' }), T(20, 0.4, { src: 'gem' })], ctx);
    expect(kept.map((t) => t.x)).toEqual([10]);
    expect(removed.road).toBe(2);
  });
  it('verwijdert bomen in of tegen een gebouw', () => {
    const { kept, removed } = filterTrees([T(25, 25), T(20.2, 15), T(35, 25), T(25, 19.8)], ctx);
    expect(kept.map((t) => t.x)).toEqual([20.2, 35]);
    expect(removed.building).toBe(2);
    expect(kept).toHaveLength(2);
  });
  it('verwijdert bomen in water (vlak en lijn met breedte)', () => {
    const { removed } = filterTrees([T(-45, -45), T(50, 102), T(50, 120)], ctx);
    expect(removed.water).toBe(2);
  });
  it('dedupliceert bomen binnen MIN_TREE_SPACING, deterministisch (eerste blijft)', () => {
    const a = T(60, 10), b = T(60 + MIN_TREE_SPACING - 0.1, 10), c = T(60 + MIN_TREE_SPACING + 0.1, 10);
    const { kept, removed } = filterTrees([a, b, c], ctx);
    expect(kept).toEqual([a, c]);
    expect(removed.duplicate).toBe(1);
    expect(filterTrees([a, b, c], ctx).kept).toEqual(kept);
  });
  it('bij dubbele bomen wint de boom met soortgegevens', () => {
    const plain = T(70, 10), tagged = T(70.5, 10, { species: 'Tilia' });
    expect(filterTrees([plain, tagged], ctx).kept).toEqual([tagged]);
  });
  it('werkt zonder context', () => {
    expect(filterTrees([T(1, 1)], {}).kept).toHaveLength(1);
  });
});

describe('treeTypeOf', () => {
  it('kent minstens zes Groningse types', () => {
    expect(Object.keys(TREE_TYPES)).toEqual(expect.arrayContaining(['linde', 'iep', 'plataan', 'kastanje', 'esdoorn', 'berk']));
  });
  it('gebruikt OSM species/genus (ook Nederlandse namen)', () => {
    expect(treeTypeOf(T(0, 0, { species: 'Tilia cordata' }))).toBe('linde');
    expect(treeTypeOf(T(0, 0, { genus: 'Ulmus' }))).toBe('iep');
    expect(treeTypeOf(T(0, 0, { species: 'Platanus × hispanica' }))).toBe('plataan');
    expect(treeTypeOf(T(0, 0, { species: 'Aesculus hippocastanum' }))).toBe('kastanje');
    expect(treeTypeOf(T(0, 0, { genus: 'Acer' }))).toBe('esdoorn');
    expect(treeTypeOf(T(0, 0, { species: 'Betula pendula' }))).toBe('berk');
  });
  it('zonder gegevens: deterministisch op positie, alle types komen voor', () => {
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const t = T(i * 7.3 - 300, (i * 13.1) % 500);
      const ty = treeTypeOf(t);
      expect(TREE_TYPES[ty]).toBeDefined();
      expect(treeTypeOf({ ...t })).toBe(ty);
      seen.add(ty);
    }
    expect(seen.size).toBe(Object.values(TREE_TYPES).filter((t) => t.weight > 0).length); // soorten met weight 0 komen alleen uit herkende gegevens
  });
  it('verdeling is niet scheef: geen type boven 40%', () => {
    const counts = {};
    for (let i = 0; i < 1000; i++) { const ty = treeTypeOf(T(i * 3.7, (i * 11.3) % 700)); counts[ty] = (counts[ty] ?? 0) + 1; }
    for (const n of Object.values(counts)) expect(n).toBeLessThan(400);
  });
});

describe('treeDims en treeVariant', () => {
  it('hoogte binnen het typebereik en varieert; OSM height wint', () => {
    const hs = new Set();
    for (let i = 0; i < 100; i++) {
      const t = T(i * 5.1, i * 2.3); const ty = treeTypeOf(t); const d = treeDims(t, ty);
      expect(d.height).toBeGreaterThanOrEqual(TREE_TYPES[ty].height[0]);
      expect(d.height).toBeLessThanOrEqual(TREE_TYPES[ty].height[1]);
      expect(d.crownScale).toBeGreaterThan(0.7); expect(d.crownScale).toBeLessThan(1.4);
      hs.add(d.height.toFixed(1));
    }
    expect(hs.size).toBeGreaterThan(20);
    expect(treeDims(T(0, 0, { height: 14 }), 'linde').height).toBe(14);
    expect(treeDims(T(0, 0, { height: 1 }), 'linde').height).toBeGreaterThanOrEqual(3);
  });
  it('treeVariant is deterministisch en bevat type, dims en rotatie', () => {
    const t = T(12.3, 45.6, { leaf_type: 'needleleaved' });
    expect(treeVariant(t)).toEqual(treeVariant({ ...t }));
    expect(treeVariant(t)).toMatchObject({ type: expect.any(String), height: expect.any(Number), rot: expect.any(Number) });
  });
});

describe('nearestSpacing en kroonbegrenzing', () => {
  it('geeft per boom de afstand tot de dichtstbijzijnde buurman (Infinity als alleen)', () => {
    const d = nearestSpacing([T(0, 0), T(4, 0), T(100, 100)]);
    expect(d[0]).toBeCloseTo(4); expect(d[1]).toBeCloseTo(4); expect(d[2]).toBe(Infinity);
  });
  it('krimpt de kroon in een dichte rij, maar niet voor een solitaire boom', () => {
    const t = T(10, 10);
    const free = treeDims(t, 'plataan', Infinity), tight = treeDims(t, 'plataan', 3);
    expect(tight.crownScale).toBeLessThan(free.crownScale);
    expect(tight.crownScale * TREE_TYPES.plataan.crownR).toBeLessThanOrEqual(Math.max(1.4, 3 * 0.5, 0.5 * TREE_TYPES.plataan.crownR) + 1e-9);
    expect(tight.crownScale).toBeGreaterThanOrEqual(0.5);
  });
});
