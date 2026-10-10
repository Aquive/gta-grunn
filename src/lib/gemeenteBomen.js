/**
 * Bomen gemeente Groningen (WFS maps.groningen.nl, CC BY 4.0) → tree-props voor city.json. Pure logica (geen three).
 * Rijen komen uit `npm run fetch:bomen` (.cache/bomen/bomen.json): { lon, lat, BOOMSOORT, LATIJNSE_NAAM, BOOMHOOGTE,
 * KIEMJAAR, MONUMENTAAL }. Het resultaat is een gewone tree-prop: { kind:'tree', x, z, genus, height, mon? } (genus =
 * Latijnse geslachtsnaam in kleine letters, wat treeTypeOf al kent; Nederlandse naam alleen als de Latijnse ontbreekt).
 */
import { GENUS, posHash } from './treeTypes.js';


/** Een OSM-boom binnen deze afstand (m) van een gemeenteboom is dezelfde boom. */
export const DEDUP_RADIUS = 3;
/** Monumentale bomen zijn groter: hoogte ×, (kroon ×1,12 in treeDims via `mon`). */
export const MONUMENTAL_HEIGHT = 1.15;
const MAX_HEIGHT = 25;

/** Hoogteklasse (BOOMHOOGTE) → [min, max] m; null als onbekend. */
export function heightClass(str) {
  const s = String(str ?? '').toLowerCase();
  let m;
  if ((m = s.match(/(\d+)\s*tot\s*(\d+)/))) return [Number(m[1]), Number(m[2])];
  if ((m = s.match(/tot\s*(\d+)/))) return [3, Number(m[1])];
  if ((m = s.match(/(\d+)\s*m\.?\s*en\s*hoger/))) return [Number(m[1]), Number(m[1]) + 3];
  return null;
}

/** Hoogte (m): deterministisch binnen de klasse (kern van de klasse, zodat een rij niet egaal wordt); monumentaal ×1,15; max 25. */
export function treeHeight(str, x, z, monumental = false) {
  const c = heightClass(str);
  if (!c) return undefined;
  let h = c[0] + (c[1] - c[0]) * (0.2 + 0.6 * posHash(x, z, 21));
  if (monumental) h *= MONUMENTAL_HEIGHT;
  return Math.round(Math.min(MAX_HEIGHT, h) * 10) / 10;
}

/** Geslacht uit een Latijnse naam ("Tilia × europaea 'Pallida'" → "tilia"); '' als onbruikbaar. */
export function latinGenus(name) {
  const g = String(name ?? '').trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  return /^[a-z]{3,}$/.test(g) && g !== 'verwijderd' ? g : '';
}

/** Is dit geslacht herkend door de boomtypes (src/lib/treeTypes.js)? */
export const knownGenus = (g) => Object.hasOwn(GENUS, g);

/**
 * Gemeenterij → tree-prop of null (verwijderde boom, geen coördinaat, buiten `accept`).
 * @param {(lat: number, lon: number) => {x: number, z: number}} project
 */
export function treeFromRow(row, project, accept = () => true) {
  const lat = Number(row.lat ?? row.LAT), lon = Number(row.lon ?? row.LON);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (/^verwijderd/i.test(String(row.LATIJNSE_NAAM ?? row.BOOMSOORT ?? ''))) return null;
  const p = project(lat, lon);
  const x = Math.round(p.x * 10) / 10, z = Math.round(p.z * 10) / 10;
  if (!accept(x, z)) return null;
  const mon = /monumental/i.test(String(row.MONUMENTAAL ?? ''));
  const out = { kind: 'tree', x, z };
  const genus = latinGenus(row.LATIJNSE_NAAM);
  if (genus && knownGenus(genus)) out.genus = genus;
  else if (row.BOOMSOORT) out.species = String(row.BOOMSOORT).toLowerCase(); // Nederlandse naam: treeTypeOf kent o.a. eik/es/wilg/els/populier
  const height = treeHeight(row.BOOMHOOGTE, x, z, mon);
  if (height) out.height = height;
  if (mon) out.mon = 1;
  out.src = 'gem';
  return out;
}

/**
 * OSM-bomen samenvoegen met de gemeentebomen: gemeente is leidend; een OSM-boom binnen `radius` van een gemeenteboom
 * vervalt (zelfde boom). Andere props blijven. Handmatige fixes (PLACE_FIXES) komen daarna en gaan voor.
 * @returns {{trees: object[], dropped: number}} gemeente eerst, dan overgebleven OSM-/overige bomen
 */
export function mergeTrees(gemeente, other, radius = DEDUP_RADIUS) {
  const cell = radius, key = (v) => Math.floor(v / cell);
  const grid = new Map();
  for (const t of gemeente) { const k = key(t.x) + ',' + key(t.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(t); }
  const near = (t) => {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const g of grid.get((key(t.x) + dx) + ',' + (key(t.z) + dz)) ?? []) if (Math.hypot(g.x - t.x, g.z - t.z) < radius) return true;
    }
    return false;
  };
  const kept = other.filter((t) => !near(t));
  return { trees: [...gemeente, ...kept], dropped: other.length - kept.length };
}
