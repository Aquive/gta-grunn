import { describe, it, expect } from 'vitest';
import { buildRaamposters } from '../src/raamposter.js';
import { createAdAtlas } from '../src/adAtlas.js';

const plan = [
  { x: 10, z: 20, nx: 0, nz: 1, use: 'winkel', count: 2, posters: [{ x: 9.7, z: 20 }, { x: 10.3, z: 20 }] },
  { x: 30, z: 20, nx: 1, nz: 0, use: 'horeca', count: 1, posters: [{ x: 30, z: 20 }] },
];

describe('raamposter bouw', () => {
  const s = buildRaamposters({ city: {}, plan, groundAt: () => 2, ads: createAdAtlas() });
  it('één samengevoegde mesh, lifted, 3 quads, hoogte 1,2 m boven de grond', () => {
    const [m] = s.group.children;
    expect(s.group.children.length).toBe(1);
    expect(m.geometry.userData.lifted).toBe(true);
    expect(m.geometry.attributes.position.count).toBe(12);
    m.geometry.computeBoundingBox();
    expect(m.geometry.boundingBox.min.y).toBeCloseTo(3.2 - 0.375);
    expect(m.geometry.boundingBox.max.y).toBeCloseTo(3.2 + 0.375);
  });
  it('quads wijzen langs de gevelnormaal; surfaces raam:<n>:<k>', () => {
    const g = s.group.children[0].geometry;
    expect(g.attributes.normal.getZ(0)).toBeCloseTo(1);
    expect(g.attributes.normal.getX(8)).toBeCloseTo(1);
    expect(s.surfaces.size).toBe(3);
    expect(s.surfaces.get('raam:0:1').type).toBe('raamposter');
    expect(s.count).toBe(3);
  });
});
