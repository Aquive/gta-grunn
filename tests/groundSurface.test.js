import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  materialFor, touchesAsphalt, yardCentre, allowedPair, plainFill, layerOf, SURFACE_MATERIALS, applyGroundProfiles, isRaised, createRoadCrossing, betweenCarriageways, fillStripItems, markable, kerbCarriage, kerbSide, roleOf,
} from '../src/lib/groundSurface.js';
import { STREET_PROFILES, profileFor } from '../src/lib/streetProfiles.js';
import { createGroundIndex, uncoveredRuns, coveredFraction, groundKerbs } from '../src/lib/groundCover.js';
import { decodeGround } from '../src/lib/bgt.js';
import { applyPaving, paintBaksteen, paintTegel, BAKSTEEN, BAKSTEEN_MEAN, baksteenCell, hexToRgb } from '../src/lib/paving.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

describe('klasse → materiaal (vaste set)', () => {
  it('elk materiaal komt uit de vaste set', () => {
    const classes = ['asfalt', 'rijklinker', 'fietspad', 'fietsklinker', 'trottoir', 'voetgangers', 'parkeren', 'verhard'];
    const surfs = ['asfalt', 'gebakken klinkers', 'betonstraatstenen', 'tegels', 'sierbestrating', 'open verharding', 'beton element', ''];
    for (const cls of classes) for (const surf of surfs) for (const centre of [true, false]) {
      const m = materialFor(cls, { surf, centre });
      expect(m === null || m in SURFACE_MATERIALS, `${cls}/${surf}`).toBe(true);
    }
  });
  it('rijbaan: asfalt blijft asfalt, klinkers roodbruin, betonstenen grijs; kinderkopjes alleen bij echte keien', () => {
    expect(materialFor('asfalt', { surf: 'asfalt' })).toBe('asfalt');
    expect(materialFor('rijklinker', { surf: 'gebakken klinkers' })).toBe('rijklinker');
    expect(materialFor('rijklinker', { surf: 'betonstraatstenen' })).toBe('betonsteen');
    expect(materialFor('rijklinker', { surf: 'gebakken klinkers', cobble: true })).toBe('kinderkopjes');
    expect(materialFor('asfalt', { surf: 'asfalt', cobble: true })).toBe('asfalt');
    for (const cls of ['trottoir', 'verhard', 'fietspad']) for (const surf of ['gebakken klinkers', 'tegels']) {
      expect(materialFor(cls, { surf, cobble: true })).not.toBe('kinderkopjes');
    }
  });
  it('stoep: binnenstad altijd baksteen, daarbuiten tegels/betonstenen/baksteen volgens BGT', () => {
    for (const surf of ['tegels', 'betonstraatstenen', 'gebakken klinkers', 'sierbestrating']) expect(materialFor('trottoir', { surf, centre: true })).toBe('baksteen');
    expect(materialFor('trottoir', { surf: 'tegels' })).toBe('tegel');
    expect(materialFor('trottoir', { surf: 'betonstraatstenen' })).toBe('betonsteen');
    expect(materialFor('trottoir', { surf: 'gebakken klinkers' })).toBe('baksteen');
    expect(materialFor('trottoir', { surf: 'asfalt' })).toBe('asfalt');
  });
  it('fietspad rood als vrijliggend fietspad, winkelstraat geel, groen/water/kade geen materiaal', () => {
    expect(materialFor('fietspad', { surf: 'asfalt' })).toBe('fietspad');
    expect(materialFor('fietsklinker', { surf: 'gebakken klinkers' })).toBe('fietsklinker');
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', shop: true, centre: true })).toBe('winkel');
    for (const cls of ['gras', 'water', 'kade']) for (const centre of [true, false]) expect(materialFor(cls, { surf: '', centre })).toBeNull();
  });
  it('binnenstad: één stoepmateriaal (baksteen) voor stoep, voetgangers, verhard, erf en halfverharding', () => {
    const surfs = ['tegels', 'betonstraatstenen', 'gebakken klinkers', 'sierbestrating', 'asfalt', 'open verharding', 'cementbeton', ''];
    for (const cls of ['trottoir', 'voetgangers', 'verhard', 'erf', 'halfverhard']) for (const surf of surfs) {
      expect(materialFor(cls, { surf, centre: true }), `${cls}/${surf}`).toBe('baksteen');
    }
  });
  it('binnenstad: rijbaan alleen asfalt of klinker, fietspad rood; geen betonstenen, tegels of losse kinderkopjes', () => {
    const surfs = ['asfalt', 'gebakken klinkers', 'betonstraatstenen', 'tegels', 'beton element', 'cementbeton', 'open verharding', ''];
    for (const cls of ['asfalt', 'rijklinker', 'parkeren']) for (const surf of surfs) for (const cobble of [false, true]) {
      expect(['asfalt', 'rijklinker'], `${cls}/${surf}`).toContain(materialFor(cls, { surf, centre: true, cobble }));
    }
    for (const surf of surfs) expect(['fietspad', 'fietsklinker']).toContain(materialFor('fietspad', { surf, centre: true }));
    expect(materialFor('fietsklinker', { surf: 'gebakken klinkers', centre: true })).toBe('fietsklinker');
  });
  it('binnenstad: uitzonderingen alleen via het straatprofiel (Grote Markt visgraat, Vismarkt kinderkopjes, winkelstraten)', () => {
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: profileFor('Grote Markt') })).toBe('visgraat');
    expect(materialFor('voetgangers', { surf: 'sierbestrating', centre: true, profile: profileFor('Vismarkt') })).toBe('kinderkopjesWaaier');
    expect(materialFor('voetgangers', { surf: 'sierbestrating', centre: true, profile: profileFor('Folkingestraat') })).toBe('klinkerZand');
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', centre: false, profile: profileFor('Haddingestraat') })).toBe('betonDonker');
    expect(materialFor('voetgangers', { surf: 'sierbestrating', centre: true, shop: true })).toBe('winkel');
    // visgraat komt nergens anders vandaan dan het profiel
    for (const cls of ['asfalt', 'rijklinker', 'trottoir', 'voetgangers', 'verhard', 'parkeren', 'erf', 'halfverhard']) {
      for (const centre of [true, false]) for (const shop of [true, false]) expect(materialFor(cls, { surf: 'sierbestrating', centre, shop })).not.toBe('visgraat');
    }
  });
  it('buiten de diepenring: erf als betontegels, halfverharding als grind (altijd een textuur)', () => {
    expect(materialFor('erf', { surf: '' })).toBe('tegel');
    expect(materialFor('halfverhard', { surf: 'zand' })).toBe('grind');
    expect(materialFor('rijklinker', { surf: 'betonstraatstenen' })).toBe('betonsteen');
  });
  it('elk materiaal heeft een textuur (geen effen vlakken), tegels/betonstenen inbegrepen', async () => {
    const { PAVE_KIND } = await import('../src/groundPaving.js');
    for (const [k, m] of Object.entries(SURFACE_MATERIALS)) {
      expect(m.pave, k).toBeTruthy();
      if (PAVE_KIND) expect(PAVE_KIND[m.pave], k).toBeTypeOf('number');
    }
  });
  it('hooguit twee bestratingsmaterialen per straat (allowedPair)', () => {
    const p = allowedPair([
      { group: 'stoep', mat: 'tegel', area: 100 }, { group: 'rijbaan', mat: 'asfalt', area: 200 }, { group: 'rijbaan', mat: 'betonsteen', area: 50 },
    ]);
    expect([...p.set].sort()).toEqual(['asfalt', 'tegel']);
    expect(p.rijbaan).toBe('asfalt');
    const q = allowedPair([{ group: 'stoep', mat: 'asfalt', area: 10 }, { group: 'rijbaan', mat: 'asfalt', area: 200 }, { group: 'rijbaan', mat: 'rijklinker', area: 30 }, { group: 'stoep', mat: 'tegel', area: 5 }]);
    expect([...q.set].sort()).toEqual(['asfalt', 'rijklinker']);
  });
  it('lagen volgen de stapel: rijbaan ROAD, fietspad CYCLE, stoep PED, rest GREEN', () => {
    expect(layerOf('asfalt')).toBe('ROAD'); expect(layerOf('parkeren')).toBe('ROAD');
    expect(layerOf('fietspad')).toBe('CYCLE'); expect(layerOf('trottoir')).toBe('PED');
    expect(layerOf('gras')).toBe('GREEN');
    expect(roleOf('verhard')).toBe(roleOf('trottoir'));
  });
});

describe('overridetabel per straat', () => {
  it('bevat de afgesproken straten met geldige materialen', () => {
    for (const n of ['Oosterstraat', 'Brugstraat', 'Herestraat', 'Folkingestraat', 'Zwanestraat', 'Vismarkt', 'Grote Markt']) expect(profileFor(n), n).toBeTruthy();
    for (const p of Object.values(STREET_PROFILES)) for (const k of ['rijbaan', 'stoep', 'fietspad']) if (p[k]) expect(p[k] in SURFACE_MATERIALS).toBe(true);
    expect(profileFor('Onbekendestraat')).toBeNull();
    expect(profileFor('toString')).toBeNull();
  });
  it('Gelkingestraat: stoep klinkerOker, rijbaan volgens de BGT', () => {
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', profile: profileFor('Gelkingestraat') })).toBe('klinkerOker');
    expect(materialFor('asfalt', { surf: 'asfalt', profile: profileFor('Gelkingestraat') })).toBe('asfalt');
  });
  it('profiel wint van de BGT', () => {
    expect(materialFor('rijklinker', { surf: 'gebakken klinkers', profile: profileFor('Oosterstraat') })).toBe('asfalt'); // rijbaan-override
    expect(materialFor('asfalt', { surf: 'asfalt', profile: profileFor('Oosterstraat') })).toBe('asfalt');
    expect(materialFor('trottoir', { surf: 'tegels', profile: profileFor('Oosterstraat') })).toBe('klinkerOker');
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', profile: profileFor('Herestraat') })).toBe('winkel');
    expect(materialFor('asfalt', { surf: 'asfalt', profile: profileFor('Herestraat') })).toBe('asfalt'); // busstuk blijft asfalt
    expect(materialFor('rijklinker', { surf: 'gebakken klinkers', profile: profileFor('Grote Markt') })).toBe('visgraat');
    expect(materialFor('trottoir', { surf: 'open verharding', profile: profileFor('Vismarkt') })).toBe('kinderkopjesWaaier');
  });
});

describe('dekking en knippen', () => {
  const items = [{ cls: 'asfalt', rings: [rect(0, 0, 10, 4)] }, { cls: 'trottoir', rings: [rect(0, 4, 10, 7)] },
    { cls: 'gras', rings: [rect(20, 0, 30, 10), rect(24, 4, 26, 6)] }];
  const index = createGroundIndex(items);
  it('index vindt het vlak en respecteert gaten', () => {
    expect(index.at(5, 2)).toBe(items[0]);
    expect(index.at(5, 5)).toBe(items[1]);
    expect(index.at(21, 1)).toBe(items[2]);
    expect(index.at(25, 5)).toBeNull();
    expect(index.covered(15, 2)).toBe(false);
  });
  it('uncoveredRuns: alleen de stukken zonder BGT, met wat overlap', () => {
    expect(uncoveredRuns([[1, 2], [9, 2]], index.covered)).toEqual([]);
    const all = [[40, 2], [50, 2]];
    expect(uncoveredRuns(all, index.covered)[0]).toBe(all);
    const runs = uncoveredRuns([[0, 2], [20, 2]], index.covered, { step: 1, pad: 0.5 });
    expect(runs.length).toBe(1);
    expect(runs[0][0][0]).toBeGreaterThan(9);
    expect(runs[0][0][0]).toBeLessThan(11);
    expect(runs[0].at(-1)[0]).toBeGreaterThanOrEqual(19); // tot (bijna) het eind: x = 20 is de rand van het gras
  });
  it('coveredFraction', () => {
    expect(coveredFraction(rect(0, 0, 10, 7), index.covered, 1)).toBe(1);
    expect(coveredFraction(rect(10, 0, 20, 7), index.covered, 1)).toBe(0);
  });
  it('trottoirbanden op de grens rijbaan|stoep, normaal naar de stoep', () => {
    const k = groundKerbs(items, index, { isCarriage: (it) => it.cls === 'asfalt', isSide: (it) => it.cls === 'trottoir' });
    expect(k.length).toBeGreaterThan(0);
    const len = k.reduce((s, p) => s + Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), 0);
    expect(len).toBeCloseTo(10, 5);
    for (const p of k) { expect(p.a[1]).toBeCloseTo(4); expect(p.nz).toBeCloseTo(1); }
  });
});

describe('applyGroundProfiles (synthetische stad)', () => {
  const make = () => ({
    roads: [
      { id: 1, name: 'Oosterstraat', group: 'road', kind: 'residential', width: 6, surface: 'asphalt', points: [[1, 2], [39, 2]] },
      { id: 2, name: 'Brug', group: 'road', kind: 'residential', width: 6, points: [[39, 2], [60, 2]] },
    ],
    plazas: [{ name: 'Plein', polygon: rect(0, 20, 10, 30) }],
    ground: [
      { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 0, 40, 4)] },
      { cls: 'trottoir', surf: 'tegels', rings: [rect(0, 4, 40, 5)] }, // klein: minderheid
      { cls: 'trottoir', surf: 'gebakken klinkers', rings: [rect(0, 5, 40, 9)] },
      { cls: 'verhard', surf: 'betonstraatstenen', rings: [rect(0, -3, 40, 0)] },
      { cls: 'trottoir', surf: 'tegels', rings: rect(0, 20, 10, 30) && [rect(0, 20, 10, 30)] },
    ],
  });
  it('straat, materiaal, laag en frame per vlak; per straat één stoepmateriaal', () => {
    const city = make();
    applyGroundProfiles(city, { inRing: () => false });
    const [asf, t1, t2, vh, pl] = city.ground;
    expect(asf.street).toBe('Oosterstraat');
    expect(asf.mat).toBe('asfalt');
    expect(asf.layer).toBe('ROAD');
    expect(t1.mat).toBe('klinkerOker'); expect(t2.mat).toBe('klinkerOker'); expect(vh.mat).toBe('klinkerOker'); // profiel Oosterstraat
    expect(t1.layer).toBe('SIDEWALK'); // verhoogde stoep langs de straat
    expect(pl.layer).toBe('PED'); // in een plein: op één niveau
    expect(asf.frame[0]).toBeCloseTo(1); expect(asf.frame[1]).toBeCloseTo(0);
    expect(pl.street).toBe('Plein');
  });
  it('zonder profiel wint het overheersende fysiek voorkomen (stoep = trottoir + verhard)', () => {
    const city = make();
    for (const r of city.roads) r.name = 'Gewonestraat';
    applyGroundProfiles(city, { inRing: () => false });
    const mats = new Set(city.ground.slice(1, 4).map((g) => g.mat));
    expect(mats).toEqual(new Set(['baksteen'])); // klinkers 160 m² > tegels 40 m² + betonstenen 120 m²
  });
  it('OSM-stroken: verborgen waar BGT ligt, rest getekend met het BGT-materiaal van de buur; plein verborgen', () => {
    const city = make();
    const { replaced } = applyGroundProfiles(city, { inRing: () => false });
    const [a, b] = city.roads;
    expect(a.drawRuns).toEqual([]);
    expect(b.drawRuns.length).toBe(1);
    expect(b.runFill[0].mat).toBe('asfalt');
    expect(city.plazas[0].hidden).toBe(true);
    const fills = fillStripItems(city.roads, { replaced });
    expect(fills.length).toBeGreaterThan(0);
    for (const f of fills) {
      expect(f.mat).toBe('asfalt');
      const cx = f.rings[0].reduce((s, p) => s + p[0], 0) / f.rings[0].length;
      expect(cx).toBeGreaterThan(39); // niets over de BGT heen
    }
  });
  it('opritten (lifted) houden hun OSM-strook', () => {
    const city = make();
    applyGroundProfiles(city, { inRing: () => false, lifted: (x) => x > 30 && x < 40 });
    expect(city.roads[0].drawRuns.length).toBe(1);
  });
  it('markering alleen op de BGT-rijbaan, banden tussen rijbaan en stoep', () => {
    const city = make();
    const { index, replaced } = applyGroundProfiles(city, { inRing: () => false });
    const cover = { at: index.at, replaced };
    expect(markable(cover, 10, 2)).toBe(true);
    expect(markable(cover, 10, 6)).toBe(false);
    expect(markable(cover, 50, 2)).toBe(true); // geen BGT: OSM-strook
    const [asf, t1] = city.ground;
    expect(kerbCarriage(asf)).toBe(true);
    expect(kerbSide(t1, asf)).toBe(false); // verhoogd: hoge band via raisedEdges
    expect(kerbSide({ cls: 'trottoir', layer: 'PED' }, asf)).toBe(true);
    expect(kerbSide({ cls: 'fietspad', layer: 'CYCLE' }, asf)).toBe(true);
    expect(kerbSide({ cls: 'trottoir', flat: true }, { cls: 'asfalt', flat: true })).toBe(false);
  });
});

describe('smalle dwarsstroken en oversteken blijven laag (geen drempel)', () => {
  const city = () => ({
    roads: [
      { id: 1, name: 'Hoofdweg', group: 'road', kind: 'residential', width: 6, points: [[0, 0], [80, 0]] },
      { id: 2, name: 'Hoofdweg', group: 'road', kind: 'residential', width: 6, points: [[0, 12], [80, 12]] },
      { id: 3, name: 'Hoofdweg', group: 'road', kind: 'residential', width: 6, points: [[60, -20], [60, -8]] },
    ],
    ground: [
      { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, -3, 80, 3)] },
      { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 5.5, 80, 15)] },
      { cls: 'trottoir', surf: 'tegels', rings: [rect(0, -8, 40, -3)] },            // gewone stoep: verhoogd
      { cls: 'verhard', surf: 'tegels', rings: [rect(20, -1, 22, 13)] },             // dwarsstrook over beide rijbanen
      { cls: 'verhard', surf: 'tegels', rings: [rect(30, 3, 60, 5.5)] },             // smal (2,5 m) tussen twee rijbanen, raakt geen as
      { cls: 'verhard', surf: 'tegels', rings: [rect(58, -15, 62, -10)] },           // oprit: de as van een zijweg eindigt/loopt erin
    ],
  });
  it('gewone stoep verhoogd; dwarsstrook, smalle tussenstrook en oprit niet', () => {
    const c = city();
    const { stats } = applyGroundProfiles(c, { inRing: () => false });
    const [, , stoep, dwars, tussen, oprit] = c.ground;
    expect(stoep.layer).toBe('SIDEWALK');
    expect(dwars.layer).not.toBe('SIDEWALK');
    expect(tussen.layer).not.toBe('SIDEWALK');
    expect(oprit.layer).not.toBe('SIDEWALK');
    expect(stats.unraisedCrossing).toBe(2); // de dwarsstrook werd al door de bemonstering (driven) laag gehouden; tussenstrook en oprit door de nieuwe controle
  });
  it('createRoadCrossing: snijding of eindpunt erbinnen, niet bij een rijweg ernaast', () => {
    const crosses = createRoadCrossing(city().roads);
    expect(crosses(rect(20, -1, 22, 13))).toBe(true);
    expect(crosses(rect(58, -15, 62, -10))).toBe(true);
    expect(crosses(rect(0, -8, 40, -3))).toBe(false);
  });
  it('betweenCarriageways: onafhankelijk van de windrichting; breed of eenzijdig telt niet', () => {
    const at = (x, z) => (z > -3 && z < 3) || (z > 5.5 && z < 15);
    const r = rect(30, 3, 60, 5.5), rev = [...r].reverse();
    expect(betweenCarriageways(r, at)).toBe(true);
    expect(betweenCarriageways(rev, at)).toBe(true);
    expect(betweenCarriageways(rect(0, -8, 40, -3), at)).toBe(false); // breed (5 m), één kant
    expect(betweenCarriageways(rect(30, 3, 60, 7), at)).toBe(false);  // breder dan 3 m
  });
});

describe('echte data (public/ground.bin + city.json)', () => {
  const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url)));
  city.ground = decodeGround(readFileSync(new URL('../public/ground.bin', import.meta.url)));
  applyPaving(city);
  const { stats } = applyGroundProfiles(city);
  const mats = (name, cls) => new Set(city.ground.filter((g) => g.street === name && (!cls || cls.includes(g.cls))).map((g) => g.mat));
  it('Oosterstraat: asfaltrijbaan, roodbruine klinkerstoepen', () => {
    expect(mats('Oosterstraat', ['asfalt'])).toEqual(new Set(['asfalt']));
    expect(mats('Oosterstraat', ['trottoir'])).toEqual(new Set(['klinkerOker']));
  });
  it('Brugstraat klinkers, Herestraat winkelklinker, Grote Markt visgraat', () => {
    expect(mats('Brugstraat', ['rijklinker'])).toEqual(new Set(['keperBrugstraat', 'klinkerGranietRoze'])); // goudgele keper (brugstraat-1), behalve het kruisingsvlak voor de A-brug (GROUND_OVERRIDES)
    expect(mats('Herestraat', ['trottoir'])).toEqual(new Set(['winkel'])); // ook langs het asfaltstuk gele winkelklinker (verhoogd, stoepLangsAsfalt)
    expect(mats('Grote Markt', ['trottoir'])).toEqual(new Set(['visgraat']));
  });
  it('Hardewikerstraat: keien op de rijbaan, tegelstoep (hardewikerstraat-1)', () => {
    const m = mats('Hardewikerstraat');
    expect(m.has('tegel')).toBe(true);
    expect(m.has('keienBruin')).toBe(true);
  });
  it('Marktstraat: asfalt met tegelstoep; Nieuwe Ebbingestraat: klinkerstoep (marktstraat-1)', () => {
    expect(mats('Marktstraat', ['asfalt']).has('asfalt')).toBe(true);
    expect(mats('Marktstraat', ['trottoir']).has('tegel')).toBe(true);
    expect(mats('Nieuwe Ebbingestraat', ['trottoir']).has('klinkerWarm')).toBe(true);
  });
  it('Pelsterstraat: asfaltrijbaan, warme klinkerstoep (pelsterstraat-1)', () => {
    expect(mats('Pelsterstraat', ['asfalt']).has('asfalt')).toBe(true);
    expect(mats('Pelsterstraat', ['trottoir']).has('klinkerWarm')).toBe(true);
  });
  it('Visserstraat: oker-gele keper op de rijbaan, strekverband in de stoepzones (visserstraat-1)', () => {
    const m = mats('Visserstraat');
    expect(m.has('keperVisser')).toBe(true);
    expect(m.has('klinkerVisser')).toBe(true);
  });
  it('Schoolstraat: oker-gele keper en strekverband op één niveau (schoolstraat-1)', () => {
    const m = mats('Schoolstraat');
    expect(m.has('keperVisser')).toBe(true);
    expect(m.has('klinkerVisser')).toBe(true);
  });
  it('Donkersgang: oker-oranje klinkers van gevel tot gevel (donkersgang-1)', () => {
    const m = mats('Donkersgang');
    expect(m.size).toBeGreaterThan(0);
    expect([...m].every((x) => x === 'klinkerOker')).toBe(true);
  });
  it('Westerkade: roodbruine keper op het plein, geen grijze tegels (westerkade-1)', () => {
    const m = mats('Westerkade', ['trottoir', 'voetgangers', 'verhard']);
    expect(m.has('keperWesterkade')).toBe(true);
    expect(m.has('tegel')).toBe(false);
    expect(mats('Hoendiepskade', ['trottoir', 'verhard']).has('keperWesterkade')).toBe(true);
  });
  it('geen verhoogd vlak waar een OSM-rijweg doorheen loopt', () => {
    const crosses = createRoadCrossing(city.roads);
    expect(city.ground.filter((g) => isRaised(g) && crosses(g.rings[0])).length).toBe(0);
  });
  it('vrijwel alle OSM-stroken in de binnenstad worden door de BGT vervangen', () => {
    expect(stats.hiddenRoads).toBeGreaterThan(city.roads.length * 0.8);
  });
});

describe('textuur baksteen/tegels', () => {
  it('baksteen: naadloos verband, gemiddelde ≈ BAKSTEEN_MEAN', () => {
    const t = paintBaksteen();
    expect(t.width).toBe(BAKSTEEN.width); expect(t.height).toBe(BAKSTEEN.height);
    expect((BAKSTEEN.height / BAKSTEEN.row) % 2).toBe(0);
    expect(BAKSTEEN.width % BAKSTEEN.brick).toBe(0);
    for (const [x, y] of [[0, 3], [13, 40], [100, 200]]) expect(baksteenCell(x, y)).toEqual(baksteenCell(x + BAKSTEEN.width, y + BAKSTEEN.height));
    let r = 0, n = 0;
    for (let i = 0; i < t.data.length; i += 4) { r += t.data[i]; n++; }
    expect(Math.abs(r / n - hexToRgb(BAKSTEEN_MEAN)[0])).toBeLessThan(20);
  });
  it('tegels: 1,2 m, voegen grijs', () => {
    const t = paintTegel();
    expect(t.meters[0]).toBeCloseTo(1.2);
    expect(t.data.length).toBe(t.width * t.height * 4);
  });
});

describe('uniform straatbeeld: binnen/buiten de diepenring, twee materialen per straat, effen OSM-paden', () => {
  const city = (centre) => ({
    roads: [
      { id: 1, name: 'Proefstraat', group: 'road', kind: 'residential', width: 6, points: [[1, 2], [79, 2]] },
      { id: 2, name: 'Pad', group: 'pedestrian', kind: 'footway', width: 2, points: [[200, 50], [220, 50]] },
      { id: 3, name: 'Fietspad', group: 'cycleway', kind: 'cycleway', width: 2, red: true, points: [[200, 80], [220, 80]] },
    ],
    plazas: [],
    ground: [
      { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 0, 80, 4)] },
      { cls: 'parkeren', surf: 'betonstraatstenen', rings: [rect(0, 4, 80, 6)] }, // derde materiaal → rijbaanmateriaal
      { cls: 'trottoir', surf: 'tegels', rings: [rect(0, 6, 80, 9)] },
      { cls: 'erf', surf: '', rings: [rect(0, 9, 80, 20)] },
      { cls: 'halfverhard', surf: 'zand', rings: [rect(0, -10, 80, 0)] },
    ],
    centre,
  });
  it('binnen: stoep en erf baksteen, parkeervlak geen betonsteen; buiten: tegels, grind en parkeervlak als de rijbaan', () => {
    const c = city(true);
    applyGroundProfiles(c, { inRing: () => true });
    const [asf, park, stoep, erf, half] = c.ground;
    expect([asf.mat, stoep.mat, half.mat]).toEqual(['asfalt', 'baksteen', 'baksteen']);
    expect([null, 'tegel', 'baksteen']).toContain(erf.mat); // erf in de binnenstad: tuin, terrastegels of baksteen (yardCentre)
    expect(park.mat).toBe('asfalt'); // betonstenen → klinkers (binnenstad) → derde materiaal → rijbaanmateriaal
    expect(materialFor('parkeren', { surf: 'betonstraatstenen', centre: true })).toBe('rijklinker');
    const o = city(false);
    const { stats } = applyGroundProfiles(o, { inRing: () => false });
    const [oa, op, os, oe, oh] = o.ground;
    expect([oa.mat, os.mat, oe.mat, oh.mat]).toEqual(['asfalt', 'tegel', 'tegel', 'grind']);
    expect(op.mat).toBe('asfalt'); // betonsteen zou het derde materiaal in de straat zijn
    expect(stats.unified).toBeGreaterThan(0);
  });
  it('effen OSM-voetpad/-fietspad zonder BGT-buur krijgt een getextureerd vulmateriaal', () => {
    const c = city(true);
    applyGroundProfiles(c, { inRing: (x) => x > 100 });
    const pad = c.roads[1], fiets = c.roads[2];
    expect(pad.runFill[0]?.mat).toBe('baksteen');
    expect(fiets.runFill[0]?.mat).toBe('fietspad');
    expect(c.roads[0].runFill.every((f) => f === null || f.mat)).toBe(true);
    const fills = fillStripItems(c.roads);
    expect(fills.some((f) => f.mat === 'baksteen' && f.layer === 'PED')).toBe(true);
  });
  it('plainFill: geen vulling voor rijwegen, getextureerde OSM-paden of buiten het speelgebied', () => {
    const line = [[0, 0], [10, 0]];
    expect(plainFill({ group: 'road' }, line)).toBeNull();
    expect(plainFill({ group: 'pedestrian', surface: 'sett' }, line)).toBeNull();
    expect(plainFill({ group: 'pedestrian', paving: 'winkel' }, line)).toBeNull();
    expect(plainFill({ group: 'pedestrian' }, line, () => false, () => false)).toBeNull();
    expect(plainFill({ group: 'pedestrian' }, line, () => false).mat).toBe('tegel');
    expect(plainFill({ group: 'cycleway', red: false }, line).mat).toBe('asfalt');
  });
});

describe('keienstraten, keperverband, erf en randstraten', () => {
  const flatRect = (x0, z0, x1, z1) => [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]];
  it('keienstraten in de binnenstad: rijbaan kinderkopjes, stoep baksteen, banden blijven (niet vlak)', () => {
    for (const naam of ['Martinikerkhof', 'Turftorenstraat', 'Broerstraat']) {
      const p = profileFor(naam);
      expect(p?.rijbaan, naam).toBe('kinderkopjes');
      expect(materialFor('rijklinker', { surf: 'sierbestrating', centre: true, profile: p }), naam).toBe('kinderkopjes');
      // Martinikerkhof: roodbruine klinkerstoep naar foto (martinikerkhof-1, docs/straatdek.md)
      expect(materialFor('trottoir', { surf: 'gebakken klinkers', centre: true, profile: p }), naam).toBe(naam === 'Martinikerkhof' ? 'klinkerWarm' : 'baksteen');
      expect(p.vlak, naam).toBeFalsy();
    }
  });
  it('Hoge der A: kadestrook in sierbestrating wordt keien, klinkerstoep langs de gevels blijft baksteen (eigen voorkomen telt)', () => {
    const p = profileFor('Hoge der A');
    expect(p.stoepSier).toBe('kinderkopjesGrijs');
    expect(materialFor('rijklinker', { surf: 'sierbestrating', centre: true, profile: p })).toBe('kinderkopjesGrijs');
    expect(SURFACE_MATERIALS.kinderkopjesGrijs.pave).toBe('cobble');
    // overheersend voorkomen van de straat = gebakken klinkers, eigen vlak = sierbestrating → keien
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', ownSurf: 'sierbestrating', centre: true, profile: p })).toBe('kinderkopjesGrijs');
    expect(materialFor('trottoir', { surf: 'sierbestrating', ownSurf: 'gebakken klinkers', centre: true, profile: p })).toBe('baksteen');
    // straten zonder stoepSier: sierbestrating op de stoep blijft het oude materiaal
    expect(materialFor('trottoir', { surf: 'x', ownSurf: 'sierbestrating', centre: true, profile: profileFor('Turftorenstraat') })).toBe('baksteen');
  });
  it('A-Kerkhof: geel-bruine keper (handmatig; OSM paving_stones, geen keien) en straten zonder profiel volgen de BGT', () => {
    expect(profileFor('Akerkhof').rijbaan).toBe('keperGeel');
    expect(SURFACE_MATERIALS.keperGeel.pave).toBe('keper');
    expect(SURFACE_MATERIALS.rijklinker90.across).toBe(true);
    expect(materialFor('rijklinker', { surf: 'gebakken klinkers', centre: true, profile: { rijbaan: 'rijklinker90' } })).toBe('rijklinker90');
    expect(profileFor('Oosterstraat').rijbaan).toBe('asfalt');
    expect(profileFor('Kerkstraat')).toBeNull();
  });
  it('keperverband: rijklinker is een eigen bestratingstype (keper) in de gedeelde bestratingsmesh, niet gedraaid', async () => {
    const { PAVE_KIND } = await import('../src/groundPaving.js');
    expect(SURFACE_MATERIALS.rijklinker.pave).toBe('keper');
    expect(PAVE_KIND.keper).toBe(7);
    expect(SURFACE_MATERIALS.rijklinker.across).toBeFalsy();
  });
  it('erf in de binnenstad: verdeeld over tuin (null), tegel en baksteen, deterministisch; zonder seed baksteen', () => {
    const seen = new Set();
    for (let i = 0; i < 100; i++) seen.add(materialFor('erf', { centre: true, seed: i / 100 }));
    expect(seen).toEqual(new Set([null, 'tegel', 'baksteen']));
    expect(yardCentre(0.1)).toBeNull();
    expect(materialFor('erf', { centre: true })).toBe('baksteen');
    expect(materialFor('erf', { centre: false, seed: 0.1 })).toBe('tegel');
  });
  it('straten langs de diepenring (BGT: tegels) houden tegels, ook binnen de ring; Westerhaven blijft baksteen', () => {
    // Noorderhaven (zoutstraat-1): grijze betonstraatstenen, geen tegels
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: profileFor('Noorderhaven') })).toBe('betonsteen');
    // Turfsingel (turfsingel-1): grijsbruine betonstraatstenen in halfsteensverband op de stoep, geen vierkante tegels
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: profileFor('Turfsingel') })).toBe('betonsteen');
    expect(profileFor('Westerhaven')).toBeNull();
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', centre: true, profile: profileFor('Westerhaven') })).toBe('baksteen');
  });
  it('rijsporen: het straatframe van asfalt schuift naar het midden van een langwerpig rijbaanvlak (eenrichting, asymmetrisch)', () => {
    const c = {
      roads: [{ id: 1, name: 'Eenrichting', group: 'road', kind: 'residential', width: 6, oneway: true, points: [[0, 0], [100, 0]] }],
      plazas: [],
      ground: [
        { cls: 'asfalt', surf: 'asfalt', rings: flatRect(0, 1, 100, 5) }, // as ligt aan de rand van het wegdek
        { cls: 'asfalt', surf: 'asfalt', rings: flatRect(0, 60, 4, 62) }, // kort vlak (kruispunt): ongemoeid
      ],
    };
    applyGroundProfiles(c, { inRing: () => true });
    const [lang] = c.ground;
    const [dx, dz, ox, oz] = lang.frame;
    // v = (p − o)·n met n = (−dz, dx): het midden van het vlak (z = 3) moet v = 0 geven
    const v = (3 - oz) * dx - (50 - ox) * dz;
    expect(Math.abs(v)).toBeLessThan(1e-6);
  });
});

describe('straatdek per straat (docs/straatdek.md)', () => {
  it('elk profielmateriaal (rijbaan, stoep, fietspad, erf, stoepLangsAsfalt) staat in de vaste set', () => {
    for (const [n, p] of Object.entries(STREET_PROFILES)) for (const k of ['rijbaan', 'rijklinker', 'stoep', 'fietspad', 'erf', 'stoepLangsAsfalt']) if (p[k]) expect(p[k] in SURFACE_MATERIALS, `${n}.${k}`).toBe(true);
  });
  it('nieuwe straatdekmaterialen hebben een bekende textuursoort en een geldige hex-kleur', () => {
    for (const k of ['klinkerOranje', 'klinkerWarm', 'klinkerOker', 'klinkerZand', 'betonDonker', 'klinkerBruin', 'klinkerBruin90', 'klinkerDonker', 'klinkerRoodroze', 'keperTaupe', 'keperZalm']) {
      const m = SURFACE_MATERIALS[k];
      expect(['baksteen', 'keper']).toContain(m.pave);
      expect(m.color).toMatch(/^#[0-9a-f]{6}$/);
      // geen te verzadigde of roze kleur: kanaalverschil max ~0,45 van het licht, rood niet extreem boven groen
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(m.color.slice(i, i + 2), 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0x60);
      expect(r - g).toBeLessThan(0x40);
    }
  });
  it('profielen: Poelestraat, Peperstraat, Guldenstraat en Waagplein krijgen eigen straatdek op één niveau', () => {
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: profileFor('Poelestraat') })).toBe('klinkerBruin90');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: profileFor('Poelestraat') })).toBe('klinkerBruin90');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: profileFor('Peperstraat') })).toBe('klinkerDonker');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: profileFor('Guldenstraat') })).toBe('keperTaupe');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: profileFor('Guldenstraat') })).toBe('keperZalm');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: profileFor('Vismarkt') })).toBe('klinkerOranje');
    for (const n of ['Poelestraat', 'Peperstraat', 'Guldenstraat', 'Waagplein']) expect(profileFor(n).vlak, n).toBe(true);
    // Oude Kijk in 't Jatstraat: keper op de rijbaan, rood-roze stoepklinker, wél banden (niet vlak)
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: profileFor("Oude Kijk in 't Jatstraat") })).toBe('rijklinker');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: profileFor("Oude Kijk in 't Jatstraat") })).toBe('klinkerRoodroze');
    expect(profileFor("Oude Kijk in 't Jatstraat").vlak).toBeFalsy();
    // westelijke Poelestraat: het BGT-vlak hoort bij de steeg Engelenpoortje (frame noord-zuid), dus ongedraaid
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: profileFor('Engelenpoortje') })).toBe('klinkerBruin');
    expect(SURFACE_MATERIALS.klinkerBruin90.across && !SURFACE_MATERIALS.klinkerBruin.across).toBe(true);
  });
  it('erf in het profiel (Waagplein) gaat voor de willekeurige erfkeuze; zonder profiel blijft die gelden', () => {
    for (const seed of [0, 0.5, 0.9]) expect(materialFor('erf', { centre: true, seed, profile: profileFor('Waagplein') })).toBe('klinkerRoodroze');
    expect(materialFor('erf', { centre: true, seed: 0.1 })).toBeNull();
  });
  it('Gedempte Zuiderdiep: busbaan (rijklinker), stoep en fietsklinker warme klinker, asfalt blijft', () => {
    const profile = profileFor('Gedempte Zuiderdiep');
    expect(materialFor('rijklinker', { surf: 'gebakken klinkers', profile })).toBe('klinkerWarm');
    expect(materialFor('asfalt', { surf: 'asfalt', profile })).toBe('asfalt');
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', profile })).toBe('klinkerWarm');
    expect(materialFor('fietsklinker', { surf: 'gebakken klinkers', profile })).toBe('klinkerWarm');
  });
  it('Stationsstraat: asfaltrijbaan blijft, verhoogde stoep van oker-oranje klinkers', () => {
    const profile = profileFor('Stationsstraat');
    expect(materialFor('asfalt', { surf: 'asfalt', profile })).toBe('asfalt');
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', profile })).toBe('klinkerOker');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile })).toBe('klinkerOker');
    expect(profile.vlak).toBeFalsy();
  });
  it('stoepLangsAsfalt: alleen een stoep die aan asfalt grenst krijgt het tweede materiaal (Herestraat)', () => {
    const p = { stoep: 'winkel', vlak: true, stoepLangsAsfalt: 'klinkerWarm' };
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: p })).toBe('winkel');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: p, alongAsphalt: true })).toBe('klinkerWarm');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: profileFor('Herestraat'), alongAsphalt: true })).toBe('winkel'); // Herestraat-zuid: geel, wel verhoogd
    expect(materialFor('voetgangers', { surf: 'x', centre: true, profile: profileFor('Oosterstraat'), alongAsphalt: true })).toBe('klinkerOker'); // geen stoepLangsAsfalt: gewoon het stoepmateriaal
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: profileFor('Oude Ebbingestraat') })).toBe('klinkerWarm');
  });
  it('touchesAsphalt: aansluitende rand, afstand en bbox', () => {
    const asphalt = [{ ring: rect(0, 0, 10, 4), box: { minX: 0, maxX: 10, minZ: 0, maxZ: 4 } }];
    expect(touchesAsphalt(rect(0, 4, 10, 7), asphalt)).toBe(true); // deelt de rand
    expect(touchesAsphalt(rect(0, 4.4, 10, 7), asphalt)).toBe(true); // binnen 0,6 m
    expect(touchesAsphalt(rect(0, 6, 10, 9), asphalt)).toBe(false);
    expect(touchesAsphalt(rect(50, 50, 60, 55), asphalt)).toBe(false);
    expect(touchesAsphalt(rect(0, 4, 10, 7), [])).toBe(false);
  });
  it('Koude Gat: klinkerWarm op één niveau, rijbaan en stoep (koude-gat-1)', () => {
    const profile = profileFor('Koude Gat');
    expect(materialFor('trottoir', { surf: 'x', profile })).toBe('klinkerWarm');
    expect(materialFor('asfalt', { surf: 'asfalt', profile })).toBe('klinkerWarm');
    expect(profile.vlak).toBe(true);
  });
  it('Schoolholm: donkere klinkerrijbaan en tegelstoep (schoolholm-1)', () => {
    const p = profileFor('Schoolholm');
    expect(materialFor('asfalt', { surf: 'asfalt', profile: p })).toBe('klinkerDonker');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: p })).toBe('tegel');
  });
  it('Waagstraat (plak 1): roodbruine klinkers van gevel tot gevel op één niveau', () => {
    const profile = profileFor('Waagstraat');
    expect(profile.vlak).toBe(true);
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile })).toBe('klinkerRoodroze');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile })).toBe('klinkerRoodroze');
  });
  it('Spilsluizen: stoep van lichtgrijze betontegels (plak 1)', () => {
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', centre: false, profile: profileFor('Spilsluizen') })).toBe('tegelGrijs');
    expect(SURFACE_MATERIALS.tegelGrijs.color).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('Astraat (plak 1): visgraat-rijbaan en okergele stoepzones op één niveau', () => {
    const profile = profileFor('Astraat');
    expect(profile.vlak).toBe(true);
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile })).toBe('keperAstraat');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile })).toBe('klinkerAstraat');
    expect(SURFACE_MATERIALS.keperAstraat.pave).toBe('keper');
  });
  it('Turfstraat: rijbaan en parkeren zijn blauwgrijze keien, stoep donkere klinker', () => {
    const p = profileFor('Turfstraat');
    expect(p.rijbaan).toBe('kinderkopjesGrijs');
    expect(p.parkeren).toBe('kinderkopjesGrijs');
    expect(p.stoep).toBe('klinkerDonker');
  });
  it('Butjesstraat (plak 1): kinderkopjes in de rijbaan, warme klinkers op de stoep', () => {
    const p = profileFor('Butjesstraat');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: p })).toBe('kinderkopjesTaupe');
    expect(materialFor('trottoir', { surf: 'x', centre: true, profile: p })).toBe('klinkerWarm');
    expect(SURFACE_MATERIALS.kinderkopjesTaupe.color).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('Sint Walburgstraat (plak 1): BGT-rijklinker wordt grijze keien, asfalt blijft asfalt', () => {
    const p = profileFor('Sint Walburgstraat');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: p })).toBe('kinderkopjesGrijs');
    expect(materialFor('asfalt', { surf: 'asfalt', profile: p })).toBe('asfalt');
  });
  it('Kattenhage (plak 1): grijsbruine betonstraatstenen op de stoep, rijbaan volgens de BGT', () => {
    const p = profileFor('Kattenhage');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('betonsteen');
    expect(p.rijbaan).toBeUndefined();
  });
  it('Kleine Leliestraat (plak 1): grijs-paarse klinkers van gevel tot gevel op één niveau', () => {
    const p = profileFor('Kleine Leliestraat');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: p })).toBe('klinkerPaarsGrijs');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('klinkerPaarsGrijs');
    expect(p.vlak).toBe(true);
  });
  it('1e Drift Ged. Zuiderdiep (plak 1): oker-oranje klinkers van gevel tot gevel op één niveau', () => {
    const p = profileFor('1e Drift Ged. Zuiderdiep');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('klinkerOker');
    expect(p.vlak).toBe(true);
  });
  it('Havenstraat (plak 1): donkere visgraat op de rijbaan, grijsbruine keien langs de gevels', () => {
    const p = profileFor('Havenstraat');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: p })).toBe('keperHavenstraat');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('kinderkopjesTaupe');
    expect(SURFACE_MATERIALS.keperHavenstraat.color).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('Tweede Drift Spilsluizen (plak 1): kinderkopjes op de rijbaan, betontegels op de stoep', () => {
    const p = profileFor('Tweede Drift Spilsluizen');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: p })).toBe('keienBruin');
    expect(materialFor('trottoir', { surf: 'gebakken klinkers', centre: false, profile: p })).toBe('tegel');
  });
  it('Museumstraat (plak 1): rood-roze klinkers op de stoep, rijbaan volgens de BGT', () => {
    const p = profileFor('Museumstraat');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('klinkerRoodroze');
    expect(p.rijbaan).toBeUndefined();
  });
  it('Ubbo Emmiusstraat (plak 1): oker-oranje klinkers op de stoep', () => {
    const p = profileFor('Ubbo Emmiusstraat');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('klinkerWarm');
  });
  it('Jacobijnerstraat (plak 1): oker-oranje klinkers op de stoep, rijbaan volgens de BGT', () => {
    const p = profileFor('Jacobijnerstraat');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('klinkerOker');
    expect(p.rijbaan).toBeUndefined();
  });
  it('Poststraat (plak 1): beige visgraat en winkelklinkers, zoals de Oude Boteringestraat', () => {
    const p = profileFor('Poststraat');
    expect(p.rijbaan).toBe('keperGeel');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('winkel');
  });
  it('Kwinkenplein (plak 1): oker-oranje klinkers op de stoep, rijbaan volgens de BGT', () => {
    const p = profileFor('Kwinkenplein');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('klinkerOker');
    expect(p.rijbaan).toBeUndefined();
  });
  it('Boterdiep (plak 1): grijsbruine betonstraatstenen op de stoep, rijbaan volgens de BGT', () => {
    const p = profileFor('Boterdiep');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('betonsteen');
    expect(p.rijbaan).toBeUndefined();
  });
  it('Zoutstraat (zoutstraat-1): kinderkopjes op de rijbaan', () => {
    expect(profileFor('Zoutstraat').rijbaan).toBe('kinderkopjes');
  });
  it('Singelstraat en Sint Jansstraat (singelstraat-1)', () => {
    expect(profileFor('Singelstraat')).toMatchObject({ rijbaan: 'klinkerDonker', vlak: true });
    expect(profileFor('Sint Jansstraat').stoep).toBe('betonDonker');
  });
  it('Rodeweeshuisstraat (plak 1): beige visgraat in de rijbaan, strekverband op de stoep', () => {
    const p = profileFor('Rodeweeshuisstraat');
    expect(materialFor('rijklinker', { surf: 'x', centre: true, profile: p })).toBe('keperRodeweeshuis');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile: p })).toBe('klinkerRodeweeshuis');
    expect(SURFACE_MATERIALS.keperRodeweeshuis.pave).toBe('keper');
  });
  it('Kleine Pelsterstraat: oker klinkers van gevel tot gevel (kleine-pelsterstraat-1)', () => {
    const pr = STREET_PROFILES['Kleine Pelsterstraat'];
    expect(pr).toMatchObject({ rijbaan: 'klinkerOker', stoep: 'klinkerOker', vlak: true });
    expect(SURFACE_MATERIALS.klinkerOker).toBeTruthy();
  });
  it('Westerbinnensingel (plak 1): donkere klinkerrijbaan en tegelstoep (westerbinnensingel-1)', () => {
    expect(STREET_PROFILES.Westerbinnensingel).toMatchObject({ rijbaan: 'klinkerDonker', stoep: 'tegel' });
  });
  it('Brugstraat (plak 3): de BGT-erfstrook voor de winkelgalerij is klinker, geen groen (brugstraat-3)', () => {
    expect(STREET_PROFILES.Brugstraat).toMatchObject({ erf: 'klinkerBrugstraat' });
    expect(materialFor('erf', { profile: STREET_PROFILES.Brugstraat })).toBe('klinkerBrugstraat');
  });
});

describe('override per BGT-vlak (GROUND_OVERRIDES)', () => {
  it('Stadhuis-erf in de echte data: visgraat op pleinhoogte i.p.v. egaal groen', async () => {
    const { unpackCity } = await import('../src/lib/cityPack.js');
    const { assignGroundTiles } = await import('../src/lib/bgt.js');
    const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
    city.ground = assignGroundTiles(decodeGround(readFileSync('public/ground.bin')), city.core);
    applyGroundProfiles(city);
    const erf = city.ground.filter((g) => g.override === 'Stadhuis-erf');
    expect(erf).toHaveLength(1);
    expect(erf[0].cls).toBe('erf');
    expect(erf[0].mat).toBe('visgraat');
    expect(erf[0].layer).toBe('PED');
    expect(erf[0].rings.length).toBeGreaterThan(1); // pandfootprint als gat: het vlak is de strook om het Stadhuis
  });
  it('A-brug-kruising in de echte data: roze-grijs graniet voor de brug, niet het goudgele Brugstraat-keperverband', async () => {
    const { unpackCity } = await import('../src/lib/cityPack.js');
    const { assignGroundTiles } = await import('../src/lib/bgt.js');
    const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
    city.ground = assignGroundTiles(decodeGround(readFileSync('public/ground.bin')), city.core);
    applyGroundProfiles(city);
    const k = city.ground.filter((g) => g.override === 'A-brug-kruising');
    expect(k).toHaveLength(1);
    expect(k[0].cls).toBe('rijklinker');
    expect(k[0].mat).toBe('klinkerGranietRoze');
    expect(k[0].flat).toBe(true);
    expect(SURFACE_MATERIALS.klinkerGranietRoze.color).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('alleen het vlak met die klasse en het punt in de buitenring', async () => {
    const { groundOverrideFor } = await import('../src/lib/streetProfiles.js');
    const ring = [[42.6, 70], [58.6, 110.2], [22.3, 124.6], [6.3, 84.2]];
    expect(groundOverrideFor('erf', ring)?.mat).toBe('visgraat');
    expect(groundOverrideFor('gras', ring)).toBeNull();
    expect(groundOverrideFor('erf', [[0, 0], [5, 0], [5, 5], [0, 5]])).toBeNull();
  });
  it('Ossenmarkt: eigen, donkerder plein- en stoepmateriaal dan klinkerDonker/betonsteen', () => {
    const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
    expect(STREET_PROFILES.Ossenmarkt).toMatchObject({ rijbaan: 'klinkerOssenmarkt', stoep: 'betonsteenDonker' });
    expect(lum(SURFACE_MATERIALS.klinkerOssenmarkt.color)).toBeLessThan(lum(SURFACE_MATERIALS.klinkerDonker.color));
    expect(lum(SURFACE_MATERIALS.betonsteenDonker.color)).toBeLessThan(lum(SURFACE_MATERIALS.betonsteen.color));
  });
});
