import { describe, it, expect } from 'vitest';
import { applyPlaceFixes, PLACE_FIXES } from '../src/lib/placeFixes.js';

const props = [
  { kind: 'tree', x: 0, z: 0 }, { kind: 'tree', x: 1, z: 0 }, { kind: 'bench', x: 0.5, z: 0, rot: 0 },
];

describe('placeFixes', () => {
  it('haalt het dichtstbijzijnde object van die soort weg', () => {
    const { props: out, unmatched } = applyPlaceFixes(props, [{ kind: 'tree', at: [0.9, 0.1], remove: true }]);
    expect(out).toEqual([{ kind: 'tree', x: 0, z: 0 }, { kind: 'bench', x: 0.5, z: 0, rot: 0 }]);
    expect(unmatched).toEqual([]);
  });
  it('verplaatst, draait en zet velden; origineel blijft heel', () => {
    const { props: out } = applyPlaceFixes(props, [
      { kind: 'bench', at: [0, 0], move: [5, 6], rot: 1 },
      { kind: 'tree', at: [0, 0], set: { genus: 'tilia' } },
    ]);
    expect(out[2]).toEqual({ kind: 'bench', x: 5, z: 6, rot: 1 });
    expect(out[0].genus).toBe('tilia');
    expect(props[0].genus).toBeUndefined();
  });
  it('voegt toe en meldt regels zonder treffer', () => {
    const miss = { kind: 'bin', at: [0, 0], remove: true };
    const { props: out, unmatched } = applyPlaceFixes(props, [{ add: { kind: 'bin', x: 9, z: 9 } }, { kind: 'tree', at: [50, 0], remove: true }, miss]);
    expect(out.at(-1)).toEqual({ kind: 'bin', x: 9, z: 9 });
    expect(unmatched).toHaveLength(2);
  });
  it('tabel is geldig', () => {
    for (const f of PLACE_FIXES) expect(f.add || (f.kind && Array.isArray(f.at))).toBeTruthy();
  });
});
