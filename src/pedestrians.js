import { buildWalkAreas, createPedestrians } from './lib/pedestrians.js';
import { getPeople } from './people.js';

// Voetgangers: simulatie uit lib/pedestrians.js, getekend als Kenney-figuren via de gedeelde VAT-renderer
// (src/people.js, samen met de fietsers 2 draw calls). update() blijft bestaan voor main.js; het tekenen gebeurt in
// getPeople().update(camera, …), dat ook de fietsers meeneemt.
export function createPedestrianSystem(city) {
  const sim = createPedestrians(buildWalkAreas(city.roads, city.plazas ?? []), { center: null });
  const people = getPeople();
  people.addSource({ list: sim.peds, kind: 'ped', idBase: 0, visible: () => sim.placed });
  return { group: people.group, step: sim.step, peds: sim.peds, update() {} };
}
