import * as THREE from 'three';
import { MASS } from './lib/softHit.js';
import { baseY } from './lib/surface.js';
import { createBreakables } from './lib/breakable.js';
import { layoutPole, POLE_RADIUS_M } from './lib/bordLayout.js';
import { layoutAtlas, drawAtlas } from './lib/rvvDraw.js';
import { drawInWorker, deferredCanvasTexture } from './atlasClient.js';

const M = new THREE.Matrix4(), BASE = new THREE.Matrix4(), LOCAL = new THREE.Matrix4(), SC = new THREE.Matrix4();
const Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0);

/** Atlas-canvas + layout voor de gebruikte sleutels; null zonder DOM (tests). */
function makeAtlas(keys) {
  const layout = layoutAtlas(keys);
  if (typeof document === 'undefined') return { layout, texture: null, failed: [] };
  const { texture: tex, fill } = deferredCanvasTexture(layout.width, layout.height);
  const failed = [];
  drawInWorker('borden', { width: layout.width, height: layout.height, layout }).then((bitmap) => {
    if (bitmap) return fill(bitmap);
    const c = document.createElement('canvas'); c.width = layout.width; c.height = layout.height; // geen worker: hoofdthread
    const g = c.getContext('2d');
    if (g) { failed.push(...drawAtlas(g, layout)); fill(c); }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { layout, texture: tex, failed };
}

/**
 * NDW-verkeersborden (props kind 'bord', build-city) als twee InstancedMeshes: palen en bordvlakken (één atlas, per instance een
 * UV-rechthoek). Borden op één paal staan samen; kijkrichting uit de NDW-azimut. Palen zijn breekbaar (omrijdbaar) zoals de lantaarns.
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], counts: object, breakPole: Function, update: Function, reset: Function}}
 */
export function buildVerkeersborden(city) {
  const poles = (city.props ?? []).filter((p) => p.kind === 'bord' && p.p?.length);
  const group = new THREE.Group();
  group.name = 'verkeersborden';
  const collisionPolygons = [];
  const counts = { poles: poles.length, plates: 0, byKey: {} };
  if (!poles.length) return { group, collisionPolygons, counts, breakPole() { return false; }, update() {}, reset() {}, atlas: null };

  const layouts = poles.map(layoutPole);
  const keys = layouts.flatMap((l) => l.plates.map((p) => p.key));
  const atlas = makeAtlas(keys);
  const cells = atlas.layout.cells;
  const drawable = layouts.map((l) => l.plates.filter((p) => cells[p.key]));
  const nPlates = drawable.reduce((a, l) => a + l.length, 0);
  counts.plates = nPlates;
  for (const l of drawable) for (const p of l) if (!p.key.startsWith('s:')) counts.byKey[p.key] = (counts.byKey[p.key] ?? 0) + 1;

  const poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(POLE_RADIUS_M, POLE_RADIUS_M, 1, 6).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({ color: '#8f9498', roughness: 0.5, metalness: 0.5 }), poles.length);
  poleMesh.name = 'bordpalen';
  poleMesh.frustumCulled = false;

  const geo = new THREE.PlaneGeometry(1, 1);
  const rect = new Float32Array(nPlates * 4);
  const mat = new THREE.MeshStandardMaterial({ map: atlas.texture, color: atlas.texture ? '#ffffff' : '#1b4ea1', roughness: 0.45, metalness: 0.1, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRect;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vMapUv * aRect.zw + aRect.xy;\n#endif');
    // achterkant van een bord: kaal grijs staal (geen gespiegelde afbeelding)
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.5, 0.52, 0.55);');
  };
  mat.customProgramCacheKey = () => 'bordvlak-v1';
  const plateMesh = new THREE.InstancedMesh(geo, mat, nPlates);
  plateMesh.name = 'bordvlakken';
  plateMesh.frustumCulled = false;

  // UV-rechthoek per plaat: (u0, v0, du, dv) in het atlas (v van onderen)
  const { width: AW, height: AH } = atlas.layout;
  const plateIdx = []; // paal → [plaatindex]
  let k = 0;
  drawable.forEach((l, i) => {
    plateIdx[i] = [];
    for (const p of l) {
      const c = cells[p.key];
      rect.set([c.x / AW, 1 - (c.y + c.h) / AH, c.w / AW, c.h / AH], k * 4);
      plateIdx[i].push(k++);
    }
  });
  geo.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4));

  const breakables = createBreakables(poles.length);
  const polys = [];
  const place = (i, angle = 0, dir = null) => {
    const pl = poles[i], gy = baseY(pl.x, pl.z);
    if (angle) { Q.setFromAxisAngle(V.set(dir.z, 0, -dir.x), angle); } else Q.identity();
    BASE.compose(V.set(pl.x, gy, pl.z), Q, ONE);
    poleMesh.setMatrixAt(i, M.multiplyMatrices(BASE, SC.makeScale(1, layouts[i].height, 1)));
    drawable[i].forEach((p, j) => {
      QR.setFromAxisAngle(Y, p.rot);
      LOCAL.compose(V.set(p.ox, p.y, p.oz), QR, S.set(p.w, p.h, 1));
      plateMesh.setMatrixAt(plateIdx[i][j], M.multiplyMatrices(BASE, LOCAL));
    });
  };
  poles.forEach((p, i) => {
    place(i);
    const r = 0.18;
    const poly = [[p.x - r, p.z - r], [p.x + r, p.z - r], [p.x + r, p.z + r], [p.x - r, p.z + r], [p.x - r, p.z - r]];
    poly.breakable = true; poly.mass = MASS.bord; poly.signIndex = i; poly.onBreak = (dx, dz) => breakables.breakAt(i, dx, dz);
    polys.push(poly);
    collisionPolygons.push(poly);
  });
  poleMesh.instanceMatrix.needsUpdate = true; plateMesh.instanceMatrix.needsUpdate = true;
  group.add(poleMesh, plateMesh);

  const touch = () => { poleMesh.instanceMatrix.needsUpdate = true; plateMesh.instanceMatrix.needsUpdate = true; };
  return {
    group, collisionPolygons, counts, atlas,
    /** Paal i laten omvallen in richting (dx,dz); false als hij al lag. */
    breakPole: (i, dx, dz) => breakables.breakAt(i, dx, dz),
    /** Per frame: animeer vallende palen. */
    update(dt) {
      const ch = breakables.update(dt);
      if (!ch.length) return;
      for (const i of ch) place(i, breakables.angle(i), breakables.dir(i));
      touch();
    },
    /** Alle palen weer rechtop (respawn). */
    reset() {
      breakables.reset();
      poles.forEach((_, i) => place(i));
      for (const p of polys) p.broken = false;
      touch();
    },
  };
}
