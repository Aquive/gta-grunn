import { describe, it, expect } from 'vitest';
import { periodOf, profileFactor, periodFactor, parseSiteRecord, parseSiteMeasurements, aggregateSamples, sideVector, matchSites, edgeWeights, flowWeightsFor } from '../src/lib/ndwIntensity.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32, CAR_SPACING } from '../src/lib/traffic.js';
import { buildDerived, streamSites, streamMeasurements } from '../scripts/fetch-ndw-intensiteit.mjs';

const flowChar = (i) => `<measurementSpecificCharacteristics index="${i}"><measurementSpecificCharacteristics><period>60</period><specificLane>lane1</specificLane><specificMeasurementValueType>trafficFlow</specificMeasurementValueType></measurementSpecificCharacteristics></measurementSpecificCharacteristics>`;
const speedChar = (i) => `<measurementSpecificCharacteristics index="${i}"><measurementSpecificCharacteristics><period>60</period><specificMeasurementValueType>trafficSpeed</specificMeasurementValueType></measurementSpecificCharacteristics></measurementSpecificCharacteristics>`;
const record = (id, lat, lon, side = 'westBound', kinds = [flowChar(1), flowChar(2), speedChar(3), speedChar(4)]) =>
  `<measurementSiteRecord id="${id}" version="1"><measurementSiteNumberOfLanes>1</measurementSiteNumberOfLanes><measurementSide>${side}</measurementSide>${kinds.join('')}<measurementSiteLocation><locationForDisplay><latitude>${lat}</latitude><longitude>${lon}</longitude></locationForDisplay></measurementSiteLocation></measurementSiteRecord>`;
const mv = (i, basic) => `<measuredValue index="${i}"><measuredValue><basicData>${basic}</basicData></measuredValue></measuredValue>`;
const flow = (i, r) => mv(i, `<vehicleFlow><vehicleFlowRate>${r}</vehicleFlowRate></vehicleFlow>`);
const speed = (i, v, n = 5) => mv(i, `<averageVehicleSpeed numberOfInputValuesUsed="${n}"><speed>${v}</speed></averageVehicleSpeed>`);

describe('tijdvakken en etmaalprofiel', () => {
  it('verdeelt de klok in nacht/dag/spits/avond', () => {
    expect(periodOf(3)).toBe('nacht'); expect(periodOf(8)).toBe('spits'); expect(periodOf(12)).toBe('dag');
    expect(periodOf(17.5)).toBe('spits'); expect(periodOf(20)).toBe('avond'); expect(periodOf(23.5)).toBe('nacht');
  });
  it('profiel: spits drukker dan dag drukker dan nacht, daggemiddelde 1', () => {
    expect(periodFactor('spits')).toBeGreaterThan(periodFactor('dag'));
    expect(periodFactor('dag')).toBeGreaterThan(periodFactor('nacht'));
    let s = 0; for (let h = 0; h < 24; h++) s += profileFactor(h); expect(s / 24).toBeCloseTo(1, 5);
  });
});

describe('NDW-DATEX parsen', () => {
  it('leest een lus met intensiteit en slaat travel-time-punten over', () => {
    const s = parseSiteRecord(record('PGR08_Hoendiep_W_HTN2268', 53.2085, 6.4696));
    expect(s).toMatchObject({ id: 'PGR08_Hoendiep_W_HTN2268', side: 'westBound', lanes: 1, flow: [1, 2], speed: [3, 4] });
    expect(s.lat).toBeCloseTo(53.2085, 4);
    expect(parseSiteRecord(record('fcd', 53.2, 6.5, 'x', [speedChar(1)]))).toBeNull();
  });
  it('somt intensiteit (alle klassen) en weegt snelheid; ongeldig (-1) telt niet', () => {
    const site = parseSiteRecord(record('a', 53.2, 6.5));
    const blk = `<siteMeasurements><measurementSiteReference id="a"/>${flow(1, 360)}${flow(2, 120)}${speed(3, 40, 6)}${speed(4, -1, 0)}</siteMeasurements>`;
    expect(parseSiteMeasurements(blk, site)).toEqual({ id: 'a', q: 480, v: 40 });
    const bad = `<siteMeasurements><measurementSiteReference id="a"/>${flow(1, -1)}${flow(2, -1)}</siteMeasurements>`;
    expect(parseSiteMeasurements(bad, site)).toBeNull();
  });
  it('streamt configuratie en metingen in stukken en filtert op de stadsbox', async () => {
    const xml = record('in', 53.21, 6.5) + record('uit', 52.0, 4.4);
    async function* chunks(s) { for (let i = 0; i < s.length; i += 97) yield s.slice(i, i + 97); }
    const { sites, total } = await streamSites(chunks(xml));
    expect(total).toBe(2); expect(sites.map((x) => x.id)).toEqual(['in']);
    const m = `<x><publicationTime>2026-10-07T10:00:00Z</publicationTime><siteMeasurements><measurementSiteReference id="in"/>${flow(1, 100)}${flow(2, 20)}${speed(3, 30)}</siteMeasurements></x>`;
    expect(await streamMeasurements(chunks(m), sites)).toEqual({ time: '2026-10-07T10:00:00Z', v: { in: [120, 30] } });
  });
});

describe('opnamen samenvoegen', () => {
  it('rekent een meting om naar daggemiddelde en tijdvakken (verhouding tussen punten blijft)', () => {
    const agg = aggregateSamples([{ hour: 8, weekend: false, v: { a: [800, 40], b: [400, 30] } }, { hour: 17, weekend: false, v: { a: [900, 44], b: [450, null] } }]);
    expect(agg.a.q / agg.b.q).toBeCloseTo(2, 1);
    expect(agg.a.n).toBe(2); expect(agg.a.v).toBe(42); expect(agg.b.v).toBe(30);
    expect(agg.a.qp.spits).toBeGreaterThan(agg.a.qp.dag); expect(agg.a.qp.dag).toBeGreaterThan(agg.a.qp.nacht);
    expect(agg.a.measured.spits).toBe(850);
  });
  it('buildDerived zet lat/lon om naar lokale meters en laat punten zonder kijkrichting of metingen weg', () => {
    const sites = [{ id: 'a', lat: 53.2194, lon: 6.5665, side: 'eastBound', lanes: 2 }, { id: 'b', lat: 53.2, lon: 6.5, side: null, lanes: 1 }, { id: 'c', lat: 53.2, lon: 6.5, side: 'north', lanes: 1 }];
    const d = buildDerived(sites, [{ t: 't', hour: 12, weekend: false, v: { a: [500, 40], b: [100, 30] } }]);
    expect(d.sites).toHaveLength(1); expect(d.sites[0]).toMatchObject({ id: 'a', x: 0, z: 0, lanes: 2 }); expect(d.samples).toBe(1);
  });
});

describe('koppelen aan de verkeersgraaf', () => {
  it('kijkrichting naar vector (x oost, z zuid)', () => {
    expect(sideVector('eastBound')).toEqual([1, 0]); expect(sideVector('northBound')).toEqual([0, -1]);
    const nw = sideVector('northWestBound'); expect(nw[0]).toBeCloseTo(-0.707, 2); expect(nw[1]).toBeCloseTo(-0.707, 2);
    expect(sideVector('clockwise')).toBeNull(); expect(sideVector(null)).toBeNull();
  });
  const road = (id, kind, name, points) => ({ id, kind, group: 'road', width: 7, name, points });
  const graph = buildRoadGraph([road(1, 'secondary', 'Hoendiep', [[0, 0], [200, 0]]), road(2, 'residential', 'Zijstraat', [[100, 0], [100, 150]])]);
  it('pakt de wegkant in de rijrichting van het meetpunt', () => {
    const [m] = matchSites([{ x: 50, z: 1, side: 'eastBound', q: 500 }], graph.edges);
    expect(graph.edges[m.edge].hw).toBe('secondary');
    const [w] = matchSites([{ x: 50, z: 1, side: 'westBound', q: 500 }], graph.edges);
    expect(w.edge).not.toBe(m.edge);
    expect(graph.edges[w.edge].dir).toBe(-graph.edges[m.edge].dir);
  });
  it('koppelt niet aan wegen verder dan 25 m of zonder kijkrichting', () => {
    expect(matchSites([{ x: 50, z: 60, side: 'eastBound' }, { x: 50, z: 1, side: null }], graph.edges)).toEqual([]);
  });
});

describe('gewichten per wegkant', () => {
  const road = (id, kind, name, points) => ({ id, kind, group: 'road', width: 7, name, points });
  const roads = [road(1, 'secondary', 'Hoendiep', [[0, 0], [300, 0]]), road(2, 'secondary', 'Hoendiep', [[300, 0], [600, 0]]),
    road(3, 'secondary', 'Diepenring', [[0, 200], [300, 200]]), road(4, 'secondary', 'Rustig', [[0, 400], [300, 400]]), road(5, 'residential', 'Zijweg', [[300, 0], [300, 200]])];
  const graph = buildRoadGraph(roads);
  const sites = [{ x: 150, z: 0, side: 'eastBound', q: 800, v: 40 }, { x: 150, z: 200, side: 'eastBound', q: 400, v: 40 }, { x: 150, z: 400, side: 'eastBound', q: 100, v: 40 }];
  const matches = matchSites(sites, graph.edges);
  it('drukke weg krijgt hoger gewicht dan rustige; mediaan wordt 1', () => {
    const { weights, matched } = edgeWeights(graph.edges, matches, CAR_SPACING, { nameOf: (e) => roads[e.ri].name });
    expect(matched).toHaveLength(3);
    const w = (i) => weights[matches[i].edge];
    expect(w(0)).toBeGreaterThan(w(1)); expect(w(1)).toBeGreaterThan(w(2));
    expect(w(1)).toBeCloseTo(1, 5); expect(w(0)).toBeCloseTo(2, 5);
  });
  it('erft langs dezelfde wegnaam (ander OSM-stuk, zelfde richting) en laat andere wegen op 1', () => {
    const { weights, inherited } = edgeWeights(graph.edges, matches, CAR_SPACING, { nameOf: (e) => roads[e.ri].name });
    const second = graph.edges.findIndex((e) => e.ri === 1 && e.dir === 1);
    expect(weights[second]).toBeCloseTo(weights[matches[0].edge], 5); expect(inherited).toBeGreaterThan(0);
    const zij = graph.edges.findIndex((e) => e.ri === 4);
    expect(weights[zij]).toBe(1);
  });
  it('begrenst extremen', () => {
    const { weights } = edgeWeights(graph.edges, matchSites([...sites, { x: 150, z: 0, side: 'westBound', q: 20000, v: 40 }], graph.edges), CAR_SPACING, { range: [0.5, 2.5] });
    expect(Math.max(...weights)).toBeLessThanOrEqual(2.5); expect(Math.min(...weights)).toBeGreaterThanOrEqual(0.5);
  });
  it('flowWeightsFor geeft null zonder data of zonder koppelingen', () => {
    expect(flowWeightsFor(graph, roads, null, CAR_SPACING)).toBeNull();
    expect(flowWeightsFor(graph, roads, { sites: [{ x: 5000, z: 5000, side: 'eastBound', q: 5 }] }, CAR_SPACING)).toBeNull();
    expect(flowWeightsFor(graph, roads, { sites }, CAR_SPACING).weights).toBeInstanceOf(Float32Array);
  });
});

describe('dichtheidsverdeling in de simulatie', () => {
  // twee gelijke, parallelle assen (verbonden via een kruisweg): zonder ijking evenveel auto's, met ijking vooral op de drukke
  const roads = [
    { id: 1, kind: 'secondary', group: 'road', width: 7, name: 'Druk', points: [[-600, 0], [-300, 0], [0, 0], [300, 0], [600, 0]] },
    { id: 2, kind: 'secondary', group: 'road', width: 7, name: 'Rustig', points: [[-600, 150], [-300, 150], [0, 150], [300, 150], [600, 150]] },
    { id: 3, kind: 'secondary', group: 'road', width: 7, name: 'Dwars', points: [[-600, 0], [-600, 150]] },
    { id: 4, kind: 'secondary', group: 'road', width: 7, name: 'Dwars', points: [[600, 0], [600, 150]] },
  ];
  const share = (useWeights) => {
    const g = buildRoadGraph(roads);
    const w = new Float32Array(g.edges.length).fill(1);
    g.edges.forEach((e, i) => { if (e.ri === 0) w[i] = 2.5; if (e.ri === 1) w[i] = 0.5; });
    const tr = createTraffic(g, { cars: 40, bikes: 0, rng: mulberry32(11), center: null, flowWeights: useWeights ? w : null });
    let druk = 0, all = 0;
    for (let i = 0; i < 600; i++) {
      tr.step(0.1, { x: 0, z: 75, heading: 0 });
      if (i % 20 === 0) for (const a of tr.agents) if (a.kind === 'car' && !a.removed && a.edge >= 0) { all++; if (g.edges[a.edge].ri === 0) druk++; }
    }
    return druk / all;
  };
  it('met NDW-gewichten rijden er meer auto’s op de drukke weg dan op de rustige', () => {
    expect(share(true)).toBeGreaterThan(share(false) + 0.1);
  });
  it('totaal aantal actieve auto’s verandert niet door de ijking', () => {
    const count = (weights) => {
      const g = buildRoadGraph(roads);
      const w = weights ? Float32Array.from(g.edges, (e) => (e.ri === 0 ? 2.5 : 0.5)) : null;
      const tr = createTraffic(g, { cars: 40, bikes: 0, rng: mulberry32(5), center: null, flowWeights: w });
      for (let i = 0; i < 300; i++) tr.step(0.1, { x: 0, z: 75, heading: 0 });
      return tr.agents.filter((a) => a.kind === 'car' && !a.removed).length;
    };
    expect(Math.abs(count(true) - count(false))).toBeLessThanOrEqual(8);
  });
});
