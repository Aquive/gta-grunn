// Afgeschuinde inritten: verlaagde band bij oversteken, helling stoep -> vlak stoepvlak, surfaceY volgt.
import { describe, it, expect } from 'vitest';
import { ROAD, PED, SIDEWALK } from '../src/layers.js';
import { applyGroundProfiles, isRaised, kerbCarriage } from '../src/lib/groundSurface.js';
import { createGroundIndex } from '../src/lib/groundCover.js';
import { inrittenFor, rampHeight, rampTris, crossingZones, planInritten, rampBounds } from '../src/lib/inritten.js';
import { createSurfaceIndex, footprintPose } from '../src/lib/surface.js';
import { raisedKerbTris, rampMeshTris } from '../src/roadDetails.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
// rijbaan z 0..4, stoep noord z 4..7 (verhoogd), stoep zuid z -3..0; noordstoep heeft een vlakke strook x 20..24 (oprit)
const make = () => ({
  roads: [{ id: 1, name: 'Woonstraat', group: 'road', kind: 'residential', width: 4, points: [[0, 2], [40, 2]] }],
  plazas: [],
  markings: [{ k: 'z', x: 10, z: 2, rot: Math.PI / 2, w: 4 }], // zebra: rijrichting +x, oversteek langs z
  ground: [
    { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 0, 40, 4)] },
    { cls: 'trottoir', surf: 'tegels', rings: [rect(0, 4, 20, 7)] },
    { cls: 'trottoir', surf: 'tegels', rings: [rect(20, 4, 24, 7)] },
    { cls: 'trottoir', surf: 'tegels', rings: [rect(24, 4, 40, 7)] },
    { cls: 'trottoir', surf: 'tegels', rings: [rect(0, -3, 40, 0)] },
  ],
});
const build = () => {
  const city = make();
  const { index } = applyGroundProfiles(city, { inRing: () => false });
  city.ground[2].layer = 'PED'; city.ground[2].flat = true; // oprit/oversteekstrook op rijbaanhoogte-ish (PED)
  const cover = createGroundIndex(city.ground);
  city.inrit = inrittenFor(city.ground, cover, { markings: city.markings, isRaised, isCarriage: kerbCarriage });
  return { city, cover };
};

describe('inritten', () => {
  it('oversteek: de hoge band valt over de zone weg en er ligt een helling naar de rijbaan', () => {
    const { city } = build();
    const kerbRamps = city.inrit.ramps.filter((r) => r.kind === 'kerb');
    expect(kerbRamps.length).toBe(2); // noord- en zuidkant
    for (const r of kerbRamps) {
      expect(Math.abs(Math.min(r.a[0], r.b[0]) - 8.4)).toBeLessThan(0.3); // zone x 10 ± 1,6
      expect(r.len).toBeGreaterThanOrEqual(1);
      expect(r.zebra).toBeTruthy();
    }
    // geen bandstuk binnen de zone, wel ernaast
    const inZone = city.inrit.edges.filter((e) => e.kind === 'kerb' && Math.max(e.a[0], e.b[0]) > 8.7 && Math.min(e.a[0], e.b[0]) < 11.3);
    expect(inZone.length).toBe(0);
    expect(city.inrit.edges.some((e) => e.kind === 'kerb' && Math.min(e.a[0], e.b[0]) < 1)).toBe(true);
  });
  it('surfaceY: helling van stoephoogte naar rijbaan, zonder trede', () => {
    const { city } = build();
    const y = createSurfaceIndex(city);
    expect(y(10, 4.05)).toBeCloseTo(SIDEWALK, 2);   // op de stoep
    expect(y(10, 3.95)).toBeGreaterThan(SIDEWALK - 0.02); // net op de helling
    expect(y(10, 3.4)).toBeGreaterThan(ROAD + 0.04);
    expect(y(10, 3.4)).toBeLessThan(SIDEWALK - 0.04);
    expect(y(10, 2)).toBeCloseTo(ROAD, 2);          // midden rijbaan
    let prev = y(10, 4.2);
    for (let z = 4.2; z > 2.5; z -= 0.05) { const v = y(10, z); expect(Math.abs(v - prev)).toBeLessThan(0.012); prev = v; }
    // buiten de zone blijft de trede
    expect(y(15, 4.05)).toBeCloseTo(SIDEWALK, 2);
    expect(y(15, 3.95)).toBeCloseTo(ROAD, 2);
  });
  it('overgang stoep -> vlak stoepvlak: opsluitband weg, helling over 1,2 m op het lagere vlak', () => {
    const { city } = build();
    const edges = city.inrit.ramps.filter((r) => r.kind === 'edge');
    expect(edges.length).toBe(2); // links en rechts van de strook
    const y = createSurfaceIndex(city);
    expect(y(21.9, 5.5)).toBeCloseTo(SIDEWALK - (SIDEWALK - PED) * (1 - 0.1 / 1.2), 1);
    expect(y(22, 5.5)).toBeCloseTo(PED, 2);
    for (let x = 20; x < 21.3; x += 0.05) expect(Math.abs(y(x + 0.05, 5.5) - y(x, 5.5))).toBeLessThan(0.015);
    expect(city.inrit.edges.some((e) => e.kind === 'edge' && e.a[0] >= 19.9 && e.a[0] <= 24.1)).toBe(false);
  });
  it('auto over de helling: geen sprong in de steunpunten', () => {
    const { city } = build();
    const y = createSurfaceIndex(city);
    let prev = null;
    for (let z = 3.9; z > 2.2; z -= 0.1) {
      const p = footprintPose(10, z, 0, 1.2, 0.8, y); // rijrichting -z
      if (prev !== null) expect(Math.abs(p.y - prev)).toBeLessThan(0.02);
      prev = p.y;
    }
  });
  it('mesh: helling in de bandenmesh, geen driehoek onder de lagere hoogte; zebrabalken wit', () => {
    const { city } = build();
    const tris = [], cols = [];
    raisedKerbTris(city.inrit.edges, tris, cols);
    const n0 = tris.length;
    rampMeshTris(city.inrit.ramps, tris, cols);
    expect(tris.length).toBeGreaterThan(n0);
    expect(cols.length).toBe(tris.length);
    const ys = tris.slice(n0).flat().map((p) => p[1]);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(PED);
    expect(Math.max(...ys)).toBeLessThanOrEqual(SIDEWALK + 1e-9);
    const zebra = city.inrit.ramps.find((r) => r.zebra);
    const rows = rampTris(zebra);
    expect(rows.some((t) => t.bar)).toBe(true);
    expect(rows.some((t) => !t.bar)).toBe(true);
  });
  it('rampHeight en zones', () => {
    const r = { a: [0, 0], b: [3, 0], ox: 0, oz: 1, len: 1, flank: 1, yHi: 0.25, yLo: 0.14, kind: 'kerb' };
    expect(rampHeight(r, 1, 0)).toBeCloseTo(0.25);
    expect(rampHeight(r, 1, 1)).toBeCloseTo(0.14);
    expect(rampHeight(r, 1, -0.1)).toBeNull();
    expect(rampHeight(r, -0.5, 0)).toBeCloseTo(0.195);
    expect(rampHeight(r, -1.2, 0)).toBeNull();
    expect(crossingZones([{ k: 'g', x: 0, z: 0, rot: 0, w: 6 }])(0, 0)).toBeNull();
  });
});

describe('randhelling: uiteinden en bestrating', () => {
  const stoep = { cls: 'trottoir', layer: 'SIDEWALK' };
  const low = { cls: 'trottoir', layer: 'PED', mat: 'baksteen', frame: [1, 0, 0, 0] };
  const edge = { a: [0, 0], b: [10, 0], nx: 0, nz: -1, kind: 'edge' };
  const plan = (cover) => planInritten([edge], { cover, isCarriage: () => false }).ramps[0];

  it('krijgt aan beide uiteinden een flank als daar ruimte van het lagere vlak is (geen trede van 11 cm)', () => {
    const r = plan((x, z) => (z > 0 ? low : stoep));
    expect(r.kind).toBe('edge');
    expect(r.fa).toBe(r.len);
    expect(r.fb).toBe(r.len);
    expect(r.frame).toEqual([1, 0, 0, 0]);
    // langs de lijn 0,3 m van de rand: geen sprong meer bij het uiteinde
    const h = (x) => rampHeight(r, x, 0.3) ?? r.yLo;
    for (const x of [-0.001, 10.001]) expect(Math.abs(h(x) - h(x < 0 ? 0.001 : 9.999))).toBeLessThan(0.01);
    const b = rampBounds(r);
    expect(b.minX).toBeLessThan(-1); expect(b.maxX).toBeGreaterThan(11);
  });

  it('geen flank waar het lagere vlak ophoudt of de stoep aan de andere kant ook laag is', () => {
    const narrow = plan((x, z) => (z > 0 && x >= 0 && x <= 10 ? low : stoep));
    expect(narrow.flank).toBe(0);
    const both = plan((x, z) => (z > 0 || x < 0 ? low : stoep)); // links loopt het lage vlak om de hoek door: geen trede
    expect(both.fa ?? 0).toBe(0);
  });

  it('BGT-functie inrit zonder stoepklasse krijgt ook een helling', () => {
    const grind = { cls: 'halfverhard', fn: 'inrit', layer: 'GREEN', mat: 'grind' };
    expect(plan((x, z) => (z > 0 ? grind : stoep))?.kind).toBe('edge');
    expect(planInritten([edge], { cover: (x, z) => (z > 0 ? { ...grind, fn: 'erf' } : stoep), isCarriage: () => false }).ramps).toHaveLength(0);
  });
});
