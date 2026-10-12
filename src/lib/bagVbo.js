import { pointInPolygon, bboxOf } from './polygon.js';
import { useOf } from './osmBuildingTags.js';

/**
 * Mag de verblijfsobject-cache gebruikt worden? Alleen na een volledige run (done.json van fetch-gebruiksdoel)
 * met dezelfde bbox; anders zou build-city stilzwijgend met halve data een `use` toekennen.
 * @param {{total:number, bbox:string}|null} done  inhoud van done.json (null = ontbreekt)
 * @param {string} bbox  verwachte RD-bbox 'minX,minY,maxX,maxY'
 * @param {number} rows  aantal ingelezen rijen
 */
export function vboCacheUsable(done, bbox, rows) {
  if (!done) return { ok: false, reason: 'geen done.json (fetch niet voltooid)' };
  if (done.bbox !== bbox) return { ok: false, reason: `bbox ${done.bbox} ≠ ${bbox}` };
  if (rows !== done.total) return { ok: false, reason: `${rows} rijen in cache, done.json zegt ${done.total}` };
  return { ok: true };
}

/** [[pandidentificatie (evt. komma-lijst), gebruiksdoel], …] → Map pand → gebruiksdoelen. */
export function groupByPand(rows) {
  const byPand = new Map();
  for (const [pand, doel] of rows) {
    for (const id of String(pand ?? '').split(',')) {
      if (!id) continue;
      if (!byPand.has(id)) byPand.set(id, []);
      byPand.get(id).push(doel);
    }
  }
  return byPand;
}

/** `use` per BAG-pand uit gebruiksdoelen + winkel/horeca-poi's ([x, z, kind]) binnen de footprint; tellingen per waarde. */
export function assignUse(meta, byPand, pois) {
  const counts = {};
  for (const m of meta) {
    const box = bboxOf(m.footprint);
    const inside = pois.filter(([x, z]) => x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ
      && pointInPolygon([x, z], m.footprint));
    const use = useOf(byPand.get(m.id) ?? [], inside.map((p) => p[2]));
    if (!use) continue;
    m.use = use;
    // openingstijden van de poi die het gebruik bepaalt (horeca gaat voor winkel); geen poi = geen tijden
    const own = inside.filter((p) => p[2] === use && p[3]);
    if (own.length) m.oh = own[0][3];
    counts[use] = (counts[use] ?? 0) + 1;
  }
  return counts;
}
