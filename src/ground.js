// BGT-grondlaag: exacte vlakken van rijbanen, fietspaden, trottoirs, pleinen, groen, onverhard, kades (src/lib/bgt.js).
// Eén bron per oppervlak: waar de BGT ligt bepaalt zij vorm én materiaal (src/lib/groundSurface.js: vaste materiaalset,
// per straat één materiaal per klasse, overridetabel streetProfiles.js); de OSM-wegstroken en -pleinen worden daar
// niet meer getekend (world.js), OSM blijft de bron voor naam, verkeer, markering en het rijvlak (surface.js).
// Twee meshes per wereldtegel: 'effen' (vertexkleur + procedureel gras: asfalt, rood fietspad, groen, water, kade …) en
// 'bestrat' (src/groundPaving.js: baksteen, klinkers, tegels, korrel (asfalt/grind), winkelklinker, visgraat, kinderkopjes,
// per vertex gekozen).
// Hoogte per klasse volgens de laagstapel (layers.js): rijbaan ROAD, fietspad CYCLE, stoep PED (langs de straat verhoogd:
// SIDEWALK, een trottoirband boven de rijbaan), de rest GREEN.
import * as THREE from 'three';
import { GREEN, LAYER_Y, layerMaterial } from './layers.js';
import { groundBuffers } from './lib/groundMesh.js';
import { GROUND_SLOTS, groupMaterial, groundVariant, slotColor, grassKind } from './groundMaterials.js';
import { SURFACE_MATERIALS } from './lib/groundSurface.js';
import { BAKSTEEN_MEAN, TEGEL, KORREL } from './lib/paving.js';
import { groundPavingMaterial, PAVE_KIND } from './groundPaving.js';
import { tintRatio } from './materials.js';

/** Hoogte (m) van een grondvlak: de laag uit applyGroundProfiles (it.layer), anders GREEN. */
export const groundHeight = (cls, it) => (LAYER_Y[it?.layer] ?? GREEN) + (OVERLAP_BIAS[cls] ?? 0);
/**
 * Enkele BGT-klassen uit andere collecties liggen soms over een vlak in dezelfde mesh en laag (kunstwerk/steiger over
 * water of trottoir, kademuur, spoor over oever; < 0,05 % van het oppervlak). Binnen één mesh helpt geen polygonOffset:
 * een paar mm hoger maakt de volgorde vast.
 */
const OVERLAP_BIAS = { kunstwerk: 0.006, kade: 0.006, spoor: 0.003 };

/** Gemiddelde textuurkleur per bestratingstype (tint = doelkleur / dit); winkel/visgraat/kinderkopjes ongetint. */
const PAVE_MEAN = { baksteen: BAKSTEEN_MEAN, tegel: TEGEL.palette[0].hex, korrel: KORREL.mean, asfalt: KORREL.mean, keper: '#7a5a49' /* = rijklinker */ };

const ownMaterials = new Map();
function materialFor(key) {
  if (key === 'bestrat') {
    const mat = groundPavingMaterial();
    if (!mat.polygonOffset) layerMaterial(mat, 'GREEN', groundVariant('bestrat')); // eigen variant (layers.js GREEN_VARIANT)
    return mat;
  }
  if (!key.startsWith('cls:')) return groupMaterial(key);
  const cls = key.slice(4);
  if (!ownMaterials.has(cls)) {
    const mat = GROUND_SLOTS[cls].material();
    layerMaterial(mat, 'GREEN', groundVariant(key)); // eigen variant, achter het OSM-groen (layers.js GREEN_VARIANT)
    mat.name ||= `bgt-${cls}`;
    ownMaterials.set(cls, mat);
  }
  return ownMaterials.get(cls);
}

/** Materiaalsleutel ('effen' | 'bestrat' | 'cls:<klasse>') van een vlak. */
export function groundKey(cls, it) {
  const m = it?.mat && SURFACE_MATERIALS[it.mat];
  if (m) return m.pave ? 'bestrat' : 'effen';
  const s = GROUND_SLOTS[cls];
  if (!s) return null;
  return s.material ? `cls:${cls}` : s.group;
}

/** Vertexkleur (lineair): materiaaltint, of de slotkleur (groundMaterials.js) voor niet-verharde klassen. */
export function groundColor(cls, surf, it) {
  const m = it?.mat && SURFACE_MATERIALS[it.mat];
  if (!m) return slotColor(cls, surf);
  if (m.pave) return PAVE_MEAN[m.pave] ? tintRatio(m.color, PAVE_MEAN[m.pave]) : [1, 1, 1];
  const c = new THREE.Color(m.color);
  return [c.r, c.g, c.b];
}

/** Per-vertexgetal: grassoort ('effen') of bestratingstype ('bestrat'; zonder materiaal: kinderkopjes, oude klasse). */
function kindOf(cls, it) {
  const key = groundKey(cls, it);
  if (key === 'bestrat') return PAVE_KIND[(it?.mat && SURFACE_MATERIALS[it.mat]?.pave) || 'cobble'];
  return grassKind(cls);
}

/**
 * Meshes voor de grondvlakken `items` ([{cls, surf, rings, mat?, layer?, frame?}]). Geeft { meshes, materials }
 * (materials: voor de natte-weg-registratie in weather.js). `lift`: meshes mogen door terrain.js liftStatic op de
 * brugopritten gelegd worden (OSM-vulstroken); standaard niet (de grote BGT-driehoeken).
 */
export function buildGround(items, { lift = false, name = 'bgt' } = {}) {
  const buffers = groundBuffers(items, { keyOf: groundKey, heightOf: groundHeight, colorOf: groundColor, kindOf, frameOf: (it) => it.frame ?? null });
  const meshes = [], materials = [];
  for (const [key, b] of buffers) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(b.position, 3));
    const nrm = new Float32Array(b.count * 3);
    for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(b.color, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
    if (key === 'effen') geo.setAttribute('aGrassKind', new THREE.BufferAttribute(b.kind, 1));
    if (key === 'bestrat') geo.setAttribute('aPave', new THREE.BufferAttribute(b.kind, 1));
    geo.computeBoundingSphere();
    const mat = materialFor(key);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    // Niet optillen op brugopritten (terrain.js liftStatic): de grote BGT-driehoeken zouden tot 4 m-stukjes worden
    // opgedeeld (miljoenen driehoeken). Op de opritten ligt de eigen grondlap van terrain.js eroverheen.
    if (!lift) mesh.userData.noLift = true;
    mesh.name = `${name}-${key.replace('cls:', '')}`;
    meshes.push(mesh);
    if (!materials.includes(mat)) materials.push(mat);
  }
  return { meshes, materials };
}

/**
 * Bestrating voor de grondlap over de brugopritten (terrain.js buildRampGround): de stoepbestrating van de plek,
 * baksteen binnen de diepenring en tegels daarbuiten (de rijbaan ligt er als vulstrook bovenop). Geeft (x, z) →
 * { kind (aPave), color (lineaire tint) }.
 */
export function rampPaving(inRing) {
  const of = (mat) => ({ kind: PAVE_KIND[SURFACE_MATERIALS[mat].pave], color: groundColor('trottoir', '', { mat }) });
  const inside = of('baksteen'), outside = of('tegel');
  return (x, z) => (inRing(x, z) ? inside : outside);
}

/** Het bestratingsmateriaal van de grondlaag (met de polygonOffset van de 'bestrat'-mesh). */
export const groundPavingMaterialFor = () => materialFor('bestrat');
