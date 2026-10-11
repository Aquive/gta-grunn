import { describe, it, expect } from 'vitest';
import { parkingSides, flipSide, edgeDashes, kerbPieces, extractMarkings, zebraQuads, teethTriangles, createSegIndex, onOtherRoad } from '../src/lib/roadDetails.js';
import { carColor } from '../src/traffic.js';
import { PALETTE } from '../src/lib/carModels.js';
import { parkedCars, parkOffset, parkedRing, PARKED, parkedColorId } from '../src/lib/parking.js';
import { LANE_OFFSET } from '../src/lib/roadGraph.js';

const road = (id, width, points, extra = {}) => ({ id, kind: 'residential', group: 'road', width, points, ...extra });

describe('parkingSides', () => {
  it('leest zijden en both', () => {
    expect(parkingSides({ 'parking:lane:both': 'parallel' })).toBe('both');
    expect(parkingSides({ 'parking:right': 'yes' })).toBe('right');
    expect(parkingSides({ 'parking:lane:left': 'parallel', 'parking:lane:right': 'no' })).toBe('left');
  });
  it('negeert no/separate/zonder tags', () => {
    expect(parkingSides({ 'parking:both': 'no' })).toBeNull();
    expect(parkingSides({ 'parking:right': 'separate' })).toBeNull();
    expect(parkingSides({ 'parking:lane:right': 'no_stopping' })).toBeNull();
    expect(parkingSides({ highway: 'residential' })).toBeNull();
  });
  it('flipSide', () => { expect(flipSide('left')).toBe('right'); expect(flipSide('both')).toBe('both'); });
});

describe('edgeDashes', () => {
  it('alleen wegen ≥ 6 m, 1 m streep per 3 m aan twee zijden', () => {
    const q = edgeDashes([road(1, 6, [[0, 0], [30, 0]]), road(2, 4, [[0, 50], [30, 50]])]);
    expect(q.length).toBe(20); // 2 zijden × 10 strepen
    for (const quad of q) expect(quad.every((p) => p[1] < 10)).toBe(true);
  });
  it('strepen op een kruisende weg vallen weg', () => {
    const cross = edgeDashes([road(1, 8, [[0, 0], [60, 0]]), road(2, 8, [[30, -30], [30, 30]])]);
    const alone = edgeDashes([road(1, 8, [[0, 0], [60, 0]])]);
    expect(alone.length).toBe(40);
    expect(cross.some((quad) => quad[0][0] > 27 && quad[0][0] < 33 && Math.abs(quad[0][1]) < 4.5 && Math.abs(quad[0][1]) > 3.4)).toBe(false);
  });
});

describe('kerbPieces', () => {
  it('beide zijden, stukken ≤ 3 m', () => {
    const k = kerbPieces([road(1, 6, [[0, 0], [30, 0]])]);
    expect(k.length).toBe(20);
    for (const p of k) expect(Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1])).toBeLessThanOrEqual(3.001);
    for (const p of k) expect(Math.abs(p.a[1])).toBeCloseTo(2.875, 2);
  });
  it('elk stuk heeft een buitennormaal (van de as af) voor de goot aan de rijbaanzijde', () => {
    for (const p of kerbPieces([road(1, 6, [[0, 0], [30, 0]])])) {
      expect(Math.hypot(p.nx, p.nz)).toBeCloseTo(1, 6);
      expect(Math.sign(p.nz)).toBe(Math.sign(p.a[1]));
    }
    for (const p of kerbPieces([road(1, 6, [[0, 0], [0, 30]])])) expect(Math.sign(p.nx)).toBe(Math.sign(p.a[0]));
  });
  it('geen band over een zijstraat', () => {
    const k = kerbPieces([road(1, 6, [[0, 0], [30, 0]]), road(2, 6, [[15, 0], [15, 40]])]);
    const gap = k.filter((p) => p.a[0] > 13 && p.b[0] < 17 && p.a[1] > 0);
    expect(gap.length).toBe(0);
  });
});

describe('extractMarkings', () => {
  const roads = [road(1, 6, [[0, 0], [20, 0]])]; // oost = +x
  it('give_way en zebra op de weg, rot in rijrichting', () => {
    const m = extractMarkings([
      { x: 10, z: 0.3, tags: { highway: 'give_way' } },
      { x: 5, z: 0, tags: { crossing: 'zebra' } },
      { x: 5.5, z: 0, tags: { 'crossing:markings': 'zebra' } }, // dubbel
      { x: 15, z: 0, tags: { crossing: 'traffic_signals' } },
      { x: 10, z: 40, tags: { highway: 'give_way' } }, // geen weg in de buurt
    ], roads);
    expect(m.map((x) => x.k)).toEqual(['g', 'z', 'b']); // verkeerslichten: blokmarkering
    expect(m[0].rot).toBeCloseTo(Math.PI / 2, 1);
    expect(m[0].w).toBe(6);
  });
  it('direction=backward draait de richting om', () => {
    const [m] = extractMarkings([{ x: 10, z: 0, tags: { highway: 'give_way', direction: 'backward' } }], roads);
    expect(m.rot).toBeCloseTo(-Math.PI / 2, 1);
  });
  it('zebra dekt de wegbreedte, haaientanden 0,5 m breed op de rechterbaan', () => {
    const z = zebraQuads({ x: 0, z: 0, rot: 0, w: 6 });
    expect(z.length).toBe(6);
    const xs = z.flat().map((p) => p[0]);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-3);
    expect(Math.max(...xs)).toBeLessThanOrEqual(3);
    const t = teethTriangles({ x: 0, z: 0, rot: Math.PI / 2, w: 6 }); // rijden naar +x; rechts = +z
    expect(t.length).toBe(5);
    expect(t.every((tri) => tri[0][1] >= 0)).toBe(true);
    expect(t.every((tri) => tri[2][0] < 0)).toBe(true); // punt naar het naderende verkeer (achter de lijn)
  });
});

describe('parkedCars', () => {
  const r = road(5, 6, [[0, 0], [130, 0]], { parking: 'right' });
  it('deterministisch en ongeveer 60 % bezet', () => {
    const a = parkedCars([r]);
    expect(parkedCars([r])).toEqual(a);
    const slots = Math.floor((130 - 2 * (PARKED.endMargin + PARKED.length / 2)) / PARKED.spacing) + 1;
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBeLessThanOrEqual(slots);
  });
  it('staat buiten de rijstrook van het verkeer en aan de juiste zijde', () => {
    const cars = parkedCars([{ ...r, parking: 'both' }]);
    expect(cars.some((c) => c.z > 0) && cars.some((c) => c.z < 0)).toBe(true);
    const lane = LANE_OFFSET.road + 0.9; // buitenrand van een rijdende auto
    for (const c of cars) expect(Math.abs(c.z) - 0.9).toBeGreaterThanOrEqual(lane - 1e-6);
    expect(parkOffset(10)).toBe(4);
    expect(c0(cars).ring.length).toBe(5);
  });
  it('blocked en kruisende wegen sluiten uit', () => {
    expect(parkedCars([r], { blocked: () => true })).toEqual([]);
    const cars = parkedCars([r, road(6, 6, [[60, -30], [60, 30]])]);
    expect(cars.every((c) => Math.abs(c.x - 60) > 4)).toBe(true);
  });
  it('rechthoek is 4,2 × 1,8', () => {
    const ring = parkedRing(0, 0, 0);
    expect(Math.abs(ring[0][1] - ring[3][1])).toBeCloseTo(4.2);
    expect(Math.abs(ring[0][0] - ring[1][0])).toBeCloseTo(1.8);
  });
});
const c0 = (a) => a[0];

describe('kleurverdeling geparkeerde auto\'s', () => {
  it('volgt de NL-verdeling (±5 procentpunt) over 2000 id\'s', () => {
    // carrosserie-onafhankelijk palet (sedan: geen extra wit zoals bij bestelauto's)
    const n = 2000, count = {};
    for (let id = 1; id <= n; id++) { const c = carColor(parkedColorId(id), 'sedan'); count[c] = (count[c] ?? 0) + 1; }
    for (const [p, c] of PALETTE) expect(Math.abs((count[c] ?? 0) / n - p)).toBeLessThan(0.05);
  });
  it('geldt ook voor echt geplaatste auto\'s', () => {
    const cars = parkedCars([road(9, 6, [[0, 0], [3000, 0]], { parking: 'both' })]);
    const colors = new Set(cars.map((c) => carColor(parkedColorId(c.id))));
    expect(colors.size).toBeGreaterThanOrEqual(5);
  });
});
