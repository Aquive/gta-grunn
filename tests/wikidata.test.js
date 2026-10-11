import { describe, it, expect } from 'vitest';
import { categoryOf, parseBase, mergeDetails, isRelevant, deriveItems, labelScore, shortName, mapLabelCandidates, pickLabels } from '../src/lib/wikidata.js';
import { linkItems, createLandmarkInfo, itemInfo, LANDMARK_QIDS } from '../src/lib/landmarkInfo.js';

const row = (q, nl, type, sl = 3, coord = 'Point(6.5665 53.2194)') => ({
  item: { value: `http://www.wikidata.org/entity/${q}` }, coord: { value: coord }, nl: { value: nl },
  type: { value: `http://www.wikidata.org/entity/${type}` }, sl: { value: String(sl) },
});
const sq = (x, z, r = 10) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r], [x - r, z - r]];

describe('wikidata filter', () => {
  it('categoriseert op P31 en sluit straten uit', () => {
    expect(categoryOf(['Q16970'])).toBe('kerk');
    expect(categoryOf(['Q79007'])).toBeNull();
    expect(categoryOf([])).toBeNull();
  });
  it('parseBase voegt meerdere P31-rijen samen', () => {
    const m = parseBase([row('Q1', 'A', 'Q16970'), row('Q1', 'A', 'Q41176')]);
    expect(m.get('Q1').types).toEqual(['Q16970', 'Q41176']);
  });
  it('mergeDetails dedupliceert architecten en leest jaar/afbeelding', () => {
    const m = parseBase([row('Q1', 'A', 'Q16970')]);
    mergeDetails(m, [{ item: { value: 'x/Q1' }, incy: { value: '1482-01-01T00:00:00Z' }, archs: { value: 'Cuypers; cuypers' }, rijks: { value: '123' }, img: { value: 'http://commons.wikimedia.org/wiki/Special:FilePath/A%20b.jpg' } }]);
    expect(m.get('Q1')).toMatchObject({ inception: 1482, architects: ['Cuypers'], rijksnr: '123', image: 'A b.jpg' });
  });
  it('gewone huizen alleen met rijksnummer plus feiten of veel sitelinks', () => {
    expect(isRelevant({ nl: 'Steentilstraat 2', types: ['Q41176'], sl: 2 })).toBe(false);
    expect(isRelevant({ nl: 'Steentilstraat 2', types: ['Q41176'], sl: 2, rijksnr: '1', inception: 1931 })).toBe(true);
    expect(isRelevant({ nl: 'Kerk', types: ['Q16970'], sl: 1 })).toBe(true);
  });
  it('deriveItems projecteert en filtert op het speelgebied', () => {
    const raw = [{ q: 'Q1', nl: 'Kerk', types: ['Q16970'], sl: 5, lon: 6.5665, lat: 53.2194 }];
    expect(deriveItems(raw)[0]).toMatchObject({ q: 'Q1', c: 'kerk', x: 0, z: 0 });
    expect(deriveItems(raw, sq(500, 500, 10))).toHaveLength(0);
  });
});

describe('kaartlabels', () => {
  it('shortName kapt haakjes en lengte af', () => {
    expect(shortName('Sint-Jozefkerk (Groningen)')).toBe('Sint-Jozefkerk');
    expect(shortName('station Groningen')).toBe('Station Groningen');
    expect(shortName('x'.repeat(40)).length).toBe(26);
  });
  it('gewone huizen krijgen geen kaartlabel', () => {
    expect(labelScore({ c: 'huis', s: 20 })).toBeNull();
    expect(labelScore({ c: 'kerk', s: 3 })).toBeGreaterThan(labelScore({ c: 'brug', s: 3 }));
  });
  it('handmatige labels gaan voor (naam en nabijheid)', () => {
    const items = [{ n: 'Martinitoren', c: 'toren', s: 14, x: 0, z: 0 }, { n: 'Andere kerk', c: 'kerk', s: 5, x: 10, z: 10 }, { n: 'Verre kerk', c: 'kerk', s: 5, x: 500, z: 0 }];
    const out = mapLabelCandidates(items, [{ label: 'Martini', x: 0, z: 0 }]);
    expect(out.map((o) => o.label)).toEqual(['Verre kerk']);
  });
  it('pickLabels past dichtheid aan op zoom', () => {
    const c = [{ x: 0, z: 0, score: 40 }, { x: 10, z: 0, score: 20 }, { x: 300, z: 0, score: 10 }];
    expect(pickLabels(c, 0.2)).toHaveLength(1);          // uitgezoomd: alleen score >= 30
    expect(pickLabels(c, 1)).toHaveLength(2);            // 10 m uit elkaar = botsing, derde mag (score 10 >= 8)
    expect(pickLabels(c, 20)).toHaveLength(3);
  });
});

describe('koppeling aan panden', () => {
  const items = [
    { q: 'Q10', n: 'Toren', c: 'toren', s: 14, x: 500, z: 500 },
    { q: 'Q11', n: 'Rijkshuis', c: 'gebouw', s: 3, x: 900, z: 900, r: '555', y: 1700 },
    { q: 'Q12', n: 'Kerkje', c: 'kerk', s: 3, x: 0, z: 0 },
    { q: 'Q13', n: 'Beeld', c: 'beeld', s: 3, x: 200, z: 200 },
  ];
  const buildings = [
    { id: 'a', landmark: 'martinitoren', footprint: sq(0, 100) },
    { id: 'b', footprint: sq(100, 100), monument: { nr: 555 } },
    { id: 'c', footprint: sq(0, 0) },
    { id: 'd', footprint: sq(300, 300), monument: { nr: 9, naam: 'Damsterdiep 17' } },
  ];
  it('landmark via QID, rijksnummer, positie', () => {
    const its = [{ ...items[0], q: LANDMARK_QIDS.martinitoren }, ...items.slice(1)];
    const { linked, loose } = linkItems(buildings, its);
    expect(linked.get('a').how).toBe('landmark');
    expect(linked.get('b').how).toBe('rijksmonument');
    expect(linked.get('c').how).toBe('positie');
    expect(loose.map((i) => i.q)).toEqual(['Q13']);
  });
  it('API: infoForBuilding, infoAt en terugval op monumentregister', () => {
    const api = createLandmarkInfo({ buildings }, { items });
    expect(api.infoForBuilding(buildings[2])).toMatchObject({ titel: 'Kerkje', bron: 'Wikidata', licentie: expect.stringContaining('CC0') });
    expect(api.infoForBuilding(buildings[3])).toMatchObject({ titel: 'Damsterdiep 17', bron: expect.stringContaining('Rijksmonumenten') });
    expect(api.infoAt(205, 195).titel).toBe('Beeld');
    expect(api.infoAt(-900, -900)).toBeNull();
    expect(api.infoForBuilding({ id: 'zzz', footprint: sq(0, 0) })).toBeNull();
  });
  it('itemInfo maakt Commons- en Wikipedia-links', () => {
    const i = itemInfo({ n: 'X', c: 'kerk', q: 'Q1', i: 'A b.jpg', w: 'Sint Jozef' });
    expect(i.afbeelding).toContain('Special:FilePath/A_b.jpg');
    expect(i.wikipedia).toBe('https://nl.wikipedia.org/wiki/Sint_Jozef');
  });
});

describe('snap en labels', () => {
  const sqb = (id, x, z, r, extra = {}) => ({ id, footprint: sq(x, z, r), ...extra });
  it('snapt een item met naast-het-pand-coördinaat op een pand met overeenkomende naam binnen 60 m', () => {
    const items = [{ q: 'Q1', n: 'Harmonie Groningen', c: 'gebouw', s: 3, x: 0, z: 0 }];
    const b = [sqb('far', 200, 0, 10, { name: 'Harmonie' }), sqb('near', 40, 0, 6, { name: 'De Harmonie' })];
    expect(linkItems(b, items).linked.get('near').how).toBe('snap');
    expect(linkItems([sqb('far', 200, 0, 10, { name: 'Harmonie' })], items).linked.size).toBe(0);
  });
  it('snapt een kerk zonder naam op het dichtstbijzijnde grote pand, niet op een schuurtje', () => {
    const items = [{ q: 'Q2', n: 'Broerkerk', c: 'kerk', s: 3, x: 0, z: 0 }];
    const b = [sqb('shed', 12, 0, 3), sqb('big', 30, 0, 12)];
    expect(linkItems(b, items).linked.get('big').how).toBe('snap');
  });
  it('snapt niet op een groot pand als een even groot buurpand er vlak naast ligt', () => {
    const items = [{ q: 'Q4', n: 'Kerkje', c: 'kerk', s: 3, x: 0, z: 0 }];
    expect(linkItems([sqb('a', 25, 0, 12), sqb('b', 0, 30, 12)], items).linked.size).toBe(0);
    expect(linkItems([sqb('a', 25, 0, 12), sqb('b', 0, 30, 6)], items).linked.get('a').how).toBe('snap');
  });
  it('forceert handmatige items door het filter', () => {
    const it = { q: 'Q3', nl: 'Academiegebouw', sl: 2, lat: 53.2191, lon: 6.5628, types: ['Q19844914'], force: true };
    expect(deriveItems([it])[0]).toMatchObject({ q: 'Q3', c: 'gebouw' });
    expect(deriveItems([{ ...it, force: false }])).toHaveLength(0);
  });
  it('pickLabels laat lange labels elkaar niet overlappen', () => {
    const c = [{ x: 0, z: 0, score: 40, label: 'Noordelijk Scheepvaartmuseum' }, { x: 60, z: 3, score: 30, label: 'Der Aa-kerk' }, { x: 60, z: 60, score: 20, label: 'Ver weg' }];
    expect(pickLabels(c, 1, { charPx: 6.2 }).map((m) => m.label)).toEqual(['Noordelijk Scheepvaartmuseum', 'Ver weg']);
    expect(pickLabels([c[0], { ...c[1], x: 200 }], 1, { charPx: 6.2 })).toHaveLength(2);
  });
});
