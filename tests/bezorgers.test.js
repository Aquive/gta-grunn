import { describe, it, expect } from 'vitest';
import { isVan, isCourier, vanPaint, courierRiderLook, shopStops, bezorgerOptions, VAN_PERCENT, COURIER_PERCENT, VAN_PAINTS, TRAFFIC_RIDER_BASE } from '../src/lib/bezorgers.js';
import { DeliveryRound, leg, roundFromShops } from '../src/lib/deliveries.js';
import { createTraffic } from '../src/lib/traffic.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';

describe('bezorgers: aandelen en kleuren', () => {
  it('aandeel busjes en koeriers ligt dicht bij de doelwaarde', () => {
    let v = 0, c = 0; const N = 20000;
    for (let i = 0; i < N; i++) { if (isVan(i)) v++; if (isCourier(i)) c++; }
    expect(Math.abs(v / N * 100 - VAN_PERCENT)).toBeLessThan(1.2);
    expect(Math.abs(c / N * 100 - COURIER_PERCENT)).toBeLessThan(1.5);
  });
  it('kansen van de bedrijfskleuren tellen op tot 1 en kleuren zijn geldig', () => {
    expect(VAN_PAINTS.reduce((s, [p]) => s + p, 0)).toBeCloseTo(1, 9);
    for (let i = 0; i < 200; i++) expect(vanPaint(i)).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('alleen verkeersfietsers die koerier zijn krijgen de koerierslook', () => {
    bezorgerOptions({}, '');
    const r = { pannier: false, rain: false, bike: 2, bagRGB: [0, 0, 0], coatRGB: [0, 0, 0] };
    let id = 0; while (!isCourier(id)) id++;
    expect(courierRiderLook(r, TRAFFIC_RIDER_BASE + id).pannier).toBe(true);
    expect(courierRiderLook(r, id)).toBe(r); // andere bron (idBase < 100000)
    let n = 0; while (isCourier(n)) n++;
    expect(courierRiderLook(r, TRAFFIC_RIDER_BASE + n)).toBe(r);
  });
  it('?bezorgers=0 zet het uit', () => {
    expect(bezorgerOptions({ buildings: [] }, '?bezorgers=0')).toEqual({ shops: [], bezorgers: false });
    let id = 0; while (!isCourier(id)) id++;
    const r = { pannier: false };
    expect(courierRiderLook(r, TRAFFIC_RIDER_BASE + id)).toBe(r);
    bezorgerOptions({}, '');
  });
  it('shopStops pakt alleen winkelpanden, middelpunt van de voetafdruk', () => {
    const city = { buildings: [
      { use: 'winkel', footprint: [[0, 0], [10, 0], [10, 10], [0, 10]] },
      { use: 'wonen', footprint: [[50, 50], [60, 50], [60, 60]] },
      { use: 'winkel', footprint: [[1, 1]] },
    ] };
    expect(shopStops(city)).toEqual([{ x: 5, z: 5 }]);
  });
});

describe('verkeer: bezorgbusjes en koeriers', () => {
  // rechte weg 1 km, twee richtingen
  const roads = [{ id: 1, hw: 'residential', group: 'road', points: [[0, 0], [1000, 0]], oneway: false }];
  const make = (o) => createTraffic(buildRoadGraph(roads), { cars: 60, bikes: 40, center: { x: 500, z: 0 }, bezorgers: true, ...o });
  it('busjes zijn transporter-carrosserie, koeriers zijn gemarkeerd', () => {
    const t = make({ shops: [{ x: 500, z: 8 }] });
    const vans = t.agents.filter((a) => a.van), couriers = t.agents.filter((a) => a.courier);
    expect(vans.length).toBeGreaterThan(0);
    for (const a of vans) { expect(a.model).toBe('transporter'); expect(a.taxi).toBe(false); expect(a.len).toBe(5); }
    expect(couriers.every((a) => a.kind === 'bike')).toBe(true);
  });
  it('met bezorgers:false zijn er geen busjes of koeriers', () => {
    const t = make({ bezorgers: false });
    expect(t.agents.some((a) => a.van || a.courier)).toBe(false);
  });
  it('een busje blijft bij een winkel even stilstaan', () => {
    const t = make({ cars: 60, shops: [{ x: 500, z: 8 }], rng: (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
    let stopped = 0;
    for (let i = 0; i < 4000; i++) {
      t.step(0.1, { x: 500, z: 0, heading: 0, speed: 0 });
      for (const a of t.agents) if ((a.van || a.courier) && a.dwell > 0) stopped++;
    }
    expect(stopped).toBeGreaterThan(0);
  });
});

describe('DeliveryRound (port van BakeryRound)', () => {
  const stops = [leg('A', 0, 0), leg('B', 20, 0, [[10, 5]]), leg('C', 40, 0)];
  it('start bij de eerste stop en telt tassen en status', () => {
    const r = new DeliveryRound(stops);
    expect(r.pin.name).toBe('A'); expect(r.bags).toBe(2); expect(r.finished).toBe(false);
    expect(r.status).toBe('Bezorgronde · 0 / 3 bezorgd');
  });
  it('afleveren kan alleen dichtbij (< 3,35 m)', () => {
    const r = new DeliveryRound(stops);
    expect(r.handOver({ x: 4, z: 0 })).toBe(false);
    expect(r.handOver({ x: 3, z: 0 })).toBe(true);
    expect(r.pin.name).toBe('B');
  });
  it('na de laatste stop: klaar en fiets terugbrengen eerder', () => {
    const r = new DeliveryRound(stops);
    r.handOver({ x: 0, z: 0 }); r.handOver({ x: 20, z: 0 });
    expect(r.status).toBe('3 / 3 · Breng de fiets terug');
    r.handOver({ x: 40, z: 0 });
    expect(r.finished).toBe(true); expect(r.status).toBe('Alle 3 bestellingen bezorgd!'); expect(r.pin).toBeUndefined();
  });
  it('sturing: volgt via-punt, remt bij het doel, valt terug bij handmatige invoer', () => {
    const r = new DeliveryRound(stops);
    r.handOver({ x: 0, z: 0 });
    r.assist = true;
    const p = { x: 0, z: 0, velocity: 0 };
    const input = { forward: 0, strafe: 0, yaw: 0 };
    r.guide(p, input, 0.1, 0);
    expect(input.forward).toBeGreaterThan(0);
    expect(input.yaw).toBeCloseTo(Math.atan2(0 - 10, 0 - 5), 6);
    r.guide({ x: 10, z: 5, velocity: 1 }, { forward: 0, strafe: 0, yaw: 0 }, 0.1, 0);
    expect(r.waypoint).toBe(1);
    r.guide(p, { forward: 1, strafe: 0, yaw: 0 }, 0.1, 0);
    expect(r.assist).toBe(false);
    expect(r.pausedDestination).toBe('Volgende · B');
  });
  it('roundFromShops kiest de dichtstbijzijnde keten', () => {
    const r = roundFromShops([{ x: 100, z: 0 }, { x: 10, z: 0 }, { x: 50, z: 0 }], { x: 0, z: 0 }, 3);
    expect(r.map((l) => l.target.x)).toEqual([10, 50, 100]);
  });
});
