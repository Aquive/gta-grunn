import { BBOX } from './coords.js';

/**
 * Contextring rond de speelwereld: ~500 m extra rondom BBOX (0,0045° breedte ≈ 500 m, 0,0075° lengte ≈ 500 m
 * op 53,2° N). Alleen om naar te kijken; de auto blijft binnen city.bounds.
 */
export const RING_MARGIN = { lat: 0.0045, lon: 0.0075 };

export function ringBbox(bbox = BBOX, m = RING_MARGIN) {
  return { minLon: bbox.minLon - m.lon, maxLon: bbox.maxLon + m.lon, minLat: bbox.minLat - m.lat, maxLat: bbox.maxLat + m.lat };
}

/**
 * De ring als zes rechthoeken zonder overlap: noord en zuid elk in een west- en oosthelft (volle breedte),
 * west en oost over de hoogte van `bbox`. `page` = eerste 3D BAG-cachepaginanummer (max. 100 pagina's per strook).
 */
export function ringStrips(bbox = BBOX, m = RING_MARGIN) {
  const r = ringBbox(bbox, m);
  const midLon = (r.minLon + r.maxLon) / 2;
  return [
    { name: 'noord-west', page: 700, minLon: r.minLon, maxLon: midLon, minLat: bbox.maxLat, maxLat: r.maxLat },
    { name: 'noord-oost', page: 800, minLon: midLon, maxLon: r.maxLon, minLat: bbox.maxLat, maxLat: r.maxLat },
    { name: 'zuid-west', page: 900, minLon: r.minLon, maxLon: midLon, minLat: r.minLat, maxLat: bbox.minLat },
    { name: 'zuid-oost', page: 1000, minLon: midLon, maxLon: r.maxLon, minLat: r.minLat, maxLat: bbox.minLat },
    { name: 'west', page: 1100, minLon: r.minLon, maxLon: bbox.minLon, minLat: bbox.minLat, maxLat: bbox.maxLat },
    { name: 'oost', page: 1200, minLon: bbox.maxLon, maxLon: r.maxLon, minLat: bbox.minLat, maxLat: bbox.maxLat },
  ];
}
export const PAGES_PER_STRIP = 100;

/**
 * OSM-tegels [w, s, e, n] voor de ring, nummers vanaf 20 (tile-0..7 zijn van de speelwereld). Elke strook
 * wordt in stukken van hooguit `maxLon` × `maxLat` graden geknipt (OSM-API: max. 50 000 nodes per verzoek).
 */
export const OSM_RING_FIRST_TILE = 20;
export function ringOsmTiles(bbox = BBOX, m = RING_MARGIN, maxLon = 0.0095, maxLat = 0.0075) {
  const tiles = [];
  for (const s of ringStrips(bbox, m)) {
    const nx = Math.ceil((s.maxLon - s.minLon) / maxLon - 1e-9), nz = Math.ceil((s.maxLat - s.minLat) / maxLat - 1e-9);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const r6 = (v) => Math.round(v * 1e6) / 1e6;
      tiles.push([
        r6(s.minLon + (s.maxLon - s.minLon) * i / nx), r6(s.minLat + (s.maxLat - s.minLat) * j / nz),
        r6(s.minLon + (s.maxLon - s.minLon) * (i + 1) / nx), r6(s.minLat + (s.maxLat - s.minLat) * (j + 1) / nz),
      ]);
    }
  }
  return tiles;
}
