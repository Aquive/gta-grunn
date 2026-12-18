import { describe, it, expect } from 'vitest';
import { PARK_POLY, plantsoenShapes, isParkWater, vijverSamples, parkTrees, pickMix, GROVE_MIX, plantsoenEnabled } from '../src/lib/plantsoen.js';
import { buildParkTerrain, encodeTerrain, decodeTerrain, terrainProfile, fillNaN, idw } from '../src/lib/plantsoenTerrain.js';
import { unionOutline, insideRing, insideShapes } from '../src/lib/playArea.js';
import { createLiftField } from '../src/lib/ramps.js';
import { createWaterLevel } from '../src/lib/waterLevel.js';
import { pointInPolygon } from '../src/lib/polygon.js';

const sq = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];

describe('Noorderplantsoen: speelgebied', () => {
  it('poly-vorm met buffer en de Hortusbuurt-strook vallen in de unie', () => {
    const shapes = plantsoenShapes();
    expect(insideShapes(shapes, -727, -568)).toBe(true); // paviljoen
    expect(insideShapes(shapes, -716 - 30, -650)).toBe(true);
    expect(insideShapes(shapes, -500, -600)).toBe(true); // Hortusbuurt
    expect(insideShapes(shapes, -1100, -600)).toBe(false);
    const ring = unionOutline(shapes);
    for (const [x, z] of [[-727, -568], [-716, -649], [-450, -830], [-880, -250], [-842 - 30, -705]]) expect(insideRing(ring, x, z)).toBe(true);
  });
  it('?plantsoen=0 zet de aankleding uit', () => {
    expect(plantsoenEnabled('')).toBe(true);
    expect(plantsoenEnabled('?plantsoen=0')).toBe(false);
  });
});

describe('Noorderplantsoen: maaiveld', () => {
  // kunstmatige heuvel van 6 m in het midden van een vierkant park, straat op 1 m NAP
  const park = sq(0, 0, 60);
  const dtm = (x, z) => 1 + Math.max(0, 6 - Math.hypot(x, z) / 5);
  const roads = [{ points: [[-80, -80], [80, -80]] }, { points: [[-80, 80], [80, 80]] }];
  const t = buildParkTerrain({ dtm, park, water: [sq(30, 30, 8)], roads, cell: 2 });
  const prof = terrainProfile(t);
  it('heuvel boven straatpeil, 0 aan de parkrand en in het water', () => {
    expect(prof.lift(0, 0)).toBeGreaterThan(4.5);
    expect(prof.lift(0, 0)).toBeLessThan(6.5);
    expect(prof.lift(-59.5, 0)).toBeLessThan(0.3);
    expect(prof.lift(30, 30)).toBe(0);
    expect(prof.lift(500, 500)).toBe(0);
  });
  it('codering: rondreis op 4 cm', () => {
    const back = decodeTerrain(encodeTerrain(t));
    expect(back.nx).toBe(t.nx);
    const p2 = terrainProfile(back);
    expect(Math.abs(p2.lift(3, -2) - prof.lift(3, -2))).toBeLessThan(0.05);
    expect(decodeTerrain(new ArrayBuffer(30))).toBe(null);
  });
  it('liftveld neemt het maaiveld op, alleen in cellen met heuvel', () => {
    const f = createLiftField([], { terrain: prof });
    expect(f.lift(0, 0)).toBeCloseTo(prof.lift(0, 0), 5);
    expect(f.zones.every((z) => z.terrain)).toBe(true);
    expect(f.touches(400, 410, 400, 410)).toBe(false);
    expect(createLiftField([], {}).lift(0, 0)).toBe(0);
  });
  it('fillNaN en idw', () => {
    const h = Float32Array.from([1, NaN, 3]);
    fillNaN(h, 3, 1);
    expect(h[1]).toBeCloseTo(2);
    expect(idw([[0, 0, 2], [100, 0, 4]], 0, 0)).toBeLessThan(2.2);
  });
});

describe('Noorderplantsoen: water en bomen', () => {
  it('parkwater herkend; vijverpeil laat het water hoger staan dan de boezem', () => {
    const pond = sq(-737, -481, 15);
    expect(isParkWater(pond)).toBe(true);
    expect(isParkWater(sq(0, 0, 10))).toBe(false);
    const s = vijverSamples(pond);
    expect(s.every((p) => p[3] === 1 && p[2] < 1)).toBe(true);
    const level = createWaterLevel([...s, [-200, -200, 2.0]]);
    expect(level(-737, -481)).toBeGreaterThan(-0.6);
    expect(level(-200, -200)).toBeLessThan(-1.5);
  });
  it('parkbomen: in bosschages en aan het water, nooit op een pad of in het water', () => {
    const forest = sq(-740, -620, 20), lawn = sq(-500, -820, 30), water = sq(-737, -481, 12);
    const path = [[-760, -620], [-720, -620]];
    const trees = parkTrees({ forests: [forest], lawns: [lawn], waters: [water], paths: [path], existing: [{ x: -740, z: -610 }] });
    expect(trees.length).toBeGreaterThan(5);
    for (const t of trees) {
      expect(pointInPolygon([t.x, t.z], water)).toBe(false);
      expect(Math.abs(t.z + 620) > 2.5 || t.x < -760 || t.x > -720).toBe(true);
      expect(Math.hypot(t.x + 740, t.z + 610)).toBeGreaterThan(5);
    }
    expect(trees.some((t) => t.genus === 'treurwilg')).toBe(true);
    expect(trees.filter((t) => t.genus !== 'treurwilg').every((t) => t.height >= 13)).toBe(true);
    expect(pickMix(GROVE_MIX, 0)).toBe('beuk');
    // deterministisch
    expect(JSON.stringify(parkTrees({ forests: [forest], waters: [water], paths: [path] }))).toBe(JSON.stringify(parkTrees({ forests: [forest], waters: [water], paths: [path] })));
  });
  it('park-polygoon is een ring zonder sluitpunt rond het paviljoen', () => {
    expect(pointInPolygon([-727, -568], PARK_POLY)).toBe(true);
    expect(PARK_POLY[0]).not.toEqual(PARK_POLY.at(-1));
  });
});

import { plantingOf, scatterInRings, reedAlong, swimStep, PLANTING } from '../src/lib/plantsoen.js';
describe('Noorderplantsoen: aankleding', () => {
  it('BGT-klassen → beplanting', () => {
    expect(plantingOf({ cls: 'heesters', surf: 'struikrozen' })).toBe('rozen');
    expect(plantingOf({ cls: 'heesters', surf: 'heesters' })).toBe('struiken');
    expect(plantingOf({ cls: 'plantsoen', surf: 'planten' })).toBe('bloemen');
    expect(plantingOf({ cls: 'gras', surf: 'gras- en kruidachtigen' })).toBe(null);
  });
  it('strooien binnen het vlak en buiten de gaten', () => {
    const rings = [sq(0, 0, 10), sq(0, 0, 3)];
    const pts = scatterInRings(rings, PLANTING.rozen.cell, 1);
    expect(pts.length).toBeGreaterThan(100);
    for (const [x, z] of pts) { expect(Math.abs(x) <= 10 && Math.abs(z) <= 10).toBe(true); expect(Math.abs(x) < 3 && Math.abs(z) < 3).toBe(false); }
  });
  it('riet staat in het water, vlak langs de rand', () => {
    const w = sq(0, 0, 15), pts = reedAlong([w]);
    expect(pts.length).toBeGreaterThan(10);
    for (const [x, z] of pts) { expect(pointInPolygon([x, z], w)).toBe(true); expect(15 - Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(1.05); }
  });
  it('watervogel blijft in het water', () => {
    const w = sq(0, 0, 5);
    let b = { x: 0, z: 0, h: 0, v: 0.35 }, s = 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 3000; i++) { b = swimStep(b, w, 0.1, rnd); expect(pointInPolygon([b.x, b.z], w)).toBe(true); }
  });
});

import { interiorPoint } from '../src/lib/bgt.js';
describe('BGT: ringvormig perk rond een vijver', () => {
  it('binnenpunt ligt in het perk, niet in de vijver (gat)', () => {
    const outer = sq(0, 0, 10), hole = sq(0, 0, 8);
    const p = interiorPoint(outer, [hole]);
    expect(pointInPolygon(p, outer)).toBe(true);
    expect(pointInPolygon(p, hole)).toBe(false);
    expect(interiorPoint(outer)).toEqual([0, 0]);
  });
});

import { markPanden } from '../src/lib/panden.js';
describe('vrijstaand gebakken pand: poi net buiten de footprint', () => {
  it('poi ≤ 2,5 m buiten het paviljoen hoort erbij, poi in een buurpand niet', () => {
    const city = {
      buildings: [{ id: 'A', footprint: sq(0, 0, 5) }, { id: 'B', footprint: [[6, -5], [16, -5], [16, 5], [6, 5]] }],
      pois: [{ x: -6.5, z: 0 }, { x: 6.5, z: 0 }, { x: -12, z: 0 }],
    };
    markPanden(city, [{ naam: 'pav', bag: ['A'], delen: [] }]);
    expect(city.pois.map((p) => p.pand3d ?? null)).toEqual(['pav', null, null]);
  });
});
