import { centroid, pointInPolygon } from './polygon.js';

/**
 * OSM-kleurnamen → hex (40 stuks). Gedempte waarden i.p.v. de CSS-primaire kleuren: `red` is in OSM
 * vrijwel altijd rode baksteen of rode pannen, geen #ff0000. Sleutels zonder spatie/_/-.
 */
export const COLOUR_NAMES = {
  white: '#ffffff', black: '#1e1e1e', grey: '#8c8c8c', gray: '#8c8c8c', lightgrey: '#c8c8c8',
  darkgrey: '#555555', silver: '#bfbfbf', anthracite: '#3a3d40', red: '#cc0000', darkred: '#8b1a1a',
  maroon: '#7a2a24', brown: '#7b4a32', darkbrown: '#4e3324', saddlebrown: '#8b4513', sienna: '#a0522d',
  chocolate: '#9c5a2c', peru: '#c08050', tan: '#d2b48c', beige: '#e3d8bf', wheat: '#e8d7b0',
  cream: '#f2ead3', ivory: '#f6f2e4', linen: '#f2ece2', yellow: '#e8cf5a', lightyellow: '#f3e9b5',
  gold: '#d4af37', orange: '#d9792b', khaki: '#c3b07a', olive: '#7d7a3c', green: '#4f7a45',
  darkgreen: '#2f4f2f', lightgreen: '#a9cf9a', blue: '#3c5e8c', darkblue: '#23395d', navy: '#22304f',
  lightblue: '#a8c4dc', teal: '#2f7473', pink: '#e0a8b0', salmon: '#d98c74', terracotta: '#b65c3a',
};

/** '#ab3' / '#aabb33' / kleurnaam → '#aabb33' (lowercase); onbekend → undefined. */
export function colourToHex(value) {
  if (typeof value !== 'string') return undefined;
  const v = value.trim().toLowerCase();
  let m = /^#([0-9a-f]{3})$/.exec(v);
  if (m) return `#${[...m[1]].map((c) => c + c).join('')}`;
  m = /^#([0-9a-f]{6})$/.exec(v);
  if (m) return v;
  return COLOUR_NAMES[v.replace(/[\s_-]/g, '')];
}

/** 'Brick;glass' → 'brick'; alleen [a-z_] (waarde komt in city.json en als sleutel in de renderer). */
function materialOf(value) {
  if (typeof value !== 'string') return undefined;
  const v = value.split(';')[0].trim().toLowerCase();
  return /^[a-z_]{2,32}$/.test(v) ? v : undefined;
}

const CHURCH_BUILDINGS = new Set(['church', 'chapel', 'cathedral']);
const FARM_BUILDINGS = new Set(['farm', 'farmhouse']);
const BARN_BUILDINGS = new Set(['barn', 'farm_auxiliary', 'cowshed', 'stable', 'sty', 'agricultural', 'livestock']);
/** Soort pand voor de gevelclassificatie (taak 45) en boerderijherkenning (lib/farms.js): 'church' | 'warehouse' | 'farm' | 'barn' | undefined. */
function buildingKindOf(t) {
  if (CHURCH_BUILDINGS.has(t.building) || t.amenity === 'place_of_worship') return 'church';
  if (t.building === 'warehouse') return 'warehouse';
  if (FARM_BUILDINGS.has(t.building)) return 'farm';
  if (BARN_BUILDINGS.has(t.building)) return 'barn';
  return undefined;
}

/** OSM-tags → {colour?, material?, roofColour?, roofMaterial?, kind?}; afwezig/onbekend wordt weggelaten. */
export function buildingTagsOf(tags = {}) {
  const t = tags ?? {};
  const out = {
    colour: colourToHex(t['building:colour']),
    material: materialOf(t['building:material']),
    roofColour: colourToHex(t['roof:colour']),
    roofMaterial: materialOf(t['roof:material']),
    kind: buildingKindOf(t),
  };
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

export const TAG_FIELDS = ['colour', 'material', 'roofColour', 'roofMaterial', 'kind'];

/**
 * Zet OSM-gebouwtags (`o.tags`, uit buildingTagsOf) op het BAG-pand dat het OSM-centroid bevat
 * (zelfde koppeling als linkOsmNames). Eerste OSM-gebouw wint per veld; landmarks worden overgeslagen.
 * Muteert bagMeta; geeft tellingen per veld en het aantal panden dat iets kreeg.
 */
export function linkOsmTags(osmBuildings, bagMeta) {
  const counts = { colour: 0, material: 0, roofColour: 0, roofMaterial: 0, kind: 0, buildings: 0 };
  for (const o of osmBuildings) {
    if (o.landmark || !o.tags || !Object.keys(o.tags).length) continue;
    const c = centroid(o.footprint);
    const host = bagMeta.find((b) => pointInPolygon(c, b.footprint));
    if (!host) continue;
    let got = false;
    for (const k of TAG_FIELDS) {
      if (o.tags[k] === undefined || host[k] !== undefined) continue;
      host[k] = o.tags[k];
      counts[k]++;
      got = true;
    }
    if (got) counts.buildings++;
  }
  return counts;
}

const POI_HORECA = new Set(['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'biergarten', 'ice_cream', 'food_court', 'nightclub']);
/** OSM-node-tags → 'horeca' | 'winkel' | undefined. */
export function poiKindOf(tags = {}) {
  if (POI_HORECA.has(tags.amenity)) return 'horeca';
  if (tags.shop) return 'winkel';
  return undefined;
}

/**
 * Gebruik van een pand uit BAG-gebruiksdoelen (per verblijfsobject, evt. komma-gescheiden) en OSM-poi's
 * binnen de footprint: horeca-poi > winkel (BAG winkelfunctie of winkel-poi) > meerderheid wonen/kantoor > overig.
 * @returns {'horeca'|'winkel'|'wonen'|'kantoor'|'overig'|undefined}  undefined zonder enige informatie.
 */
export function useOf(gebruiksdoelen = [], pois = []) {
  if (pois.includes('horeca')) return 'horeca';
  const doelen = gebruiksdoelen.flatMap((g) => String(g).split(',')).map((g) => g.trim()).filter(Boolean);
  if (pois.includes('winkel') || doelen.includes('winkelfunctie')) return 'winkel';
  if (!doelen.length) return undefined;
  const wonen = doelen.filter((d) => d === 'woonfunctie').length;
  const kantoor = doelen.filter((d) => d === 'kantoorfunctie').length;
  if (wonen && wonen >= kantoor) return 'wonen';
  if (kantoor) return 'kantoor';
  return 'overig';
}
