import { describe, it, expect } from 'vitest';
import { parseOsmXml, buildCity, mergeTiles, findSpawn, outsideLandmarks, withBagBuildings, joinRings, linkOsmNames, segmentHeading, firstSignCode, treeTags } from '../src/lib/osm.js';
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

describe('plein uit multipolygon-relatie', () => {
  // Grote Markt: relatie met place=square + highway=pedestrian, buitenring als ongetagde way(s).
  const rx = `<osm>
    <node id="1" lat="${lat}" lon="${lon}"/><node id="2" lat="${lat}" lon="${lon + d}"/>
    <node id="3" lat="${lat + d}" lon="${lon + d}"/><node id="4" lat="${lat + d}" lon="${lon}"/>
    <way id="20"><nd ref="1"/><nd ref="2"/><nd ref="3"/></way>
    <way id="21"><nd ref="1"/><nd ref="4"/><nd ref="3"/></way>
    <way id="22"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="highway" v="pedestrian"/><tag k="area" v="yes"/><tag k="name" v="Vismarkt"/></way>
    <relation id="30"><member type="way" ref="20" role="outer"/><member type="way" ref="21" role="outer"/>
      <tag k="type" v="multipolygon"/><tag k="place" v="square"/><tag k="highway" v="pedestrian"/><tag k="name" v="Grote Markt"/></relation>
    <relation id="31"><member type="way" ref="22" role="outer"/><tag k="type" v="multipolygon"/><tag k="place" v="square"/><tag k="name" v="Vismarkt"/></relation>
    <relation id="32"><member type="way" ref="20" role="outer"/><member type="way" ref="21" role="outer"/><tag k="type" v="multipolygon"/><tag k="landuse" v="retail"/></relation>
  </osm>`;
  const parsed = parseOsmXml(rx);

  it('parseOsmXml leest relaties met leden en tags; mergeTiles ontdubbelt ze', () => {
    expect(parsed.relations).toHaveLength(3);
    expect(parsed.relations[0].members[1]).toEqual({ type: 'way', ref: '21', role: 'outer' });
    expect(parsed.relations[0].tags.name).toBe('Grote Markt');
    expect(mergeTiles([parsed, parsed]).relations).toHaveLength(3);
  });
  it('buildCity maakt een plein van de aaneengevoegde buitenring, zonder dubbel voor een way-plein', () => {
    const c = buildCity(parsed);
    expect(c.plazas.map((p) => p.name).sort()).toEqual(['Grote Markt', 'Vismarkt']);
    const gm = c.plazas.find((p) => p.name === 'Grote Markt');
    expect(gm.polygon).toHaveLength(5);
    expect(gm.polygon[0]).toEqual(gm.polygon[4]);
    expect(gm).not.toHaveProperty('wayId');
    expect(c.plazas.find((p) => p.name === 'Vismarkt')).not.toHaveProperty('wayId');
  });
  it('joinRings draait stukken om waar nodig en laat open stukken vallen', () => {
    expect(joinRings([['a', 'b', 'c'], ['a', 'd', 'c']])).toEqual([['a', 'b', 'c', 'd', 'a']]);
    expect(joinRings([['a', 'b'], ['x', 'y', 'z', 'x']])).toEqual([['x', 'y', 'z', 'x']]);
  });
});

describe('linkOsmNames', () => {
  const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
  it('zet de OSM-naam op het BAG-pand dat het OSM-centroid bevat', () => {
    const bag = [
      { id: '0014100010938867', footprint: sq(-21, 95, -8, 108), name: null },
      { id: 'buur', footprint: sq(-8, 95, 5, 108), name: null },
    ];
    const osm = [
      { name: 'Goudkantoor', landmark: null, footprint: sq(-20, 96, -9, 107) },
      { name: 'Stadhuis Groningen', landmark: 'stadhuis', footprint: sq(-6, 96, 4, 107) }, // landmark: niet koppelen
      { name: null, landmark: null, footprint: sq(-6, 96, 4, 107) },
      { name: 'Nergens', landmark: null, footprint: sq(500, 500, 510, 510) },
    ];
    const logs = [];
    expect(linkOsmNames(osm, bag, { log: (m) => logs.push(m) })).toBe(1);
    expect(logs).toEqual(['1 OSM-namen niet gekoppeld: Nergens']);
    expect(bag[0].name).toBe('Goudkantoor');
    expect(bag[1].name).toBeNull();
  });
});

describe('props uit OSM-nodes', () => {
  const at = (id, dLat, dLon, tags) => `<node id="${id}" lat="${lat + dLat}" lon="${lon + dLon}">${Object.entries(tags).map(([k, v]) => `<tag k="${k}" v="${v}"/>`).join('')}</node>`;
  const pxml = `<?xml version="1.0"?><osm version="0.6">
 <node id="1" lat="${lat}" lon="${lon - 0.001}"/><node id="2" lat="${lat}" lon="${lon + 0.001}"/>
 <way id="10"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/><tag k="name" v="Teststraat"/></way>
 ${at(20, 0.0002, 0, { natural: 'tree' })}
 ${at(21, 0.0002, 0.0002, { amenity: 'bicycle_parking', capacity: '20;30' })}
 ${at(22, 0.0002, 0.0004, { amenity: 'bicycle_parking' })}
 ${at(23, 0.0002, 0.0006, { highway: 'street_lamp' })}
 ${at(24, 0.00005, 0.0008, { highway: 'bus_stop', name: 'Grote Markt' })}
 ${at(25, 0.0002, 0.0001, { highway: 'bus_stop' })}
 ${at(26, 0.5, 0, { natural: 'tree' })}
 <node id="30" lat="${lat + 0.0003}" lon="${lon - 0.0002}"/><node id="31" lat="${lat + 0.0003}" lon="${lon - 0.0001}"/><node id="32" lat="${lat + 0.0004}" lon="${lon - 0.0001}"/>
 <way id="11"><nd ref="30"/><nd ref="31"/><nd ref="32"/><nd ref="30"/><tag k="amenity" v="bicycle_parking"/><tag k="capacity" v="400"/></way>
</osm>`;
  const city = buildCity(parseOsmXml(pxml));
  const of = (k) => city.props.filter((p) => p.kind === k);

  it('bewaart node-tags alleen bij nodes met tags', () => {
    const { nodes } = parseOsmXml(pxml);
    expect(nodes.get('20').tags.natural).toBe('tree');
    expect(nodes.get('1').tags).toBeUndefined();
  });
  it('geeft elk soort, en laat punten buiten bounds en haltes zonder naam weg', () => {
    expect(of('tree')).toHaveLength(1);
    expect(of('lamp')).toHaveLength(1);
    expect(of('busstop')).toHaveLength(1);
    expect(of('busstop')[0].name).toBe('Grote Markt');
  });
  it('parseert capacity: "20;30" → 20, ontbrekend → 10, max 60; way → centroid', () => {
    const caps = of('bikes').map((b) => b.capacity).sort((a, b) => a - b);
    expect(caps).toEqual([10, 20, 60]);
    const wayBike = of('bikes').find((b) => b.capacity === 60);
    expect(wayBike.x).toBeLessThan(0);
  });
  it('rot volgt de dichtstbijzijnde weg (oost-west → π/2) voor bikes en busstop', () => {
    expect(of('busstop')[0].rot).toBeCloseTo(Math.PI / 2, 1);
    expect(of('bikes')[0].rot).toBeCloseTo(Math.PI / 2, 1);
    expect(of('tree')[0].rot).toBeUndefined();
  });
});

describe('landmark-naam-match op multipolygon-relaties en tuinen', () => {
  const p = (i, dx, dz) => `<node id="${i}" lat="${lat + dz}" lon="${lon + dx}"/>`;
  const relXml = `<osm>${p(1, 0, 0)}${p(2, d, 0)}${p(3, d, d)}${p(4, 0, d)}${p(5, 2 * d, 2 * d)}
    <way id="20"><nd ref="1"/><nd ref="2"/><nd ref="3"/></way>
    <way id="21"><nd ref="3"/><nd ref="4"/><nd ref="1"/></way>
    <relation id="30"><member type="way" ref="20" role="outer"/><member type="way" ref="21" role="outer"/>
      <tag k="type" v="multipolygon"/><tag k="building" v="university"/><tag k="name" v="Harmoniegebouw"/></relation>
    <way id="22"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="leisure" v="garden"/><tag k="name" v="Prinsentuin"/></way>
    <way id="23"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="leisure" v="garden"/><tag k="name" v="Anders"/></way>
  </osm>`;
  const city = buildCity(parseOsmXml(relXml), { Harmoniegebouw: 'harmonie', Prinsentuin: 'prinsentuin' });
  it('relatie met building-tag: buitenringen worden samengevoegd en krijgen het landmark', () => {
    const b = city.buildings.find((x) => x.landmark === 'harmonie');
    expect(b).toBeTruthy();
    expect(b.name).toBe('Harmoniegebouw');
    expect(b.footprint).toHaveLength(5);
    expect(b.footprint[0]).toEqual(b.footprint[4]);
  });
  it('genoemde tuin wordt groen met landmark-id; andere tuinen niet', () => {
    expect(city.green.map((g) => g.landmark)).toEqual(['prinsentuin']);
  });
});

describe('wegdetails uit OSM (taak 26)', () => {
  const rd = (extra) => `<osm><node id="1" lat="${lat}" lon="${lon}"/><node id="2" lat="${lat + 5 * d}" lon="${lon}"/><node id="3" lat="${lat + 2 * d}" lon="${lon}"><tag k="highway" v="give_way"/></node><node id="4" lat="${lat + 4 * d}" lon="${lon}"><tag k="crossing" v="zebra"/></node>${extra}</osm>`;
  const city = (way) => buildCity(parseOsmXml(rd(way)));
  it('surface gaat door naar de weg', () => {
    const c = city(`<way id="20"><nd ref="1"/><nd ref="3"/><nd ref="4"/><nd ref="2"/><tag k="highway" v="residential"/><tag k="surface" v="sett"/></way>`);
    expect(c.roads[0].surface).toBe('sett');
  });
  it('parkeerzijde, gespiegeld bij oneway=-1', () => {
    const t = (extra) => city(`<way id="20"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/>${extra}</way>`).roads[0];
    expect(t('<tag k="parking:right" v="yes"/>').parking).toBe('right');
    expect(t('<tag k="parking:right" v="yes"/><tag k="oneway" v="-1"/>').parking).toBe('left');
    expect(t('<tag k="parking:both" v="no"/>').parking).toBeUndefined();
  });
  it('rode fietspaden: cycleway-tag, bicycle=designated of asfalt; klinker grijs', () => {
    const t = (extra) => city(`<way id="20"><nd ref="1"/><nd ref="2"/><tag k="highway" v="cycleway"/>${extra}</way>`).roads[0];
    expect(t('<tag k="bicycle" v="designated"/>').red).toBe(true);
    expect(t('<tag k="cycleway:left" v="lane"/><tag k="surface" v="paving_stones"/>').red).toBe(true);
    expect(t('<tag k="cycleway:surface" v="paving_stones"/><tag k="surface" v="paving_stones"/>').red).toBeUndefined();
    expect(t('<tag k="surface" v="paving_stones"/>').red).toBeUndefined(); // klinkerpad blijft grijs
    expect(t('<tag k="surface" v="asphalt"/>').red).toBe(true);
  });
  it('give_way- en zebra-nodes op de weg worden markings', () => {
    const c = city(`<way id="20"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/></way>`);
    expect(c.markings.map((m) => m.k).sort()).toEqual(['g', 'z']);
    expect(c.markings[0].w).toBe(6);
  });
});

describe('segmentHeading', () => {
  it('oost-west → π/2, noord-zuid → 0, richting-onafhankelijk', () => {
    expect(segmentHeading([0, 0], [10, 0])).toBeCloseTo(Math.PI / 2);
    expect(segmentHeading([10, 0], [0, 0])).toBeCloseTo(Math.PI / 2);
    expect(segmentHeading([0, 0], [0, 10])).toBeCloseTo(0);
    expect(segmentHeading([0, 10], [0, 0])).toBeCloseTo(0);
    expect(segmentHeading([0, 0], [10, 10])).toBeCloseTo(Math.PI / 4);
  });
});

describe('firstSignCode', () => {
  it('neemt de eerste waarde', () => {
    expect(firstSignCode('NL:B6;NL:C1')).toBe('NL:B6');
    expect(firstSignCode(undefined)).toBeNull();
  });
});

describe('straatmeubilair uit OSM', () => {
  const at = (id, dLat, dLon, tags) => `<node id="${id}" lat="${lat + dLat}" lon="${lon + dLon}">${Object.entries(tags).map(([k, v]) => `<tag k="${k}" v="${v}"/>`).join('')}</node>`;
  const fxml = `<?xml version="1.0"?><osm version="0.6">
 <node id="1" lat="${lat}" lon="${lon - 0.001}"/><node id="2" lat="${lat}" lon="${lon + 0.001}"/>
 <way id="10"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/><tag k="name" v="Teststraat"/></way>
 ${at(20, 0.0001, 0, { amenity: 'bench' })}
 ${at(21, 0.0001, 0.0001, { amenity: 'waste_basket' })}
 ${at(22, 0.0001, 0.0002, { highway: 'traffic_signals' })}
 ${at(23, 0.0001, 0.0003, { traffic_sign: 'NL:B6;NL:C1' })}
 ${at(24, 0.0001, 0.0004, { highway: 'stop' })}
 ${at(25, 0.0001, 0.0005, { highway: 'give_way' })}
 <node id="30" lat="${lat + 0.0003}" lon="${lon}"/><node id="31" lat="${lat + 0.0003}" lon="${lon + 0.0002}"/><node id="32" lat="${lat + 0.0004}" lon="${lon + 0.0002}"/><node id="33" lat="${lat + 0.0004}" lon="${lon}"/>
 <way id="11"><nd ref="30"/><nd ref="31"/><nd ref="32"/><nd ref="33"/><nd ref="30"/><tag k="landuse" v="flowerbed"/></way>
 <node id="40" lat="${lat + 0.002}" lon="${lon}"/><node id="41" lat="${lat + 0.002}" lon="${lon + 0.004}"/><node id="42" lat="${lat + 0.004}" lon="${lon + 0.004}"/><node id="43" lat="${lat + 0.004}" lon="${lon}"/>
 <way id="12"><nd ref="40"/><nd ref="41"/><nd ref="42"/><nd ref="43"/><nd ref="40"/><tag k="leisure" v="garden"/></way>
</osm>`;
  const city = buildCity(parseOsmXml(fxml));
  const of = (k) => city.props.filter((p) => p.kind === k);
  it('geeft bankje, prullenbak en verkeerslicht; rot alleen waar het zin heeft', () => {
    expect(of('bench')).toHaveLength(1);
    expect(of('bench')[0].rot).toBeCloseTo(Math.PI / 2, 1);
    expect(of('bin')).toHaveLength(1);
    expect(of('bin')[0].rot).toBeUndefined();
    expect(of('signal')).toHaveLength(1);
  });
  it('borden: eerste code, stop → B7, give_way → B6', () => {
    expect(of('sign').map((s) => s.code).sort()).toEqual(['NL:B6', 'NL:B6', 'NL:B7']);
  });
  it('perk: alleen kleine polygonen (< 400 m²)', () => {
    expect(of('flowerbed')).toHaveLength(1);
    expect(of('flowerbed')[0].polygon.length).toBeGreaterThanOrEqual(5);
  });
});

describe('treeTags', () => {
  it('neemt species, genus en height mee, en niets anders', () => {
    expect(treeTags({ natural: 'tree', species: 'Tilia cordata', genus: 'Tilia', leaf_type: 'broadleaved', height: '8,5', denotation: 'avenue' }))
      .toEqual({ species: 'Tilia cordata', genus: 'Tilia', height: 8.5 });
  });
  it('geeft undefined zonder soortgegevens en negeert ongeldige hoogte', () => {
    expect(treeTags({ natural: 'tree', denotation: 'urban' })).toBeUndefined();
    expect(treeTags({ natural: 'tree', height: 'hoog' })).toBeUndefined();
  });
});
