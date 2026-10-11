// Verkeerseilanden en middenbermen: smalle fysieke eilanden tussen rijbanen liggen verhoogd met band rondom, geschilderde
// scheidingen blijven plat, een oversteek geeft een doorsteek op rijbaanhoogte.
import { describe, it, expect } from 'vitest';
import { ROAD, SIDEWALK } from '../src/layers.js';
import { applyGroundProfiles, isRaised, kerbCarriage } from '../src/lib/groundSurface.js';
import { inrittenFor } from '../src/lib/inritten.js';
import { clipHalfPlane, cutIsland, isTrafficIsland, islandMetrics } from '../src/lib/eilanden.js';
import { createSurfaceIndex } from '../src/lib/surface.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
// twee rijbanen (z 0..4 en z 6..10) met daartussen een band van 2 m; erboven (z 0..-3) een stoep. Eilanden per x-bereik.
const make = (mid, markings = []) => ({
  roads: [], plazas: [], markings,
  ground: [
    { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 0, 60, 4)] },
    { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 6, 60, 10)] },
    ...mid,
  ],
});
const build = (mid, markings) => {
  const city = make(mid, markings);
  const { index, stats } = applyGroundProfiles(city, { inRing: () => false });
  city.inrit = inrittenFor(city.ground, index, { markings: city.markings, isRaised, isCarriage: kerbCarriage });
  return { city, index, stats };
};

describe('classificatie: eiland of geschilderde scheiding', () => {
  it('smal verkeerseiland (2 m) tussen twee rijbanen ligt verhoogd', () => {
    const { city, stats } = build([{ cls: 'verhard', surf: 'betonstraatstenen', fn: 'verkeerseiland', rings: [rect(5, 4, 15, 6)] }]);
    expect(city.ground[2].layer).toBe('SIDEWALK');
    expect(isRaised(city.ground[2])).toBe(true);
    expect(stats.islands).toBe(1);
    const y = createSurfaceIndex(city);
    expect(y(10, 5)).toBeCloseTo(SIDEWALK, 3);
    expect(y(10, 2)).toBeCloseTo(ROAD, 3);
  });
  it('middenberm van gras of plantsoen (zonder functie) tussen rijbanen ligt verhoogd; heesters ook', () => {
    const { city } = build([
      { cls: 'gras', surf: '', fn: '', rings: [rect(5, 4, 15, 6)] },
      { cls: 'heesters', surf: '', fn: '', rings: [rect(20, 4, 30, 6)] },
    ]);
    expect(city.ground[2].layer).toBe('SIDEWALK');
    expect(city.ground[3].layer).toBe('SIDEWALK');
  });
  it('geschilderde scheiding (verharding zonder eilandfunctie) blijft plat', () => {
    const { city } = build([{ cls: 'verhard', surf: 'asfalt', fn: '', rings: [rect(5, 4, 15, 6)] }]);
    expect(city.ground[2].layer).not.toBe('SIDEWALK');
    expect(createSurfaceIndex(city)(10, 5)).toBeLessThan(ROAD + 0.001);
  });
  it('groenstrook die maar aan een kant een rijbaan raakt is geen middenberm', () => {
    const city = { roads: [], plazas: [], ground: [
      { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 0, 60, 4)] },
      { cls: 'gras', surf: '', fn: '', rings: [rect(5, 4, 15, 6)] },
    ] };
    applyGroundProfiles(city, { inRing: () => false });
    expect(city.ground[1].layer).toBe('GREEN');
    expect(city.ground[1].layer).not.toBe('SIDEWALK');
  });
  it('kleine snippers (< 1 m²) en erf tellen niet; isTrafficIsland is puur', () => {
    const carriageAt = (x, z) => (z >= 0 && z < 4) || (z >= 6 && z < 10);
    expect(isTrafficIsland({ cls: 'verhard', fn: 'verkeerseiland', rings: [rect(5, 4, 5.5, 6)] }, carriageAt)).toBe(false);
    expect(isTrafficIsland({ cls: 'erf', fn: '', rings: [rect(5, 4, 15, 6)] }, carriageAt)).toBe(false);
    expect(isTrafficIsland({ cls: 'verhard', fn: 'verkeerseiland', rings: [rect(5, 4, 15, 6)] }, carriageAt)).toBe(true);
    const m = islandMetrics(rect(5, 4, 15, 6), carriageAt);
    expect(m.opposite).toBe(true);
    expect(m.width).toBeLessThan(3);
  });
});

describe('band rondom het eiland en botsing', () => {
  it('hoge trottoirband langs beide rijbanen, geen band aan de kopse kanten zonder buur', () => {
    const { city } = build([{ cls: 'verhard', surf: 'betonstraatstenen', fn: 'verkeerseiland', rings: [rect(5, 4, 15, 6)] }]);
    const kerbs = city.inrit.edges.filter((e) => e.kind === 'kerb');
    const zs = new Set(kerbs.map((e) => Math.round((e.a[1] + e.b[1]) / 2)));
    expect(zs.has(4)).toBe(true);
    expect(zs.has(6)).toBe(true);
    // de auto-hoogte springt over de band zoals bij een stoep: rijbaan -> eiland ~ KERB_RISE
    const y = createSurfaceIndex(city);
    expect(y(10, 5) - y(10, 3.9)).toBeGreaterThan(0.1);
  });
  it('verkeer blijft op de rijbaan: de rijbaantest (ROAD..SIDEWALK) ziet het eiland niet als rijbaan', async () => {
    const { carriagewayTest } = await import('../src/lib/carriageway.js');
    const { city } = build([{ cls: 'verhard', surf: 'betonstraatstenen', fn: 'verkeerseiland', rings: [rect(5, 4, 15, 6)] }]);
    const roadAt = carriagewayTest(createSurfaceIndex(city));
    expect(roadAt(10, 2)).toBe(true);
    expect(roadAt(10, 5)).toBe(false);
  });
});

describe('doorsteek bij een oversteek', () => {
  // zebra op x = 30 over beide rijbanen en het eiland, rijrichting +x (rot = PI/2)
  const zebra = { k: 'z', x: 30, z: 5, rot: Math.PI / 2, w: 12 };
  const island = { cls: 'verhard', surf: 'betonstraatstenen', fn: 'verkeerseiland', rings: [rect(20, 4, 40, 6)] };
  it('clipHalfPlane en cutIsland: drie stukken, middenstuk ±1,6 m', () => {
    expect(clipHalfPlane(rect(0, 0, 10, 2), 1, 0, 4, 'ge').length).toBeGreaterThanOrEqual(3);
    const { raised, cuts } = cutIsland(island.rings[0], [zebra]);
    expect(raised.length).toBe(2);
    expect(cuts.length).toBe(1);
    const xs = cuts[0].map((p) => p[0]);
    expect(Math.min(...xs)).toBeCloseTo(28.4, 2);
    expect(Math.max(...xs)).toBeCloseTo(31.6, 2);
  });
  it('in de doorsteek ligt het eiland op rijbaanhoogte, ernaast op stoephoogte', () => {
    const { city, stats } = build([island], [zebra]);
    expect(stats.islandsCut).toBe(1);
    const y = createSurfaceIndex(city);
    expect(y(30, 5)).toBeCloseTo(ROAD, 3);
    expect(y(25, 5)).toBeCloseTo(SIDEWALK, 3);
    expect(y(35, 5)).toBeCloseTo(SIDEWALK, 3);
    // doorsteek sluit aan op de rijbaan: geen sprong tussen rijbaan en doorsteek
    expect(Math.abs(y(30, 5) - y(30, 3.9))).toBeLessThan(0.005);
  });
  it('aan de doorsteek eindigt het eiland op een opsluitband (edge), niet op een goot of helling', () => {
    const { city } = build([island], [zebra]);
    const ends = city.inrit.edges.filter((e) => Math.abs(e.a[0] - e.b[0]) < 1e-6 && (Math.abs(e.a[0] - 28.4) < 0.01 || Math.abs(e.a[0] - 31.6) < 0.01));
    expect(ends.length).toBe(2);
    expect(ends.every((e) => e.kind === 'edge')).toBe(true);
    expect(city.inrit.ramps.some((r) => r.a[0] > 27 && r.a[0] < 33 && Math.abs(r.a[1] - r.b[1]) < 1e-6 && r.a[1] > 3.9 && r.a[1] < 6.1)).toBe(false);
  });
  it('een oversteek ver van het eiland snijdt het niet', () => {
    const { stats, city } = build([island], [{ ...zebra, x: 30, z: 40, w: 6 }]);
    expect(stats.islandsCut).toBe(0);
    expect(city.ground[2].layer).toBe('SIDEWALK');
  });
});

describe('doorsteek door een breed eiland en voetpad-vluchtheuvels', () => {
  it('breed eiland: alleen de breedte van de oversteek wordt doorgesneden, de zijkanten blijven verhoogd', () => {
    // eiland 40 m breed dwars op de rijrichting (z 0..40), zebra w=6 (±3 + 1 reach) halverwege
    const wide = rect(20, 0, 40, 40);
    const zebra = { k: 'z', x: 30, z: 20, rot: Math.PI / 2, w: 6 };
    const { raised, cuts } = cutIsland(wide, [zebra]);
    expect(cuts.length).toBe(1);
    const zs = cuts[0].map((p) => p[1]);
    expect(Math.min(...zs)).toBeCloseTo(16, 2);
    expect(Math.max(...zs)).toBeCloseTo(24, 2);
    const total = raised.reduce((s, r) => s + Math.abs(r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0)) / 2, 0);
    expect(total).toBeCloseTo(20 * 40 - 3.2 * 8, 1);
  });
  it('smalle voetpad-vluchtheuvel zonder oversteek ligt verhoogd, met oversteek erdoor blijft hij plat', () => {
    const refuge = { cls: 'trottoir', surf: 'tegels', fn: 'voetpad', rings: [rect(5, 4, 15, 6)] };
    const a = build([refuge]);
    expect(a.city.ground[2].layer).toBe('SIDEWALK');
    expect(a.stats.refuges).toBe(1);
    const zebra = { k: 'z', x: 10, z: 5, rot: Math.PI / 2, w: 12 };
    const b = build([{ ...refuge, rings: [rect(5, 4, 15, 6)] }], [zebra]);
    expect(b.city.ground.find((g) => g.cls === 'trottoir')?.layer ?? 'PED').not.toBe('SIDEWALK');
  });
});
