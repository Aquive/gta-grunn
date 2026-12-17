import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  validateSpec, validateFile, decodeStreetRefs, applyStreetRefs, fcWithSpec, psWithSpec, specLayout, specGable,
  signPoisWithSpecs, signStyleWithSpec, awningQuads,
} from '../src/lib/streetRef.js';
import { decodeFc } from '../src/lib/facadeClass.js';
import { photoFacadeChoice, photoLayout, frameHex } from '../src/lib/facadeStyleData.js';
import { layoutPlane } from '../src/lib/facadeLayout.js';
import { gableKind } from '../src/facades.js';
import { styleFor } from '../src/facades-grotemarkt.js';
import { pointInPolygon } from '../src/lib/polygon.js';

const ID = '0014100010903957';
const sq = [[0, 0], [8, 0], [8, 12], [0, 12], [0, 0]];
const spec = { adres: 'Herestraat 1', materiaal: 'baksteen', kleur: '#8a4a35', kozijn: 'wit', stijl: 'S04', lagen: 4, assen: 3, pui: 'etalage', top: 'lijst',
  luifel: { kleur: '#1f3d2b' }, reclame: { tekst: 'Bakker Bart', bg: '#ffffff', fg: '#202020', vorm: 'plat' }, maten: { breedte: 8, bron: 'BAG' },
  bronnen: ['mapillary:123', 'osm'], est: ['assen'] };

describe('validateSpec', () => {
  it('accepteert een volledige spec', () => expect(validateSpec(spec)).toEqual([]));
  it('meldt onbekende sleutels en foute waarden', () => {
    const e = validateSpec({ kleur: 'rood', lagen: 0, pui: 'kiosk', top: 'x', foo: 1, est: ['onbekend'], bronnen: ['streetview:1'] });
    expect(e.join('\n')).toMatch(/foo: onbekende sleutel/);
    for (const k of ['kleur', 'lagen', 'pui', 'top', 'est', 'bronnen']) expect(e.some((m) => m.includes(`.${k}:`))).toBe(true);
  });
  it('luifel en reclame mogen null zijn (gezien: geen)', () => expect(validateSpec({ luifel: null, reclame: null })).toEqual([]));
  it('maten vereisen een bron', () => expect(validateSpec({ maten: { breedte: 5 } })[0]).toMatch(/maten.bron/));
});

describe('bestanden in public/straatref', () => {
  const dir = new URL('../public/straatref/', import.meta.url);
  const idx = JSON.parse(fs.readFileSync(new URL('index.json', dir), 'utf8'));
  for (const slug of idx.straten) {
    it(`${slug}.json is geldig en bevat geen beeldmateriaal`, () => {
      const raw = fs.readFileSync(new URL(`${slug}.json`, dir), 'utf8');
      expect(validateFile(JSON.parse(raw))).toEqual([]);
      expect(raw).not.toMatch(/data:image|base64|\.jpe?g|https?:\/\/[^"]*(fbcdn|mapillary\.com\/[^"]*thumb)/i);
    });
  }
});

describe('decodeStreetRefs / applyStreetRefs', () => {
  it('decodeert, laat ongeldige specs vallen en meldt ze', () => {
    const msgs = [];
    const m = decodeStreetRefs({ v: 1, straat: 'X', panden: { [ID]: spec, '0014100010900000': { lagen: 99 } } }, (s) => msgs.push(s));
    expect([...m.keys()]).toEqual([ID]);
    expect(m.get(ID).straat).toBe('X');
    expect(msgs.length).toBe(1);
  });
  it('spec gaat voor fotometing en classificatie', () => {
    const b = { id: ID, fc: [9, 6, 0, 5, 1, 2, 0], ps: { w: '#555555', c: 0.5, m: 'plaster', shop: 0, sc: 0.9 } };
    expect(applyStreetRefs([b, { id: 'x' }], new Map([[ID, spec]]))).toBe(1);
    const fc = decodeFc(b.fc);
    expect(fc).toMatchObject({ facade_style: 'S04', ground_floor_type: 'G02', facade_top: 'lijstgevel', floor_count: 4 });
    expect(photoFacadeChoice(b.ps)).toMatchObject({ material: 'brick', source: 'photo' });
    expect(photoLayout(b.ps).shop).toBe(true);
    expect(frameHex(b.ps)).toBe('#f2efe8');
    expect(gableKind(b)).toBe('lijst');
    expect(b.sr).toBe(spec);
  });
  it('landmarks krijgen alleen gegevens (b.sr), geen fc/ps', () => {
    const b = { id: ID, landmark: 'stadhuis' };
    applyStreetRefs([b], new Map([[ID, spec]]));
    expect(b.sr).toBeTruthy();
    expect(b.fc).toBeUndefined();
    expect(b.ps).toBeUndefined();
  });
  it('fcWithSpec maakt een fc zonder classificatie', () => {
    expect(decodeFc(fcWithSpec(null, { pui: 'horeca' }))).toMatchObject({ ground_floor_type: 'G04' });
  });
  it('psWithSpec: pui woon zet winkelpui uit', () => {
    expect(photoLayout(psWithSpec({ w: '#aa5533', c: 1 }, { pui: 'woon' })).shop).toBe(false);
  });
});

describe('indeling en geveltop', () => {
  it('vaste raamassen en verdiepingen op de straatgevel', () => {
    const { bays, floors } = specLayout(spec);
    const L = layoutPlane({ len: 8, eave: 14 }, { style: 'S04', gType: 1, id: ID, bays, floors });
    expect(L.nBays).toBe(3);
    expect(L.floors).toBe(3);
  });
  it('zonder spec beslist de generator', () => expect(specLayout(null)).toEqual({ bays: null, floors: null }));
  it('top plat = geen geveltop; geen top = geen mening', () => {
    expect(specGable({ top: 'plat' })).toBeNull();
    expect(specGable({})).toBeUndefined();
    expect(gableKind({ id: 'a', sr: { top: 'trap' }, bouwjaar: 1990 })).toBe('trap');
  });
  it('Grote Markt: plein-sleutel kiest de wandstijl of de generator', () => {
    const entry = { side: 'N', name: null };
    expect(styleFor(entry, { bouwjaar: 1960 })).toBe('noordwand');
    expect(styleFor(entry, { bouwjaar: 1960, sr: { plein: 'gen' } })).toBeNull();
    expect(styleFor(entry, { bouwjaar: 1700, sr: { plein: 'zuidwand' } })).toBe('zuidwand');
    expect(styleFor(entry, { landmark: 'stadhuis', sr: { plein: 'gen' } })).toBe('stadhuis');
  });
});

describe('gevelreclame', () => {
  const inside = (b, x, z) => pointInPolygon([x, z], b.footprint);
  it('koppelt aan een OSM-poi met dezelfde naam, anders een nieuwe poi in het pand', () => {
    const a = { id: 'a', footprint: sq, sr: { reclame: { tekst: 'HEMA' } } };
    const b = { id: 'b', footprint: sq.map(([x, z]) => [x + 20, z]), sr: { reclame: { tekst: 'Bakker Bart', kind: 'bakery' } } };
    const pois = [{ name: 'Hema', kind: 'shop', x: 4, z: 6 }];
    const r = signPoisWithSpecs(pois, [a, b], inside);
    expect(r).toMatchObject({ added: 1, linked: 1 });
    expect(r.pois[0].sr.tekst).toBe('HEMA');
    expect(r.pois[1]).toMatchObject({ name: 'Bakker Bart', kind: 'bakery', specOf: 'b' });
    expect(inside(b, r.pois[1].x, r.pois[1].z)).toBe(true);
    expect(pois[0].sr).toBeUndefined(); // origineel ongemoeid
  });
  it('bordstijl volgt de spec', () => {
    const base = { bg: '#000000', fg: '#ffffff', shape: 'rect', mount: 'flat', height: 1.1 };
    expect(signStyleWithSpec(base, { tekst: 'x', vorm: 'letters', fg: '#cc0000' })).toMatchObject({ shape: 'letters', bg: null, fg: '#cc0000' });
    expect(signStyleWithSpec(base, { tekst: 'x', vorm: 'uithang' })).toMatchObject({ mount: 'blade', height: 0.9 });
    expect(signStyleWithSpec(base, null)).toBe(base);
  });
});

describe('awningQuads (bouwkit)', () => {
  const edge = { a: [0, 0], u: [1, 0], n: [0, 1], length: 6 };
  it('zonnescherm: schuin doek + valletje, naar buiten en binnen de gevelbreedte', () => {
    const q = awningQuads(edge, { kleur: '#aa0000' });
    expect(q.length).toBe(2);
    const xs = q.flatMap((d) => [d.pos[0], d.pos[3], d.pos[6], d.pos[9]]);
    expect(Math.min(...xs)).toBeCloseTo(0.3);
    expect(Math.max(...xs)).toBeCloseTo(5.7);
    const zs = q[0].pos.filter((_, i) => i % 3 === 2);
    expect(Math.max(...zs)).toBeCloseTo(1.1);
    expect(q[0].pos[1]).toBeGreaterThan(q[0].pos[7]); // loopt af naar buiten
  });
  it('strepen wisselen van kleur; te smal = niets', () => {
    const q = awningQuads(edge, { kleur: '#aa0000', streep: '#ffffff' });
    expect(new Set(q.map((d) => d.color))).toEqual(new Set(['#aa0000', '#ffffff']));
    expect(awningQuads({ ...edge, length: 0.7 }, { kleur: '#aa0000' })).toEqual([]);
  });
  it('vaste luifel ligt vlak op 2,9 m', () => {
    const q = awningQuads(edge, { kleur: '#333333', type: 'luifel', breedte: 4 });
    expect(q[0].pos.filter((_, i) => i % 3 === 1).every((y) => y === 2.9)).toBe(true);
  });
});
