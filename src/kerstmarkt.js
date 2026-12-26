// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/kerstmarkt.ts, aangepast voor GTA Grunn
// (TS → JS; model Kerstmarkt.glb uit cities/leuven/static/game/ (bake/kerstmarkt.py, Blender, MIT); U.uLamps → eigen uniform uit de dagcyclus).
// Aangepast: Winterstad op de Grote Markt (ligging lib/kerstmarkt.js), Groningse opschriften, botsing via polygonen zoals market.js,
// bezoekers als bron van de gedeelde VAT-mensen (people.js) i.p.v. Leuvense pedestrian(); meerijden in het rad is er (nog) niet.
// Draw calls: +5 dichtbij / +4 ver (alles in de root-ruimte van de markt): binnen ~70 m twee samengevoegde meshes (kramen, dennen,
// tunnel, kersttoren, ijsbaan + apart de waren, die niet in het water spiegelen), verder één vereenvoudigde (LOD, perf-ronde),
// één BatchedMesh (rad, gondels, wieken), één Points (lichtjes, bewegende worden per frame bijgewerkt), één opschriftenvlak (atlas).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { modelFile } from './paraglider.js';
import { getPeople } from './people.js';
import { stallRect, createObstacles, isClear, polylineDistance } from './market.js';
import { pickSpot } from './lib/dronken.js';
import { addToGrid } from './lib/collision.js';
import {
  centre, wheel, tunnel, pyramid, rink as RINK, stalls as ALL_STALLS, firs as ALL_FIRS, STALL_TITLES, WheelMotion, frameOf,
  footprints, fitLayout, marketCorridors, clearOfFountains, kerstmarktSeason, kerstmarktOpen, winterWalks, loopPath, stallSpots, step,
  KERST_TIERS, isWaren, kerstTier,
} from './lib/kerstmarkt.js';

const LAMPS = { value: 0 }; // avondlicht (0 dag … 1 nacht), gezet in update({ night })

/** Hout- en doekmateriaal met warme gloed op de verlichte delen 's avonds (zelfde formule als het origineel). */
function timber() {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.72 });
  paint.customProgramCacheKey = () => 'winterChalet';
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.lit = LAMPS;
    shader.fragmentShader = 'uniform float lit;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
     vec3 tone=diffuseColor.rgb;
     outgoingLight+=tone*vec3(.28,.156,.081)*lit;
     if(vColor.r>.93&&vColor.g>.60) outgoingLight+=vec3(.175,.097,.034)*lit;
     #include <opaque_fragment>`);
  };
  return paint;
}

function fairyLights(data) {
  const scale = { value: 540 };
  const geo = new THREE.BufferGeometry();
  const buffer = new THREE.InterleavedBuffer(data, 5);
  buffer.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 3, 0));
  geo.setAttribute('lamp', new THREE.InterleavedBufferAttribute(buffer, 2, 3));
  const light = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { screen: scale, lit: LAMPS },
    vertexShader: `
    uniform float screen;
    attribute vec2 lamp;
    varying float tone;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(screen*projectionMatrix[1][1]*lamp.x/max(.1,-p.z)*1.87,2.1,63.);
      tone=lamp.y;
    }`,
    fragmentShader: `
    uniform float lit;
    varying float tone;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float r=dot(uv,uv);
      float halo=exp(-r*5.)*.17+exp(-r*44.)*.73;
      vec3 tint=tone<.5?vec3(1.,.51,.115):vec3(.34,1.,.77);
      float spark=1.-smoothstep(.004,.069,r);
      vec3 bulb=halo*tint+vec3(1.,.885,.56)*spark*2.;
      gl_FragColor=vec4(bulb*(.47+lit*1.52),1.);
    }`,
  });
  const size = new THREE.Vector2();
  const mesh = new THREE.Points(geo, light);
  mesh.name = 'kerstmarkt-lichtjes';
  mesh.frustumCulled = false; // bewegende lampen: de omhullende bol wordt niet ververst
  mesh.renderOrder = 2;
  mesh.onBeforeRender = (r) => { scale.value = r.getDrawingBufferSize(size).y * 0.5; };
  return { mesh, buffer, dispose() { geo.dispose(); light.dispose(); } };
}

// Opschriftenatlas: rij 0..5 = kraamtitels, 6 = rad, 7 = skyline boven de lichttunnel.
const ROW_H = 152, SKY_H = 340, ATLAS_W = 1024;
const atlasRow = (row) => (row < 7 ? row * ROW_H : 7 * ROW_H);
function letteringAtlas() {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = ATLAS_W;
  canvas.height = 7 * ROW_H + SKY_H;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = g.strokeStyle = '#ffecac';
  g.shadowColor = '#ffad3b';
  g.shadowBlur = 15;
  g.lineWidth = 7;
  const texts = [...STALL_TITLES, 'Reuzenrad'];
  texts.forEach((text, i) => {
    const y = i * ROW_H;
    g.font = 'bold 119px Georgia';
    g.fillText(text, 512, y + 84, 940);
    for (const x of [24, 1000]) g.fillRect(x - 7, y + 71, 14, 14);
  });
  // Skyline van Groningen boven de tunnel: Martinitoren (hoog, links van het midden), Der Aa-kerk en het stadhuis als silhouet.
  const y0 = 7 * ROW_H;
  g.save();
  g.translate(0, y0);
  g.save();
  g.fillStyle = 'rgba(15,46,37,0.93)';
  g.beginPath();
  g.roundRect(0, 157, 1024, 168, 12);
  g.fill();
  g.restore();
  g.beginPath();
  g.moveTo(6, 315);
  for (const [x, y] of [[6, 164], [64, 104], [115, 164], [151, 164], [151, 107], [174, 67], [188, 105], [208, 64], [222, 105], [244, 63], [267, 107],
    [267, 164], [339, 164], [339, 96], [367, 13], [391, 96], [391, 164], [461, 164], [461, 120], [552, 120], [552, 164], [616, 164], [645, 94],
    [687, 164], [756, 164], [756, 108], [769, 92], [769, 56], [797, 9], [822, 56], [822, 92], [838, 108], [838, 164], [886, 164], [934, 97],
    [988, 164], [1017, 164], [1017, 315], [6, 315]]) g.lineTo(x, y);
  g.stroke();
  g.font = 'bold 131px Arial';
  g.strokeText('G R O N I N G E N', 512, 247, 814);
  for (const x of [88, 937]) {
    g.beginPath();
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI) / 5, r = i % 2 ? 24 : 56;
      g.lineTo(x + Math.sin(a) * r, 239 - Math.cos(a) * r);
    }
    g.stroke();
  }
  g.restore();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, height: canvas.height };
}

/** Vlak met opschrift (rij uit de atlas), `m` zet het in de markt-ruimte. */
function labelQuad(row, w, h, m, atlasH) {
  const g = new THREE.PlaneGeometry(w, h);
  const rowH = row === 7 ? SKY_H : ROW_H, v0 = 1 - (atlasRow(row) + rowH) / atlasH, v1 = 1 - atlasRow(row) / atlasH;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) > 0.5 ? v1 : v0);
  g.applyMatrix4(m);
  return g;
}

/** Positie/normaal/kleur als Float32 (itemSize 3): zo voegen alle onderdelen samen. */
function plain(src, node) {
  const g = new THREE.BufferGeometry();
  const n0 = src.attributes.position.count, f32 = (a) => { const o = new Float32Array(n0 * 3); for (let i = 0; i < n0; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i); } return new THREE.BufferAttribute(o, 3); }; // quantized (int16/int8 genormaliseerd) → Float32
  g.setAttribute('position', f32(src.attributes.position));
  if (src.attributes.normal) g.setAttribute('normal', f32(src.attributes.normal));
  else g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n0 * 3), 3));
  const n = src.attributes.position.count, col = new Float32Array(n * 3), c = src.attributes.color;
  for (let i = 0; i < n; i++) { col[i * 3] = c ? c.getX(i) : 1; col[i * 3 + 1] = c ? c.getY(i) : 1; col[i * 3 + 2] = c ? c.getZ(i) : 1; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (src.index) g.setIndex(src.index.clone());
  else g.setIndex([...Array(n).keys()]);
  if (!src.attributes.normal) g.computeVertexNormals();
  if (node) { node.updateMatrix(); g.applyMatrix4(node.matrix); } // KHR_mesh_quantization: de knoop herstelt schaal en verschuiving
  return g;
}

/**
 * Vereenvoudigde kopie voor ver weg (LOD, perf-ronde): meshopt-simplifier met de vertexkleur als attribuut (de kleuren
 * zijn de materialen), daarna alleen de gebruikte hoekpunten. Geeft een nieuwe geometrie (posities/normalen/kleuren).
 */
function simplified(g, ratio, error = 0.03) {
  const idx = new Uint32Array(g.index.array);
  const target = Math.max(3, Math.floor((idx.length * ratio) / 3) * 3);
  const [out] = MeshoptSimplifier.simplifyWithAttributes(idx, g.attributes.position.array, 3, g.attributes.color.array, 3, [0.6, 0.6, 0.6], null, target, error);
  const [remap, unique] = MeshoptSimplifier.compactMesh(out);
  const res = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const src = g.attributes[name].array, dst = new Float32Array(unique * 3);
    for (let i = 0; i < remap.length; i++) { const j = remap[i]; if (j === 0xffffffff) continue; dst[j * 3] = src[i * 3]; dst[j * 3 + 1] = src[i * 3 + 1]; dst[j * 3 + 2] = src[i * 3 + 2]; }
    res.setAttribute(name, new THREE.BufferAttribute(dst, 3));
  }
  res.setIndex(new THREE.BufferAttribute(out, 1));
  return res;
}

/** Ijsbaan: lage witblauwe plaat met een witte boord (vertexkleuren, in de statische mesh). */
function rinkGeometry(at) {
  const parts = [];
  const box = (w, h, l, x, y, z, color) => {
    const b = new THREE.BoxGeometry(w, h, l).toNonIndexed();
    b.translate(x, y, z);
    const col = new Float32Array(b.attributes.position.count * 3);
    for (let i = 0; i < b.attributes.position.count; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
    b.setAttribute('color', new THREE.BufferAttribute(col, 3));
    b.deleteAttribute('uv');
    parts.push(plain(b.toNonIndexed()));
  };
  const ice = new THREE.Color('#cfe6f0').clone(), rim = new THREE.Color('#f2f4f4').clone();
  const { w, l } = RINK;
  box(w, 0.12, l, 0, 0.06, 0, ice);
  box(w + 0.6, 0.55, 0.3, 0, 0.275, -l / 2 - 0.15, rim); box(w + 0.6, 0.55, 0.3, 0, 0.275, l / 2 + 0.15, rim);
  box(0.3, 0.55, l, -w / 2 - 0.15, 0.275, 0, rim); box(0.3, 0.55, l, w / 2 + 0.15, 0.275, 0, rim);
  for (const p of parts) p.applyMatrix4(at);
  return parts;
}

/** Bouwt de markt zodra het model er is; alle meshes in `root` (markt-ruimte: u = x, d = z). */
function buildMarket(source, layout, ground) {
  const root = new THREE.Group();
  root.name = 'Winterstad Kerstmarkt';
  root.position.set(centre.x, 0, centre.z);
  root.rotation.y = centre.yaw;
  root.updateMatrix();
  root.matrixAutoUpdate = false;
  const model = (key) => source.getObjectByName(key);
  const statics = [], fixed = [], movingLamps = [];
  const wares = [], far = KERST_TIERS.map(() => []), farOf = new Map(); // LOD: waren apart (niet in de waterspiegeling), vereenvoudigd per onderdeel (per niveau) voor ver weg
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), t = new THREE.Vector3();
  const lamp = new THREE.Vector3();
  const place = (u, d, yaw = 0, size = 1, y = ground(u, d)) => m.compose(t.set(u, y, d), q.setFromEuler(e.set(0, yaw, 0)), s.setScalar(size)).clone();
  function addBulbs(key, matrix, size = 1, into = fixed) {
    const lamps = model(key).userData.bulbs;
    if (!lamps) return;
    for (let i = 0; i < lamps.length; i += 5) {
      lamp.fromArray(lamps, i).applyMatrix4(matrix);
      into.push(lamp.x, lamp.y, lamp.z, lamps[i + 3] * size, lamps[i + 4]);
    }
  }
  function addStatic(key, matrix, size = 1) {
    const g = plain(model(key).geometry, model(key));
    if (!farOf.has(key)) farOf.set(key, isWaren(key) ? null : KERST_TIERS.map((t) => simplified(g, t.ratio, t.error)));
    farOf.get(key)?.forEach((src, i) => { const fg = src.clone(); fg.applyMatrix4(matrix); far[i].push(fg); });
    g.applyMatrix4(matrix);
    (isWaren(key) ? wares : statics).push(g);
    addBulbs(key, matrix, size);
  }
  const deck = ground(wheel.u, wheel.d);
  addStatic('Perron', place(wheel.u, wheel.d, 0, 1, deck));
  const gallery = ground(pyramid.u, pyramid.d);
  addStatic('Kersttoren', place(pyramid.u, pyramid.d, 0, 1, gallery));
  const base = ground(tunnel.u, tunnel.d);
  addStatic('Lichttunnel', place(tunnel.u, tunnel.d, 0, 1, base));
  layout.firs.forEach(([u, d, size], i) => addStatic('Spar', place(u, d, i * 2.4, size), size));
  const stallRows = layout.stalls;
  for (const st of stallRows) addStatic(st.tent ? 'Feesttent' : 'Kraam', place(st.u, st.d, st.turn));
  for (const st of stallRows) addStatic('Waren' + st.kind, place(st.u, st.d, st.turn));
  if (layout.rink) for (const g of rinkGeometry(place(RINK.u, RINK.d, 0, 1, ground(RINK.u, RINK.d)))) { statics.push(g); far.forEach((f) => f.push(g.clone())); }

  // Snoeren tussen tegenover elkaar liggende gevels, langs de helling van het plein.
  for (const st of stallRows) {
    if (st.turn === 0) continue;
    const pair = stallRows.find((b) => b.turn === 0 && Math.abs(st.u - b.u) < 0.2 && st.d - b.d > 0 && st.d - b.d < 11);
    if (!pair) continue;
    for (let j = 0; j <= 32; j++) {
      const v = j / 32, b = THREE.MathUtils.lerp(st.d - 1.94, pair.d + 1.94, v);
      fixed.push(st.u, ground(st.u, b) + 3.6 - 2.91 * v * (1 - v), b, j % 4 ? 0.093 : 0.178, 0);
    }
  }

  const material = timber();
  const staticMesh = new THREE.Mesh(mergeGeometries(statics, false), material);
  staticMesh.name = 'kerstmarkt-kramen';
  staticMesh.castShadow = true;
  staticMesh.receiveShadow = true;
  staticMesh.matrixAutoUpdate = false;
  for (const g of statics) g.dispose();
  root.add(staticMesh);
  const waresMesh = new THREE.Mesh(mergeGeometries(wares, false), material); // +1 draw call dichtbij; REFL_SKIP: niet in het water
  waresMesh.name = 'kerstmarkt-waren';
  waresMesh.receiveShadow = true;
  waresMesh.matrixAutoUpdate = false;
  for (const g of wares) g.dispose();
  root.add(waresMesh);
  const farMeshes = far.map((list, i) => { // middel en ver weg in plaats van kramen + waren; ver weg (tier 2) werpt geen schaduw meer
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    mesh.name = i === 0 ? 'kerstmarkt-midden' : 'kerstmarkt-ver';
    mesh.castShadow = i === 0; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.visible = false;
    for (const g of list) g.dispose();
    root.add(mesh);
    return mesh;
  });
  for (const list of farOf.values()) for (const g of list ?? []) g.dispose();
  let lodTier = 0;

  // Bewegend: rad, wieken en gondels in één BatchedMesh.
  const keys = ['Reuzenrad', 'Wieken', 'Gondel'];
  const geos = keys.map((k) => plain(model(k).geometry, model(k)));
  const maxV = geos.reduce((a, g) => a + g.attributes.position.count, 0), maxI = geos.reduce((a, g) => a + g.index.count, 0);
  const batch = new THREE.BatchedMesh(2 + wheel.seats, maxV, maxI, material);
  batch.name = 'kerstmarkt-rad';
  batch.frustumCulled = false; // bewegende instances
  batch.castShadow = true;
  const ids = geos.map((g) => batch.addGeometry(g));
  const drive = batch.addInstance(ids[0]), sails = batch.addInstance(ids[1]);
  const cabins = Array.from({ length: wheel.seats }, () => batch.addInstance(ids[2]));
  for (const g of geos) g.dispose();
  root.add(batch);

  // Lichtjes: vaste lampen vooraan in de buffer, bewegende (rad, gondels, wieken) erachter.
  const lampsOf = (k) => model(k).userData.bulbs?.length / 5 | 0;
  const nMoving = lampsOf('Reuzenrad') + lampsOf('Wieken') + wheel.seats * lampsOf('Gondel');
  const data = new Float32Array(fixed.length + nMoving * 5);
  data.set(fixed);
  const lights = fairyLights(data);
  root.add(lights.mesh);
  const nFixed = fixed.length;

  // Opschriften: één samengevoegd vlak op de atlas.
  const atlas = letteringAtlas();
  const quads = [];
  const sign = (row, w, h, u, y, d, yaw = 0) => quads.push(labelQuad(row, w, h, new THREE.Matrix4().compose(t.set(u, y, d), q.setFromEuler(e.set(0, yaw, 0)), s.set(1, 1, 1)), atlas.height));
  sign(6, 4.03, 0.638, wheel.u, deck + 3.335, wheel.d + 4.075);
  sign(7, 5.75, 1.91, tunnel.u, base + 5.17, tunnel.d + tunnel.span / 2);
  for (const st of stallRows) sign(st.kind, 3.86, 0.489, st.u, ground(st.u, st.d) + 2.565, st.d + Math.cos(st.turn) * (st.tent ? 2.106 : 1.983), st.turn);
  const signGeo = mergeGeometries(quads, false);
  for (const g of quads) g.dispose();
  const signMat = new THREE.MeshBasicMaterial({ map: atlas.map, transparent: true, depthWrite: false, color: new THREE.Color(1.65, 1.36, 1.08), side: THREE.DoubleSide });
  const signMesh = new THREE.Mesh(signGeo, signMat);
  signMesh.name = 'kerstmarkt-opschriften';
  signMesh.matrixAutoUpdate = false;
  root.add(signMesh);

  const mat = new THREE.Matrix4(), rot = new THREE.Quaternion(), axisZ = new THREE.Vector3(0, 0, 1), axisY = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const sailBase = new THREE.Vector3(pyramid.u, gallery + 9.34, pyramid.d), hub = new THREE.Vector3(wheel.u, deck + wheel.height, wheel.d);
  return {
    root, deck,
    tris: { near: (staticMesh.geometry.index.count + waresMesh.geometry.index.count) / 3, mid: farMeshes[0].geometry.index.count / 3, far: farMeshes[1].geometry.index.count / 3 },
    /** LOD-niveau: 0 = kramen + waren, 1 = middel (vereenvoudigd), 2 = ver (sterk vereenvoudigd, geen schaduw); lib/kerstmarkt.js kerstTier. */
    setTier(tier) {
      if (tier === lodTier) return;
      lodTier = tier;
      staticMesh.visible = tier === 0; waresMesh.visible = tier === 0; farMeshes[0].visible = tier === 1; farMeshes[1].visible = tier === 2;
    },
    tick(motion, wind) {
      batch.setMatrixAt(drive, mat.compose(hub, rot.setFromAxisAngle(axisZ, motion.angle), one));
      let o = nFixed;
      const push = (key, matrix) => {
        const lamps = model(key).userData.bulbs;
        for (let i = 0; lamps && i < lamps.length; i += 5, o += 5) {
          lamp.fromArray(lamps, i).applyMatrix4(matrix);
          data[o] = lamp.x; data[o + 1] = lamp.y; data[o + 2] = lamp.z; data[o + 3] = lamps[i + 3]; data[o + 4] = lamps[i + 4];
        }
      };
      push('Reuzenrad', batch.getMatrixAt(drive, new THREE.Matrix4()));
      batch.setMatrixAt(sails, mat.compose(sailBase, rot.setFromAxisAngle(axisY, wind), one));
      push('Wieken', batch.getMatrixAt(sails, new THREE.Matrix4()));
      for (const [i, id] of cabins.entries()) {
        const { u, y, roll } = motion.cabins[i];
        batch.setMatrixAt(id, mat.compose(t.set(u, deck + y, wheel.d), rot.setFromAxisAngle(axisZ, roll), one));
        push('Gondel', mat);
      }
      lights.buffer.needsUpdate = true;
    },
    dispose() {
      root.removeFromParent();
      staticMesh.geometry.dispose(); waresMesh.geometry.dispose(); farMeshes.forEach((m) => m.geometry.dispose()); batch.dispose(); lights.dispose();
      signGeo.dispose(); signMat.dispose(); atlas.map.dispose(); material.dispose();
    },
  };
}

/**
 * Winterstad op de Grote Markt: kerstmarkt, reuzenrad, lichttunnel, kersttoren en ijsbaan.
 * `?kerstmarkt=1` = altijd, `?kerstmarkt=0` = uit (A/B), zonder = volgens de speldatum (27 nov t/m 3 jan).
 */
export function createKerstmarkt({ scene, city, floor, search = typeof location === 'undefined' ? '' : location.search, collisionPolygons = [] }) {
  const param = new URLSearchParams(search).get('kerstmarkt');
  let forced = param === '1' ? true : param === '0' ? false : null; // ?kerstmarkt=, of de Kerst-schakelaar in de hoofd-UI (setForced)
  const f = frameOf();
  // Layout, botsing en mensen kosten ~75 ms (marketCorridors/findMouths): pas bij de eerste activering (of eerste gebruik van layout/zone
  // terwijl de markt actief is), niet bij het opstarten: buiten het seizoen en bij ?kerstmarkt=0 wordt het nooit gedaan.
  let grid = null, P = null;
  const tempPolys = [];
  function makePlan() {
    const obstacles = createObstacles(city);
    // Mondingen van de straten rond de Grote Markt blijven vrij (lib/marketMouths.js): niets in een corridor, grote elementen op afstand.
    const corridors = marketCorridors(city);
    // De twee dronken studenten (src/dronken.js) liggen bij een boom tegenover Vindicat: ook die plek blijft vrij (4 m).
    const drunk = pickSpot((city.props ?? []).filter((p) => p.kind === 'tree'), {});
    const clearOfDrunk = (ring) => !drunk || polylineDistance(ring, [[drunk.x, drunk.z], [drunk.x, drunk.z]]) > 2.6;
    const layout = fitLayout(f, (ring) => isClear(ring, obstacles, 1.5) && clearOfFountains(ring, city) && clearOfDrunk(ring), { corridors });
    if (!layout.required) console.warn('Kerstmarkt: rad, tunnel of kersttoren staat in de weg', layout.ok);
    const fp = footprints(f);
    const rinkRing = fp.rink;
    const zone = (() => {
      const xs = [], zs = [];
      for (const r of [fp.wheel, fp.tunnel, fp.pyramid, ...layout.stalls.map((st) => fp.stalls[ALL_STALLS.indexOf(st)]), ...(layout.rink ? [rinkRing] : [])]) for (const [x, z] of r) { xs.push(x); zs.push(z); }
      return { minX: Math.min(...xs) - 2, maxX: Math.max(...xs) + 2, minZ: Math.min(...zs) - 2, maxZ: Math.max(...zs) + 2 };
    })();
    const polys = [];
    // Botsing: kramen, onderkant rad, tunnelpalen, kersttoren en dennen (uit tot de markt actief is).
    const poly = (ring) => { ring.broken = true; polys.push(ring); tempPolys.push(ring); collisionPolygons.push(ring); if (grid) addToGrid(grid, ring); };
    const fpStalls = layout.stalls.map((st) => fp.stalls[ALL_STALLS.indexOf(st)]);
    for (const r of fpStalls) poly(r);
    if (layout.ok.wheel) poly(fp.wheel);
    if (layout.ok.pyramid) poly(fp.pyramid);
    for (const side of [-1, 1]) { const c = f.point(tunnel.u + side * tunnel.width / 2, tunnel.d); poly(stallRect(c.x, c.z, c.yaw, 0.5, tunnel.span)); }
    layout.firs.forEach((fir) => poly(fp.firs[ALL_FIRS.indexOf(fir)]));
    if (layout.rink) poly(rinkRing);

    // Mensen: verkopers en klanten bij de kramen, en wandelaars op de lussen; zichtbaar als de markt open is.
    const actors = [];
    const mk = (x, z, heading, speed, id) => ({ id, x, z, prevX: x, prevZ: z, heading, prevHeading: heading, speed, hidden: true });
    const spots = stallSpots(f).filter((p) => layout.stalls.some((st) => { const c = f.point(st.u, st.d); return Math.hypot(c.x - p.x, c.z - p.z) < 3.2; }));
    const standing = spots.map((p, i) => { const a = mk(p.x, p.z, -p.yaw + Math.PI, 0, 100 + i); actors.push(a); return a; });
    const walkers = winterWalks(f).flatMap((loop, i) => {
      const path = loopPath(loop), n = Math.ceil(path.length / 16);
      return Array.from({ length: n }, (_, k) => ({ path, at: (path.length * (k + 0.17)) / n, pace: 1.04 + 0.04 * i, a: (() => { const a = mk(0, 0, 0, 1.1, 400 + i * 40 + k); actors.push(a); return a; })() }));
    });
    getPeople().addSource({ list: actors, kind: 'ped', idBase: 440000 });
    return { layout, zone, polys, standing, walkers, actors };
  }
  const plan = () => (P ??= makePlan());
  const APPROX_ZONE = { minX: centre.x - 60, maxX: centre.x + 60, minZ: centre.z - 60, maxZ: centre.z + 60 }; // alleen zolang er niets te verbergen valt
  let source, world, loading = false, failed = false, active = false, wasOpen = false, disposed = false, retryAt = 0;
  const motion = new WheelMotion(false);
  let wind = 0, ready = false, lodTier = 0;
  const setActive = (on) => {
    if (on === active) return;
    active = on;
    if (on) plan();
    for (const p of P?.polys ?? []) p.broken = !on;
    if (!on) { for (const a of P?.actors ?? []) a.hidden = true; if (world) world.root.visible = false; wasOpen = false; }
    else if (world) world.root.visible = true;
  };
  function load() {
    loading = true;
    Promise.all([modelFile('Kerstmarkt'), MeshoptSimplifier.ready]).then(([{ scene: g }]) => { if (!disposed) source = g; }).catch((e) => { failed = true; retryAt = performance.now() + 5000; console.warn('Kerstmarkt-model niet geladen', e); }).finally(() => { loading = false; });
  }
  const api = {
    get layout() { return plan().layout; },
    /** Verbind het botsingsgrid (main.js): polygonen die pas later ontstaan komen er alsnog in. */
    /** Botsingspolygonen die alleen bij een actieve markt gelden (`broken` = uit); lijst groeit zodra het plan er is. */
    get obstaclePolys() { return tempPolys; },
    attachGrid(g) { grid = g; for (const p of P?.polys ?? []) addToGrid(g, p); },
    /** Rechthoek (wereld) waarbinnen de gewone marktkramen van de Grote Markt wijken. */
    get zone() { return P ? P.zone : active ? plan().zone : APPROX_ZONE; },
    /** Elk frame: speldatum {y,m,d}, speluur, positie speler, dt. */
    update({ date, hours, player, dt, night = 0, paused = false }) {
      LAMPS.value = night;
      const on = forced ?? kerstmarktSeason(date);
      setActive(on);
      if (!on) return;
      const near = Math.hypot(player.x - centre.x, player.z - centre.z) < 380;
      if (near && !source && !loading && !disposed && performance.now() >= retryAt) load();
      if (near && source && !world) {
        world = buildMarket(source, plan().layout, (u, d) => { const p = f.point(u, d); return floor(p.x, p.z); });
        scene.add(world.root);
        ready = true;
      }
      if (!world) return;
      world.root.visible = near;
      if (near) { lodTier = kerstTier(plan().zone, player.x, player.z, lodTier); world.setTier(lodTier); } // LOD: volle markt binnen ~50 m, middel tot ~140 m, daarna ver
      const open = forced === true || kerstmarktOpen(hours);
      if (open !== wasOpen) {
        wasOpen = open;
        P.standing.forEach((a, i) => { a.hidden = !open || i % 7 === 6; });
        for (const w of P.walkers) w.a.hidden = !open;
      }
      if (!near || paused) return;
      motion.update(dt, true);
      wind += dt * 0.285;
      world.tick(motion, wind);
      if (open) {
        for (const w of P.walkers) {
          w.at += dt * w.pace;
          const p = w.path.at(w.at), a = w.a;
          a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
          a.x = p.x; a.z = p.z;
          const h = Math.atan2(p.dx, -p.dz), d = h - a.prevHeading;
          a.heading = a.prevHeading + Math.atan2(Math.sin(d), Math.cos(d));
          a.speed = w.pace;
        }
      }
    },
    get active() { return active; },
    /** true = altijd (en open), false = uit, null = volgens de speldatum. */
    setForced(v) { forced = v; },
    get ready() { return ready; },
    /** LOD-stand en driehoeken dichtbij/ver (dev). */
    get lod() { return world ? { tier: lodTier, near: lodTier === 0, ...world.tris } : null; },
    get failed() { return failed; },
    get stallCount() { return plan().layout.stalls.length; },
    dispose() { disposed = true; world?.dispose(); world = undefined; },
  };
  globalThis.__gtaKerstmarkt = api; // dev/meting: lod, layout
  return api;
}
export { step as WHEEL_STEP };
