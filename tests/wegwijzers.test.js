import { describe, it, expect } from 'vitest';
import { cleanName, wegwijzerKey, parseLines, destinationsOf, pointBeforeEnd, carSignsFromWays, cycleSigns, manualCarSigns, combine, pushOffRoad, MANUAL_CAR, compass } from '../src/lib/wegwijzers.js';
import { tileSpec, drawTile, layoutAtlas } from '../src/lib/rvvDraw.js';
import { layoutPole } from '../src/lib/bordLayout.js';

describe('sleutels', () => {
  it('schoont namen op', () => {
    expect(cleanName('RING-Zuid')).toBe('Ring Zuid');
    expect(cleanName('RING')).toBe('Ring');
    expect(cleanName('Centrum-Oost')).toBe('Centrum-Oost');
    expect(cleanName('a/b;c~d')).toBe('a b c d');
  });
  it('maakt en parseert sleutels', () => {
    const k = wegwijzerKey('W', [{ name: 'Assen', ref: 'A28' }, { name: 'Centrum' }, { name: 'x' }, { name: 'te veel' }]);
    expect(k).toBe('W:Assen~A28;Centrum;x');
    expect(parseLines(k.slice(2))).toEqual([{ name: 'Assen', ref: 'A28' }, { name: 'Centrum', ref: '' }, { name: 'x', ref: '' }]);
    expect(wegwijzerKey('W', [])).toBeNull();
    expect(wegwijzerKey('F', [{ name: 'a' }, { name: 'b' }, { name: 'c' }])).toBe('F:a;b');
  });
  it('tegelmaat volgt het aantal regels en past in het atlas', () => {
    const a = tileSpec('W:A;B;C'), b = tileSpec('W:A');
    expect(a.h).toBeGreaterThan(b.h);
    expect(a.W / a.H).toBeCloseTo(a.w / a.h, 0);
    expect(tileSpec('K:86').w).toBe(0.35);
    const l = layoutAtlas(['W:A;B;C', 'F:a~1,0', 'K:86', 'C02']);
    expect(l.missing).toEqual([]);
    expect(Object.keys(l.cells)).toHaveLength(4);
  });
  it('tekent met een nepcontext zonder fout', () => {
    const calls = [];
    const g = new Proxy({ measureText: () => ({ width: 50 }) }, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, a])), set: () => true });
    for (const k of ['W:Assen~A28;Centrum;Zuidhorn~N355', 'F:Centrum~1,0', 'K:86']) expect(drawTile(g, k)).toBe(true);
    expect(calls.length).toBeGreaterThan(10);
  });
  it('paal met wegwijzer past in de paalindeling', () => {
    const l = layoutPole({ p: [['W:A;B;C', 0]] });
    expect(l.plates).toHaveLength(1);
    const c = layoutPole({ p: [['F:a;b', 0], ['K:86', 0], ['F:a;b', Math.PI], ['K:86', Math.PI]] });
    expect(c.plates).toHaveLength(4);
  });
});

describe('OSM-bestemmingen', () => {
  it('leest destination, :backward, :lanes en refs', () => {
    expect(destinationsOf({ destination: 'A;B' }).fwd).toEqual(['A', 'B']);
    expect(destinationsOf({ 'destination:backward': 'X', 'destination:ref:backward': 'N370' })).toMatchObject({ bwd: ['X'], refB: ['N370'] });
    expect(destinationsOf({ 'destination:lanes': 'A;B|B|C' }).fwd).toEqual(['A', 'B', 'C']);
  });
  it('punt vóór het einde en richting', () => {
    const p = pointBeforeEnd([[0, 0], [100, 0]], 14);
    expect(p.x).toBeCloseTo(86); expect(p.dx).toBe(1);
    expect(compass(0, -1)).toBe(0); expect(compass(1, 0)).toBe(90);
  });
  it('zet het bord rechts van de rijrichting en voegt dichtbijzijnde wegen samen', () => {
    const ways = [
      { id: 1, tags: { highway: 'secondary', destination: 'Centrum' }, pts: [[0, 0], [100, 0]] }, // oost; rechts = +z (zuid)
      { id: 2, tags: { highway: 'secondary_link', destination: 'UMCG', 'destination:ref': 'N7' }, pts: [[0, 10], [100, 10]] },
      { id: 3, tags: { highway: 'residential', destination: 'Nee' }, pts: [[0, 0], [100, 0]] },
      { id: 4, tags: { highway: 'secondary', 'destination:backward': 'Assen' }, pts: [[0, 500], [100, 500]] },
    ];
    const s = carSignsFromWays(ways);
    expect(s).toHaveLength(2);
    expect(s[0].z).toBeGreaterThan(0);
    expect(s[0].p[0][0]).toMatch(/^W:Centrum~N7;UMCG(@[lsr])?$/);
    expect(s[1].x).toBeCloseTo(14, 0); // achterwaarts: begin van de weg
    expect(carSignsFromWays(ways, { accept: () => false })).toEqual([]);
  });
});

describe('van de rijbaan af', () => {
  const world = { roads: [{ group: 'road', width: 6, points: [[0, 0], [100, 0]] }], buildings: [{ footprint: [[0, 4], [100, 4], [100, 8], [0, 8]] }] };
  it('laat vrije plekken staan en schuift anders op', () => {
    expect(pushOffRoad(50, 20, [0, 1], world)).toEqual({ x: 50, z: 20 });
    const q = pushOffRoad(50, 1, [0, 1], world);
    expect(q.z).toBeGreaterThan(8); // voorbij weg (3 + 1,2) en gebouw (tot 8)
    expect(pushOffRoad(50, 1, [0, 1], world, { maxPush: 2 })).toBeNull();
  });
});

describe('fiets en handmatig', () => {
  it('knooppuntpaal met beide kanten en afgeleide afstand', () => {
    const nodes = [{ id: 1, x: 0, z: 0, tags: { rcn_ref: '86' } }, { id: 2, x: 5, z: 5, tags: { highway: 'x' } }];
    const s = cycleSigns(nodes, [{ pts: [[-50, 0], [50, 0]] }], [{ name: 'Centrum', x: 1000, z: 0 }]);
    expect(s).toHaveLength(1);
    expect(s[0].z).toBeCloseTo(1.6); // rechts van oostwaarts = zuid
    expect(s[0].p.map((q) => q[0])).toEqual(['F:Centrum~1,5', 'K:86', 'F:Centrum~1,5', 'K:86']);
    expect(Math.abs(s[0].p[0][1] - s[0].p[2][1])).toBeCloseTo(Math.PI, 1);
  });
  it('handmatige lijst geeft geldige borden vóór het kruispunt', () => {
    const s = manualCarSigns(MANUAL_CAR);
    expect(s).toHaveLength(MANUAL_CAR.length);
    const m = manualCarSigns([{ at: [100, 100], bearing: 90, lines: [['Centrum']] }])[0];
    expect(m.x).toBeCloseTo(78); expect(m.z).toBeCloseTo(104.5);
    expect(m.src).toBe('handmatig');
  });
  it('OSM gaat voor handmatig op dezelfde plek', () => {
    const osm = [{ x: 0, z: 0, p: [['W:A', 1]] }], man = [{ x: 5, z: 5, p: [['W:B', 1]] }, { x: 500, z: 0, p: [['W:C', 1]] }];
    expect(combine(osm, man, []).map((p) => p.p[0][0])).toEqual(['W:A', 'W:C']);
  });
});

describe('richtingspijlen op wegwijzers', () => {
  it('sleutel met pijl round-trip', () => {
    const k = wegwijzerKey('W', [{ name: 'Assen', ref: 'A28', dir: 'r' }, { name: 'Centrum', dir: 'l' }, { name: 'Station', dir: 'x' }]);
    expect(k).toBe('W:Assen~A28@r;Centrum@l;Station');
    expect(parseLines(k.slice(2))).toEqual([{ name: 'Assen', ref: 'A28', dir: 'r' }, { name: 'Centrum', ref: '', dir: 'l' }, { name: 'Station', ref: '' }]);
    expect(wegwijzerKey('F', [{ name: 'a', dir: 'l' }])).toBe('F:a');
  });
  it('richting t.o.v. de rijrichting', async () => {
    const { turnDir } = await import('../src/lib/wegwijzers.js');
    const { project } = await import('../src/lib/coords.js');
    const c = project(53.2194, 6.5665); // Centrum
    expect(turnDir('Centrum', c.x, c.z + 500, 0)).toBe('s');      // zuid van centrum, rijdend naar noord
    expect(turnDir('Centrum', c.x, c.z + 500, 270)).toBe('r');    // rijdend naar west: centrum ligt rechts (noord)
    expect(turnDir('Centrum', c.x, c.z + 500, 90)).toBe('l');
    expect(turnDir('Centrum', c.x, c.z + 500, 180)).toBeNull();   // achter ons
    expect(turnDir('Nergens', 0, 0, 0)).toBeNull();
  });
  it('handmatige borden krijgen pijlen', () => {
    expect(manualCarSigns().some((p) => /@[lsr]/.test(p.p[0][0]))).toBe(true);
  });
});
