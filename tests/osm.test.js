import { describe, it, expect } from 'vitest';
import { parseOsmXml, buildCity, mergeTiles, findSpawn, outsideLandmarks, withBagBuildings } from '../src/lib/osm.js';
import { ORIGIN, BBOX, project } from '../src/lib/coords.js';
import { pointInPolygon } from '../src/lib/polygon.js';

const d = 0.0001; // ~11 m noord-zuid, ~6,7 m oost-west
const lat = ORIGIN.lat, lon = ORIGIN.lon;
const xml = `<?xml version="1.0"?><osm version="0.6">
 <node id="1" lat="${lat}" lon="${lon}"/>
 <node id="2" lat="${lat}" lon="${lon + d}"/>
 <node id="3" lat="${lat + d}" lon="${lon + d}"/>
 <node id="4" lat="${lat + d}" lon="${lon}"/>
 <node id="5" lat="${lat + 3 * d}" lon="${lon}"/>
 <way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>
   <tag k="building" v="yes"/><tag k="building:levels" v="3"/><tag k="name" v="Testhuis"/></way>
 <way id="11"><nd ref="1"/><nd ref="5"/><tag k="highway" v="residential"/><tag k="name" v="Teststraat"/></way>
 <way id="12"><nd ref="1"/><nd ref="2"/><nd ref="3"/><tag k="building" v="yes"/></way>
 <way id="13"><nd ref="1"/><nd ref="999"/><tag k="highway" v="service"/></way>
 <way id="14"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="natural" v="water"/></way>
</osm>`;

describe('parseOsmXml', () => {
  it('leest nodes en ways met tags', () => {
    const { nodes, ways } = parseOsmXml(xml);
    expect(nodes.size).toBe(5);
    expect(nodes.get('1').lat).toBeCloseTo(lat);
    const w = ways.find((w) => w.id === '10');
    expect(w.nodeIds).toEqual(['1', '2', '3', '4', '1']);
    expect(w.tags.building).toBe('yes');
    expect(w.tags['building:levels']).toBe('3');
  });
  it('way met één nd en één tag wordt ook een array', () => {
    const { ways } = parseOsmXml(`<osm><node id="1" lat="1" lon="1"/><way id="2"><nd ref="1"/><tag k="highway" v="service"/></way></osm>`);
    expect(ways[0].nodeIds).toEqual(['1']);
    expect(ways[0].tags.highway).toBe('service');
  });
});

describe('mergeTiles', () => {
  it('mergeTiles ontdubbelt ways op id', () => {
    const a = parseOsmXml(xml), b = parseOsmXml(xml);
    const m = mergeTiles([a, b]);
    expect(m.ways).toHaveLength(5);
    expect(m.nodes.size).toBe(5);
  });
});

describe('buildCity', () => {
  const data = parseOsmXml(xml);
  const city = buildCity(data, { Testhuis: 'testhuis' });

  it('gebouw met gesloten ring, hoogte en landmark-markering', () => {
    expect(city.buildings).toHaveLength(1);
    const b = city.buildings[0];
    expect(b.height).toBeCloseTo(9.6);
    expect(b.landmark).toBe('testhuis');
    expect(b.footprint[0]).toEqual([0, 0]);
    expect(b.footprint).toHaveLength(5);
  });
  it('open ring als gebouw wordt overgeslagen en geteld', () => {
    expect(city.stats.skippedOpen).toBe(1);
  });
  it('weg met onbekende node wordt afgekapt tot bestaande nodes, te kort → overgeslagen', () => {
    expect(city.roads.map((r) => r.name)).toEqual(['Teststraat']);
    expect(city.stats.skippedMissingNodes).toBe(1);
  });
  it('weg heeft kind, width, punten afgerond op 0,1 m', () => {
    const r = city.roads[0];
    expect(r.kind).toBe('residential');
    expect(r.width).toBe(6);
    expect(r.points[1][1]).toBeCloseTo(-33.4, 1);
    for (const p of r.points) for (const v of p) expect(Math.round(v * 10) / 10).toBe(v);
  });
  it('water als polygon', () => {
    expect(city.water).toHaveLength(1);
    expect(city.water[0].polygon).toHaveLength(5);
  });
  it('spawn ligt niet in een gebouw of water', () => {
    for (const b of city.buildings) expect(pointInPolygon([city.spawn.x, city.spawn.z], b.footprint)).toBe(false);
    for (const w of city.water) expect(pointInPolygon([city.spawn.x, city.spawn.z], w.polygon)).toBe(false);
  });
  it('origin is ORIGIN', () => {
    expect(city.origin).toEqual(ORIGIN);
  });
  it('bounds zijn de geprojecteerde BBOX en bevatten (0,0)', () => {
    const sw = project(BBOX.minLat, BBOX.minLon), ne = project(BBOX.maxLat, BBOX.maxLon);
    expect(city.bounds.minX).toBeCloseTo(sw.x, 1);
    expect(city.bounds.maxZ).toBeCloseTo(sw.z, 1);
    expect(city.bounds.maxX).toBeCloseTo(ne.x, 1);
    expect(city.bounds.minZ).toBeCloseTo(ne.z, 1);
    expect(city.bounds.minX).toBeLessThan(0);
    expect(city.bounds.maxX).toBeGreaterThan(0);
    expect(city.bounds.minZ).toBeLessThan(0);
    expect(city.bounds.maxZ).toBeGreaterThan(0);
  });
});

describe('landmark als genoemd punt', () => {
  it('markeert het gebouw rond een genoemd node', () => {
    const x2 = `<osm><node id="1" lat="${lat}" lon="${lon}"/><node id="2" lat="${lat}" lon="${lon + d}"/>
      <node id="3" lat="${lat + d}" lon="${lon + d}"/><node id="4" lat="${lat + d}" lon="${lon}"/>
      <node id="5" lat="${lat + d / 2}" lon="${lon + d / 2}"><tag k="name" v="Raadhuis"/></node>
      <way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="building" v="yes"/></way></osm>`;
    const c = buildCity(parseOsmXml(x2), { Raadhuis: 'raadhuis' });
    expect(c.buildings[0].landmark).toBe('raadhuis');
  });
});

describe('findSpawn', () => {
  const road = (pts, group = 'road') => ({ group, width: 6, points: pts });
  const box = (x0, z0, x1, z1) => ({ footprint: [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]] });

  it('staat op de weg met heading langs de weg', () => {
    const city = { roads: [road([[-50, 30], [50, 30]])], buildings: [], water: [] };
    const s = findSpawn(city);
    expect(s.z).toBe(30);
    expect(Math.abs(Math.sin(s.heading))).toBeCloseTo(1, 2); // oost of west
  });
  it('verwerpt een weg met een gebouw 3 m voor de auto en kiest een vrije weg', () => {
    const city = {
      roads: [road([[0, 30], [0, 10]]), road([[200, 30], [300, 30]])],
      buildings: [box(-20, 14, 20, 16), box(-20, 24, 20, 26)],
      water: [],
    };
    const s = findSpawn(city);
    expect(s.x).toBeGreaterThan(100);
  });
  it('eist een vrije corridor van 45 m vooruit (gebouw op 40 m wordt verworpen)', () => {
    const city = {
      roads: [road([[-100, 30], [100, 30]]), road([[0, 300], [0, 200]])],
      buildings: [box(40, 20, 42, 40), box(-42, 20, -40, 40)],
      water: [],
    };
    const s = findSpawn(city);
    expect(s.z).toBeGreaterThan(100); // de weg op z=30 heeft aan beide kanten een gebouw binnen 45 m
  });
  it('negeert voetgangerswegen', () => {
    const city = { roads: [road([[0, 30], [0, 10]], 'pedestrian')], buildings: [], water: [] };
    const s = findSpawn(city);
    expect(s.heading).toBe(0); // spiraal-fallback
  });
});

describe('BAG-gebouwen naast OSM-landmarks', () => {
  const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
  const landmark = { id: 1, name: 'Toren', height: 90, landmark: 'toren', footprint: sq(0, 0, 10, 10) };
  const osmHouse = { id: 2, name: null, height: 9, landmark: null, footprint: sq(50, 50, 60, 60) };

  it('outsideLandmarks laat panden met centroid in een landmark vallen', () => {
    const bag = [{ id: 'a', footprint: sq(2, 2, 8, 8) }, { id: 'b', footprint: sq(20, 0, 30, 10) }];
    const { kept, dropped } = outsideLandmarks(bag, [landmark]);
    expect(kept.map((b) => b.id)).toEqual(['b']);
    expect(dropped).toBe(1);
  });
  it('withBagBuildings: alleen landmark-OSM-gebouwen + BAG-meta, spawn opnieuw vrij', () => {
    const city = {
      roads: [{ group: 'road', points: [[-100, 30], [100, 30]] }],
      buildings: [landmark, osmHouse], water: [], spawn: { x: 0, z: 30, heading: 0 },
    };
    const bag = { id: 'c', footprint: sq(-3, 25, 3, 35), source: 'bag', landmark: null };
    withBagBuildings(city, [bag]);
    expect(city.buildings).toEqual([landmark, bag]);
    expect(pointInPolygon([city.spawn.x, city.spawn.z], bag.footprint)).toBe(false);
  });
});
