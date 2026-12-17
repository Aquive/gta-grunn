import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  pavingForRoad, pavingForPlaza, applyPaving, polygonAxis, segmentUv, rotatedUv, cumulativeLengths, hash01, stoneColor,
  winkelCell, paintWinkel, WINKEL, WINKEL_METERS, herringboneCell, visgraatSample, paintVisgraat, VISGRAAT, VISGRAAT_METERS,
  WINKEL_PED_WIDTH, hexToRgb, widenable, createFacadeRay, fitStreetWidth, PAVE_WIDTH_MAX,
} from '../src/lib/paving.js';
import { unpackCity } from '../src/lib/cityPack.js';

const inside = () => true, outside = () => false;
const road = (o) => ({ group: 'road', kind: 'residential', width: 6, points: [[0, 0], [10, 0]], access: 'all', surface: 'paving_stones', ...o });

describe('straatclassificatie', () => {
  it('voetgangersstraat binnen de diepenring → winkelklinker', () => {
    expect(pavingForRoad(road({ group: 'pedestrian', kind: 'pedestrian', width: 3, name: 'Zwanestraat' }), inside)).toBe('winkel');
  });
  it('autovrije woonstraat (access none) → winkel, ook als OSM asfalt zegt (Oosterstraat)', () => {
    expect(pavingForRoad(road({ access: 'none', name: 'Folkingestraat' }), inside)).toBe('winkel');
    expect(pavingForRoad(road({ access: 'none', surface: 'asphalt', name: 'Oosterstraat' }), inside)).toBe('winkel');
  });
  it('woonerf → winkel', () => expect(pavingForRoad(road({ kind: 'living_street' }), inside)).toBe('winkel'));
  it('gewone straat met verkeer blijft zoals hij was', () => {
    expect(pavingForRoad(road({ access: 'all' }), inside)).toBeNull();
    expect(pavingForRoad(road({ kind: 'tertiary', access: 'none' }), inside)).toBeNull();
  });
  it('kinderkopjes blijven kinderkopjes', () => expect(pavingForRoad(road({ access: 'none', surface: 'sett' }), inside)).toBeNull());
  it('stoep (footway) en fietspad niet', () => {
    expect(pavingForRoad(road({ group: 'pedestrian', kind: 'footway', access: 'none' }), inside)).toBeNull();
    expect(pavingForRoad(road({ group: 'cycleway', kind: 'cycleway', access: 'none' }), inside)).toBeNull();
  });
  it('buiten de diepenring niets', () => expect(pavingForRoad(road({ group: 'pedestrian', kind: 'pedestrian' }), outside)).toBeNull());
  it('Grote Markt → visgraat (weg en plein); Vismarkt-plein houdt kinderkopjes', () => {
    expect(pavingForRoad(road({ group: 'pedestrian', kind: 'pedestrian', name: 'Grote Markt' }), inside)).toBe('visgraat');
    const sq = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
    expect(pavingForPlaza({ name: 'Grote Markt', polygon: sq }, inside)).toBe('visgraat');
    expect(pavingForPlaza({ name: 'Vismarkt', polygon: sq }, inside)).toBeNull();
  });
  it('echte city.json: Herestraat/Zwanestraat/Folkingestraat winkel, Grote Markt visgraat, buiten de ring niets', () => {
    const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url))));
    const stats = applyPaving(city);
    const by = (n) => new Set(city.roads.filter((r) => r.name === n).map((r) => r.paving ?? null));
    for (const n of ['Zwanestraat', 'Folkingestraat', 'Poelestraat', 'Oosterstraat']) expect(by(n)).toEqual(new Set(['winkel']));
    expect(by('Herestraat').has('winkel')).toBe(true);
    expect(by('Grote Markt')).toEqual(new Set(['visgraat']));
    const gm = city.plazas.find((p) => p.name === 'Grote Markt');
    expect(gm.paving).toBe('visgraat');
    expect(city.plazas.find((p) => p.name === 'Vismarkt').paving).toBeUndefined();
    expect(stats.winkel).toBeGreaterThan(20);
    for (const r of city.roads.filter((x) => x.paving === 'winkel' && x.group === 'pedestrian')) {
      expect(r.width).toBe(3); // r.width blijft: alleen de bestrating (paveWidth) loopt door tot de gevels
      if (!widenable(r.name)) expect(r.paveWidth).toBeUndefined();
      if (r.paveWidth) { expect(r.paveWidth).toBeGreaterThan(3); expect(r.paveWidth).toBeLessThanOrEqual(PAVE_WIDTH_MAX); }
    }
    const here = city.roads.filter((r) => r.name === 'Herestraat' && r.group === 'pedestrian');
    for (const r of here) expect(r.paveWidth).toBeGreaterThan(6);
    // Grote Markt-wegen delen de visgraat-as met het plein (naadloos)
    for (const r of city.roads.filter((x) => x.paving === 'visgraat')) expect(r.pavingAngle).toBe(gm.pavingAngle);
  });
});

describe('verbreden', () => {
  it('straten en pleinen wel, stegen/gangen/Kleine … niet', () => {
    for (const n of ['Herestraat', 'Zwanestraat', 'Poelestraat']) expect(widenable(n)).toBe(true);
    for (const n of ['Waagplein', 'Nieuwe Markt', 'Tingtangstraatje', 'Postrijdersgang', 'Engelenpoortje', 'Kleine Pelsterstraat', null, 'Achter de Muur']) expect(widenable(n)).toBe(false);
  });
});

describe('gevelafstand', () => {
  const box = (x0, z0, x1, z1) => ({ footprint: [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]] });
  it('straal raakt de eerste gevel', () => {
    const ray = createFacadeRay([box(4, -10, 10, 10)]);
    expect(ray(0, 0, 1, 0, 8)).toBeCloseTo(4);
    expect(ray(0, 0, -1, 0, 8)).toBe(Infinity);
  });
  it('asymmetrische straat: breedte dekt de verste gevel (2 × 5 + 0,4)', () => {
    // straat langs z (x = 0), gevels op x = −3 en x = +5
    const ray = createFacadeRay([box(-9, -50, -3, 50), box(5, -50, 11, 50)]);
    expect(fitStreetWidth([[0, -20], [0, 20]], ray)).toBeCloseTo(10.4);
  });
  it('zonder gevels: fallback; begrensd op PAVE_WIDTH_MAX', () => {
    expect(fitStreetWidth([[0, 0], [0, 20]], createFacadeRay([]))).toBe(WINKEL_PED_WIDTH);
    const ray = createFacadeRay([box(7.9, -50, 12, 50)]);
    expect(fitStreetWidth([[0, -20], [0, 20]], ray)).toBeLessThanOrEqual(PAVE_WIDTH_MAX);
  });
});

describe('verband-oriëntatie', () => {
  it('polygonAxis: rechthoek gedraaid over 20° → 20° (mod 90°)', () => {
    const t = (20 * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const pts = [[0, 0], [30, 0], [30, 10], [0, 10], [0, 0]].map(([x, z]) => [x * c - z * s, x * s + z * c]);
    expect(polygonAxis(pts)).toBeCloseTo(t, 6);
    const t2 = (110 * Math.PI) / 180, c2 = Math.cos(t2), s2 = Math.sin(t2);
    expect(polygonAxis([[0, 0], [30, 0], [30, 10], [0, 10], [0, 0]].map(([x, z]) => [x * c2 - z * s2, x * s2 + z * c2]))).toBeCloseTo(t, 6);
  });
  it('segmentUv: u langs de as (met s0), v dwars; ook voor een schuin segment', () => {
    expect(segmentUv(5, 2, [0, 0], [10, 0], 100)).toEqual([105, -2]);
    const [u, v] = segmentUv(3, 4, [0, 0], [6, 8], 0);
    expect(u).toBeCloseTo(5); expect(v).toBeCloseTo(0);
  });
  it('winkelverband: lange kant (25 px) dwars op de straat (v), smalle kant (7 px) langs de straat (u)', () => {
    const k0 = winkelCell(0, 0).key, along = [], across = [];
    for (let x = 0; x < 20; x++) if (winkelCell(x, 0).kind === 'brick' && winkelCell(x, 0).key.join() === k0.join()) along.push(x);
    for (let y = 0; y < 40; y++) if (winkelCell(0, y).kind === 'brick' && winkelCell(0, y).key.join() === k0.join()) across.push(y);
    expect(along.length).toBe(WINKEL.row - 1);
    expect(across.length).toBe(WINKEL.brick - 1);
  });
  it('halfsteensverband: buurrijen schuiven een halve steen op', () => {
    const jointsAt = (x) => [...Array(200).keys()].filter((y) => winkelCell(x, y).kind === 'joint');
    const a = jointsAt(2), b = jointsAt(2 + WINKEL.row);
    expect(a.length).toBeGreaterThan(3);
    expect(b.every((y) => !a.includes(y))).toBe(true);
    expect(b.map((y) => y - WINKEL.brick / 2).every((y) => a.includes(y) || y < 0)).toBe(true);
  });
  it('rotatedUv draait om de oorsprong', () => {
    const [u, v] = rotatedUv(1, 0, Math.PI / 2);
    expect(u).toBeCloseTo(0); expect(v).toBeCloseTo(-1);
  });
  it('cumulativeLengths', () => expect(cumulativeLengths([[0, 0], [3, 4], [3, 10]])).toEqual([0, 5, 11]));
});

describe('visgraat-geometrie', () => {
  it('elke plek ligt in precies één steen (H of V), stenen n × 1', () => {
    const n = 4;
    for (let i = 0; i < 4000; i++) {
      const x = (hash01(i, 1) - 0.5) * 50, y = (hash01(i, 2) - 0.5) * 50;
      const c = herringboneCell(x, y, n);
      expect(c.along).toBeGreaterThanOrEqual(0); expect(c.along).toBeLessThan(n);
      expect(c.across).toBeGreaterThanOrEqual(0); expect(c.across).toBeLessThan(1);
      const mod = (a, m) => ((a % m) + m) % m;
      const inH = mod(x - Math.floor(y), 2 * n) < n, inV = mod(y - Math.floor(x) - 1, 2 * n) < n;
      expect(inH !== inV).toBe(true); // nooit overlap, nooit gat
      // het midden ligt in dezelfde steen
      const m = herringboneCell(c.cx, c.cy, n);
      expect([m.h, m.cx, m.cy]).toEqual([c.h, c.cx, c.cy]);
    }
  });
  it('stenen staan op 45° in de textuur (V-vorm), sleutel periodiek met de textuurmaat', () => {
    const S = VISGRAAT.size;
    for (let i = 0; i < 300; i++) {
      const x = hash01(i, 5) * S, y = hash01(i, 6) * S;
      const a = visgraatSample(x, y), b = visgraatSample(x + S, y - S);
      expect(a).toEqual(b);
    }
  });
});

describe('textuur en kleur', () => {
  const mean = ({ data }, pred = () => true) => {
    const s = [0, 0, 0]; let n = 0;
    for (let i = 0; i < data.length; i += 4) if (pred(i / 4)) { s[0] += data[i]; s[1] += data[i + 1]; s[2] += data[i + 2]; n++; }
    return s.map((v) => v / n);
  };
  const near = (a, hex, tol) => hexToRgb(hex).forEach((v, i) => expect(Math.abs(a[i] - v)).toBeLessThan(tol));

  it('stoneColor: deterministisch, binnen het palet ± jitter', () => {
    const pal = [{ hex: '#a88d6c', w: 1 }];
    expect(stoneColor(pal, 0.3)).toEqual(stoneColor(pal, 0.3));
    const c = stoneColor(pal, 0.77, 0.07);
    near(c, '#a88d6c', 16);
  });
  it('winkel: maat, gemiddelde steenkleur zand-oker, blauwgrijze banden, voegen ~10 %', () => {
    const t = paintWinkel();
    expect(t.data.length).toBe(WINKEL.width * WINKEL.height * 4);
    expect(WINKEL_METERS[0]).toBeCloseTo(4.096); expect(WINKEL_METERS[1]).toBeCloseTo(16.64);
    const cell = (p) => winkelCell(p % WINKEL.width, Math.floor(p / WINKEL.width));
    near(mean(t, (p) => cell(p).kind === 'brick'), '#a68a68', 14);
    const band = mean(t, (p) => cell(p).kind === 'band');
    expect(band[2]).toBeGreaterThan(band[0] + 25); // blauw
    near(band, '#798aa9', 16);
    let joints = 0; for (let p = 0; p < WINKEL.width * WINKEL.height; p++) if (cell(p).kind === 'joint') joints++;
    expect(joints / (WINKEL.width * WINKEL.height)).toBeGreaterThan(0.12);
    expect(joints / (WINKEL.width * WINKEL.height)).toBeLessThan(0.22);
  });
  it('winkel: naadloos (rand x=0 sluit aan op x=W-1 zoals binnenin)', () => {
    for (let y = 0; y < WINKEL.height; y += 7) {
      expect(winkelCell(-1, y)).toEqual(winkelCell(WINKEL.width - 1, y));
      expect(winkelCell(WINKEL.width, y)).toEqual(winkelCell(0, y));
    }
  });
  it('visgraat: bruinrood en grijsrood, nergens paars of blauw (geen mauve plein), ~5 m per tegel', () => {
    const V = { ...VISGRAAT, size: 128, ss: 1 }; // klein en snel
    const t = paintVisgraat(V);
    expect(VISGRAAT_METERS[0]).toBeCloseTo(4.98, 1);
    let red = 0, grey = 0, blue = 0;
    for (let i = 0; i < t.data.length; i += 4) {
      const r = t.data[i], g = t.data[i + 1], b = t.data[i + 2];
      if (r > b + 25) red++; else if (r >= b) grey++;
      if (b > r || b > g + 4) blue++; // blauw of paars/mauve (b boven g)
    }
    const n = t.data.length / 4;
    expect(red / n).toBeGreaterThan(0.3);
    expect(grey / n).toBeGreaterThan(0.1);
    expect(blue / n).toBeLessThan(0.01);
    near(mean(t), '#6e5549', 18);
  });
});

describe('keperverband (rijbaanklinkers)', () => {
  it('512 px, ~4,5 m, naadloos en niet effen; stenen 20 × 10 cm', async () => {
    const { paintKeper, KEPER, KEPER_METERS } = await import('../src/lib/paving.js');
    const t = paintKeper();
    expect(t.width).toBe(512);
    expect(t.meters).toEqual(KEPER_METERS);
    expect(KEPER_METERS[0]).toBeCloseTo(4.526, 2);
    expect(KEPER.n * KEPER.W).toBeCloseTo(0.2);
    const kleuren = new Set();
    for (let i = 0; i < t.data.length; i += 4 * 97) kleuren.add(t.data[i] * 65536 + t.data[i + 1] * 256 + t.data[i + 2]);
    expect(kleuren.size).toBeGreaterThan(30);
    // naadloos: de rij pixels over de rand (x = 511 → 0) verschilt niet abrupt van binnen de steen
    let sprong = 0;
    for (let y = 0; y < 512; y++) { const a = (y * 512 + 511) * 4, b = (y * 512) * 4; sprong += Math.abs(t.data[a] - t.data[b]); }
    expect(sprong / 512).toBeLessThan(40);
  });
});
