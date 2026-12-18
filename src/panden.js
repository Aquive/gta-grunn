// Gebakken panden (docs/panden.md, werkwijze naar leuven.site): GLB-modellen uit scripts/bake/<pand>.mjs op de
// echte straatgevel zetten. De BAG-schil (muren, dak) blijft staan, gedrukt onder de bovenkant van het model
// (lib/panden.js fitShells); het model staat er een paar cm voor en de
// generatordetails van die panden (geveltop, luifel, bouwkit, gevelreclame, graffiti, raamposters) wijken
// (lib/panden.js markPanden). Alle panden samen = 3 meshes (steen/hout/ijzer/dak, glas, neon), statische schaduw.
// ?panden=0 = uit.
import * as THREE from 'three';
import { readGlb } from './lib/glb.js';
import { parsePlacements, markPanden, fitShells, partMatrix, bearingFromNormal, normalFromBearing } from './lib/panden.js';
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

/**
 * Vóór de bouw van gevels/details: panden met een model markeren en hun BAG-schil (positions, in place) onder het
 * model drukken + dakkleur van het model (lib/panden.js fitShells). `?schil=0` = schil ongemoeid (A/B).
 */
export function markPandenInCity(city, data, positions) {
  const n = markPanden(city, data.placements);
  const schil = positions && new URLSearchParams(globalThis.location?.search ?? '').get('schil') !== '0'
    ? fitShells(city, positions, data.placements, data.glbs) : null;
  return { panden: data.placements.length, bag: n, schil };
}

// emmers: welke GLB-materialen samen in één mesh gaan
const BUCKET = { glas: 'glas', neon: 'neon' };
const bucketOf = (m) => BUCKET[m] ?? 'steen';
const emissives = [];

// procedureel oppervlak in de shader (geen textures): 1 = baksteen in halfsteens verband met voeg, 2 = leien/pannen
const PATTERN = { baksteen: 1, dak: 2 };
const PATTERN_GLSL = /* glsl */ `
float panHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 panPattern(vec3 col, vec2 f, float kind) {
  if (kind < 0.5) return col;
  vec2 cell = kind < 1.5 ? vec2(0.235, 0.068) : vec2(0.32, 0.22);
  vec2 b = f / cell;
  float row = floor(b.y);
  b.x += 0.5 * mod(row, 2.0);
  vec2 id = floor(b), g = fract(b);
  float fw = max(length(fwidth(b)), 1e-4);
  float aa = clamp(1.4 - fw * 1.4, 0.0, 1.0); // ver weg (< ~1 px per steen): gemiddelde kleur, geen moiré
  float h = panHash(id + kind * 17.0);
  if (kind < 1.5) {
    vec2 e = min(g, 1.0 - g) * cell;
    float m = 1.0 - smoothstep(0.004, 0.0085, min(e.x, e.y));
    vec3 brick = col * (0.9 + 0.2 * h);
    vec3 mortar = mix(col, vec3(0.42, 0.40, 0.37), 0.5);
    return mix(mix(col, mortar, 0.08), mix(brick, mortar, m), aa); // voeg weegt ook ver weg een beetje mee
  }
  float edge = smoothstep(0.0, 0.18, g.y) * (1.0 - 0.35 * smoothstep(0.9, 1.0, g.y));
  float slit = 1.0 - (1.0 - smoothstep(0.0, 0.04, min(g.x, 1.0 - g.x))) * 0.5;
  return mix(col, col * (0.75 + 0.3 * h) * mix(0.7, 1.0, edge) * slit, aa);
}
`;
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
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRM;\nattribute vec2 aFac;\nvarying vec3 vRM;\nvarying vec2 vFac;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM; vFac = aFac;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRM;\nvarying vec2 vFac;\n' + PATTERN_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = panPattern(diffuseColor.rgb, vFac, vRM.z);')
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
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vColor.rgb * (0.45 + emissive.r); // emissive = wit × emissiveIntensity (daycycle)');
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

function newAcc() { return { pos: [], nor: [], col: [], rm: [], fac: [], idx: [] }; }

function appendPrim(a, prim, m, mat) {
  const base = a.pos.length / 3, P = prim.positions, N = prim.normals, C = prim.colors;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    a.pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    const u = N[i], v = N[i + 1], w = N[i + 2];
    a.nor.push(m[0] * u + m[4] * v + m[8] * w, m[1] * u + m[5] * v + m[9] * w, m[2] * u + m[6] * v + m[10] * w);
    const j = (i / 3) * 3;
    if (C) a.col.push(LIN[C[j]], LIN[C[j + 1]], LIN[C[j + 2]]); else a.col.push(0.8, 0.8, 0.8);
    a.rm.push(mat.roughness ?? 0.9, mat.metalness ?? 0, PATTERN[mat.name] ?? 0);
    // vlakcoördinaat voor het patroon: het modelvlak dat het best bij de normaal past (gevel x/y, zijkant z/y, dak x/z)
    const ax = Math.abs(u), ay = Math.abs(v), az = Math.abs(w);
    a.fac.push(az >= ax && az >= ay ? x : ax >= ay ? z : x, az >= ay || ax >= ay ? y : z);
  }
  for (let i = 0; i < prim.indices.length; i++) a.idx.push(base + prim.indices[i]);
}

function toGeometry(a) {
  if (!a.idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3));
  g.setAttribute('aRM', new THREE.Float32BufferAttribute(a.rm, 3));
  g.setAttribute('aFac', new THREE.Float32BufferAttribute(a.fac, 2));
  g.setIndex(a.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(a.idx, 1) : new THREE.Uint16BufferAttribute(a.idx, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}
