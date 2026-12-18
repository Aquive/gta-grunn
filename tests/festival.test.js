import { describe, it, expect } from 'vitest';
import {
  festivalEnabled, findVijver, perimeterSamples, principalAxis, bridgeAcross, createSite, placeStalls, placeBig,
  placeTables, stringLines, placeBins, planFestival, archesFor, sagAt, STALLS, FESTIVAL_NAME,
} from '../src/lib/festival.js';
import {
  parkLanterns, desireLines, roughPatches, paviljoenTerrace, loopAround, lawnSpots, festivalCrowd, parkCrowd, preparePark,
} from '../src/lib/plantsoenDecor.js';
import { pointInPolygon, distToSegment } from '../src/lib/polygon.js';

// kunstmatig park: langwerpige vijver (40 × 12 m) met een ringpad eromheen op 9 m, gazons, wat bomen
const vijver = [[-6, -20], [6, -20], [6, -4], [3, 0], [6, 4], [6, 20], [-6, 20], [-6, 4], [-3, 0], [-6, -4]];
const ringPath = (d) => {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; pts.push([Math.cos(t) * (6 + d), Math.sin(t) * (20 + d)]); }
  return pts;
};
const park = [[-90, -90], [90, -90], [90, 90], [-90, 90]];
const roads = [
  { kind: 'footway', width: 2, points: ringPath(2.5) },
  { kind: 'footway', width: 2.5, points: ringPath(20) },
  { kind: 'footway', width: 2.5, points: [[0, -40], [0, -88]] },
  { kind: 'footway', width: 2.5, points: [[0, -60], [60, -60]] },
  { kind: 'footway', width: 2.5, points: [[0, -60], [-60, -80]] },
];
const trees = [];
for (let x = -80; x <= 80; x += 17) for (let z = -80; z <= 80; z += 19) if (Math.hypot(x / 30, z / 45) > 1) trees.push({ x, z, src: (x + z) % 2 ? 'gem' : 'plantsoen' });
const inputs = { water: [vijver], roads, trees, buildings: [[[50, 50], [60, 50], [60, 60], [50, 60]]], beds: [], park, hint: [0, 0] };

const freeOf = (p, r) => {
  const ok = { water: !pointInPolygon([p.x, p.z], vijver), path: true, tree: true };
  for (const rd of roads) for (let i = 1; i < rd.points.length; i++) if (distToSegment([p.x, p.z], rd.points[i - 1], rd.points[i]) - rd.width / 2 < r) ok.path = false;
  for (const t of trees) if (Math.hypot(t.x - p.x, t.z - p.z) < r) ok.tree = false;
  return ok;
};

describe('festival: schakelaar en naam', () => {
  it('standaard aan, ?festival=0 = uit', () => {
    expect(festivalEnabled('')).toBe(true);
    expect(festivalEnabled('?x=1')).toBe(true);
    expect(festivalEnabled('?festival=0')).toBe(false);
  });
  it('fictieve naam, geen Noorderzon in het spel', () => {
    expect(FESTIVAL_NAME).not.toMatch(/noorderzon/i);
    for (const s of STALLS) expect(s.name).not.toMatch(/noorderzon/i);
    expect(new Set(STALLS.map((s) => s.name)).size).toBe(STALLS.length);
  });
});

describe('festival: vijvergeometrie', () => {
  it('kiest de vijver bij de hint', () => {
    const far = [[500, 500], [510, 500], [510, 510]];
    expect(findVijver([far, vijver], [0, 0])).toBe(vijver);
    expect(findVijver([far], [0, 0])).toBe(null);
  });
  it('omtrekpunten met buitennormaal (ook bij omgekeerde draairichting)', () => {
    for (const poly of [vijver, [...vijver].reverse()]) {
      const s = perimeterSamples(poly, 1);
      expect(s.length).toBeGreaterThan(90);
      for (const p of s) expect(pointInPolygon([p.x + p.nx * 0.5, p.z + p.nz * 0.5], poly)).toBe(false);
    }
  });
  it('hoofdas langs de lange kant; loopbrug over de smalle taille', () => {
    const ax = principalAxis(vijver);
    expect(Math.abs(ax.uz)).toBeGreaterThan(0.95);
    const br = bridgeAcross(vijver);
    expect(br.span).toBeLessThan(7); // taille 6 m
    expect(Math.abs((br.a[1] + br.b[1]) / 2)).toBeLessThan(2);
    for (const p of [br.a, br.b]) expect(pointInPolygon(p, vijver)).toBe(false);
  });
  it('doorhang: uiteinden op hoogte, midden lager', () => {
    expect(sagAt(0, 4, 4, 0.5)).toBe(4);
    expect(sagAt(1, 4, 5, 0.5)).toBe(5);
    expect(sagAt(0.5, 4, 4, 0.5)).toBeCloseTo(3.5);
  });
});

describe('festival: plaatsing buiten water, paden en bomen', () => {
  const plan = planFestival(inputs);
  it('maakt een plan met kramen, tenten, tafels, snoeren en een brug', () => {
    expect(plan).not.toBe(null);
    expect(plan.stalls.length).toBeGreaterThan(5);
    expect(plan.big.some((b) => b.kind === 'spiegeltent')).toBe(true);
    expect(plan.tables.length).toBeGreaterThan(0);
    expect(plan.strings.length).toBeGreaterThan(0);
    expect(plan.bridge).not.toBe(null);
  });
  it('kramen staan niet in het water of op een pad en kijken naar de vijver', () => {
    for (const s of plan.stalls) {
      const ok = freeOf(s, 1.2);
      expect(ok.water && ok.path).toBe(true);
      const toV = [-s.x, -s.z], f = [Math.sin(s.rot), Math.cos(s.rot)];
      if (Math.hypot(s.x, s.z) < 35) expect(toV[0] * f[0] + toV[1] * f[1]).toBeGreaterThan(0);
    }
  });
  it('tenten: geen pad, geen water, geen vaste boom binnen de straal', () => {
    for (const b of plan.big) {
      const ok = freeOf(b, b.r);
      expect(ok.water && ok.path).toBe(true);
      for (const t of trees.filter((t) => t.src !== 'plantsoen')) expect(Math.hypot(t.x - b.x, t.z - b.z)).toBeGreaterThan(b.r);
    }
  });
  it('gegenereerde bomen onder een tent wijken, vaste niet', () => {
    for (const t of plan.removedTrees) expect(t.src).toBe('plantsoen');
  });
  it('objecten overlappen elkaar niet', () => {
    const all = [...plan.stalls.map((s) => [s.x, s.z, s.r]), ...plan.big.map((b) => [b.x, b.z, b.r]), ...plan.tables.map((t) => [t.x, t.z, 3.6])];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      expect(Math.hypot(all[i][0] - all[j][0], all[i][1] - all[j][1])).toBeGreaterThan(all[i][2] + all[j][2] - 0.01);
    }
  });
  it('tafels en bakken staan droog en naast het pad', () => {
    for (const t of plan.tables) { const ok = freeOf(t, 3); expect(ok.water && ok.path).toBe(true); }
    for (const b of plan.bins) expect(pointInPolygon([b.x, b.z], vijver)).toBe(false);
  });
  it('snoeren: tussen bomen, niet over het water, kruisen niet, ≤ 2 per boom', () => {
    const count = new Map();
    for (const l of plan.strings) {
      expect(pointInPolygon([(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2], vijver)).toBe(false);
      for (const p of [l.a, l.b]) { const k = p.join(); count.set(k, (count.get(k) ?? 0) + 1); expect(trees.some((t) => t.x === p[0] && t.z === p[1])).toBe(true); }
      expect(['lampjes', 'lampions', 'vlaggetjes']).toContain(l.kind);
    }
    for (const n of count.values()) expect(n).toBeLessThanOrEqual(2);
  });
  it('deterministisch', () => {
    const again = planFestival(inputs);
    expect(JSON.stringify(again.stalls)).toBe(JSON.stringify(plan.stalls));
    expect(JSON.stringify(again.big)).toBe(JSON.stringify(plan.big));
  });
  it('bogen over een pad bij kassa/spiegeltent', () => {
    const arches = archesFor(plan, roads);
    for (const a of arches) {
      const d = Math.min(...roads.flatMap((r) => r.points.slice(1).map((p, i) => distToSegment([a.x, a.z], r.points[i], p))));
      expect(d).toBeLessThan(0.01);
      expect(a.w).toBeGreaterThan(2);
    }
  });
  it('helling: geen tent op een steile heuvel', () => {
    const hill = (x, z) => Math.max(0, 8 - Math.hypot(x - 40, z) / 3); // kegel bij x = 40
    const p2 = planFestival({ ...inputs, height: hill });
    for (const b of p2.big) if (b.kind !== 'kassa') expect(Math.hypot(b.x - 40, b.z)).toBeGreaterThan(20);
  });
});

describe('festival: losse plaatsers', () => {
  it('placeStalls respecteert de tussenafstand', () => {
    const site = createSite(inputs);
    const s = placeStalls(site, vijver, { spacing: 8 });
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) expect(Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z)).toBeGreaterThanOrEqual(8);
  });
  it('placeBig/placeTables/stringLines/placeBins geven lege lijsten als er geen plek is', () => {
    const site = createSite({ water: [[[-100, -100], [100, -100], [100, 100], [-100, 100]]] });
    expect(placeBig(site, 0, 0, { radius: 20 })).toEqual([]);
    expect(placeTables(site, 0, 0, { radius: 20 })).toEqual([]);
    expect(stringLines(site, [{ x: 0, z: 0 }, { x: 10, z: 0 }], 0, 0)).toEqual([]);
    expect(placeBins(site, [], [])).toEqual([]);
  });
});

describe('plantsoen ronde 2: aankleding', () => {
  const site = createSite(inputs);
  it('lantaarns naast het pad, niet bij een bestaande mast, niet in het water', () => {
    const lamps = [{ x: 0, z: -70 }];
    const l = parkLanterns(site, roads, lamps, { park });
    expect(l.length).toBeGreaterThan(5);
    for (const p of l) {
      expect(pointInPolygon([p.x, p.z], vijver)).toBe(false);
      expect(Math.hypot(p.x, p.z + 70)).toBeGreaterThanOrEqual(16);
      const d = Math.min(...roads.flatMap((r) => r.points.slice(1).map((q, i) => distToSegment([p.x, p.z], r.points[i], q) - r.width / 2)));
      expect(d).toBeGreaterThan(0.2);
      expect(d).toBeLessThan(1.5);
    }
  });
  it('olifantenpaadjes snijden een scherpe hoek af en lopen over gras', () => {
    const lines = desireLines(site, roads, { park, maxAngle: 80 });
    for (const [ax, az, bx, bz] of lines) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      expect(pointInPolygon([mx, mz], vijver)).toBe(false);
      expect(site.pathDist(mx, mz)).toBeGreaterThanOrEqual(1.2);
    }
  });
  it('ruig gras rond bomen en langs het water', () => {
    const r = roughPatches(trees.slice(0, 5), [vijver], { park });
    expect(r.length).toBeGreaterThan(5 + 20);
    for (const p of r) expect(p.length).toBe(8);
  });
  it('terras op het erf naast het pand, niet erin', () => {
    const fp = [[0, 40], [10, 40], [10, 50], [0, 50]], yard = [[-6, 50], [16, 50], [16, 60], [-6, 60]];
    const s2 = createSite({ park });
    const t = paviljoenTerrace(fp, [yard], s2);
    expect(t.length).toBeGreaterThan(4);
    for (const p of t) { expect(pointInPolygon([p.x, p.z], fp)).toBe(false); expect(pointInPolygon([p.x, p.z], yard)).toBe(true); }
  });
  it('lus rond de vijver ligt op het ringpad', () => {
    const loop = loopAround(site, vijver);
    expect(loop.length).toBeGreaterThan(20);
    for (const p of loop) expect(site.pathDist(p[0], p[1])).toBeLessThan(0.5);
  });
  it('groepjes op de gazons, vrij van pad en water', () => {
    const s = lawnSpots(site, park, 10);
    expect(s.length).toBeGreaterThan(3);
    for (const p of s) { const ok = freeOf(p, 1.4); expect(ok.water && ok.path).toBe(true); }
  });
  it('drukte: avond drukker dan middag, nacht bijna leeg', () => {
    expect(festivalCrowd(21.5)).toBe(1);
    expect(festivalCrowd(14)).toBeLessThan(festivalCrowd(21.5));
    expect(festivalCrowd(5)).toBeLessThan(0.1);
    expect(parkCrowd(14)).toBe(1);
    expect(parkCrowd(3)).toBeLessThan(0.1);
  });
  it('preparePark: plan + ruig gras op de city, bomen onder tenten weg', () => {
    const city = {
      water: [{ polygon: vijver.map(([x, z]) => [x - 738, z - 482]), park: true }],
      roads: roads.map((r) => ({ ...r, points: r.points.map(([x, z]) => [x - 738, z - 482]) })),
      props: trees.map((t) => ({ kind: 'tree', x: t.x - 738, z: t.z - 482, src: t.src })), buildings: [], ground: [],
    };
    const shifted = park.map(([x, z]) => [x - 738, z - 482]);
    const n0 = city.props.length;
    const plan = preparePark(city, { festival: true, park: shifted, isParkWater: () => true, plantingOf: () => null });
    expect(plan).not.toBe(null);
    expect(city.festivalPlan).toBe(plan);
    expect(city.props.length).toBe(n0 - plan.removedTrees.length);
    expect(city.roughGreen.length).toBeGreaterThan(0);
    const off = preparePark({ ...city, props: [...city.props] }, { festival: false, park: shifted, isParkWater: () => true, plantingOf: () => null });
    expect(off).toBe(null);
  });
});
