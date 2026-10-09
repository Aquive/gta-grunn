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
