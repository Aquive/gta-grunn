import { getPeople } from './people.js';
import { passengersAt, NEAR_RANGE, MAX_FIGURES } from './lib/busBoarding.js';

// In- en uitstappers bij een stilstaande bus: een vaste pool van MAX_FIGURES voetgangers (Kenney-VAT, geen extra draw call
// buiten de gedeelde people-meshes). Per frame worden de bussen met open deuren binnen NEAR_RANGE van de camera doorlopen;
// pose volgt uit de verstreken haltetijd (lib/busBoarding.js), dus zonder toestand per reiziger.

export function createBusPassengers(buses) {
  const pool = Array.from({ length: MAX_FIGURES }, (_, i) => ({ id: 9000 + i, x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, speed: 0, hidden: true }));
  getPeople().addSource({ list: pool, kind: 'ped', idBase: 400000 });
  /** Zet de pool voor dit frame; cam = {x, z}. */
  function update(cam) {
    let n = 0;
    if (cam) {
      for (const bus of buses) {
        if (n >= MAX_FIGURES) break;
        if (bus.removed || !(bus.dwell > 0) || !(bus.dwellTotal > 0)) continue;
        if (Math.hypot(bus.x - cam.x, bus.z - cam.z) > NEAR_RANGE) continue;
        const list = passengersAt({ board: bus.board, alight: bus.alight }, bus.dwellTotal, bus.dwellTotal - bus.dwell, bus.x, bus.z, bus.heading);
        for (const p of list) {
          if (n >= MAX_FIGURES) break;
          const f = pool[n++];
          f.prevX = f.x = p.x; f.prevZ = f.z = p.z; f.prevHeading = f.heading = p.heading;
          f.speed = p.walking ? 1.35 : 0; f.hidden = false;
        }
      }
    }
    for (; n < MAX_FIGURES; n++) pool[n].hidden = true;
  }
  return { update, pool };
}
