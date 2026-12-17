import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { findCoplanarOverlaps, triangleOverlapArea } from '../src/lib/coplanar.js';
import { clipGroundOverlaps, groundOverlapReport, subtractTriangle } from '../src/lib/groundClip.js';
import { duplicateBuildingIds, applyBuildingFixes, computeBuildingFixes, buildingMeshes, NUDGE } from '../src/lib/buildingOverlap.js';
import { decodeBuildings } from '../src/lib/bag.js';
import { unpackCity } from '../src/lib/cityPack.js';

// vloerdriehoek (y = h) met normaal omhoog
const floor = (h, ...p) => new Float32Array([p[0], h, p[1], p[4], h, p[5], p[2], h, p[3]]);
const T1 = [0, 0, 4, 0, 0, 4];

describe('coplanar: detectie', () => {
  it('vindt twee coplanaire, overlappende driehoeken met hun oppervlak', () => {
    const r = findCoplanarOverlaps([{ name: 'a', positions: floor(0, ...T1) }, { name: 'b', positions: floor(0, 1, 1, 5, 1, 1, 5) }], { minArea: 0.01 });
    expect(r.pairs).toHaveLength(1);
    expect(r.pairs[0].area).toBeCloseTo(2, 5); // (1,1)-(3,1)-(1,3)
    expect(r.byPair.get('a | b').count).toBe(1);
  });
  it('negeert ruimte tussen de vlakken (> eps), randcontact en overlappende driehoeken die van elkaar wegkijken', () => {
    const a = { name: 'a', positions: floor(0, ...T1) };
    expect(findCoplanarOverlaps([a, { name: 'b', positions: floor(0.02, ...T1) }], { eps: 0.005 }).pairs).toHaveLength(0);
    expect(findCoplanarOverlaps([a, { name: 'b', positions: floor(0, 4, 0, 8, 0, 4, 4) }]).pairs).toHaveLength(0); // raakt alleen langs de rand
    const down = new Float32Array([0, 0, 0, 4, 0, 0, 0, 0, 4]); // omgekeerde winding = normaal omlaag
    expect(findCoplanarOverlaps([a, { name: 'b', positions: down }]).pairs).toHaveLength(0);
  });
  it('vindt ook verticale muren en dubbele driehoeken binnen één mesh', () => {
    const wall = new Float32Array([0, 0, 0, 4, 0, 0, 0, 3, 0]);
    const r = findCoplanarOverlaps([{ name: 'm', positions: new Float32Array([...wall, ...wall.map((v, i) => (i === 0 ? v + 1 : v))]) }]);
    expect(r.pairs).toHaveLength(1);
    expect(r.pairs[0].a).toBe('m');
    expect(r.pairs[0].b).toBe('m');
  });
  it('triangleOverlapArea rekent terug naar het echte vlak (schuin vlak)', () => {
    const s = new Float32Array([0, 0, 0, 4, 4, 0, 0, 0, 4]);
    expect(triangleOverlapArea(s, 0, s, 0, [0.7071, 0.7071, 0])).toBeGreaterThan(0);
  });
});

describe('groundClip', () => {
  const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const overlap = (items) => groundOverlapReport(items, { minArea: 0.001 });
  it('snijdt het verliezende vlak weg; heesters winnen van gras, de som van het oppervlak klopt', () => {
    const items = [{ cls: 'gras', rings: [sq(0, 0, 10, 10)] }, { cls: 'heesters', rings: [sq(4, 4, 6, 6)] }];
    expect(overlap(items).area).toBeCloseTo(4, 3);
    const { items: out, stats } = clipGroundOverlaps(items, { minArea: 0.001 });
    expect(stats.pairs).toBe(1);
    expect(overlap(out).area).toBeLessThan(1e-6);
    const area = out.reduce((s, it) => s + Math.abs(it.rings[0].reduce((a, p, i, r) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0)) / 2, 0);
    expect(area).toBeCloseTo(100, 3); // gras 100 − 4 onder de heesters + 4 heesters
    expect(out.some((o) => o.cls === 'heesters')).toBe(true);
    expect(out.filter((o) => o.cls === 'gras').every((o) => o.rings.length === 1)).toBe(true);
  });
  it('laat vlakken van andere families of zonder overlap ongemoeid (zelfde objecten)', () => {
    const items = [{ cls: 'gras', rings: [sq(0, 0, 10, 10)] }, { cls: 'asfalt', rings: [sq(4, 4, 6, 6)] }, { cls: 'gras', rings: [sq(20, 0, 30, 10)] }];
    const { items: out } = clipGroundOverlaps(items);
    expect(out).toHaveLength(3);
    out.forEach((o, i) => expect(o).toBe(items[i]));
  });
  it('subtractTriangle: stukken liggen buiten de driehoek en samen met de doorsnede is het de hele veelhoek', () => {
    const pieces = subtractTriangle(sq(0, 0, 4, 4), [[1, 1], [3, 1], [1, 3]]);
    const a = (p) => Math.abs(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0)) / 2;
    expect(pieces.reduce((s, p) => s + a(p), 0)).toBeCloseTo(16 - 2, 6);
  });
  it('gelijke klassen: de latere van twee identieke vlakken verdwijnt volledig', () => {
    const items = [{ cls: 'asfalt', rings: [sq(0, 0, 4, 4)] }, { cls: 'asfalt', rings: [sq(0, 0, 4, 4)] }];
    const { items: out } = clipGroundOverlaps(items);
    expect(overlap(out).area).toBeLessThan(1e-6);
    expect(out.length).toBeGreaterThan(0);
  });
});

describe('buildingOverlap', () => {
  const b = (id, extra = {}) => ({ id, source: 'bag', footprint: [[0, 0], [5, 0], [5, 5], [0, 0]], height: 6, dakType: 'flat', wallStart: 0, wallCount: 0, roofStart: 0, roofCount: 0, ...extra });
  it('herkent een pand dat twee keer voorkomt (andere beginhoek) en behoudt het eerste', () => {
    const d = duplicateBuildingIds([b('1'), b('2', { footprint: [[5, 0], [5, 5], [0, 0], [5, 0]] }), b('3', { height: 7 })]);
    expect([...d]).toEqual(['2']);
  });
  it('schuift alleen de aangewezen driehoeken en alleen als het aantal vertices klopt', () => {
    const pos = new Float32Array([0, 0, 0, 0, 0, 4, 4, 0, 0, 0, 0, 0, 0, 0, 4, 4, 0, 0]); // twee vloerdriehoeken (normaal omhoog)
    const blds = [b('9', { roofStart: 0, roofCount: 18 })];
    const fixes = { skip: ['x'], nudge: { 9: { wall: [], inner: [], roof: [1], n: [0, 0, 18] } } };
    const copy = pos.slice();
    const skip = applyBuildingFixes(blds, copy, fixes);
    expect(skip.has('x')).toBe(true);
    expect(copy[1]).toBe(0);
    expect(copy[10]).toBeCloseTo(NUDGE, 6);
    const stale = pos.slice();
    applyBuildingFixes(blds, stale, { skip: [], nudge: { 9: { ...fixes.nudge[9], n: [0, 0, 27] } } });
    expect(Array.from(stale)).toEqual(Array.from(pos));
  });
  it('computeBuildingFixes lost een overlappende vloer op (daarna geen overlap meer)', () => {
    const pos = new Float32Array([0, 0, 0, 0, 0, 4, 4, 0, 0, 1, 0, 1, 1, 0, 5, 5, 0, 1]);
    const blds = [b('1', { footprint: [[0, 0], [1, 0], [1, 1], [0, 0]], roofStart: 0, roofCount: 9 }), b('2', { footprint: [[2, 0], [3, 0], [3, 1], [2, 0]], roofStart: 9, roofCount: 9 })];
    const fixes = computeBuildingFixes(blds, pos);
    expect(Object.keys(fixes.nudge)).toEqual(['2']);
    const moved = pos.slice();
    applyBuildingFixes(blds, moved, fixes);
    expect(findCoplanarOverlaps(buildingMeshes(blds, moved)).pairs).toHaveLength(0);
  });
});

// Bewaker op de echte data: na de bewuste fixes (src/lib/buildingOverlapFixes.js) mogen de gebouwen niet meer botsen.
// Draai bij gewijzigde buildings.bin: node scripts/coplanar-check.mjs --write
const haveData = fs.existsSync('public/city.json') && fs.existsSync('public/buildings.bin');
describe.skipIf(!haveData)('echte gebouwen', () => {
  it('geen coplanaire, overlappende wanden of daken meer (na de fixes)', async () => {
    const city = unpackCity(JSON.parse(fs.readFileSync('public/city.json', 'utf8')));
    const raw = fs.readFileSync('public/buildings.bin');
    const pos = decodeBuildings(new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2), city.buildings);
    const { BUILDING_FIXES } = await import('../src/lib/buildingOverlapFixes.js');
    const skip = applyBuildingFixes(city.buildings, pos, BUILDING_FIXES);
    const r = findCoplanarOverlaps(buildingMeshes(city.buildings.filter((x) => !skip.has(x.id)), pos), { eps: 0.005, minArea: 0.05 });
    expect(r.pairs.map((p) => `${p.a} ${p.b} ${p.area.toFixed(2)}`)).toEqual([]);
  }, 60000);
});
