import { describe, expect, it } from 'vitest';
import { buildBuildingDetails } from '../src/buildingDetails.js';

describe('geveldetails', () => {
  it('maakt samengevoegde regenpijpen en luifels bij echte POI’s', () => {
    const city = {
      buildings: [{ id: 7, height: 8, footprint: [[0, 0], [8, 0], [8, 6], [0, 6], [0, 0]] }],
      pois: [{ kind: 'shop', x: 4, z: -1 }],
    };
    const group = buildBuildingDetails(city);
    expect(group.userData.counts).toEqual({ pipes: 1, awnings: 1 });
    expect(group.children).toHaveLength(2);
    expect(group.children.every((child) => child.isMesh)).toBe(true);
  });

  it('blijft leeg zonder gebouwen en winkels', () => {
    const group = buildBuildingDetails({ buildings: [], pois: [] });
    expect(group.userData.counts).toEqual({ pipes: 0, awnings: 0 });
  });
});
