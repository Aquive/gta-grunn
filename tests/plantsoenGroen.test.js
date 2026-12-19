import { describe, it, expect } from 'vitest';
import {
  SPECIES, SHRUB_MIX, UNDER_MIX, bloomAt, createGroenSite, planGroen, shrubSpecies, hedgePieces, hedgeCollision, plantVisible, turfChunk, patchNoise,
} from '../src/lib/plantsoenGroen.js';
import { pointInPolygon, distToSegment } from '../src/lib/polygon.js';

const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const park = sq(-100, -100, 100, 100);
const water = sq(20, 20, 50, 40);
const path = { points: [[-100, 0], [100, 0]], width: 3 };
const bed = sq(-40, 5, -10, 25);
const site = createGroenSite({ roads: [path], water: [water], beds: [bed], buildings: [sq(60, -60, 70, -50)], trees: [{ x: -60, z: -40 }], park });

describe('plantsoenGroen: mengsels en seizoen', () => {
  it('mengsels tellen op tot 1 en bevatten alleen bekende soorten', () => {
    for (const mix of [SHRUB_MIX, UNDER_MIX]) {
      expect(mix.reduce((a, [, w]) => a + w, 0)).toBeCloseTo(1, 5);
      for (const [n] of mix) expect(SPECIES[n]).toBeTruthy();
    }
  });
  it('bloei: rododendron in mei, rozen in juli, vlinderstruik in augustus, niets in januari', () => {
    expect(bloomAt({ m: 5, d: 20 })[0]).toBe(1);
    expect(bloomAt({ m: 7, d: 10 })[1]).toBe(1);
    expect(bloomAt({ m: 8, d: 15 })[2]).toBe(1);
    expect(bloomAt({ m: 1, d: 10 })).toEqual([0, 0, 0]);
    expect(bloomAt({ m: 12, d: 1 })).toEqual([0, 0, 0]);
  });
  it('patchNoise blijft in 0..1 en is glad', () => {
    for (let i = 0; i < 50; i++) {
      const v = patchNoise(i * 1.7, i * 0.9, 7, 3);
      expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1);
      expect(Math.abs(patchNoise(i * 1.7 + 0.05, i * 0.9, 7, 3) - v)).toBeLessThan(0.1);
    }
  });
  it('struiksoort vormt groepen: buren op 1 m hebben meestal dezelfde soort', () => {
    let same = 0, n = 0;
    for (let x = -50; x < 50; x += 3.3) for (let z = -50; z < 50; z += 3.7) { n++; if (shrubSpecies(x, z) === shrubSpecies(x + 1, z)) same++; }
    expect(same / n).toBeGreaterThan(0.6);
  });
});

describe('plantsoenGroen: plaatsing', () => {
  const shrubBed = sq(-80, -60, -40, -20);
  const plan = planGroen({
    beds: [{ rings: [shrubBed], kind: 'struiken' }, { rings: [sq(-30, -60, -10, -40)], kind: 'onderhout' }, { rings: [bed], kind: 'bloemen' }],
    trees: [{ x: 0, z: 30 }], waters: [water], hedges: [[[0, -80], [30, -80]]], buxus: [{ a: [-40, 5], b: [-10, 5] }], stamrozen: [{ x: -20, z: 15 }],
    site,
  });
  it('maakt struiken, ondergroei, borders, oever, strooisel, stamroos en hagen', () => {
    const s = plan.stats;
    const shrubs = ['hulst', 'rododendron', 'liguster', 'taxus', 'hazelaar', 'vlinderstruik'].reduce((a, k) => a + (s[k] ?? 0), 0);
    expect(shrubs).toBeGreaterThan(200);
    expect(s.varen).toBeGreaterThan(5);
    expect(s.border).toBeGreaterThan(100);
    expect(s.zegge).toBeGreaterThan(10);
    expect(s.strooisel).toBeGreaterThan(1);
    expect(s.stamroos).toBe(1);
    expect(plan.hedges.length).toBe(2);
  });
  it('niets op het pad, in het water of in het pand; elke plant heeft een bekend model', () => {
    for (const it of plan.items) {
      expect(SPECIES[it.sp]).toBeTruthy();
      expect(it.v).toBeLessThan(SPECIES[it.sp].variants);
      expect(distToSegment([it.x, it.z], [-100, 0], [100, 0])).toBeGreaterThan(1.5);
      expect(pointInPolygon([it.x, it.z], water)).toBe(false);
      expect(pointInPolygon([it.x, it.z], sq(60, -60, 70, -50))).toBe(false);
      expect(it.sy).toBeGreaterThan(0); expect(it.s).toBeGreaterThan(0);
    }
  });
  it('struiken aan de rand van het vak zijn gemiddeld lager dan binnenin', () => {
    const inBed = plan.items.filter((it) => ['hulst', 'rododendron', 'liguster', 'taxus', 'hazelaar', 'vlinderstruik'].includes(it.sp) && pointInPolygon([it.x, it.z], shrubBed));
    const edge = (it) => Math.min(it.x + 80, -40 - it.x, it.z + 60, -20 - it.z);
    const avg = (l) => l.reduce((a, it) => a + it.sy, 0) / l.length;
    expect(avg(inBed.filter((it) => edge(it) < 1.5))).toBeLessThan(avg(inBed.filter((it) => edge(it) > 5)));
  });
  it('oeverplanten staan op de landkant, dicht bij het water', () => {
    const bank = plan.items.filter((it) => (it.sp === 'zegge' || it.sp === 'lis') && it.x > 15 && it.x < 55 && it.z > 15 && it.z < 45);
    expect(bank.length).toBeGreaterThan(5);
    for (const it of bank) expect(pointInPolygon([it.x, it.z], water)).toBe(false);
  });
  it('deterministisch', () => {
    const again = planGroen({ beds: [{ rings: [shrubBed], kind: 'struiken' }], site });
    const first = planGroen({ beds: [{ rings: [shrubBed], kind: 'struiken' }], site });
    expect(again.items).toEqual(first.items);
  });
  it('budget: dunt gelijkmatig tot max', () => {
    const p = planGroen({ beds: [{ rings: [shrubBed], kind: 'struiken' }], site, max: 100 });
    expect(p.items.length).toBeLessThanOrEqual(130);
    expect(p.stats.gedund).toBeGreaterThan(0);
  });
});

describe('plantsoenGroen: hagen, LOD en gras', () => {
  it('haagstukken van ~1 m volgen de lijn; alleen hoge hagen blokkeren', () => {
    const hedges = [{ a: [0, 0], b: [10, 0], h: 1.5, w: 0.9, sp: 'haag' }, { a: [0, 5], b: [3, 5], h: 0.38, w: 0.3, sp: 'buxus' }];
    const p = hedgePieces(hedges);
    expect(p.filter((x) => x.sp === 'haag').length).toBe(9);
    expect(p.every((x) => x.len > 0.9 && x.len < 1.4)).toBe(true);
    const col = hedgeCollision(hedges);
    expect(col.length).toBe(1);
    expect(pointInPolygon([5, 0.3], col[0])).toBe(true);
    expect(pointInPolygon([5, 0.6], col[0])).toBe(false);
  });
  it('kleine planten verdwijnen eerder dan grote struiken', () => {
    expect(plantVisible('varen', 0.8, 150)).toBe(false);
    expect(plantVisible('hulst', 2.5, 150)).toBe(true);
    expect(plantVisible('hulst', 2.5, 500)).toBe(false);
  });
  it('gras: niet op pad/water/perk, langer langs de rand dan midden op het gazon', () => {
    const tufts = [];
    for (let cx = -3; cx < 3; cx++) for (let cz = -2; cz < 2; cz++) tufts.push(...turfChunk(site, cx, cz));
    expect(tufts.length).toBeGreaterThan(400);
    const rows = [];
    for (let i = 0; i < tufts.length; i += 4) rows.push(tufts.slice(i, i + 4));
    for (const [x, z] of rows) {
      expect(Math.abs(z)).toBeGreaterThan(1.5);
      expect(pointInPolygon([x, z], water)).toBe(false);
      expect(pointInPolygon([x, z], bed)).toBe(false);
    }
    const nearPath = rows.filter(([, z]) => Math.abs(z) < 2.3), open = rows.filter(([, z]) => z < -6 && z > -14);
    const avg = (l) => l.reduce((a, r) => a + r[3], 0) / l.length;
    expect(avg(nearPath)).toBeGreaterThan(avg(open) + 0.3);
  });
});

describe('plantsoenGroen: modellen (three)', async () => {
  const { buildGroenModels, cellRect } = await import('../src/plantsoenGroen.js');
  const models = buildGroenModels();
  it('elke soort/variant heeft een model met dezelfde attributen (BatchedMesh)', () => {
    for (const [sp, S] of Object.entries(SPECIES)) for (let v = 0; v < S.variants; v++) expect(models.has(`${sp}#${v}`)).toBe(true);
    for (const g of models.values()) {
      expect(Object.keys(g.attributes).sort()).toEqual(['aPlant', 'color', 'normal', 'position', 'uv']);
      expect(g.index.count).toBeGreaterThan(0);
      expect(g.index.count / 3).toBeLessThan(260); // ≤ ~130 kaarten per model
    }
  });
  it('uv-vakken binnen de atlas', () => {
    for (let c = 0; c < 12; c++) { const [u0, v0, u1, v1] = cellRect(c); expect(u0).toBeGreaterThanOrEqual(0); expect(v1).toBeLessThanOrEqual(1); expect(u1).toBeGreaterThan(u0); expect(v1).toBeGreaterThan(v0); }
  });
});

describe('plantsoenGroen: preparePark haalt struweel en hagen uit het platteland', async () => {
  const { preparePark } = await import('../src/lib/plantsoenDecor.js');
  it('park-items naar city.parkRural, de rest blijft in city.rural', () => {
    const city = { props: [], water: [], rural: [
      { type: 'scrub', polygon: sq(-10, -10, 10, 10) }, { type: 'hedge', points: [[0, 0], [5, 0]] },
      { type: 'hedge', points: [[500, 0], [505, 0]] }, { type: 'ditch', points: [[0, 0], [5, 5]] },
    ] };
    preparePark(city, { festival: false, park, isParkWater: () => false, plantingOf: () => null });
    expect(city.parkRural.map((r) => r.type)).toEqual(['scrub', 'hedge']);
    expect(city.rural.map((r) => r.type)).toEqual(['hedge', 'ditch']);
  });
});

describe('plantsoenGroen: BGT-verharding met gaten', () => {
  it('niets op de verharding, wel in het gat (gazon) ervan', () => {
    const paved = [[sq(-30, -30, 30, 30), sq(-20, -20, 20, 20)]]; // pad-ring om een gazon
    const s2 = createGroenSite({ paved, park });
    expect(s2.inPaved(-25, 0)).toBe(true);
    expect(s2.inPaved(0, 0)).toBe(false);
    const tufts = turfChunk(s2, -4, -1);
    for (let i = 0; i < tufts.length; i += 4) expect(s2.inPaved(tufts[i], tufts[i + 1])).toBe(false);
    const plan = planGroen({ beds: [{ rings: [sq(-28, -28, 28, 28)], kind: 'struiken' }], site: s2 });
    expect(plan.items.length).toBeGreaterThan(30);
    for (const it of plan.items) expect(s2.inPaved(it.x, it.z)).toBe(false);
  });
});
