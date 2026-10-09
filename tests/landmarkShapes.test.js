import { describe, it, expect } from 'vitest';
import {
  principalFrame, toLocal, toWorld, clipRingX, bays, packAtlas, MARTINI_TIERS, MARTINI_HEIGHT,
} from '../src/lib/landmarkShapes.js';

const rect = (cx, cz, L, W, th) => {
  const c = Math.cos(th), s = Math.sin(th);
  const pts = [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]]
    .map(([u, v]) => [cx + u * c - v * s, cz + u * s + v * c]);
  return [...pts, pts[0]];
};

describe('principalFrame', () => {
  it('vindt hoek, midden en maten van een gedraaide rechthoek', () => {
    const f = principalFrame(rect(10, -5, 38, 30, 0.4));
    expect(f.cx).toBeCloseTo(10, 6);
    expect(f.cz).toBeCloseTo(-5, 6);
    expect(f.length).toBeCloseTo(38, 6);
    expect(f.width).toBeCloseTo(30, 6);
    expect(Math.cos(f.theta - 0.4)).toBeCloseTo(1, 6);
  });
  it('is robuust voor een kartelrand van korte zijden (BAG-footprint)', () => {
    // rechthoek 30 x 20 onder 0,3 rad met een tandje van 0,4 m om de 2 m langs de lange zijden
    const th = 0.3, c = Math.cos(th), s = Math.sin(th);
    const local = [];
    for (let u = -15; u < 15; u += 2) local.push([u, -10], [u + 1, -10], [u + 1, -10.4], [u + 2, -10.4]);
    local.push([15, 10], [-15, 10]);
    const ring = [...local, local[0]].map(([u, v]) => [u * c - v * s, u * s + v * c]);
    const f = principalFrame(ring);
    expect(Math.abs(Math.sin(f.theta - th))).toBeLessThan(1e-6);
    expect(f.length).toBeCloseTo(30, 1);
  });
  it('lengteas is de langste afmeting', () => {
    const f = principalFrame(rect(0, 0, 10, 40, 0));
    expect(f.length).toBeCloseTo(40, 6);
    expect(f.width).toBeCloseTo(10, 6);
  });
  it('toLocal en toWorld zijn elkaars inverse', () => {
    const f = principalFrame(rect(3, 4, 20, 8, 1.1));
    const [x, z] = toWorld(f, ...toLocal(f, 7, -2));
    expect(x).toBeCloseTo(7, 9);
    expect(z).toBeCloseTo(-2, 9);
  });
});

describe('clipRingX', () => {
  const sq = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  it('knipt een ring op x = x0 (boven en onder)', () => {
    const above = clipRingX(sq, 4, true), below = clipRingX(sq, 4, false);
    expect(Math.min(...above.map((p) => p[0]))).toBeCloseTo(4);
    expect(Math.max(...below.map((p) => p[0]))).toBeCloseTo(4);
    expect(above[0]).toEqual(above[above.length - 1]); // gesloten
  });
  it('geeft een lege ring als alles wegvalt', () => {
    expect(clipRingX(sq, 12, true)).toEqual([]);
  });
});

describe('bays', () => {
  it('verdeelt een lengte in gelijke traveeën dicht bij de doelbreedte', () => {
    expect(bays(38.3, 3.8)).toEqual({ n: 10, w: 3.83 });
    expect(bays(1, 6).n).toBe(1);
  });
});

describe('packAtlas', () => {
  it('plaatst cellen zonder overlap binnen de breedte', () => {
    const cells = [{ id: 'a', w: 300, h: 200 }, { id: 'b', w: 500, h: 100 }, { id: 'c', w: 400, h: 300 }, { id: 'd', w: 100, h: 50 }];
    const { rects, height } = packAtlas(cells, 1024, 4);
    const list = Object.values(rects);
    expect(list).toHaveLength(4);
    for (const r of list) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(1024);
      expect(r.y + r.h).toBeLessThanOrEqual(height);
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      expect(overlap).toBe(false);
    }
    expect(height & (height - 1)).toBe(0); // macht van 2
  });
  it('weigert een cel breder dan de atlas', () => {
    expect(() => packAtlas([{ id: 'x', w: 2000, h: 10 }], 1024, 2)).toThrow();
  });
});

describe('Martinitoren-profiel', () => {
  it('zes geledingen, aaneengesloten, afnemende breedte, totaal 97 m', () => {
    expect(MARTINI_TIERS).toHaveLength(6);
    for (let i = 1; i < MARTINI_TIERS.length; i++) {
      expect(MARTINI_TIERS[i].y0).toBeCloseTo(MARTINI_TIERS[i - 1].y1, 6);
      expect(MARTINI_TIERS[i].w).toBeLessThan(MARTINI_TIERS[i - 1].w);
    }
    expect(MARTINI_TIERS[0].y0).toBe(0);
    expect(MARTINI_HEIGHT).toBeCloseTo(97, 0);
    expect(MARTINI_TIERS.slice(0, 3).every((t) => t.mat === 'brick')).toBe(true);
    expect(MARTINI_TIERS.slice(3).every((t) => t.mat === 'stone')).toBe(true);
  });
});
