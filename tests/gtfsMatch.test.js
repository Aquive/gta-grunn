import { describe, it, expect } from 'vitest';
import { normRef, osmEnds, nameOverlap, orderScore, matchBusRoute, busLabels, gtfsStopFor, applyGtfsStopNames } from '../src/lib/gtfsMatch.js';

// route langs de x-as van 0 tot 1000 m; GTFS-haltes op 100, 400, 800 m
const points = [[0, 0], [1000, 0]];
const gstops = [{ id: 'a', name: 'Noord', x: 100, z: 5, lines: ['3'] }, { id: 'b', name: 'Midden', x: 400, z: -4, lines: ['3'] }, { id: 'c', name: 'Zuid', x: 800, z: 2, lines: ['3', '8'] }];
const gtfs = {
  stops: gstops,
  lines: [{ ref: '3', color: '#1078be', dirs: [
    { headsign: 'Leek Oostindie', perHour: 2, stops: [2, 1, 0] },
    { headsign: 'Ruischerbrug', perHour: 4, stops: [0, 1, 2] },
  ] }],
};

describe('gtfsMatch', () => {
  it('normaliseert refs', () => { expect(normRef('075')).toBe('75'); expect(normRef(' 3 ')).toBe('3'); expect(normRef(null)).toBe(''); });
  it('haalt eindpunten uit de OSM-naam', () => {
    expect(osmEnds('Bus 3: Leek Oostindie => Groningen Ruischerbrug')).toEqual({ from: 'Leek Oostindie', to: 'Ruischerbrug' });
    expect(osmEnds('Bus 3')).toEqual({ from: null, to: null });
  });
  it('woordoverlap negeert opvulwoorden', () => {
    expect(nameOverlap('Lauwersoog', 'Lauwersoog Veerhaven')).toBe(1);
    expect(nameOverlap('Hoofdstation', 'Station Noord')).toBe(0);
  });
  it('volgorde van haltes langs de route: +1 gelijk, -1 tegengesteld, null bij te weinig', () => {
    expect(orderScore(points, [0, 1, 2], gstops)).toBe(1);
    expect(orderScore(points, [2, 1, 0], gstops)).toBe(-1);
    expect(orderScore(points, [0, 1], gstops)).toBeNull();
  });
  it('koppelt op ref en kiest de richting op bestemming en haltevolgorde', () => {
    const m = matchBusRoute({ ref: '3', name: 'Bus 3: Leek Oostindie => Groningen Ruischerbrug', points }, gtfs);
    expect(m).toMatchObject({ ref: '3', dest: 'Ruischerbrug', source: 'gtfs', color: '#1078be' });
  });
  it('haltevolgorde beslist als de OSM-naam niets zegt', () => {
    const rev = [[1000, 0], [0, 0]];
    expect(matchBusRoute({ ref: '3', name: 'Bus 3', points }, gtfs).dest).toBe('Ruischerbrug');
    expect(matchBusRoute({ ref: '3', name: 'Bus 3', points: rev }, gtfs).dest).toBe('Leek Oostindie');
  });
  it('zonder GTFS-lijn: OSM-ref en OSM-bestemming als terugval', () => {
    const m = matchBusRoute({ ref: '075', name: 'Flixbus 075: Amsterdam Sloterdijk => Hamburg ZOB', points }, gtfs);
    expect(m).toMatchObject({ ref: '075', dest: 'Hamburg ZOB', source: 'osm' });
    expect(busLabels([{ ref: '9', name: null, points }], null)[0]).toMatchObject({ ref: '9', dest: '', source: 'osm' });
  });
  it('haltenaam uit GTFS binnen bereik, voorkeur voor dezelfde naam', () => {
    expect(gtfsStopFor({ x: 105, z: 0, name: 'Noord' }, gtfs)).toMatchObject({ name: 'Noord', lines: ['3'] });
    expect(gtfsStopFor({ x: 600, z: 0 }, gtfs)).toBeNull();
    const twin = { stops: [{ id: '1', name: 'Anders', x: 0, z: 0, lines: [] }, { id: '2', name: 'Westerhaven', x: 6, z: 0, lines: [] }] };
    expect(gtfsStopFor({ x: 0, z: 0, name: 'Westerhaven' }, twin).name).toBe('Westerhaven');
  });
  it('past namen toe op busstop-props', () => {
    const props = [{ kind: 'busstop', x: 402, z: 0, name: 'Oud' }, { kind: 'tree', x: 0, z: 0 }, { kind: 'busstop', x: 5000, z: 0, name: 'Ver' }];
    expect(applyGtfsStopNames(props, gtfs)).toBe(1);
    expect(props[0]).toMatchObject({ name: 'Midden', lines: ['3'] });
    expect(props[2].name).toBe('Ver');
  });
});
