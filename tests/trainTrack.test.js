import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { railGraph, assignTracks, trackRoutes, trainPath, pointAt, stopHead, platformLength } from '../src/lib/trainTrack.js';

// Klein emplacement: twee doorgaande sporen (1 noord, 2 zuid) langs een perron, met aan de oostkant een splitsing in
// twee hoofdsporen en aan de westkant één spoor; spoor 3 is een kopspoor (buffer in het westen).
const fixture = () => [
  { kind: 'rail', points: [[-300, 0], [-100, 0]] }, // west, naar spoor 1
  { kind: 'rail', points: [[-100, 0], [0, 0], [100, 0]] }, // spoor 1 (kruist x=0)
  { kind: 'rail', points: [[-100, 0], [-60, 6], [0, 6], [100, 6]] }, // spoor 2 (aftakking west)
  { kind: 'rail', points: [[-50, 12], [0, 12], [100, 12]] }, // spoor 3, kopspoor
  { kind: 'rail', points: [[100, 0], [300, -4]] }, // oost noord
  { kind: 'rail', points: [[100, 6], [180, 4], [300, 4]] }, // oost zuid
  { kind: 'rail', points: [[100, 0], [140, 2], [180, 4]] }, // overloopwissel noord → zuid
  { kind: 'rail', points: [[100, 12], [140, 8], [180, 4]] }, // spoor 3 voegt in op oost zuid
  { kind: 'platform', polygon: [[-80, 2], [80, 2], [80, 4], [-80, 4], [-80, 2]] },
  { kind: 'platform', polygon: [[-40, 8.5], [80, 8.5], [80, 9.5], [-40, 9.5], [-40, 8.5]] },
];
const station = { x: 0, z: 6 };

describe('railGraph', () => {
  it('splitst sporen op eindpunten van andere sporen (wissels)', () => {
    const g = railGraph([{ kind: 'rail', points: [[0, 0], [10, 0], [20, 0]] }, { kind: 'rail', points: [[10, 0], [20, 5]] }]);
    expect(g.edges).toHaveLength(3);
    expect(g.nodes.get('10,0').edges).toHaveLength(3);
  });
});

describe('assignTracks', () => {
  it('zonder OSM-tags: volgorde noord → zuid langs de stationsas', () => {
    const r = assignTracks(fixture(), station);
    expect(r.source).toBe('order');
    expect(r.tracks).toEqual({ 1: 1, 2: 2, 3: 3 });
  });
  it('railway:track_ref (r.track) wint van de volgorde', () => {
    const rw = fixture();
    rw[1].track = '2'; rw[2].track = '1';
    const r = assignTracks(rw, station);
    expect(r.source).toBe('osm');
    expect(r.tracks['1']).toBe(2);
    expect(r.tracks['2']).toBe(1);
  });
});

describe('trackRoutes', () => {
  const routes = trackRoutes(fixture(), { station, extend: 50 });
  it('doorgaand spoor: open naar west en oost, met verlenging voorbij de rand', () => {
    expect(routes['1'].w.open).toBe(true);
    expect(routes['1'].e.open).toBe(true);
    const p = trainPath(routes['1'], 'w', 'e');
    expect(p.points[0][0]).toBeCloseTo(-350, 0);
    expect(p.points[p.points.length - 1][0]).toBeGreaterThan(340);
  });
  it('kopspoor: geen open westkant', () => {
    expect(routes['3'].w.open).toBe(false);
    expect(routes['3'].e.open).toBe(true);
  });
  it('rechtsrijden: oostwaarts vertrek over het zuidelijke (rechter) hoofdspoor, aankomst over het noordelijke', () => {
    const out = trainPath(routes['1'], 'w', 'e'), inn = trainPath(routes['1'], 'e', 'w');
    expect(pointAt(out, 250)[1]).toBeGreaterThan(pointAt(inn, 250)[1]);
  });
  it('perronbereik langs het spoor en stopplaats aan het perroneinde', () => {
    const r = routes['2'];
    expect(platformLength(r)).toBeGreaterThan(120);
    const mid = (r.platform[0] + r.platform[1]) / 2;
    expect(stopHead(r, 1, 40)).toBeCloseTo(mid + 20); // midden op het perron
    expect(stopHead(r, -1, 40)).toBeCloseTo(mid - 20);
    expect(stopHead(r, 1, 1000)).toBeCloseTo(r.platform[1] - 6); // te lang: tot het perroneinde
    expect(stopHead(r, -1, 1000)).toBeCloseTo(r.platform[0] + 6);
  });
  it('ankergebonden s: het perron ligt op elk pad op dezelfde plek', () => {
    const r = routes['1'], a = trainPath(r, 'w', 'e'), b = trainPath(r, 'e', 'w');
    const s = (r.platform[0] + r.platform[1]) / 2;
    expect(pointAt(a, s)[0]).toBeCloseTo(pointAt(b, s)[0], 6);
  });
});

describe('echte data (public/city.json)', () => {
  const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url)));
  const routes = trackRoutes(city.railways);
  it('zeven sporen; 1-3 doorgaand (Arriva), 4-7 kopspoor met open oostkant (NS)', () => {
    expect(Object.keys(routes).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    for (const t of ['1', '2', '3']) expect([routes[t].w.open, routes[t].e.open]).toEqual([true, true]);
    for (const t of ['4', '5', '6', '7']) expect([routes[t].w.open, routes[t].e.open]).toEqual([false, true]);
  });
  it('spoornummer = volgorde noord → zuid zoals OSM railway:track_ref (1 noord … 7 zuid)', () => {
    const z = (t) => pointAt(trainPath(routes[t], 'w', 'e'), (routes[t].platform[0] + routes[t].platform[1]) / 2)[1];
    // langs de stationsas: oplopende z
    const at = (t) => { const p = trainPath(routes[t], 'w', 'e'); let best = null; for (let s = p.sMin; s < p.sMax; s += 1) { const q = pointAt(p, s); if (!best || Math.abs(q[0] + 140) < Math.abs(best[0] + 140)) best = q; } return best[1]; };
    const zs = ['1', '2', '3', '4', '5', '6', '7'].map(at);
    for (let i = 1; i < zs.length; i++) expect(zs[i]).toBeGreaterThan(zs[i - 1]);
    expect(z('4')).toBeGreaterThan(z('1'));
  });
  it('met OSM-tags (zoals de volgende build-city) dezelfde koppeling', () => {
    const order = assignTracks(city.railways).tracks;
    const tagged = city.railways.map((r, i) => {
      const t = Object.entries(order).find(([, idx]) => idx === i)?.[0];
      return t ? { ...r, track: t } : r;
    });
    const res = assignTracks(tagged);
    expect(res.source).toBe('osm');
    expect(res.tracks).toEqual(order);
  });
  it('elk spoor heeft een perronbereik van minstens 200 m (spoor 1 leent dat van spoor 2: geen perronvlak in OSM)', () => {
    for (const r of Object.values(routes)) expect(platformLength(r)).toBeGreaterThan(200);
    expect(routes['1'].platformFrom).toBe('2');
  });
  it('alle paden lopen tot voorbij de rand van het speelgebied (x -699 west, z 1062 oost)', () => {
    for (const r of Object.values(routes)) {
      for (const [en, ex] of [['w', 'e'], ['e', 'w'], ['e', 'e']]) {
        if (!r[en].open) continue;
        const p = trainPath(r, en, ex), a = p.points[0], b = p.points[p.points.length - 1];
        if (r.w.open) expect(a[0]).toBeLessThan(-699);
        expect(b[1]).toBeGreaterThan(1062);
      }
    }
  });
});
