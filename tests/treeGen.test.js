import { describe, it, expect } from 'vitest';
import { mulberry32, treeSeed, generateTree, crownProfile, treeModelVariant, treeLod, windOffset, TREE_FORMS, TREE_VARIANTS, LOD_NEAR, LOD_HYST } from '../src/lib/treeGen.js';
import { TREE_TYPE_NAMES, TREE_TYPES } from '../src/lib/treeTypes.js';

describe('mulberry32 / treeSeed', () => {
  it('is deterministisch en ligt in [0, 1)', () => {
    const a = mulberry32(42), b = mulberry32(42);
    const xs = Array.from({ length: 200 }, () => a());
    expect(xs).toEqual(Array.from({ length: 200 }, () => b()));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
    expect(mulberry32(43)()).not.toBe(mulberry32(42)());
  });
  it('geeft verschillende seeds per soort en variant', () => {
    const seeds = new Set(TREE_TYPE_NAMES.flatMap((t) => [0, 1, 2].map((v) => treeSeed(t, v))));
    expect(seeds.size).toBe(TREE_TYPE_NAMES.length * 3);
  });
});

describe('crownProfile', () => {
  it('is 0 buiten de kroon en positief erbinnen', () => {
    for (const p of ['ovoid', 'vase', 'broad', 'dome', 'round', 'slim']) {
      expect(crownProfile(p, -0.1)).toBe(0);
      expect(crownProfile(p, 1.1)).toBe(0);
      expect(crownProfile(p, 0.5)).toBeGreaterThan(0.5);
    }
  });
  it('iep is vaasvormig: smal onderin, breed boven', () => {
    expect(crownProfile('vase', 0.05)).toBeLessThan(crownProfile('vase', 0.7) * 0.6);
  });
});

describe('generateTree', () => {
  const all = TREE_TYPE_NAMES.flatMap((t) => [0, 1, 2].map((v) => generateTree(t, treeSeed(t, v))));

  it('kent alle soorten en weigert onbekende', () => {
    expect(Object.keys(TREE_FORMS).sort()).toEqual([...TREE_TYPE_NAMES].sort());
    expect(() => generateTree('palm', 1)).toThrow();
  });
  it('is deterministisch per seed en varieert tussen seeds', () => {
    expect(generateTree('linde', 7)).toEqual(generateTree('linde', 7));
    expect(generateTree('linde', 7).leaves[0].c).not.toEqual(generateTree('linde', 8).leaves[0].c);
  });
  it('vertakt echt: stam + gesteltakken + 2–3 niveaus zijtakken', () => {
    for (const t of all) {
      const per = [0, 0, 0, 0];
      for (const b of t.branches) per[b.depth]++;
      expect(per[0]).toBe(1);
      expect(per[1]).toBeGreaterThanOrEqual(3);
      expect(per[2]).toBeGreaterThan(per[1]);
      expect(per[3]).toBeGreaterThan(per[2]);
    }
  });
  it('takken lopen taps toe en zijtakken zijn dunner dan de stam', () => {
    for (const t of all) {
      const trunkR = t.branches[0].radii[0];
      for (const b of t.branches) {
        expect(b.radii.at(-1)).toBeLessThan(b.radii[0]);
        expect(b.points).toHaveLength(b.radii.length);
        if (b.depth) expect(b.radii[0]).toBeLessThan(trunkR);
      }
    }
  });
  it('takken zijn licht gekromd (niet kaarsrecht)', () => {
    const t = generateTree('plataan', treeSeed('plataan', 0));
    const bent = t.branches.filter((b) => b.depth === 1).some((b) => {
      const [a, z] = [b.points[0], b.points.at(-1)];
      const chord = Math.hypot(z[0] - a[0], z[1] - a[1], z[2] - a[2]);
      let path = 0;
      for (let i = 1; i < b.points.length; i++) path += Math.hypot(...b.points[i].map((v, k) => v - b.points[i - 1][k]));
      return path > chord * 1.01;
    });
    expect(bent).toBe(true);
  });
  it('blad zit in de kroon, boven de stam en binnen redelijke maten', () => {
    for (const t of all) {
      expect(t.leaves.length).toBeGreaterThan(60);
      expect(t.leaves.length).toBeLessThan(400);
      const ty = TREE_TYPES[t.type];
      for (const l of t.leaves) {
        expect(l.c[1]).toBeGreaterThan(t.type === 'treurwilg' ? 0.6 : t.trunkTop * 0.5); // treurwilg: twijgen hangen tot vlak boven de grond
        expect(l.c[1]).toBeLessThan(t.height * 1.3);
        expect(Math.hypot(l.c[0], l.c[2])).toBeLessThan(ty.crownR * 2.2);
        expect(Math.abs(Math.hypot(...l.n) - 1)).toBeLessThan(1e-6);
      }
      expect(t.crown.r).toBeGreaterThan(0.5);
      expect(t.crown.cy).toBeGreaterThan(t.trunkTop);
    }
  });
  it('berk heeft hangende twijgen (atlasvak 2), de anderen niet', () => {
    expect(generateTree('berk', 1).leaves.some((l) => l.cell === 2)).toBe(true);
    expect(generateTree('linde', 1).leaves.some((l) => l.cell === 2)).toBe(false);
  });
  it('iep is vaasvormig: gesteltakken steil omhoog', () => {
    const steep = (type) => {
      const limbs = generateTree(type, treeSeed(type, 0)).branches.filter((b) => b.depth === 1);
      return limbs.reduce((a, b) => { const d = b.points[1].map((v, k) => v - b.points[0][k]); return a + d[1] / Math.hypot(...d); }, 0) / limbs.length;
    };
    expect(steep('iep')).toBeGreaterThan(steep('kastanje'));
  });
});

describe('variant- en LOD-keuze', () => {
  it('treeModelVariant is deterministisch en gebruikt alle varianten', () => {
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const v = treeModelVariant({ x: i * 3.7, z: i * 1.3 });
      expect(v).toBe(treeModelVariant({ x: i * 3.7, z: i * 1.3 }));
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([...Array(TREE_VARIANTS).keys()]);
  });
  it('treeLod wisselt rond LOD_NEAR met hysterese', () => {
    expect(treeLod(10, 0)).toBe(0);
    expect(treeLod(LOD_NEAR + LOD_HYST + 1, 0)).toBe(1);
    expect(treeLod(LOD_NEAR + 1, 0)).toBe(0); // blijft dichtbij binnen de hysterese
    expect(treeLod(LOD_NEAR - 1, 1)).toBe(1); // blijft ver binnen de hysterese
    expect(treeLod(LOD_NEAR - LOD_HYST - 1, 1)).toBe(0);
  });
  it('windOffset: niets aan de voet, meer naar de top, begrensd', () => {
    expect(Math.hypot(...windOffset(0.5, 3))).toBe(0);
    const lo = Math.hypot(...windOffset(4, 1.7)), hi = Math.hypot(...windOffset(10, 1.7));
    expect(hi).toBeGreaterThan(lo);
    for (let t = 0; t < 20; t += 0.37) expect(Math.hypot(...windOffset(12, t))).toBeLessThan(0.5);
  });
});
