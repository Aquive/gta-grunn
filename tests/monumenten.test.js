import { describe, it, expect } from 'vitest';
import { facadeTypeFrom, materialFrom, hasYearAnchors, parseRegisterHtml, linkMonuments, cleanNaam } from '../src/lib/monumenten.js';
import { gableKind } from '../src/facades.js';
import { monumentText, nearestMonument, createDwell, monumentList } from '../src/lib/monumentSign.js';
import { project } from '../src/lib/coords.js';

describe('facadeTypeFrom', () => {
  const cases = [
    ['Pand met trapgevel en vensters met roedenverdeling, 17e eeuw.', 'trapgevel'],
    ['Voorgevel met getrapte top, bakstenen pilasters en jaartalankers 1634.', 'trapgevel'],
    ['Pand zonder verdieping onder dwars zadeldak, waarvoor grote Vlaamse top met halsgeveltje en twee vensters.', 'halsgevel'],
    ['Pand onder zadeldak met klokgevel, gebouwd omstreeks 1750.', 'klokgevel'],
    ['Smal hoekpand onder diep zadeldak tegen eenvoudige puntgevel.', 'puntgevel'],
    ['Pakhuis met verdieping en zolderverdieping onder zadeldak tegen tuitgevel.', 'tuitgevel'],
    ['Voorgevel in de 19e eeuw verhoogd, afgesloten met zware kroonlijst en versierd met stucomlijsting.', 'lijstgevel'],
    ['Kerk met driebeukig schip, kroonlijst op de zijbeuken en ingebouwde toren.', null],
    ['Herenhuis met lijstgevel van vier traveeën.', 'lijstgevel'],
    ['Kerk met driebeukig schip en ingebouwde toren.', null],
    ['', null],
    [null, null],
  ];
  for (const [text, expected] of cases) {
    it(`${JSON.stringify(text)?.slice(0, 48)} → ${expected}`, () => expect(facadeTypeFrom(text)).toBe(expected));
  }
  it('trapgevel gaat vóór kroonlijst', () => {
    expect(facadeTypeFrom('Trapgevel boven een gepleisterde kroonlijst')).toBe('trapgevel');
  });
});

describe('facadeTypeFrom: echte RCE-fragmenten, valse positieven, prioriteit', () => {
  const real = [
    [18705, 'Pand zonder verdieping onder dwars zadeldak, waarvoor grote Vlaamse top met halsgeveltje en twee vensters.', 'halsgevel'],
    [18604, 'Smal pandje met verdieping onder zadeldak tegen halsgevel, waarvan de top verloren is gegaan.', 'halsgevel'],
    [18632, 'Onderkelderd pand met verdieping, lage tweede verdieping en zolderverdieping onder zadeldak tegen klokgevel met aanzetkrullen.', 'klokgevel'],
    [485811, 'Het gebouw is opgetrokken op een rechthoekige plattegrond en telt vier bouwlagen onder een zadeldak achter een tuitgevel.', 'tuitgevel'],
    [18738, 'Het voorhuis is voorzien van een gepleisterde negentiende eeuwse lijstgevel (1876) met bescheiden stuc-ornamentering.', 'lijstgevel'],
    [18455, 'Voorgevel in de 19e eeuw verhoogd, afgesloten met zware kroonlijst en versierd met stucomlijsting rond de vensters.', 'lijstgevel'],
    [18685, 'De middelste travee hoger opgetrokken en vroeger bekroond door een klokgevel met natuurstenen afdekplaat.', null],
  ];
  for (const [nr, text, expected] of real) it(`RCE ${nr} → ${expected}`, () => expect(facadeTypeFrom(text)).toBe(expected));
  it('klokgevel gaat vóór halsgevel in dezelfde tekst', () => {
    expect(facadeTypeFrom('Pand met klokgevel; de oudere halsgevel is verdwenen.')).toBe('klokgevel');
  });
  it('valse positieven: hals van een toren, losse tuit, kroonlijst zonder voorgevel', () => {
    expect(facadeTypeFrom('Toren met een korte hals onder de spits.')).toBeNull();
    expect(facadeTypeFrom('Theepot met tuit en klokkenstoel.')).toBeNull();
    expect(facadeTypeFrom('Schuur met houten kroonlijst langs de dakrand.')).toBeNull();
    expect(facadeTypeFrom('Voormalige trapgevel is vervangen door een rechte lijst.')).toBeNull();
  });
  it('kroonlijst met een andere topgevel is geen lijstgevel', () => {
    expect(facadeTypeFrom('Voorgevel met kroonlijst en puntgevel aan de zijkant.')).toBe('puntgevel');
  });
});

describe('materiaal en ankers', () => {
  it('materiaalhints', () => {
    expect(materialFrom('Gevel van zandsteen met hardstenen plint')).toBe('zandsteen');
    expect(materialFrom('Gepleisterde lijstgevel')).toBe('pleister');
    expect(materialFrom('Stucomlijsting rond de vensters')).toBe('pleister');
    expect(materialFrom('Plint van hardsteen')).toBe('natuursteen');
    expect(materialFrom('Bakstenen gevel')).toBeNull();
  });
  it('jaartalankers', () => {
    expect(hasYearAnchors('Voorgevel met jaartalankers 1634')).toBe(true);
    expect(hasYearAnchors('Voorgevel met bakstenen pilasters')).toBe(false);
    expect(hasYearAnchors('Muren met muurankers. Het pand werd verbouwd in 1902.')).toBe(false);
    expect(hasYearAnchors('Voorgevel met muurankers in de vorm van het jaartal 1650')).toBe(true);
  });
});

describe('parseRegisterHtml', () => {
  it('haalt naam en omschrijving uit de registerpagina', () => {
    const html = '<html><main><dt>Kadastrale aanduiding</dt><dd>Groningen H 2435</dd><ul><li>Gedempte Kattendiep 15, 9711 PL te Groningen</li></ul>'
      + '<h3>Omschrijving</h3><p>Pand met kroonlijst &amp; stuc.</p><h3>Overige gegevens</h3></main></html>';
    expect(parseRegisterHtml(html)).toEqual({ naam: 'Gedempte Kattendiep 15', omschrijving: 'Pand met kroonlijst & stuc.' });
    expect(parseRegisterHtml('<main>niets</main>')).toBeNull();
  });
  it('kadastrale aanduiding is geen naam', () => {
    expect(cleanNaam('Groningen K 3658')).toBeNull();
    expect(cleanNaam('Vismarkt 46')).toBe('Vismarkt 46');
  });
});

describe('linkMonuments', () => {
  const sq = (x, z, s = 10) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];
  const geo = (x, z) => { const o = project(53.2194, 6.5665); const dLat = -(z - 0) / 111195, dLon = (x - 0) / (111195 * Math.cos(53.2194 * Math.PI / 180)); return { lat: 53.2194 + dLat, lon: 6.5665 + dLon, o }; };
  it('punt in footprint, anders snap ≤ 3 m, anders niets', () => {
    const buildings = [{ id: 'a', footprint: sq(0, 0) }, { id: 'b', footprint: sq(50, 0) }, { id: 'c', footprint: sq(100, 0) }];
    const n = linkMonuments(buildings, [
      { nr: 1, naam: 'A 1', omschrijving: 'Trapgevel van zandsteen', ...geo(5, 5) },
      { nr: 2, naam: 'B 2', omschrijving: 'Gepleisterde lijstgevel', ...geo(51, -2) },
      { nr: 3, naam: 'C 3', omschrijving: 'Kerk', ...geo(150, 5) },
    ]);
    expect(n).toBe(2);
    expect(buildings[0].monument).toEqual({ nr: 1, naam: 'A 1', type: 'trapgevel', materiaal: 'zandsteen' });
    expect(buildings[1].monument.type).toBe('lijstgevel');
    expect(buildings[2].monument).toBeUndefined();
  });
});

describe('geveltop uit monument', () => {
  it('monument.type wint van de bouwjaar-heuristiek', () => {
    expect(gableKind({ id: 'x', bouwjaar: 1900, monument: { nr: 1, type: 'trapgevel' } })).toBe('trap');
    expect(gableKind({ id: 'x', bouwjaar: 1650, monument: { nr: 1, type: 'halsgevel' } })).toBe('hals');
    expect(gableKind({ id: 'x', bouwjaar: 1900, monument: { nr: 1, type: 'lijstgevel' } })).toBe('lijst');
    expect(gableKind({ id: 'x', bouwjaar: 1900, monument: { nr: 1, type: 'tuitgevel' } })).toBe('punt');
  });
  it('zonder type valt terug op bouwjaar', () => {
    expect(gableKind({ id: 'x', bouwjaar: 1650, monument: { nr: 1 } })).toBe('trap');
    expect(gableKind({ id: 'x', bouwjaar: 1900 })).toBeNull();
  });
});

describe('infobordje', () => {
  const city = { buildings: [{ id: 'a', bouwjaar: 1650, footprint: [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], monument: { nr: 1, naam: 'Vismarkt 46' } }, { id: 'z', footprint: [[0, 0], [1, 0], [1, 1], [0, 0]] }] };
  it('tekst', () => {
    expect(monumentText(city.buildings[0])).toBe('Rijksmonument · Vismarkt 46 · 1650 · bron: RCE');
    expect(monumentText({ monument: { nr: 2 } })).toBe('Rijksmonument · bron: RCE');
  });
  it('binnen 8 m', () => {
    const list = monumentList(city);
    expect(list).toHaveLength(1);
    expect(nearestMonument(list, 5, 5)).not.toBeNull();
    expect(nearestMonument(list, 17, 5)).not.toBeNull();
    expect(nearestMonument(list, 19, 5)).toBeNull();
  });
  it('pas na 2 s stilstaan', () => {
    const d = createDwell(monumentList(city));
    const car = { x: 14, z: 5, speed: 0 };
    expect(d.update(car, 1)).toBeNull();
    expect(d.update(car, 1.1)).toBe('Rijksmonument · Vismarkt 46 · 1650 · bron: RCE');
    expect(d.update({ ...car, speed: 5 }, 0.1)).toBeNull();
    expect(d.update(car, 1)).toBeNull();
  });
});
