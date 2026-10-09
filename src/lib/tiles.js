import { BBOX } from './coords.js';

/**
 * De oorspronkelijke bbox (zuidrand op de Diepenring). De OSM-tegels 0..3 en BAG-pagina's 000..
 * in .cache zijn hiermee opgehaald; uitbreidingen komen er als extra tegels/pagina's bij.
 */
export const BASE_BBOX = { minLon: 6.5560, minLat: 53.2130, maxLon: 6.5760, maxLat: 53.2240 };

/** Strook ten zuiden van BASE_BBOX die `bbox` extra dekt, of null. */
export function southStrip(bbox = BBOX) {
  if (bbox.minLat >= BASE_BBOX.minLat) return null;
  return { ...BASE_BBOX, minLat: bbox.minLat, maxLat: BASE_BBOX.minLat };
}

/** OSM-tegels [w, s, e, n]: vier kwadranten van BASE_BBOX, daarna de zuidstrook in een west- en oosthelft. */
export function osmTiles(bbox = BBOX) {
  const b = BASE_BBOX;
  const midLon = (b.minLon + b.maxLon) / 2;
  const midLat = (b.minLat + b.maxLat) / 2;
  const tiles = [
    [b.minLon, b.minLat, midLon, midLat],
    [midLon, b.minLat, b.maxLon, midLat],
    [b.minLon, midLat, midLon, b.maxLat],
    [midLon, midLat, b.maxLon, b.maxLat],
  ];
  const s = southStrip(bbox);
  if (s) tiles.push([s.minLon, s.minLat, midLon, s.maxLat], [midLon, s.minLat, s.maxLon, s.maxLat]);
  return tiles;
}
