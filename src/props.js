import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBreakables } from './lib/breakable.js';
import { createRoadIndex, nearestRoadSegment } from './lib/nearestRoad.js';
import { filterTrees, nearestSpacing } from './lib/trees.js';
import { TREE_TYPES, TREE_TYPE_NAMES, treeVariant, posHash } from './lib/treeTypes.js';
import { surfaceY } from './lib/surface.js';
import { stopId } from './lib/abriPosters.js';
import { ABRI_FOOTPRINT, abriFrameGeometry, abriGlassGeometry, abriPosterQuads, abriSignQuads, createPosterAtlas } from './abri.js';

const BIKE_COLOURS = ['#1a1a1a', '#2a4f9c', '#b02a2a', '#2f7d3a', '#ececec', '#8a8f94'];
const MAX_BIKES_PER_RACK = 30;
const BIKE_SPACING = 0.45;
const SIGN_W = 256, SIGN_H = 64, SIGN_COLS = 4, SIGN_ROWS = 16;

const M = new THREE.Matrix4(), BASE = new THREE.Matrix4(), LOCAL = new THREE.Matrix4();
const Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0), SC = new THREE.Vector3(1, 1, 1);

/** BASE = T(x,y,z) * Ry(rot) * S(s) */
function base(x, y, z, rot = 0, s = 1) {
  Q.setFromAxisAngle(Y, rot);
  return BASE.compose(V.set(x, y, z), Q, new THREE.Vector3(s, s, s));
}
/** Lokale offset (lx,ly,lz) en eigen rotatie om y binnen BASE. */
function part(b, lx, ly, lz, ry = 0) {
  Q.setFromAxisAngle(Y, ry);
  LOCAL.compose(V.set(lx, ly, lz), Q, ONE);
  return M.multiplyMatrices(b, LOCAL);
}

/** Georiënteerd rechthoekig botsingspolygon (gesloten ring). Lokale z = (sin rot, cos rot). */
function orientedRect(cx, cz, halfW, halfL, rot) {
  const fx = Math.sin(rot), fz = Math.cos(rot), rx = Math.cos(rot), rz = -Math.sin(rot);
  const c = (w, l) => [cx + rx * w + fx * l, cz + rz * w + fz * l];
  const ring = [c(-halfW, -halfL), c(halfW, -halfL), c(halfW, halfL), c(-halfW, halfL)];
  ring.push(ring[0]);
  return ring;
}

function instanced(geometry, material, count, castShadow = true) {
  const m = new THREE.InstancedMesh(geometry, material, Math.max(count, 1));
  m.count = count;
  m.castShadow = castShadow;
  m.frustumCulled = false; // instances liggen over de hele stad
  return m;
}

/** Lage-poly kroon per vorm (x/z-straal 1, y -1..1), vlak geschaduwd, licht gejitterd en donkerder onderin. */
function crownGeometry(shape) {
  let g;
  if (shape === 'lobes') {
    const lobe = (r, x, y, z) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z);
    g = mergeGeometries([lobe(0.7, 0, 0.2, 0), lobe(0.55, 0.5, -0.25, 0.15), lobe(0.6, -0.45, -0.2, -0.2), lobe(0.5, 0.05, -0.15, -0.5), lobe(0.5, 0.1, -0.1, 0.5)]);
  } else g = new THREE.IcosahedronGeometry(1, 1);
  const pos = g.attributes.position;
  const shaped = {
    ovoid: (x, y, z) => { const k = 0.82 + 0.18 * (y + 1) / 2; return [x * k, y, z * k]; },
    vase: (x, y, z) => { const k = 0.5 + 0.5 * Math.pow((y + 1) / 2, 0.6); return [x * k, y, z * k]; },
    dome: (x, y, z) => [x, Math.max(y, -0.45), z],
    slim: (x, y, z) => { const k = 1 - 0.5 * Math.pow((y + 1) / 2, 1.5); return [x * k, y, z * k]; },
  }[shape];
  const amp = shape === 'lobes' ? 0.06 : 0.09;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (shaped) [x, y, z] = shaped(x, y, z);
    const j = 1 + amp * (posHash(x * 7, z * 7, 11 + Math.round(y * 5)) - 0.5) * 2; // zelfde punt → zelfde jitter
    pos.setXYZ(i, x * j, y * j, z * j);
    const shade = 0.78 + 0.27 * Math.min(1, Math.max(0, (y + 1) / 2));
    colors.set([shade, shade, shade], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/** Eén atlas-canvas met alle haltenamen; null zonder DOM (tests). */
function signAtlas(names) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = SIGN_W * SIGN_COLS;
  c.height = SIGN_H * SIGN_ROWS;
  const g = c.getContext('2d');
  names.slice(0, SIGN_COLS * SIGN_ROWS).forEach((name, i) => {
    const x = (i % SIGN_COLS) * SIGN_W, y = Math.floor(i / SIGN_COLS) * SIGN_H;
    g.fillStyle = '#f5c400';
    g.fillRect(x, y, SIGN_W, SIGN_H);
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = 4;
    g.strokeRect(x + 3, y + 3, SIGN_W - 6, SIGN_H - 6);
    g.fillStyle = '#1b1b1b';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 30;
    g.font = `bold ${size}px sans-serif`;
    while (g.measureText(name).width > SIGN_W - 20 && size > 12) g.font = `bold ${--size}px sans-serif`;
    g.fillText(name, x + SIGN_W / 2, y + SIGN_H / 2 + 2);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Straatobjecten uit city.props, alles als InstancedMesh (10 draw calls + 1 per boomsoort + 1 stammen).
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], counts: Record<string, number>}}
 */
export function buildProps(city) {
  let lampMaterial = null, lampControl = null, posterAtlas = null;
  const group = new THREE.Group();
  group.name = 'props';
  const collisionPolygons = [];
  const props = city.props ?? [];
  const by = (kind) => props.filter((p) => p.kind === kind);
  const trees = by('tree'), bikes = by('bikes'), lamps = by('lamp'), stops = by('busstop');

  // Bomen: opgeschoond (geen bomen op rijbaan/in gebouw/water, geen dubbelen), 6 soorten. Eén stam-mesh voor alle bomen
  // (kleur per instance) + één kroon-mesh per soort die voorkomt: hoogstens 7 draw calls.
  const treeStats = { raw: trees.length, removed: { building: 0, water: 0, road: 0, duplicate: 0 }, types: {} };
  const { kept: keptTrees, removed } = filterTrees(trees, city);
  treeStats.removed = removed;
  if (keptTrees.length) {
    const gap = nearestSpacing(keptTrees);
    const variants = keptTrees.map((t, i) => treeVariant(t, gap[i]));
    const trunk = instanced(new THREE.CylinderGeometry(0.7, 1, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), keptTrees.length);
    const crownMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true, vertexColors: true });
    const byType = new Map(TREE_TYPE_NAMES.map((n) => [n, []]));
    const col = new THREE.Color();
    keptTrees.forEach((t, i) => {
      const v = variants[i], ty = TREE_TYPES[v.type];
      const trunkTop = v.height * ty.trunkFrac, span = v.height - trunkTop;
      const trunkH = trunkTop + span * 0.3, tr = ty.trunkR * (0.85 + 0.3 * posHash(t.x, t.z, 6));
      Q.setFromAxisAngle(Y, v.rot);
      trunk.setMatrixAt(i, M.compose(V.set(t.x, 0, t.z), Q, SC.set(tr, trunkH, tr)));
      trunk.setColorAt(i, col.set(ty.bark).multiplyScalar(0.85 + 0.3 * posHash(t.x, t.z, 7)));
      byType.get(v.type).push({ t, v, ty, span, trunkTop, i });
      collisionPolygons.push([[t.x - 0.4, t.z - 0.4], [t.x + 0.4, t.z - 0.4], [t.x + 0.4, t.z + 0.4], [t.x - 0.4, t.z + 0.4], [t.x - 0.4, t.z - 0.4]]);
    });
    group.add(trunk);
    for (const [name, list] of byType) {
      treeStats.types[name] = list.length;
      if (!list.length) continue;
      const crown = instanced(crownGeometry(TREE_TYPES[name].shape), crownMat, list.length);
      list.forEach(({ t, v, ty, span, trunkTop }, k) => {
        const r = ty.crownR * v.crownScale;
        Q.setFromAxisAngle(Y, v.rot);
        crown.setMatrixAt(k, M.compose(V.set(t.x, trunkTop + span / 2, t.z), Q, SC.set(r, span / 2, r)));
        crown.setColorAt(k, col.set(ty.leaf[v.tone]).multiplyScalar(0.92 + 0.16 * posHash(t.x, t.z, 8)));
      });
      crown.name = `boom-${name}`;
      group.add(crown);
    }
    trunk.name = 'boom-stam';
  }

  // Fietsenrekken: n = ceil(capacity/2) fietsen in een rij langs rot; fietsen staan dwars erop.
  const racks = bikes.map((b) => ({ b, n: Math.min(MAX_BIKES_PER_RACK, Math.ceil((b.capacity ?? 10) / 2)) }));
  const nBikes = racks.reduce((a, r) => a + r.n, 0);
  if (nBikes) {
    const frames = instanced(new THREE.BoxGeometry(0.05, 0.5, 1.7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.3 }), nBikes);
    const wheels = instanced(new THREE.TorusGeometry(0.33, 0.03, 6, 12).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.8 }), nBikes * 2);
    const col = new THREE.Color();
    let k = 0;
    racks.forEach(({ b, n }) => {
      const rot = b.rot ?? 0;
      const rb = base(b.x, 0, b.z, rot); // lokale z = rijrichting, x = dwars
      for (let j = 0; j < n; j++) {
        const along = (j - (n - 1) / 2) * BIKE_SPACING;
        const bikeBase = new THREE.Matrix4().multiplyMatrices(rb, new THREE.Matrix4().makeTranslation(0, 0, along));
        // fiets dwars op de rij: extra 90° om y
        const bb = new THREE.Matrix4().multiplyMatrices(bikeBase, new THREE.Matrix4().makeRotationY(Math.PI / 2));
        frames.setMatrixAt(k, part(bb, 0, 0.55, 0));
        frames.setColorAt(k, col.set(BIKE_COLOURS[(k * 5 + Math.floor(Math.abs(b.x))) % 6]));
        wheels.setMatrixAt(2 * k, part(bb, 0, 0.36, -0.6));
        wheels.setMatrixAt(2 * k + 1, part(bb, 0, 0.36, 0.6));
        k++;
      }
    });
    group.add(frames, wheels);
  }

  // Lantaarns: paal + warmwitte kop op 6 m.
  if (lamps.length) {
    const pole = instanced(new THREE.CylinderGeometry(0.06, 0.08, 6, 6), new THREE.MeshStandardMaterial({ color: '#3a3d40', roughness: 0.7, metalness: 0.4 }), lamps.length);
    const head = instanced(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffe7b0', emissiveIntensity: 0.6 }), lamps.length, false);
    lampMaterial = head.material;
    // emissive volgt de instancekleur (rood-kanaal): omgereden lamp = licht uit
    lampMaterial.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.r;');
    };
    const white = new THREE.Color('#ffffff'), dead = new THREE.Color('#3a3a3a');
    const breakables = createBreakables(lamps.length);
    const place = (i, angle = 0, dir = null) => {
      const l = lamps[i];
      if (!angle) { pole.setMatrixAt(i, M.makeTranslation(l.x, 3, l.z)); head.setMatrixAt(i, M.makeTranslation(l.x, 6, l.z)); return; }
      // kantelen om de voet: as = Y × richting
      Q.setFromAxisAngle(V.set(dir.z, 0, -dir.x), angle);
      const b = BASE.compose(new THREE.Vector3(l.x, 0, l.z), Q, ONE);
      pole.setMatrixAt(i, part(b, 0, 3, 0));
      head.setMatrixAt(i, part(b, 0, 6, 0));
    };
    lamps.forEach((l, i) => {
      place(i);
      head.setColorAt(i, white);
      const poly = [[l.x - 0.2, l.z - 0.2], [l.x + 0.2, l.z - 0.2], [l.x + 0.2, l.z + 0.2], [l.x - 0.2, l.z + 0.2], [l.x - 0.2, l.z - 0.2]];
      poly.breakable = true; poly.lampIndex = i;
      collisionPolygons.push(poly);
    });
    lampControl = {
      /** Paal i laten omvallen in richting (dx,dz); false als hij al lag. */
      breakLamp(i, dx, dz) {
        if (!breakables.breakAt(i, dx, dz)) return false;
        head.setColorAt(i, dead); head.instanceColor.needsUpdate = true;
        return true;
      },
      /** Per frame: animeer vallende palen. */
      update(dt) {
        const ch = breakables.update(dt);
        if (!ch.length) return;
        for (const i of ch) place(i, breakables.angle(i), breakables.dir(i));
        pole.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true;
      },
      /** Alle palen weer rechtop (respawn/herladen van de wereld). */
      reset() {
        breakables.reset();
        lamps.forEach((l, i) => { place(i); head.setColorAt(i, white); });
        for (const p of collisionPolygons) if (p.breakable) p.broken = false;
        pole.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true; head.instanceColor.needsUpdate = true;
      },
      isBroken: (i) => breakables.isBroken(i),
    };
    group.add(pole, head);
  }

  // Bushaltes: abri naar referentiefoto (src/abri.js): frame, glas, posters (atlas) en naamborden.
  // (Geen statische bus meer: echte bussen rijden in het verkeer, bus-mesh.js.)
  if (stops.length) {
    const index = createRoadIndex(city.roads ?? []);
    const frame = instanced(abriFrameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.55 }), stops.length);
    const glass = instanced(abriGlassGeometry(), new THREE.MeshStandardMaterial({ color: '#d6eaee', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }), stops.length, false);
    frame.name = 'abri-frame'; glass.name = 'abri-glas';
    glass.renderOrder = 1;
    // open kant naar de busroute (gescheiden rijbanen: de dichtstbijzijnde wegas is vaak de verkeerde), anders naar de weg
    const busIndex = createRoadIndex((city.busRoutes ?? []).map((r) => ({ name: 'bus', points: r.points })));
    const segs = stops.map((s) => nearestRoadSegment(busIndex, s.x, s.z, 20) ?? nearestRoadSegment(index, s.x, s.z, 30));
    const atlas = signAtlas(stops.map((s) => s.name));
    posterAtlas = createPosterAtlas();
    const signGeos = [], posterGeos = [], posterQuads = [];
    let vtx = 0;
    stops.forEach((s, i) => {
      const rot = s.rot ?? 0;
      const seg = segs[i];
      // abri een halve meter weg van de weg, open voorkant (+z lokaal) naar de weg
      let tx = 0, tz = 0;
      if (seg && seg.dist > 0.01) { tx = (seg.point[0] - s.x) / seg.dist; tz = (seg.point[1] - s.z) / seg.dist; }
      const ax = s.x - tx * 0.7, az = s.z - tz * 0.7;
      const face = tx || tz ? Math.atan2(tx, tz) : rot + Math.PI / 2;
      const b = base(ax, surfaceY(ax, az), az, face).clone();
      frame.setMatrixAt(i, b);
      glass.setMatrixAt(i, b);
      const fx = ABRI_FOOTPRINT.cx;
      collisionPolygons.push(orientedRect(ax + Math.cos(face) * fx, az - Math.sin(face) * fx, ABRI_FOOTPRINT.halfW, ABRI_FOOTPRINT.halfL, face));
      for (const q of abriPosterQuads()) {
        q.geo.applyMatrix4(b);
        posterQuads.push({ abri: i, slot: q.slot, start: vtx, uv0: Array.from(q.geo.attributes.uv.array) });
        vtx += q.geo.attributes.position.count;
        posterGeos.push(q.geo);
      }
      // naambord bovenaan de haltepaal (atlas), twee leesbare kanten dwars op de weg
      const col = i % SIGN_COLS, row = Math.floor(i / SIGN_COLS);
      if (row < SIGN_ROWS) {
        const u0 = col / SIGN_COLS, u1 = (col + 1) / SIGN_COLS, v1 = 1 - row / SIGN_ROWS, v0 = 1 - (row + 1) / SIGN_ROWS;
        for (const g of abriSignQuads()) {
          const uv = g.attributes.uv;
          for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) ? u1 : u0, uv.getY(q) ? v1 : v0);
          signGeos.push(g.applyMatrix4(b));
        }
      }
    });
    group.add(frame, glass);
    const posters = new THREE.Mesh(mergeGeometries(posterGeos), posterAtlas.material);
    posters.name = 'abri-posters';
    posters.frustumCulled = false;
    posterAtlas.setTargets({ ids: stops.map(stopId), geo: posters.geometry, quads: posterQuads });
    group.add(posters);
    if (signGeos.length) {
      const signs = new THREE.Mesh(mergeGeometries(signGeos), new THREE.MeshStandardMaterial({ map: atlas ?? null, color: atlas ? '#ffffff' : '#f5c400', roughness: 0.6 }));
      signs.name = 'abri-borden';
      signs.frustumCulled = false;
      group.add(signs);
    }
  }

  return {
    group,
    collisionPolygons,
    lamps: lampControl,
    lampMaterial, // voor dag/nacht: emissive aan bij nacht
    abriPosterMaterial: posterAtlas?.material ?? null, // reclamevitrines lichten 's nachts op
    treeStats,
    counts: { tree: keptTrees.length, bikes: bikes.length, bicycles: nBikes, lamp: lamps.length, busstop: stops.length },
  };
}
