import { describe, it, expect } from 'vitest';
import {
  unionOutline, insideRing, clampToRing, ringEdgeDistance, ringEdgeBrake, ringGlow, ringArea2, ringBounds, ringMask, insideShapes,
} from '../src/lib/playArea.js';
import { playShapes, HK_CHURCH, HK_KERKSTRAAT } from '../src/lib/hoogkerk.js';
import { project, BBOX } from '../src/lib/coords.js';
import { edgeBrake } from '../src/lib/edgeLine.js';

const rect = { type: 'rect', minX: 0, maxX: 100, minZ: 0, maxZ: 60 };
// L-vorm: rechthoek + corridor naar het westen vanaf de westrand (z 20..40)
const corridor = { type: 'line', points: [[10, 30], [-200, 30]], r: 10 };

describe('unionOutline', () => {
  it('rechthoek → omtrek met nagenoeg dezelfde oppervlakte en positieve oriëntatie', () => {
    const ring = unionOutline([rect], { cell: 1, tolerance: 0.5 });
    expect(ringArea2(ring)).toBeGreaterThan(0);
    expect(Math.abs(ringArea2(ring) / 2 - 6000) / 6000).toBeLessThan(0.03);
    const b = ringBounds(ring);
    expect(b.minX).toBeCloseTo(0, 0); expect(b.maxX).toBeCloseTo(100, 0);
    expect(ring.length).toBeLessThanOrEqual(8);
  });
  it('unie van rechthoek en corridor: eind van de corridor binnen, ernaast buiten', () => {
    const ring = unionOutline([rect, corridor], { cell: 1, tolerance: 0.5 });
    expect(insideRing(ring, -195, 30)).toBe(true);
    expect(insideRing(ring, -100, 5)).toBe(false);
    expect(insideRing(ring, -100, 55)).toBe(false);
    expect(insideRing(ring, 50, 50)).toBe(true);
    expect(insideRing(ring, 150, 30)).toBe(false);
  });
  it('echt speelgebied: Grote Markt, Hoendiep, kerk Hoogkerk en Kerkstraat-noord binnen; Vinkhuizen buiten', () => {
    const shapes = playShapes(project, BBOX);
    const ring = unionOutline(shapes);
    const P = (lat, lon) => { const { x, z } = project(lat, lon); return [x, z]; };
    expect(insideRing(ring, 0, 0)).toBe(true);
    expect(insideRing(ring, ...P(53.21461, 6.53008))).toBe(true); // weg Hoendiep
    expect(insideRing(ring, ...P(HK_CHURCH.lat, HK_CHURCH.lon))).toBe(true);
    const [lon, lat] = HK_KERKSTRAAT.at(-1);
    expect(insideRing(ring, ...P(lat - 0.0003, lon))).toBe(true);
    expect(insideRing(ring, ...P(53.2240, 6.5250))).toBe(false); // Vinkhuizen, ~1 km noord van de corridor
    // omtrek volgt de exacte unie (gaten dichtgemaakt): elk punt in een vorm ligt in de ring, buiten de ring
    // ligt niets uit de vormen; afwijkingen alleen binnen 6 m van de rand
    let wrong = 0;
    for (let x = -4700; x < 800; x += 37) for (let z = -600; z < 1100; z += 29) {
      if (insideShapes(shapes, x, z) && !insideRing(ring, x, z) && Math.abs(ringEdgeDistance(ring, x, z)) > 6) wrong++;
    }
    expect(wrong).toBe(0);
    expect(ring.length).toBeLessThan(1800); // ~600 zonder de Paterswoldseweg-corridor, 1495 zonder de Hereweg (schuine buffers = trapjes van 3 m)
  });
});

describe('klem en afremmen op de polygoon', () => {
  const ring = unionOutline([rect, corridor], { cell: 1, tolerance: 0.5 });
  it('punt buiten wordt naar de rand geklemd, binnen blijft staan', () => {
    const p = { x: -100, z: 0 };
    expect(clampToRing(ring, p)).toBe(true);
    expect(insideRing(ring, p.x, p.z)).toBe(true);
    expect(p.z).toBeGreaterThan(18); expect(p.z).toBeLessThan(22);
    const q = { x: 50, z: 30 };
    expect(clampToRing(ring, q)).toBe(false);
    expect(q).toEqual({ x: 50, z: 30 });
  });
  it('signed afstand: positief binnen, negatief buiten', () => {
    expect(ringEdgeDistance(ring, 50, 30)).toBeGreaterThan(20);
    expect(ringEdgeDistance(ring, -100, 0)).toBeLessThan(-15);
  });
  it('naar buiten rijden bij de rand remt; evenwijdig niet', () => {
    const out = { x: -100, z: 22, heading: 0, speed: 20 }; // heading 0 = noord (−z): naar de rand op z≈20
    expect(ringEdgeBrake(out, ring, 1 / 60)).toBeGreaterThan(0);
    expect(out.speed).toBeLessThan(20);
    const along = { x: -100, z: 22, heading: -Math.PI / 2, speed: 20 }; // west, langs de rand
    expect(ringEdgeBrake(along, ring, 1 / 60)).toBe(0);
  });
  it('de corridor in rijden (binnenhoek) remt niet', () => {
    const car = { x: 3, z: 30, heading: -Math.PI / 2, speed: 25 }; // west, de corridormonding in
    expect(ringEdgeBrake(car, ring, 1 / 60)).toBe(0);
  });
  it('op een rechthoek gelijk aan edgeBrake ver van de hoeken', () => {
    const r2 = unionOutline([rect], { cell: 1, tolerance: 0.5 });
    const a = { x: 50, z: 5, heading: 0, speed: 15 }, b = { ...a };
    ringEdgeBrake(a, r2, 1 / 60);
    edgeBrake(b, { minX: 0, maxX: 100, minZ: 0, maxZ: 60 }, 1 / 60);
    expect(a.speed).toBeCloseTo(b.speed, 1);
  });
  it('gloed 1 op de rand, 0 diep binnen', () => {
    expect(ringGlow(ring, 50, 30)).toBe(0);
    expect(ringGlow(ring, -100, 20.2)).toBeGreaterThan(0.9);
  });
  it('masker: binnen 255, buiten 0', () => {
    const b = { minX: -210, maxX: 110, minZ: -10, maxZ: 70 };
    const m = ringMask(ring, b, 320, 80);
    const at = (x, z) => m[Math.floor(z - b.minZ) * 320 + Math.floor(x - b.minX)];
    expect(at(50, 30)).toBe(255);
    expect(at(-100, 30)).toBe(255);
    expect(at(-100, 5)).toBe(0);
  });
});

describe('clipPolylineToRing', () => {
  const ring = unionOutline([rect], { cell: 1, tolerance: 0.5 });
  it('knipt op de rand en splitst bij een uitstapje', async () => {
    const { clipPolylineToRing } = await import('../src/lib/playArea.js');
    const parts = clipPolylineToRing([[-50, 30], [50, 30], [50, 120], [60, 120], [60, 30], [80, 30]], ring);
    expect(parts.length).toBe(2);
    expect(parts[0][0][0]).toBeCloseTo(0, 0);
    expect(parts[0].at(-1)[1]).toBeCloseTo(60, 0);
    expect(parts[1][0][1]).toBeCloseTo(60, 0);
    expect(parts[1].at(-1)).toEqual([80, 30]);
    expect(clipPolylineToRing([[-50, 30], [-10, 30]], ring)).toEqual([]);
  });
});

describe('rdGridFrame', () => {
  it('RD → lokaal klopt ook in Hoogkerk tot op cm (localFrame wijkt daar ~2 m af)', async () => {
    const { toRD, rdGridFrame, localFrame } = await import('../src/lib/rd.js');
    const { ORIGIN } = await import('../src/lib/coords.js');
    const f = rdGridFrame(ORIGIN), coarse = localFrame(ORIGIN);
    const lat = 53.2165, lon = 6.501;
    const r = toRD(lat, lon), p = project(lat, lon);
    const [x, z] = f.toLocal(r.x, r.y);
    expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(0.02);
    const [cx, cz] = coarse.toLocal(r.x, r.y);
    expect(Math.hypot(cx - p.x, cz - p.z)).toBeGreaterThan(1);
  });
});
