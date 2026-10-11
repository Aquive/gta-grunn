import { describe, it, expect } from 'vitest';
import { Readable } from 'node:stream';
import {
  normalizeCode, plateKey, parseKey, subKey, faceRot, compassOf, viewBearing, groupByPole, poleFromRows, stacksOf,
  signFromRow, buildVerkeersborden, bikeContraLines, createLineIndex, ROAD_MARGIN, shouldFlip,
} from '../src/lib/verkeersborden.js';
import { layoutPole, BOTTOM } from '../src/lib/bordLayout.js';
import { tileSpec, subClass, drawTile, layoutAtlas, drawAtlas, CLASSES } from '../src/lib/rvvDraw.js';
import { rdToWgs } from '../src/lib/rdToWgs.js';
import { toRD } from '../src/lib/rd.js';
import { project } from '../src/lib/coords.js';
import { reduceFeature, streamFeatures } from '../scripts/fetch-verkeersborden.mjs';

const deg = (r) => r * 180 / Math.PI;

describe('RVV-code → tegelsleutel', () => {
  it('normaliseert codes', () => {
    expect(normalizeCode('C2')).toBe('C02');
    expect(normalizeCode('C12')).toBe('C12');
    expect(normalizeCode('G12a')).toBe('G12');
    expect(normalizeCode('G12b')).toBe('G12E');
    expect(normalizeCode('onbekend')).toBeNull();
    expect(normalizeCode(undefined)).toBeNull();
  });
  it('eenrichting / inrijden verboden / C01', () => {
    expect(plateKey({ code: 'C2' })).toBe('C02');
    expect(plateKey({ code: 'C3' })).toBe('C03');
    expect(plateKey({ code: 'C1' })).toBe('C01');
    expect(plateKey({ code: 'C4', black: 'L' })).toBe('C04:L');
    expect(plateKey({ code: 'C4' })).toBeNull(); // pijlrichting onbekend
  });
  it('snelheid en zones', () => {
    expect(plateKey({ code: 'A1', black: '50' })).toBe('A01:50');
    expect(plateKey({ code: 'A1', black: '30', zone: 'ZB' })).toBe('A01:30/B');
    expect(plateKey({ code: 'A1', black: '30', zone: 'ZH' })).toBe('A01:30/B');
    expect(plateKey({ code: 'A2', black: '30', zone: 'ZE' })).toBe('A02:30');
    expect(plateKey({ code: 'A1', black: '37' })).toBeNull();
    expect(plateKey({ code: 'E1', zone: 'ZO' })).toBe('E01/B');
    expect(plateKey({ code: 'E1', zone: 'ZE' })).toBe('E01/E');
    expect(plateKey({ code: 'E1' })).toBe('E01');
    expect(plateKey({ code: 'G7', zone: 'ZB' })).toBe('G07/B');
  });
  it('overige borden: parkeren, voorrang, G, H', () => {
    for (const c of ['E4', 'E6', 'E7', 'E9', 'B6', 'B7', 'G5', 'G11', 'L2']) expect(plateKey({ code: c })).not.toBeNull();
    expect(plateKey({ code: 'H1', black: 'Groningen' })).toBe('H01:Groningen');
    expect(plateKey({ code: 'D5', black: 'R' })).toBe('D05:R');
    expect(plateKey({ code: 'J99' })).toBeNull();
    expect(plateKey({ code: 'C17', black: '3' })).toBe('C17:3');
    expect(plateKey({ code: 'C19', black: '2.50' })).toBe('C19:2.5');
    expect(plateKey({ code: 'C21', black: 'x' })).toBeNull();
    expect(plateKey({ code: 'D2', black: 'RO' })).toBe('D02:RO');
    expect(plateKey({ code: 'D2', black: 'LO' })).toBe('D02:LO');
    expect(plateKey({ code: 'D3' })).toBe('D03');
    expect(plateKey({ code: 'F3' })).toBe('F03');
    expect(plateKey({ code: 'J37' })).toBe('J37');
  });
  it('parseKey', () => {
    expect(parseKey('A01:30/B')).toEqual({ code: 'A01', param: '30', zone: 'B' });
    expect(parseKey('C02')).toEqual({ code: 'C02', param: '', zone: '' });
    expect(parseKey('H01:Haren gem. Groningen')).toEqual({ code: 'H01', param: 'Haren gem. Groningen', zone: '' });
  });
});

describe('onderborden', () => {
  it('tekst en iconen', () => {
    expect(subKey({ type: 'UIT', text: 'uitgezonderd' })).toBe('uitgezonderd|');
    expect(subKey({ type: 'UIT', text: 'uitgezonderd' }, true)).toBe('uitgezonderd|f');
    expect(subKey({ type: 'UIT', text: 'Uitgezonderd [[fietser]] [[bromfietser]]' })).toBe('uitgezonderd|fb');
    expect(subKey({ type: 'UIT', text: 'UITGEZONDERD taxi' })).toBe('uitgezonderd taxi|');
    expect(subKey({ type: 'VOOR', text: '150 m' })).toBe('150 m|');
  });
  it('pictogram-onderbord zonder tekst en onleesbaar vervallen', () => {
    expect(subKey({ type: 'VRIJ', text: '' })).toBeNull();
    expect(subKey({ type: 'VRIJ', text: 'onleesbaar' })).toBeNull();
  });
});

describe('kijkrichting', () => {
  it('azimut → rotatie (voorvlak kijkt de rijrichting tegemoet)', () => {
    expect(faceRot(0)).toBe(0); // rijdt naar het noorden → bord kijkt naar het zuiden (+z)
    expect(faceRot(90)).toBe(-1.57); // rijdt naar het oosten → bord kijkt naar het westen (-x)
    expect(Math.abs(faceRot(180))).toBe(3.14);
    expect(faceRot(270)).toBe(1.57);
    // controle op de vector: Ry(rot) zet +z op (sin rot, cos rot) = tegenover de rijrichting
    for (const b of [0, 45, 90, 200, 333]) {
      const r = faceRot(b), nx = Math.sin(r), nz = Math.cos(r);
      const rx = Math.sin(b * Math.PI / 180), rz = -Math.cos(b * Math.PI / 180); // rijrichting (x oost, z zuid)
      expect(nx * rx + nz * rz).toBeCloseTo(-1, 1);
    }
  });
  it('compassOf', () => {
    expect(compassOf(0, -1)).toBeCloseTo(0);
    expect(compassOf(1, 0)).toBeCloseTo(90);
    expect(compassOf(0, 1)).toBeCloseTo(180);
    expect(compassOf(-1, 0)).toBeCloseTo(270);
  });
  it('afgeronde kompaswaarden snappen op de wegrichting ernaast', () => {
    const road = () => 40; // weg loopt 40° (NO)
    expect(viewBearing({ bearing: 90, side: 'O', x: 0, z: 0 }, road)).toBe(40);
    expect(viewBearing({ bearing: 270, side: 'W', x: 0, z: 0 }, road)).toBe(220); // tegenovergestelde zin
    expect(viewBearing({ bearing: 180, side: 'Z', x: 0, z: 0 }, () => 100)).toBe(180); // > 55° van beide richtingen: blijft
    expect(viewBearing({ bearing: 152, side: 'ZZO', x: 0, z: 0 }, road)).toBe(152); // echte waarde blijft
    expect(viewBearing({ bearing: 90, side: 'O', x: 0, z: 0 }, () => null)).toBe(90);
    expect(viewBearing({ side: 'L', x: 0, z: 0 }, road)).toBeNull();
  });
});

describe('groeperen per paal', () => {
  const r = (x, z, key, rot = 0, subs = []) => ({ x, z, key, rot, subs });
  it('borden binnen 0,9 m op één paal, verder weg niet', () => {
    const g = groupByPole([r(0, 0, 'C02'), r(0.5, 0.4, 'C03'), r(10, 0, 'B06'), r(10.6, 0.3, 'E04')]);
    expect(g.map((x) => x.length).sort()).toEqual([2, 2]);
    expect(groupByPole([r(0, 0, 'a'), r(0.6, 0, 'b'), r(1.2, 0, 'c')])).toHaveLength(1); // ketting
  });
  it('poleFromRows: middelpunt, ontdubbelen, sorteren, max 2 onderborden', () => {
    const p = poleFromRows([r(1, 1, 'E04', 0, ['a|', 'b|', 'c|']), r(1.2, 1.2, 'C02', 0), r(0.8, 0.8, 'C02', 0), r(1, 1, 'B06', 3.14)]);
    expect(p.kind).toBe('bord');
    expect(p.x).toBeCloseTo(1, 1);
    expect(p.p.map((q) => q[0])).toEqual(['C02', 'E04', 'B06']); // C voor E, rot 0 voor 3.14; dubbele C02 weg
    expect(p.p[1]).toEqual(['E04', 0, 'a|', 'b|']);
  });
  it('stacksOf groepeert op kijkrichting', () => {
    const s = stacksOf([['C02', 0.1], ['E04', 3.0], ['C03', 0.2], ['B06', -3.1]]);
    expect(s).toHaveLength(2);
    expect(s[0].map((p) => p[0])).toEqual(['C02', 'C03']);
    expect(s[1].map((p) => p[0])).toEqual(['E04', 'B06']); // 3.0 en -3.1 liggen rond π bij elkaar
  });
});

describe('RD en omzetten van een rij', () => {
  it('rdToWgs is de inverse van toRD', () => {
    const rd = toRD(53.2194, 6.5665);
    const w = rdToWgs(rd.x, rd.y);
    expect(w.lat).toBeCloseTo(53.2194, 4);
    expect(w.lon).toBeCloseTo(6.5665, 4);
  });
  it('signFromRow zet RD om naar lokale meters (Grote Markt ≈ oorsprong)', () => {
    const rd = toRD(53.2194, 6.5665);
    const s = signFromRow({ x: rd.x, y: rd.y, code: 'C2', bearing: 90, side: 'O' }, project);
    expect(Math.hypot(s.x, s.z)).toBeLessThan(2);
    expect(s.key).toBe('C02');
    expect(signFromRow({ x: rd.x, y: rd.y, code: 'C2' }, project, () => false)).toBeNull();
    expect(signFromRow({ x: rd.x, y: rd.y, code: 'onbekend' }, project)).toBeNull();
  });
});

describe('buildVerkeersborden', () => {
  // eenrichtingsweg langs x (west → oost) op z = 0, in lokale meters; borden staan 3 m ernaast
  const rowAt = (x, z, extra) => { const w = project.inverse?.(x, z); return { w, x, z, ...extra }; };
  // RD-rijen maken uit lokale punten via toRD
  const ORIGIN = { lat: 53.2194, lon: 6.5665 };
  const mk = (dx, dz, extra) => { const lat = ORIGIN.lat - dz / 111195, lon = ORIGIN.lon + dx / (111195 * Math.cos(ORIGIN.lat * Math.PI / 180)); const rd = toRD(lat, lon); return { x: rd.x, y: rd.y, ...extra }; };
  const city = () => ({
    props: [{ kind: 'sign', x: 3, z: 3.5, rot: 0, code: 'NL:B6' }, { kind: 'sign', x: 200, z: 0, rot: 0, code: 'NL:B6' }, { kind: 'bench', x: 5, z: 5 }],
    roads: [{ id: 1, kind: 'residential', group: 'road', width: 6, oneway: true, points: [[-100, 0], [100, 0]] }],
    buildings: [{ footprint: [[50, 10], [60, 10], [60, 20], [50, 20], [50, 10]] }], water: [],
  });
  const run = (rows, bike = []) => buildVerkeersborden(rows, city(), project, () => true, bike);

  it('plaatst, snapt de richting op de weg en vervangt het OSM-bord ernaast', () => {
    const rows = [mk(3, 3.5, { code: 'C2', bearing: 270, side: 'W', sub: [{ type: 'UIT', text: 'uitgezonderd' }] }), mk(3.3, 3.4, { code: 'B6', bearing: 90, side: 'O' })];
    const { props, stats } = run(rows);
    const b = props.filter((p) => p.kind === 'bord');
    expect(b).toHaveLength(1);
    expect(b[0].p).toHaveLength(2); // C02 + B06 op dezelfde paal
    expect(stats.poles).toBe(1);
    // weg loopt oost-west: C2 kijkt (bearing 270 = rijdt west) → rotatie 1.57; B6 rijdt oost → -1.57
    const c2 = b[0].p.find((p) => p[0] === 'C02');
    expect(c2[1]).toBeCloseTo(1.57, 1);
    expect(c2[2]).toBe('uitgezonderd|');
    expect(props.filter((p) => p.kind === 'sign')).toHaveLength(1); // OSM-bord bij 3,3.5 weg, ver weg blijft
    expect(props.some((p) => p.kind === 'bench')).toBe(true);
    expect(stats.osmDropped).toBe(1);
  });
  it('niet op de rijbaan en niet in gebouwen', () => {
    const rows = [mk(0, 0.2, { code: 'C2', bearing: 90, side: 'O' }), mk(55, 15, { code: 'C2', bearing: 90, side: 'O' }), mk(20, 4, { code: 'C2', bearing: 90, side: 'O' })];
    const { stats, props } = run(rows);
    expect(props.filter((p) => p.kind === 'bord')).toHaveLength(1);
    expect(stats.removed.building).toBe(1);
    expect(stats.removed.road).toBe(1);
    expect(ROAD_MARGIN).toBeGreaterThan(0);
  });
  it('onbekende codes tellen mee als weggegooid', () => {
    const { stats } = run([mk(20, 4, { code: 'onbekend' }), mk(30, 4, { code: 'C2', bearing: 90, side: 'O' })]);
    expect(stats.dropped.code).toBe(1);
    expect(stats.plates).toBe(1);
  });
  it('voegt "uitgezonderd fietsers" toe als OSM oneway:bicycle=no zegt en het bord geen bruikbaar onderbord heeft', () => {
    const bike = [{ a: [-100, 0], b: [100, 0] }];
    const { props, stats } = run([mk(20, 4, { code: 'C2', bearing: 90, side: 'O', sub: [{ type: 'VRIJ', text: '' }] }), mk(30, 4, { code: 'C3', bearing: 90, side: 'O' }),
      mk(40, 4, { code: 'E4', bearing: 90, side: 'O' }), mk(-30, 4, { code: 'C2', bearing: 90, side: 'O', sub: [{ type: 'UIT', text: 'uitgezonderd' }] })]);
    expect(props.filter((p) => p.kind === 'bord').flatMap((p) => p.p).flatMap((p) => p.slice(2))).toEqual(['uitgezonderd|']);
    const withBike = run([mk(20, 4, { code: 'C2', bearing: 90, side: 'O', sub: [{ type: 'VRIJ', text: '' }] }), mk(30, 4, { code: 'C3', bearing: 90, side: 'O' }),
      mk(40, 4, { code: 'E4', bearing: 90, side: 'O' }), mk(-30, 4, { code: 'C2', bearing: 90, side: 'O', sub: [{ type: 'UIT', text: 'uitgezonderd' }] })], bike);
    const subs = withBike.props.filter((p) => p.kind === 'bord').flatMap((p) => p.p).map((p) => [p[0], p[2]]);
    expect(subs).toEqual(expect.arrayContaining([['C02', 'uitgezonderd|f'], ['C03', 'uitgezonderd|f'], ['E04', undefined]]));
    expect(withBike.stats.bikeSubs).toBe(3);
  });
});

describe('bikeContraLines', () => {
  it('alleen eenrichtingswegen met oneway:bicycle=no of cycleway=opposite', () => {
    const nodes = new Map([['1', { lat: 53.22, lon: 6.56 }], ['2', { lat: 53.2201, lon: 6.56 }], ['3', { lat: 53.2202, lon: 6.56 }]]);
    const way = (tags) => ({ tags: { highway: 'residential', ...tags }, nodeIds: ['1', '2', '3'] });
    expect(bikeContraLines([way({ oneway: 'yes', 'oneway:bicycle': 'no' })], nodes, project)).toHaveLength(2);
    expect(bikeContraLines([way({ oneway: 'yes', cycleway: 'opposite_lane' })], nodes, project)).toHaveLength(2);
    expect(bikeContraLines([way({ oneway: 'yes' })], nodes, project)).toHaveLength(0);
    expect(bikeContraLines([way({ 'oneway:bicycle': 'no' })], nodes, project)).toHaveLength(0);
  });
  it('createLineIndex vindt de dichtstbijzijnde lijn', () => {
    const f = createLineIndex([{ a: [0, 0], b: [10, 0] }, { a: [0, 50], b: [10, 50] }]);
    expect(f(5, 3, 5).a).toEqual([0, 0]);
    expect(f(5, 20, 5)).toBeNull();
  });
});

describe('indeling per paal', () => {
  it('stapel: bord boven, onderbord eronder, paal boven het bovenste bord', () => {
    const l = layoutPole({ p: [['C02', 0, 'uitgezonderd|f']] });
    expect(l.plates).toHaveLength(2);
    const [main, sub] = l.plates;
    expect(main.key).toBe('C02'); expect(sub.key).toBe('s:uitgezonderd|f');
    expect(main.y).toBeGreaterThan(sub.y);
    expect(main.y - main.h / 2).toBeGreaterThan(sub.y + sub.h / 2 - 1e-6);
    expect(sub.y - sub.h / 2).toBeCloseTo(BOTTOM, 2);
    expect(l.height).toBeGreaterThan(main.y + main.h / 2);
  });
  it('borden in andere richting staan niet in dezelfde stapel en krijgen elk hun verschuiving', () => {
    const l = layoutPole({ p: [['C02', 0], ['C03', Math.PI]] });
    expect(l.plates).toHaveLength(2);
    expect(l.plates[0].y).toBeCloseTo(l.plates[1].y, 5);
    expect(l.plates[0].oz).toBeGreaterThan(0);
    expect(l.plates[1].oz).toBeLessThan(0);
  });
  it('te hoge stapel krijgt een tweede kolom naast de eerste, geen verlies', () => {
    const l = layoutPole({ p: [['C02', 0, 'a|', 'b|'], ['C03', 0, 'c|', 'd|'], ['C01', 0, 'e|', 'f|']] });
    expect(l.plates).toHaveLength(9);
    expect(l.height).toBeLessThan(BOTTOM + 2.3);
    expect(new Set(l.plates.map((p) => p.ox.toFixed(2))).size).toBeGreaterThan(1);
  });
  it('zonepaal met veel platen: niets afgekapt', () => {
    const l = layoutPole({ p: [['A01:30/B', 0, 'x|', 'y|'], ['E01/B', 0, 'z|'], ['C07/B', 0]] });
    expect(l.plates).toHaveLength(6);
  });
});

describe('tekenen en atlas', () => {
  const noop = new Proxy(function () {}, { get: (_, p) => (p === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
  const KEYS = ['A01:30', 'A01:30/B', 'A02:30', 'A04:30', 'B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'C01', 'C02', 'C03', 'C04:L', 'C04:R', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16',
    'D01', 'D04', 'D05:L', 'D05:R', 'D06:L', 'D06:R', 'E01', 'E01/B', 'E01/E', 'E02', 'E03', 'E04', 'E05', 'E06', 'E07', 'E08', 'E09', 'E09/B', 'E09/E', 'E10', 'E11', 'E12', 'E13', 'F01', 'F02', 'F05', 'F06', 'F07', 'F08',
    'G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G07/B', 'G07/E', 'G11', 'G12', 'G12E', 'G13', 'G14', 'H01:Groningen', 'H02:Haren gem. Groningen', 'J24', 'C17:15', 'C18:2,3', 'C19:2.5', 'C20:4.8', 'C21:35', 'D02:RO', 'D02:LO', 'D03', 'F03', 'F04', ...Array.from({ length: 39 }, (_, i) => `J${String(i + 1).padStart(2, '0')}`), 'L02', 'L08',
    's:uitgezonderd|', 's:uitgezonderd|f', 's:uitgezonderd|fb', 's:maximaal 10 minuten|', 's:alleen voor opladen elektrische voertuigen|'];
  it('elke sleutel die plateKey kan geven heeft een tekenfunctie', () => {
    for (const k of KEYS) expect(drawTile(noop, k), k).toBe(true);
    expect(drawTile(noop, 'X99')).toBe(false);
  });
  it('plateKey-uitvoer en tegels horen bij elkaar', () => {
    for (const code of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'C1', 'C2', 'C3', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'D1', 'D4', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10', 'E11', 'E12', 'E13', 'F1', 'F2', 'F5', 'F6', 'F7', 'F8', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G11', 'G12a', 'G12b', 'G13', 'G14', 'J24', 'L2', 'L8']) {
      const key = plateKey({ code });
      expect(key, code).toBeTruthy();
      expect(drawTile(noop, key), key).toBe(true);
    }
  });
  it('tileSpec: afmetingen en klassen', () => {
    expect(tileSpec('C02')).toMatchObject({ cls: 'sq', w: 0.6, h: 0.6 });
    expect(tileSpec('A01:30/B').h).toBeGreaterThan(0.6);
    expect(tileSpec('H01:Groningen').cls).toBe('wide');
    expect(tileSpec('s:uitgezonderd|f')).toMatchObject({ cls: 'sub2', w: 0.6 });
    expect(subClass('uitgezonderd|')).toBe('sub1');
    expect(subClass('alleen voor opladen elektrische voertuigen|')).toBe('sub2');
  });
  it('layoutAtlas: unieke cellen binnen het atlas, stabiele volgorde, vol → missing', () => {
    const keys = ['C02', 'C03', 'C02', 'H01:Groningen', 's:uitgezonderd|f', 's:taxi|'];
    const a = layoutAtlas(keys), b = layoutAtlas([...keys].reverse());
    expect(Object.keys(a.cells)).toHaveLength(5);
    expect(a.cells).toEqual(b.cells);
    for (const c of Object.values(a.cells)) { expect(c.x + c.w).toBeLessThanOrEqual(a.width); expect(c.y + c.h).toBeLessThanOrEqual(a.height); }
    const cells = Object.values(a.cells);
    for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
      const p = cells[i], q = cells[j];
      expect(p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y).toBe(true);
    }
    const full = layoutAtlas(Array.from({ length: 400 }, (_, i) => `H01:Plaats${i}`), 512);
    expect(full.missing.length).toBeGreaterThan(0);
    expect(CLASSES.sq.cw).toBe(128);
  });
  it('drawAtlas meldt niet-getekende sleutels', () => {
    const layout = layoutAtlas(['C02', 'X99']);
    expect(drawAtlas(noop, layout)).toEqual(['X99']);
  });
});

describe('kijkrichting op tweerichtingswegen', () => {
  const line = { a: [0, 0], b: [0, -100], oneway: false }; // weg naar het noorden
  it('bord links van de rijrichting op een tweerichtingsweg: omdraaien', () => {
    // rijrichting noord (0°): rechts = oost (+x); bord op x=-3 staat links
    expect(shouldFlip('A01', 0, -3, -50, line)).toBe(true);
    expect(shouldFlip('A01', 0, 3, -50, line)).toBe(false);
    expect(shouldFlip('A01', 180, -3, -50, line)).toBe(false); // zuidwaarts: x=-3 is rechts
  });
  it('niet op eenrichtingsweg, niet voor parkeerborden, niet bij dwarse weg of op de as', () => {
    expect(shouldFlip('A01', 0, -3, -50, { ...line, oneway: true })).toBe(false);
    expect(shouldFlip('E04', 0, -3, -50, line)).toBe(false);
    expect(shouldFlip('A01', 90, -3, -50, line)).toBe(false);
    expect(shouldFlip('A01', 0, -0.4, -50, line)).toBe(false);
  });
});

describe('fetch-script', () => {
  const feat = (props, c = [233000, 581000]) => ({ type: 'Feature', id: 'x', geometry: { type: 'Point', coordinates: c }, properties: props });
  it('reduceFeature houdt alleen wat nodig is', () => {
    const r = reduceFeature(feat({ rvvCode: 'A1', blackCode: 30, zoneCode: 'ZB', bearing: 90, side: 'O', status: 'PLACED', textSigns: [{ type: 'UIT', text: 'uitgezonderd' }], imageUrl: 'http://x', roadName: 'a' }));
    expect(r).toEqual({ x: 233000, y: 581000, code: 'A1', black: '30', zone: 'ZB', bearing: 90, side: 'O', sub: [{ type: 'UIT', text: 'uitgezonderd' }] });
    expect(r.imageUrl).toBeUndefined();
    expect(reduceFeature(feat({ rvvCode: 'onbekend' }))).toBeNull();
    expect(reduceFeature(feat({ rvvCode: 'C2', status: 'REMOVED' }))).toBeNull();
  });
  it('streamFeatures filtert op de box', async () => {
    const f = (x, y, id) => JSON.stringify({ type: 'Feature', id, geometry: { type: 'Point', coordinates: [x, y] }, properties: { rvvCode: 'C2' } });
    const body = `{"type":"FeatureCollection","features":[${f(233000, 581000, 'a')},${f(100000, 400000, 'b')},${f(234000, 582000, 'c')}]}`;
    const { features, total } = await streamFeatures(Readable.from([body.slice(0, 120), body.slice(120)]).setEncoding?.('utf8') ?? Readable.from([body]), { xMin: 224000, xMax: 241000, yMin: 576000, yMax: 590000 });
    expect(total).toBe(3);
    expect(features.map((x) => x.id)).toEqual(['a', 'c']);
  });
});
