import { describe, it, expect } from 'vitest';
import { isGemeentelijkMonument, matchMonumentBuildings, monumentIdList } from '../src/lib/gemeentelijkeMonumenten.js';

const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];
const buildings = [{ id: 'A', footprint: sq(2, 2, 4) }, { id: 'B', footprint: sq(50, 50, 4) }, { id: 'C', footprint: sq(12, 2, 4), monument: { nr: 1 } }];

describe('gemeentelijke monumenten', () => {
  it('alleen G en GL zijn monument', () => {
    expect(isGemeentelijkMonument({ beschermingscode: 'G' })).toBe(true);
    expect(isGemeentelijkMonument({ beschermingscode: 'GL' })).toBe(true);
    for (const c of ['Y', 'B', 'B2', 'N', undefined]) expect(isGemeentelijkMonument({ beschermingscode: c })).toBe(false);
    expect(isGemeentelijkMonument(null)).toBe(false);
  });
  it('koppelt panden via zwaartepunt en sluit rijksmonumenten uit de lijst', () => {
    const m = matchMonumentBuildings([{ ring: sq(0, 0, 20), props: { beschermingscode: 'G' } }], buildings);
    expect([...m.keys()].sort()).toEqual(['A', 'C']);
    expect(monumentIdList(m, buildings)).toEqual(['A']);
  });
});

import { overlapFraction, linkGemeentelijkeMonumenten, monumentNaam } from '../src/lib/gemeentelijkeMonumenten.js';
import { monumentText } from '../src/lib/monumentSign.js';

describe('strenge koppeling', () => {
  const props = (n) => ({ beschermingscode: 'G', mon_objectnaam: n });
  it('overlapFraction: helft in de polygoon', () => {
    const f = overlapFraction(sq(0, 0, 10), sq(5, -5, 20));
    expect(f).toBeGreaterThan(0.4); expect(f).toBeLessThan(0.6);
  });
  it('pand dat maar voor een klein deel in een bouwblokbrede polygoon ligt, wordt niet gekoppeld', () => {
    const b = [{ id: 'A', footprint: sq(0, 0, 10) }];
    expect(matchMonumentBuildings([{ ring: sq(8, -50, 100), props: props('Straat 1') }], b).size).toBe(0);
    expect(matchMonumentBuildings([{ ring: sq(-1, -1, 12), props: props('Straat 1') }], b).size).toBe(1);
  });
  it('bijgebouwtjes, parken en gebiedspolygonen tellen niet', () => {
    const shed = [{ id: 'S', footprint: sq(2, 2, 3) }];
    expect(matchMonumentBuildings([{ ring: sq(0, 0, 20), props: props('Straat 1') }], shed).size).toBe(0);
    const b = [{ id: 'A', footprint: sq(2, 2, 6) }];
    expect(matchMonumentBuildings([{ ring: sq(0, 0, 20), props: props('Petrus Campersingel, omgeving') }], b).size).toBe(0);
    expect(matchMonumentBuildings([{ ring: sq(-100, -100, 300), props: props('Straat 1') }], b).size).toBe(0);
  });
  it('kiest bij twee polygonen de beste overlap', () => {
    const b = [{ id: 'A', footprint: sq(0, 0, 10) }];
    const m = matchMonumentBuildings([{ ring: sq(-1, -1, 7), props: props('slecht') }, { ring: sq(-1, -1, 13), props: props('goed') }], b);
    expect(m.get('A').mon_objectnaam).toBe('goed');
  });
  it('linkGemeentelijkeMonumenten zet {gemeentelijk, naam, stijl} en laat rijksmonumenten met rust', () => {
    const bs = [{ id: 'A', footprint: sq(0, 0, 5) }, { id: 'C', monument: { nr: 1, naam: 'Rijks' } }, { id: 'X' }];
    const n = linkGemeentelijkeMonumenten(bs, { ids: ['A', 'C'], info: { A: ['Herestraat 1', 'Eclecticisme'], C: ['x', ''] } });
    expect(n).toBe(1);
    expect(bs[0].monument).toEqual({ gemeentelijk: true, naam: 'Herestraat 1', stijl: 'Eclecticisme' });
    expect(bs[1].monument.nr).toBe(1);
    expect(bs[2].monument).toBeUndefined();
  });
  it('monumentNaam kort lange namen in; monumentText noemt gemeentelijk monument', () => {
    expect(monumentNaam({ mon_objectnaam: 'Lange naam, '.repeat(12) }).length).toBeLessThanOrEqual(71);
    expect(monumentText({ monument: { gemeentelijk: true, naam: 'Herestraat 1' }, bouwjaar: 1890 })).toBe('Gemeentelijk monument · Herestraat 1 · 1890 · bron: gemeente Groningen');
    expect(monumentText({ monument: { nr: 1, naam: 'Martinitoren' } })).toContain('Rijksmonument');
  });
});
