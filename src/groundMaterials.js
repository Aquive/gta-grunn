// Materiaalslots van de BGT-grondlaag (src/ground.js): ÉÉN plek per grondklasse (src/lib/bgt.js GROUND_CLASSES).
//
// Standaard delen de klassen drie materialen, zodat de hele grondlaag in drie draw calls past:
//   'gras'    — het procedurele gras van grass.js, soort per vertex (gras, plantsoen, heesters, bos, bouwland, oever);
//   'effen'   — kleur per vertex, geen textuur (asfalt, fietspad, water, onverhard, kade, erf);
//   'bestrat' — de klinker/kinderkopjes-textuur (materials.js cobbleTexture) getint per vertex (trottoir, klinkers,
//               voetgangersgebied, parkeervlak, overige verharding).
// Een eigen textuur voor één klasse (bv. gele klinkers voetgangersgebied, visgraat, grastextuur): geef die klasse een
// `material`-fabriek. Die klasse krijgt dan een eigen mesh (één extra draw call) met uv in meters (u = x, v = z),
// op dezelfde GREEN-hoogte, met polygonOffset-variant 'textured' (layers.js). Bijvoorbeeld:
//   GROUND_SLOTS.voetgangers.material = () => new THREE.MeshLambertMaterial({ map: geleKlinkerTextuur() });
// `color` blijft dan de vertexkleur (zet die op '#ffffff' voor een ongetinte textuur, en vertexColors: true).
import * as THREE from 'three';
import { cobbleTexture, tintRatio, WATER_COLOR } from './materials.js';
import { layerMaterial } from './layers.js';
import { createGrassMaterial } from './grass.js';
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
  gras: { group: 'gras', grass: 'lawn', color: '#6a9a4e' },
  plantsoen: { group: 'gras', grass: 'lawn', color: '#5c8a45' },
  heesters: { group: 'gras', grass: 'scrub', color: '#4a7038' },
  bos: { group: 'gras', grass: 'forest', color: '#3f5f32' },
  bouwland: { group: 'gras', grass: 'farmland', color: '#8b7556' },
  water: { group: 'effen', color: WATER_COLOR },
  oever: { group: 'gras', grass: 'meadow', color: '#6f8656' },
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
/** Materiaal voor een gedeelde groep ('gras' | 'effen' | 'bestrat'); één instantie per groep. `groundMask`: grass.js. */
export function groupMaterial(group, { groundMask = null } = {}) {
  if (shared.has(group)) return shared.get(group);
  const mat = group === 'bestrat' ? new THREE.MeshLambertMaterial({ map: cobbleTexture(), vertexColors: true })
    : group === 'gras' ? createGrassMaterial({ perVertex: true, mask: groundMask })
    : new THREE.MeshLambertMaterial({ vertexColors: true });
  // GREEN variant 'base': alles daarboven (OSM-wegen en -pleinen, markering, spoorballast) en het OSM-groen op
  // dezelfde hoogte (variant 'textured') wint; binnen de BGT overlappen de vlakken niet (vlakdekkende partitie).
  layerMaterial(mat, 'GREEN');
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
