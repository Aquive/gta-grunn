import { describe, it, expect } from 'vitest';
import { treePits, matchTreesToPits, snapTreesToPits } from '../src/lib/treePits.js';

const sq = (cx, cz, h) => [[cx - h, cz - h], [cx + h, cz - h], [cx + h, cz + h], [cx - h, cz + h]];
const pit = (cx, cz, h = 0.7, extra = {}) => ({ cls: 'halfverhard', surf: 'onverhard', fn: '', rings: [sq(cx, cz, h)], ...extra });

describe('treePits', () => {
  it('neemt kleine compacte onverharde vlakjes, geen grote/lange/andere klassen', () => {
    const ground = [
      pit(10, 10), pit(20, 20, 5), // te groot
      { ...pit(30, 30), cls: 'gras' }, { ...pit(40, 40), surf: 'gras' },
      { cls: 'halfverhard', surf: 'onverhard', rings: [[[0, 0], [3, 0], [3, 0.5], [0, 0.5]]] }, // strook
      { ...pit(50, 50), rings: [sq(50, 50, 0.7), sq(50, 50, 0.2)] }, // met gat
    ];
    const p = treePits(ground);
    expect(p).toHaveLength(1);
    expect(p[0].x).toBeCloseTo(10); expect(p[0].z).toBeCloseTo(10);
  });
});

describe('snapTreesToPits', () => {
  it('zet een boom op het spiegelmidden en behoudt de eigenschappen', () => {
    const [t] = snapTreesToPits([{ kind: 'tree', x: 11.5, z: 10.2, species: 'x' }], [pit(10, 10)]);
    expect(t).toMatchObject({ kind: 'tree', x: 10, z: 10, species: 'x' });
  });
  it('laat bomen buiten 3 m ongemoeid', () => {
    const trees = [{ kind: 'tree', x: 14, z: 10 }];
    expect(snapTreesToPits(trees, [pit(10, 10)])[0]).toBe(trees[0]);
  });
  it('koppelt één-op-één: twee bomen bij één spiegel, de verste blijft staan', () => {
    const a = { kind: 'tree', x: 10.5, z: 10 }, b = { kind: 'tree', x: 12, z: 10 };
    const out = snapTreesToPits([a, b], [pit(10, 10)]);
    expect(out[0].x).toBe(10); expect(out[1]).toBe(b);
  });
  it('zonder grond blijft de lijst gelijk', () => {
    const trees = [{ kind: 'tree', x: 1, z: 1 }];
    expect(snapTreesToPits(trees, undefined)).toBe(trees);
  });
  it('matchTreesToPits kiest de dichtstbijzijnde spiegel', () => {
    const pits = treePits([pit(0, 0), pit(2.5, 0)]);
    const m = matchTreesToPits([{ x: 2, z: 0 }], pits);
    expect(m[0].pit.x).toBeCloseTo(2.5);
  });
});
