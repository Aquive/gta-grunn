// Startplekken voor paragliden en de ringen-route (GTA Grunn; het parcours zelf komt uit leuven.site, src/gliderCourse.js).
// Pure data + keuzefuncties; geen three. Coördinaten: lokale meters, x = oost, z = zuid.
//
// Een startplek is beschikbaar als je te voet binnen `radius` van (x, z) staat én minstens `minHeight` boven de straat
// (voethoogte − maaiveld). Zo werkt de Martinitoren-omloop vanzelf zodra die beloopbaar is (agent torenuitzicht):
// de omloop ligt op 40 m (lib/torenUitzicht.js), de drempel is 30 m. `yaw` (Leuven-conventie, vooruit = (−sin, −cos)) is de
// richting bij een start met het parcours; vrij vliegen start in je eigen kijkrichting.

/** Configureerbare lijst; volgorde = voorrang. */
export const LAUNCHES = [
  {
    id: 'forum', name: 'Dakterras Forum', x: 252, z: 53, radius: 30, minHeight: 38,
    // ringen-route over de Oude Boteringestraat naar de Grote Markt (west)
    course: { x: 220, z: 62, yaw: Math.PI / 2 + 0.06 },
  },
  { id: 'martinitoren', name: 'Martinitoren-omloop', landmark: 'martinitoren', x: 112, z: 16, radius: 14, minHeight: 30 },
  { id: 'kattenberg', name: 'Kattenberg (Noorderplantsoen)', x: -752, z: -672, radius: 18, minHeight: -Infinity, minGround: 7.5 },
];

/**
 * Welke startplek geldt hier? foot = voethoogte (absoluut), ground = straatpeil onder je (baseY),
 * terrain = maaiveldhoogte boven straatpeil (Kattenberg: het glooiende park). Geeft de plek of null.
 */
export function launchAt(x, z, foot, ground, { launches = LAUNCHES, terrain = 0 } = {}) {
  for (const l of launches) {
    if (Math.hypot(x - l.x, z - l.z) > l.radius) continue;
    if (foot - ground < l.minHeight) continue;
    if (l.minGround !== undefined && terrain < l.minGround) continue;
    return l;
  }
  return null;
}

/** Werk een plek bij met het midden van een landmark-footprint (Martinitoren), als die in de stad staat. */
export function placeLaunches(buildings, launches = LAUNCHES) {
  return launches.map((l) => {
    if (!l.landmark) return l;
    let best = null, area = 0;
    for (const b of buildings) {
      if (b.landmark !== l.landmark || !b.footprint?.length) continue;
      let a = 0, cx = 0, cz = 0;
      const f = b.footprint;
      for (let i = 0; i < f.length; i++) {
        const [x0, z0] = f[i], [x1, z1] = f[(i + 1) % f.length];
        const c = x0 * z1 - x1 * z0;
        a += c; cx += (x0 + x1) * c; cz += (z0 + z1) * c;
      }
      if (Math.abs(a) > area) { area = Math.abs(a); best = { x: cx / (3 * a), z: cz / (3 * a) }; }
    }
    return best ? { ...l, ...best } : l;
  });
}

/** Spawn-URL's (docs/rapport). */
export const SPAWNS = {
  forum: '?x=252&z=53&fy=44',
  kattenberg: '?x=-752&z=-672',
  herestraat: '?x=87&z=378',
};
