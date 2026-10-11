// Lichtvlek van de koplampen laten het wegdek volgen (pure helpers, geen three).
// De vlek is een plat raster in het auto-vlak (lokaal y = 0,04), dus op een brugoprit of kruin zweeft of snijdt hij.
// Per auto worden 4 hoogte-afwijkingen (lokaal y, m) bepaald op 0, 1/3, 2/3 en 1 van de vlek-lengte; de vertex-shader
// van het lichtvlek-materiaal (traffic.js) interpoleert ze lineair langs de lengte. Geen extra draw call.

export const DRAPE_KNOTS = 4;
export const DRAPE_LIMIT = 3; // m; grotere sprongen (kade, tunnelmond) worden afgekapt

/**
 * Hoogte-afwijking van het wegdek t.o.v. het auto-vlak op de knopen van de lichtvlek.
 * x,z,heading: autopositie; gy,gp: hoogte en langshelling van het auto-vlak (footprintPose); start: afstand
 * origine -> begin van de vlek (m, voor de auto); length: lengte van de vlek (m); sample: (x,z) -> grondhoogte.
 * Vult `out` (lengte 4) en geeft die terug.
 */
export function beamDrape(sample, x, z, heading, gy, gp, start, length, out = [0, 0, 0, 0]) {
  const sx = Math.sin(heading), sz = -Math.cos(heading), c = Math.cos(gp || 0), s = Math.sin(gp || 0);
  for (let k = 0; k < DRAPE_KNOTS; k++) {
    const d = start + length * k / (DRAPE_KNOTS - 1); // langs het (gekantelde) auto-vlak
    const ground = sample(x + sx * d * c, z + sz * d * c);
    const plane = gy + d * s; // hoogte van het auto-vlak op afstand d
    out[k] = Math.max(-DRAPE_LIMIT, Math.min(DRAPE_LIMIT, ground - plane));
  }
  return out;
}

/** Afwijking op afstand t (0..1 van de vlek) uit de 4 knopen; dezelfde formule als in de shader. */
export function drapeAt(drape, t) {
  const f = Math.max(0, Math.min(1, t)) * (DRAPE_KNOTS - 1);
  const i = Math.min(DRAPE_KNOTS - 2, Math.floor(f));
  return drape[i] + (drape[i + 1] - drape[i]) * (f - i);
}
