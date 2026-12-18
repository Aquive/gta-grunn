import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STEEL } from './layers.js';
import { railLiftY } from './lib/surface.js';
import { trackRoutes } from './lib/trainTrack.js';
import { planTrains, activeTrains, trainHead, carPoses, STOCK } from './lib/trainRun.js';

// Treinen bij Groningen hoofdstation (lib/trainTrack.js baan, lib/trainRun.js plan en positie, schema public/trains.json).
// Drie InstancedMeshes voor alle treinen samen: kop (cabine met neus), rijtuig en de korte GTW-aandrijfmodule
// (+3 draw calls, +3 in de schaduwpass). Lak per instantie (iColA = kast, iColB = band/deuren); de vertexkleur is een
// mengverhouding (r = A, g = B, b = vast grijs), aGlow = ramen en koplampen die 's nachts gloeien (day.registerEmissive).
// Hoogte: spoorstaaf (STEEL) + het oprit-veld voor spoor (railLiftY), dezelfde hoogte als de spoormesh in rails.js (liftStatic, userData.liftRail).

const L0 = 20; // m: lengte waarop kop- en rijtuiggeometrie gebouwd zijn (instantie schaalt z naar de echte bak)
const W = 2.9, HW = W / 2, Y0 = 1.0, YROOF = 3.75;

/** Doos met mengkleur [a, b, k] en gloei. */
function part(w, h, d, x, y, z, mix, glow = 0) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y, z);
  return tint(g, mix, glow);
}
function tint(g, [a, b, k], glow = 0) {
  g.deleteAttribute('uv');
  const n = g.attributes.position.count, col = new Float32Array(n * 3), gl = new Float32Array(n).fill(glow);
  for (let i = 0; i < n; i++) { col[i * 3] = a; col[i * 3 + 1] = b; col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(gl, 1));
  return g;
}
const A = [1, 0, 0], B = [0, 1, 0], GLASS = [0, 0, 0.08], DARK = [0, 0, 0.3], GREY = [0, 0, 1], ROOF = [0, 0, 2.6];

/** Draaistel: frame + vier wielen. */
function bogie(z) {
  const out = [part(2.2, 0.45, 2.9, 0, 0.62, z, DARK)];
  for (const dz of [-0.95, 0.95]) for (const sx of [-1, 1]) {
    const w = new THREE.CylinderGeometry(0.46, 0.46, 0.14, 10).toNonIndexed();
    w.rotateZ(Math.PI / 2); w.translate(sx * 0.76, 0.46, z + dz);
    out.push(tint(w, DARK));
  }
  return out;
}

/** Zijkant: ramen tussen z0..z1 (behalve bij de deuren), deuren met ruit; beide zijden. */
function sides(z0, z1, doors, out) {
  const pitch = 2.05;
  for (const s of [-1, 1]) {
    const x = s * (HW + 0.012);
    out.push(part(0.02, 0.36, z1 - z0, x, Y0 + 0.18, (z0 + z1) / 2, B)); // band onderlangs
    for (let z = z0 + pitch / 2; z < z1 - pitch / 2 + 1e-6; z += pitch) {
      if (doors.some((d) => Math.abs(z - d) < 1.5)) continue;
      out.push(part(0.02, 0.92, pitch - 0.35, x, 2.3, z, GLASS, 1));
    }
    for (const d of doors) {
      out.push(part(0.024, 2.05, 1.35, s * (HW + 0.014), Y0 + 1.05, d, B));
      out.push(part(0.03, 0.85, 0.42, s * (HW + 0.02), 2.35, d - 0.32, GLASS, 1));
      out.push(part(0.03, 0.85, 0.42, s * (HW + 0.02), 2.35, d + 0.32, GLASS, 1));
    }
  }
}

/** Rijtuig (L0 lang, -z..+z), zonder koppen. */
function carGeometry() {
  const h = L0 / 2 - 0.15, out = [];
  out.push(part(W, YROOF - Y0, 2 * h, 0, (Y0 + YROOF) / 2, 0, A));
  out.push(part(W - 0.3, 0.3, 2 * h - 0.4, 0, YROOF + 0.12, 0, ROOF));
  out.push(part(W - 0.5, 0.35, 2 * h - 0.6, 0, Y0 - 0.17, 0, GREY)); // onderbak
  sides(-h + 0.4, h - 0.4, [-h + 2.6, h - 2.6], out);
  out.push(...bogie(-h + 2.6), ...bogie(h - 2.6));
  for (const zz of [-h - 0.08, h + 0.08]) out.push(part(2.2, 2.6, 0.16, 0, Y0 + 1.4, zz, DARK)); // balg
  return mergeGeometries(out);
}

/** Kopbak: neus aan +z met schuine voorruit, koplampen, één deur achterin. */
function cabGeometry() {
  const h = L0 / 2 - 0.15, nose = 2.6, zb = h - nose, out = [];
  out.push(part(W, YROOF - Y0, h + zb, 0, (Y0 + YROOF) / 2, (zb - h) / 2, A));
  out.push(part(W - 0.3, 0.3, h + zb - 0.3, 0, YROOF + 0.12, (zb - h) / 2, ROOF));
  out.push(part(W - 0.5, 0.35, 2 * h - 0.8, 0, Y0 - 0.17, -0.2, GREY));
  // neus: onder een blok in de bandkleur, erboven een wig met de voorruit
  out.push(part(W - 0.06, 1.1, nose, 0, Y0 + 0.55, zb + nose / 2, B));
  const wedge = new THREE.BoxGeometry(W - 0.06, YROOF - Y0 - 1.1, nose).toNonIndexed();
  wedge.translate(0, Y0 + 1.1 + (YROOF - Y0 - 1.1) / 2, zb + nose / 2);
  const pos = wedge.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getZ(i) > zb + nose / 2 && pos.getY(i) > Y0 + 2) pos.setZ(i, zb + 0.9); // bovenvoorkant naar achteren
  wedge.computeVertexNormals();
  out.push(tint(wedge, A));
  // voorruit op het schuine vlak
  const yb0 = Y0 + 1.1, zTop = zb + 0.9, zAt = (y) => h - ((y - yb0) * (h - zTop)) / (YROOF - yb0);
  const y1 = yb0 + 0.2, y2 = YROOF - 0.15, z1 = zAt(y1), z2 = zAt(y2), th = Math.atan2(z2 - z1, y2 - y1);
  const ws = new THREE.PlaneGeometry(W - 0.5, Math.hypot(z2 - z1, y2 - y1)).toNonIndexed();
  ws.rotateX(th); ws.translate(0, (y1 + y2) / 2 - Math.sin(th) * 0.03, (z1 + z2) / 2 + Math.cos(th) * 0.03);
  out.push(tint(ws, GLASS, 0.12));
  for (const sx of [-1, 1]) out.push(part(0.34, 0.16, 0.06, sx * 0.95, Y0 + 0.75, h + 0.02, [0, 0, 4], 3)); // koplampen
  out.push(part(1.4, 0.22, 0.05, 0, YROOF - 0.35, zb + 1.05, [0, 0, 0.1], 1.2)); // lijnfilm/display
  sides(-h + 0.4, zb - 0.3, [-h + 2.6], out);
  // zijruitje cabine
  for (const s of [-1, 1]) out.push(part(0.02, 0.8, 1.1, s * (HW - 0.01), 2.45, zb + 0.8, GLASS, 0.4));
  out.push(...bogie(-h + 2.6), ...bogie(h - 2.6));
  out.push(part(2.2, 2.6, 0.16, 0, Y0 + 1.4, -h - 0.08, DARK));
  return mergeGeometries(out);
}

/** GTW-aandrijfmodule (6,7 m, echte maat): lager dak, roosters, gangpad met klein raam. */
function moduleGeometry() {
  const h = STOCK.gtw.module / 2 - 0.15, out = [];
  out.push(part(W - 0.1, 3.3 - Y0, 2 * h, 0, (Y0 + 3.3) / 2, 0, A));
  out.push(part(W - 0.4, 0.5, 2 * h - 0.6, 0, 3.55, 0, GREY));
  for (const s of [-1, 1]) {
    out.push(part(0.02, 0.36, 2 * h, s * (HW - 0.04), Y0 + 0.18, 0, B));
    for (const dz of [-1.6, 1.6]) out.push(part(0.02, 1.0, 1.5, s * (HW - 0.04), 2.3, dz, DARK)); // roosters
    out.push(part(0.02, 0.7, 0.8, s * (HW - 0.04), 2.4, 0, GLASS, 1));
  }
  out.push(...bogie(0));
  return mergeGeometries(out);
}

function trainMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, emissive: new THREE.Color('#ffdba0'), emissiveIntensity: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 iColA;\nattribute vec3 iColB;\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = color.r * iColA + color.g * iColB + vec3(color.b * 0.22);\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow;');
  };
  m.customProgramCacheKey = () => 'train-livery-v1';
  return m;
}

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(0, 0, 0, 'YXZ'), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();
const railY = (x, z) => STEEL + railLiftY(x, z); // spoorviaducten: op een spoordek het dek, onder een wegviaduct maaiveld

/**
 * @param {object} city (railways)
 * @param {object} schedule public/trains.json
 * @param {{rate?: number}} opts rate = spelminuten per echte seconde (klok)
 * @returns {{group, routes, plan, update(minute), setDayTypes(today, yesterday), material, stats}}
 */
export function createTrains(city, schedule, { rate = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'treinen';
  group.userData.noLift = true;
  const routes = trackRoutes(city.railways ?? []);
  const plan = planTrains(schedule, routes, { rate });
  const material = trainMaterial();
  const caps = { cab: 48, mid: 96, module: 24 };
  const meshes = {};
  for (const [kind, geo] of [['cab', cabGeometry()], ['mid', carGeometry()], ['module', moduleGeometry()]]) {
    const n = caps[kind];
    geo.setAttribute('iColA', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('iColB', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    const mesh = new THREE.InstancedMesh(geo, material, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0; mesh.visible = false;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.name = `trein-${kind}`;
    mesh.userData.noLift = true;
    meshes[kind] = mesh;
    group.add(mesh);
  }
  const colorCache = new Map();
  const lin = (hex) => { let c = colorCache.get(hex); if (!c) { c = new THREE.Color(hex); colorCache.set(hex, c); } return c; };
  let today = 'wk', yesterday = 'wk';
  const stats = { trains: 0, cars: 0 };

  function update(minute) {
    const n = { cab: 0, mid: 0, module: 0 };
    let trains = 0;
    for (const t of activeTrains(plan, minute, today, yesterday)) {
      const route = routes[t.platform];
      if (!route) continue;
      const h = trainHead(t, route, minute, plan.rate);
      if (!h) continue;
      trains++;
      const ca = lin(h.consist.colors.a), cb = lin(h.consist.colors.b);
      for (const c of carPoses(h.path, h.s, h.dir, h.consist.cars)) {
        const mesh = meshes[c.kind], i = n[c.kind];
        if (i >= caps[c.kind]) continue;
        n[c.kind]++;
        const yf = railY(c.b[0][0], c.b[0][1]), yb = railY(c.b[1][0], c.b[1][1]);
        const span = Math.hypot(c.b[0][0] - c.b[1][0], c.b[0][1] - c.b[1][1]) || 1;
        const back = c.fx * (c.b[0][0] - c.b[1][0]) + c.fz * (c.b[0][1] - c.b[1][1]) < 0; // bak kijkt naar achteren
        const pitch = Math.atan2((back ? yb - yf : yf - yb), span);
        tmpE.set(-pitch, Math.atan2(c.fx, c.fz), 0);
        tmpQ.setFromEuler(tmpE);
        tmpP.set(c.x, (yf + yb) / 2, c.z);
        tmpS.set(1, 1, c.kind === 'module' ? 1 : c.len / L0);
        mesh.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
        mesh.geometry.attributes.iColA.setXYZ(i, ca.r, ca.g, ca.b);
        mesh.geometry.attributes.iColB.setXYZ(i, cb.r, cb.g, cb.b);
      }
    }
    for (const [kind, mesh] of Object.entries(meshes)) {
      const c = n[kind];
      mesh.count = c; mesh.visible = c > 0;
      if (!c) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.attributes.iColA.needsUpdate = true;
      mesh.geometry.attributes.iColB.needsUpdate = true;
      mesh.computeBoundingSphere(); // rijdende instances: omhullende bol elk frame (frustum-culling blijft werken)
    }
    stats.trains = trains; stats.cars = n.cab + n.mid + n.module;
  }

  return {
    group, routes, plan, material, stats, update,
    /** Dagtype van vandaag en gisteren (nachtritten na 24:00 komen uit het schema van gisteren). */
    setDayTypes(t, y = t) { today = t; yesterday = y; },
    /** [vandaag, gisteren] (voor src/ov.js: perronreizigers bij dezelfde ritten). */
    dayTypes: () => [today, yesterday],
  };
}
