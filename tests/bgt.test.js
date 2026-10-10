import { describe, it, expect } from 'vitest';
import {
  classifyBgt, isCurrent, surfaceOf, functionOf, cleanRing, prepareRings, area2, encodeGround, decodeGround,
  bgtCells, cellRdBbox, unproject, GROUND_CLASSES, CLASS_INDEX, geometryPolygons,
  sharedKeepSet, pointKey, groundFromFeatures, interiorPoint, assignGroundTiles,
} from '../src/lib/bgt.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { project, ORIGIN } from '../src/lib/coords.js';

const cur = (p) => ({ status: 'bestaand', eind_registratie: null, termination_date: null, relatieve_hoogteligging: 0, ...p });

describe('classifyBgt', () => {
  it('rijbaan: gesloten verharding = asfalt, open = klinkers', () => {
    expect(classifyBgt('wegdeel', cur({ functie: 'rijbaan lokale weg', fysiek_voorkomen: 'gesloten verharding' }))).toBe('asfalt');
    expect(classifyBgt('wegdeel', cur({ functie: 'rijbaan lokale weg', fysiek_voorkomen: 'open verharding' }))).toBe('rijklinker');
    expect(classifyBgt('wegdeel', cur({ functie: 'OV-baan', fysiek_voorkomen: 'gesloten verharding' }))).toBe('asfalt');
  });
  it('fietspad, voetpad, voetgangersgebied, parkeervlak, inrit, spoorbaan', () => {
    expect(classifyBgt('wegdeel', cur({ functie: 'fietspad', fysiek_voorkomen: 'gesloten verharding' }))).toBe('fietspad');
    expect(classifyBgt('wegdeel', cur({ functie: 'fietspad', fysiek_voorkomen: 'open verharding' }))).toBe('fietsklinker');
    expect(classifyBgt('wegdeel', cur({ functie: 'voetpad', fysiek_voorkomen: 'open verharding' }))).toBe('trottoir');
    expect(classifyBgt('wegdeel', cur({ functie: 'voetpad', fysiek_voorkomen: 'half verhard' }))).toBe('halfverhard');
    expect(classifyBgt('wegdeel', cur({ functie: 'voetgangersgebied', fysiek_voorkomen: 'open verharding' }))).toBe('voetgangers');
    expect(classifyBgt('wegdeel', cur({ functie: 'parkeervlak', fysiek_voorkomen: 'open verharding' }))).toBe('parkeren');
    expect(classifyBgt('wegdeel', cur({ functie: 'inrit', fysiek_voorkomen: 'open verharding' }))).toBe('verhard');
    expect(classifyBgt('wegdeel', cur({ functie: 'spoorbaan', fysiek_voorkomen: 'gesloten verharding' }))).toBe('spoor');
  });
  it('groen en onverhard', () => {
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'grasland overig' }))).toBe('gras');
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'groenvoorziening' }))).toBe('plantsoen');
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'struiken' }))).toBe('heesters');
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'loofbos' }))).toBe('bos');
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'bouwland' }))).toBe('bouwland');
    expect(classifyBgt('onbegroeidterreindeel', cur({ fysiek_voorkomen: 'onverhard' }))).toBe('halfverhard');
    expect(classifyBgt('onbegroeidterreindeel', cur({ fysiek_voorkomen: 'erf' }))).toBe('erf');
    expect(classifyBgt('onbegroeidterreindeel', cur({ fysiek_voorkomen: 'gesloten verharding' }))).toBe('verhard');
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'heesters' }))).toBe('heesters');
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'gras- en kruidachtigen' }))).toBe('gras');
    expect(classifyBgt('begroeidterreindeel', cur({ fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'bosplantsoen' }))).toBe('bos');
    expect(classifyBgt('ondersteunendwegdeel', cur({ functie: 'berm', fysiek_voorkomen: 'groenvoorziening' }))).toBe('plantsoen');
    expect(classifyBgt('ondersteunendwegdeel', cur({ functie: 'verkeerseiland', fysiek_voorkomen: 'open verharding' }))).toBe('verhard');
  });
  it('water, kade, kunstwerk', () => {
    expect(classifyBgt('waterdeel', cur({ type: 'watergang' }))).toBe('water');
    expect(classifyBgt('ondersteunendwaterdeel', cur({ type: 'oever, slootkant' }))).toBe('oever');
    expect(classifyBgt('scheiding_vlak', cur({ type: 'kademuur' }))).toBe('kade');
    expect(classifyBgt('kunstwerkdeel_vlak', cur({ type: 'steiger' }))).toBe('kunstwerk');
  });
  it('slaat historische versies, niet-maaiveld en onbekende collecties over', () => {
    expect(classifyBgt('wegdeel', cur({ functie: 'fietspad', eind_registratie: '2020-01-01T00:00:00Z' }))).toBe(null);
    expect(classifyBgt('wegdeel', cur({ functie: 'fietspad', relatieve_hoogteligging: 1 }))).toBe(null);
    expect(classifyBgt('pand', cur({}))).toBe(null);
    expect(isCurrent({ status: 'plan' })).toBe(false);
  });
  it('klassenindex is stabiel (ground.bin)', () => {
    expect(GROUND_CLASSES.length).toBe(20);
    expect(CLASS_INDEX.asfalt).toBe(0);
    expect(CLASS_INDEX.erf).toBe(19);
  });
  it('surf/fn: plus-waarde wint', () => {
    expect(surfaceOf({ fysiek_voorkomen: 'open verharding', plus_fysiek_voorkomen: 'gebakken klinkers' })).toBe('gebakken klinkers');
    expect(surfaceOf({ fysiek_voorkomen: 'open verharding', plus_fysiek_voorkomen: null })).toBe('open verharding');
    expect(functionOf({ functie: 'rijbaan lokale weg' })).toBe('rijbaan lokale weg');
    expect(functionOf({ type: 'kademuur' })).toBe('kademuur');
  });
});

describe('ringen', () => {
  it('cleanRing: verdichte boog wordt vereenvoudigd, afgerond op dm, sluitpunt weg', () => {
    const ring = [];
    for (let i = 0; i <= 200; i++) ring.push([i * 0.05, 0.001 * Math.sin(i)]); // rechte lijn met ruis
    ring.push([10, 5], [0, 5], [0, 0]);
    const c = cleanRing(ring);
    expect(c.length).toBe(4);
    for (const [x, z] of c) { expect(Math.round(x * 10)).toBeCloseTo(x * 10, 9); expect(Math.round(z * 10)).toBeCloseTo(z * 10, 9); }
  });
  it('cleanRing: gedegenereerd → null', () => {
    expect(cleanRing([[0, 0], [1, 0], [0, 0]])).toBe(null);
    expect(cleanRing([[0, 0], [0.01, 0], [0.01, 0.01], [0, 0]])).toBe(null);
  });
  it('prepareRings: buitenring positief, gat negatief, kleine vlakken/gaten weg', () => {
    const outer = [[0, 0], [0, 10], [10, 10], [10, 0], [0, 0]]; // met de klok mee
    const hole = [[2, 2], [4, 2], [4, 4], [2, 4], [2, 2]];
    const tiny = [[6, 6], [6.3, 6], [6.3, 6.3], [6, 6.3], [6, 6]];
    const r = prepareRings([outer, hole, tiny]);
    expect(r.length).toBe(2);
    expect(area2(r[0])).toBeGreaterThan(0);
    expect(area2(r[1])).toBeLessThan(0);
    expect(prepareRings([[[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]]])).toBe(null);
  });
  it('geometryPolygons', () => {
    expect(geometryPolygons({ type: 'Polygon', coordinates: [[[0, 0]]] }).length).toBe(1);
    expect(geometryPolygons({ type: 'MultiPolygon', coordinates: [[[[0, 0]]], [[[1, 1]]]] }).length).toBe(2);
    expect(geometryPolygons({ type: 'LineString', coordinates: [] })).toEqual([]);
  });
});

describe('ground.bin', () => {
  it('encode/decode rondreis (dm-exact) met gaten en stringtabellen', () => {
    const items = [
      { cls: 'asfalt', surf: 'asfalt', fn: 'rijbaan lokale weg', rings: [[[-4600.3, 12.5], [-4590.1, 12.5], [-4590.1, 30.7]]] },
      { cls: 'gras', surf: 'grasland overig', fn: '', rings: [[[0, 0], [100, 0], [100, 100], [0, 100]], [[10, 10], [10, 20], [20, 20]]] },
      { cls: 'asfalt', surf: 'asfalt', fn: 'rijbaan lokale weg', rings: [[[765.6, 1061.9], [700, 1000], [760, 990]]] },
    ];
    const bin = encodeGround(items);
    const back = decodeGround(bin.buffer);
    expect(back).toEqual(items);
    expect(bin.length).toBeLessThan(450); // header (klassenlijst) ~300 B + varint-body
  });
  it('lege of vreemde invoer → []', () => {
    expect(decodeGround(new Uint8Array(0))).toEqual([]);
    expect(decodeGround(new TextEncoder().encode('<!doctype html>'))).toEqual([]);
    expect(decodeGround(encodeGround([]))).toEqual([]);
  });
  it('onbekende klasse gooit', () => {
    expect(() => encodeGround([{ cls: 'lava', rings: [] }])).toThrow();
  });
});

describe('ophaalcellen', () => {
  it('unproject is de inverse van project', () => {
    const { x, z } = project(53.215, 6.51);
    const p = unproject(x, z);
    expect(p.lat).toBeCloseTo(53.215, 9);
    expect(p.lon).toBeCloseTo(6.51, 9);
    expect(unproject(0, 0)).toEqual(ORIGIN);
  });
  it('bgtCells: alleen cellen bij het speelgebied', () => {
    const ring = [[0, 0], [1000, 0], [1000, 100], [0, 100]];
    const cells = bgtCells(ring, { size: 500, margin: 60 });
    const ids = cells.map((c) => c.id).sort();
    expect(ids).toEqual(['-500_-500', '-500_0', '0_-500', '0_0', '1000_-500', '1000_0', '500_-500', '500_0'].sort());
  });
  it('cellRdBbox: Groninger RD-coördinaten rond de oorsprong', () => {
    const [x0, y0, x1, y1] = cellRdBbox({ minX: 0, minZ: 0, maxX: 500, maxZ: 500 });
    expect(x0).toBeGreaterThan(233000); expect(x0).toBeLessThan(234500);
    expect(y1).toBeGreaterThan(581000); expect(y1).toBeLessThan(583000);
    expect(x1 - x0).toBeGreaterThan(495); expect(x1 - x0).toBeLessThan(520);
    expect(y1 - y0).toBeGreaterThan(495); expect(y1 - y0).toBeLessThan(520);
  });
});

describe('gedeelde vereenvoudiging en featureverwerking', () => {
  // twee vlakken met een gemeenschappelijke, verdichte (licht gebogen) grens x ≈ 10
  const edge = [];
  for (let i = 0; i <= 50; i++) edge.push([10 + 0.03 * Math.sin((i / 50) * Math.PI), i * 0.2]);
  const left = [[0, 0], ...edge, [0, 10], [0, 0]];
  const right = [[20, 0], [20, 10], ...edge.slice().reverse(), [20, 0]];

  it('sharedKeepSet: beide buren houden dezelfde grenspunten', () => {
    const keep = sharedKeepSet([left, right], 0.12);
    const onEdge = (ring) => ring.filter((p) => p[0] > 5 && p[0] < 15 && keep.has(pointKey(p))).map(pointKey).sort();
    expect(onEdge(left)).toEqual(onEdge(right));
    expect(onEdge(left).length).toBeLessThan(edge.length);
  });

  it('groundFromFeatures: dedupe, klasse, water-voorrang, sortering', () => {
    const f = (id, props, ring) => ({ properties: cur({ lokaal_id: id, ...props }), geometry: { type: 'Polygon', coordinates: [ring] } });
    const entries = [
      { collection: 'wegdeel', feature: f('a', { functie: 'rijbaan lokale weg', fysiek_voorkomen: 'gesloten verharding', plus_fysiek_voorkomen: 'asfalt' }, left) },
      { collection: 'wegdeel', feature: f('a', { functie: 'rijbaan lokale weg', fysiek_voorkomen: 'gesloten verharding' }, left) },
      { collection: 'begroeidterreindeel', feature: f('b', { fysiek_voorkomen: 'grasland overig' }, right) },
      { collection: 'waterdeel', feature: f('c', { type: 'watergang' }, [[100, 0], [110, 0], [110, 10], [100, 10], [100, 0]]) },
      { collection: 'wegdeel', feature: f('d', { functie: 'fietspad', relatieve_hoogteligging: 1 }, [[100, 0], [110, 0], [110, 10], [100, 10], [100, 0]]) },
    ];
    const water = [{ polygon: [[99, -1], [111, -1], [111, 11], [99, 11]] }];
    const { items, stats } = groundFromFeatures(entries, { toLocal: (x, y) => [x, y], water });
    expect(stats.duplicate).toBe(1);
    expect(stats.inOsmWater).toBe(1);
    expect(stats.bridgeDecks).toBe(1);
    expect(items.map((i) => i.cls)).toEqual(['asfalt', 'gras', 'fietspad']);
    expect(items[0].surf).toBe('asfalt');
    expect(items[0].fn).toBe('rijbaan lokale weg');
  });

  it('interiorPoint ligt binnen een concave ring', () => {
    const u = [[0, 0], [10, 0], [10, 10], [8, 10], [8, 2], [2, 2], [2, 10], [0, 10]];
    const [x, z] = interiorPoint(u);
    expect(pointInPolygon([x, z], u)).toBe(true);
  });

  it('assignGroundTiles: kern zonder tile, west in w-tegels', () => {
    const core = { minX: -699, maxX: 765, minZ: -511, maxZ: 1062 };
    const items = assignGroundTiles([
      { rings: [[[0, 0], [10, 0], [10, 10]]] },
      { rings: [[[-1000, 0], [-990, 0], [-990, 10]]] },
    ], core);
    expect(items[0].tile).toBeUndefined();
    expect(items[1].tile).toBe('w0');
  });
});

