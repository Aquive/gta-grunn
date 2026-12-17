// Straatreferentie laden (public/straatref/index.json → <slug>.json) en op de stad toepassen; zie docs/straatref.md.
// ?straatref=0 = uit (A/B-vergelijking met de generieke gevels).
import { decodeStreetRefs, applyStreetRefs, signPoisWithSpecs } from './lib/streetRef.js';
import { pointInPolygon } from './lib/polygon.js';
import { distToFootprint } from './lib/streetRefIndex.js';

export async function loadStreetRefs() {
  if (new URLSearchParams(location.search).get('straatref') === '0') return new Map();
  try {
    const idx = await fetch('./straatref/index.json').then((r) => (r.ok ? r.json() : null));
    const files = await Promise.all((idx?.straten ?? []).map((s) => fetch(`./straatref/${s}.json`).then((r) => (r.ok ? r.json() : null), () => null)));
    return decodeStreetRefs(files.filter(Boolean), (m) => console.warn(m));
  } catch { return new Map(); }
}

/** Specs aan de panden hangen en gevelreclame-pois bijwerken; vóór de bouw van gevels, details en borden. */
export function applyStreetRefsToCity(city, specs) {
  const n = applyStreetRefs(city.buildings, specs);
  if (!n) return { buildings: 0 };
  const inside = (b, x, z) => pointInPolygon([x, z], b.footprint) || distToFootprint([x, z], b.footprint) < 2;
  const r = signPoisWithSpecs(city.pois ?? [], city.buildings.filter((b) => b.sr), inside);
  city.pois = r.pois;
  return { buildings: n, signsAdded: r.added, signsLinked: r.linked };
}
