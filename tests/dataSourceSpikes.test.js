import { describe, expect, it } from 'vitest';
import { summarize3dBag } from '../spikes/3dbag/spike.mjs';
import { summarizeBgt } from '../spikes/bgt/spike.mjs';
import { summarizeMonuments } from '../spikes/rijksmonumentenregister/spike.mjs';
import { summarizeCommons } from '../spikes/wikimedia-commons/spike.mjs';
import { summarizeAerial } from '../spikes/pdok-luchtfoto/spike.mjs';
import { summarizeOsm } from '../spikes/openstreetmap/spike.mjs';
import { summarizeMunicipalTrees } from '../spikes/gemeente-groningen/spike.mjs';
import { summarizeAhn } from '../spikes/ahn/spike.mjs';
import { summarize3dBasis } from '../spikes/pdok-3d-basisvoorziening/spike.mjs';
import { summarizeBag } from '../spikes/bag/spike.mjs';
import { summarizeWikidata } from '../spikes/wikidata/spike.mjs';
import { summarizeImgeo } from '../spikes/bgt-imgeo/spike.mjs';
import { summarizeOverpass } from '../spikes/openstreetmap-overpass/spike.mjs';
import { summarizeOsm3d } from '../spikes/openstreetmap-3d/spike.mjs';
import { summarizeNdw } from '../spikes/ndw/spike.mjs';
import { summarizeOpenOv } from '../spikes/openov/spike.mjs';
import { summarizeOam } from '../spikes/openaerialmap/spike.mjs';
import { summarizeHistory } from '../spikes/openstreetmap-historie/spike.mjs';
import { summarizeChargers } from '../spikes/openchargemap/spike.mjs';

describe('databron-spikes', () => {
  it('meet 3DBAG-attributen en LoD 2.2', () => {
    const page = { features: [{ CityObjects: {
      p: { type: 'Building', attributes: { oorspronkelijkbouwjaar: 1900, b3_bouwlagen: 3, b3_h_dak_50p: 15, b3_h_maaiveld: 5, b3_dak_type: 'slanted', b3_kwaliteitsindicator: true } },
      part: { type: 'BuildingPart', geometry: [{ lod: '2.2' }] },
    } }] };
    expect(summarize3dBag([page])).toMatchObject({ buildings: 1, medianHeightM: 10, verdict: 'gebruiken', roofTypes: { slanted: 1 } });
  });

  it('meet BGT met exact de productiemapping', () => {
    const documents = [{ collection: 'wegdeel', document: { features: [{ properties: { status: 'bestaand', relatieve_hoogteligging: 0, functie: 'fietspad', fysiek_voorkomen: 'gesloten verharding' }, geometry: { type: 'Polygon', coordinates: [] } }] } }];
    expect(summarizeBgt(documents)).toMatchObject({ features: 1, gameClasses: { fietspad: 1 }, verdict: 'gebruiken-voor-zichtbare-grond' });
  });

  it('extraheert monumentgevel en materiaal conservatief', () => {
    const out = summarizeMonuments([{ nr: 1, naam: 'A-Kerk', lat: 53.2, lon: 6.5, omschrijving: 'Voorgevel met trapgevel en zandstenen onderdelen.' }]);
    expect(out).toMatchObject({ monuments: 1, facadeTypes: { trapgevel: 1 }, materials: { zandsteen: 1 } });
  });

  it('inventariseert Commons-attributie en licenties', () => {
    const out = summarizeCommons([{ refId: 'L1', author: 'Ada', license: 'CC BY 4.0', originalUrl: 'https://example.test/a.jpg', date: '2020-01-01' }]);
    expect(out).toMatchObject({ photos: 1, referenceGroups: 1, authors: 1, licenses: { 'CC BY 4.0': 1 } });
  });

  it('geeft ook bij lege luchtfotocache een expliciet besluit', () => {
    expect(summarizeAerial([]).verdict).toBe('onvoldoende-data');
  });

  it('meet de bruikbare OSM-netwerk- en POI-dekking', () => {
    const data = {
      nodes: new Map([['1', { tags: { amenity: 'cafe' }, poi: true }]]),
      ways: [{ tags: { highway: 'residential', name: 'Poelestraat' } }],
      relations: [],
    };
    expect(summarizeOsm(data)).toMatchObject({ roads: 1, pois: 1, namedWays: 1, verdict: 'gebruiken-voor-netwerk-en-pois' });
  });

  it('herkent complete gemeentelijke boomgegevens', () => {
    const features = [{ properties: { BOOMSOORT: 'Linde', BOOMHOOGTE: 12, KIEMJAAR: 1980 } }];
    expect(summarizeMunicipalTrees(features)).toMatchObject({ trees: 1, completenessPercent: { species: 100, height: 100, year: 100 }, verdict: 'gebruiken-voor-bomen' });
  });

  it('meet AHN-hoogtedekking en uitschieters', () => {
    expect(summarizeAhn([{ data: [1, 2, Number.NaN] }])).toMatchObject({ samples: 3, validPercent: 66.7, rangeNapM: [1, 2] });
  });

  it('positioneert PDOK 3D als aanvulling', () => {
    const collections = { collections: [{ id: 'gebouwen' }] };
    const items = { features: [{ properties: { download_link: 'https://example.test/tile.zip', jaargang_luchtfoto: 2024 } }] };
    expect(summarize3dBasis(collections, items)).toMatchObject({ collections: 1, sampledDownloads: 1, years: [2024], verdict: 'alleen-aanvulling-op-3dbag-bgt-ahn' });
  });

  it('telt BAG-functies per gekoppeld gebouw', () => {
    expect(summarizeBag([['pand-1', 'woonfunctie'], ['pand-1', 'winkelfunctie']])).toMatchObject({ verblijfsobjecten: 2, buildings: 1, linkedPercent: 100 });
  });

  it('dedupliceert Wikidata-plaatsen', () => {
    const row = { item: { value: 'Q1' }, itemLabel: { value: 'Martinitoren' }, image: { value: 'x.jpg' } };
    expect(summarizeWikidata([row, row])).toMatchObject({ places: 1, completenessPercent: { dutchLabel: 100, image: 100 } });
  });

  it('meet de extra IMGeo-attributen', () => {
    const features = [{ properties: { plus_fysiek_voorkomen: 'gebakken klinkers', lokaal_id: 'id-1' } }];
    expect(summarizeImgeo(features)).toMatchObject({ completenessPercent: { plusPhysical: 100, stableId: 100 }, verdict: 'gebruiken-als-bgt-verrijking' });
  });

  it('groepeert gerichte Overpass-objecten', () => {
    const elements = [{ tags: { amenity: 'cafe', name: 'De Drie Gezusters' } }];
    expect(summarizeOverpass(elements)).toMatchObject({ objects: 1, named: 1, topCategories: { 'amenity=cafe': 1 } });
  });

  it('keurt dunne OSM 3D-tagdekking af als primaire bron', () => {
    const ways = Array.from({ length: 10 }, (_, index) => ({ tags: { building: 'yes', ...(index === 0 ? { height: '12' } : {}) } }));
    expect(summarizeOsm3d(ways)).toMatchObject({ buildings: 10, enriched: 1, enrichedPercent: 10, verdict: 'alleen-fallback' });
  });

  it('herkent een bruikbaar NDW-verkeersproduct', () => {
    expect(summarizeNdw('<a href="snelheden.xml.gz">data</a>')).toMatchObject({ listedProducts: 1, verdict: 'alleen-voor-verkeerskalibratie' });
  });

  it('valideert de OpenOV-downloadstatus', () => {
    expect(summarizeOpenOv(200, 1234)).toMatchObject({ gtfsBytes: 1234, verdict: 'gebruiken-voor-haltes-lijnen-en-dienstregeling' });
  });

  it('houdt OpenAerialMap als fallback', () => {
    expect(summarizeOam([{ properties: { provider: 'demo', datetime: '2025-01-01' } }])).toMatchObject({ images: 1, dated: 1, verdict: 'alleen-fallback-op-pdok-luchtfoto' });
  });

  it('beperkt OSM-historie tot scenario’s en diffs', () => {
    const elements = [{ type: 'way', id: 1, user: 'a', timestamp: '2020-01-01' }, { type: 'way', id: 1, user: 'b', timestamp: '2024-01-01' }];
    expect(summarizeHistory(elements, 1)).toMatchObject({ versions: 2, contributors: 2, verdict: 'alleen-voor-historische-scenarios-en-diffs' });
  });

  it('plant OpenChargeMap zonder sleutel niet in', () => {
    expect(summarizeChargers([], false).verdict).toBe('niet-direct-gebruiken-api-key-en-kleine-meerwaarde');
  });
});
