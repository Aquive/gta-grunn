import { describe, it, expect } from 'vitest';
import { parseCsvLine, headerIndex, toSeconds, splitStopName, destinationLabel, resolveHeadsign, cleanStopName, boundsToLatLon, activeServices, typicalWeekday, buildGtfsLines } from '../src/lib/gtfs.js';
import { project } from '../src/lib/coords.js';

describe('gtfs csv en namen', () => {
  it('parseert aanhalingstekens en escapes', () => {
    expect(parseCsvLine('a,"b,c","d ""e""",')).toEqual(['a', 'b,c', 'd "e"', '']);
    expect(headerIndex('﻿trip_id,stop_id')).toEqual({ trip_id: 0, stop_id: 1 });
  });
  it('tijden boven 24 uur', () => {
    expect(toSeconds('25:10:00')).toBe(90600);
    expect(toSeconds('x')).toBeNaN();
  });
  it('splitst plaats en haltenaam', () => {
    expect(splitStopName('Groningen, Eikenlaan')).toEqual({ place: 'Groningen', name: 'Eikenlaan' });
    expect(splitStopName('[Groningen] busstation')).toEqual({ place: 'Groningen', name: 'busstation' });
    expect(splitStopName('Hoofdstation')).toEqual({ place: '', name: 'Hoofdstation' });
  });
  it('bestemming: thuisplaats valt weg, buiten de stad alleen de plaats', () => {
    expect(destinationLabel('Groningen, Hoofdstation uitstaphalte ZZ')).toBe('Hoofdstation');
    expect(destinationLabel('Zoutkamp, Marnestraat')).toBe('Zoutkamp');
    expect(destinationLabel('Selwerd - Korreweg')).toBe('Selwerd - Korreweg');
  });
  it('kale of afgekapte headsign valt terug op de laatste halte', () => {
    expect(resolveHeadsign('Groningen', 'Groningen, Hoofdstation (Perron A4)')).toBe('Hoofdstation');
    expect(resolveHeadsign('Zernike via', 'Zuidhorn, Station')).toBe('Zuidhorn');
    expect(resolveHeadsign('Emmen', 'Emmen, Busstation')).toBe('Emmen');
  });
  it('haltenaam zonder perron en afkortingen', () => {
    expect(cleanStopName('Westerhaven (Perron C)')).toEqual({ name: 'Westerhaven', platform: 'C' });
    expect(cleanStopName('Verl. Visserstraat').name).toBe('Verlengde Visserstraat');
  });
});

describe('gtfs dienstregeling', () => {
  it('bounds → lat/lon met marge', () => {
    const b = boundsToLatLon({ minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, 0);
    expect(b.minLat).toBeLessThan(53.2194); expect(b.maxLat).toBeGreaterThan(53.2194);
    expect(b.minLon).toBeLessThan(6.5665); expect(b.maxLon).toBeGreaterThan(6.5665);
  });
  it('actieve diensten: toevoegen en uitzonderen', () => {
    const rows = [{ service_id: 'a', date: '20261013', exception_type: '1' }, { service_id: 'b', date: '20261013', exception_type: '1' }, { service_id: 'b', date: '20261013', exception_type: '2' }, { service_id: 'c', date: '20261014', exception_type: '1' }];
    expect([...activeServices(rows, '20261013')]).toEqual(['a']);
  });
  it('typische werkdag is een dinsdag binnen de feed', () => {
    expect(typicalWeekday('20261010', '20261212')).toBe('20261013');
    expect(typicalWeekday('20261010', '20261011')).toBe('20261010');
  });
  it('bouwt lijnen, richtingen, frequentie en haltevolgorde', () => {
    const p = project(53.2194, 6.5665);
    const stops = new Map([['s1', { name: 'A (Perron B)', place: 'Groningen', lat: 53.2194, lon: 6.5665 }], ['s2', { name: 'B', place: 'Groningen', lat: 53.2204, lon: 6.5665 }]]);
    const routes = new Map([['r', { ref: '3', agency: 'Qbuzz', color: '#1078be', textColor: '#fff', longName: 'x' }]]);
    const trips = new Map(), calls = new Map();
    for (let i = 0; i < 12; i++) { // 12 ritten tussen 08:00 en 19:00 → 1 per uur
      trips.set(`t${i}`, { route: 'r', headsign: 'Groningen', dir: 0, lastStop: 'Groningen, Hoofdstation' });
      calls.set(`t${i}`, [{ seq: 5, stop: 's2', dep: 28800 + i * 3000 }, { seq: 1, stop: 's1', dep: 28000 + i * 3000 }]);
    }
    const out = buildGtfsLines({ stops, routes, trips, calls, date: '20261013' });
    expect(out.lines).toHaveLength(1);
    const d = out.lines[0].dirs[0];
    expect(d.headsign).toBe('Hoofdstation');
    expect(d.perHour).toBeGreaterThan(0.9);
    expect(d.stops.map((i) => out.stops[i].name)).toEqual(['A', 'B']);
    expect(out.stops[0].platform).toBe('B');
    expect(out.stops[0].lines).toEqual(['3']);
    expect(out.stops[0].x).toBeCloseTo(p.x, 0);
  });
});
