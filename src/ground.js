// BGT-grondlaag: exacte vlakken van rijbanen, fietspaden, trottoirs, pleinen, groen, onverhard, kades (src/lib/bgt.js),
// samengevoegd per materiaal (src/groundMaterials.js: standaard 2 meshes per wereldtegel), op de GREEN-hoogte van de
// layer-stack (src/layers.js). De OSM-wegstroken en -pleinen (met hun bestrating) liggen erboven en blijven de bron
// voor verkeer, navigatie en markering; de BGT vult de gebieden ertussen met de echte vormen.
import * as THREE from 'three';
import { GREEN, layerMaterial } from './layers.js';
import { groundBuffers } from './lib/groundMesh.js';
import { GROUND_SLOTS, groupMaterial, groundVariant, slotColor, grassKind } from './groundMaterials.js';

/** Hoogte (m) van de grondlaag: GREEN, onder fietspad/voetpad/plein/rijbaan uit OSM (die houden hun bestrating). */
export const groundHeight = () => GREEN;

const ownMaterials = new Map();
function materialFor(key) {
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
 * Meshes voor de grondvlakken `items` ([{cls, rings}]). Geeft { meshes, materials } (materials: voor de natte-weg-
 * registratie in weather.js).
 */
export function buildGround(items) {
  const keyOf = (cls) => {
    const s = GROUND_SLOTS[cls];
    if (!s) return null;
    return s.material ? `cls:${cls}` : s.group;
  };
  const buffers = groundBuffers(items, { keyOf, heightOf: groundHeight, colorOf: slotColor, kindOf: grassKind });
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
    geo.computeBoundingSphere();
    const mat = materialFor(key);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    // Niet optillen op brugopritten (terrain.js liftStatic): de grote BGT-driehoeken zouden tot 4 m-stukjes worden
    // opgedeeld (miljoenen driehoeken). Op de opritten ligt de eigen grondlap van terrain.js eroverheen.
    mesh.userData.noLift = true;
    mesh.name = `bgt-${key.replace('cls:', '')}`;
    meshes.push(mesh);
    if (!materials.includes(mat)) materials.push(mat);
  }
  return { meshes, materials };
}
