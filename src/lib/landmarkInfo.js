import { bboxOf, pointInPolygon, centroid } from './polygon.js';
import { mapLabelCandidates } from './wikidata.js';

/**
 * Infokaartjes-API voor landmarks en panden (bron: Wikidata CC0 via `public/wikidata.json`, Rijksmonumentenregister).
 * Bedoeld voor de geplande bekijkmodus (E); toont nu alleen data, geen UI.
 *
 *   installLandmarkInfo(city, wikidata)      eenmalig na het laden van de stad
 *   infoForBuilding(b) → Info | null         pand uit city.buildings
 *   infoAt(x, z)       → Info | null         pand op die plek, anders het dichtstbijzijnde object (beeld, brug, plein, park)
 *   labelCandidates(opts)                    Wikidata-kaartlabels voor minimap en grote kaart (zie wikidata.js)
 *
 * Info = {titel, omschrijving, bouwjaar, architect, rijksmonument, categorie, qid, afbeelding, wikipedia, bron, licentie}
 */

/** Landmark-id (`b.landmark`) → Wikidata-QID; de Wikidata-coördinaat ligt vaak tientallen meters naast het pand. */
export const LANDMARK_QIDS = {
  martinitoren: 'Q1897266', martinikerk: 'Q1905634', forum: 'Q3076424', aakerk: 'Q2255378', stadhuis: 'Q4442092',
  korenbeurs: 'Q2455191', nieuwekerk: 'Q2171982', station: 'Q17937', museum: 'Q1542668', oosterpoort: 'Q2317981',
  prinsentuin: 'Q2367360', ub: 'Q200899',
};
/** Categorieën die in een pand-footprint kunnen liggen; de rest (beeld, brug, plein, park) koppelt op afstand. */
const BUILDING_CATEGORIES = new Set(['kerk', 'museum', 'gebouw', 'huis', 'school', 'hofje', 'klooster', 'poort', 'toren', 'station']);
/** Zoekstraal (m) voor objecten die niet in een pand liggen. */
const NEAR_RADIUS = { beeld: 12, monument: 12, brug: 25, plein: 40, park: 40, poort: 25, kerk: 15, museum: 15, gebouw: 12, toren: 12, station: 20, hofje: 12, school: 12, klooster: 12 };

const commonsUrl = (f) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f.replace(/ /g, '_'))}`;
const wikipediaUrl = (t) => `https://nl.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`;

/** Wikidata-item → Info. */
export function itemInfo(it) {
  return {
    titel: it.n, omschrijving: it.d ?? null, bouwjaar: it.y ?? null, architect: it.a ?? null,
    rijksmonument: it.r ? Number(it.r) : null, categorie: it.c, qid: it.q,
    afbeelding: it.i ? commonsUrl(it.i) : null, wikipedia: it.w ? wikipediaUrl(it.w) : null,
    bron: 'Wikidata', licentie: 'CC0 (afbeelding: zie Commons-pagina)',
  };
}

/** Info uit alleen het Rijksmonumentenregister-record van een pand (geen Wikidata-item). */
function monumentInfo(b) {
  const naam = b.monument?.naam;
  if (!naam) return null;
  if (b.monument.gemeentelijk) {
    return {
      titel: naam, omschrijving: ['Gemeentelijk monument', b.monument.stijl].filter(Boolean).join(' · '), bouwjaar: b.bouwjaar ?? null, architect: null, rijksmonument: null,
      categorie: 'gebouw', qid: null, afbeelding: null, wikipedia: null, bron: 'Gemeente Groningen (monumentenlaag)', licentie: 'CC BY 4.0',
    };
  }
  return {
    titel: naam, omschrijving: 'Rijksmonument', bouwjaar: b.bouwjaar ?? null, architect: null, rijksmonument: b.monument.nr,
    categorie: 'gebouw', qid: null, afbeelding: null, wikipedia: null, bron: 'Rijksmonumentenregister (RCE)', licentie: 'open data',
  };
}

const SNAP_RADIUS = 60, SNAP_BIG_RADIUS = 40, SNAP_BIG_AREA = 200, SNAP_BIG_DOMINANCE = 1.5;
const SNAP_BIG = new Set(['kerk', 'museum', 'school', 'klooster', 'station', 'toren']);
const STOP = new Set(['groningen', 'gebouw', 'huis', 'complex', 'oude', 'nieuwe', 'sint', 'museum', 'kerk']);
const words = (s) => (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
const distToBox = (x, z, box) => Math.hypot(Math.max(box.minX - x, 0, x - box.maxX), Math.max(box.minZ - z, 0, z - box.maxZ));

/** Pand voor een item waarvan het punt buiten alle footprints ligt: naamovereenkomst ≤ 60 m, anders nabij groot pand. */
export function snapBuilding(it, cand) {
  const iw = new Set(words(it.n));
  let byName = null, byNameD = Infinity;
  const bigs = []; // grote panden binnen SNAP_BIG_RADIUS
  for (const { b, box } of cand) {
    const d = distToBox(it.x, it.z, box);
    if (d > SNAP_RADIUS) continue;
    const bw = [...words(b.name), ...words(b.monument?.gemeentelijk ? '' : b.monument?.naam)];
    if (bw.some((w) => iw.has(w)) && d < byNameD) { byName = b; byNameD = d; }
    const area = (box.maxX - box.minX) * (box.maxZ - box.minZ);
    if (SNAP_BIG.has(it.c) && d <= SNAP_BIG_RADIUS && area >= SNAP_BIG_AREA) bigs.push({ b, d, area });
  }
  if (byName) return byName;
  // grote-pand-snap alleen als dat pand duidelijk het grootste in de straal is (anders kan het een buurpand zijn)
  if (!bigs.length) return null;
  bigs.sort((p, q) => q.area - p.area);
  return bigs.length === 1 || bigs[0].area >= SNAP_BIG_DOMINANCE * bigs[1].area ? bigs[0].b : null;
}

/**
 * Koppelt items aan panden. Prioriteit per pand: landmark-QID, rijksmonumentnummer, item-punt in footprint
 * (kleinste footprint wint). Geeft Map<buildingId, item> en de overgebleven (niet aan een pand gekoppelde) items.
 */
export function linkItems(buildings, items) {
  const byQ = new Map(items.map((i) => [i.q, i]));
  const byRijks = new Map();
  for (const i of items) if (i.r && !byRijks.has(i.r)) byRijks.set(i.r, i);
  const linked = new Map(); // building id → { item, how }
  const used = new Set();
  const take = (b, it, how) => { if (!linked.has(b.id) && !used.has(it.q)) { linked.set(b.id, { item: it, how }); used.add(it.q); } };
  const bld = buildings.filter((b) => b.footprint?.length >= 4);
  // 1. landmarks (alle panden van dat landmark krijgen hetzelfde item)
  for (const b of bld) {
    const it = b.landmark && byQ.get(LANDMARK_QIDS[b.landmark]);
    if (it) { if (!linked.has(b.id)) linked.set(b.id, { item: it, how: 'landmark' }); used.add(it.q); }
  }
  // 2. rijksmonumentnummer
  for (const b of bld) {
    const it = b.monument?.nr != null && byRijks.get(String(b.monument.nr));
    if (it) take(b, it, 'rijksmonument');
  }
  // 3. punt in footprint
  const cand = bld.filter((b) => !b.landmark && !linked.has(b.id)).map((b) => ({ b, box: bboxOf(b.footprint) }));
  for (const it of items) {
    if (used.has(it.q) || !BUILDING_CATEGORIES.has(it.c)) continue;
    let hit = null, hitArea = Infinity;
    for (const { b, box } of cand) {
      if (linked.has(b.id) || it.x < box.minX || it.x > box.maxX || it.z < box.minZ || it.z > box.maxZ) continue;
      const area = (box.maxX - box.minX) * (box.maxZ - box.minZ);
      if (area < hitArea && pointInPolygon([it.x, it.z], b.footprint)) { hit = b; hitArea = area; }
    }
    if (hit) take(hit, it, 'positie');
  }
  // 4. coördinaat naast het pand: snap binnen SNAP_RADIUS naar een pand met overeenkomende naam, of (grote categorieën) het dichtstbijzijnde grote pand
  for (const it of items) {
    if (used.has(it.q) || !BUILDING_CATEGORIES.has(it.c)) continue;
    const b = snapBuilding(it, cand.filter(({ b }) => !linked.has(b.id)));
    if (b) take(b, it, 'snap');
  }
  return { linked, loose: items.filter((i) => !used.has(i.q)) };
}

export function createLandmarkInfo(city, data) {
  const items = data?.items ?? [];
  const buildings = city?.buildings ?? [];
  const { linked, loose } = linkItems(buildings, items);
  const boxes = buildings.filter((b) => b.footprint?.length >= 4).map((b) => ({ b, box: bboxOf(b.footprint) }));
  const byQ = new Map(items.map((i) => [i.q, i]));
  const centerOf = new Map(); // qid → [x, z] van het gekoppelde pand (grootste footprint)
  for (const [id, { item }] of linked) {
    const b = buildings.find((x) => x.id === id);
    if (!b) continue;
    const bb = bboxOf(b.footprint), area = (bb.maxX - bb.minX) * (bb.maxZ - bb.minZ);
    const prev = centerOf.get(item.q);
    if (!prev || area > prev.area) centerOf.set(item.q, { area, xz: centroid(b.footprint) });
  }

  const api = {
    items, linked, loose, byQ,
    infoForBuilding(b) {
      const l = b && linked.get(b.id);
      return l ? itemInfo(l.item) : b ? monumentInfo(b) : null;
    },
    infoAt(x, z) {
      let best = null, bestArea = Infinity;
      for (const { b, box } of boxes) {
        if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
        const area = (box.maxX - box.minX) * (box.maxZ - box.minZ);
        if (area < bestArea && pointInPolygon([x, z], b.footprint)) { best = b; bestArea = area; }
      }
      const inBuilding = best && api.infoForBuilding(best);
      if (inBuilding) return inBuilding;
      let it = null, d = Infinity;
      for (const i of loose) {
        const r = NEAR_RADIUS[i.c];
        if (!r) continue;
        const dd = Math.hypot(i.x - x, i.z - z);
        if (dd <= r && dd < d) { it = i; d = dd; }
      }
      return it ? itemInfo(it) : best ? monumentInfo(best) : null;
    },
    /** Wikidata-kaartlabels (aflopend op belang). `manual` = handmatige labels [{label,x,z}]; `manualLandmarkIds` = landmark-id's die al een handmatig label hebben. */
    labelCandidates({ manual = [], manualLandmarkIds = [] } = {}) {
      const skip = new Set(manualLandmarkIds.map((id) => LANDMARK_QIDS[id]).filter(Boolean));
      const placed = items.filter((i) => !skip.has(i.q)).map((i) => {
        const c = centerOf.get(i.q);
        return c ? { ...i, x: c.xz[0], z: c.xz[1] } : i;
      });
      return mapLabelCandidates(placed, manual);
    },
  };
  return api;
}

let current = null;
export function installLandmarkInfo(city, data) { current = createLandmarkInfo(city, data); return current; }
export const getLandmarkInfo = () => current;
export const infoForBuilding = (b) => current?.infoForBuilding(b) ?? null;
export const infoAt = (x, z) => current?.infoAt(x, z) ?? null;

/** Haalt `wikidata.json` op (stil leeg bij ontbreken) en installeert de API. */
export async function loadLandmarkInfo(city, url = './wikidata.json') {
  let data = null;
  try { const res = await fetch(url); if (res.ok) data = await res.json(); } catch { /* optioneel bestand */ }
  return installLandmarkInfo(city, data);
}
