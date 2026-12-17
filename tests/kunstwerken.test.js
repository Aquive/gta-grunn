import { describe, it, expect } from 'vitest';
import { parseOsmXml, extractProps } from '../src/lib/osm.js';
import { ORIGIN } from '../src/lib/coords.js';
import { artworkFromTags, parseYear, artistFromDesc, enrichArtworks, placeArtworks, artShape, artMaterial, isPeerd, artScale, artCollision, signatureShape } from '../src/lib/kunstwerken.js';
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

describe('eigen silhouetten', () => {
  it('bekende beelden op naam of qid', () => {
    expect(artShape({ type: 'bust', name: 'Aletta Jacobs' })).toBe('aletta');
    expect(artShape({ type: 'bust', name: 'Carl von Rabenhaupt' })).toBe('rabenhaupt');
    expect(artShape({ type: 'sculpture', name: 'Meeuw', qid: 'Q83969202' })).toBe('meeuw');
    expect(artShape({ type: 'sculpture', qid: 'Q83969202' })).toBe('meeuw');
    expect(artShape({ type: 'statue', name: 'Veulen' })).toBe('veulen');
    expect(artShape({ type: 'sculpture', name: 'Wuivend Riet' })).toBe('riet');
    expect(artShape({ type: 'bust', name: 'Beeld voor de Vishoek' })).toBe('bust');
    expect(artMaterial({ type: 'bust', name: 'Aletta Jacobs' })).toBe('brons');
    expect(artMaterial({ type: 'sculpture', name: 'Wuivend Riet' })).toBe('cortenstaal');
  });
  it('geometrie van elk silhouet is gekleurd, staat op de grond en verschilt van de generieke vorm', () => {
    const c = { sokkel: ART_COLOURS.sokkel, beeld: ART_COLOURS.brons };
    const generic = artGeometry('bust', c).attributes.position.count;
    for (const s of ['aletta', 'rabenhaupt', 'meeuw', 'veulen', 'riet', 'wallplate']) {
      const g = artGeometry(s, c, 0.4);
      g.computeBoundingBox();
      expect(g.attributes.color.count).toBe(g.attributes.position.count);
      expect(g.boundingBox.min.y).toBeGreaterThanOrEqual(-0.01);
      expect(g.boundingBox.max.y).toBeGreaterThan(1.5);
    }
    expect(artGeometry('aletta', c).attributes.position.count).not.toBe(generic);
    const r = artGeometry('rabenhaupt', c); r.computeBoundingBox();
    expect(r.boundingBox.max.y).toBeGreaterThan(3.5);
  });
  it('het Peerd is lichter en warmer brons', () => {
    expect(ART_COLOURS.brons).not.toBe('#5b4a2e');
    const n = parseInt(ART_COLOURS.brons.slice(1, 3), 16);
    expect(n).toBeGreaterThan(0x6a);
  });
});

describe('kunstwerk als way', () => {
  const D = 0.00004;
  const wayXml = `<osm>
   <node id="1" lat="${lat}" lon="${lon}"/><node id="2" lat="${lat}" lon="${lon + 3 * D}"/><node id="3" lat="${lat + D}" lon="${lon + 3 * D}"/><node id="4" lat="${lat + D}" lon="${lon}"/>
   <way id="9"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>${tag('tourism', 'artwork')}${tag('artwork_type', 'sculpture')}${tag('name', 'Wuivend Riet')}</way>
   <way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="1"/>${tag('tourism', 'artwork')}${tag('artwork_type', 'architecture')}</way>
  </osm>`;
  it('middelpunt en omvang van de way; architecture valt af', () => {
    const props = extractProps(parseOsmXml(wayXml), [], bounds).filter((p) => p.kind === 'kunst');
    expect(props).toHaveLength(1);
    expect(props[0]).toMatchObject({ name: 'Wuivend Riet', type: 'sculpture' });
    expect(props[0].sz).toBeGreaterThanOrEqual(4);
    expect(Math.abs(props[0].x)).toBeLessThan(10);
  });
  it('dubbel met een node-kunstwerk in de buurt geeft er een', () => {
    const both = wayXml.replace('</osm>', `<node id="20" lat="${lat + D / 2}" lon="${lon + 1.5 * D}">${tag('tourism', 'artwork')}${tag('artwork_type', 'sculpture')}${tag('name', 'Wuivend Riet')}</node></osm>`);
    expect(extractProps(parseOsmXml(both), [], bounds).filter((p) => p.kind === 'kunst')).toHaveLength(1);
  });
});

describe('mozaïek en muurschildering tegen de gevel', () => {
  const roads = [{ id: 1, group: 'road', width: 8, points: [[-50, 0], [50, 0]] }];
  const buildings = [{ footprint: [[20, 10], [30, 10], [30, 20], [20, 20], [20, 10]] }];
  const placer = createPlacer(roads, buildings);
  it('binnen 3 m van een gevel: tegen de gevel, voorkant van het pand af', () => {
    const [a] = placeArtworks([{ kind: 'kunst', type: 'mural', x: 25, z: 8 }], placer); // 2 m onder de zuidgevel (z = 10)
    expect(a.wall).toBe(1);
    expect(a.z).toBeCloseTo(9.96, 1);
    expect(a.x).toBeCloseTo(25, 1);
    expect(Math.cos(a.rot)).toBeLessThan(-0.99); // kijkt naar -z, de straat op
    expect(placer.footprintAt(a.x, a.z)).toBeNull();
  });
  it('mozaïek vanuit een punt in het pand komt ook op de gevel', () => {
    const [a] = placeArtworks([{ kind: 'kunst', type: 'mosaic', x: 20.5, z: 15 }], placer);
    expect(a.wall).toBe(1);
    expect(a.x).toBeCloseTo(19.96, 1);
    expect(Math.sin(a.rot)).toBeLessThan(-0.99); // kijkt naar -x
  });
  it('verder dan 3 m: vrijstaand bord zoals voorheen', () => {
    const [a] = placeArtworks([{ kind: 'kunst', type: 'mural', x: 25, z: 5.5 }], placer);
    expect(a.wall).toBeUndefined();
  });
  it('buildKunst: wandplaat krijgt geen botsvlak en blijft binnen 2 meshes', () => {
    const city = { roads, buildings, props: [{ kind: 'kunst', type: 'mural', x: 25, z: 8 }, { kind: 'kunst', type: 'statue', x: 0, z: 10 }] };
    const k = buildKunst(city);
    expect(k.items).toHaveLength(2);
    expect(k.collisionPolygons).toHaveLength(1);
    expect(k.group.children.length).toBeLessThanOrEqual(2);
  });
});

describe('Sint-Joris, botsvlakken en paardenhals', () => {
  it('Sint-Joris en de draak: eigen vorm, patina, ongeschaald', () => {
    const a = { type: 'sculpture', name: 'Sint-Joris en de draak', qid: 'Q2037101', sz: 9 };
    expect(artShape(a)).toBe('joris');
    expect(artMaterial(a)).toBe('koper');
    expect(artScale('joris', a)).toBe(1);
    expect(signatureShape({ qid: 'Q2037101' })).toBe('joris');
    const g = artGeometry('joris', { sokkel: ART_COLOURS.sokkel, beeld: ART_COLOURS.koper });
    g.computeBoundingBox();
    expect(g.boundingBox.min.y).toBeGreaterThanOrEqual(0);
    expect(g.boundingBox.max.y).toBeGreaterThan(3.5);   // blok 1,3 + Joris ~2,5
    expect(g.boundingBox.max.x - g.boundingBox.min.x).toBeGreaterThan(4.5);
  });
  it('botsvlak volgt de voet van het beeld (en de schaal van het riet)', () => {
    expect(artCollision('rabenhaupt')).toEqual([0.65, 0.65, 0, 0]);
    expect(artScale('riet', { sz: 6 })).toBeCloseTo(1.714, 2);
    expect(artCollision('riet', 0, artScale('riet', { sz: 6 }))[0]).toBeCloseTo(1.2, 1);
    expect(artCollision('riet', 0, 1)[0]).toBeCloseTo(0.7, 5);
    expect(artCollision('peerd')[2]).toBeCloseTo(0.35, 5); // plint ligt verschoven
  });
  it('botsvlak past binnen het beeld: voet van elke vorm ≥ botsvlak − 5 cm', () => {
    for (const [shape, v] of [['rabenhaupt', 0], ['peerd', 0], ['joris', 0], ['riet', 0], ['veulen', 0], ['aletta', 0], ['meeuw', 0], ['statue', 0], ['sculpture', 0], ['sculpture', 0.4], ['sculpture', 0.7]]) {
      const g = artGeometry(shape, { sokkel: ART_COLOURS.sokkel, beeld: ART_COLOURS.brons }, v);
      g.computeBoundingBox();
      const [hx, hz, ox, oz] = artCollision(shape, v, 1);
      const bb = g.boundingBox;
      expect(ox - hx).toBeGreaterThanOrEqual(bb.min.x - 0.15);
      expect(ox + hx).toBeLessThanOrEqual(bb.max.x + 0.15);
      expect(oz - hz).toBeGreaterThanOrEqual(bb.min.z - 0.15);
      expect(oz + hz).toBeLessThanOrEqual(bb.max.z + 0.15);
    }
  });
  it('Peerd: de hals is gebogen (niet één rechte lijn) en loopt omhoog', async () => {
    const { neckPoints } = await import('../src/lib/kunstModels.js');
    const p = neckPoints(8);
    expect(p[8][1]).toBeGreaterThan(p[0][1] + 0.5);
    const mid = p[4], a = p[0], b = p[8];
    const lineY = (a[1] + b[1]) / 2;
    expect(mid[1] - lineY).toBeGreaterThan(0.1); // buigt boven de rechte lijn uit (boog)
  });
});
