/**
 * Uitbreiding langs de Hereweg naar het zuiden (zoals de Paterswoldseweg-corridor in lib/paterswolde.js). Pure
 * gegevens en functies, lokale meters (x oost, z zuid; lib/coords.js project), afgeleid uit OSM (ODbL; contextring-
 * tegels .cache/osm/tile-2x, de Paterswoldseweg-tegels .cache/pw/osm en één eigen tegel .cache/hw/osm voor de
 * oostkant bij de Van Mesdagkliniek). Werkwijze, bronnen en spawnlinks: docs/hereweg.md.
 *
 *  - Hereweg (secondary; ways 815963601, 93701462 (4 stroken), 919748691/919748693 en 919748705/919748694 (gescheiden
 *    rijbanen bij de Waterloolaan), 1348954269/1550894613, 919748698/1323870812, 919748688/919748689, 45785973,
 *    921657129/921657130, 388063579): vanaf het spoorviaduct (kern, z ≈ 1060) naar het zuidzuidoosten, langs de
 *    Rabenhauptstraat/J.A. Feithstraat, Willemstraat, Fongersplaats, de Zuiderbegraafplaats (west) en het Sterrebos
 *    (oost, hoek Waterloolaan/Helperzoom), over de Máximaweg (de Zuidelijke Ringweg, N7, ligt daar in een tunnel
 *    onder het Zuiderplantsoen: trunk telt in lib/osm.js niet als weg), langs de FPC Dr. S. van Mesdagkliniek
 *    (way 1358371789, oostkant, z 1690..2005) tot de Verlengde Hereweg bij de Helper Westsingel (z ≈ 2060).
 *  - Vrijliggende fietspaden aan beide kanten (OSM 'Hereweg' cycleway), bomenrij en bushaltes (GTFS).
 */

/** Middellijn van de weg (kern → Verlengde Hereweg), op de knopen van de OSM-wegen. */
export const HW_ROAD = [
  [352, 1040], [357, 1072], [386, 1165], [410, 1239], [440, 1333], [472, 1432], [488, 1475], [511, 1525], [551, 1636],
  [586, 1763], [624, 1852], [691, 1961], [734, 2026], [750, 2054],
];
/**
 * Sterrebos: het bosje op de hoek Hereweg / Waterloolaan (OSM forest 94695206, 94698606 en grasveld 1385129992),
 * als vorm zodat het bos niet halverwege door de rijgrens wordt doorgesneden.
 */
export const HW_STERREBOS = [[505, 1432], [600, 1420], [652, 1436], [656, 1512], [600, 1520], [514, 1516]];

/** Halve breedtes (m) van de buffers: weg met de bouwblokken aan weerszijden (een blok diep), bosrand. */
export const HW_WIDTH = { road: 75, sterrebos: 10 };

/** Vormen voor lib/playArea.js unionOutline (zie hoogkerk.js playShapes). */
export function hwShapes() {
  return [
    { type: 'line', points: HW_ROAD, r: HW_WIDTH.road, id: 'hereweg' },
    { type: 'poly', points: HW_STERREBOS, r: HW_WIDTH.sterrebos, id: 'sterrebos' },
  ];
}

/**
 * Ophaalgebied (lon/lat) voor OSM en 3D BAG dat nog nergens in zat: de contextring (tot lat 53,2054) en de
 * Paterswoldseweg-regio (tot lon 6,578) laten een gat aan de oostkant van het zuidelijke deel (Van Mesdagkliniek,
 * Helper Westsingel). Eén tegel met ~250 m marge.
 */
export const HW_REGIONS = [
  { name: 'oost', minLon: 6.5780, maxLon: 6.5875, minLat: 53.1985, maxLat: 53.2055 },
];

/** Ophaaltegels [w, s, e, n] met naam hw-<regio>-<i>; max. 0,0095° × 0,0075° (OSM-API: ≤ 50 000 nodes). */
export function hwTiles(regions = HW_REGIONS, maxLon = 0.0095, maxLat = 0.0075) {
  const out = [];
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  for (const s of regions) {
    const nx = Math.ceil((s.maxLon - s.minLon) / maxLon - 1e-9), nz = Math.ceil((s.maxLat - s.minLat) / maxLat - 1e-9);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      out.push({
        name: `hw-${s.name}-${j * nx + i}`,
        bbox: [
          r6(s.minLon + (s.maxLon - s.minLon) * i / nx), r6(s.minLat + (s.maxLat - s.minLat) * j / nz),
          r6(s.minLon + (s.maxLon - s.minLon) * (i + 1) / nx), r6(s.minLat + (s.maxLat - s.minLat) * (j + 1) / nz),
        ],
      });
    }
  }
  return out;
}

/** Cachemappen (eigen submap van de gedeelde .cache; bestaande caches worden alleen gelezen). */
export const HW_CACHE = {
  root: '.cache/hw', osm: '.cache/hw/osm', bag: '.cache/hw/bag', vbo: '.cache/hw/vbo', aerial: '.cache/hw/aerial',
  rcePoints: '.cache/hw/rce-points.json', monumenten: '.cache/hw/monumenten.json',
  bomen: '.cache/hw/bomen.json', objecten: '.cache/hw/objecten.json',
};

/**
 * Bbox (lon/lat) van het speelbare deel: BAG-gebruiksdoel, monumenten, luchtfoto, gemeentebomen en -objecten.
 * Corridor x ≈ 275..830, z ≈ 1040..2130 → lon 6.5705..6.5790, lat 53.2003..53.2100 (+ marge).
 */
export const HW_PLAY_BBOX = { minLon: 6.5700, minLat: 53.1995, maxLon: 6.5800, maxLat: 53.2102 };
export const HW_AERIAL = { cols: 2, rows: 4 };

const R = 6371000, DEG = Math.PI / 180, ORIGIN_LAT = 53.2194, ORIGIN_LON = 6.5665; // = lib/coords.js ORIGIN
const toXZ = (lon, lat) => [(lon - ORIGIN_LON) * DEG * R * Math.cos(ORIGIN_LAT * DEG), -(lat - ORIGIN_LAT) * DEG * R];

/** Luchtfototegel [w, s, e, n] nodig? Alleen als hij een vorm van de corridor (+40 m) raakt. */
export function hwAerialNeeded([w, s, e, n]) {
  const [x0, z1] = toXZ(w, s), [x1, z0] = toXZ(e, n);
  const m = 40;
  for (const sh of hwShapes()) {
    for (const [x, z] of sh.points) {
      if (x > x0 - sh.r - m && x < x1 + sh.r + m && z > z0 - sh.r - m && z < z1 + sh.r + m) return true;
    }
  }
  return false;
}
