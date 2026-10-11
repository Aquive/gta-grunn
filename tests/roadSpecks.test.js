import { describe, it, expect } from 'vitest';
import { absorbRoadSpecks } from '../src/lib/roadSpecks.js';

const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s]];
const road = (cls = 'asfalt') => ({ cls, fn: '', surf: '', rings: [sq(-20, -20, 40)] });

describe('absorbRoadSpecks', () => {
  it('klein stoepvlakje midden in asfalt wordt asfalt', () => {
    const speck = { cls: 'trottoir', fn: 'voetpad', surf: 'tegels', rings: [sq(0, 0, 2)] };
    expect(absorbRoadSpecks([road(), speck])).toBe(1);
    expect(speck.cls).toBe('asfalt');
  });
  it('verkeerseiland en groter vlak blijven', () => {
    const island = { cls: 'verhard', fn: 'verkeerseiland', surf: '', rings: [sq(0, 0, 2)] };
    const big = { cls: 'trottoir', fn: 'voetpad', surf: '', rings: [sq(5, 5, 4)] };
    expect(absorbRoadSpecks([road(), island, big])).toBe(0);
    expect(island.cls).toBe('verhard'); expect(big.cls).toBe('trottoir');
  });
  it('vlakje aan een stoep (niet rondom asfalt) blijft', () => {
    const pave = { cls: 'trottoir', fn: 'voetpad', surf: '', rings: [sq(30, -20, 10)] };
    const speck = { cls: 'trottoir', fn: 'voetpad', surf: '', rings: [sq(19.2, 0, 0.8)] }; // grenst aan de stoep
    expect(absorbRoadSpecks([road(), pave, speck])).toBe(0);
  });
});
