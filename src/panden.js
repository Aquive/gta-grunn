// Gebakken panden (docs/panden.md, werkwijze naar leuven.site): GLB-modellen uit scripts/bake/<pand>.mjs op de
// echte straatgevel zetten. De BAG-schil (muren, dak) blijft staan; het model staat er een paar cm voor en de
// generatordetails van die panden (geveltop, luifel, bouwkit, gevelreclame, graffiti, raamposters) wijken
// (lib/panden.js markPanden). Alle panden samen = 3 meshes (steen/hout/ijzer/dak, glas, neon), statische schaduw.
// ?panden=0 = uit.
import * as THREE from 'three';
import { readGlb } from './lib/glb.js';
import { parsePlacements, markPanden, partMatrix, bearingFromNormal, normalFromBearing } from './lib/panden.js';
import { footprintY } from './lib/surface.js';

export const pandenEnabled = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('panden') !== '0';

/** placements.json + alle GLB's ophalen (parallel aan het laden van de stad). */
export async function loadPanden(base = './models/') {
  if (!pandenEnabled()) return { placements: [], glbs: new Map() };
  try {
    const doc = await fetch(`${base}placements.json`).then((r) => (r.ok ? r.json() : null));
    const placements = parsePlacements(doc, (m) => console.warn('[panden]', m));
    const glbs = new Map();
    await Promise.all(placements.map(async (p) => {
      try {
        const r = await fetch(base + p.glb);
        if (r.ok) glbs.set(p.glb, readGlb(await r.arrayBuffer()));
        else console.warn('[panden] ontbreekt:', p.glb);
      } catch (e) { console.warn('[panden]', p.glb, e); }
    }));
    return { placements: placements.filter((p) => glbs.has(p.glb)), glbs };
  } catch (e) {
    console.warn('[panden] laden mislukt', e);
    return { placements: [], glbs: new Map() };
  }
}

/** Vóór de bouw van gevels/details: panden met een model markeren. */
export function markPandenInCity(city, data) {
  const n = markPanden(city, data.placements);
  return { panden: data.placements.length, bag: n };
}

// emmers: welke GLB-materialen samen in één mesh gaan
const BUCKET = { glas: 'glas', neon: 'neon' };
const bucketOf = (m) => BUCKET[m] ?? 'steen';
const emissives = [];
/** [materiaal, intensiteit 's nachts] voor daycycle.registerEmissive (main.js). */
export const pandenEmissives = () => emissives;

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LIN = new Float32Array(256).map((_, i) => srgbToLinear(i / 255));

/**
 * Alle delen plaatsen en per emmer samenvoegen. `groundAt(x, z, heading, hl, hw)` = grondhoogte langs de gevel
 * (standaard footprintY, 0,4 m voor de gevel op de stoep).
 */
export function buildPanden(data, { groundAt = footprintY } = {}) {
  const group = new THREE.Group();
  group.name = 'panden';
  const acc = { steen: newAcc(), glas: newAcc(), neon: newAcc() };
  const stats = { delen: 0, tris: 0, missing: [] };
  for (const p of data.placements) {
    const glb = data.glbs.get(p.glb);
    const matByName = new Map(glb.materials.map((m) => [m.name, m]));
    for (const deel of p.delen) {
      const node = glb.nodes.find((n) => n.name === deel.knoop);
      if (!node) { stats.missing.push(`${p.naam}:${deel.knoop}`); continue; }
      const [nx, nz] = normalFromBearing(deel.richting);
      const heading = (bearingFromNormal([nz, -nx]) * Math.PI) / 180; // langs de gevel (rechts)
      const y0 = Number.isFinite(deel.y) ? deel.y : groundAt(deel.anker[0] + nx * 0.4, deel.anker[1] + nz * 0.4, heading, deel.breedte / 2, 0.3);
      const m = partMatrix(deel, y0);
      for (const prim of node.prims) {
        const mat = matByName.get(prim.material) ?? { roughness: 0.9, metalness: 0 };
        appendPrim(acc[bucketOf(prim.material)], prim, m, mat);
        stats.tris += prim.indices.length / 3;
      }
      stats.delen++;
    }
  }
  const steen = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  steen.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM;\nvarying vec2 vRM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;');
  };
  steen.customProgramCacheKey = () => 'panden-steen';
  const glas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.2, emissive: new THREE.Color('#ffb46a'), emissiveIntensity: 0 });
  emissives.length = 0;
  emissives.push([glas, 0.55]);
  const neon = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
  neon.onBeforeCompile = (s) => {
    // neon brandt ook overdag een beetje; 's nachts (emissiveIntensity via daycycle) fel, in de eigen kleur
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vColor.rgb * (0.45 + emissiveIntensity);');
  };
  neon.customProgramCacheKey = () => 'panden-neon';
  emissives.push([neon, 1.8]);
  for (const [k, mat, cast] of [['steen', steen, true], ['glas', glas, false], ['neon', neon, false]]) {
    const geo = toGeometry(acc[k]);
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `panden-${k}`;
    mesh.castShadow = cast;
    mesh.receiveShadow = k !== 'neon';
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  group.userData.stats = stats;
  if (stats.missing.length) console.warn('[panden] knopen ontbreken:', stats.missing.join(', '));
  return group;
}

function newAcc() { return { pos: [], nor: [], col: [], rm: [], idx: [] }; }

function appendPrim(a, prim, m, mat) {
  const base = a.pos.length / 3, P = prim.positions, N = prim.normals, C = prim.colors;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    a.pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    const u = N[i], v = N[i + 1], w = N[i + 2];
    a.nor.push(m[0] * u + m[4] * v + m[8] * w, m[1] * u + m[5] * v + m[9] * w, m[2] * u + m[6] * v + m[10] * w);
    const j = (i / 3) * 3;
    if (C) a.col.push(LIN[C[j]], LIN[C[j + 1]], LIN[C[j + 2]]); else a.col.push(0.8, 0.8, 0.8);
    a.rm.push(mat.roughness ?? 0.9, mat.metalness ?? 0);
  }
  for (let i = 0; i < prim.indices.length; i++) a.idx.push(base + prim.indices[i]);
}

function toGeometry(a) {
  if (!a.idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3));
  g.setAttribute('aRM', new THREE.Float32BufferAttribute(a.rm, 2));
  g.setIndex(a.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(a.idx, 1) : new THREE.Uint16BufferAttribute(a.idx, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}
