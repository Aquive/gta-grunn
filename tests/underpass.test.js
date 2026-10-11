import { describe, it, expect } from 'vitest';
import { createLiftField, findUnderpasses, UNDER_MIN_H } from '../src/lib/ramps.js';
import { createSurfaceIndex, initSurface, surfaceY, surfaceAlong, footprintPose, groundLowY, underDeck } from '../src/lib/surface.js';
import { liftTriangles } from '../src/lib/liftGeometry.js';
import { roadLayer, isBridgeTag } from '../src/lib/osm.js';

// Hoge vaste brug (7,5 m) over een kanaal langs x; de weg loopt noord-zuid (langs z). Een fietspad langs de
// zuidoever (z = 20) gaat in een tunnelstuk (layer −1) onder de weg door en loopt daarbuiten op maaiveld verder.
const bridge = { x: 0, z: 0, rot: Math.PI / 2, length: 14, width: 8, h: 7.5 };
const road = (id, points, extra = {}) => ({ id, group: 'road', kind: 'secondary', width: 8, points, ...extra });
const path = (id, points, extra = {}) => ({ id, group: 'cycleway', kind: 'cycleway', width: 2, points, ...extra });
const roads = [
  road(1, [[0, -200], [0, -7]]),
  road(2, [[0, -7], [0, 7]], { bridge: 1, layer: 1 }),
  road(3, [[0, 7], [0, 200]]),
  path(10, [[-120, 20], [-10, 20]]),
  path(11, [[-10, 20], [10, 20]], { layer: -1 }),
  path(12, [[10, 20], [120, 20]]),
  path(13, [[10, 20], [12, 60]]), // zijpad dat de dijk op gaat: geen onderdoorgang
];

describe('OSM-laag', () => {
  it('layer-tag, impliciet bij brug/tunnel, building_passage op maaiveld', () => {
    expect(roadLayer({ layer: '-1' })).toBe(-1);
    expect(roadLayer({ bridge: 'yes' })).toBe(1);
    expect(roadLayer({ bridge: 'viaduct', layer: '2' })).toBe(2);
    expect(roadLayer({ tunnel: 'yes' })).toBe(-1);
    expect(roadLayer({ tunnel: 'building_passage' })).toBe(0);
    expect(roadLayer({})).toBe(0);
    expect(isBridgeTag({ bridge: 'no' })).toBe(false);
    expect(isBridgeTag({ bridge: 'movable' })).toBe(true);
  });
});

describe('onderdoorgangen', () => {
  const field = createLiftField([bridge], { roads });

  it('zonder wegen: oud gedrag (veld tilt het pad op)', () => {
    const old = createLiftField([bridge]);
    expect(old.lift(0, 20)).toBeGreaterThan(5);
    expect(old.liftLow(0, 20)).toBe(old.lift(0, 20));
  });

  it('tunnelstuk + doorlopend pad worden corridor, het dek erboven een dekstrook; het zijpad niet', () => {
    const up = field.underpasses;
    expect(up.roads.has(11)).toBe(true);
    expect(up.roads.has(10)).toBe(true);
    expect(up.roads.has(12)).toBe(true);
    expect(up.roads.has(13)).toBe(false);
    expect(up.decks.some((d) => d.road.id === 3)).toBe(true);
  });

  it('het pad blijft overal op maaiveld (geen 20 %-helling meer)', () => {
    for (let x = -120; x <= 120; x += 0.5) expect(field.liftLow(x, 20)).toBeLessThan(1e-9);
    for (let x = -120; x <= 120; x += 0.5) if (Math.abs(x) > 6) expect(field.lift(x, 20)).toBeLessThan(1e-9);
  });

  it('het dek blijft hoog: twee oppervlakken onder de weg', () => {
    expect(field.lift(0, 20)).toBeGreaterThan(6);
    expect(field.liftLow(0, 20)).toBe(0);
    expect(field.twoLevel(0, 20)).toBe(true);
    expect(field.twoLevel(30, 20)).toBe(false);
    // de weg ver van het pad ongewijzigd
    expect(field.lift(0, 60)).toBeCloseTo(createLiftField([bridge]).lift(0, 60), 9);
  });

  it('talud naast de uitsnede: helling ≤ UNDER_WALL', () => {
    expect(field.lift(-30, 22)).toBeLessThan(1e-9); // binnen de schouder
    const a = field.lift(-30, 25), b = field.lift(-30, 26);
    expect(b - a).toBeLessThanOrEqual(1 + 1e-9);
    expect(field.lift(-30, 40)).toBeCloseTo(field.rawLift(-30, 40), 9);
  });

  it('lage brug (< UNDER_MIN_H) maakt geen onderdoorgang', () => {
    const low = createLiftField([{ ...bridge, h: UNDER_MIN_H - 1 }], { roads });
    expect(low.underpasses.corridors.length).toBe(0);
  });

  it('pad onder een brugweg zonder tunneltag (hogere laag kruist) telt ook', () => {
    const r2 = roads.map((r) => (r.id === 11 ? { ...r, layer: undefined } : r.id === 3 ? { ...r, points: [[0, 7], [0, 30]], bridge: 1, layer: 1 } : r));
    const up = findUnderpasses(r2, createLiftField([bridge]).rawLift);
    expect(up.roads.has(11)).toBe(true);
  });

  it('surfaceY met yHint kiest dek of doorgang; footprintPose kiest op koers', () => {
    const city = { bridges: [bridge], roads };
    initSurface(city);
    const hi = surfaceY(0, 20), lo = surfaceY(0, 20, 0.1);
    expect(hi).toBeGreaterThan(6);
    expect(lo).toBeLessThan(0.5);
    expect(surfaceY(0, 20, hi)).toBe(hi);
    // langs het pad (oost, heading π/2): laag; over het dek (zuid, heading π): hoog
    expect(footprintPose(0, 20, Math.PI / 2, 0.9, 0.3).y).toBeLessThan(0.5);
    expect(footprintPose(0, 20, Math.PI, 2, 0.9).y).toBeGreaterThan(6);
    expect(surfaceAlong(0, 20, Math.PI / 2)).toBeLessThan(0.5);
    expect(surfaceAlong(0, 20, Math.PI)).toBeGreaterThan(6);
    // createSurfaceIndex zonder veld: oud gedrag
    expect(createSurfaceIndex(city)(0, 20, 0)).toBeGreaterThan(6);
    initSurface({});
  });

  it('groundLowY/underDeck: props onder het dek blijven op maaiveld', () => {
    initSurface({ bridges: [bridge], roads });
    expect(underDeck(0, 20)).toBe(true);
    expect(groundLowY(0, 20)).toBeLessThan(0.5);
    expect(surfaceY(0, 20)).toBeGreaterThan(6);
    expect(underDeck(60, 20)).toBe(false);
    initSurface({});
  });

  it('inSleuf: de uitsnede naast het dek telt, de weg ver weg en de oprit zelf niet', () => {
    let sleuf = 0, lifted = 0;
    for (let x = -40; x <= 40; x += 1) for (let z = -20; z <= 80; z += 1) {
      const s = field.inSleuf(x, z);
      if (s) { sleuf++; expect(field.rawLift(x, z) - field.liftLow(x, z)).toBeGreaterThan(0.49); }
      if (field.rawLift(x, z) > 0.5 && !s) lifted++;
    }
    expect(sleuf).toBeGreaterThan(20);
    expect(lifted).toBeGreaterThan(20);
    expect(field.inSleuf(500, 500)).toBe(false);
    expect(createLiftField([bridge]).inSleuf(0, 20)).toBe(false);
  });

  it('tunnelstuk zonder dek erboven wordt niet uitgesneden', () => {
    const r2 = roads.filter((r) => r.id !== 3 && r.id !== 1 && r.id !== 2);
    const up = findUnderpasses(r2, createLiftField([bridge]).rawLift);
    expect(up.corridors.length).toBe(0);
  });
});

describe('dekrand: geen brede vinnen', () => {
  const field = createLiftField([bridge], { roads });
  // grote grondvlakte over de onderdoorgang, onderverdeeld op het veld
  const ground = new Float32Array([-60, 0, -60, 60, 0, -60, -60, 0, 60, 60, 0, -60, 60, 0, 60, -60, 0, 60]);
  const widest = (fine) => {
    const res = liftTriangles(ground, {}, field.lift, field.touches, 2, fine);
    const p = res.pos;
    let worst = 0;
    for (let t = 0; t < p.length; t += 9) {
      const ys = [p[t + 1], p[t + 4], p[t + 7]];
      if (Math.max(...ys) - Math.min(...ys) < 2) continue; // alleen steile driehoeken
      const xs = [p[t], p[t + 3], p[t + 6]], zs = [p[t + 2], p[t + 5], p[t + 8]];
      worst = Math.max(worst, Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)));
    }
    return worst;
  };
  it('zonder fijne rand zijn steile driehoeken brede, met fijne rand smal', () => {
    expect(widest(null)).toBeGreaterThan(1);
    expect(widest({ test: field.deckEdge, edge: 0.3 })).toBeLessThan(0.6);
  });
});
