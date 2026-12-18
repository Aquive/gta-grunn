import { describe, it, expect } from 'vitest';
import { normalize, buildPlaceIndex, searchPlaces, waypointClick } from '../src/lib/mapSearch.js';

const idx = buildPlaceIndex([
  { name: 'Grote Markt', x: 0, z: 0, kind: 'street' },
  { name: 'Grote Markt', x: 50, z: 0, kind: 'street' }, // tweede deel: samengevoegd
  { name: 'Oude Ebbingestraat', x: 10, z: -300, kind: 'street' },
  { name: 'Martinitoren', x: 20, z: 30, kind: 'landmark' },
  { name: 'Martinikerkhof', x: 25, z: 60, kind: 'street' },
  { name: 'Der Aa-kerk', x: -200, z: 40, kind: 'landmark' },
  { name: 'Café de Sleutel', x: 5, z: 5, kind: 'poi' },
  { name: '', x: 0, z: 0, kind: 'poi' },
]);

describe('mapSearch', () => {
  it('normaliseert accenten en leestekens', () => {
    expect(normalize('Café  Der Aa-kerk!')).toBe('cafe der aa kerk');
  });
  it('voegt dubbele straatdelen samen en slaat lege namen over', () => {
    expect(idx.filter((p) => p.name === 'Grote Markt')).toHaveLength(1);
    expect(idx.some((p) => !p.name)).toBe(false);
  });
  it('begin van de naam eerst, dan landmark vóór straat', () => {
    expect(searchPlaces(idx, 'martini').map((p) => p.name)).toEqual(['Martinitoren', 'Martinikerkhof']);
    expect(searchPlaces(idx, 'aa kerk')[0].name).toBe('Der Aa-kerk');
    expect(searchPlaces(idx, 'cafe')[0].name).toBe('Café de Sleutel');
    expect(searchPlaces(idx, 'ebbinge').map((p) => p.name)).toEqual(['Oude Ebbingestraat']);
  });
  it('leeg of geen treffer = []', () => {
    expect(searchPlaces(idx, '  ')).toEqual([]);
    expect(searchPlaces(idx, 'zernike')).toEqual([]);
  });
  it('zelfde naam in twee soorten: de eerste wint', () => {
    const i2 = buildPlaceIndex([{ name: 'Martinitoren', x: 1, z: 1, kind: 'poi' }, { name: 'Martinitoren', x: 2, z: 2, kind: 'landmark' }]);
    expect(i2).toHaveLength(1); expect(i2[0].kind).toBe('poi');
  });
  it('limiet', () => { expect(searchPlaces(idx, 'e', 2)).toHaveLength(2); });
  it('waypoint: klik zet, klik op hetzelfde punt haalt weg', () => {
    const w = waypointClick(null, [100, 200], 1);
    expect(w).toEqual({ x: 100, z: 200 });
    expect(waypointClick(w, [105, 205], 1)).toBeNull(); // 7 px
    expect(waypointClick(w, [130, 200], 1)).toEqual({ x: 130, z: 200 });
    expect(waypointClick(w, [105, 205], 4)).toEqual({ x: 105, z: 205 }); // ingezoomd: 28 px
  });
});
