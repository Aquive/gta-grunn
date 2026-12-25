import { buildWalkAreas, createPedestrians, dropBlockedPaths } from './lib/pedestrians.js';
import { museumSolids } from './landmarks-south.js';
import { getPeople } from './people.js';
import { createCrowd, createCrowdDemo } from './crowd.js';

// Voetgangers: simulatie uit lib/pedestrians.js, getekend als Kenney-figuren via de gedeelde VAT-renderer
// (src/people.js, samen met de fietsers 2 draw calls). Elke voetganger krijgt via src/crowd.js een persona met
// eventueel volgers (partner, kinderen) en een rekwisiet (kinderwagen, rollator, hond: +1 draw call).
// update() blijft bestaan voor main.js; het tekenen gebeurt in getPeople().update(camera, …).
// Dev: ?crowddemo=x,z zet van elk groepstype één naast elkaar neer (heen en weer lopend).
export function createPedestrianSystem(city) {
  let grid = null; // botsingsraster (gevels) voor de volgers; main.js zet het met setGrid
  const sim = createPedestrians(buildWalkAreas(dropBlockedPaths(city.roads, city.buildings?.some((b) => b.landmark === 'museum') ? museumSolids(city) : []), city.plazas ?? []), { center: null });
  const people = getPeople();
  people.addSource({ list: sim.peds, kind: 'ped', idBase: 0, visible: () => sim.placed });
  const crowd = createCrowd(sim.peds, people, { visible: () => sim.placed });
  globalThis.__gtaCrowd = crowd; // dev/meting: persona's (state[i].persona), nachtfactor
  const demoAt = typeof location !== 'undefined' && new URLSearchParams(location.search).get('crowddemo');
  const demo = demoAt ? createCrowdDemo(people, ...demoAt.split(',').map(Number)) : null;
  function step(dt, player) {
    let hits = sim.step(dt, player);
    hits += crowd.step(dt, player, grid); // aangereden volgers/honden tellen ook
    demo?.step(dt);
    return hits;
  }
  return { group: people.group, step, setGrid(g) { grid = g; }, setBlockers: sim.setBlockers, setTemporary: sim.setTemporary, peds: sim.peds, crowd, sim, update() {} };
}
