import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { abriRoadSegments, abriPlacement, placeAbris, isVehicleRoad } from '../src/lib/abriPlacement.js';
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

describe('abriRoadSegments: naamloze rijweg als terugval', () => {
  const roads = [
    { name: null, group: 'road', points: [[-50, 20], [50, 20]] },
    { name: null, group: 'pedestrian', points: [[-50, 5], [50, 5]] },
  ];
  it('kiest de naamloze rijweg (niet het voetpad) binnen 60 m als er geen benoemde weg is', () => {
    const [seg] = abriRoadSegments([{ x: 0, z: 0 }], { roads });
    expect(seg.point[1]).toBe(20);
    expect(abriPlacement({ x: 0, z: 0 }, seg).tz).toBeGreaterThan(0);
  });
  it('niets binnen 60 m: geen segment', () => {
    expect(abriRoadSegments([{ x: 0, z: -100 }], { roads })[0]).toBeNull();
  });
});

describe('abri-oriëntatie voor alle haltes (echte kaart)', () => {
  const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));
  const stops = city.props.filter((p) => p.kind === 'busstop');
  const segs = abriRoadSegments(stops, city);
  const pls = placeAbris(stops, city);
  const index = createRoadIndex(city.roads.filter(isVehicleRoad));
  it('elke halte heeft een weg of busroute waar de open kant naartoe wijst (ook het busstation)', () => {
    const missing = stops.filter((s, i) => !segs[i]).map((s) => s.name);
    expect(missing).toEqual([]);
  });
  it('Hoofdstation (-26, 1060.8) kijkt naar de naamloze busway, niet naar de OSM-rotatie', () => {
    const i = stops.findIndex((s) => s.z > 1000 && s.name === 'Hoofdstation');
    expect(segs[i]).not.toBeNull();
    expect(segs[i].name).toBe('(naamloos)');
    expect(segs[i].dist).toBeLessThan(60);
    expect(pls[i].fallback).toBeUndefined();
  });
  it('de open kant wijst naar een rijweg met dezelfde naam als de dichtstbijzijnde straat van de halte', () => {
    const bad = [];
    stops.forEach((s, i) => {
      const own = nearestRoadName(index, s.x, s.z, 30);
      const pl = pls[i], fx = Math.sin(pl.face), fz = Math.cos(pl.face);
      // 6 m voorbij de abri in de open richting moet de eigen straat (binnen 12 m) liggen
      const names = roadNamesNear(index, pl.ax + fx * 6, pl.az + fz * 6, 12);
      if (own && !names.has(own)) bad.push(`${s.name} (${s.x}, ${s.z}): ${own} vs ${[...names].join('/')}`);
    });
    expect(bad).toEqual([]);
  });
});
