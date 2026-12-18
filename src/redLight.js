import * as THREE from 'three';
import { createFallGroup, createVertexTilt } from './lib/breakable.js';
import { MASS } from './lib/softHit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundY as surfaceY } from './lib/surface.js';
import { layerMaterial } from './layers.js';
import { streetEdge } from './lib/streetEdge.js';
import { decodeFc } from './lib/facadeClass.js';
import { getPeople } from './people.js';
import { pickLook, partBit, WINDOW_CELLS, cellPalette, hexToLinear } from './lib/people.js';
import {
  WIN, redLightIndex, densityOf, planWindows, isOpen, hasWoman, glowLevel, pavementGlow, ROOM_COLORS, CURTAIN_COLORS,
  SHOP_NAMES, SHOP_COLORS, pickShops, doorPositionOnEdge, walkPaths, makeWalker, stepWalker, walkerCount, loiterCount, h01, emberLevel, emberPulse, smokePuff,
} from './lib/redLight.js';

/**
 * Rosse buurt Nieuwstad: raamvitrines met rood/paars licht (tl-buis, gordijn dicht of open met een vrouwfiguur in
 * bodywear-kleuren), drie generieke sekswinkel-gevels met neonbord, geparkeerde scooters en fietsen, een rode gloed op de
 * stoep, slenterende kijkers en wat figuren in portieken. Alles bij elkaar +4 draw calls:
 *   solide (vitrinekaders, scooters, fietsen; Standard + vertexkleur), licht (kamers, tl, neon, borden; Basic + atlas),
 *   gordijnen (InstancedMesh), stoepgloed (additief). Figuren lopen via de gedeelde VAT-renderer (geen eigen calls).
 * Koppelvlak: update(night 0..1) schakelt open/dicht en lichtsterkte, step(dt) laat de kijkers lopen.
 * Niet expliciet: geen naakt, geen handelingen, alleen volwassen figuren.
 */

const ATLAS_W = 512, ATLAS_H = 256, SW = 16, SIGN_Y = 64, SIGN_H = 64;
const SWATCH = { room: 0, tube: 3, side: 4, display: 6, lamp: 7, neonBlue: 8, neonRed: 9, purple: 10 };
const SIDE_DIM = 0.55;
const FRAME = '#2b2428', STEP = '#4a4046';
const SCOOTER_COLORS = ['#1c1c20', '#b8c0c8', '#c0392b', '#2c5c8a', '#e8d9a0'];
const BIKE_COLORS = ['#1b1b1b', '#2c4a7a', '#7a1f1f', '#d8d8d0', '#2f5e3a', '#6a6a6a'];
const WALKERS = 16, LOITERERS = 5;

function makeAtlas() {
  const c = document.createElement('canvas');
  c.width = ATLAS_W; c.height = ATLAS_H;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, ATLAS_W, ATLAS_H);
  const sw = [...ROOM_COLORS, '#ffd8f4', '#8a1830', '#ffffff', '#ff78c4', '#ff3a3a', '#58a8ff', '#ff1c28', '#9a3cff'];
  // 0..2 kamerkleuren, 3 tl-buis, 4 zijwand, 6 etalage, 7 deurlamp, 8 blauw, 9 rood, 10 paars
  sw.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * SW, 0, SW, SW); });
  SHOP_NAMES.forEach((name, i) => {
    const y = SIGN_Y + i * SIGN_H, col = SHOP_COLORS[i];
    g.fillStyle = '#14081a'; g.fillRect(0, y, ATLAS_W, SIGN_H);
    g.strokeStyle = col; g.lineWidth = 4; g.shadowColor = col; g.shadowBlur = 8;
    g.strokeRect(6, y + 6, ATLAS_W - 12, SIGN_H - 12);
    let px = 40; g.font = `900 ${px}px "Arial Black", Impact, sans-serif`;
    while (g.measureText(name).width > ATLAS_W - 50 && px > 14) { px -= 2; g.font = `900 ${px}px "Arial Black", Impact, sans-serif`; }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 14;
    g.fillText(name, ATLAS_W / 2, y + SIGN_H / 2 + 2);
    g.shadowBlur = 0;
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const swUv = (k) => [((k % 32) * SW + SW / 2) / ATLAS_W, 1 - (Math.floor(k / 32) * SW + SW / 2) / ATLAS_H];

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Lokale frame van een gevelzijde: x langs de gevel, y omhoog, z naar buiten; oorsprong (x0, y0, z0). */
function frameMatrix(u, n, x0, y0, z0) {
  const right = u[0] * n[1] - u[1] * n[0] >= 0; // basis moet rechtshandig blijven (zie facades.js place)
  const ux = right ? u : [-u[0], -u[1]];
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(ux[0], 0, ux[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], 0, n[1])).setPosition(x0, y0, z0);
}

const tmpC = new THREE.Color();
function solid(geo, hex, m) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  tmpC.set(hex);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) { col[i] = tmpC.r; col[i + 1] = tmpC.g; col[i + 2] = tmpC.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.applyMatrix4(m);
  return g;
}
function lit(geo, sw, m, shade = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  if (sw != null) {
    const [u, v] = swUv(sw), uv = new Float32Array(g.attributes.position.count * 2);
    for (let i = 0; i < uv.length; i += 2) { uv[i] = u; uv[i + 1] = v; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  g.applyMatrix4(m);
  return g;
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r, len, x, y, z) => new THREE.CylinderGeometry(r, r, len, 10).rotateZ(Math.PI / 2).translate(x, y, z); // as langs lokale x

function scooter(m, color) {
  const g = [];
  g.push(solid(cyl(0.17, 0.1, 0, 0.17, -0.55), '#111', m), solid(cyl(0.17, 0.1, 0, 0.17, 0.55), '#111', m));
  g.push(solid(box(0.3, 0.26, 0.85, 0, 0.38, -0.12), color, m), solid(box(0.26, 0.07, 0.5, 0, 0.55, -0.2), '#151515', m));
  g.push(solid(box(0.34, 0.55, 0.07, 0, 0.5, 0.36), color, m), solid(box(0.56, 0.04, 0.05, 0, 0.98, 0.42), '#222', m));
  g.push(solid(box(0.05, 0.5, 0.05, 0, 0.72, 0.42), '#222', m), solid(box(0.18, 0.03, 0.22, 0, 0.2, 0.0), '#2a2a2a', m));
  return g;
}
function bike(m, color) {
  const g = [];
  g.push(solid(cyl(0.33, 0.04, 0, 0.33, -0.55), '#151515', m), solid(cyl(0.33, 0.04, 0, 0.33, 0.55), '#151515', m));
  g.push(solid(box(0.04, 0.05, 1.05, 0, 0.58, 0), color, m), solid(box(0.04, 0.5, 0.04, 0, 0.62, -0.3), color, m));
  g.push(solid(box(0.04, 0.6, 0.04, 0, 0.62, 0.48), color, m), solid(box(0.1, 0.04, 0.22, 0, 0.9, -0.35), '#151515', m));
  g.push(solid(box(0.5, 0.04, 0.04, 0, 1.02, 0.5), '#222', m), solid(box(0.34, 0.05, 0.28, 0, 0.72, -0.78), '#222', m));
  return g;
}

export function createRedLight(city, positions = null) {
  const group = new THREE.Group();
  group.name = 'rosse-buurt';
  const { index, list } = redLightIndex(city.roads ?? []);
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('redlight') === '0') return { group, stats: {}, windows: [], collisionPolygons: [], update() {}, step() {} }; // dev: meting zonder
  const stats = { windows: 0, women: 0, shops: 0, scooters: 0, bikes: 0, walkers: 0, loiterers: 0, buildings: 0 };
  if (!list.length) return { group, stats, windows: [], collisionPolygons: [], update() {}, step() {} };

  // --- gevels kiezen en ramen plannen ---
  const edges = []; // {b, e, street, wins, shop}
  for (const b of city.buildings) {
    if (b.landmark || !b.footprint || b.footprint.length < 4 || (b.height ?? 9) < 3.5) continue;
    const e = streetEdge(b.footprint, index, WIN.maxDist);
    if (!e) continue;
    const road = list.reduce((best, r) => { // straat bij deze zijde
      for (let i = 0; i < r.points.length - 1; i++) {
        const [ax, az] = r.points[i], [bx, bz] = r.points[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((e.mid[0] - ax) * dx + (e.mid[1] - az) * dz) / l2));
        const d = Math.hypot(e.mid[0] - ax - t * dx, e.mid[1] - az - t * dz);
        if (d < best.d) best = { d, r };
      }
      return best;
    }, { d: Infinity, r: null }).r;
    if (!road) continue;
    edges.push({ b, e, street: road.name, density: densityOf(road.name) });
  }
  const shops = pickShops(edges.map((x) => ({ id: x.b.id, x: x.e.mid[0], z: x.e.mid[1], length: x.e.length, street: x.street })));
  const shopIds = new Map(shops.map((s, i) => [s.id, i]));
  for (const x of edges) {
    x.shop = shopIds.has(x.b.id) ? shopIds.get(x.b.id) : -1;
    // echte voordeur van de gevelgenerator (zelfde muurvlak/indeling); zonder bouwdata de oude schatting
    const doorAt = doorPositionOnEdge(x.b, x.e, positions) ?? (decodeFc(x.b.fc) ? null : x.e.length / 3);
    x.doorAt = doorAt;
    x.wins = x.shop >= 0 ? [] : planWindows(x.e.length, x.b.id, { density: x.density, doorAt });
  }
  stats.buildings = edges.filter((x) => x.wins.length).length;

  // --- meshes ---
  const solidGeos = [], litGeos = [], glowGeos = [];
  const shopList = [];
  const shopRects = []; // {e, t0, t1}: etalagestukken langs e.u (botsing)
  const parkRects = []; // {px, pz, e, len, wid}: scooters en fietsen (botsing)
  const windows = []; // {win, x, z, y0, n, u, heading, curtainIdx, womanIdx}
  const addLit = (g) => litGeos.push(g);
  for (const x of edges) {
    const { e } = x;
    if (x.shop >= 0) { // sekswinkel: neonbord, etalage, deurlamp
      const si = x.shop, len = e.length, cx = e.a[0] + e.u[0] * len * 0.5, cz = e.a[1] + e.u[1] * len * 0.5, y0 = surfaceY(cx, cz);
      const m = frameMatrix(e.u, e.n, cx + e.n[0] * 0.06, y0, cz + e.n[1] * 0.06);
      const sw = Math.min(len - 0.6, 5.0), sh = sw / 8;
      const back = box(sw + 0.1, sh + 0.1, 0.1, 0, 3.0, 0.05); solidGeos.push(solid(back, '#14081a', m));
      const plane = new THREE.PlaneGeometry(sw, sh).translate(0, 3.0, 0.115);
      const pos = plane.attributes.uv, v0 = 1 - (SIGN_Y + (si + 1) * SIGN_H) / ATLAS_H, v1 = 1 - (SIGN_Y + si * SIGN_H) / ATLAS_H;
      for (let i = 0; i < pos.count; i++) pos.setXY(i, pos.getX(i), pos.getY(i) * (v1 - v0) + v0);
      addLit(lit(plane, null, m));
      addLit(lit(box(sw + 0.2, 0.05, 0.05, 0, 3.0 + sh / 2 + 0.1, 0.1), SWATCH.neonRed + (si % 2) * 0, m));
      addLit(lit(box(sw + 0.2, 0.05, 0.05, 0, 3.0 - sh / 2 - 0.1, 0.1), SWATCH.neonBlue, m));
      // deur op de echte positie van de gevelgenerator (doorAt = afstand vanaf e.a); etalage aan de ruimere kant ernaast
      const flip = e.u[0] * e.n[1] - e.u[1] * e.n[0] >= 0 ? 1 : -1; // frameMatrix draait de x-as om als de basis anders niet rechtshandig is
      const doorT = Math.min(len - 0.6, Math.max(0.6, x.doorAt ?? len * 0.8));
      const doorL = flip * (doorT - len / 2); // lokale x van de deur
      const spaceA = doorT - 0.65, spaceB = len - doorT - 0.65; // vrije ruimte langs e.u links/rechts van de deur
      const dispT = spaceA >= spaceB ? doorT - 0.65 - spaceA / 2 : doorT + 0.65 + spaceB / 2, dispSpace = Math.max(spaceA, spaceB);
      const dw = Math.min(Math.max(1.2, len * 0.45), dispSpace - 0.1), dispL = flip * (dispT - len / 2);
      if (dw >= 0.8) {
        addLit(lit(new THREE.PlaneGeometry(dw, 1.5).translate(dispL, 1.55, 0.02), SWATCH.display, m));
        solidGeos.push(solid(box(dw + 0.15, 0.1, 0.1, dispL, 0.75, 0.06), FRAME, m), solid(box(dw + 0.15, 0.1, 0.1, dispL, 2.35, 0.06), FRAME, m));
        shopRects.push({ e, t0: dispT - dw / 2 - 0.1, t1: dispT + dw / 2 + 0.1 }); // etalage botst
      }
      addLit(lit(box(0.16, 0.16, 0.1, doorL, 2.3, 0.08), SWATCH.lamp, m)); // rode lamp boven de deur
      addLit(lit(new THREE.PlaneGeometry(0.9, 2.1).translate(doorL, 1.05, 0.02), SWATCH.purple, m)); // deur
      glowGeos.push(glowQuad(cx, cz, e.n, e.u, 3.4, 3.0, 1.5));
      stats.shops++; shopList.push({ x: cx, z: cz, nx: e.n[0], nz: e.n[1], name: SHOP_NAMES[si] });
      continue;
    }
    if (!x.wins.length) continue;
    const spanA = x.wins[0].t - WIN.w / 2 - 0.1, spanB = x.wins.at(-1).t + WIN.w / 2 + 0.1;
    for (const win of x.wins) {
      const wx = e.a[0] + e.u[0] * win.t, wz = e.a[1] + e.u[1] * win.t, y0 = surfaceY(wx, wz);
      const m = frameMatrix(e.u, e.n, wx + e.n[0] * 0.05, y0, wz + e.n[1] * 0.05);
      const w = win.w, d = WIN.depth, H = WIN.top - WIN.floor;
      // kader: verhoogde vloer, dorpel, bovenbalk, zijstijlen
      solidGeos.push(solid(box(w + 0.3, WIN.floor, d, 0, WIN.floor / 2, d / 2), STEP, m));
      solidGeos.push(solid(box(w + 0.3, 0.14, d, 0, WIN.top + 0.07, d / 2), FRAME, m));
      solidGeos.push(solid(box(0.1, H, d, -w / 2 - 0.05, WIN.floor + H / 2, d / 2), FRAME, m));
      solidGeos.push(solid(box(0.1, H, d, w / 2 + 0.05, WIN.floor + H / 2, d / 2), FRAME, m));
      // kamer: achterwand, zijwanden (dimmer), plafond; tl-buis voor onder de bovenbalk
      const room = win.room;
      addLit(lit(new THREE.PlaneGeometry(w, H).translate(0, WIN.floor + H / 2, 0.02), room, m));
      addLit(lit(new THREE.PlaneGeometry(d, H).rotateY(Math.PI / 2).translate(-w / 2 + 0.01, WIN.floor + H / 2, d / 2), SWATCH.side, m));
      addLit(lit(new THREE.PlaneGeometry(d, H).rotateY(-Math.PI / 2).translate(w / 2 - 0.01, WIN.floor + H / 2, d / 2), SWATCH.side, m));
      addLit(lit(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(0, WIN.top - 0.01, d / 2), room, m));
      addLit(lit(box(w - 0.1, 0.05, 0.05, 0, WIN.top - 0.08, d - 0.08), SWATCH.tube, m));
      const gx = wx + e.n[0] * 0.05, gz = wz + e.n[1] * 0.05;
      glowGeos.push(glowQuad(gx, gz, e.n, e.u, 2.1, 2.4, 1.2));
      const rec = { win, x: wx, z: wz, y0, n: e.n, u: e.u, m, curtain: -1, woman: -1, edge: x };
      windows.push(rec);
      stats.windows++;
    }
    // rode neonlijn over het hele raamstuk
    const mid = (spanA + spanB) / 2, len = spanB - spanA;
    const cx = e.a[0] + e.u[0] * mid, cz = e.a[1] + e.u[1] * mid;
    addLit(lit(box(len, 0.045, 0.045, 0, WIN.top + 0.28, 0.1), SWATCH.neonRed, frameMatrix(e.u, e.n, cx + e.n[0] * 0.05, surfaceY(cx, cz), cz + e.n[1] * 0.05)));
  }

  // Botsing: elke vitrine (kader + uitbouw, 0,5 m diep) is een rechthoek op de stoep; gesloten ring in wereldcoördinaten
  const collisionPolygons = windows.map((r) => {
    const hw = r.win.w / 2 + 0.15, x0 = r.x + r.n[0] * 0.05, z0 = r.z + r.n[1] * 0.05, d = WIN.depth;
    const c = (s, o) => [x0 + r.u[0] * s * hw + r.n[0] * o, z0 + r.u[1] * s * hw + r.n[1] * o];
    const ring = [c(-1, 0), c(1, 0), c(1, d), c(-1, d)];
    ring.push(ring[0]);
    return ring;
  });

  // --- scooters en fietsen tegen de gevel (bij hoeken waar geen raam komt) ---
  const parkSpots = [];
  for (const x of edges) {
    const { e } = x;
    if (x.shop >= 0) continue;
    for (const end of [0]) { // alleen aan het begin van de zijde; portiekfiguren staan aan het eind
      const r = h01(`park:${x.b.id}:${end}`);
      const free = !x.wins.length || (end === 0 ? x.wins[0].t > 1.9 : e.length - x.wins.at(-1).t > 1.9);
      if (r < 0.55 && free && e.length > 3 && parkSpots.length < 60) parkSpots.push({ e, end, id: `${x.b.id}:${end}`, r });
    }
  }
  const parkable = parkSpots.sort((a, b) => a.r - b.r);
  let sc = 0, bk = 0;
  for (const s of parkable) {
    const isScooter = h01(`kind:${s.id}`) < 0.5;
    if (isScooter ? sc >= 10 : bk >= 9) continue;
    const t = s.end === 0 ? 0.55 : s.e.length - 0.55, px = s.e.a[0] + s.e.u[0] * t, pz = s.e.a[1] + s.e.u[1] * t;
    const m = frameMatrix(s.e.u, s.e.n, px + s.e.n[0] * 0.95, surfaceY(px, pz), pz + s.e.n[1] * 0.95);
    // lokale z loopt van de gevel af: de voorkant wijst de straat in
    const list2 = isScooter ? scooter(m, SCOOTER_COLORS[Math.floor(h01(`sc:${s.id}`) * SCOOTER_COLORS.length)]) : bike(m, BIKE_COLORS[Math.floor(h01(`bk:${s.id}`) * BIKE_COLORS.length)]);
    parkRects.push({ k0: solidGeos.length, kn: list2.length, scooter: isScooter, base: [px + s.e.n[0] * 0.95, surfaceY(px, pz), pz + s.e.n[1] * 0.95] });
    solidGeos.push(...list2);
    Object.assign(parkRects[parkRects.length - 1], { px: px + s.e.n[0] * 0.95, pz: pz + s.e.n[1] * 0.95, e: s.e, len: isScooter ? 1.3 : 1.7, wid: isScooter ? 0.55 : 0.5 });
    if (isScooter) sc++; else bk++;
  }
  stats.scooters = sc; stats.bikes = bk;
  const parkPolys = [];
  for (const r of parkRects) { // rechthoek met lengte langs de gevelnormaal (scooter/fiets staat haaks op de gevel)
    const { e } = r, hl = r.len / 2, hw = r.wid / 2, c = (a, b) => [r.px + e.u[0] * a + e.n[0] * b, r.pz + e.u[1] * a + e.n[1] * b];
    const ring = [c(-hw, -hl), c(hw, -hl), c(hw, hl), c(-hw, hl)]; ring.push([...ring[0]]);
    collisionPolygons.push(ring);
    parkPolys.push(ring);
  }
  for (const r of shopRects) { // etalage + kader staan 0,15 m voor de gevel
    const o = (t, d) => [r.e.a[0] + r.e.u[0] * t + r.e.n[0] * d, r.e.a[1] + r.e.u[1] * t + r.e.n[1] * d];
    const ring = [o(r.t0, 0), o(r.t1, 0), o(r.t1, 0.2), o(r.t0, 0.2)]; ring.push([...ring[0]]);
    collisionPolygons.push(ring);
  }

  // --- materialen en meshes ---
  const atlas = makeAtlas();
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 });
  const litMat = new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide });
  const solidStart = []; { let v = 0; for (const g of solidGeos) { solidStart.push(v); v += g.attributes.position.count; } solidStart.push(v); }
  let fall = null;
  if (solidGeos.length) {
    const m = new THREE.Mesh(mergeGeometries(solidGeos), solidMat); m.name = 'rosse-buurt-kaders'; m.castShadow = false; m.receiveShadow = false; /* receiveShadow kost met VSM een extra teken-call */ group.add(m);
    // omrijden (lib/softHit.js): geparkeerde scooters en fietsen vallen om (hoekpunten kantelen om de voet)
    if (parkRects.length) {
      const pos = m.geometry.attributes.position, tilt = createVertexTilt(pos.array);
      parkRects.forEach((r, i) => tilt.add(i, solidStart[r.k0], solidStart[r.k0 + r.kn] - solidStart[r.k0], r.base));
      fall = createFallGroup(parkRects.length, { polys: parkPolys, place: (i, angle = 0, dir = null) => { if (angle) tilt.apply(i, angle, dir); else tilt.restore(i); },
        touch: () => { pos.needsUpdate = true; } });
      parkPolys.forEach((p, i) => { p.mass = parkRects[i].scooter ? MASS.scooter : MASS.fiets; });
    }
  }
  if (litGeos.length) { const m = new THREE.Mesh(mergeGeometries(litGeos), litMat); m.name = 'rosse-buurt-licht'; m.frustumCulled = true; group.add(m); }
  for (const g of [...solidGeos, ...litGeos]) g.dispose?.();

  // gordijnen: InstancedMesh (verschijnt/verdwijnt met openFraction)
  const curtainGeo = new THREE.PlaneGeometry(WIN.w - 0.02, WIN.top - WIN.floor - 0.02);
  const curtains = new THREE.InstancedMesh(curtainGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), Math.max(1, windows.length));
  curtains.name = 'rosse-buurt-gordijnen';
  curtains.frustumCulled = false; // omhullende bol wordt niet ververst bij schalen van instances
  const M0 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), cm = new THREE.Matrix4();
  windows.forEach((r, i) => {
    r.curtain = i;
    cm.makeTranslation(0, WIN.floor + (WIN.top - WIN.floor) / 2, WIN.depth - 0.03);
    M0.multiplyMatrices(r.m, cm);
    r.curtainMatrix = M0.clone();
    curtains.setColorAt(i, tmpC.set(CURTAIN_COLORS[r.win.curtain]));
    curtains.setMatrixAt(i, r.curtainMatrix);
  });
  curtains.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (windows.length) group.add(curtains);

  // stoepgloed
  let glow = null;
  if (glowGeos.length) {
    glow = new THREE.Mesh(mergeGeometries(glowGeos), layerMaterial(new THREE.MeshBasicMaterial({
      map: glowTexture(), color: '#ff2a48', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
    }), 'MARKING', 3));
    glow.name = 'rosse-buurt-gloed';
    glow.frustumCulled = true; glow.renderOrder = 2; glow.visible = false;
    group.add(glow);
  }

  // --- figuren ---
  const people = getPeople();
  const women = [];
  windows.forEach((r, i) => {
    const wx = r.x + r.n[0] * 0.3, wz = r.z + r.n[1] * 0.3, k = h01(`woman:${r.edge.b.id}:${i}`);
    const look = pickLook(1000 + i, { female: true });
    const cell = WINDOW_CELLS[Math.floor(k * WINDOW_CELLS.length) % WINDOW_CELLS.length], hairStyle = h01(`hair:${i}`);
    const lookF = {
      ...look, cell, mask: hairStyle < 0.55 ? partBit('longhair') : partBit('bun'), clip: 'walk', stoop: 0, headScale: 1, pace: 1,
      scale: 0.98 + 0.07 * h01(`sc:${i}`), hairRGB: hexToLinear(cellPalette(cell).hair),
    };
    const a = { id: i, x: wx, z: wz, prevX: wx, prevZ: wz, heading: Math.atan2(r.n[0], -r.n[1]), prevHeading: Math.atan2(r.n[0], -r.n[1]), speed: 0, gy: r.y0 + WIN.floor, hidden: true, look: lookF };
    r.woman = women.length; women.push(a);
  });
  stats.women = windows.filter((r) => r.win.staffed < 0.7).length;
  if (women.length) people.addSource({ list: women, kind: 'ped', idBase: 1000 });

  const paths = walkPaths(city.roads ?? []);
  const walkers = paths.length ? Array.from({ length: WALKERS }, (_, i) => makeWalker(i, paths)) : [];
  walkers.forEach((w, i) => { stepWalker(w, paths, 0); stepWalker(w, paths, 0); w.look = pickLook(2000 + i, { female: false }); w.hidden = false; });
  if (walkers.length) people.addSource({ list: walkers, kind: 'ped', idBase: 2000 });
  stats.walkers = walkers.length;

  // portiekfiguren (staan stil, 's avonds): tegen de gevel bij een hoek, kijken de straat in
  const loiterers = [];
  for (const x of edges) {
    if (loiterers.length >= LOITERERS) break;
    if (h01(`loit:${x.b.id}`) > 0.2 || x.e.length < 4) continue;
    const t = x.e.length - 0.45, px = x.e.a[0] + x.e.u[0] * t + x.e.n[0] * 0.75, pz = x.e.a[1] + x.e.u[1] * t + x.e.n[1] * 0.75;
    const h = Math.atan2(x.e.n[0], -x.e.n[1]) + (h01(`lh:${x.b.id}`) - 0.5) * 1.2;
    loiterers.push({ id: loiterers.length, x: px, z: pz, prevX: px, prevZ: pz, heading: h, prevHeading: h, speed: 0, hidden: true, look: pickLook(3000 + loiterers.length, { female: false }) });
  }
  if (loiterers.length) people.addSource({ list: loiterers, kind: 'ped', idBase: 3000 });
  stats.loiterers = loiterers.length;

  // sigaretten: gloeiend puntje (additief, 's nachts) en een rookwolkje af en toe; twee Points-objecten voor alle figuren
  const nL = loiterers.length, SMOKE_PER = 2;
  const cig = loiterers.map((w) => {
    const fx = Math.sin(w.heading), fz = -Math.cos(w.heading);
    const x = w.x + fx * 0.28 - fz * 0.16, z = w.z + fz * 0.28 + fx * 0.16;
    return { x, y: surfaceY(w.x, w.z) + 1.18, z, phase: h01(`cig:${w.id}:${w.x.toFixed(1)}`) };
  });
  const POINT_VS = `attribute float aSize; attribute float aAlpha; varying float vA;
    void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = aSize * 900. / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`;
  const mkPoints = (count, fs, blending, color) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(count), 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(count), 1));
    const mat = new THREE.ShaderMaterial({ vertexShader: POINT_VS, fragmentShader: fs, transparent: true, depthWrite: false, blending, uniforms: { uColor: { value: new THREE.Color(color) } } });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 3;
    return pts;
  };
  const roundFs = `uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float f = smoothstep(1., .2, d); gl_FragColor = vec4(uColor, vA * f); }`;
  const ember = mkPoints(Math.max(1, nL), roundFs, THREE.AdditiveBlending, '#ff6a18');
  const smoke = mkPoints(Math.max(1, nL * SMOKE_PER), roundFs, THREE.NormalBlending, '#9a9a9e');
  ember.name = 'rosse-buurt-sigaret'; smoke.name = 'rosse-buurt-rook';
  if (nL) group.add(ember, smoke);
  let clock = 0;
  function updateCigs() {
    const lvl = emberLevel(nightNow);
    const ep = ember.geometry.attributes, sp = smoke.geometry.attributes;
    let anyE = false, anyS = false;
    cig.forEach((c, i) => {
      const on = !loiterers[i].hidden;
      ep.position.setXYZ(i, c.x, c.y, c.z);
      ep.aSize.setX(i, on && lvl > 0 ? 0.07 : 0);
      ep.aAlpha.setX(i, on ? lvl * emberPulse(clock, c.phase) : 0);
      if (on && lvl > 0) anyE = true;
      for (let k = 0; k < SMOKE_PER; k++) {
        const j = i * SMOKE_PER + k, p = on ? smokePuff(clock + k * 4.5, c.phase) : null;
        if (!p) { sp.aAlpha.setX(j, 0); sp.aSize.setX(j, 0); continue; }
        const fx = Math.sin(loiterers[i].heading), fz = -Math.cos(loiterers[i].heading);
        sp.position.setXYZ(j, c.x + fx * p.drift, c.y + p.rise, c.z + fz * p.drift);
        sp.aSize.setX(j, p.size); sp.aAlpha.setX(j, p.alpha * (0.4 + 0.6 * Math.max(lvl, 0.5)));
        anyS = true;
      }
    });
    for (const a of [ep.position, ep.aSize, ep.aAlpha, sp.position, sp.aSize, sp.aAlpha]) a.needsUpdate = true;
    ember.visible = anyE; smoke.visible = anyS;
  }

  // --- dag/nacht ---
  let lastBucket = -1, nightNow = 0;
  function update(night) {
    nightNow = night;
    const b = Math.round(night * 40);
    if (b === lastBucket) return;
    lastBucket = b;
    const level = glowLevel(night);
    litMat.color.setScalar(level);
    curtains.material.color.setScalar(0.45 + 0.55 * night);
    if (glow) { const gl = pavementGlow(night); glow.visible = gl > 0.01; glow.material.opacity = 0.7 * gl; }
    windows.forEach((r, i) => {
      const open = isOpen(r.win, night);
      curtains.setMatrixAt(i, open ? zero : r.curtainMatrix);
      women[r.woman].hidden = !hasWoman(r.win, night);
    });
    curtains.instanceMatrix.needsUpdate = true;
    const nw = walkerCount(walkers.length, night);
    walkers.forEach((w, i) => { w.hidden = i >= nw; });
    const nl = loiterCount(loiterers.length, night);
    loiterers.forEach((w, i) => { w.hidden = i >= nl; });
  }
  update(0); lastBucket = -1;

  return {
    group, stats, update, collisionPolygons, fall,
    step(dt) { for (const w of walkers) stepWalker(w, paths, dt); if (nL && nightNow > 0.2) { clock += dt; updateCigs(); } else if (nL) { ember.visible = false; smoke.visible = false; } },
    get night() { return nightNow; },
    windows, women, walkers, loiterers, shopList,
  };

  /** Vierkant gloedvlak op de stoep voor de gevel (volgt surfaceY per hoek); center = midden op de grond. */
  function glowQuad(cx, cz, n, u, along, out, shift) {
    const hx = along / 2, hz = out / 2, pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
    const pos = [], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [a, o] of pts) {
      const x = cx + u[0] * a + n[0] * (o + shift - 0.0), z = cz + u[1] * a + n[1] * (o + shift - 0.0);
      pos.push(x, surfaceY(x, z) + 0.04, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
    const cy = (pos[3] - pos[0]) * (pos[8] - pos[2]) - (pos[5] - pos[2]) * (pos[6] - pos[0]); // y-component of (p1-p0)x(p2-p0)
    g.setIndex(cy >= 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); // altijd naar boven gericht (FrontSide: één teken-call)
    g.userData.noLift = true; g.userData.lifted = true;
    return g;
  }
}
