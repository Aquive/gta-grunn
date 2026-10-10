import { getPeople } from './people.js';
import { BOYS_HOME, createBoysSim, parseBoysParam } from './lib/boys.js';

// Twee vaste jongens (8 en 10) in de Kerkstraat bij nummer 86 (Hoogkerk); ?boys=1 / ?boys=x,z zet ze om te testen
// naast de spawn / op x,z. Ze zijn geen onderdeel van het voetgangersbudget: eigen bron in de gedeelde VAT-renderer.
export function createBoys(city, { search = location.search } = {}) {
  const dbg = parseBoysParam(search, city.spawn ?? { x: 0, z: 0 });
  const sim = createBoysSim({ home: dbg ?? BOYS_HOME });
  getPeople().addSource({ list: sim.boys, kind: 'ped', idBase: 300000 });
  /** Geeft het aantal nieuwe aanrijdingen terug (voor score/wanted, net als voetgangers). */
  return { sim, step: (dt, player) => sim.step(dt, player) };
}
