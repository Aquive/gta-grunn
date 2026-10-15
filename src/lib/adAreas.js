// Reclamegebieden (puur): waar ligt een punt (binnenstad, Grote Markt, Vismarkt, station, winkelstraten,
// uitgaansstraten, hoofdroutes)? Gebruikt door de verdeler (lib/adMix.js) om campagnes met voorkeurslocaties (`areas` in
// campaigns.json, §2 van docs/gta-grunn-campagnes-contentplan.md) daar vaker te tonen en elders zelden.
// Geometrie: een polygoon (Diepenring), cirkels rond pleinen en buffers langs straten (op naam uit city.roads).
// Coördinaten: wereld-xz in meters (x oost, z zuid; Grote Markt ≈ (45, 68)), gemeten uit public/city.json.
import { pointInPolygon } from './polygon.js';
import { createRoadIndex, nearestRoadName } from './nearestRoad.js';

/** Binnenstad = binnen de Diepenring (Noorderhaven, Turfsingel, Schuitendiep, Gedempte Kattendiep/Zuiderdiep, Westerhaven, Lage der A). */
export const BINNENSTAD = Object.freeze([
  [-720, -200], [-300, -365], [100, -375], [370, -85], [530, -70], [530, 290], [455, 385], [330, 565],
  [-300, 565], [-620, 635], [-725, 400],
]);

/** Pleinen als cirkels [x, z, r] (midden en maat uit city.plazas). */
export const CIRCLES = Object.freeze({
  grote_markt: [45, 68, 135],
  vismarkt: [-101, 241, 95],
  station: [-200, 885, 150],
  poeleplein: [292, 115, 45],
});

/** Straten (namen uit city.roads) met een buffer van `STREET_BUFFER` m. */
export const STREETS = Object.freeze({
  winkelstraten: ['Herestraat', 'Folkingestraat', 'Zwanestraat', 'Oosterstraat', 'Oude Ebbingestraat', 'Gelkingestraat', 'Guldenstraat', 'Brugstraat', "Oude Kijk in 't Jatstraat", 'Waagplein', 'Vismarkt', 'Grote Markt'],
  uitgaansstraten: ['Poelestraat', 'Peperstraat', 'Grote Kromme Elleboog', 'Kleine Kromme Elleboog', 'Oosterstraat'],
  poelestraat: ['Poelestraat'],
  peperstraat: ['Peperstraat'],
});
export const STREET_BUFFER = 16;
/** Hoofdroutes: wegen van deze klassen (OSM `highway`), buffer `MAIN_BUFFER` m. */
export const MAIN_KINDS = new Set(['primary', 'secondary', 'tertiary', 'trunk']);
export const MAIN_BUFFER = 14;
export const STREET_OF_DIST = 25;

/** Gebiedsnamen uit de data → de namen hierboven. Niet genoemde namen (bv. `bouwplaatsen`) zijn onbekend: de verdeler negeert ze. */
export const AREA_ALIASES = Object.freeze({
  binnenstad: 'binnenstad', centrum: 'binnenstad',
  grote_markt: 'grote_markt', vismarkt: 'vismarkt',
  station: 'station', fietsenstallingen: 'station', fietsparkeren: 'station',
  winkelstraten: 'winkelstraten', moderne_winkelstraten: 'winkelstraten',
  uitgaansstraten: 'uitgaansstraten', studentenstraten: 'uitgaansstraten', poelestraat: 'poelestraat', peperstraat: 'peperstraat',
  hoofdstraten: 'hoofdroute', doorgaande_wegen: 'hoofdroute', fietsroutes: 'hoofdroute',
  horeca: 'horeca', winkel: 'winkel',
  hele_stad: 'hele_stad',
});

/** Canonieke, bekende gebiedsnamen van een lijst uit de data (onbekende vallen weg, dubbele één keer). */
export function canonicalAreas(list = []) {
  return [...new Set((list ?? []).map((a) => AREA_ALIASES[a]).filter(Boolean))];
}

const CELL = 50;
const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const u = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)) : 0;
  return Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz);
};

/** Segmentrooster voor afstand-tot-polylijn; `near(x, z, r)` = ligt een segment binnen r m? */
function segmentGrid(lines) {
  const cells = new Map();
  for (const pts of lines) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    for (let cx = Math.floor(Math.min(a[0], b[0]) / CELL); cx <= Math.floor(Math.max(a[0], b[0]) / CELL); cx++) {
      for (let cz = Math.floor(Math.min(a[1], b[1]) / CELL); cz <= Math.floor(Math.max(a[1], b[1]) / CELL); cz++) {
        const k = `${cx},${cz}`;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push([a, b]);
      }
    }
  }
  return {
    near(x, z, r) {
      for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) {
        for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
          for (const [a, b] of cells.get(`${cx},${cz}`) ?? []) if (segDist(x, z, a, b) <= r) return true;
        }
      }
      return false;
    },
  };
}

/**
 * Gebiedsindex. `areasAt(x, z)` = canonieke gebiedsnamen op dat punt (altijd met `hele_stad`); `streetAt(x, z)` = naam van
 * de dichtstbijzijnde straat binnen `STREET_OF_DIST` m (voor de regel "niet vijf keer op rij langs een straat"), anders null.
 * @param {{roads?: {name?: string, kind?: string, points: number[][]}[]}} [city]  zonder wegen alleen polygoon en cirkels
 */
export function createAreaIndex({ roads = [] } = {}) {
  const streets = Object.fromEntries(Object.entries(STREETS).map(([area, names]) => {
    const set = new Set(names);
    return [area, segmentGrid(roads.filter((r) => r.name && set.has(r.name) && r.points?.length > 1).map((r) => r.points))];
  }));
  const named = createRoadIndex(roads.filter((r) => r.points?.length > 1));
  const main = segmentGrid(roads.filter((r) => MAIN_KINDS.has(r.kind) && r.points?.length > 1).map((r) => r.points));
  return {
    streetAt: (x, z) => nearestRoadName(named, x, z, STREET_OF_DIST) ?? null,
    areasAt(x, z) {
      const out = ['hele_stad'];
      if (pointInPolygon([x, z], BINNENSTAD)) out.push('binnenstad');
      for (const [name, [cx, cz, r]] of Object.entries(CIRCLES)) if (Math.hypot(x - cx, z - cz) <= r) out.push(name);
      for (const [name, g] of Object.entries(streets)) if (g.near(x, z, STREET_BUFFER)) out.push(name);
      if (main.near(x, z, MAIN_BUFFER)) out.push('hoofdroute');
      if (out.includes('poeleplein') && !out.includes('uitgaansstraten')) out.push('uitgaansstraten');
      return out;
    },
  };
}
