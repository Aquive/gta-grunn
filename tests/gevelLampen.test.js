import { describe, it, expect } from 'vitest';
import { edgeIndex, snapToFacade, castToFacade, spanAnchors, placeWallLamps, placeSpanLamps, mergeSignals, wallPointFromRow, spanPointFromRow, signalFromRow, WALL_SNAP_MAX } from '../src/lib/gevelLampen.js';
import { buildGemeenteObjecten } from '../src/lib/gemeenteObjectenBuild.js';
import { buildProps } from '../src/props.js';
import { project } from '../src/lib/coords.js';

// Straat langs x (z -6..6), gebouwen ten noorden (z -30..-6) en zuiden (z 6..30).
const rect = (x0, z0, x1, z1, height = 12) => ({ height, footprint: [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]] });
const north = rect(-50, -30, 50, -6), south = rect(-50, 6, 50, 30);
const index = edgeIndex([north, south]);

describe('gevelzoek', () => {
  it('snapt op de dichtstbijzijnde gevel met normaal naar buiten (de straat in)', () => {
    const s = snapToFacade(10, -4, index);
    expect(s).toMatchObject({ x: 10, z: -6, nx: 0, nz: 1 });
    const t = snapToFacade(10, 5, index);
    expect(t).toMatchObject({ z: 6, nz: -1 });
  });
  it('een punt in het gebouw komt aan de buitenkant van de gevel', () => {
    const s = snapToFacade(10, -7, index);
    expect(s.nz).toBe(1);
  });
  it('te ver van elke gevel is geen wandlamp', () => {
    expect(snapToFacade(0, 0, index, 2)).toBeNull();
    expect(snapToFacade(0, 3, index)).toMatchObject({ dist: 3 });
  });
  it('straal raakt de eerste gevel met normaal naar de lamp', () => {
    const h = castToFacade(0, 0, 0, -1, index, 20);
    expect(h).toMatchObject({ t: 6, z: -6, nz: 1 });
    expect(castToFacade(0, 0, 1, 0, index, 20)).toBeNull();
  });
});

describe('overspanning', () => {
  it('ophangpunten aan beide gevels dwars op de straat, op 7 m', () => {
    const s = spanAnchors(5, 0, index);
    expect(s.b).not.toBeNull();
    expect(s.a.x).toBeCloseTo(5, 0); expect(s.b.x).toBeCloseTo(5, 0);
    expect(Math.abs(s.a.z - s.b.z)).toBeCloseTo(12, 0);
    expect(s.a.hy).toBe(7);
  });
  it('lage gevel (< 5,5 m) draagt geen kabel; één kant -> b null', () => {
    const idx = edgeIndex([rect(-50, -30, 50, -6, 3), south]);
    const s = spanAnchors(0, 0, idx);
    expect(s.b).toBeNull();
    expect(s.a.z).toBeCloseTo(6, 0);
  });
  it('ophanghoogte past zich aan een lager gebouw aan', () => {
    const s = spanAnchors(0, 0, edgeIndex([rect(-50, -30, 50, -6, 6), south]));
    expect(s.a.hy === 7 || s.b.hy === 7).toBe(true);
    expect([s.a.hy, s.b.hy]).toContain(5.2);
  });
  it('te brede overspanning of geen gevel -> geen lamp', () => {
    expect(spanAnchors(0, 0, edgeIndex([rect(-50, -60, 50, -25), rect(-50, 25, 50, 60)]))).toBeNull();
    expect(placeSpanLamps([{ x: 500, z: 500 }], index).lamps).toHaveLength(0);
  });
});

describe('plaatsing', () => {
  it('wandlampen: op de gevel, dubbelen en verre punten vervallen', () => {
    const { lamps, stats } = placeWallLamps([{ x: 0, z: -5 }, { x: 0.3, z: -5 }, { x: 20, z: -5 }, { x: 0, z: 100 }], index);
    expect(lamps).toHaveLength(2);
    expect(stats).toMatchObject({ duplicate: 1, noFacade: 1 });
    expect(lamps[0]).toMatchObject({ kind: 'walllamp', nz: 1, hy: 4.5 });
    expect(lamps[0].z).toBeCloseTo(-5.95, 1);
  });
  it('wandlamp op laag gebouw hangt lager dan 4,5 m', () => {
    const idx = edgeIndex([rect(-5, -30, 5, -6, 4)]);
    expect(placeWallLamps([{ x: 0, z: -5 }], idx).lamps[0].hy).toBeCloseTo(3.3, 1);
  });
  it('overspanningslampen: dubbele registraties vallen weg, statistiek telt beide/één/geen', () => {
    const { lamps, stats } = placeSpanLamps([{ x: 0, z: 0 }, { x: 0.2, z: 0.1 }, { x: 40, z: 0 }], index);
    expect(lamps).toHaveLength(2);
    expect(stats).toMatchObject({ both: 2, duplicate: 1 });
  });
});

describe('rijen', () => {
  const row = (soort) => ({ lat: 53.2194, lon: 6.5665, LICHTPUNT_SOORT: soort });
  it('filtert op soort', () => {
    expect(wallPointFromRow(row('Wandverlichting'), project)).toMatchObject({ x: 0, z: 0 });
    expect(wallPointFromRow(row('Lichtmast'), project)).toBeNull();
    expect(spanPointFromRow(row('Overspanningsverlichting'), project)).not.toBeNull();
    expect(spanPointFromRow(row('Wandverlichting'), project)).toBeNull();
    expect(signalFromRow(row('Verkeerslicht'), project)).toMatchObject({ kind: 'signal', src: 'gem' });
    for (const s of ['VRI Voetgangerslicht', 'Schakelkast']) expect(signalFromRow(row(s), project)).toBeNull();
  });
});

describe('verkeerslichten samenvoegen', () => {
  const roads = [{ name: 'Hoofdstraat', kind: 'residential', group: 'road', width: 6, points: [[-100, 0], [100, 0]] }];
  it('OSM binnen 15 m van een gemeentelicht vervalt, de rest blijft; geen dubbelen', () => {
    const gem = [{ kind: 'signal', x: 0, z: 3, src: 'gem' }, { kind: 'signal', x: 0.5, z: 3, src: 'gem' }, { kind: 'signal', x: 60, z: 3, src: 'gem' }];
    const osm = [{ kind: 'signal', x: 5, z: 0, rot: 1 }, { kind: 'signal', x: 61, z: 0, rot: 1 }, { kind: 'signal', x: 300, z: 0, rot: 1 }];
    const { signals, stats } = mergeSignals(gem, osm, roads);
    expect(stats).toMatchObject({ gemeente: 2, osmDropped: 2, osmKept: 1 });
    expect(signals).toHaveLength(3);
    expect(signals.filter((s) => s.src === 'gem').every((s) => Math.abs(Math.sin(s.rot)) > 0.99)).toBe(true); // lokale +z langs de weg (oost-west) = π/2
    expect(signals.some((s) => s.x === 300)).toBe(true);
  });
});

describe('build + render', () => {
  const lay = (o) => ({ lichtmasten: [], ...o });
  const city = { props: [{ kind: 'signal', x: 2, z: 0, rot: 0 }], roads: [{ name: 'A', kind: 'residential', group: 'road', width: 6, points: [[-100, 0], [100, 0]] }], buildings: [north, south].map((b, i) => ({ id: i, ...b })), water: [] };
  const mkRow = (soort, x, z) => {
    // omgekeerd van project(): kies lat/lon rond de oorsprong; x/z via project teruggerekend met kleine stap
    return { lat: 53.2194 - z * 0.000009, lon: 6.5665 + x * 0.0000149, LICHTPUNT_SOORT: soort };
  };
  it('wand-, overspan- en verkeerslichten komen in props', () => {
    const rows = [mkRow('Wandverlichting', 3, -5.5), mkRow('Overspanningsverlichting', 10, 0)];
    const { props, stats } = buildGemeenteObjecten(lay({ lichtmasten: rows, verkeerslichten: [mkRow('Verkeerslicht', 5, 3.5)] }), city, project);
    expect(props.filter((p) => p.kind === 'walllamp')).toHaveLength(stats.wall.kept);
    expect(stats.wall.kept + stats.wall.noFacade + stats.wall.duplicate).toBe(1);
    expect(stats.span.both + stats.span.one).toBe(1);
    expect(props.filter((p) => p.kind === 'signal').filter((p) => p.src === 'gem')).toHaveLength(1);
    expect(stats.signals.osmDropped).toBe(1);
  });
  it('zonder verkeerslichtlaag blijven de OSM-signalen staan', () => {
    const { props } = buildGemeenteObjecten(lay(), city, project);
    expect(props.filter((p) => p.kind === 'signal')).toHaveLength(1);
  });
  it('buildProps maakt één extra mesh voor gevelverlichting met het lantaarnmateriaal', () => {
    const c = { ...city, props: [
      { kind: 'lamp', x: 0, z: 0, style: 'modern' },
      { kind: 'walllamp', x: 3, z: -5.9, nx: 0, nz: 1, hy: 4.5 },
      { kind: 'spanlamp', x: 10, z: 0, a: [10, -6, 7], b: [10, 6, 7] },
      { kind: 'spanlamp', x: 20, z: 0, a: [20, -6, 7], b: null },
    ], roads: [], buildings: [], water: [] };
    const p = buildProps(c);
    const mesh = p.group.children.find((m) => m.name === 'gevelverlichting');
    expect(mesh).toBeTruthy();
    expect(mesh.material).toBe(p.lampMaterial);
    expect(p.counts).toMatchObject({ walllamp: 1, spanlamp: 2 });
    const pos = mesh.geometry.attributes.position;
    let maxY = 0; for (let i = 0; i < pos.count; i++) maxY = Math.max(maxY, pos.getY(i));
    expect(maxY).toBeGreaterThan(6.9); expect(maxY).toBeLessThan(7.3);
  });
});
