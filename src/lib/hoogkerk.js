import { plantsoenShapes } from './plantsoen.js';
import { pwShapes } from './paterswolde.js';
import { zeeheldenShapes } from './zeehelden.js';
import { hwShapes } from './hereweg.js';
/**
 * Uitbreiding richting Hoogkerk: de corridor langs het Hoendiep en de dorpskern rond de Kerkstraat.
 * Alle geometrie in WGS84 (lon, lat), afgeleid uit OSM (opgehaald 2026-10-09 via Overpass):
 *  - weg 'Hoendiep' (secondary/tertiary, o.a. ways 792230763, 296141988, 83095299, 823240649, 823178662,
 *    119923571): loopt van de Aweg (6.5500, 53.2148) naar het westen tot de Kerkstraat (6.5005, 53.2160);
 *    de middellijn hieronder is per 0,0025° lengte gemiddeld uit alle wegdelen.
 *  - aansluiting op de binnenstad: Westerhaven (6.5558, 53.2140) → Eendrachtskade → Aweg (6.5505, 53.2146).
 *  - water 'Hoendiep' (waterway=canal, ways 166124247 en 119921020): wijkt bij de Ring West (6.534–6.541)
 *    tot ~300 m zuidelijk van de weg af; daarom een eigen buffer zodat het kanaal in de speelwereld ligt.
 *  - Kerkstraat Hoogkerk (way 6456917, tertiary): van het Hoendiep (6.50054, 53.21604) noordwaarts tot 53.2233.
 *  - kerk: 'Protestantse gemeente Hoogkerk' (way 47455703, amenity=place_of_worship), 6.50104, 53.21641.
 * Lokale meters (project()): Kerkstraat-zuid x ≈ −4361, z ≈ +322; kerk x ≈ −4357, z ≈ +318.
 */

/** Middellijn van de corridor: binnenstad (Westerhaven) → Aweg → weg Hoendiep → Kerkstraat. */
export const HK_ROAD = [
  [6.5590, 53.2141], [6.5558, 53.2140], [6.5523, 53.2146], [6.5505, 53.2146],
  [6.54936, 53.21475], [6.5472, 53.21434], [6.5449, 53.2138], [6.54253, 53.21334], [6.54008, 53.21306],
  [6.53789, 53.21313], [6.53488, 53.21387], [6.53271, 53.21438], [6.53008, 53.21461], [6.52758, 53.21476],
  [6.52411, 53.21494], [6.52228, 53.21501], [6.5209, 53.21508], [6.51734, 53.21547], [6.514, 53.21613],
  [6.51282, 53.21637], [6.50987, 53.21687], [6.50804, 53.21671], [6.50427, 53.21641], [6.50242, 53.21628],
  [6.50075, 53.21607],
];
/**
 * Aweg + Hoendiepskade vanaf de westrand van de binnenstad (Westerhaven-zuid, OSM-wegen 'Aweg' tertiary en
 * 'Hoendiepskade') tot ze bij de Eendrachtskade (6.5511, 53.2147) op de corridor-as aansluiten. HK_ROAD volgt daar
 * de Eendrachtskade ~150–200 m noordelijker, waardoor dit stuk buiten de corridorbuffer viel (rijgrens op de Aweg).
 */
export const HK_AWEG = [
  [6.55614, 53.21602], [6.5557, 53.21591], [6.55545, 53.21579], [6.55472, 53.2156], [6.55358, 53.21531],
  [6.55265, 53.21507], [6.55187, 53.21487], [6.55113, 53.2147],
];
/** Het kanaal Hoendiep (ways 166124247 + 119921020, elke derde knoop). */
export const HK_CANAL = [
  [6.5520, 53.2144], [6.5490, 53.2146], [6.5428, 53.2131], [6.5413, 53.2127], [6.5341, 53.2111], [6.5328, 53.2115],
  [6.5304, 53.2139], [6.5272, 53.2146], [6.5176, 53.2149], [6.5095, 53.2147], [6.5070, 53.2155], [6.5059, 53.2161],
  [6.5018, 53.2161],
];
/** Kerkstraat Hoogkerk (way 6456917). */
export const HK_KERKSTRAAT = [
  [6.50054, 53.21604], [6.50063, 53.21698], [6.50060, 53.21812], [6.50046, 53.2195], [6.50041, 53.22032], [6.50025, 53.2231],
];
/** Dorpskern rond kerk en Kerkstraat-zuid (~470 × 400 m). */
export const HK_KERN = { minLon: 6.4975, minLat: 53.2150, maxLon: 6.5045, maxLat: 53.2186 };
export const HK_CHURCH = { lon: 6.50104, lat: 53.21641, name: 'Hoogkerk' };

/** Halve breedtes (m) van de buffers. */
export const HK_WIDTH = { road: 105, canal: 45, kerkstraat: 70, aweg: 60 };

/**
 * Speelgebied als vormen in lokale meters (voor playArea.unionOutline): binnenstad-rechthoek, corridorbuffers,
 * Kerkstraat-buffer en de dorpskern. `project(lat, lon)` → {x, z}.
 */
export function playShapes(project, BBOX) {
  const P = ([lon, lat]) => { const { x, z } = project(lat, lon); return [x, z]; };
  const rect = (b) => {
    const sw = project(b.minLat, b.minLon), ne = project(b.maxLat, b.maxLon);
    return { type: 'rect', minX: sw.x, maxX: ne.x, minZ: ne.z, maxZ: sw.z };
  };
  return [
    { ...rect(BBOX), id: 'binnenstad' },
    { type: 'line', points: HK_ROAD.map(P), r: HK_WIDTH.road, id: 'hoendiep' },
    { type: 'line', points: HK_CANAL.map(P), r: HK_WIDTH.canal, id: 'hoendiep-water' },
    { type: 'line', points: HK_AWEG.map(P), r: HK_WIDTH.aweg, id: 'aweg' },
    { type: 'line', points: HK_KERKSTRAAT.map(P), r: HK_WIDTH.kerkstraat, id: 'kerkstraat' },
    { ...rect(HK_KERN), id: 'hoogkerk' },
    ...plantsoenShapes(),
    ...pwShapes(),
    ...zeeheldenShapes(),
    ...hwShapes(),
  ];
}

/**
 * Ophaalgebied (lon/lat) voor de uitbreiding: corridor + Hoogkerk met ~400 m contextmarge. De strook
 * oostelijk van 6.5485 zit al in de bestaande contextring (.cache/osm/tile-20.., .cache/bag-context).
 */
export const HK_REGIONS = [
  { name: 'corridor', minLon: 6.4915, maxLon: 6.5485, minLat: 53.2090, maxLat: 53.2215 },
  { name: 'kerkstraat', minLon: 6.4915, maxLon: 6.5100, minLat: 53.2215, maxLat: 53.2275 },
];
/** Bbox van het speelbare deel van de uitbreiding (voor BAG-gebruiksdoel, monumenten en luchtfoto). */
export const HK_PLAY_BBOX = { minLon: 6.4960, minLat: 53.2118, maxLon: 6.5565, maxLat: 53.2240 };

/** Ophaaltegels [w, s, e, n] met naam hk-<regio>-<i>; max. 0,0095° × 0,0075° (OSM-API: ≤ 50 000 nodes). */
export function hkTiles(regions = HK_REGIONS, maxLon = 0.0095, maxLat = 0.0075) {
  const out = [];
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  for (const s of regions) {
    const nx = Math.ceil((s.maxLon - s.minLon) / maxLon - 1e-9), nz = Math.ceil((s.maxLat - s.minLat) / maxLat - 1e-9);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      out.push({
        name: `hk-${s.name}-${j * nx + i}`,
        bbox: [
          r6(s.minLon + (s.maxLon - s.minLon) * i / nx), r6(s.minLat + (s.maxLat - s.minLat) * j / nz),
          r6(s.minLon + (s.maxLon - s.minLon) * (i + 1) / nx), r6(s.minLat + (s.maxLat - s.minLat) * (j + 1) / nz),
        ],
      });
    }
  }
  return out;
}

/** Cachemappen (gedeelde .cache: alleen eigen submap, bestaande caches worden alleen gelezen). */
export const HK_CACHE = {
  root: '.cache/hk', osm: '.cache/hk/osm', bag: '.cache/hk/bag', vbo: '.cache/hk/vbo', aerial: '.cache/hk/aerial',
  rcePoints: '.cache/hk/rce-points.json', monumenten: '.cache/hk/monumenten.json',
};
export const HK_AERIAL = { cols: 16, rows: 3 };
