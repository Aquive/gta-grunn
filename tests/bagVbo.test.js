import { describe, it, expect } from 'vitest';
import { vboCacheUsable, groupByPand, assignUse } from '../src/lib/bagVbo.js';

describe('vboCacheUsable', () => {
  const bbox = '1,2,3,4';
  it('alleen met done.json, gelijke bbox en volledig aantal', () => {
    expect(vboCacheUsable({ total: 3, bbox }, bbox, 3).ok).toBe(true);
    expect(vboCacheUsable(null, bbox, 3)).toMatchObject({ ok: false });
    expect(vboCacheUsable({ total: 3, bbox: '9,9,9,9' }, bbox, 3)).toMatchObject({ ok: false });
    expect(vboCacheUsable({ total: 5, bbox }, bbox, 3)).toMatchObject({ ok: false });
  });
});

describe('groupByPand / assignUse', () => {
  const sq = (x, z, s = 10) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];
  it('komma-lijst van panden, poi binnen footprint, afwezig gebruik → geen veld', () => {
    const byPand = groupByPand([['a', 'woonfunctie'], ['a,b', 'winkelfunctie'], ['c', 'woonfunctie']]);
    expect(byPand.get('b')).toEqual(['winkelfunctie']);
    const meta = [
      { id: 'a', footprint: sq(0, 0) },
      { id: 'c', footprint: sq(20, 0) },
      { id: 'd', footprint: sq(40, 0) },
      { id: 'e', footprint: sq(60, 0) },
    ];
    const counts = assignUse(meta, byPand, [[25, 5, 'horeca'], [100, 100, 'winkel']]);
    expect(meta.map((m) => m.use)).toEqual(['winkel', 'horeca', undefined, undefined]);
    expect(meta[2]).not.toHaveProperty('use');
    expect(counts).toEqual({ winkel: 1, horeca: 1 });
  });
});

describe('assignUse: openingstijden', () => {
  const sq = (x) => [[x, 0], [x + 10, 0], [x + 10, 10], [x, 10], [x, 0]];
  it('neemt de tijden van de poi mee die het gebruik bepaalt (horeca gaat voor winkel)', () => {
    const meta = [{ id: 'a', footprint: sq(0) }, { id: 'b', footprint: sq(20) }, { id: 'c', footprint: sq(40) }];
    assignUse(meta, new Map(), [[5, 5, 'winkel', 'Mo-Sa 09:00-18:00'], [6, 6, 'horeca', 'Mo-Su 17:00-22:00'], [25, 5, 'winkel', 'Tu-Sa 10:00-17:00'], [45, 5, 'winkel']]);
    expect(meta[0]).toMatchObject({ use: 'horeca', oh: 'Mo-Su 17:00-22:00' });
    expect(meta[1]).toMatchObject({ use: 'winkel', oh: 'Tu-Sa 10:00-17:00' });
    expect(meta[2].use).toBe('winkel');
    expect(typeof meta[2].oh).toBe('string'); // geen poi: standaardtijden van de soort
  });

  it('winkel/horeca zonder poi krijgen standaardtijden, wonen niet', () => {
    const meta = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: `p${i}`, footprint: [[0, 0], [1, 0], [1, 1], [0, 1]] }));
    const byPand = new Map(meta.map((m, i) => [m.id, [i < 4 ? 'winkelfunctie' : 'woonfunctie']]));
    assignUse(meta, byPand, []);
    expect(meta.slice(0, 4).every((m) => typeof m.oh === 'string')).toBe(true);
    expect(meta.slice(4).every((m) => m.oh === undefined)).toBe(true);
  });
});
