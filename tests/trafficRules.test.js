import { describe, it, expect } from 'vitest';
import { barrierAccess, combineAccess, contraAccess } from '../src/lib/access.js';
import { restrictionClasses, extractTurnRestrictions, resolveTurns, turnAllowed } from '../src/lib/turnRestrictions.js';
import { buildRoadGraph, strongCoreTurns } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';
import { parseOsmXml, buildCity } from '../src/lib/osm.js';
import { applyVcpTurnOverrides } from '../src/lib/vcpOverrides.js';
import { ORIGIN, project } from '../src/lib/coords.js';

const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });

describe('barrières en toegang', () => {
  it('paaltje sluit motorverkeer af, bussluis laat alleen bussen door, hek is open tenzij getagd', () => {
    expect(barrierAccess({ barrier: 'bollard' })).toBe('none');
    expect(barrierAccess({ barrier: 'bollard', bollard: 'rising' })).toBe('none');
    expect(barrierAccess({ barrier: 'bus_trap' })).toBe('bus');
    expect(barrierAccess({ barrier: 'bollard', motor_vehicle: 'yes' })).toBeNull();
    expect(barrierAccess({ barrier: 'bollard', psv: 'yes' })).toBe('psv');
    expect(barrierAccess({ barrier: 'gate' })).toBeNull();
    expect(barrierAccess({ barrier: 'lift_gate', access: 'private' })).toBe('none');
    expect(barrierAccess({ barrier: 'lift_gate', access: 'private', taxi: 'yes' })).toBe('taxi');
    expect(barrierAccess({ barrier: 'kerb' })).toBeNull();
  });
  it('combineAccess neemt per klasse de strengste', () => {
    expect(combineAccess('all', 'none')).toBe('none');
    expect(combineAccess('all', 'bus')).toBe('bus');
    expect(combineAccess('psv', 'bus')).toBe('bus');
    expect(combineAccess('psv', 'taxi')).toBe('taxi');
    expect(combineAccess('dest', 'psv')).toBe('taxi');
    expect(combineAccess('all', 'dest')).toBe('dest');
    expect(combineAccess('all', null)).toBe('all');
  });
  it('contraAccess: oneway:psv=no geeft een busbaan tegen de eenrichting in', () => {
    expect(contraAccess({ oneway: 'yes', 'oneway:psv': 'no' })).toBe('psv');
    expect(contraAccess({ oneway: 'yes', 'oneway:bus': 'no' })).toBe('bus');
    expect(contraAccess({ oneway: 'yes', 'oneway:bicycle': 'no' })).toBeNull();
  });
  it('graaf: paaltje op een wegstuk sluit alleen dat stuk voor auto’s; fietsers rijden er wel', () => {
    const roads = [road([[0, 0], [25, 0], [50, 0], [100, 0]], { bars: [[25, 0, 'none']] }), road([[50, 0], [50, 50]])];
    const g = buildRoadGraph(roads);
    const west = g.edges.filter((e) => e.ri === 0 && (e.points[0][0] + e.points.at(-1)[0]) / 2 < 50);
    const east = g.edges.filter((e) => e.ri === 0 && (e.points[0][0] + e.points.at(-1)[0]) / 2 > 50);
    expect(west.map((e) => e.access)).toEqual(['none', 'none']);
    expect(east.map((e) => e.access)).toEqual(['all', 'all']);
    // fietsers mogen er wel over: ze worden ook op de afgesloten stukken geplaatst en rijden er doorheen
    const tr = createTraffic(g, { cars: 4, bikes: 6, rng: mulberry32(3), center: { x: 50, z: 0 } });
    const blocked = new Set(g.edges.map((e, i) => (e.access === 'none' ? i : -1)).filter((i) => i >= 0));
    let bikeOn = 0, carOn = 0;
    for (let i = 0; i < 30 * 120; i++) {
      tr.step(1 / 30, { x: 50, z: 0, heading: 0 });
      for (const a of tr.agents) if (!a.removed && blocked.has(a.edge)) { if (a.kind === 'bike') bikeOn++; else carOn++; }
    }
    const moved = bikeOn > 0;
    expect(carOn).toBe(0);
    expect(moved).toBe(true); // fietser kan langs het paaltje
  });
  it('graaf: contra-kant is alleen voor OV', () => {
    const g = buildRoadGraph([road([[0, 0], [100, 0]], { oneway: true, contra: 'psv' })]);
    expect(g.edges).toHaveLength(2);
    const back = g.edges.find((e) => e.dir === -1);
    expect(back).toMatchObject({ contra: true, access: 'psv' });
  });
});

describe('afslagverboden', () => {
  it('restrictionClasses: except en voertuigspecifiek', () => {
    expect(restrictionClasses({ type: 'restriction', restriction: 'no_left_turn' })).toEqual({ type: 'no', cls: ['car', 'taxi', 'bus'] });
    expect(restrictionClasses({ restriction: 'only_right_turn', except: 'bicycle;mofa;moped;taxi' })).toEqual({ type: 'only', cls: ['car', 'bus'] });
    expect(restrictionClasses({ restriction: 'no_left_turn', except: 'psv' })).toEqual({ type: 'no', cls: ['car'] });
    expect(restrictionClasses({ 'restriction:bus': 'no_right_turn' })).toEqual({ type: 'no', cls: ['bus'] });
    expect(restrictionClasses({ restriction: 'give_way' })).toBeNull(); // geen verbod
    expect(restrictionClasses({ restriction: 'no_left_turn', except: 'motorcar;psv' })).toBeNull(); // geldt voor niemand van ons
  });

  // kruispunt met het centrum op (0,0): west, oost, noord (z<0), zuid
  const cross = () => [road([[-100, 0], [0, 0]], { name: 'W' }), road([[0, 0], [100, 0]], { name: 'O' }), road([[0, 0], [0, -100]], { name: 'N' }), road([[0, 0], [0, 100]], { name: 'Z' })];

  it('no_* verbiedt alleen die overgang, only_* alle andere (ook keren)', () => {
    const g = buildRoadGraph(cross(), { turns: [
      { at: [0, 0], from: [-100, 0], to: [0, -100], type: 'no' }, // uit het westen niet naar het noorden
      { at: [0, 0], from: [100, 0], to: [-100, 0], type: 'only', cls: ['car'] }, // uit het oosten alleen rechtdoor (auto)
    ] });
    expect(g.turns.resolved).toBe(2);
    const wIn = g.edges.findIndex((e) => g.nodes[e.from].x === -100 && g.nodes[e.to].x === 0);
    const out = (x, z) => g.edges.findIndex((e) => g.nodes[e.from].x === 0 && g.nodes[e.from].z === 0 && g.nodes[e.to].x === x && g.nodes[e.to].z === z);
    const oIn = g.edges.findIndex((e) => g.nodes[e.from].x === 100 && g.nodes[e.to].x === 0);
    expect(turnAllowed(g, 'car', wIn, out(0, -100))).toBe(false);
    expect(turnAllowed(g, 'bus', wIn, out(0, -100))).toBe(false);
    expect(turnAllowed(g, 'car', wIn, out(0, 100))).toBe(true);
    expect(turnAllowed(g, 'car', wIn, out(100, 0))).toBe(true);
    expect(turnAllowed(g, 'car', oIn, out(-100, 0))).toBe(true);
    expect(turnAllowed(g, 'car', oIn, out(0, 100))).toBe(false);
    expect(turnAllowed(g, 'car', oIn, out(100, 0))).toBe(false); // keren
    expect(turnAllowed(g, 'taxi', oIn, out(0, 100))).toBe(true); // cls: alleen auto
  });

  it('extractTurnRestrictions leest via-knoop en via-weg uit OSM', () => {
    const lat = ORIGIN.lat, lon = ORIGIN.lon, d = 0.0005;
    const xml = `<osm>
      <node id="1" lat="${lat}" lon="${lon - d}"/><node id="2" lat="${lat}" lon="${lon}"/><node id="3" lat="${lat}" lon="${lon + d}"/>
      <node id="4" lat="${lat + d}" lon="${lon}"/><node id="5" lat="${lat + d}" lon="${lon + d}"/>
      <way id="10"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/></way>
      <way id="11"><nd ref="2"/><nd ref="3"/><tag k="highway" v="residential"/></way>
      <way id="12"><nd ref="2"/><nd ref="4"/><tag k="highway" v="residential"/></way>
      <way id="13"><nd ref="4"/><nd ref="5"/><tag k="highway" v="residential"/></way>
      <relation id="100"><member type="way" ref="10" role="from"/><member type="node" ref="2" role="via"/><member type="way" ref="12" role="to"/>
        <tag k="type" v="restriction"/><tag k="restriction" v="no_left_turn"/></relation>
      <relation id="101"><member type="way" ref="10" role="from"/><member type="way" ref="12" role="via"/><member type="way" ref="13" role="to"/>
        <tag k="type" v="restriction"/><tag k="restriction" v="no_right_turn"/><tag k="except" v="psv"/></relation>
    </osm>`;
    const data = parseOsmXml(xml);
    const { list, skipped } = extractTurnRestrictions(data, project);
    expect(skipped).toBe(0);
    expect(list).toHaveLength(2);
    const p = (id) => { const n = data.nodes.get(id); const q = project(n.lat, n.lon); return [Math.round(q.x * 10) / 10 + 0, Math.round(q.z * 10) / 10 + 0]; };
    expect(list[0]).toEqual({ type: 'no', at: p('2'), from: p('1'), to: p('4') });
    expect(list[1]).toEqual({ type: 'no', cls: ['car'], at: p('2'), from: p('1'), to: p('5'), via: { nb: p('4'), end: p('4') } });
    // via buildCity in city.turnRestrictions, en op de graaf: de via-weg wordt een drietal
    const city = buildCity(data);
    expect(city.turnRestrictions).toHaveLength(2);
    const g = buildRoadGraph(city.roads, { turns: city.turnRestrictions });
    expect(g.turns.resolved).toBe(2);
    const [via] = [...g.turns.triple.keys()];
    const [t] = g.turns.triple.get(via);
    expect(turnAllowed(g, 'car', via, t.to, t.from)).toBe(false);
    expect(turnAllowed(g, 'bus', via, t.to, t.from)).toBe(true);
    expect(turnAllowed(g, 'car', via, t.to, -1)).toBe(true); // zonder voorganger (bv. net geplaatst) geen verbod
  });

  it('buildCity neemt paaltjes en tegenrichting-busbanen op', () => {
    const lat = ORIGIN.lat, lon = ORIGIN.lon, d = 0.0005;
    const xml = `<osm>
      <node id="1" lat="${lat}" lon="${lon}"/><node id="2" lat="${lat}" lon="${lon + d}"><tag k="barrier" v="bollard"/></node><node id="3" lat="${lat}" lon="${lon + 2 * d}"/>
      <way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/><tag k="highway" v="residential"/><tag k="name" v="Paal"/></way>
      <way id="11"><nd ref="3"/><nd ref="1"/><tag k="highway" v="residential"/><tag k="oneway" v="yes"/><tag k="oneway:psv" v="no"/><tag k="name" v="Bus"/></way>
    </osm>`;
    const city = buildCity(parseOsmXml(xml));
    expect(city.roads.find((r) => r.name === 'Paal').bars).toEqual([[expect.any(Number), expect.any(Number), 'none']]);
    expect(city.roads.find((r) => r.name === 'Bus').contra).toBe('psv');
  });

  it('auto’s plannen en rijden nooit een verboden afslag', () => {
    // vierkant rondje met een kruis in het midden; vanuit het westen mag je in het midden niet linksaf (noord)
    const roads = [];
    const L = 200;
    roads.push(road([[-L, -L], [0, -L], [L, -L]]), road([[L, -L], [L, 0], [L, L]]), road([[L, L], [0, L], [-L, L]]), road([[-L, L], [-L, 0], [-L, -L]]));
    roads.push(road([[-L, 0], [0, 0], [L, 0]]), road([[0, -L], [0, 0], [0, L]]));
    const turns = [{ at: [0, 0], from: [-L, 0], to: [0, -L], type: 'no' }, { at: [0, 0], from: [0, L], to: [L, 0], type: 'only' }];
    const g = buildRoadGraph(roads, { turns });
    expect(g.turns.resolved).toBe(2);
    const core = strongCoreTurns(g, (e) => e.access === 'all', (a, b) => turnAllowed(g, 'car', a, b));
    expect(core.reduce((s, v) => s + v, 0)).toBeGreaterThan(10);
    const tr = createTraffic(g, { cars: 12, bikes: 0, rng: mulberry32(9), center: { x: 0, z: 0 } });
    const last = new Map();
    let bad = 0, moves = 0;
    for (let i = 0; i < 30 * 300; i++) {
      tr.step(1 / 30, { x: 0, z: 0, heading: 0 });
      for (const a of tr.agents) {
        if (a.removed || a.edge < 0) continue;
        // geplande afslag (target) en uitgevoerde overgang allebei controleren; in dit kleine net staan auto's soms te wachten
        const plan = `${a.edge}>${a.target}`;
        if (a.target >= 0 && last.get(a.id) !== plan) { moves++; if (!turnAllowed(g, a.taxi ? 'taxi' : 'car', a.edge, a.target)) bad++; }
        last.set(a.id, plan);
      }
    }
    expect(moves).toBeGreaterThan(20);
    expect(bad).toBe(0);
  });

  it('strongCoreTurns: een doodlopend stuk met keerverbod valt uit de kern', () => {
    const L = 200;
    const roads = [road([[-L, -L], [0, -L], [L, -L], [L, L], [0, L], [-L, L], [-L, -L]]), road([[0, L], [0, L + 80]])];
    const g = buildRoadGraph(roads, { turns: [{ at: [0, L + 80], from: [0, L], to: [0, L], type: 'no' }] });
    expect(g.turns.resolved).toBe(1);
    const core = strongCoreTurns(g, (e) => e.access === 'all', (a, b) => turnAllowed(g, 'car', a, b));
    const stub = g.edges.map((e, i) => i).filter((i) => g.edges[i].ri === 1);
    expect(stub.map((i) => core[i])).toEqual([0, 0]);
    expect(g.edges.filter((e, i) => e.ri === 0 && core[i]).length).toBe(4); // het rondje blijft
  });

  it('bestemmingsverkeer: een auto rijdt een dest-straat in en keert, nooit erdoorheen', () => {
    // rondje met een dwarsstraat (dest) door het midden
    const L = 150;
    const roads = [road([[-L, -L], [0, -L], [L, -L], [L, L], [0, L], [-L, L], [-L, -L]]), road([[0, -L], [0, L]], { access: 'dest' })];
    const g = buildRoadGraph(roads);
    const tr = createTraffic(g, { cars: 6, bikes: 0, rng: mulberry32(5), center: { x: 0, z: 0 } });
    const last = new Map(), entry = new Map();
    let through = 0, entered = 0;
    for (let i = 0; i < 30 * 600; i++) {
      tr.step(1 / 30, { x: 0, z: 0, heading: 0 });
      for (const a of tr.agents) {
        if (a.removed || a.edge < 0) continue;
        const p = last.get(a.id);
        last.set(a.id, a.edge);
        if (p === undefined || p === a.edge || g.edges[p].to !== g.edges[a.edge].from) continue;
        const e = g.edges[a.edge];
        if (e.access === 'dest' && !entry.has(a.id)) { entry.set(a.id, e.from); entered++; }
        else if (e.access !== 'dest' && entry.has(a.id)) { if (e.from !== entry.get(a.id)) through++; entry.delete(a.id); }
      }
    }
    expect(entered).toBeGreaterThan(0);
    expect(through).toBe(0);
  });
});

describe('VCP-afslagverboden', () => {
  const roads = [
    { name: 'Prinsenstraat', group: 'road', oneway: true, points: [[215, 528], [166, 561.6]] },
    { name: 'Raamstraat', group: 'road', oneway: true, points: [[166, 561.6], [101, 568]] },
  ];
  it('zoekt het knooppunt op straatnaam en geeft de buurpunten', () => {
    const list = [];
    applyVcpTurnOverrides(roads, list, [{ name: 't', at: [166, 561.6], from: 'Prinsenstraat', to: 'Raamstraat', type: 'no' }]);
    expect(list).toEqual([{ at: [166, 561.6], from: [215, 528], to: [101, 568], type: 'no', vcp: 't' }]);
  });
  it('gooit zonder treffer', () => {
    expect(() => applyVcpTurnOverrides(roads, [], [{ name: 't', at: [0, 0], from: 'Prinsenstraat', to: 'Raamstraat', type: 'no' }])).toThrow();
  });
});
