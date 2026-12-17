import { pointInPolygon, bboxOf } from './polygon.js';

/**
 * Gemeentelijke monumenten Groningen (WFS maps.groningen.nl, CC BY 4.0; spike: spikes/gemeentelijke-monumenten).
 * De laag bevat ook karakteristieke/beeldbepalende panden; alleen G en GL zijn monumenten.
 *
 * In het spel krijgt zo'n pand `b.monument = {gemeentelijk: true, naam?, stijl?}` (zonder `nr`: dat is het
 * rijksmonumentnummer). Een rijksmonument houdt zijn eigen record (`{nr, naam, type?, materiaal?, ankers?}`).
 */
export const MONUMENT_CODES = Object.freeze(['G', 'GL']);
export const isGemeentelijkMonument = (props) => MONUMENT_CODES.includes(props?.beschermingscode);
export const isGemeentelijk = (b) => !!b?.monument?.gemeentelijk;

/** Strenge koppelregels: de laag heeft soms bouwblokbrede polygonen of parken ("..., omgeving"). */
export const MATCH = Object.freeze({
  minOverlap: 0.6, // aandeel van het pand (oppervlak) dat in de polygoon ligt
  minBuildingArea: 15, // m²: kleine bijgebouwen en schuurtjes tellen niet mee
  maxPolyArea: 8000, // m²: grotere polygonen zijn parken/gebieden
  samples: 6, // steekproefraster per as binnen het pand
});

const ringArea = (r) => { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(a) / 2; };
const NAME_AREA_RE = /\b(?:omgeving|park|plantsoen|begraafplaats)\b/i;

/** Aandeel (0..1) van het pand dat in de polygoon valt, geschat met een steekproefraster binnen het pand. */
export function overlapFraction(footprint, ring, box = bboxOf(ring), n = MATCH.samples) {
  const fb = bboxOf(footprint);
  if (fb.maxX < box.minX || fb.minX > box.maxX || fb.maxZ < box.minZ || fb.minZ > box.maxZ) return 0;
  let inB = 0, inBoth = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const p = [fb.minX + ((i + 0.5) / n) * (fb.maxX - fb.minX), fb.minZ + ((j + 0.5) / n) * (fb.maxZ - fb.minZ)];
    if (!pointInPolygon(p, footprint)) continue;
    inB++;
    if (pointInPolygon(p, ring)) inBoth++;
  }
  return inB ? inBoth / inB : 0;
}

/**
 * Koppelt monumentpolygonen (spelcoordinaten: {ring: [[x,z]...], props}) aan BAG-panden. De laag heeft geen BAG-id of
 * adresveld, dus: het pand moet voor ≥ MATCH.minOverlap in de polygoon liggen, de polygoon mag geen park/gebied zijn en
 * een bijgebouwtje (< MATCH.minBuildingArea) telt niet. Geeft Map<pandId, props>.
 */
export function matchMonumentBuildings(polys, buildings, opts = {}) {
  const M = { ...MATCH, ...opts };
  const boxed = polys
    .filter((p) => ringArea(p.ring) <= M.maxPolyArea && !NAME_AREA_RE.test(p.props?.mon_objectnaam ?? ''))
    .map((p) => ({ ...p, box: bboxOf(p.ring) }));
  const out = new Map();
  for (const b of buildings) {
    if (!b.footprint || b.footprint.length < 4 || ringArea(b.footprint) < M.minBuildingArea) continue;
    const fb = bboxOf(b.footprint);
    let best = null, bestF = M.minOverlap;
    for (const p of boxed) {
      if (fb.maxX < p.box.minX || fb.minX > p.box.maxX || fb.maxZ < p.box.minZ || fb.minZ > p.box.maxZ) continue;
      const f = overlapFraction(b.footprint, p.ring, p.box, M.samples);
      if (f >= bestF) { best = p; bestF = f; }
    }
    if (best) out.set(b.id, best.props);
  }
  return out;
}

/** Compacte lijst voor de monumentmarkering: pand-id's (string) gesorteerd, zonder rijksmonumenten (die staan al in b.monument). */
export function monumentIdList(matched, buildings) {
  const rijks = new Set(buildings.filter((b) => b.monument && !b.monument.gemeentelijk).map((b) => String(b.id)));
  return [...matched.keys()].map(String).filter((id) => !rijks.has(id)).sort();
}

/** `mon_objectnaam` ("Grote Leliestraat 34, Pieternella Gasthuis") → korte titel voor kaartje/markering. */
export function monumentNaam(props) {
  const n = String(props?.mon_objectnaam ?? '').replace(/\s+/g, ' ').trim();
  return n.length > 70 ? `${n.slice(0, 67).replace(/[\s,;+]+\S*$/, '')}…` : n;
}

/**
 * Zet `b.monument = {gemeentelijk: true, naam?, stijl?}` op panden uit de lijst (`public/gemeentelijke-monumenten.json`:
 * `{ids, info: {id: [naam, bouwstijl]}}`) die nog geen rijksmonument zijn. Geeft het aantal gekoppelde panden.
 */
export function linkGemeentelijkeMonumenten(buildings, data) {
  const ids = new Set(data?.ids ?? []);
  let n = 0;
  for (const b of buildings) {
    if (b.monument || !ids.has(String(b.id))) continue;
    const [naam, stijl] = data.info?.[b.id] ?? [];
    b.monument = { gemeentelijk: true, ...(naam ? { naam } : {}), ...(stijl ? { stijl } : {}) };
    n++;
  }
  return n;
}
