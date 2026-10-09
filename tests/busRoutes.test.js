import { describe, it, expect } from 'vitest';
import { joinWays, buildBusRoutes } from '../src/lib/busRoutes.js';
import { parseOsmXml } from '../src/lib/osm.js';

describe('joinWays', () => {
  it('voegt ways in volgorde aaneen en draait ze zo nodig om', () => {
    expect(joinWays([['a', 'b'], ['c', 'b'], ['c', 'd']])).toEqual([['a', 'b', 'c', 'd']]);
  });
  it('draait de eerste way om als de tweede op zijn begin aansluit', () => {
    expect(joinWays([['b', 'a'], ['b', 'c']])).toEqual([['a', 'b', 'c']]);
  });
  it('een gat begint een nieuwe keten', () => {
    expect(joinWays([['a', 'b'], ['x', 'y'], ['y', 'z']])).toEqual([['a', 'b'], ['x', 'y', 'z']]);
  });
});

// Fixture: bus 3 over twee ways (de tweede omgekeerd), een halte naast de weg en een platform-member die wegvalt.
const xml = `<osm>
  <node id="1" lat="0" lon="0"/><node id="2" lat="0" lon="0.004"/><node id="3" lat="0" lon="0.008"/>
  <node id="9" lat="0.00005" lon="0.006"><tag k="highway" v="bus_stop"/><tag k="name" v="Halte"/></node>
  <node id="10" lat="0.01" lon="0.006"><tag k="highway" v="bus_stop"/></node>
  <way id="100"><nd ref="1"/><nd ref="2"/><tag k="highway" v="primary"/></way>
  <way id="101"><nd ref="3"/><nd ref="2"/><tag k="highway" v="primary"/></way>
  <way id="102"><nd ref="9"/><nd ref="10"/><tag k="highway" v="platform"/></way>
  <relation id="500">
    <member type="node" ref="9" role="stop"/>
    <member type="way" ref="102" role="platform"/>
    <member type="way" ref="100" role=""/>
    <member type="way" ref="101" role=""/>
    <tag k="type" v="route"/><tag k="route" v="bus"/><tag k="ref" v="3"/><tag k="name" v="Bus 3: Hoofdstation → Zernike"/>
  </relation>
  <relation id="501"><member type="way" ref="100" role=""/><tag k="type" v="route"/><tag k="route" v="tram"/></relation>
</osm>`;

describe('buildBusRoutes', () => {
  const data = parseOsmXml(xml);
  const toXZ = (n) => [n.lon * 100000, -n.lat * 100000]; // ~1 m per 1e-5 graad
  const bounds = { minX: -10, maxX: 2000, minZ: -2000, maxZ: 10 };

  it('maakt een route met punten in volgorde en de halte binnen 12 m', () => {
    const routes = buildBusRoutes(data, toXZ, { bounds });
    expect(routes).toHaveLength(1);
    expect(routes[0].ref).toBe('3');
    expect(routes[0].name).toMatch(/Bus 3/);
    expect(routes[0].points).toEqual([[0, 0], [400, 0], [800, 0]]);
    expect(routes[0].stops).toEqual([[600, -5]]);
  });
  it('knipt op de bbox en laat te korte routes weg', () => {
    expect(buildBusRoutes(data, toXZ, { bounds: { ...bounds, maxX: 450 } })[0].points).toEqual([[0, 0], [400, 0]]);
    expect(buildBusRoutes(data, toXZ, { bounds: { ...bounds, maxX: 200 } })).toEqual([]);
  });
  it('maximaal max routes', () => {
    expect(buildBusRoutes(data, toXZ, { bounds, max: 0 })).toEqual([]);
  });
});

describe('buildCity: oneway en busRoutes', async () => {
  const { buildCity } = await import('../src/lib/osm.js');
  const city = buildCity(parseOsmXml(`<osm>
    <node id="1" lat="53.2194" lon="6.5665"/><node id="2" lat="53.2194" lon="6.5675"/><node id="3" lat="53.2194" lon="6.5685"/>
    <way id="1"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/><tag k="oneway" v="yes"/></way>
    <way id="2"><nd ref="2"/><nd ref="3"/><tag k="highway" v="residential"/><tag k="oneway" v="-1"/></way>
    <way id="3"><nd ref="1"/><nd ref="3"/><tag k="highway" v="residential"/></way>
  </osm>`));
  it('schrijft oneway door; -1 keert de punten om', () => {
    expect(city.roads.map((r) => !!r.oneway)).toEqual([true, true, false]);
    expect(city.roads[1].points[0][0]).toBeGreaterThan(city.roads[1].points[1][0]);
  });
  it('heeft een busRoutes-lijst', () => {
    expect(city.busRoutes).toEqual([]);
  });
});
