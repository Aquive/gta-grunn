import { ABRI_FOOTPRINT } from '../abri.js';
import { abriRoadSegments, abriPlacement, abriRing } from './abriPlacement.js';
import { rectRing, plazaTerraces, terraceInputs, TERRACE_PLAZAS, SET_SIZE, PARASOL_R, BISTRO_W, BISTRO_D } from './terrace.js';
import { createObstacles, grootMarktSpots } from '../market.js';

/**
 * Gesloten ringen waar geen boom mag staan (filterTrees houdt er nog KEEPOUT_MARGIN vanaf): bushokjes,
 * Poeleplein-terrassen en de parasols op de Grote Markt. `stops` = de busstop-props (standaard uit city.props).
 */
export function treeKeepouts(city, stops = (city.props ?? []).filter((p) => p.kind === 'busstop')) {
  const rings = [];
  const segs = abriRoadSegments(stops, city);
  stops.forEach((s, i) => rings.push(abriRing(abriPlacement(s, segs[i]), ABRI_FOOTPRINT)));

  const plazas = city.plazas ?? [];
  const find = (name) => plazas.find((p) => p.name === name);
  const inputs = terraceInputs(city);
  for (const name of TERRACE_PLAZAS) {
    const pl = find(name);
    if (!pl) continue;
    const t = plazaTerraces(pl.polygon, inputs);
    const side = Math.max(SET_SIZE, 2 * PARASOL_R);
    for (const s of t.sets) rings.push(rectRing(s.x, s.z, s.rot, side, side));
    for (const b of t.bistros) rings.push(rectRing(b.x, b.z, b.rot, BISTRO_W, BISTRO_D));
    for (const s of t.screens) rings.push(rectRing(s.x, s.z, s.rot, s.len, 0.32));
    for (const p of t.planters) rings.push(rectRing(p.x, p.z, p.rot, 1.6, 0.5));
    for (const h of t.heaters) rings.push(rectRing(h.x, h.z, 0, 0.5, 0.5));
  }
  const gm = find('Grote Markt');
  if (gm) for (const [x, z] of grootMarktSpots(gm, createObstacles(city))) rings.push(rectRing(x, z, 0, 2 * PARASOL_R, 2 * PARASOL_R));
  return rings;
}
