import { describe, it, expect } from 'vitest';
import { extractTurnRestrictions } from '../src/lib/turnRestrictions.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { turnAllowed } from '../src/lib/turnRestrictions.js';
import { parseOsmXml } from '../src/lib/osm.js';
import { ORIGIN, project } from '../src/lib/coords.js';
import { matchBusRoute } from '../src/lib/gtfsMatch.js';
import { busLayover, createTraffic, mulberry32 } from '../src/lib/traffic.js';

const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });
// kruispunt op (0,0): W, O, N (z<0), Z
const cross = (extra = {}) => [road([[-100, 0], [0, 0]], extra.W), road([[0, 0], [100, 0]]), road([[0, 0], [0, -100]]), road([[0, 0], [0, 100]])];
const inEdge = (g, x) => g.edges.findIndex((e) => g.nodes[e.from].x === x && g.nodes[e.to].x === 0 && g.nodes[e.to].z === 0);
const outEdge = (g, x, z) => g.edges.findIndex((e) => g.nodes[e.from].x === 0 && g.nodes[e.from].z === 0 && g.nodes[e.to].x === x && g.nodes[e.to].z === z);

describe('afslagverboden: waarom een record niet (volledig) op de graaf komt', () => {
  it('peiling-terugval: het buurpunt in de kaart is een ander punt dan in OSM (zelfde weg) -> toch opgelost', () => {
    // OSM-buurpunt van de to-weg ligt 200 m noordelijk, in de kaart is er een tussenpunt op 100 m (zelfde peiling)
    const g = buildRoadGraph(cross(), { turns: [{ at: [0, 0], from: [-250, 0], to: [0, -200], type: 'no' }] });
    expect(g.turns.resolved).toBe(1);
    expect(g.turns.unresolved).toHaveLength(0);
    expect(turnAllowed(g, 'car', inEdge(g, -100), outEdge(g, 0, -100))).toBe(false);
    expect(turnAllowed(g, 'car', inEdge(g, -100), outEdge(g, 100, 0))).toBe(true);
  });
  it('geen valse treffer: een buurpunt in een andere richting (>20 graden) wordt niet geraden', () => {
    const g = buildRoadGraph(cross(), { turns: [{ at: [0, 0], from: [-80, -40], to: [0, -100], type: 'no' }] }); // 27 graden naast W
    expect(g.turns.resolved).toBe(0);
    expect(g.turns.moot).toHaveLength(1);
    expect(turnAllowed(g, 'car', inEdge(g, -100), outEdge(g, 0, -100))).toBe(true);
  });
  it('from-weg staat niet op de autograaf (voetgangersstraat/fietspad/link): irrelevant (moot), geen fout', () => {
    const roads = [...cross().slice(1), road([[-100, 0], [0, 0]], { group: 'pedestrian', access: 'none' })];
    const g = buildRoadGraph(roads, { turns: [{ at: [0, 0], from: [-100, 0], to: [0, -100], type: 'only', cls: ['car', 'bus'] }] });
    expect(g.turns.moot).toHaveLength(1);
    expect(g.turns.unresolved).toHaveLength(0);
  });
  it('no_* naar een weg die niet bestaat is moot; only_* naar een ontbrekende weg blijft onopgelost (zou alles verbieden)', () => {
    const turns = [
      { at: [0, 0], from: [-100, 0], to: [70, 70], type: 'no' },
      { at: [0, 0], from: [-100, 0], to: [70, 70], type: 'only' },
    ];
    const g = buildRoadGraph(cross(), { turns });
    expect(g.turns.moot).toHaveLength(1);
    expect(g.turns.unresolved).toHaveLength(1);
    expect(g.turns.unresolved[0].type).toBe('only');
  });
  it('de drie echte gevallen (Vismarkt, Eeldersingel, Hereweg-zuid): from-weg is voetgangersstraat, link of fietspad = overgeslagen als moot', () => {
    const lat = ORIGIN.lat, lon = ORIGIN.lon, d = 0.0005;
    const rel = (id, fromWay, restr = 'only_straight_on') => `<relation id="${id}"><member type="way" ref="${fromWay}" role="from"/><member type="node" ref="2" role="via"/><member type="way" ref="11" role="to"/><tag k="type" v="restriction"/><tag k="restriction" v="${restr}"/></relation>`;
    const xml = `<osm><node id="1" lat="${lat}" lon="${lon - d}"/><node id="2" lat="${lat}" lon="${lon}"/><node id="3" lat="${lat}" lon="${lon + d}"/>
      <way id="10"><nd ref="1"/><nd ref="2"/><tag k="highway" v="pedestrian"/></way>
      <way id="12"><nd ref="1"/><nd ref="2"/><tag k="highway" v="cycleway"/></way>
      <way id="13"><nd ref="1"/><nd ref="2"/><tag k="highway" v="secondary_link"/></way>
      <way id="14"><nd ref="1"/><nd ref="2"/><tag k="highway" v="secondary"/></way>
      <way id="11"><nd ref="2"/><nd ref="3"/><tag k="highway" v="secondary"/></way>
      ${rel(100, 10)}${rel(101, 12)}${rel(102, 13)}${rel(103, 14)}</osm>`;
    const r = extractTurnRestrictions(parseOsmXml(xml), project);
    expect(r.moot).toBe(3);
    expect(r.list).toHaveLength(1); // alleen de echte autoweg
  });
  it('from/to-weg buiten de OSM-data wordt overgeslagen mét reden', () => {
    const lat = ORIGIN.lat, lon = ORIGIN.lon;
    const xml = `<osm><node id="2" lat="${lat}" lon="${lon}"/><node id="3" lat="${lat}" lon="${lon + 0.001}"/>
      <way id="11"><nd ref="2"/><nd ref="3"/><tag k="highway" v="residential"/></way>
      <relation id="100"><member type="way" ref="99" role="from"/><member type="node" ref="2" role="via"/><member type="way" ref="11" role="to"/><tag k="type" v="restriction"/><tag k="restriction" v="no_left_turn"/></relation></osm>`;
    const r = extractTurnRestrictions(parseOsmXml(xml), project);
    expect(r.skipped).toBe(1);
    expect(r.reasons[0].why).toMatch(/buiten de OSM-data/);
  });
});

describe('busrijstrook tegen de eenrichting in (oneway:psv=no)', () => {
  // rijbaan van 10 m breed (|z| <= 5), as op z=-1: de eenrichtingsstrook en de OV-tegenstrook moeten elk in hun eigen helft
  const roadAt = (x, z) => Math.abs(z) <= 5;
  it('de contra-kant volgt de BGT-rijbaan (niet de vaste standaardstrook) en ligt links van de eenrichtingsstrook', () => {
    const r = road([[0, -1], [100, -1]], { oneway: true, contra: 'psv', width: 6 });
    const g = buildRoadGraph([r], { roadAt });
    const fwd = g.edges.find((e) => e.dir === 1), back = g.edges.find((e) => e.dir === -1);
    expect(back.contra).toBe(true);
    expect(back.off).toBeTruthy(); // gepast op de rijbaan
    const zAtMid = (e) => e.points[e.points.length >> 1][1];
    // vooruit rijdt naar +x (rechts = +z), terug naar -x (rechts = -z): de strook van de bus ligt aan de andere kant van de eenrichtingsstrook
    expect(zAtMid(back)).toBeLessThan(zAtMid(fwd));
    // binnen de rijbaan met marge voor de busbreedte
    for (const [, z] of back.points) expect(Math.abs(z)).toBeLessThanOrEqual(5 - 0.9);
  });
});

describe('bussen en GTFS-richtingen', () => {
  it('lijn 8 terugrichting: een richting zonder ritten (Hoogkerk dorp, 0/u) wint niet van de echte dienst', () => {
    const stops = [0, 100, 200, 300].map((x, i) => ({ id: 's' + i, name: 'h' + i, x, z: 0, lines: ['8'] }));
    const gtfs = { stops, lines: [{ ref: '8', color: null, dirs: [
      { headsign: 'De Wijert', perHour: 2, stops: [0, 1, 2, 3] },
      { headsign: 'Hoogkerk dorp', perHour: 0, stops: [0, 1, 2, 3] },
    ] }] };
    const route = { ref: '8', name: 'Bus 8: Groningen Station Europapark => Groningen P+R Hoogkerk A7', points: [[0, 0], [300, 0]] };
    const m = matchBusRoute(route, gtfs);
    expect(m.dest).toBe('De Wijert');
    expect(m.perHour).toBe(2);
  });
  it('is er maar één richting (ook zonder ritten), dan blijft die staan', () => {
    const gtfs = { stops: [], lines: [{ ref: '8', color: null, dirs: [{ headsign: 'X', perHour: 0, stops: [] }] }] };
    expect(matchBusRoute({ ref: '8', name: '', points: [[0, 0], [1, 0]] }, gtfs).dest).toBe('X');
  });
});

describe('busdrukte op gedeelde assen', () => {
  it('busLayover: keertijd zodat een korte route niet vaker rijdt dan de dienstregeling', () => {
    expect(busLayover(2, 1, 2100)).toBe(Math.round(1800 - 2100 / 5)); // 2 ritten/u, 1 bus: een rit per 30 min
    expect(busLayover(4, 2, 2100)).toBe(Math.round(1800 - 420)); // 2 bussen op 4 ritten/u: elk een rit per 30 min
    expect(busLayover(10, 1, 20000)).toBe(0); // lange route: rijdt al langzamer dan de dienstregeling
    expect(busLayover(null, 1, 2100)).toBe(0);
    expect(busLayover(0, 1, 2100)).toBe(0);
  });
  it('een bus keert aan het routeeinde en komt pas na de keertijd terug (rit per uur begrensd)', () => {
    const g = buildRoadGraph([road([[-2000, 0], [2000, 0]], { name: 'A' })]);
    const route = { ref: '1', points: [[-1000, 0], [-900, 0]], count: 1, perHour: 2 };
    const t = createTraffic(g, { cars: 0, bikes: 0, buses: [route], rng: mulberry32(3), center: { x: -2000, z: 0 } });
    const bus = t.agents.find((a) => a.kind === 'bus');
    expect(t.routes[0].layover).toBeGreaterThan(1000);
    const rides = (tr, b) => { // hoe vaak de bus in een uur opnieuw aan de route begint
      let starts = 0, prev = b.t;
      for (let i = 0; i < 30 * 3600; i++) { tr.step(1 / 30, { x: -2000, z: 0, heading: 0 }); if (b.t < prev - 50) starts++; prev = b.t; }
      return starts;
    };
    expect(rides(t, bus)).toBeLessThanOrEqual(3); // 2 ritten/u -> ~2 per uur
    const free = createTraffic(g, { cars: 0, bikes: 0, buses: [{ ...route, perHour: null }], rng: mulberry32(3), center: { x: -2000, z: 0 } });
    expect(rides(free, free.agents.find((a) => a.kind === 'bus'))).toBeGreaterThan(20); // zonder keertijd veel te vaak
  }, 120000);
});
