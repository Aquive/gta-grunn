import { describe, it, expect } from 'vitest';
import { buildingTagsOf, colourToHex, useOf, COLOUR_NAMES, linkOsmTags } from '../src/lib/osmBuildingTags.js';

describe('colourToHex', () => {
  it('hex kort en lang, hoofdletterongevoelig', () => {
    expect(colourToHex('#ab3')).toBe('#aabb33');
    expect(colourToHex('#AABB33')).toBe('#aabb33');
    expect(colourToHex(' #a0522d ')).toBe('#a0522d');
  });
  it('CSS-kleurnamen via een tabel van 40 namen', () => {
    expect(Object.keys(COLOUR_NAMES)).toHaveLength(40);
    expect(colourToHex('red')).toBe('#cc0000');
    expect(colourToHex('White')).toBe('#ffffff');
    expect(colourToHex('light_grey')).toBe(colourToHex('lightgrey'));
  });
  it('onbekend of ongeldig → undefined', () => {
    expect(colourToHex('bloedrood')).toBeUndefined();
    expect(colourToHex('#ab')).toBeUndefined();
    expect(colourToHex('')).toBeUndefined();
    expect(colourToHex(undefined)).toBeUndefined();
  });
});

describe('buildingTagsOf', () => {
  it('neemt kleur en materiaal van gevel en dak over', () => {
    expect(buildingTagsOf({
      building: 'yes', 'building:colour': '#ab3', 'building:material': 'brick',
      'roof:colour': 'red', 'roof:material': 'roof_tiles',
    })).toEqual({ colour: '#aabb33', material: 'brick', roofColour: '#cc0000', roofMaterial: 'roof_tiles' });
  });
  it('laat afwezige en onbekende velden weg (geen null)', () => {
    expect(buildingTagsOf({ building: 'yes', 'building:colour': 'bloedrood' })).toEqual({});
    expect(buildingTagsOf({ 'building:material': 'Plaster' })).toEqual({ material: 'plaster' });
    expect(buildingTagsOf({})).toEqual({});
    expect(buildingTagsOf(undefined)).toEqual({});
  });
  it('materiaal: alleen woord-tekens, eerste waarde bij een lijst', () => {
    expect(buildingTagsOf({ 'building:material': 'brick;glass' })).toEqual({ material: 'brick' });
    expect(buildingTagsOf({ 'roof:material': '<script>' })).toEqual({});
  });
  it('soort (taak 45): kerk via building=church/chapel of amenity=place_of_worship, pakhuis via building=warehouse', () => {
    expect(buildingTagsOf({ building: 'church' })).toEqual({ kind: 'church' });
    expect(buildingTagsOf({ building: 'yes', amenity: 'place_of_worship' })).toEqual({ kind: 'church' });
    expect(buildingTagsOf({ building: 'warehouse' })).toEqual({ kind: 'warehouse' });
    expect(buildingTagsOf({ building: 'house' })).toEqual({});
  });
});

describe('useOf', () => {
  it('horeca-poi wint, dan winkel (BAG of poi), dan meerderheid wonen/kantoor, anders overig', () => {
    expect(useOf(['woonfunctie', 'winkelfunctie'], ['horeca'])).toBe('horeca');
    expect(useOf(['woonfunctie', 'woonfunctie', 'winkelfunctie'], [])).toBe('winkel');
    expect(useOf(['woonfunctie'], ['winkel'])).toBe('winkel');
    expect(useOf(['woonfunctie', 'woonfunctie', 'kantoorfunctie'], [])).toBe('wonen');
    expect(useOf(['kantoorfunctie', 'kantoorfunctie', 'woonfunctie'], [])).toBe('kantoor');
    expect(useOf(['onderwijsfunctie'], [])).toBe('overig');
  });
  it('meervoudig gebruiksdoel met komma telt elk doel', () => {
    expect(useOf(['woonfunctie,winkelfunctie'], [])).toBe('winkel');
  });
  it('niets bekend → undefined', () => {
    expect(useOf([], [])).toBeUndefined();
  });
});

describe('linkOsmTags', () => {
  const sq = (x, z, s = 10) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];
  it('zet tags op het BAG-pand dat het OSM-centroid bevat; landmarks en panden met eigen tags blijven ongemoeid', () => {
    const osm = [
      { footprint: sq(0, 0), tags: { colour: '#ffffff', material: 'plaster' } },
      { footprint: sq(100, 0), tags: { colour: '#000000' } },
      { footprint: sq(0, 0, 4), landmark: 'x', tags: { colour: '#cc0000' } },
    ];
    const bag = [{ id: 'a', footprint: sq(-5, -5, 20) }, { id: 'b', footprint: sq(50, 50) }];
    expect(linkOsmTags(osm, bag)).toEqual({ colour: 1, material: 1, roofColour: 0, roofMaterial: 0, kind: 0, buildings: 1 });
    expect(bag[0]).toMatchObject({ colour: '#ffffff', material: 'plaster' });
    expect(bag[1]).not.toHaveProperty('colour');
  });
});

import { poiKindOf } from '../src/lib/osmBuildingTags.js';
import { parseOsmXml, osmPois, buildCity } from '../src/lib/osm.js';

describe('poi\'s en tags uit OSM-XML', () => {
  const xml = `<osm>
    <node id="1" lat="53.2194" lon="6.5665"><tag k="amenity" v="cafe"/></node>
    <node id="2" lat="53.2195" lon="6.5666"><tag k="shop" v="books"/></node>
    <node id="3" lat="53.2194" lon="6.5667"/>
    <node id="4" lat="53.2195" lon="6.5667"/>
    <way id="10"><nd ref="1"/><nd ref="3"/><nd ref="4"/><nd ref="2"/><nd ref="1"/>
      <tag k="building" v="yes"/><tag k="building:material" v="plaster"/><tag k="roof:colour" v="black"/></way>
  </osm>`;
  it('poiKindOf', () => {
    expect(poiKindOf({ amenity: 'restaurant' })).toBe('horeca');
    expect(poiKindOf({ shop: 'bakery' })).toBe('winkel');
    expect(poiKindOf({ amenity: 'bench' })).toBeUndefined();
  });
  it('nodes krijgen poi, gebouwen tags; osmPois projecteert', () => {
    const data = parseOsmXml(xml);
    expect(data.nodes.get('1').poi).toBe('horeca');
    expect(data.nodes.get('3').poi).toBeUndefined();
    expect(osmPois(data).map((p) => p[2]).sort()).toEqual(['horeca', 'winkel']);
    const city = buildCity(data);
    expect(city.buildings[0].tags).toEqual({ material: 'plaster', roofColour: '#1e1e1e' });
  });
});
