import { describe, it, expect } from 'vitest';
import { extractPois } from '../src/lib/pois.js';
import { ORIGIN } from '../src/lib/coords.js';

const bounds = { minX: -500, maxX: 500, minZ: -500, maxZ: 500 };
// 0,0001° lat ≈ 11,1 m (zuid = +z)
const node = (id, dLat, dLon, tags) => [String(id), { lat: ORIGIN.lat - dLat, lon: ORIGIN.lon + dLon, tags }];
const merged = (entries, ways = []) => ({ nodes: new Map(entries), ways, relations: [] });

describe('extractPois', () => {
  it('pakt shop en horeca met naam, negeert de rest', () => {
    const m = merged([
      node(1, 0.0001, 0, { shop: 'bakery', name: 'Bakker' }),
      node(2, 0.0002, 0, { amenity: 'cafe', name: 'Café X' }),
      node(3, 0.0003, 0, { amenity: 'bench', name: 'Bank' }),
      node(4, 0.0004, 0, { shop: 'mall' }),
      node(5, 0.0005, 0),
    ]);
    const p = extractPois(m, bounds);
    expect(p.map((x) => x.name).sort()).toEqual(['Bakker', 'Café X']);
    expect(p.find((x) => x.name === 'Bakker').kind).toBe('shop');
    expect(p.find((x) => x.name === 'Café X').kind).toBe('cafe');
    expect(p[0].z).toBeGreaterThan(0);
  });
  it('way-POI krijgt het zwaartepunt', () => {
    const m = merged(
      [node(1, 0, 0), node(2, 0, 0.0002), node(3, 0.0002, 0.0002), node(4, 0.0002, 0)],
      [{ id: 'w', nodeIds: ['1', '2', '3', '4', '1'], tags: { amenity: 'pharmacy', name: 'Apotheek' } }],
    );
    const [p] = extractPois(m, bounds);
    expect(p.kind).toBe('pharmacy');
    expect(p.x).toBeGreaterThan(3);
    expect(p.z).toBeGreaterThan(5);
  });
  it('filtert buiten bounds en sorteert dichtstbij origin eerst, met limiet', () => {
    const m = merged([
      node(1, 0.0030, 0, { shop: 'a', name: 'ver' }),
      node(2, 0.0001, 0, { shop: 'a', name: 'dichtbij' }),
      node(3, 0.0010, 0, { shop: 'a', name: 'midden' }),
      node(4, 0.0500, 0, { shop: 'a', name: 'buiten' }),
    ]);
    expect(extractPois(m, bounds).map((x) => x.name)).toEqual(['dichtbij', 'midden', 'ver']);
    expect(extractPois(m, bounds, { limit: 2 }).map((x) => x.name)).toEqual(['dichtbij', 'midden']);
    expect(extractPois(m, bounds, { origin: [0, 300] })[0].name).toBe('ver');
  });
  it('voegt dubbele naam binnen 8 m samen', () => {
    const m = merged([
      node(1, 0.0001, 0, { shop: 'a', name: 'Dubbel' }),
      node(2, 0.00011, 0, { shop: 'a', name: 'Dubbel' }),
    ]);
    expect(extractPois(m, bounds)).toHaveLength(1);
  });
});
