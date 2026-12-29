import { describe, it, expect } from 'vitest';
import {
  spiegelMode, cellAngle, largestSheet, speck, sunkInMirror, flatOnGround, mirrorHolds, probeFace, probeWeight, probeIdle,
} from '../src/lib/spiegel.js';

const cell = (x0, z0, x1, z1, y = 0) => [x0, y - 0.05, z0, x1, y + 0.05, z1];
const all = () => true;

describe('spiegelMode', () => {
  it('alleen ?spiegel=2 zet het aan', () => {
    expect(spiegelMode('?spiegel=2')).toBe(2);
    expect(spiegelMode('?x=1&spiegel=2&y=3')).toBe(2);
    expect(spiegelMode('')).toBe(0);
    expect(spiegelMode('?spiegel=1')).toBe(0);
  });
});

describe('cellAngle', () => {
  it('nabije cel vult meer dan verre, oog onder water = 0', () => {
    const near = cellAngle(cell(0, 0, 20, 20), 10, 2, -5), far = cellAngle(cell(0, 200, 20, 220), 10, 2, -5);
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
    expect(cellAngle(cell(0, 0, 20, 20), 10, -1, -5)).toBe(0);
  });
});

describe('largestSheet', () => {
  it('kiest het peil met de grootste hoek, niet het dichtstbijzijnde', () => {
    // kleine sloot dichtbij op 0,5 m, groot meer verder weg op -0,4 m
    const cells = [cell(0, 3, 2, 5, 0.5)];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) cells.push(cell(-60 + i * 20, 15 + j * 20, -40 + i * 20, 35 + j * 20, -0.4));
    const s = largestSheet(cells, all, 0, 2, 0);
    expect(s.y).toBeCloseTo(-0.4, 5);
    expect(s.shore).toBeGreaterThan(60);
  });
  it('blijft bij het huidige vlak tenzij het andere CALM× groter is', () => {
    const a = [cell(0, 5, 20, 25, 0)], b = [cell(0, -25, 21, -5, 1)];
    const both = [...a, ...b];
    const sa = largestSheet(both, all, 10, 3, 0, 0), sb = largestSheet(both, all, 10, 3, 0, 1);
    expect(sa.y).toBeCloseTo(0, 5);
    expect(sb.y).toBeCloseTo(1, 5);
  });
  it('null zonder zichtbaar water', () => {
    expect(largestSheet([cell(0, 0, 10, 10)], () => false, 0, 2, 0)).toBeNull();
    expect(largestSheet([], all, 0, 2, 0)).toBeNull();
  });
});

describe('speck / sunk / flat', () => {
  it('speck: kleine verre dingen weg, grote blijven', () => {
    expect(speck(0.5, 100, 300)).toBe(true);
    expect(speck(10, 100, 300)).toBe(false);
    expect(speck(5, 3, 300)).toBe(false); // oog binnen de bol
  });
  it('sunk: laag ding ver achter de oever valt weg, hoge toren niet', () => {
    // oog 2 m boven water, verste oever 30 m: een auto (1,5 m) op 200 m blijft onder de oever
    expect(sunkInMirror([200, 0, -1, 204, 1.5, 1], 0, 2, 0, 0, 30)).toBe(true);
    expect(sunkInMirror([200, 0, -1, 204, 90, 1], 0, 2, 0, 0, 30)).toBe(false);
    expect(sunkInMirror([10, 0, -1, 14, 1.5, 1], 0, 2, 0, 0, 30)).toBe(false);
  });
  it('flatOnGround: dunne laag op straatniveau', () => {
    expect(flatOnGround([0, 0.9, 0, 50, 1.1, 50], 0)).toBe(true);
    expect(flatOnGround([0, 0, 0, 50, 12, 50], 0)).toBe(false);
    expect(flatOnGround([0, 30, 0, 50, 30.1, 50], 0)).toBe(false); // plat dak hoog boven het water
  });
});

describe('mirrorHolds / probeFace / probeWeight', () => {
  it('oud beeld houdt één frame bij een rustige camera', () => {
    expect(mirrorHolds(1, 0.1, 1, 2)).toBe(true);
    expect(mirrorHolds(2, 0.1, 1, 2)).toBe(false);
    expect(mirrorHolds(1, 2, 1, 2)).toBe(false);
    expect(mirrorHolds(1, 0.1, 0.99, 2)).toBe(false);
  });
  it('probeFace draait door de 6 vlakken en wijkt voor de waterspiegel', () => {
    const faces = []; let last = -1e9, done = 0;
    for (let f = 0; f < 24; f++) {
      const face = probeFace(f, last, done, 2, f % 2 === 0); // water in de even frames
      if (face >= 0) { faces.push([f, face]); last = f; done++; }
    }
    expect(faces.map((x) => x[1]).slice(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 0]);
    expect(faces.every(([f]) => f % 2 === 1)).toBe(true);
    expect(probeFace(10, 9, 3, 2, false)).toBe(-1);
  });
  it('probeIdle: stilstaan = geen nieuwe ronde, tot hij te oud is', () => {
    expect(probeIdle(0.2, 30)).toBe(true);
    expect(probeIdle(3, 30)).toBe(false);
    expect(probeIdle(0.2, 500)).toBe(false);
  });
  it('probeWeight loopt glad van 1 naar 0', () => {
    expect(probeWeight(0)).toBe(1);
    expect(probeWeight(100)).toBe(0);
    expect(probeWeight(40)).toBeGreaterThan(0);
    expect(probeWeight(40)).toBeLessThan(1);
  });
});
