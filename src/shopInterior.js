// Interieur per soort zaak (lib/shopInterior.js): public/winkelbinnen.json laden (npm run build:winkelbinnen) en
// beschikbaar maken voor de gevels (facadegen.js, aMod.x) en de gebakken panden (panden.js, aWin.y).
// ?winkelbinnen=0 = uit (alle etalages de mix, ter vergelijking).
import { decodeInteriors, interiorFor } from './lib/shopInterior.js';

let lookup = new Map();

export async function loadShopInteriors() {
  if (new URLSearchParams(location.search).get('winkelbinnen') === '0') return new Map();
  try {
    const doc = await fetch('./winkelbinnen.json').then((r) => (r.ok ? r.json() : null), () => null);
    return decodeInteriors(doc);
  } catch { return new Map(); }
}

/** Vóór de bouw van de gevels en panden aanroepen. */
export function setShopInteriors(map) { lookup = map ?? new Map(); }

/** Interieurtype van een pand (0 = mix); `gType` 3 = horecapui. */
export const shopInteriorOf = (bld, gType = -1) => interiorFor(bld, lookup, gType);
