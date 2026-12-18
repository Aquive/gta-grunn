import { abriKeepoutRings, inRings } from './lib/propKeepouts.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flatPolygon, extrudeRing } from './geometry.js';
import { plateSites } from './lib/streetPlates.js';
import { createPlacer } from './lib/placement.js';
import { createFallGroup, createVertexTilt } from './lib/breakable.js';
import { createInstanceFall } from './instanceFall.js';
import { MASS } from './lib/softHit.js';
import { createSiteIndex } from './lib/abriGround.js';
import { clearOfRoadway } from './lib/roadsideSite.js';
import { trafficSignalState, signalRedLeft } from './lib/trafficSignals.js';
import { signalPoleGeometry, signalLampGeometry, signalLampMaterial, signalVariants, signalRotation, signalInstanceColour } from './lib/signalModels.js';
import { createFacingFinder } from './lib/benchFacing.js';
import { pointInPolygon } from './lib/polygon.js';
import { BENCH_GEOMETRIES, benchVariant, binGeometry } from './lib/furnitureModels.js';
import { baseY } from './lib/surface.js'; // grondhoogte zonder oprit (verhoogde stoep); terrain.js tilt daarna op

const WOOD = '#8a6a46', STEEL = '#444444', BIN_GREEN = '#2d5a3a', BED_GREEN = '#4c7a3a', BED_RIM = '#8d8678';
const PLATE_W = 0.7, PLATE_H = 0.18, PLATE_Y = 2.6;
const CELL_W = 256, CELL_H = 48, ATLAS = 2048, COLS = ATLAS / CELL_W, ROWS = Math.floor(ATLAS / CELL_H);
const SIGN_CELL = 128, SIGN_COLS = 8;

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0), Q2 = new THREE.Quaternion(), V2 = new THREE.Vector3();

function colouredGeometry(geo, colour) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(colour);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.deleteAttribute('uv');
  return g;
}
const box = (w, h, l, x, y, z, colour) => colouredGeometry(new THREE.BoxGeometry(w, h, l).translate(x, y, z), colour);
const cyl = (rt, rb, h, x, y, z, colour) => colouredGeometry(new THREE.CylinderGeometry(rt, rb, h, 8).translate(x, y, z), colour);

function instanced(geometry, material, count, castShadow = true) {
  const m = new THREE.InstancedMesh(geometry, material, Math.max(count, 1));
  m.count = count;
  m.castShadow = castShadow;
  m.frustumCulled = false; // instances liggen over de hele stad
  return m;
}

/** Gesloten vierkant (palen) of rechthoek, georiënteerd langs rot; lokale z = (sin rot, cos rot). */
function square(cx, cz, halfW, halfL = halfW, rot = 0) {
  const fx = Math.sin(rot), fz = Math.cos(rot), rx = Math.cos(rot), rz = -Math.sin(rot);
  const c = (w, l) => [cx + rx * w + fx * l, cz + rz * w + fz * l];
  const ring = [c(-halfW, -halfL), c(halfW, -halfL), c(halfW, halfL), c(-halfW, halfL)];
  ring.push(ring[0]);
  return ring;
}

function remapUv(geo, u0, v0, u1, v1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function toTexture(c) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Atlas (2048²) met alle straatnamen: wit op #1b4ea1. Null zonder DOM. */
function nameAtlas(names) {
  const c = makeCanvas(ATLAS, ATLAS);
  if (!c) return null;
  const g = c.getContext('2d');
  g.fillStyle = '#1b4ea1';
  g.fillRect(0, 0, ATLAS, ATLAS);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  names.forEach((name, i) => {
    const x = (i % COLS) * CELL_W, y = Math.floor(i / COLS) * CELL_H;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.strokeRect(x + 3, y + 3, CELL_W - 6, CELL_H - 6);
    g.fillStyle = '#ffffff';
    const size = Math.round(CELL_H * (0.12 / PLATE_H)); // letterhoogte 0,12 m op een bordje van 0,18 m
    g.font = `bold ${size}px "Helvetica Neue", Arial, sans-serif`;
    const w = g.measureText(name).width;
    const maxW = CELL_W - 16;
    g.save();
    g.translate(x + CELL_W / 2, y + CELL_H / 2 + 2);
    if (w > maxW) g.scale(maxW / w, 1); // lange namen smaller, zoals op echte bordjes
    g.fillText(name, 0, 0);
    g.restore();
  });
  return toTexture(c);
}

/** Verkeersbord-symbolen per code-categorie; onbekend → blauw vierkant. */
function drawSign(g, x, y, s, code) {
  const base = String(code ?? '').replace(/^[A-Z]{2}:/, '').toUpperCase();
  const cx = x + s / 2, cy = y + s / 2, r = s * 0.46;
  const disc = (fill, ring) => { g.fillStyle = ring ?? fill; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); if (ring) { g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, r * 0.8, 0, Math.PI * 2); g.fill(); } };
  g.fillStyle = '#f2f2f2';
  g.fillRect(x, y, s, s);
  if (/^B6/.test(base) || /^B1\b/.test(base)) { // haaientand: wit driehoek met rode rand, punt omlaag
    g.fillStyle = '#c8191e';
    g.beginPath(); g.moveTo(cx - r, cy - r * 0.75); g.lineTo(cx + r, cy - r * 0.75); g.lineTo(cx, cy + r * 0.95); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(cx - r * 0.62, cy - r * 0.5); g.lineTo(cx + r * 0.62, cy - r * 0.5); g.lineTo(cx, cy + r * 0.55); g.closePath(); g.fill();
  } else if (/^B7/.test(base)) { // stop: rood achthoek
    g.fillStyle = '#c8191e';
    g.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    g.fill();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(s * 0.26)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', cx, cy);
  } else if (/^C1\b|^C1$|^C2|^C3/.test(base) || /^C/.test(base)) { // verbod: rood met wit midden (C1 balk)
    disc('#ffffff', '#c8191e');
    if (/^C1/.test(base) || /^C2/.test(base)) { g.fillStyle = '#c8191e'; g.fillRect(cx - r * 0.65, cy - r * 0.14, r * 1.3, r * 0.28); }
    else { g.fillStyle = '#222'; g.fillRect(cx - r * 0.12, cy - r * 0.5, r * 0.24, r); }
  } else if (/^A1/.test(base) || /^A01/.test(base)) { // zone/maximumsnelheid 30
    disc('#ffffff', '#c8191e');
    g.fillStyle = '#111'; g.font = `bold ${Math.round(s * 0.42)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('30', cx, cy + 2);
  } else { // onbekend: blauw vierkant
    g.fillStyle = '#1b4ea1';
    g.fillRect(x + s * 0.06, y + s * 0.06, s * 0.88, s * 0.88);
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76);
  }
}

/** Atlas van verkeersborden: één cel per unieke code. */
function signAtlas(codes) {
  const rows = Math.max(1, Math.ceil(codes.length / SIGN_COLS));
  const c = makeCanvas(SIGN_CELL * SIGN_COLS, SIGN_CELL * rows);
  if (!c) return null;
  const g = c.getContext('2d');
  codes.forEach((code, i) => drawSign(g, (i % SIGN_COLS) * SIGN_CELL, Math.floor(i / SIGN_COLS) * SIGN_CELL, SIGN_CELL, code));
  return { tex: toTexture(c), rows };
}

const transformed = (geo, x, y, z, rotY) => geo.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, rotY), ONE));

/** Soorten die niet in de zone van een bushokje mogen staan (lib/propKeepouts.js). */
const ABRI_CLEAR = new Set(['bench', 'bin', 'sign']);

/**
 * Straatmeubilair uit city.props (bench, bin, signal, sign, flowerbed) en 3D-straatnaambordjes uit city.roads.
 * Alles als InstancedMesh of samengevoegd per materiaal (9 draw calls).
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], counts: Record<string, number>}}
 */
export function buildFurniture(city) {
  const group = new THREE.Group();
  group.name = 'furniture';
  const collisionPolygons = [];
  let updateSignals = () => {};
  const props = city.props ?? [];
  const placer = createPlacer(city.roads ?? [], city.buildings ?? []);
  const site = props.some((p) => p.kind === 'bin' || p.kind === 'sign') ? createSiteIndex(city) : null; // BGT-klassen: geen bakken/borden op rijbaan of fietspad
  const falls = []; // omrijdbare sets (createFallGroup): step(dt)/reset()
  const tiltAt = (i, angle, dir, x, y, z, rot) => { // instance-matrix van een omvallend object
    Q.setFromAxisAngle(Y, rot);
    if (angle) { Q2.setFromAxisAngle(V.set(dir.z, 0, -dir.x), angle); Q2.multiply(Q); return M.compose(V2.set(x, y, z), Q2, ONE); }
    return M.compose(V2.set(x, y, z), Q, ONE);
  };
  // Meubilair naar de wegrand (I1), uit footprints (M2) en weg van de rijbaan; krijgt wegrichting (fx,fz) en buitennormaal (nx,nz).
  const prepared = props.map((p) => {
    if (p.kind === 'flowerbed') {
      const [x, z] = placer.pushOut(p.x, p.z);
      if (placer.onRoadway(x, z)) return null;
      const dx = x - p.x, dz = z - p.z;
      return dx || dz ? { ...p, x, z, polygon: p.polygon.map(([a, b]) => [a + dx, b + dz]) } : p;
    }
    if (!['bench', 'bin', 'signal', 'sign'].includes(p.kind)) return p;
    const t = placer.toRoadside(p.x, p.z);
    const [x, z] = placer.pushOut(t.x, t.z);
    if (placer.onRoadway(x, z)) return null;
    if (p.kind === 'bin' || p.kind === 'sign') {
      const o = clearOfRoadway(site, x, z, t.nx, t.nz);
      if (!o) return null;
      return { ...p, x: o[0], z: o[1], nx: t.nx, nz: t.nz, fx: t.road?.dx, fz: t.road?.dz, oneway: !!t.road?.oneway };
    }
    return { ...p, x, z, nx: t.nx, nz: t.nz, fx: t.road?.dx, fz: t.road?.dz, oneway: !!t.road?.oneway, roadWidth: t.road ? 2 * t.road.half : 0 };
  }).filter(Boolean);
  const abriRings = abriKeepoutRings(city);
  const by = (k) => prepared.filter((p) => p.kind === k && (!ABRI_CLEAR.has(k) || !inRings(abriRings, p.x, p.z)));
  const benches = by('bench'), bins = by('bin'), signals = by('signal'), signs = by('sign'), beds = by('flowerbed');
  const vcMat = (extra = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...extra });

  // Bankjes: drie varianten (lib/furnitureModels.js: standaard rugloze geperforeerde stalen bank, klassiek/modern met rugleuning (water), betonblok op pleinen), per plek vast gekozen; zitting langs de weg.
  if (benches.length) {
    const mat = vcMat({ roughness: 0.7, metalness: 0.15 });
    const groups = Object.fromEntries(Object.keys(BENCH_GEOMETRIES).map((k) => [k, []]));
    const plazas = (city.plazas ?? []).filter((p) => p.polygon);
    const facingOf = createFacingFinder(city.buildings ?? [], city.water ?? []);
    for (const b of benches) groups[benchVariant(b.x, b.z, plazas.some((p) => pointInPolygon([b.x, b.z], p.polygon)), facingOf.nearWater(b))].push(b);
    for (const [name, list] of Object.entries(groups)) {
      if (!list.length) continue;
      const mesh = instanced(BENCH_GEOMETRIES[name](), mat, list.length);
      mesh.name = `bank-${name}`;
      const polys = [];
      list.forEach((b, i) => {
        // lokale +z = zitrichting; lib/benchFacing.js: naar water/looppad, rug naar gevel of rijbaan
        const th = facingOf(b);
        mesh.setMatrixAt(i, M.compose(V.set(b.x, baseY(b.x, b.z), b.z), Q.setFromAxisAngle(Y, th), ONE));
        polys.push(square(b.x, b.z, 0.9, 0.3, th));
      });
      collisionPolygons.push(...polys);
      falls.push(createInstanceFall({ parts: list.map((_, i) => [[mesh, i]]), polys, mass: name === 'concrete' ? MASS.plantenbak : MASS.bank, maxAngle: name === 'concrete' ? 0.25 : 1 })); // omrijdbaar: kantelt om
      group.add(mesh);
    }
  }

  // Prullenbakken: omrijdbaar (vallen om en blijven liggen); inwerpopening naar het looppad.
  if (bins.length) {
    const mesh = instanced(binGeometry(), vcMat({ roughness: 0.55, metalness: 0.3 }), bins.length);
    mesh.name = 'prullenbakken';
    const rots = bins.map((b) => (b.nx || b.nz ? Math.atan2(b.nx, b.nz) : (b.rot ?? 0)));
    const place = (i, angle = 0, dir = null) => { const b = bins[i]; mesh.setMatrixAt(i, tiltAt(i, angle, dir, b.x, baseY(b.x, b.z), b.z, rots[i])); };
    const polys = bins.map((b) => square(b.x, b.z, 0.25));
    bins.forEach((_, i) => { place(i); collisionPolygons.push(polys[i]); });
    falls.push(createFallGroup(bins.length, { place, touch: () => { mesh.instanceMatrix.needsUpdate = true; }, polys, mass: MASS.prullenbak }));
    group.add(mesh);
  }

  // Verkeerslichten (lib/signalModels.js): Nederlandse uitvoering met hoofdkasten (achterplaat met witte rand, kappen), fietslicht met
  // fietssymbool en wachttijdvoorspeller, voetgangerslicht (rood staand / groen lopend poppetje) en drukknopkastje met WACHT-lampje;
  // bij brede rijbanen een mast met bovenarm. Per variant twee InstancedMeshes: mast/kasten + alle lampen (fase via instancekleur).
  if (signals.length) {
    const variants = signalVariants(signals);
    const names = ['post', 'arm'];
    const slot = [], counts = { post: 0, arm: 0 };
    variants.forEach((v, i) => { slot[i] = counts[v]++; });
    const poleMat = vcMat({ roughness: 0.55, metalness: 0.35 }), lampMat = signalLampMaterial();
    const poles = {}, lamps = {};
    for (const v of names) {
      if (!counts[v]) continue;
      poles[v] = instanced(signalPoleGeometry({ arm: v === 'arm' }), poleMat, counts[v]);
      lamps[v] = instanced(signalLampGeometry({ arm: v === 'arm' }), lampMat, counts[v], false);
      poles[v].name = `verkeerslichten-${v}`; lamps[v].name = `verkeerslichten-${v}-lampen`;
    }
    const headings = [];
    signals.forEach((s, i) => {
      const heading = s.fx !== undefined ? Math.atan2(s.fx, -s.fz) : (s.rot ?? 0);
      headings.push(heading);
      const rot = s.fx !== undefined ? signalRotation(s.fx, s.fz, s.nx ?? 0, s.nz ?? 0) : (s.rot ?? 0);
      const m = M.compose(V.set(s.x, baseY(s.x, s.z), s.z), Q.setFromAxisAngle(Y, rot), ONE);
      const v = variants[i];
      poles[v].setMatrixAt(slot[i], m); lamps[v].setMatrixAt(slot[i], m);
    });
    const sigPolys = signals.map((s) => square(s.x, s.z, 0.2));
    collisionPolygons.push(...sigPolys);
    falls.push(createInstanceFall({ parts: signals.map((_, i) => [[poles[variants[i]], slot[i]], [lamps[variants[i]], slot[i]]]), polys: sigPolys, mass: MASS.verkeerslicht })); // omrijdbaar (gebruiker dec 2026)
    const color = new THREE.Color();
    updateSignals = (timeSeconds) => {
      signals.forEach((_, i) => {
        const [r, g, b] = signalInstanceColour(trafficSignalState(timeSeconds, headings[i]), signalRedLeft(timeSeconds, headings[i]));
        lamps[variants[i]].setColorAt(slot[i], color.setRGB(r, g, b, THREE.LinearSRGBColorSpace));
      });
      for (const v of names) if (lamps[v]) lamps[v].instanceColor.needsUpdate = true;
    };
    updateSignals(0);
    for (const v of names) if (poles[v]) group.add(poles[v], lamps[v]);
  }

  // Verkeersborden: paal 2,3 m + rond bord (CircleGeometry 0,35) met symbool uit het atlas (lookup op code).
  if (signs.length) {
    const codes = [...new Set(signs.map((s) => s.code))];
    const atlas = signAtlas(codes);
    const poles = instanced(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6).translate(0, 1.15, 0), new THREE.MeshStandardMaterial({ color: '#7d8084', roughness: 0.5, metalness: 0.5 }), signs.length);
    const faces = [], faceRange = [];
    const signPolys = signs.map((s) => square(s.x, s.z, 0.2));
    let vcount = 0;
    signs.forEach((s, i) => {
      poles.setMatrixAt(i, M.makeTranslation(s.x, baseY(s.x, s.z), s.z));
      collisionPolygons.push(signPolys[i]);
      const first = vcount;
      const k = codes.indexOf(s.code);
      const u0 = (k % SIGN_COLS) / SIGN_COLS, u1 = u0 + 1 / SIGN_COLS;
      const row = Math.floor(k / SIGN_COLS), rows = atlas ? atlas.rows : 1;
      const v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows;
      const g = new THREE.CircleGeometry(0.35, 20);
      const uv = g.attributes.uv;
      for (let q = 0; q < uv.count; q++) uv.setXY(q, u0 + uv.getX(q) * (u1 - u0), v0 + uv.getY(q) * (v1 - v0));
      // bord naar de rijrichting: het verkeer komt uit -richting en ziet het voorvlak; tweerichtingswegen krijgen ook een achterbord
      const face = s.fx !== undefined ? Math.atan2(-s.fx, -s.fz) : (s.rot ?? 0);
      const back = face + Math.PI;
      const gy = baseY(s.x, s.z);
      const add = (geo) => { faces.push(geo); vcount += geo.attributes.position.count; };
      add(transformed(g, s.x + Math.sin(face) * 0.05, gy + 2.0, s.z + Math.cos(face) * 0.05, face));
      if (!s.oneway) add(transformed(g.clone(), s.x + Math.sin(back) * 0.05, gy + 2.0, s.z + Math.cos(back) * 0.05, back));
      faceRange.push([first, vcount - first, [s.x, gy, s.z]]);
    });
    const mesh = new THREE.Mesh(mergeGeometries(faces), new THREE.MeshStandardMaterial({ map: atlas?.tex ?? null, color: atlas ? '#ffffff' : '#1b4ea1', roughness: 0.5 }));
    mesh.frustumCulled = false;
    const tilt = createVertexTilt(mesh.geometry.attributes.position.array);
    faceRange.forEach((r, i) => tilt.add(i, ...r));
    const place = (i, angle = 0, dir = null) => {
      const s = signs[i];
      if (angle) { Q2.setFromAxisAngle(V.set(dir.z, 0, -dir.x), angle); poles.setMatrixAt(i, M.compose(V2.set(s.x, baseY(s.x, s.z), s.z), Q2, ONE)); tilt.apply(i, angle, dir); }
      else { poles.setMatrixAt(i, M.makeTranslation(s.x, baseY(s.x, s.z), s.z)); tilt.restore(i); }
    };
    falls.push(createFallGroup(signs.length, { place, touch: () => { poles.instanceMatrix.needsUpdate = true; mesh.geometry.attributes.position.needsUpdate = true; }, polys: signPolys, mass: MASS.bord }));
    group.add(poles, mesh);
  }

  // Perken: groen vlak 0,15 m hoog met stenen rand.
  if (beds.length) {
    const parts = [];
    for (const b of beds) {
      const ring = b.polygon;
      const n = ring.length, gy = baseY(ring.reduce((a, p) => a + p[0], 0) / n, ring.reduce((a, p) => a + p[1], 0) / n);
      parts.push(colouredGeometry(extrudeRing(ring, 0.15).translate(0, gy, 0), BED_RIM));
      parts.push(colouredGeometry(flatPolygon(ring, 0.16).translate(0, gy, 0), BED_GREEN));
    }
    const mesh = new THREE.Mesh(mergeGeometries(parts), vcMat({ roughness: 0.95 }));
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }

  // Straatnaambordjes: één atlas, één samengevoegde mesh; paaltjes als InstancedMesh.
  const sites = plateSites(city.roads ?? [], city.buildings ?? []).map((s) => {
    const [x, z] = placer.pushOut(s.x, s.z);
    return { ...s, x, z, moved: x !== s.x || z !== s.z };
  }).filter((s) => !(s.moved || s.pole) || !placer.onRoadway(s.x, s.z)); // muurbordjes op hun gevel blijven staan
  const unique = [...new Set(sites.map((s) => s.name))];
  if (unique.length > COLS * ROWS) {
    // belangrijkste eerst: dichtst bij het centrum (Grote Markt = oorsprong)
    const nearest = new Map();
    for (const s of sites) nearest.set(s.name, Math.min(nearest.get(s.name) ?? Infinity, Math.hypot(s.x, s.z)));
    unique.sort((a, b) => nearest.get(a) - nearest.get(b));
    console.warn(`straatnaambordjes: ${unique.length} namen, atlas heeft ruimte voor ${COLS * ROWS}; de rest krijgt geen bordje`);
  }
  const names = unique.slice(0, COLS * ROWS);
  const nameSet = new Set(names);
  const plates = sites.filter((s) => nameSet.has(s.name));
  if (plates.length) {
    const atlas = nameAtlas(names);
    const geos = plates.map((s) => {
      const i = names.indexOf(s.name);
      const col = i % COLS, row = Math.floor(i / COLS);
      const g = new THREE.PlaneGeometry(PLATE_W, PLATE_H);
      remapUv(g, col * CELL_W / ATLAS, 1 - (row + 1) * CELL_H / ATLAS, (col + 1) * CELL_W / ATLAS, 1 - row * CELL_H / ATLAS);
      return transformed(g, s.x, PLATE_Y + s.tier * (PLATE_H + 0.03), s.z, s.rot);
    });
    const plateVerts = geos.map((g) => g.attributes.position.count);
    const plateStart = []; { let a = 0; for (const n of plateVerts) { plateStart.push(a); a += n; } }
    const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: atlas ?? null, color: atlas ? '#ffffff' : '#1b4ea1', roughness: 0.55 }));
    mesh.name = 'streetPlates';
    mesh.frustumCulled = false;
    group.add(mesh);
    const polePlates = plates.filter((s) => s.pole);
    if (polePlates.length) {
      const poles = instanced(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6).translate(0, 1.3, 0), new THREE.MeshStandardMaterial({ color: '#555a5f', roughness: 0.5, metalness: 0.5 }), polePlates.length);
      const tilt = createVertexTilt(mesh.geometry.attributes.position.array);
      const base = polePlates.map((s) => { const px = s.x - Math.sin(s.rot) * 0.04, pz = s.z - Math.cos(s.rot) * 0.04; return [px, baseY(px, pz), pz]; });
      const polys = polePlates.map((s, i) => square(base[i][0], base[i][2], 0.2));
      polePlates.forEach((s, i) => { // paal 4 cm achter het bordje (tegen de kijkrichting in)
        const k = plates.indexOf(s);
        tilt.add(i, plateStart[k], plateVerts[k], base[i]);
        poles.setMatrixAt(i, M.makeTranslation(...base[i]));
        collisionPolygons.push(polys[i]);
      });
      const place = (i, angle = 0, dir = null) => {
        if (angle) { Q2.setFromAxisAngle(V.set(dir.z, 0, -dir.x), angle); poles.setMatrixAt(i, M.compose(V2.fromArray(base[i]), Q2, ONE)); tilt.apply(i, angle, dir); }
        else { poles.setMatrixAt(i, M.makeTranslation(...base[i])); tilt.restore(i); }
      };
      falls.push(createFallGroup(polePlates.length, { place, touch: () => { poles.instanceMatrix.needsUpdate = true; mesh.geometry.attributes.position.needsUpdate = true; }, polys, mass: MASS.paal }));
      group.add(poles);
    }
  }

  return {
    group,
    collisionPolygons,
    update: updateSignals,
    /** Vallende bakken/palen per frame (dt in s) en terugzetten bij respawn. */
    step: (dt) => { for (const f of falls) f.step(dt); },
    reset: () => { for (const f of falls) f.reset(); },
    /** Omgereden objecten ver van (x,z) en lang genoeg liggend weer rechtop (lib/breakable.js tidy). */
    tidy: (x, z) => { for (const f of falls) f.tidy?.(x, z); },
    plateNames: names,
    plates, // {name, x, z, rot, pole} voor de bekijkmodus
    counts: { bench: benches.length, bin: bins.length, signal: signals.length, sign: signs.length, flowerbed: beds.length, plates: plates.length, platePoles: plates.filter((s) => s.pole).length },
  };
}
