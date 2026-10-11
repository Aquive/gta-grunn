// Culling voor het rijdende verkeer (src/traffic.js): één goedkope toets per agent per frame (afstand tot de camera en
// de kleinste afstand tot de zes frustumvlakken), daarna per mesh een gecompacteerde volgorde (zichtbare instances
// vooraan, mesh.count = aantal). Geen allocaties per frame. traffic.update draait na de camera-update (main.js), dus de
// camerastand klopt; de kleine marge dekt alleen afwijkingen in de bol (lichtvlek, hoogte-interpolatie).

/** Uit met ?trafficcull=0 (A/B: alle instances altijd getekend, geen verre carrosserie voor rijdende auto's). */
export function trafficCullEnabled(search = typeof location === 'undefined' ? '' : location.search) {
  return new URLSearchParams(search).get('trafficcull') !== '0';
}

// Teken-afstanden (m) per onderdeel; de mist (350–1100 m) dooft alles daarachter toch al.
export const CULL_FAR = {
  bus: 900,        // carrosserie, glas, belettering, display, lichten
  busWheel: 250,   // 4 wielen per bus
  bike: 300,       // frame en wielen (de fietser zelf is een VAT-figuur in people.js)
  plate: 100,      // kentekens
  taxi: 200,       // taxi-opbouw (kenteken + daklicht)
  signal: 150,     // rem-/knipperlichten overdag
  signalNight: 450, // 's avonds ook de koplampen
  beam: 500,       // lichtvlek op de weg
};
export const CULL_MARGIN = 0.5; // m, vaste marge bovenop de bolstraal
// Straal van de omhullende bol per soort (m, rond het agentpunt; de lichtvlek reikt 16 m vóór de bumper).
export const CULL_RADIUS = { bus: 7.5, car: 3, bike: 1.5, beam: 26 };
// Rijdende personenauto's: verre carrosserie (lib/carLod.js) voorbij LOD_FAR, terug onder LOD_NEAR (hysterese).
export const TRAFFIC_LOD_FAR = 75, TRAFFIC_LOD_NEAR = 65;

/**
 * Zet a.camD (afstand tot de camera, m) en a.cullD (kleinste getekende afstand tot een frustumvlak; < 0 = erbuiten)
 * voor elke agent op zijn geïnterpoleerde positie. planes = THREE.Frustum.planes of null (= alles zichtbaar).
 */
export function measureAgents(agents, alpha, planes, cx, cy, cz) {
  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha, y = (a.gy ?? 0) + 1;
    const dx = x - cx, dy = y - cy, dz = z - cz;
    a.camD = Math.sqrt(dx * dx + dy * dy + dz * dz);
    let m = Infinity;
    if (planes) for (let p = 0; p < 6; p++) {
      const n = planes[p].normal;
      const d = n.x * x + n.y * y + n.z * z + planes[p].constant;
      if (d < m) m = d;
    }
    a.cullD = m;
  }
}

/** Zichtbaar binnen `far` m en het frustum (bol met straal r plus een kleine marge). */
export function inView(a, r, far) {
  return a.camD < far && a.cullD > -(r + CULL_MARGIN + 0.01 * a.camD);
}

/**
 * Compacte volgorde: out[0..n) = indices in list van niet-verwijderde agents die in beeld zijn. culling = false →
 * alle niet-verwijderde agents (oud gedrag). Geeft n.
 */
export function compactOrder(list, out, culling, r, far) {
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.removed) continue;
    if (culling && !inView(a, r, far)) continue;
    out[n++] = i;
  }
  return n;
}

/** Gewenste LOD-stand van een rijdende auto (true = verre carrosserie), met hysterese op de huidige stand. */
export function wantLod(camD, current, far = TRAFFIC_LOD_FAR, near = TRAFFIC_LOD_NEAR) {
  return current ? camD > near : camD > far;
}
