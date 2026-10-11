// Load-caches bij tegelwissels: na mergeCityTiles (of invalidateCityCaches na een in-place wijziging) moet elke
// cache de nieuwe tegeldata zien. Zie lib/cityVersion.js.
import { describe, it, expect } from 'vitest';
import { cityEpoch, invalidateCityCaches } from '../src/lib/cityVersion.js';
import { mergeCityTiles } from '../src/lib/cityTiles.js';
import { cityTerraces } from '../src/lib/terrace.js';
import { busStopProps, placeAbris } from '../src/lib/abriPlacement.js';
import { streetSides } from '../src/streetstyles.js';
import { placeSign } from '../src/lib/signPlacement.js';
import { createWaterLevel } from '../src/lib/waterLevel.js';
import { inWater } from '../src/lib/bridges.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
const road = (name, points, extra = {}) => ({ name, points, kind: 'road', hw: 'residential', width: 6, ...extra });

describe('cityVersion', () => {
  it('invalidateCityCaches verhoogt de versie; mergeCityTiles ook', () => {
    const e0 = cityEpoch();
    expect(invalidateCityCaches()).toBe(e0 + 1);
    expect(cityEpoch()).toBe(e0 + 1);
    mergeCityTiles({ roads: [] }, [{ id: 'w0', roads: [road('X', [[0, 0], [1, 0]])] }]);
    expect(cityEpoch()).toBe(e0 + 2);
  });
  it('mergeCityTiles zonder tegels laat de versie staan', () => {
    const e0 = cityEpoch();
    mergeCityTiles({ roads: [] }, []);
    expect(cityEpoch()).toBe(e0);
  });
});

describe('terraceMemo (op city, zonder lengtecheck)', () => {
  it('ziet een plein dat met een tegel binnenkomt', () => {
    const city = { plazas: [], roads: [], buildings: [], pois: [] };
    expect(cityTerraces(city).sets.length).toBe(0);
    mergeCityTiles(city, [{ id: 'w0', plazas: [{ name: 'Poeleplein', polygon: rect(0, 0, 60, 24) }] }]);
    expect(cityTerraces(city).sets.length).toBeGreaterThan(0);
  });
  it('blijft dezelfde uitkomst geven zolang er niets wijzigt', () => {
    const city = { plazas: [{ name: 'Poeleplein', polygon: rect(0, 0, 60, 24) }], roads: [], buildings: [], pois: [] };
    expect(cityTerraces(city)).toBe(cityTerraces(city));
  });
});

describe('stopsCache / placeAbris-cache', () => {
  it('busStopProps: na tegel eruit + tegel erin (gelijke lengte) de nieuwe halte', () => {
    const city = { props: [{ kind: 'busstop', name: 'Oud', x: 0, z: 0 }] };
    expect(busStopProps(city).map((s) => s.name)).toEqual(['Oud']);
    city.props.splice(0, 1, { kind: 'busstop', name: 'Nieuw', x: 5, z: 0 }); // zelfde array, zelfde lengte
    invalidateCityCaches();
    expect(busStopProps(city).map((s) => s.name)).toEqual(['Nieuw']);
  });
  it('placeAbris: een weg uit een nieuwe tegel wordt de referentieweg (haltes zelf ongewijzigd)', () => {
    const city = { props: [{ kind: 'busstop', name: 'Halte', x: 0, z: 5 }], roads: [] };
    const before = placeAbris(busStopProps(city), city);
    expect(before[0].ref).toBeNull();
    mergeCityTiles(city, [{ id: 'w1', roads: [road('Hoofdweg', [[-80, 0], [80, 0]], { kind: 'road', hw: 'secondary', bus: true })] }]);
    const after = placeAbris(busStopProps(city), city);
    expect(after[0].ref).not.toBeNull();
  });
});

describe('namedMemo (streetstyles) en gridMemo (signPlacement)', () => {
  const ring = rect(0, 0, 10, 10);
  it('streetSides ziet een straatdeel uit een nieuwe tegel', () => {
    const roads = [road('Herestraat', [[-20, 40], [30, 40]])];
    expect(streetSides(ring, roads, 'Herestraat')).toEqual([]);
    mergeCityTiles({ roads }, [{ id: 'w0', roads: [road('Herestraat', [[-20, 11], [30, 11]])] }]);
    expect(streetSides(ring, roads, 'Herestraat').length).toBe(1);
  });
  it('streetSides na in-place vervangen (gelijke lengte) + invalidate', () => {
    const roads = [road('Herestraat', [[-20, 40], [30, 40]])];
    expect(streetSides(ring, roads, 'Herestraat')).toEqual([]);
    roads[0] = road('Herestraat', [[-20, 11], [30, 11]]);
    invalidateCityCaches();
    expect(streetSides(ring, roads, 'Herestraat').length).toBe(1);
  });
  it('placeSign vindt een pand uit een nieuwe tegel', () => {
    const roads = [road('Weg', [[-20, 20], [60, 20]])];
    const buildings = [{ footprint: rect(500, 500, 510, 510) }];
    const poi = { name: 'Winkel', kind: 'shop', x: 5, z: 12 };
    expect(placeSign(poi, buildings, roads)).toBeNull();
    mergeCityTiles({ buildings }, [{ id: 'w2', buildings: [{ footprint: rect(0, 0, 10, 10) }] }]);
    expect(placeSign(poi, buildings, roads)).not.toBeNull();
  });
  it('placeSign na in-place vervangen (gelijke lengte) + invalidate', () => {
    const roads = [road('Weg', [[-20, 20], [60, 20]])];
    const buildings = [{ footprint: rect(500, 500, 510, 510) }];
    const poi = { name: 'Winkel', kind: 'shop', x: 5, z: 12 };
    expect(placeSign(poi, buildings, roads)).toBeNull();
    buildings[0] = { footprint: rect(0, 0, 10, 10) };
    invalidateCityCaches();
    expect(placeSign(poi, buildings, roads)).not.toBeNull();
  });
});

describe('caches die al per object of per lijst + lengte werken', () => {
  it('waterLevel: extra kademetingen (push) geven een nieuw veld', () => {
    const samples = [[0, 0, 1.2]];
    const a = createWaterLevel(samples);
    samples.push([1000, 0, 2.8]);
    const b = createWaterLevel(samples);
    expect(b).not.toBe(a);
    expect(b(1000, 0)).toBeLessThan(a(1000, 0));
  });
  it('waterBoxes: water uit een nieuwe tegel is meteen nat (cache per waterobject)', () => {
    const water = [{ polygon: rect(0, 0, 10, 10) }];
    expect(water.some((w) => inWater([105, 5], w))).toBe(false);
    mergeCityTiles({ water }, [{ id: 'w0', water: [{ polygon: rect(100, 0, 110, 10) }] }]);
    expect(water.some((w) => inWater([105, 5], w))).toBe(true);
  });
});
