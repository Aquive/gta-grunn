// Straatreferentie laden (public/straatref/index.json → <slug>.json) en op de stad toepassen; zie docs/straatref.md.
// ?straatref=0 = uit (A/B-vergelijking met de generieke gevels).
import { decodeStreetRefs, applyStreetRefs, signPoisWithSpecs, specEdges } from './lib/streetRef.js';
import { createRoadIndex } from './lib/nearestRoad.js';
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
  // straatgevel (en zijgevel bij hoekpanden) één keer per spec-pand: gevels, geveltop, luifel, bouwkit en reclame delen hem
  const roadIndex = createRoadIndex(city.roads ?? []);
  let corners = 0;
  for (const b of city.buildings) {
    if (!b.sr || b.landmark || !b.footprint || b.footprint.length < 4) continue;
    const { voor, zij } = specEdges(b, roadIndex);
    b.srEdge = voor;
    b.srSide = zij;
    if (zij) corners++;
  }
  const inside = (b, x, z) => pointInPolygon([x, z], b.footprint) || distToFootprint([x, z], b.footprint) < 2;
  const r = signPoisWithSpecs(city.pois ?? [], city.buildings.filter((b) => b.sr), inside);
  city.pois = r.pois;
  return { buildings: n, signsAdded: r.added, signsLinked: r.linked, corners };
}
