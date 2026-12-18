// Straatmeubilair dat niet op de rijbaan of het fietspad mag staan (BGT-grondklasse): schuif naar buiten of sla over. Puur.
import { CARRIAGEWAY } from './abriGround.js';

export const BLOCKED = new Set([...CARRIAGEWAY, 'fietspad', 'fietsklinker']);

/**
 * Plek (x,z) zelf als die vrij is, anders de eerste vrije plek langs de buitennormaal (nx,nz) binnen `max` m;
 * null als er geen is (of geen richting bekend). `site` = createSiteIndex(city); zonder site altijd vrij.
 */
export function clearOfRoadway(site, x, z, nx = 0, nz = 0, max = 3, step = 0.5) {
  if (!site) return [x, z];
  const free = (px, pz) => !BLOCKED.has(site.classAt(px, pz)) && !site.inBuilding(px, pz) && !site.inWater(px, pz);
  if (free(x, z)) return [x, z];
  if (!nx && !nz) return null;
  for (let d = step; d <= max + 1e-9; d += step) if (free(x + nx * d, z + nz * d)) return [x + nx * d, z + nz * d];
  return null;
}

/**
 * Als clearOfRoadway, maar zonder bekende richting: zoek in 8 richtingen (ringen van `step` m tot `max`) de dichtstbijzijnde
 * vrije plek (geen rijbaan/fietspad/gebouw/water). Voor gemeentepunten (ondergrondse containers, laadpalen, parkeerautomaten).
 */
export function clearAround(site, x, z, max = 3, step = 0.5) {
  if (!site) return [x, z];
  const free = (px, pz) => !BLOCKED.has(site.classAt(px, pz)) && !site.inBuilding(px, pz) && !site.inWater(px, pz);
  if (free(x, z)) return [x, z];
  for (let d = step; d <= max + 1e-9; d += step) {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (free(px, pz)) return [px, pz];
    }
  }
  return null;
}
