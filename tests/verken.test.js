import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { unpackCity } from '../src/lib/cityPack.js';
import { insideRing } from '../src/lib/playArea.js';
import { LANDMARKS } from '../src/lib/verkenLandmarks.js';
import { VERBETERINGEN } from '../src/lib/verbeteringen.js';
import {
  validateLandmarks, playableLandmarks, spawnQuery, viewQuery, walkFromText, viewFromText, parsePandDoc, pandItems,
  changelogItems, manualItems, mergeImprovements, loadDiscovered, saveDiscovered, discoverAt,
  discoveredCount, matcher, formatDateNl, placeName, addToGallery, headingTo, CATEGORY,
} from '../src/lib/verken.js';

const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
const inPlay = (x, z) => insideRing(city.playArea, x, z);
const placements = JSON.parse(readFileSync('public/models/placements.json', 'utf8'));
const docs = Object.fromEntries(readdirSync('docs/panden').filter((f) => f.endsWith('.md')).map((f) => [`docs/panden/${f}`, readFileSync(`docs/panden/${f}`, 'utf8')]));

describe('landmarks', () => {
  it('minstens 25, allemaal geldig en binnen het speelgebied', () => {
    expect(LANDMARKS.length).toBeGreaterThanOrEqual(25);
    expect(validateLandmarks(LANDMARKS, { inPlay })).toEqual([]);
    expect(playableLandmarks(LANDMARKS, inPlay).length).toBe(LANDMARKS.length);
  });
  it('loopspawn kijkt naar het landmark', () => {
    for (const l of LANDMARKS) {
      const h = headingTo(l.walk[0], l.walk[1], l.at[0], l.at[1]);
      const d = Math.abs(Math.atan2(Math.sin(h - l.walk[2]), Math.cos(h - l.walk[2])));
      expect(d, l.id).toBeLessThan(0.05);
    }
  });
  it('elke categorie heeft een pictogram; de voorbeelden uit de wens staan erin', () => {
    for (const l of LANDMARKS) expect(CATEGORY[l.cat]?.icon, l.id).toBeTruthy();
    const ids = new Set(LANDMARKS.map((l) => l.id));
    for (const id of ['martinitoren', 'aakerk', 'forum', 'stadhuis', 'goudkantoor', 'grotemarkt', 'vismarkt', 'korenbeurs', 'academiegebouw', 'museum', 'station', 'paviljoen']) expect(ids.has(id), id).toBe(true);
  });
  it('validatie vangt fouten', () => {
    const bad = { id: 'x', name: 'X', cat: 'onzin', text: 'kort', at: [0, 0], walk: [1e6, 0, 0], view: { pos: [0, 1, 0], look: [1, 1, 1], fov: 500 } };
    const errs = validateLandmarks([bad], { inPlay });
    expect(errs.some((e) => e.includes('categorie'))).toBe(true);
    expect(errs.some((e) => e.includes('buiten'))).toBe(true);
    expect(errs.some((e) => e.includes('fov'))).toBe(true);
  });
});

describe('spawn-teksten', () => {
  it('loopspawn en standpunt uit tekst', () => {
    expect(walkFromText('Spawn: `?x=-153.9&z=273.4&h=4.28` (voor)')).toEqual([-153.9, 273.4, 4.28]);
    expect(walkFromText('?x=5&z=98')).toEqual([5, 98, 0]);
    expect(viewFromText('`?campos=-140.25,6.3,267.19&look=-181.2,6.3,285.85&fov=30.7`')).toEqual({ pos: [-140.25, 6.3, 267.19], look: [-181.2, 6.3, 285.85], fov: 30.7 });
    expect(viewFromText('1 foto:x.jpg campos=36.65,30.62,52.79 look=120.56,42.10,-0.38 fov=59.1 up=-0.1,0.99,0.04')).toEqual({ pos: [36.65, 30.62, 52.79], look: [120.56, 42.1, -0.38], fov: 59.1 });
    expect(viewFromText('campos=1,2,3 look=4,5,6 fov=17.5 up=0.092,0.994,-0.056')?.fov).toBe(17.5);
    expect(walkFromText('niets')).toBeNull();
  });
  it('query-bouwers', () => {
    expect(spawnQuery([1.234, -5, 2])).toBe('?x=1.23&z=-5&h=2');
    expect(viewQuery({ pos: [1, 2, 3], look: [4, 5, 6], fov: 50 })).toBe('?campos=1,2,3&look=4,5,6&fov=50');
  });
  it('pand-document: Korenbeurs', () => {
    const d = parsePandDoc(docs['docs/panden/korenbeurs.md']);
    expect(d.title).toMatch(/Korenbeurs/);
    expect(d.walk).toEqual([-153.9, 273.4, 4.28]);
    expect(d.view.pos).toEqual([-140.25, 6.3, 267.19]);
  });
});

describe('verbeteringen', () => {
  it('elk gebakken pand uit placements.json krijgt een item binnen het speelgebied', () => {
    const items = pandItems(placements, docs, { korenbeurs: '2026-12-18' });
    expect(items.length).toBe(placements.panden.length);
    for (const it of items) {
      expect(it.walk, it.id).toBeTruthy();
      expect(inPlay(it.walk[0], it.walk[1]), it.id).toBe(true);
      expect(it.title.length).toBeGreaterThan(2);
    }
    expect(items.find((i) => i.id === 'pand:korenbeurs').date).toBe('2026-12-18');
  });
  it('pand zonder document valt terug op een standpunt voor het anker', () => {
    const [it] = pandItems({ panden: [{ naam: 'test-pand', bron: 'docs/panden/bestaat-niet.md', delen: [{ anker: [10, 20], richting: 90 }] }] });
    expect(it.view.pos[0]).toBeCloseTo(24, 5);
    expect(it.view.pos[2]).toBeCloseTo(20, 5);
    expect(it.title).toBe('Test pand');
  });
  it('changelog: alleen regels met een spawn', () => {
    const log = { days: [{ date: '2026-12-18', entries: [
      { hash: 'a', date: '2026-12-18', type: 'feat', text: 'plantsoen festival (?festival=0)', spawn: '?x=-735&z=-552&h=2.4' },
      { hash: 'b', date: '2026-12-18', type: 'fix', text: 'zonder plek' },
      { hash: 'c', date: '2026-12-17', type: 'feat', text: 'bord bij ?x=1&z=2&h=0' },
    ] }] };
    const items = changelogItems(log);
    expect(items.map((i) => i.id)).toEqual(['log:a', 'log:c']);
    expect(items[0].walk).toEqual([-735, -552, 2.4]);
    expect(items[1].title).toBe('bord bij');
  });
  it('handmatige lijst: geldig, binnen het speelgebied, unieke ids', () => {
    const ids = new Set();
    for (const it of VERBETERINGEN) {
      expect(ids.has(it.id), it.id).toBe(false); ids.add(it.id);
      expect(it.date, it.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(it.walk || it.view, it.id).toBeTruthy();
      if (it.walk) expect(inPlay(it.walk[0], it.walk[1]), it.id).toBe(true);
      if (it.view) expect(inPlay(it.view.pos[0], it.view.pos[2]), it.id).toBe(true);
      expect(it.text, it.id).not.toMatch(/[\/`?]|\.js/);
    }
  });
  it('samenvoegen: ontdubbelen, filter, nieuwste eerst', () => {
    const a = manualItems([{ id: 'x', title: 'X', date: '2026-12-01' }, { id: 'y', title: 'Y', date: '2026-12-10' }]);
    const p = [{ id: 'pand:p', kind: 'pand', title: 'P', date: '2026-12-05', order: 0 }, { id: 'pand:q', kind: 'pand', title: 'Q', date: null, order: 1 }];
    expect(mergeImprovements([a, p, a]).map((i) => i.id)).toEqual(['hand:y', 'pand:p', 'hand:x', 'pand:q']);
    expect(mergeImprovements([a, p], 'pand').map((i) => i.id)).toEqual(['pand:p', 'pand:q']);
    expect(mergeImprovements([a, p], 'systeem').length).toBe(2);
  });
});

describe('ontdekken', () => {
  const list = [{ id: 'a', at: [0, 0], walk: [50, 0, 0] }, { id: 'b', at: [500, 500], walk: [520, 500, 0] }];
  it('vinkje binnen de straal van doel of loopspawn, maar één keer', () => {
    const set = new Set();
    expect(discoverAt(set, list, 200, 200).length).toBe(0);
    expect(discoverAt(set, list, 60, 10).map((i) => i.id)).toEqual(['a']);
    expect(discoverAt(set, list, 60, 10).length).toBe(0);
    expect(discoveredCount(set, list)).toEqual({ n: 1, total: 2 });
  });
  it('opslag: lezen/schrijven, rommel = leeg, onbekende ids tellen niet mee', () => {
    const set = loadDiscovered(saveDiscovered(new Set(['b', 'weg'])));
    expect([...set].sort()).toEqual(['b', 'weg']);
    expect(discoveredCount(set, list).n).toBe(1);
    expect(loadDiscovered('{kapot').size).toBe(0);
    expect(loadDiscovered(null).size).toBe(0);
  });
});

describe('zoeken en ansichtkaart', () => {
  it('zoekt op losse woorden zonder accenten', () => {
    const m = matcher('der aa');
    expect(m('Der Aa-kerk')).toBe(true);
    expect(matcher('aakerk')('Der Aa-kerk')).toBe(true);
    expect(matcher('museum gron')('Groninger Museum')).toBe(true);
    expect(matcher('forum')('Martinitoren')).toBe(false);
  });
  it('datum en plaatsnaam', () => {
    expect(formatDateNl({ y: 2026, m: 12, d: 18 })).toBe('18 december 2026');
    expect(placeName(LANDMARKS, 104, 30)).toBe('Martinitoren');
    expect(placeName(LANDMARKS, 2000, 2000, 'Hoendiep')).toBe('Hoendiep');
    expect(placeName(LANDMARKS, 2000, 2000)).toBe('Groningen');
  });
  it('galerij houdt de nieuwste kaarten', () => {
    let g = [];
    for (let i = 0; i < 15; i++) g = addToGallery(g, { i }, 12);
    expect(g.length).toBe(12);
    expect(g[0].i).toBe(14);
  });
});

describe('spelersteksten', () => {
  it('pandteksten zonder paden, bestandsnamen of maten', () => {
    for (const it of pandItems(placements, docs)) {
      expect(it.text, it.id).not.toMatch(/[\/`]|\.mjs|\.md|\.glb|docs|scripts|public/);
      expect(it.text, it.id).toMatch(/^Nagebouwd naar foto's/);
    }
  });
  it('changelogtekst zonder paden', () => {
    const [it] = changelogItems({ days: [{ entries: [{ hash: 'h', date: '2026-12-18', text: 'park (lib/plantsoen.js plantsoenShapes) in src/plantsoen.js klaar', spawn: '?x=1&z=2&h=0' }] }] });
    expect(it.text).toBe('Park in klaar');
  });
});
