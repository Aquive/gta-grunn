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
import { SURFACE_MATERIALS, isPavedRamp, CARRIAGE } from './lib/groundSurface.js';
import { rampTris } from './lib/inritten.js';
import { BAKSTEEN_MEAN, TEGEL, KORREL } from './lib/paving.js';
import { groundPavingMaterial, PAVE_KIND, BESTRATING } from './groundPaving.js';
import { encodePave } from './lib/pavingRelief.js';
import { tintRatio } from './materials.js';
import { GROND_PBR, applyGroundPbr } from './groundPbr.js';

/** Hoogte (m) van een grondvlak: de laag uit applyGroundProfiles (it.layer), anders GREEN. */
export const groundHeight = (cls, it) => (LAYER_Y[it?.layer] ?? GREEN) + (OVERLAP_BIAS[cls] ?? 0);
/**
 * Enkele BGT-klassen uit andere collecties liggen soms over een vlak in dezelfde mesh en laag (kunstwerk/steiger over
 * water of trottoir, kademuur, spoor over oever; < 0,05 % van het oppervlak). Binnen één mesh helpt geen polygonOffset:
 * een paar mm hoger maakt de volgorde vast.
 */
const OVERLAP_BIAS = { kunstwerk: 0.006, kade: 0.006, spoor: 0.003 };

/** Gemiddelde textuurkleur per bestratingstype (tint = doelkleur / dit); winkel/visgraat/kinderkopjes ongetint. */
const PAVE_MEAN = { baksteen: BAKSTEEN_MEAN, tegel: TEGEL.palette[0].hex, korrel: KORREL.mean, asfalt: KORREL.mean, keper: '#7a5a49' /* = rijklinker */, cobble: '#918b80' /* cobblestone_floor_08 */ };

const ownMaterials = new Map();
function materialFor(key) {
  if (key === 'bestrat') {
    const mat = groundPavingMaterial();
    // ?grond=2: CC0-fotoscans (normal/occlusie/ruwheid) voor keper, baksteen, tegel, asfalt, kinderkopjes (groundPbr.js)
    if (GROND_PBR && BESTRATING) applyGroundPbr(mat);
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

/**
 * Hellingen met bestrating (isPavedRamp) als extra driehoeken in de 'bestrat'-buffer: dezelfde textuur, tint en uv-frame
 * als het lagere vlak waar de helling op uitloopt. Geen extra mesh of draw call.
 */
function addRampBuffers(buffers, ramps) {
  const paved = ramps.filter(isPavedRamp);
  if (!paved.length) return;
  const pos = [], col = [], kind = [], uv = [];
  for (const r of paved) {
    const m = SURFACE_MATERIALS[r.mat], c = groundColor('trottoir', '', { mat: r.mat }), k = paveValue(m.pave, true), f = r.frame;
    for (const t of rampTris(r)) {
      const [p, q, w] = t.p; // omhoog gericht (materiaal is FrontSide), zelfde test als groundMesh.js
      const up = (q[2] - p[2]) * (w[0] - p[0]) - (q[0] - p[0]) * (w[2] - p[2]) > 0;
      for (const [x, y, z] of up ? t.p : [p, w, q]) {
        pos.push(x, y, z); col.push(c[0], c[1], c[2]); kind.push(k);
        if (f) uv.push(x * f[0] + z * f[1], (z - f[3]) * f[0] - (x - f[2]) * f[1]); else uv.push(x, z);
      }
    }
  }
  const old = buffers.get('bestrat');
  const cat = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  buffers.set('bestrat', old
    ? { position: cat(old.position, pos), color: cat(old.color, col), kind: cat(old.kind, kind), uv: cat(old.uv, uv), count: old.count + pos.length / 3 }
    : { position: new Float32Array(pos), color: new Float32Array(col), kind: new Float32Array(kind), uv: new Float32Array(uv), count: pos.length / 3 });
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
  if (m.pave) return PAVE_MEAN[m.pave] && m.color !== '#ffffff' ? tintRatio(m.color, PAVE_MEAN[m.pave]) : [1, 1, 1]; // '#ffffff' = ongetint
  const c = new THREE.Color(m.color);
  return [c.r, c.g, c.b];
}

/**
 * aPave-waarde van een bestratingstype: PAVE_KIND (+ 0,25 voor rustige vlakken, lib/pavingRelief.js encodePave). Met
 * bestrating=0 wordt het boogverband gewone kinderkopjes (de oude shader kent het niet).
 */
export function paveValue(pave, quiet = false) {
  const k = PAVE_KIND[pave === 'waaier' && !BESTRATING ? 'cobble' : pave];
  return BESTRATING ? encodePave(k, quiet) : k;
}

/** Per-vertexgetal: grassoort ('effen') of bestratingstype ('bestrat'; zonder materiaal: kinderkopjes, oude klasse). */
function kindOf(cls, it) {
  const key = groundKey(cls, it);
  if (key === 'bestrat') return paveValue((it?.mat && SURFACE_MATERIALS[it.mat]?.pave) || 'cobble', !CARRIAGE.has(cls) && cls !== 'parkeren');
  return grassKind(cls);
}

/**
 * Meshes voor de grondvlakken `items` ([{cls, surf, rings, mat?, layer?, frame?}]). Geeft { meshes, materials }
 * (materials: voor de natte-weg-registratie in weather.js). `lift`: meshes mogen door terrain.js liftStatic op de
 * brugopritten gelegd worden (OSM-vulstroken); standaard niet (de grote BGT-driehoeken).
 */
export function buildGround(items, { lift = false, name = 'bgt', ramps = [] } = {}) {
  const buffers = groundBuffers(items, { keyOf: groundKey, heightOf: groundHeight, colorOf: groundColor, kindOf, frameOf: (it) => it.frame ?? null });
  addRampBuffers(buffers, ramps);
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
  const of = (mat) => ({ kind: paveValue(SURFACE_MATERIALS[mat].pave, true), color: groundColor('trottoir', '', { mat }) });
  const inside = of('baksteen'), outside = of('tegel');
  return (x, z) => (inRing(x, z) ? inside : outside);
}

/** Het bestratingsmateriaal van de grondlaag (met de polygonOffset van de 'bestrat'-mesh). */
export const groundPavingMaterialFor = () => materialFor('bestrat');
