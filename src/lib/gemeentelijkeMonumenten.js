import { pointInPolygon, bboxOf } from './polygon.js';

/**
 * Gemeentelijke monumenten Groningen (WFS maps.groningen.nl, CC BY 4.0; spike: spikes/gemeentelijke-monumenten).
 * De laag bevat ook karakteristieke/beeldbepalende panden; alleen G en GL zijn monumenten.
 */
export const MONUMENT_CODES = Object.freeze(['G', 'GL']);
export const isGemeentelijkMonument = (props) => MONUMENT_CODES.includes(props?.beschermingscode);

/**
 * Koppelt monumentpolygonen (spelcoordinaten: {ring: [[x,z]...], props}) aan BAG-panden: het zwaartepunt van het pand
 * valt in de polygoon. Geeft Map<pandId, props>.
 */
export function matchMonumentBuildings(polys, buildings) {
  const boxed = polys.map((p) => ({ ...p, box: bboxOf(p.ring) }));
  const out = new Map();
  for (const b of buildings) {
    if (!b.footprint || b.footprint.length < 4) continue;
    const fp = b.footprint.slice(0, -1);
    const c = [fp.reduce((s, p) => s + p[0], 0) / fp.length, fp.reduce((s, p) => s + p[1], 0) / fp.length];
    for (const p of boxed) {
      if (c[0] < p.box.minX || c[0] > p.box.maxX || c[1] < p.box.minZ || c[1] > p.box.maxZ) continue;
      if (pointInPolygon(c, p.ring)) { out.set(b.id, p.props); break; }
    }
  }
  return out;
}

/** Compacte lijst voor de monumentmarkering: pand-id's (string) gesorteerd, zonder rijksmonumenten (die staan al in b.monument). */
export function monumentIdList(matched, buildings) {
  const rijks = new Set(buildings.filter((b) => b.monument).map((b) => String(b.id)));
  return [...matched.keys()].map(String).filter((id) => !rijks.has(id)).sort();
}
