import { describe, it, expect } from 'vitest';
import { buildStoepborden, stoepFrameGeometry, stoepPosterQuads } from '../src/stoepbord.js';
import { createAdAtlas } from '../src/adAtlas.js';

const plan = [
  { x: 10, z: 20, rot: 0.4, buildingId: 'a', use: 'horeca', oh: 1 },
  { x: 30, z: 20, rot: 1.4, buildingId: 'b', use: 'winkel', oh: 2 },
  { x: 50, z: 20, rot: 2.4, buildingId: 'c', use: 'winkel', oh: 0 },
];

describe('stoepbord bouw', () => {
  const ads = createAdAtlas();
  const s = buildStoepborden({ city: {}, plan, groundAt: () => 2.5, ads });
  it('frame instanced + samengevoegde posters, hoogte via groundAt, lifted', () => {
    expect(s.group.children.map((c) => c.name)).toEqual(['stoepbord-frame', 'stoepbord-posters']);
    const [frame, posters] = s.group.children;
    expect(frame.count).toBe(3);
    expect(frame.userData.lifted).toBe(true);
    expect(posters.geometry.userData.lifted).toBe(true);
    expect(frame.instanceMatrix.array[13]).toBeCloseTo(2.5);
    expect(posters.geometry.attributes.position.count).toBe(3 * 2 * 4);
    expect(s.collisionPolygons.length).toBe(3);
  });
  it('maat ~0,6 breed, ~1 m hoog; vlakken wijzen naar buiten en iets omhoog', () => {
    const g = stoepFrameGeometry(); g.computeBoundingBox();
    expect(g.boundingBox.max.y).toBeGreaterThan(0.9);
    expect(g.boundingBox.max.y).toBeLessThan(1.1);
    expect(g.boundingBox.max.x - g.boundingBox.min.x).toBeGreaterThan(0.55);
    const [a, b] = stoepPosterQuads();
    expect(a.geo.attributes.normal.getZ(0)).toBeGreaterThan(0.9);
    expect(b.geo.attributes.normal.getZ(0)).toBeLessThan(-0.9);
    expect(a.geo.attributes.normal.getY(0)).toBeGreaterThan(0.1);
  });
  it('surfaces stoepbord:<n>:<a|b>', () => {
    expect(s.surfaces.size).toBe(6);
    expect(s.surfaces.get('stoepbord:1:b').position[1]).toBeGreaterThan(2.5);
    expect(s.surfaces.get('stoepbord:1:a').normal).toBeTruthy();
  });
  it('setOpen: dicht = bord weg, geen tijden = altijd open', () => {
    const data = new Uint8Array(8).fill(255); data[2] = 0;
    s.setOpen(data);
    expect(s.shown).toBe(2);
    data[2] = 255; s.setOpen(data);
    expect(s.shown).toBe(3);
  });
});
