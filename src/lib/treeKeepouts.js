import { ABRI_FOOTPRINT } from '../abri.js';
import { placeAbris, abriRing, busStopProps } from './abriPlacement.js';
import { rectRing, cityTerraces, SET_SIZE, PARASOL_R, BISTRO_W, BISTRO_D } from './terrace.js';

/**
 * Gesloten ringen waar geen boom mag staan (filterTrees houdt er nog KEEPOUT_MARGIN vanaf): bushokjes,
 * terrassen (Poeleplein en gevelterrassen Grote Markt). `stops` = de busstop-props (standaard uit city.props).
 */
export function treeKeepouts(city, stops = busStopProps(city)) {
  const rings = [];
  for (const pl of placeAbris(stops, city)) rings.push(abriRing(pl, ABRI_FOOTPRINT));

  const t = cityTerraces(city);
  const side = Math.max(SET_SIZE, 2 * PARASOL_R);
  for (const s of t.sets) rings.push(rectRing(s.x, s.z, s.rot, side, side));
  for (const b of t.bistros) rings.push(rectRing(b.x, b.z, b.rot, BISTRO_W, BISTRO_D));
  for (const s of t.screens) rings.push(rectRing(s.x, s.z, s.rot, s.len, 0.32));
  for (const p of t.planters) rings.push(rectRing(p.x, p.z, p.rot, 1.6, 0.5));
  for (const h of t.heaters) rings.push(rectRing(h.x, h.z, 0, 0.5, 0.5));
  return rings;
}
