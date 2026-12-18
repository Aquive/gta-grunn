// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/rainwear.ts,
// aangepast voor GTA Grunn.
//
// Regenkleding bij regen. Leuven zet een capuchon (doorsneden van kraag, wangopening, klep en kruin) op het hoofd
// van het gefotografeerde Survivor-model en wisselt het shirt voor een regenjas. Onze voetgangers en fietsers zijn
// Kenney-figuren met vertex-animatie (src/people.js, één InstancedMesh voor allemaal), zonder hoofdbot om iets aan
// te hangen; daarom hier het Groningse alternatief: paraplu's. Een deel van de voetgangers en (minder) fietsers
// steekt bij regen een paraplu op (vast per figuur, meer naarmate het harder regent). Eén InstancedMesh
// (1 draw call): doek in 8 baleinvlakken met instancekleur, steel en handvat; alleen binnen 45 m en in beeld.
// De capuchon-doorsneden staan in RAIN_HOOD_PANELS (bewaard voor wie later figuren met een hoofdbot krijgt).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAIN_UNIFORMS as U } from './rainUniforms.js';
import { surfaceY } from './lib/surface.js';
import { umbrellaShare, umbrellaFor, UMBRELLA_COLORS } from './lib/rainwear.js';

/** Leuven rainwear.ts `panels`: hoogte, halve breedte, naar voren, halve diepte, halve openingshoek (Survivor-figuur). */
export const RAIN_HOOD_PANELS = [
  [1.451, 0.114, 0.019, 0.106, 0], [1.483, 0.153, 0.012, 0.139, 0], [1.518, 0.14, 0.012, 0.151, 0.22],
  [1.572, 0.126, 0.018, 0.157, 0.76], [1.678, 0.129, 0.03, 0.174, 0.82], [1.715, 0.132, 0.032, 0.18, 0.7],
  [1.751, 0.128, 0.037, 0.184, 0.41], [1.768, 0.124, 0.027, 0.161, 0], [1.819, 0.096, 0.018, 0.115, 0],
  [1.852, 0.056, 0.019, 0.071, 0], [1.858, 0, 0.019, 0, 0],
];

export const UMBRELLA_MAX = 160;
const RANGE = 45;

function tag(geo, hex, tint) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const n = g.attributes.position.count, c = new THREE.Color(hex);
  const col = new Float32Array(n * 3), t = new Float32Array(n);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; t[i] = tint; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aTint', new THREE.BufferAttribute(t, 1));
  return g;
}

/** Paraplu in modelruimte: steel langs +y vanaf de hand (0) tot de top (0,95 m), doek met 8 baleinen, r = 0,52 m. */
export function umbrellaGeometry() {
  const parts = [];
  const ribs = 8, r = 0.52, top = 0.95, rim = 0.74;
  const canopy = new THREE.ConeGeometry(r, top - rim, ribs, 1, true).translate(0, (top + rim) / 2, 0);
  canopy.computeVertexNormals();
  parts.push(tag(canopy, '#ffffff', 1));
  const under = new THREE.ConeGeometry(r * 0.985, (top - rim) * 0.9, ribs, 1, true).translate(0, (top + rim) / 2 - 0.012, 0);
  under.scale(-1, 1, 1); // binnenkant zichtbaar (omgekeerde winding)
  parts.push(tag(under, '#ffffff', 0.55));
  parts.push(tag(new THREE.CylinderGeometry(0.008, 0.008, top + 0.06, 5).translate(0, (top + 0.06) / 2 - 0.03, 0), '#2a2a2c', 0));
  const handle = new THREE.TorusGeometry(0.035, 0.009, 4, 8, Math.PI).rotateY(Math.PI / 2).translate(0, -0.03, 0.035);
  parts.push(tag(handle, '#3a2a1c', 0));
  for (const g of parts) if (!g.attributes.normal) g.computeVertexNormals();
  return mergeGeometries(parts);
}

/**
 * people = getPeople() (heeft `sources`: [{ list, kind, variants, visible }]); figuren met a.hidden of buiten beeld
 * krijgen niets. Draait als updater ná de figuren (zelfde interpolatie `alpha`).
 */
export function createRainwear(scene, people) {
  const geo = umbrellaGeometry();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTint;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, aTint);\n#endif');
  };
  mat.customProgramCacheKey = () => 'paraplu';
  const mesh = new THREE.InstancedMesh(geo, mat, UMBRELLA_MAX);
  mesh.name = 'paraplus';
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, new THREE.Color());
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const colours = UMBRELLA_COLORS.map((h) => new THREE.Color(h));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), tilt = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  const sphere = new THREE.Sphere(new THREE.Vector3(), 1.4);
  const stats = { n: 0 };

  function update(camera, alpha = 1, frustum = null) {
    const rain = U.uShower.value;
    const share = umbrellaShare(rain);
    let n = 0;
    if (share > 0 && people?.sources) {
      const cx = camera.position.x, cz = camera.position.z;
      for (const s of people.sources) {
        if (!s.visible()) continue;
        const rider = s.kind === 'rider';
        for (let i = 0; i < s.list.length && n < UMBRELLA_MAX; i++) {
          const a = s.list[i];
          if (a.hidden || a.clip) continue; // vaste clip (drinken, duwen) = handen vol
          const id = (rider ? 500 : 0) + (a.id ?? i);
          const u = umbrellaFor(id, share, rider);
          if (u < 0) continue;
          const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
          if (Math.abs(x - cx) > RANGE || Math.abs(z - cz) > RANGE) continue;
          const y = a.gy ?? surfaceY(x, z);
          sphere.center.set(x, y + 1.9, z);
          if (frustum && !frustum.intersectsSphere(sphere)) continue;
          const v = a.look ?? s.variants?.[i];
          const sc = v ? (rider ? 1 + (v.scale - 1) * 0.35 : v.scale) : 1;
          const d = a.heading - a.prevHeading, h = a.prevHeading + Math.atan2(Math.sin(d), Math.cos(d)) * alpha;
          q.setFromAxisAngle(up, -h);
          // hand rechts voor de borst, paraplu iets naar voren gekanteld (tegen de regen in)
          tilt.setFromAxisAngle(side, -0.12 - 0.08 * Math.min(1, Math.abs(a.speed ?? 0) / 4));
          q.multiply(tilt);
          const hand = rider ? 1.25 : 1.12;
          const lx = 0.2 * sc, lz = -0.12 * sc, hy = hand * sc;
          const ch = Math.cos(h), sh = Math.sin(h); // rechts (cos h, sin h), vooruit (sin h, −cos h)
          pos.set(x + ch * lx - sh * lz, y + hy, z + sh * lx + ch * lz);
          m4.compose(pos, q, scl.set(sc, sc, sc));
          mesh.setMatrixAt(n, m4);
          mesh.setColorAt(n, colours[u % colours.length]);
          n++;
        }
      }
    }
    mesh.count = n;
    mesh.visible = n > 0;
    stats.n = n;
    if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
  }
  return { mesh, update, stats };
}
