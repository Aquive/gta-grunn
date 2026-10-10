import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { abriRoadSegments, abriPlacement } from '../src/lib/abriPlacement.js';
import { createRoadIndex, nearestRoadName, roadNamesNear } from '../src/lib/nearestRoad.js';

describe('abriRoadSegments: eigen straat gaat voor een busroute in een andere straat', () => {
  // Halte aan de Hoofdstraat (z = 0); busroute ligt op 15 m in de Zijstraat (z = -15), Hoofdstraat-bus op z = 4.
  const roads = [
    { name: 'Hoofdstraat', points: [[-50, 0], [50, 0]] },
    { name: 'Zijstraat', points: [[-50, -15], [50, -15]] },
  ];
  const stop = { x: 0, z: 2 };
  it('negeert een busroute in een andere straat', () => {
    const [seg] = abriRoadSegments([stop], { roads, busRoutes: [{ points: [[-50, -15], [50, -15]] }] });
    expect(seg.name).toBe('Hoofdstraat');
    const { tx, tz } = abriPlacement(stop, seg);
    expect(tz).toBeLessThan(0); // open kant naar z = 0
  });
  it('kiest de busroute als die langs de eigen straat loopt (andere rijbaan)', () => {
    const [seg] = abriRoadSegments([stop], { roads, busRoutes: [{ points: [[-50, 6], [50, 6]] }] });
    expect(seg.point[1]).toBe(6);
  });
  it('zonder busroute: dichtstbijzijnde weg; zonder weg: geen segment', () => {
    expect(abriRoadSegments([stop], { roads })[0].name).toBe('Hoofdstraat');
    expect(abriRoadSegments([{ x: 900, z: 900 }], { roads })[0]).toBeNull();
  });
});

describe('abri-oriëntatie voor alle haltes (echte kaart)', () => {
  const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));
  const stops = city.props.filter((p) => p.kind === 'busstop');
  const segs = abriRoadSegments(stops, city);
  const index = createRoadIndex(city.roads);
  it('elke halte heeft een weg of busroute waar de open kant naartoe wijst (bekende uitzondering: busstation)', () => {
    const missing = stops.filter((s, i) => !segs[i]).map((s) => s.name);
    expect(missing).toEqual(['Hoofdstation']);
  });
  it('de open kant wijst naar een weg met dezelfde naam als de dichtstbijzijnde straat van de halte', () => {
    const bad = [];
    stops.forEach((s, i) => {
      const own = nearestRoadName(index, s.x, s.z, 30);
      const pl = abriPlacement(s, segs[i]);
      // 6 m voorbij de abri in de open richting moet de eigen straat (binnen 12 m) liggen
      const names = roadNamesNear(index, s.x + pl.tx * 6, s.z + pl.tz * 6, 12);
      if (own && !names.has(own)) bad.push(`${s.name} (${s.x}, ${s.z}): ${own} vs ${[...names].join('/')}`);
    });
    expect(bad).toEqual([]);
  });
});
