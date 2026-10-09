import { describe, it, expect } from 'vitest';
import { angleDiff, bearingTo, matchImagesToFacade, unproject, streetFacade, isSightBlocked, pickBestImages } from '../src/lib/mapillaryMatch.js';
import { project } from '../src/lib/coords.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';

describe('angleDiff', () => {
  it('wraparound rond noord', () => {
    expect(angleDiff(350, 10)).toBe(20);
    expect(angleDiff(10, 350)).toBe(20);
    expect(angleDiff(0, 180)).toBe(180);
    expect(angleDiff(720, 5)).toBe(5);
    expect(angleDiff(-10, 10)).toBe(20);
  });
});

describe('bearingTo', () => {
  it('noord = -z, oost = +x', () => {
    expect(bearingTo([0, 0], [0, -10])).toBeCloseTo(0);
    expect(bearingTo([0, 0], [10, 0])).toBeCloseTo(90);
    expect(bearingTo([0, 0], [0, 10])).toBeCloseTo(180);
    expect(bearingTo([0, 0], [-10, 0])).toBeCloseTo(270);
  });
});

describe('matchImagesToFacade', () => {
  const mid = [0, 0];
  // camera 10 m ten zuiden van de gevel, kijkt naar noord (0 graden)
  const cam = (o) => ({ id: 'a', x: 0, z: 10, angle: 0, isPano: false, ...o });
  it('accepteert correcte richting en afstand', () => {
    const r = matchImagesToFacade(mid, [cam({})]);
    expect(r).toHaveLength(1);
    expect(r[0].dist).toBeCloseTo(10);
    expect(r[0].angleOff).toBeCloseTo(0);
  });
  it('wraparound: kijkrichting 350 bij peiling 10 is binnen 35', () => {
    // camera ten zuiden-zuidwesten zodat peiling ~10
    const x = -10 * Math.tan(10 * Math.PI / 180);
    const r = matchImagesToFacade(mid, [cam({ x, angle: 350 })]);
    expect(r).toHaveLength(1);
    expect(r[0].angleOff).toBeLessThan(35);
    expect(matchImagesToFacade(mid, [cam({ x, angle: 300 })])).toHaveLength(0);
  });
  it('wijst af op afstand te klein of te groot', () => {
    expect(matchImagesToFacade(mid, [cam({ z: 3 })])).toHaveLength(0);
    expect(matchImagesToFacade(mid, [cam({ z: 31 })])).toHaveLength(0);
    expect(matchImagesToFacade(mid, [cam({ z: 4 }), cam({ id: 'b', z: 30 })])).toHaveLength(2);
  });
  it('wijst af bij kijkrichting van de gevel af', () => {
    expect(matchImagesToFacade(mid, [cam({ angle: 180 })])).toHaveLength(0);
  });
  it('pano: alleen afstand telt', () => {
    const r = matchImagesToFacade(mid, [cam({ angle: 180, isPano: true }), cam({ id: 'far', z: 50, isPano: true })]);
    expect(r.map((i) => i.id)).toEqual(['a']);
    expect(r[0].angleOff).toBeNull();
  });
  it('sorteert op afstand en slaat beelden zonder hoek over', () => {
    const r = matchImagesToFacade(mid, [cam({ id: 'far', z: 20 }), cam({ id: 'near', z: 8 }), cam({ id: 'nan', angle: undefined })]);
    expect(r.map((i) => i.id)).toEqual(['near', 'far']);
  });
});

describe('unproject', () => {
  it('is inverse van project', () => {
    const p = project(53.2201, 6.5702);
    const q = unproject(p.x, p.z);
    expect(q.lat).toBeCloseTo(53.2201, 7);
    expect(q.lon).toBeCloseTo(6.5702, 7);
  });
});

describe('streetFacade', () => {
  it('kiest de rand aan de weg', () => {
    const idx = createRoadIndex([{ name: 'Teststraat', points: [[-50, 0], [50, 0]] }]);
    const fp = [[-5, 4], [5, 4], [5, 14], [-5, 14], [-5, 4]];
    const f = streetFacade(fp, idx);
    expect(f.mid).toEqual([0, 4]);
    expect(f.road).toBe('Teststraat');
    expect(streetFacade([[100, 100], [110, 100], [110, 110], [100, 110], [100, 100]], idx)).toBeNull();
  });
});

describe('zichtlijn en keuze', () => {
  const wall = [[-5, 4], [5, 4], [5, 6], [-5, 6], [-5, 4]]; // pand tussen camera (z=10) en gevel (z=0)
  it('blokkeert bij een tussenliggend pand, niet zonder', () => {
    expect(isSightBlocked([0, 10], [0, 0], [wall])).toBe(true);
    expect(isSightBlocked([0, 10], [0, 0], [])).toBe(false);
    expect(isSightBlocked([20, 10], [20, 0], [wall])).toBe(false);
  });
  it('camera binnen een ander pand telt als geblokkeerd', () => {
    expect(isSightBlocked([0, 5], [0, -10], [wall])).toBe(true);
  });
  it('pickBestImages laat geblokkeerde weg en neemt maximaal n', () => {
    const mk = (id, x, z) => ({ id, x, z, angle: 0, isPano: false, captured: 1.6e12 });
    const ms = matchImagesToFacade([0, 0], [mk('blocked', 0, 10), mk('a', 12, 6.5), mk('b', 14, 7), mk('c', 16, 8), mk('d', 18, 9)], { maxAngle: 90 });
    const r = pickBestImages(ms, [wall], 3, [0, 0]);
    expect(r).toHaveLength(3);
    expect(r.find((i) => i.id === 'blocked')).toBeUndefined();
  });
});
