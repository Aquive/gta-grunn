import { addToGrid, removeFromGrid } from './lib/collision.js';
import { tuningFor } from './lib/car.js';
import { pickEnterableCar, takeOver } from './lib/vehicleInteraction.js';
import { agentLook } from './traffic.js';

// Andere auto's gebruiken: te voet bij een geparkeerde auto of een stilstaande/trage verkeersauto instappen (zelfde
// interactietoets en deur-animatie als bij de eigen auto). De vorige auto blijft als gewone geparkeerde auto staan; een
// verkeersagent verdwijnt uit de simulatie (de bestuurder vlucht) en de politie telt het als incident.

const SEARCH = 6; // m: voorselectie rond de speler

/**
 * @param {{car, carMesh, onFoot, traffic, parked, grid, police?}} deps  carMesh = createSwappableCarMesh()
 * @returns {{interact: () => {changed: boolean, message: string}, carInRange: () => boolean}}
 */
export function createVehicleSwap({ car, carMesh, onFoot, traffic, parked, grid, police = null }) {
  function candidates(w) {
    return [
      { own: true, x: car.x, z: car.z, speed: 0, radius: 3 }, // eigen auto: zelfde bereik als voorheen
      ...parked.near(w.x, w.z, SEARCH).map((c) => ({ parked: c, x: c.x, z: c.z, heading: c.heading, speed: 0 })),
      ...traffic.carsNear(w.x, w.z, SEARCH).map((a) => ({ agent: a, x: a.x, z: a.z, heading: a.heading, speed: a.speed })),
    ];
  }

  function interact() {
    if (!onFoot.active || onFoot.busy) return onFoot.toggle();
    const pick = pickEnterableCar(onFoot.walker, candidates(onFoot.walker));
    if (!pick || pick.own) return onFoot.toggle();

    // vorige auto parkeren (botsingsrechthoek in de grid)
    const { car: left, evicted } = parked.add({ x: car.x, z: car.z, heading: car.heading, kind: carMesh.kind, color: carMesh.color ?? '#8a8d91' });
    if (evicted) removeFromGrid(grid, evicted.ring);
    addToGrid(grid, left.ring);

    let look, note = '';
    if (pick.parked) {
      removeFromGrid(grid, pick.parked.ring);
      parked.remove(pick.parked);
      look = { kind: pick.parked.kind, color: pick.parked.color };
    } else {
      look = agentLook(pick.agent);
      traffic.removeAgent(pick.agent);
      police?.incident?.(1);
      note = 'De bestuurder vlucht weg! ';
    }
    takeOver(car, pick.parked ?? pick.agent, tuningFor(look.kind));
    carMesh.setKind(look.kind, look.color);
    const result = onFoot.toggle();
    return { ...result, changed: true, message: note + result.message };
  }

  /** Staat er (te voet) een auto binnen instapbereik? Voor de contextkeuze E = instappen / bekijken. */
  function carInRange() {
    if (!onFoot.active || onFoot.busy) return false;
    return !!pickEnterableCar(onFoot.walker, candidates(onFoot.walker));
  }

  return { interact, carInRange };
}
