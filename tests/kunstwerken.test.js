import { describe, it, expect } from 'vitest';
import { parseOsmXml, extractProps } from '../src/lib/osm.js';
import { ORIGIN } from '../src/lib/coords.js';
import { artworkFromTags, parseYear, artistFromDesc, enrichArtworks, placeArtworks, artShape, artMaterial, isPeerd } from '../src/lib/kunstwerken.js';
import { createPlacer } from '../src/lib/placement.js';
import { artInfo } from '../src/lib/kunstItems.js';
import { artGeometry, ART_COLOURS } from '../src/lib/kunstModels.js';
import { buildKunst } from '../src/kunst.js';

const lat = ORIGIN.lat, lon = ORIGIN.lon;
const tag = (k, v) => `<tag k="${k}" v="${v}"/>`;
const xml = `<osm>
 <node id="1" lat="${lat}" lon="${lon}">${tag('tourism', 'artwork')}${tag('artwork_type', 'statue')}${tag('name', 'Peerd van Ome Loeks')}${tag('wikidata', 'Q2676704')}</node>
 <node id="2" lat="${lat}" lon="${lon + 0.0001}">${tag('tourism', 'artwork')}${tag('artwork_type', 'graffiti')}</node>
 <node id="3" lat="${lat}" lon="${lon + 0.0002}">${tag('tourism', 'artwork')}${tag('artwork_type', 'bust')}${tag('name', 'Aletta Jacobs')}${tag('artist_name', 'Test')}${tag('start_date', '1984-09-24')}</node>
 <node id="4" lat="${lat}" lon="${lon + 0.0003}">${tag('tourism', 'artwork')}${tag('artwork_type', 'street_art')}</node>
</osm>`;
const bounds = { minX: -500, maxX: 500, minZ: -500, maxZ: 500 };

describe('artworkFromTags', () => {
  it('leest type, naam, kunstenaar, jaar, wikidata en materiaal', () => {
    expect(artworkFromTags({ tourism: 'artwork', artwork_type: 'sculpture', name: 'Ram', artist_name: 'Jan van Baren', start_date: '1977', wikidata: 'Q1', material: 'bronze' }))
      .toEqual({ type: 'sculpture', name: 'Ram', artist: 'Jan van Baren', year: 1977, qid: 'Q1', material: 'bronze' });
  });
  it('slaat graffiti, street_art, architecture en niet-kunst over', () => {
    for (const t of ['graffiti', 'street_art', 'architecture', 'vase']) expect(artworkFromTags({ tourism: 'artwork', artwork_type: t, name: 'x' })).toBeNull();
    expect(artworkFromTags({ tourism: 'museum' })).toBeNull();
  });
  it('zonder type: beeldhouwwerk als er een aanwijzing is, anders niets', () => {
    expect(artworkFromTags({ tourism: 'artwork', material: 'stone' }).type).toBe('sculpture');
    expect(artworkFromTags({ tourism: 'artwork' })).toBeNull();
  });
  it('kunstenaar "Unknown" telt niet', () => {
    expect(artworkFromTags({ tourism: 'artwork', artwork_type: 'statue', artist_name: 'Unknown' }).artist).toBeUndefined();
  });
});

describe('parseYear / artistFromDesc', () => {
  it('jaartal uit datum', () => {
    expect(parseYear('1984-09-24')).toBe(1984);
    expect(parseYear('~1950')).toBe(1950);
    expect(parseYear('C20')).toBeNull();
    expect(parseYear(undefined)).toBeNull();
  });
  it('kunstenaar uit de Wikidata-omschrijving', () => {
    expect(artistFromDesc('sculptuur van Jan de Baat')).toBe('Jan de Baat');
    expect(artistFromDesc('beeld van W Valk aan Museumbrug in Groningen')).toBe('W Valk');
    expect(artistFromDesc('kunstwerk in de publieke ruimte van Ron Caspers in Groningen, 1994')).toBe('Ron Caspers');
    expect(artistFromDesc('straat in Groningen')).toBeNull();
  });
});

describe('extractProps: kunst', () => {
  const props = extractProps(parseOsmXml(xml), [], bounds).filter((p) => p.kind === 'kunst');
  it('neemt kunstwerken mee met positie, en slaat graffiti/street_art over', () => {
    expect(props.map((p) => p.type)).toEqual(['statue', 'bust']);
    expect(props[0]).toMatchObject({ kind: 'kunst', name: 'Peerd van Ome Loeks', qid: 'Q2676704' });
    expect(props[1]).toMatchObject({ name: 'Aletta Jacobs', artist: 'Test', year: 1984 });
    expect(Number.isFinite(props[0].x) && Number.isFinite(props[0].z)).toBe(true);
  });
  it('laat kunstwerken buiten het speelgebied weg', () => {
    expect(extractProps(parseOsmXml(xml), [], { minX: 900, maxX: 1000, minZ: 900, maxZ: 1000 }).filter((p) => p.kind === 'kunst')).toHaveLength(0);
  });
});

describe('enrichArtworks', () => {
  it('vult jaar, kunstenaar en omschrijving aan; OSM gaat voor', () => {
    const props = [{ kind: 'kunst', qid: 'Q2676704', name: 'Peerd van Ome Loeks' }, { kind: 'kunst', qid: 'Q9', name: 'Eigen', year: 2000, artist: 'OSM' }, { kind: 'bench' }];
    const items = [{ q: 'Q2676704', nl: 'Peerd', desc: 'sculptuur van Jan de Baat', inception: 1959 }, { q: 'Q9', nl: 'Anders', desc: 'beeld van Iemand', inception: 1900 }];
    expect(enrichArtworks(props, items)).toBe(2);
    expect(props[0]).toMatchObject({ name: 'Peerd van Ome Loeks', year: 1959, artist: 'Jan de Baat', desc: 'sculptuur van Jan de Baat' });
    expect(props[1]).toMatchObject({ name: 'Eigen', year: 2000, artist: 'OSM' });
  });
});

describe('vorm en materiaal', () => {
  it('Peerd herkend op qid of naam, mosaic/mural = plaat', () => {
    expect(isPeerd({ qid: 'Q2676704' })).toBe(true);
    expect(artShape({ type: 'statue', name: 'Peerd van Ome Loeks' })).toBe('peerd');
    expect(artShape({ type: 'mural' })).toBe('plate');
    expect(artShape({ type: 'bust' })).toBe('bust');
  });
  it('materiaal uit OSM of volgens soort', () => {
    expect(artMaterial({ type: 'sculpture', material: 'stone, messing' })).toBe('brons'); // eerste treffer: messing telt als brons
    expect(artMaterial({ type: 'sculpture', material: 'granite;stone' })).toBe('steen');
    expect(artMaterial({ type: 'sculpture', material: 'bronze' })).toBe('brons');
    expect(artMaterial({ type: 'sculpture', material: 'steel;iron' })).toBe('cortenstaal');
    expect(artMaterial({ type: 'statue' })).toBe('brons');
    expect(artMaterial({ type: 'sculpture' })).toBe('steen');
  });
});

describe('placeArtworks', () => {
  const roads = [{ id: 1, group: 'road', width: 8, points: [[-50, 0], [50, 0]] }];
  const buildings = [{ footprint: [[20, 10], [30, 10], [30, 20], [20, 20], [20, 10]] }];
  const placer = createPlacer(roads, buildings);
  it('laat een beeld naast de weg staan en kijkt naar de weg', () => {
    const [a] = placeArtworks([{ kind: 'kunst', type: 'statue', x: 0, z: 8 }], placer);
    expect(a.z).toBe(8);
    expect(Math.cos(a.rot)).toBeLessThan(-0.99); // naar -z (de weg)
  });
  it('verschuift een beeld op de rijbaan naar de wegrand, nooit erop', () => {
    const out = placeArtworks([{ kind: 'kunst', type: 'statue', x: 0, z: 1 }], placer);
    expect(out).toHaveLength(1);
    expect(placer.onRoadway(out[0].x, out[0].z)).toBe(false);
    expect(Math.abs(out[0].z)).toBeGreaterThan(4);
  });
  it('duwt een beeld uit een gebouw', () => {
    const [a] = placeArtworks([{ kind: 'kunst', type: 'bust', x: 25, z: 15 }], placer);
    expect(placer.footprintAt(a.x, a.z)).toBeNull();
  });
});

describe('artInfo (kaartje)', () => {
  const tr = (k, p = {}) => ({ 'kunst.statue': 'Standbeeld', 'kunst.sculpture': 'Beeldhouwwerk', 'kunst.peerd': 'Standbeeld', 'kunst.text': '{type}{mat}.', 'kunst.mat': ' van {m}', 'kunst.unnamed': 'Naamloos {type}', 'kunst.src': 'bron', 'kunst.lic': 'lic' }[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => p[n] ?? '');
  it('naam, kunstenaar en jaar', () => {
    const i = artInfo({ type: 'statue', name: 'Het Denkstertje', artist: 'Wladimir de Vries', year: 1960, material: 'bronze' }, tr);
    expect(i).toMatchObject({ titel: 'Het Denkstertje', kunstenaar: 'Wladimir de Vries', bouwjaar: 1960 });
    expect(i.omschrijving).toBe('Standbeeld van brons.');
  });
  it('zonder naam een omschrijvende titel; Wikidata-omschrijving gaat voor in de tekst', () => {
    expect(artInfo({ type: 'sculpture' }, tr).titel).toBe('Naamloos beeldhouwwerk');
    expect(artInfo({ type: 'statue', desc: 'sculptuur van Jan de Baat' }, tr).omschrijving).toBe('Sculptuur van Jan de Baat.');
  });
});

describe('geometrie en buildKunst', () => {
  it('elke vorm geeft een gesloten geometrie met kleur en de juiste hoogte', () => {
    const c = { sokkel: ART_COLOURS.sokkel, beeld: ART_COLOURS.brons };
    for (const s of ['peerd', 'statue', 'bust', 'sculpture', 'installation', 'plate']) {
      const g = artGeometry(s, c, 0.4);
      g.computeBoundingBox();
      expect(g.attributes.color.count).toBe(g.attributes.position.count);
      expect(g.boundingBox.min.y).toBeGreaterThanOrEqual(-0.01);
      expect(g.boundingBox.max.y).toBeGreaterThan(1.5);
    }
  });
  it('Peerd: paard met man ernaast (breder dan een enkel beeld, man 1,7 m naast het paard)', () => {
    const g = artGeometry('peerd', { sokkel: '#999999', beeld: '#553311' });
    g.computeBoundingBox();
    expect(g.boundingBox.max.x - g.boundingBox.min.x).toBeGreaterThan(1.8);
    expect(g.boundingBox.max.z - g.boundingBox.min.z).toBeGreaterThan(3);
  });
  it('buildKunst: ≤ 2 draw calls, geen beeld op de rijbaan, botsvlakken per beeld', () => {
    const city = {
      roads: [{ id: 1, group: 'road', width: 8, points: [[-50, 0], [50, 0]] }], buildings: [],
      props: [{ kind: 'kunst', type: 'statue', name: 'A', x: 0, z: 10, material: 'bronze' }, { kind: 'kunst', type: 'sculpture', x: 10, z: 12 },
        { kind: 'kunst', type: 'statue', name: 'Peerd van Ome Loeks', qid: 'Q2676704', x: 20, z: 0.5 }, { kind: 'kunst', type: 'mural', x: -20, z: -10 }, { kind: 'bench', x: 1, z: 1 }],
    };
    const k = buildKunst(city);
    expect(k.group.children.length).toBeLessThanOrEqual(2);
    expect(k.items).toHaveLength(4);
    expect(k.collisionPolygons).toHaveLength(4);
    const placer = createPlacer(city.roads, []);
    for (const a of k.items) expect(placer.onRoadway(a.x, a.z)).toBe(false);
  });
});
