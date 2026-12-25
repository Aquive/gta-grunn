import { describe, it, expect } from 'vitest';
import { lanePlan, laneLines, bikeLanes, bikeLaneWidth, busLanes, busTextQuads, blockQuads, bikeCrossingQuads, stopLineQuads, bikeLaneTags, psvLaneSides, laneRoadFields, junctionTeeth, densify, LANE } from '../src/lib/laneMarkings.js';
import { extractMarkings, crossingKind, zebraQuads } from '../src/lib/roadDetails.js';

const road = (id, kind, width, points, extra = {}) => ({ id, kind, group: 'road', width, points, access: 'all', ...extra });
const bbox = (quads) => { const p = quads.flat(); const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; };

describe('geen belijning op keper-/voetgangersstraten (astraat-1)', () => {
  it('Astraat/Brugstraat: geen kantstreep, pijlen of rijstrookstrepen; asfaltstraat wel', async () => {
    const { edgeDashes } = await import('../src/lib/roadDetails.js');
    const { onewayArrows } = await import('../src/lib/onewayArrows.js');
    const { noMarkings } = await import('../src/lib/streetProfiles.js');
    const pts = [[0, 0], [60, 0]];
    for (const name of ['Astraat', 'Brugstraat']) {
      const r = road(1, 'residential', 6, pts, { name, oneway: true, lanes: 2 });
      expect(noMarkings(name), name).toBe(true);
      expect(edgeDashes([r]).length, name).toBe(0);
      expect(onewayArrows([r]).length, name).toBe(0);
      expect(laneLines([r]).length, name).toBe(0);
    }
    const a = road(2, 'residential', 6, pts, { name: 'Oosterstraat', oneway: true });
    expect(noMarkings('Oosterstraat')).toBe(false);
    expect(edgeDashes([a]).length).toBeGreaterThan(0);
    expect(onewayArrows([a]).length).toBeGreaterThan(0);
  });
});

describe('crossingKind', () => {
  it('zebra, blok bij verkeerslichten, streeplijnen, rest niets', () => {
    expect(crossingKind({ crossing: 'zebra' })).toBe('z');
    expect(crossingKind({ highway: 'crossing', 'crossing:markings': 'zebra' })).toBe('z');
    expect(crossingKind({ crossing: 'marked' })).toBe('z');
    expect(crossingKind({ crossing: 'traffic_signals', 'crossing:markings': 'zebra' })).toBe('b');
    expect(crossingKind({ crossing: 'uncontrolled', 'crossing:markings': 'dashes' })).toBe('f');
    expect(crossingKind({ crossing: 'uncontrolled', 'crossing:markings': 'dots' })).toBeNull();
    expect(crossingKind({ crossing: 'unmarked' })).toBeNull();
    expect(crossingKind({ highway: 'crossing' })).toBeNull();
  });
  it('extractMarkings: soorten en één oversteek per 3 m', () => {
    const roads = [road(1, 'tertiary', 8, [[0, 0], [40, 0]])];
    const m = extractMarkings([
      { x: 5, z: 0, tags: { crossing: 'zebra' } }, { x: 6, z: 0, tags: { crossing: 'traffic_signals' } },
      { x: 15, z: 0, tags: { crossing: 'traffic_signals' } }, { x: 25, z: 0, tags: { highway: 'stop' } },
      { x: 33, z: 0, tags: { crossing: 'marked', 'crossing:markings': 'dashes' } },
    ], roads);
    expect(m.map((x) => x.k)).toEqual(['z', 'b', 's', 'f']);
  });
});

describe('zebra-oriëntatie en -breedte', () => {
  it('balken lopen in rijrichting en dekken de wegbreedte; rot volgt de weg (noord-zuid)', () => {
    const roads = [road(1, 'tertiary', 8, [[0, -30], [0, 30]])]; // wijst naar +z
    const [m] = extractMarkings([{ x: 0, z: 0, tags: { crossing: 'zebra' } }], roads);
    expect(m.rot).toBeCloseTo(0, 2);
    const q = zebraQuads(m);
    const b = bbox(q);
    expect(b.x1 - b.x0).toBeGreaterThan(7); // over de breedte (x)
    expect(b.z1 - b.z0).toBeCloseTo(3, 1); // 3 m in rijrichting
    const first = bbox([q[0]]);
    expect(first.x1 - first.x0).toBeCloseTo(0.5, 2); // streepbreedte 0,5 m
    const second = bbox([q[1]]);
    expect(Math.abs(second.x0 - first.x0)).toBeCloseTo(1, 2); // streep 0,5 m + tussenruimte 0,5 m
  });
});

describe('blokmarkering', () => {
  it('twee rijen blokken van 0,5 m dwars over de weg, in rijrichting uit elkaar', () => {
    const q = blockQuads({ x: 0, z: 0, rot: 0, w: 8 }); // rijrichting +z
    const rows = [...new Set(q.map((b) => Math.round(((b[0][1] + b[2][1]) / 2) * 10) / 10))].sort((a, b) => a - b);
    expect(rows).toEqual([-1.4, 1.4]);
    expect(q.length % 2).toBe(0);
    const b0 = bbox([q[0]]);
    expect(b0.x1 - b0.x0).toBeCloseTo(0.5, 2);
    expect(b0.z1 - b0.z0).toBeCloseTo(0.5, 2);
    const all = bbox(q);
    expect(all.x1 - all.x0).toBeGreaterThan(6.5);
    expect(all.x1 - all.x0).toBeLessThan(8.6);
  });
  it('fietsoversteek en stopstreep', () => {
    expect(bikeCrossingQuads({ x: 0, z: 0, rot: 0, w: 6 }).length).toBeGreaterThan(8);
    const s = bbox(stopLineQuads({ x: 0, z: 0, rot: 0, w: 6 })); // rijrichting +z, rechts = -x
    expect(s.z1 - s.z0).toBeCloseTo(0.5, 2);
    expect(s.x1).toBeLessThanOrEqual(0.1);
    expect(s.x0).toBeGreaterThan(-3);
  });
});

describe('middenstreep-regels', () => {
  it('tweerichtingsweg lanes=2 breed genoeg: onderbroken midden; lanes=4: dubbel doorgetrokken + scheiding', () => {
    expect(lanePlan(road(1, 'tertiary', 8, [[0, 0], [50, 0]], { lanes: 2 })).centre).toBe('dash');
    const p4 = lanePlan(road(2, 'secondary', 12, [[0, 0], [50, 0]], { lanes: 4 }));
    expect(p4.centre).toBe('double');
    expect(p4.dividers.length).toBe(2); // 2 rijstroken per richting: één onderbroken scheiding per richting
    const p6 = lanePlan(road(3, 'secondary', 15, [[0, 0], [50, 0]], { lanes: 6 }));
    expect(p6.dividers.length).toBe(4);
  });
  it('secondary zonder lanes-tag krijgt een middenstreep; woonstraat, erf, klinkers, smal en lane_markings=no niet', () => {
    expect(lanePlan(road(1, 'secondary', 10, [[0, 0], [50, 0]])).centre).toBe('dash');
    expect(lanePlan(road(2, 'residential', 8, [[0, 0], [50, 0]], { lanes: 2 })).centre).toBeNull();
    expect(lanePlan(road(3, 'living_street', 8, [[0, 0], [50, 0]], { lanes: 2 })).centre).toBeNull();
    expect(lanePlan(road(4, 'tertiary', 8, [[0, 0], [50, 0]], { lanes: 2, surface: 'paving_stones' })).centre).toBeNull();
    expect(lanePlan(road(5, 'tertiary', 5, [[0, 0], [50, 0]], { lanes: 2 })).centre).toBeNull();
    expect(lanePlan(road(6, 'tertiary', 8, [[0, 0], [50, 0]], { lanes: 2, lm: 0 })).centre).toBeNull();
    expect(lanePlan(road(7, 'tertiary', 8, [[0, 0], [50, 0]], { lanes: 1 })).centre).toBeNull();
  });
  it('eenrichting met lanes=3: twee scheidingslijnen op 1/3 en 2/3 van de breedte', () => {
    const p = lanePlan(road(1, 'tertiary', 9, [[0, 0], [50, 0]], { lanes: 3, oneway: true }));
    expect(p.centre).toBeNull();
    expect(p.dividers.map((d) => Math.round(d * 10) / 10)).toEqual([-1.5, 1.5]);
  });
  it('lijnen liggen op de as (z=0) en vallen weg op een kruisende weg', () => {
    const roads = [road(1, 'tertiary', 8, [[0, 0], [60, 0]], { lanes: 2 }), road(2, 'residential', 6, [[30, -40], [30, 40]])];
    const q = laneLines(roads);
    expect(q.length).toBeGreaterThan(5);
    for (const quad of q) for (const p of quad) expect(Math.abs(p[1])).toBeLessThan(0.1);
    expect(q.some((quad) => quad.some((p) => Math.abs(p[0] - 30) < 2))).toBe(false);
  });
});

describe('fietsstroken', () => {
  const r = road(1, 'tertiary', 8, [[0, 0], [40, 0]], { bl: [0, 2] }); // rechts (= +z bij rijrichting +x) een gebodsstrook
  it('rood vlak langs de rechterrand: breedte 1,7 m, inset 0,3 m', () => {
    const { red, lines } = bikeLanes([r]);
    const b = bbox(red);
    expect(b.z1).toBeCloseTo(4 - LANE.inset, 1);
    expect(b.z0).toBeCloseTo(4 - LANE.inset - 1.7, 1);
    expect(red.length).toBeGreaterThan(10);
    expect(lines.length).toBeGreaterThan(0);
    expect(bbox(lines).z0).toBeGreaterThan(b.z0 - 0.2);
  });
  it('linkerstrook ligt aan de andere kant, adviesstrook smaller en onderbroken', () => {
    const l = bikeLanes([road(1, 'tertiary', 8, [[0, 0], [40, 0]], { bl: [1, 0] })]);
    const b = bbox(l.red);
    expect(b.z0).toBeCloseTo(-4 + LANE.inset, 1);
    expect(b.z1).toBeCloseTo(-4 + LANE.inset + 1.5, 1);
    const solid = bikeLanes([r]).lines.length;
    expect(l.lines.length).toBeGreaterThan(solid * 0 + 5); // dashes: meerdere stukken
    expect(bikeLaneWidth(2, 3)).toBeCloseTo(1, 5);
  });
  it('geen strook op een smalle weg of op erven; weg bij kruisende weg', () => {
    expect(bikeLanes([road(1, 'residential', 4, [[0, 0], [40, 0]], { bl: [0, 2] })]).red.length).toBe(0);
    expect(bikeLanes([road(1, 'service', 8, [[0, 0], [40, 0]], { bl: [0, 2] })]).red.length).toBe(0);
    const { red } = bikeLanes([r, road(2, 'residential', 6, [[20, -30], [20, 30]])]);
    expect(red.some((q) => q.some((p) => Math.abs(p[0] - 20) < 1))).toBe(false);
  });
  it('tags: cycleway=lane, :left/:right, :lane=advisory, oneway=-1 draait om', () => {
    expect(bikeLaneTags({ 'cycleway:both': 'lane' })).toEqual([2, 2]);
    expect(bikeLaneTags({ 'cycleway:right': 'lane', 'cycleway:right:lane': 'advisory', 'cycleway:left': 'no' })).toEqual([0, 1]);
    expect(bikeLaneTags({ cycleway: 'lane', 'cycleway:left': 'no' })).toEqual([0, 2]);
    expect(bikeLaneTags({ 'cycleway:right': 'separate' })).toBeNull();
    expect(laneRoadFields({ 'cycleway:right': 'lane' }, true).bl).toEqual([2, 0]);
  });
  it('edgeDashes laat de kant met een fietsstrook over', async () => {
    const { edgeDashes } = await import('../src/lib/roadDetails.js');
    const both = edgeDashes([road(1, 'tertiary', 8, [[0, 0], [30, 0]])]).length;
    const one = edgeDashes([road(1, 'tertiary', 8, [[0, 0], [30, 0]], { bl: [0, 2] })]).length;
    expect(one).toBe(both / 2);
  });
});

describe('busbaan', () => {
  it('psv-tags: lanes:psv, forward/backward, busway=lane', () => {
    expect(psvLaneSides({ 'lanes:psv': '1' }, true)).toBe('r');
    expect(psvLaneSides({ 'lanes:psv:backward': '1' }, false)).toBe('l');
    expect(psvLaneSides({ 'lanes:psv': '2' }, false)).toBe('lr');
    expect(psvLaneSides({ 'busway:right': 'lane' }, false)).toBe('r');
    expect(psvLaneSides({ highway: 'residential' }, false)).toBeNull();
    expect(laneRoadFields({ 'lanes:psv:forward': '1' }, true).psv).toBe('l');
  });
  it('BUS-tekst: drie letters in de rijrichting, binnen de strook', () => {
    const q = busTextQuads(10, 5, 1, 0); // rijrichting +x
    const b = bbox(q);
    expect(b.x1 - b.x0).toBeGreaterThan(3.5);
    expect(b.z1 - b.z0).toBeLessThan(1.3);
    expect(Math.abs((b.x0 + b.x1) / 2 - 10)).toBeLessThan(0.3);
  });
  it('psv-strook: lijn + tekst; busway: tekst op beide rijstroken, geen tekst op korte stukken', () => {
    const psv = busLanes([road(1, 'secondary', 10, [[0, 0], [120, 0]], { psv: 'r', oneway: true })]);
    expect(psv.lines.length).toBeGreaterThan(10);
    expect(psv.text.length).toBeGreaterThanOrEqual(2 * 9);
    expect(bbox(psv.text).z0).toBeGreaterThan(0);
    const bw = busLanes([road(1, 'busway', 6, [[0, 0], [100, 0]])]);
    const zs = bw.text.map((q) => q[0][1]);
    expect(zs.some((z) => z > 0.5) && zs.some((z) => z < -0.5)).toBe(true);
    expect(busLanes([road(1, 'busway', 6, [[0, 0], [10, 0]])]).text.length).toBe(0);
  });
});

describe('haaientanden op voorrangskruispunten', () => {
  const major = road(1, 'secondary', 10, [[-50, 0], [0, 0], [50, 0]]);
  it('tertiary op secondary: tanden op de minor, buiten de rijbaan van de major', () => {
    const minor = road(2, 'tertiary', 7, [[0, -60], [0, 0]]); // rijdt naar +z, eindigt op het kruispunt
    const g = junctionTeeth([major, minor]);
    expect(g.length).toBe(1);
    expect(g[0]).toMatchObject({ k: 'g', x: 0, w: 7 });
    expect(g[0].z).toBeCloseTo(-(5 + 0.8), 1);
    expect(g[0].rot).toBeCloseTo(0, 2);
  });
  it('geen tanden: gelijkwaardig, eenrichting van het kruispunt af, give_way-node dichtbij, woonerf/service', () => {
    expect(junctionTeeth([major, road(3, 'secondary', 10, [[0, -60], [0, 0]])])).toEqual([]);
    expect(junctionTeeth([major, road(4, 'tertiary', 7, [[0, 0], [0, 60]], { oneway: true })])).toEqual([]);
    expect(junctionTeeth([major, road(5, 'tertiary', 7, [[0, -60], [0, 0]])], [{ x: 0, z: -9 }])).toEqual([]);
    expect(junctionTeeth([major, road(6, 'service', 4, [[0, -60], [0, 0]])])).toEqual([]);
  });
  it('rotonde: toevoerweg krijgt tanden', () => {
    const rb = road(7, 'tertiary', 7, [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], { rb: 1, oneway: true });
    const arm = road(8, 'tertiary', 7, [[10, -60], [10, 0]]);
    expect(junctionTeeth([rb, arm]).length).toBe(1);
  });
});

describe('densify', () => {
  it('houdt hoekpunten en max stap', () => {
    const d = densify([[0, 0], [10, 0], [10, 5]], 2.5);
    expect(d[0]).toEqual([0, 0]);
    expect(d.at(-1)).toEqual([10, 5]);
    expect(d.length).toBe(1 + 4 + 2);
  });
});

describe('belijning: fietssymbool, tanden, zebra-bereik', () => {
  it('fietsstrook krijgt symbolen om de ~32 m', () => {
    const r = road(20, 'tertiary', 8, [[0, 0], [200, 0]], { bl: [0, 1] });
    const { symbols } = bikeLanes([r]);
    expect(symbols.length).toBeGreaterThan(8 * 5);
    expect(symbols.length % 12).toBe(0); // 12 quads per symbool? wielen 16 + frame 6
  });
  it('tertiary op tertiary geeft geen tanden meer (geen voorrangsweg)', () => {
    const a = road(1, 'tertiary', 8, [[-50, 0], [0, 0], [50, 0]]);
    const b = road(2, 'residential', 6, [[0, -60], [0, 0]]);
    expect(junctionTeeth([a, b])).toEqual([]);
  });
});
