import { describe, it, expect } from 'vitest';
import { matchBridges, bridgeKind, distToBridge } from '../src/lib/gemeenteBruggen.js';
import { meterFromRow } from '../src/lib/gemeenteObjecten.js';
import { bridgeItems } from '../src/lib/interactSources.js';

const project = (lat, lon) => ({ x: lon, z: lat }); // identiteit: lon = x, lat = z
const br = (x, z, extra = {}) => ({ x, z, rot: 0, length: 10, width: 6, name: null, ...extra });

describe('bridgeKind', () => {
  it('leest het soort uit SUBSOORT', () => {
    expect(bridgeKind({ SUBSOORT: 'Basculebrug' })).toBe('b');
    expect(bridgeKind({ SUBSOORT: 'Draaibrug' })).toBe('d');
    expect(bridgeKind({ SUBSOORT: 'Ophaalbrug' })).toBe('o');
    expect(bridgeKind({ SUBSOORT: null })).toBe('v');
  });
});

describe('matchBridges', () => {
  it('geeft naam, soort en hoogte aan stukken binnen bereik; het dichtstbijzijnde is primair', () => {
    const bridges = [br(0, 0), br(0, 8), br(200, 200)];
    const r = matchBridges([{ lon: 1, lat: 1, NAAM: 'Herebrug', SUBSOORT: 'Basculebrug', DOORVAARTHOOGTE_BOVEN: 3.6 }], project, bridges);
    expect(r.matched).toBe(1);
    expect(bridges[0]).toMatchObject({ gn: 'Herebrug', bt: 'b', dh: 3.6, p: 1 });
    expect(bridges[1].gn).toBe('Herebrug');
    expect(bridges[1].p).toBeUndefined();
    expect(bridges[2].gn).toBeUndefined();
  });
  it('laat onbenoemde bruggen zonder gn/dh (0 = onbekend)', () => {
    const bridges = [br(0, 0)];
    matchBridges([{ lon: 0, lat: 1, NAAM: null, SUBSOORT: 'Draaibrug', DOORVAARTHOOGTE_BOVEN: 0 }], project, bridges);
    expect(bridges[0]).toEqual(expect.objectContaining({ bt: 'd', p: 1 }));
    expect('gn' in bridges[0]).toBe(false);
    expect('dh' in bridges[0]).toBe(false);
  });
  it('kiest per stuk de nabijste gemeentebrug en slaat te verre bruggen over', () => {
    const bridges = [br(0, 0), br(30, 0)];
    const rows = [{ lon: 0, lat: 0, NAAM: 'A', SUBSOORT: null }, { lon: 30, lat: 0, NAAM: 'B', SUBSOORT: null }, { lon: 500, lat: 500, NAAM: 'C' }];
    const r = matchBridges(rows, project, bridges);
    expect(bridges.map((b) => b.gn)).toEqual(['A', 'B']);
    expect(r).toMatchObject({ matched: 2, unmatched: 1 });
  });
  it('distToBridge meet tot de rand van het dek', () => {
    expect(distToBridge(3, 0, br(0, 0))).toBe(0);
    expect(distToBridge(8, 0, br(0, 0))).toBe(3);
  });
});

describe('bridgeItems', () => {
  it('maakt per gemeentebrug één item met naam en doorvaarthoogte', () => {
    const items = bridgeItems([br(0, 0, { gn: 'Herebrug', bt: 'b', dh: 3.6, p: 1 }), br(0, 8, { gn: 'Herebrug', bt: 'b', dh: 3.6 }), br(50, 50)], () => 0);
    expect(items).toHaveLength(1);
    const info = items[0].info();
    expect(info.titel).toBe('Herebrug');
    expect(info.omschrijving).toMatch(/Basculebrug/);
    expect(info.omschrijving).toMatch(/3,6 m/);
    expect(info.licentie).toBe('CC BY 4.0');
  });
});

describe('meterFromRow', () => {
  it('maakt een pmeter-prop', () => {
    expect(meterFromRow({ lon: 1.04, lat: 2.06 }, project)).toMatchObject({ kind: 'pmeter', x: 1, z: 2.1, src: 'gem' });
    expect(meterFromRow({ lon: 'x', lat: 1 }, project)).toBeNull();
  });
});
