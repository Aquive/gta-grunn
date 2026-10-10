// Materiaalslots van de BGT-grondlaag (src/ground.js): ÉÉN plek per grondklasse (src/lib/bgt.js GROUND_CLASSES).
//
// Standaard delen de klassen twee materialen, zodat de hele grondlaag in twee meshes past:
//   'effen'   — kleur per vertex; groenklassen (gras, plantsoen, heesters, bos, bouwland, oever) krijgen per vertex
//               het procedurele gras van grass.js (attribuut aGrassKind, −1 = geen gras: asfalt, water, kade …);
//   'bestrat' — de klinker/kinderkopjes-textuur (materials.js cobbleTexture) getint per vertex (trottoir, klinkers,
//               voetgangersgebied, parkeervlak, overige verharding).
// Een eigen textuur voor één klasse (bv. gele klinkers voetgangersgebied, visgraat, grastextuur): geef die klasse een
// `material`-fabriek. Die klasse krijgt dan een eigen mesh (één extra draw call) met uv in meters (u = x, v = z),
// op dezelfde GREEN-hoogte, met de eigen polygonOffset-variant GREEN_VARIANT.bgtOwn (layers.js). Bijvoorbeeld:
//   GROUND_SLOTS.voetgangers.material = () => new THREE.MeshLambertMaterial({ map: geleKlinkerTextuur() });
// `color` blijft dan de vertexkleur (zet die op '#ffffff' voor een ongetinte textuur, en vertexColors: true).
import * as THREE from 'three';
import { cobbleTexture, tintRatio, WATER_COLOR } from './materials.js';
import { GREEN_VARIANT, layerMaterial } from './layers.js';
import { patchContextGrass } from './grass.js';
import { greenKindIndex } from './lib/countryside.js';

/** Gemiddelde kleur van de klinkerfoto (cobbleTexture); tint = doelkleur / dit gemiddelde. */
export const COBBLE_MEAN = '#77706a';

/** Per grondklasse: groep ('effen' | 'bestrat') en doelkleur; optioneel `material: () => THREE.Material`. */
export const GROUND_SLOTS = {
  asfalt: { group: 'effen', color: '#3c3c3e' },
  rijklinker: { group: 'bestrat', color: '#7b6a60' },
  fietspad: { group: 'effen', color: '#8c3b2e' },
  fietsklinker: { group: 'bestrat', color: '#8a5048' },
  trottoir: { group: 'bestrat', color: '#a9a49c' },
  voetgangers: { group: 'bestrat', color: '#9a8a78' },
  parkeren: { group: 'bestrat', color: '#808080' },
  verhard: { group: 'bestrat', color: '#9b958c' },
  halfverhard: { group: 'effen', color: '#b4a78c' },
  gras: { group: 'effen', grass: 'lawn', color: '#6a9a4e' },
  plantsoen: { group: 'effen', grass: 'lawn', color: '#5c8a45' },
  heesters: { group: 'effen', grass: 'scrub', color: '#4a7038' },
  bos: { group: 'effen', grass: 'forest', color: '#3f5f32' },
  bouwland: { group: 'effen', grass: 'farmland', color: '#8b7556' },
  water: { group: 'effen', color: WATER_COLOR },
  oever: { group: 'effen', grass: 'meadow', color: '#6f8656' },
  spoor: { group: 'effen', color: '#7b7068' },
  kade: { group: 'effen', color: '#8e8a84' },
  kunstwerk: { group: 'effen', color: '#9a9690' },
  erf: { group: 'effen', color: '#9c9a86' },
};

/**
 * Kleur per fysiek voorkomen (BGT plus-fysiekVoorkomen) voor de verharde klassen: klinkers rood-bruin, betonstenen
 * grijs, tegels licht, sierbestrating (binnenstad) warm geel-beige. Rood asfalt op fietspaden blijft rood.
 */
export const SURFACE_COLORS = {
  'gebakken klinkers': '#7a5d53',
  'betonstraatstenen': '#8c8984',
  'tegels': '#aeaaa2',
  'sierbestrating': '#a8946f',
  'beton element': '#a6a39c',
  'cementbeton': '#a19e98',
  'grind': '#b2a994',
  'zand': '#c6b68e',
  'kunststof': '#5d7d4c',
};
const HARD = new Set(['asfalt', 'rijklinker', 'fietsklinker', 'trottoir', 'voetgangers', 'parkeren', 'verhard', 'halfverhard']);

/** Grassoort-index (grass.js GREEN_KINDS) per klasse; −1 = geen gras. */
export function grassKind(cls) {
  const k = GROUND_SLOTS[cls]?.grass;
  return k ? greenKindIndex(k) : -1;
}

const shared = new Map();
// grass.js 'context'-modus: soort per vertex, −1 = vertexkleur houden; de 'rural'-weging (alleen voor soort 9) staat op 1
const ALL_RURAL = { data: new Uint8Array([255]), w: 1, h: 1, box: { minX: 0, minZ: 0, maxX: 1, maxZ: 1 } };

/**
 * polygonOffset-variant (layers.js GREEN_VARIANT) voor een materiaalsleutel van de grondlaag: 'effen', 'bestrat' of
 * 'cls:<klasse>' (eigen materiaal). Elke sleutelsoort een eigen variant: nooit twee BGT-meshes met dezelfde diepte.
 */
export function groundVariant(key) {
  if (key === 'effen') return GREEN_VARIANT.bgt;
  if (key === 'bestrat') return GREEN_VARIANT.bgtPaved;
  if (String(key).startsWith('cls:')) return GREEN_VARIANT.bgtOwn;
  throw new Error(`onbekende grondmateriaalsleutel: ${key}`);
}

/** Materiaal voor een gedeelde groep ('effen' | 'bestrat'); één instantie per groep. */
export function groupMaterial(group) {
  if (shared.has(group)) return shared.get(group);
  const mat = group === 'bestrat' ? new THREE.MeshLambertMaterial({ map: cobbleTexture(), vertexColors: true })
    : patchContextGrass(new THREE.MeshLambertMaterial({ vertexColors: true }), ALL_RURAL);
  // Eigen GREEN-variant per groep (groundVariant): alles daarboven (OSM-wegen en -pleinen, markering, spoorballast) en
  // het OSM-groen op dezelfde hoogte (GREEN_VARIANT.osm) wint. De BGT is in principe vlakdekkend, maar klassen uit
  // verschillende collecties overlappen soms (kunstwerk over trottoir): 'bestrat' ligt dan vast vóór 'effen'.
  layerMaterial(mat, 'GREEN', groundVariant(group));
  mat.name = `bgt-${group}`;
  shared.set(group, mat);
  return mat;
}

/** Doelkleur (hex) voor klasse + fysiek voorkomen. */
export function targetColor(cls, surf = '') {
  const s = GROUND_SLOTS[cls];
  if (!s) return '#ff00ff';
  return (HARD.has(cls) && SURFACE_COLORS[surf]) || s.color;
}

/** Vertexkleur [r, g, b] (lineair) voor een klasse: bij 'bestrat' relatief t.o.v. de klinkerfoto. */
export function slotColor(cls, surf = '') {
  const s = GROUND_SLOTS[cls];
  if (!s) return [1, 0, 1];
  const hex = targetColor(cls, surf);
  if (s.group === 'bestrat' && !s.material) return tintRatio(hex, COBBLE_MEAN);
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}
