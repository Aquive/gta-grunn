import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPolygon, anyPolygonContains } from './lib/polygon.js';
import { hash01 } from './lib/facadeClass.js';
import { surfaceY } from './lib/surface.js';
import { pickVariant } from './lib/people.js';
import { getPeople } from './people.js';
import { placeSign } from './lib/signPlacement.js';
import { resolveStyle } from './lib/brandStyles.js';
import { BEERBIKE, beerbikePolygon } from './lib/students.js';
import {
  SOCIETIES, selectSocieties, frontEdge, wallInfo, signSpansOnEdge, bannerLayout, groupLayout, nightFactor, visibleCount, BANNER_COLORS,
  HAND, drinkHand, drinkTilt, drinkPhase, doorWidth, DRINK_SECONDS,
} from './lib/students.js';

/**
 * Studentenverenigingen: spandoeken, vlaggen, naambordje, open deur, lichtsnoer, kratjes, fietsen, biertafel en
 * bierfiets (1 statische mesh met één canvas-atlas) + studenten als dezelfde Kenney-VAT-figuren als de voetgangers
 * (gedeelde renderer src/people.js, geen extra draw calls) met een biertje (1 InstancedMesh). Totaal +2 draw calls.
 * Dichtheid volgt scene.userData.dayMode (daycycle): overdag rustig, 's nachts druk.
 *
 * Koppelvlak: `layouts[i].people` = [{x, z, heading, role, beer, bottle, rank, phase, color, skin, height, cluster}]
 * (puur, src/lib/students.js) en `poseAt(person, t)` → {yaw, lift, beerTilt}. createVatFigures zet per student een
 * bron in getPeople() (kind 'ped', clip idle) en het glas op HAND; een nieuwe clip (bv. 'drink') kan daar per rol.
 */

const ATLAS_W = 1024, ATLAS_H = 2048;
const BANNER_CELL = { w: 512, h: 128, cols: 2, rows: 12 }; // y 0..1536
const PLATE_Y = 1536, PLATE_W = 256, PLATE_H = 64; // 2 rijen à 4
const FLAG_Y = 1664, FLAG_W = 128, FLAG_H = 64; // 1 rij à 8
const SWATCH_Y = 1728, SW = 32; // kleurvlakjes 32×32
const TILE_Y = 1856, TILE = 64; // kratzijden en -bovenkanten

const FLAG_COLORS = ['#b3261e', '#ffffff', '#1d3557', '#ffd23f', '#2a7f62', '#5b2a86', '#111111', '#e66b1e'];
const CRATE_COLORS = ['#d9b100', '#b3261e', '#2a6b3a', '#5a3a22'];
const BIKE_COLORS = ['#1b1b1b', '#2c4a7a', '#7a1f1f', '#d8d8d0', '#2f5e3a', '#6a6a6a'];

function makeAtlas() {
  const c = document.createElement('canvas'), e = document.createElement('canvas');
  c.width = e.width = ATLAS_W; c.height = e.height = ATLAS_H;
  const g = c.getContext('2d'), ge = e.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, ATLAS_W, ATLAS_H);
  ge.fillStyle = '#000000'; ge.fillRect(0, 0, ATLAS_W, ATLAS_H);
  return { c, e, g, ge };
}

const uvRect = (x, y, w, h, pad = 2) => [(x + pad) / ATLAS_W, 1 - (y + h - pad) / ATLAS_H, (x + w - pad) / ATLAS_W, 1 - (y + pad) / ATLAS_H];

/** Tekst op een doek van wM × hM meter in cel (x0,y0,cw,ch), onvervormd (zoals de winkelborden). */
function drawCloth(g, x0, y0, cw, ch, text, bg, fg, wM, hM) {
  const L = (wM / hM) * ch;
  g.save();
  g.beginPath(); g.rect(x0, y0, cw, ch); g.clip();
  g.translate(x0, y0); g.scale(cw / L, 1);
  g.fillStyle = bg; g.fillRect(0, 0, L, ch);
  // stofstructuur: lichte plooien
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + 0.02 * (i % 2)})`; g.fillRect((i + 0.5) * L / 6, 0, L / 40, ch); }
  g.strokeStyle = fg; g.lineWidth = ch * 0.04; g.strokeRect(ch * 0.06, ch * 0.08, L - ch * 0.12, ch * 0.84);
  let px = ch * 0.56;
  g.font = `900 ${px}px "Arial Black", Impact, sans-serif`;
  const tw = g.measureText(text).width;
  if (tw > L * 0.9) px *= (L * 0.9) / tw;
  g.font = `900 ${px.toFixed(1)}px "Arial Black", Impact, sans-serif`;
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, L / 2, ch * 0.53);
  g.restore();
}

function swatch(A, i, color, glow = null) {
  const x = (i % 32) * SW, y = SWATCH_Y + Math.floor(i / 32) * SW;
  A.g.fillStyle = color; A.g.fillRect(x, y, SW, SW);
  if (glow) { A.ge.fillStyle = glow; A.ge.fillRect(x, y, SW, SW); }
  return uvRect(x, y, SW, SW, 8);
}

/** Zet alle uv's van geo in rect [u0,v0,u1,v1] (geschaald vanuit 0..1). */
function paint(geo, r) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * uv.getX(i), r[1] + (r[3] - r[1]) * uv.getY(i));
  return geo;
}
const solid = (geo, r) => {
  const uv = geo.attributes.uv, cu = (r[0] + r[2]) / 2, cv = (r[1] + r[3]) / 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, cu, cv);
  return geo;
};
const clean = (geo) => { const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };

/** Basis van een gevel: x = langs (u), y = omhoog, z = naar buiten (n); oorsprong = edge.a. */
function facadeMatrix(e) {
  const m = new THREE.Matrix4();
  const X = new THREE.Vector3(e.u[0], 0, e.u[1]), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(e.n[0], 0, e.n[1]);
  if (X.clone().cross(Y).dot(Z) < 0) X.negate(); // rechtshandig; s-richting wordt hieronder gecorrigeerd
  m.makeBasis(X, Y, Z).setPosition(e.a[0], 0, e.a[1]);
  return { m, flip: X.x !== e.u[0] || X.z !== e.u[1] ? -1 : 1 };
}

function wallVerts(positions, b) {
  const s = 1, out = []; // positions in meters (bag.decodeBuildings, buildings.bin v5)
  for (let i = b.wallStart; i < b.wallStart + b.wallCount; i += 3) out.push([positions[i] * s, positions[i + 1] * s, positions[i + 2] * s]);
  return out;
}

function findBuilding(city, x, z) {
  let best = null, bestD = 15;
  for (const b of city.buildings) {
    const fp = b.footprint;
    if (!fp || Math.abs(fp[0][0] - x) > 80 || Math.abs(fp[0][1] - z) > 80) continue;
    if (pointInPolygon([x, z], fp)) return b;
    for (const p of fp) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bestD) { bestD = d; best = b; } }
  }
  return best;
}

/**
 * Bewegingen (puur, deterministisch in tijd): yaw-afwijking (praten), glas omhoog (m), glas-kanteling en `drink`
 * (clipfase 0..1 van het slokje met de VAT-clip 'drink', of null). Tijdens het slokje volgt het glas de baan van de hand
 * (drinkHand, dezelfde functie als in de bake) naar de mond; `hand` = {x,y,z} (schaal 1).
 */
export function poseAt(p, t) {
  const k = p.phase;
  let lift = 0, tilt = 0;
  const drink = drinkPhase(p, t);
  if (p.beer && drink === null) {
    const period = p.role === 'drink' ? 6.5 : p.role === 'lean' ? 11 : 9;
    const ph = ((t + k * 3.7) % period) / period;
    if (ph < 0.12 && p.role === 'cheer') { const q = Math.sin((ph / 0.12) * Math.PI); lift = q * 0.06; tilt = q * 0.25; } // glas kantelt even
    if (p.role === 'cheer') { // proosten: hele groepje tegelijk (fase per cluster)
      const c = ((t + (p.cluster + 1) * 2.3) % 10) / 10;
      if (c > 0.85) { const q = Math.sin(((c - 0.85) / 0.15) * Math.PI); lift = Math.max(lift, q * 0.12); tilt = 0; }
    }
  }
  const talk = p.role === 'talk' ? 0.12 * Math.sin(t * 1.3 + k) : 0.04 * Math.sin(t * 0.4 + k);
  const hand = drink === null ? { x: HAND.x, y: HAND.y + lift, z: HAND.z } : drinkHand(drink);
  return { yaw: talk, lift, beerTilt: drink === null ? tilt : drinkTilt(drink), drink, hand };
}

/**
 * Figuren: dezelfde Kenney-VAT-figuren als de voetgangers (src/people.js, clip 'idle'), één bron per student zodat
 * de dag/nacht-zichtbaarheid per persoon werkt; het biertje is een eigen InstancedMesh (1 draw call) in de rechterhand.
 * Handpositie uit de idle-VAT (frame 16): (+0,31; 0,62; −0,07) m bij schaal 1, model kijkt naar −z.
 */
export { HAND };
const ID_BASE = 3000; // variaties los van voetgangers (0..) en fietsers (500..)

function createVatFigures(people) {
  const renderer = getPeople();
  const shown = new Uint8Array(people.length);
  const agents = people.map((p, i) => {
    const a = { id: 0, x: p.x, z: p.z, prevX: p.x, prevZ: p.z, heading: p.heading, prevHeading: p.heading, speed: 0, clip: null, clipPhase: 0 };
    renderer.addSource({ list: [a], kind: 'ped', idBase: ID_BASE + i, visible: () => shown[i] === 1 });
    return a;
  });
  const scales = people.map((_, i) => pickVariant(ID_BASE + i).scale);
  // pilsje: amber glas met schuimkraag (vertexkleuren), iets groter dan echt: leesbaar op afstand
  const glass = new THREE.CylinderGeometry(0.05, 0.04, 0.16, 8); glass.translate(0, 0.08, 0);
  const foam = new THREE.CylinderGeometry(0.052, 0.05, 0.04, 8); foam.translate(0, 0.18, 0);
  const tint = (geo, hex) => { const c = new THREE.Color(hex), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const beerGeo = mergeGeometries([tint(glass.toNonIndexed(), '#e0a020'), tint(foam.toNonIndexed(), '#fbf6e8')]);
  const beer = new THREE.InstancedMesh(beerGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.0, emissive: '#3a2000', emissiveIntensity: 0.4 }), Math.max(1, people.length));
  beer.name = 'studenten-bier';
  beer.frustumCulled = false; beer.castShadow = false;
  beer.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), T = new THREE.Matrix4(), v = new THREE.Vector3();
  return {
    meshes: [beer],
    setPerson(i, p, pose, visible) {
      shown[i] = visible ? 1 : 0;
      const a = agents[i], h = p.heading + pose.yaw;
      a.prevHeading = a.heading; a.heading = h;
      a.clip = pose.drink === null ? null : 'drink'; a.clipPhase = pose.drink ?? 0; // slokje: VAT-clip met vaste fase
      if (!visible || !p.beer) { beer.setMatrixAt(i, zero); return; }
      const sc = scales[i], y0 = surfaceY(p.x, p.z);
      R.makeRotationY(-h);
      v.set(pose.hand.x * sc, pose.hand.y * sc, pose.hand.z * sc).applyMatrix4(R);
      M.copy(R).multiply(T.makeRotationX(pose.beerTilt)).setPosition(p.x + v.x, y0 + v.y, p.z + v.z);
      beer.setMatrixAt(i, M);
    },
    commit() { beer.instanceMatrix.needsUpdate = true; },
  };
}

export function createStudents(city, positions = new Float32Array(0), { societies = SOCIETIES, obstacles = [] } = {}) {
  const group = new THREE.Group();
  group.name = 'studentenverenigingen';
  const A = makeAtlas();
  const S = { // vaste kleurvlakjes
    rope: swatch(A, 0, '#2a2a2a'), metal: swatch(A, 1, '#3a3a3a'), wood: swatch(A, 2, '#8a6a44'), black: swatch(A, 3, '#151515'),
    plate: swatch(A, 4, '#e8e2d0'), canvas: swatch(A, 5, '#b3261e'), steel: swatch(A, 6, '#9aa0a6'),
    door: swatch(A, 7, '#3a2618', '#ffb860'), bulbW: swatch(A, 8, '#fff1c0', '#fff1c0'), bulbR: swatch(A, 9, '#ff6a50', '#ff6a50'),
    bulbG: swatch(A, 10, '#80ff90', '#80ff90'), bulbB: swatch(A, 11, '#80b0ff', '#80b0ff'), bulbY: swatch(A, 12, '#ffd040', '#ffd040'),
  };
  const bikeCells = BIKE_COLORS.map((c, i) => swatch(A, 16 + i, c));
  const crateCells = CRATE_COLORS.map((c, i) => {
    const x = i * TILE * 2, y = TILE_Y;
    const g = A.g;
    g.fillStyle = c; g.fillRect(x, y, TILE, TILE);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 20, y + 10, 24, 9); // handgreep
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
    g.fillStyle = c; g.fillRect(x + TILE, y, TILE, TILE); // bovenkant: 4×6 flessen
    g.fillStyle = '#3a2410';
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + TILE + 7 + k * 10, y + 10 + r * 14, 4, 0, Math.PI * 2); g.fill(); }
    return { side: uvRect(x, y, TILE, TILE), top: uvRect(x + TILE, y, TILE, TILE) };
  });

  const bounds = city.bounds ?? { minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: Infinity };
  const geos = [];
  const layouts = [];
  let bannerIdx = 0, plateIdx = 0, flagIdx = 0;
  const beerbikes = []; // rechthoeken voor verkeer en voetgangers (x, z, heading, len, wid)
  const collisionPolygons = []; // bierfiets (spelers en verkeer botsen ertegen)
  const stats = { societies: 0, banners: 0, flags: 0, people: 0, props: 0, skipped: [] };

  for (const soc of selectSocieties(societies, bounds)) {
    const b = findBuilding(city, soc.x, soc.z);
    if (!b) { stats.skipped.push(`${soc.id}: geen pand`); continue; }
    const e = frontEdge(b.footprint, city.roads ?? [], soc.street);
    if (!e) { stats.skipped.push(`${soc.id}: geen voorgevel`); continue; }
    const w = (b.wallCount && positions.length ? wallInfo(wallVerts(positions, b), e) : null) ?? { eave: Math.min(b.height ?? 8, 12), top: b.height ?? 8, out: 0 };
    const base = Math.max(0, Math.min(0.4, w.out ?? 0)); // muur kan iets buiten de footprint liggen
    // winkelborden op deze gevel (zelfde plaatsing als src/signs.js)
    const signs = [];
    for (const poi of city.pois ?? []) {
      if (Math.hypot(poi.x - e.mid[0], poi.z - e.mid[1]) > e.length / 2 + 20) continue;
      const s = placeSign(poi, city.buildings, city.roads ?? []);
      if (s) signs.push({ ...s, blade: resolveStyle(poi.name, poi.kind, s.bouwjaar).mount === 'blade' });
    }
    const hasNameSign = (city.pois ?? []).some((p) => Math.hypot(p.x - soc.x, p.z - soc.z) < 25 && p.name.toLowerCase().includes(soc.name.toLowerCase().split(' ')[0]));
    const deco = bannerLayout(soc.id, e, w, signSpansOnEdge(e, signs));
    const near = city.buildings.filter((o) => o.footprint && Math.abs(o.footprint[0][0] - e.mid[0]) < 70 && Math.abs(o.footprint[0][1] - e.mid[1]) < 70);
    const nearObs = obstacles.filter((o) => o.length && Math.abs(o[0][0] - e.mid[0]) < 60 && Math.abs(o[0][1] - e.mid[1]) < 60);
    const blocked = anyPolygonContains([...near.map((o) => o.footprint), ...nearObs]);
    const crowd = groupLayout(soc.id, e, { size: soc.size, blocked, doubleDoor: !!soc.doubleDoor });
    layouts.push({ society: soc, edge: e, wall: w, ...deco, ...crowd });
    stats.societies++;

    const { m: F, flip } = facadeMatrix(e);
    // facadeMatrix kan x spiegelen (rechtshandigheid); lokale x = flip * s
    const at = (geo) => { geo.applyMatrix4(F); geos.push(clean(geo)); };
    const lx = (s) => flip * s;

    // spandoeken: doorhangend doek (8×2 raster), licht bol, 0,09–0,14 m voor de gevel
    for (const bn of deco.banners) {
      if (bannerIdx >= BANNER_CELL.cols * BANNER_CELL.rows) break;
      const cx = (bannerIdx % BANNER_CELL.cols) * BANNER_CELL.w, cy = Math.floor(bannerIdx / BANNER_CELL.cols) * BANNER_CELL.h;
      const [bg, fg] = BANNER_COLORS[bn.color];
      drawCloth(A.g, cx, cy, BANNER_CELL.w, BANNER_CELL.h, bn.text, bg, fg, bn.w, bn.h);
      const r = uvRect(cx, cy, BANNER_CELL.w, BANNER_CELL.h, 1);
      const NC = 10, pos = [], uv = [], idx = [];
      for (let j = 0; j <= NC; j++) {
        const t = j / NC, bump = 4 * t * (1 - t);
        const x = lx(bn.s - bn.w / 2 + bn.w * t), zOut = base + 0.09 + 0.05 * bump;
        const u = flip > 0 ? r[0] + (r[2] - r[0]) * t : r[2] - (r[2] - r[0]) * t;
        pos.push(x, bn.yTop - 0.5 * bn.sag * bump, zOut, x, bn.yTop - bn.h - bn.sag * bump, zOut + 0.015);
        uv.push(u, r[3], u, r[1]);
        if (j < NC) { const k = j * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      at(geo);
      for (const sx of [bn.s - bn.w / 2, bn.s + bn.w / 2]) { // bevestigingen
        const k = solid(new THREE.BoxGeometry(0.06, 0.06, 0.1), S.rope); k.translate(lx(sx), bn.yTop, base + 0.05); at(k);
      }
      bannerIdx++; stats.banners++;
    }

    // vlag aan een schuine stok
    for (const fl of deco.flags) {
      const fx = (flagIdx % 8) * FLAG_W;
      const cols = [0, 1, 2].map((i) => FLAG_COLORS[Math.floor(hash01(soc.id, `vlagband${i}`) * FLAG_COLORS.length)]);
      if (cols[1] === cols[0]) cols[1] = cols[0] === '#ffffff' ? '#1d3557' : '#ffffff';
      if (cols[2] === cols[1]) cols[2] = cols[0];
      cols.forEach((c, i) => { A.g.fillStyle = c; A.g.fillRect(fx, FLAG_Y + (i * FLAG_H) / 3, FLAG_W, FLAG_H / 3 + 1); });
      const fr = uvRect(fx, FLAG_Y, FLAG_W, FLAG_H, 1);
      const ang = 0.75, len = 1.9; // stok: 43° uit de verticaal, naar buiten
      const dir = new THREE.Vector3(0, Math.cos(ang), Math.sin(ang));
      const pole = solid(new THREE.CylinderGeometry(0.025, 0.025, len, 6), S.steel);
      pole.translate(0, len / 2, 0); pole.rotateX(ang); pole.translate(lx(fl.s), fl.y, base + 0.03); at(pole);
      const NC = 6, pos = [], uv = [], idx = [];
      for (let j = 0; j <= NC; j++) {
        const t = 0.3 + 0.68 * (j / NC);
        const p = dir.clone().multiplyScalar(len * t).add(new THREE.Vector3(lx(fl.s), fl.y, base + 0.03));
        const wave = 0.07 * Math.sin((j / NC) * Math.PI * 2 + fl.color);
        const u = fr[0] + (fr[2] - fr[0]) * (j / NC);
        pos.push(p.x + wave, p.y - 0.03, p.z, p.x + wave * 1.4, p.y - 0.9, p.z);
        uv.push(u, fr[3], u, fr[1]);
        if (j < NC) { const k = j * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      at(geo);
      flagIdx++; stats.flags++;
    }

    // open deur (gloeit 's avonds) en bescheiden naambordje
    if (soc.doubleDoor) { // dubbele voordeur (2 × 0,9 m) met kozijn, middenstijl en handgrepen
      for (const sx of [-0.46, 0.46]) { const leaf = solid(new THREE.PlaneGeometry(0.88, 2.15), S.door); leaf.translate(lx(crowd.doorS + sx), 1.075, base + 0.06); at(leaf); }
      const fr = (w, h, x, y) => { const b0 = solid(new THREE.BoxGeometry(w, h, 0.1), S.wood); b0.translate(lx(crowd.doorS + x), y, base + 0.07); at(b0); };
      fr(0.07, 2.2, -0.95, 1.1); fr(0.07, 2.2, 0.95, 1.1); fr(1.97, 0.08, 0, 2.2); fr(0.06, 2.15, 0, 1.075); // kozijn + middenstijl
      for (const sx of [-0.12, 0.12]) { const h0 = solid(new THREE.BoxGeometry(0.03, 0.4, 0.04), S.steel); h0.translate(lx(crowd.doorS + sx), 1.05, base + 0.12); at(h0); }
      const step = solid(new THREE.BoxGeometry(2.0, 0.08, 0.3), S.metal); step.translate(lx(crowd.doorS), 0.04, base + 0.15); at(step); // drempel
    } else { const door = solid(new THREE.PlaneGeometry(1.0, 2.15), S.door); door.translate(lx(crowd.doorS), 1.075, base + 0.06); at(door); }
    if (soc.sign && !hasNameSign && plateIdx < 8) {
      const px = (plateIdx % 4) * PLATE_W, py = PLATE_Y + Math.floor(plateIdx / 4) * PLATE_H;
      const pw = Math.min(1.1, 0.3 + 0.045 * soc.name.length);
      drawCloth(A.g, px, py, PLATE_W, PLATE_H, soc.name, '#e8e2d0', '#1b1b1b', pw, 0.24);
      const ps = crowd.doorS + (crowd.doorS + 1.2 + pw / 2 < e.length ? 1 : -1) * (doorWidth(soc) / 2 + 0.05 + pw / 2 + 0.1);
      const plate = new THREE.PlaneGeometry(pw, 0.24);
      paint(plate, uvRect(px, py, PLATE_W, PLATE_H, 1)); plate.translate(lx(ps), 2.0, base + 0.07); at(plate);
      plateIdx++;
    }
    // lichtsnoer boven de deur, onder de laagste spandoeken
    const lowest = Math.min(4.6, ...deco.banners.filter((bn) => Math.abs(bn.s - crowd.doorS) < bn.w / 2 + 2.4).map((bn) => bn.yTop - bn.h - bn.sag));
    const yL = Math.max(2.45, Math.min(3.05, lowest - 0.15));
    const s0 = Math.max(0.2, crowd.doorS - 2.2), s1 = Math.min(e.length - 0.2, crowd.doorS + 2.2);
    if (s1 - s0 > 1.5) {
      const nB = Math.round((s1 - s0) / 0.35);
      const bulbs = [S.bulbW, S.bulbR, S.bulbY, S.bulbG, S.bulbW, S.bulbB];
      for (let i = 0; i <= nB; i++) {
        const t = i / nB, s = s0 + (s1 - s0) * t, y = yL - 0.22 * 4 * t * (1 - t);
        const bulb = solid(new THREE.BoxGeometry(0.07, 0.09, 0.07), bulbs[i % bulbs.length]); bulb.translate(lx(s), y - 0.05, base + 0.12); at(bulb);
        if (i < nB) {
          const t2 = (i + 1) / nB, y2 = yL - 0.22 * 4 * t2 * (1 - t2), sA = s, sB = s0 + (s1 - s0) * t2;
          const wire = solid(new THREE.BoxGeometry(Math.hypot(sB - sA, y2 - y), 0.012, 0.012), S.rope);
          wire.rotateZ(Math.atan2(y2 - y, lx(sB) - lx(sA))); wire.translate(lx((sA + sB) / 2), (y + y2) / 2, base + 0.12); at(wire);
        }
      }
    }

    // rekwisieten (lokaal: x langs gevel, y omhoog, z naar buiten)
    for (const p of crowd.props) {
      stats.props++;
      const loc = new THREE.Matrix4().makeTranslation(lx(p.s), surfaceY(p.x, p.z), base + p.d);
      const place = (geo) => { geo.applyMatrix4(loc); at(geo); };
      if (p.kind === 'crate') {
        for (let k = 0; k < p.count; k++) {
          const box = new THREE.BoxGeometry(0.4, 0.29, 0.31);
          paint(box, crateCells[p.color].side);
          // bovenvlak (groep 2: +y) krijgt de flessentextuur
          const uv = box.attributes.uv, cell = crateCells[p.color].top, side = crateCells[p.color].side;
          for (let v = 8; v < 12; v++) {
            const fu = (uv.getX(v) - side[0]) / (side[2] - side[0]), fv = (uv.getY(v) - side[1]) / (side[3] - side[1]);
            uv.setXY(v, cell[0] + (cell[2] - cell[0]) * fu, cell[1] + (cell[3] - cell[1]) * fv);
          }
          box.rotateY((hash01(soc.id, `krat${p.s}${k}`) - 0.5) * 0.3);
          box.translate((hash01(soc.id, `kratx${k}`) - 0.5) * 0.06, 0.145 + k * 0.29, 0);
          place(box);
        }
      } else if (p.kind === 'bike') {
        const parts = [];
        const fc = bikeCells[p.color];
        for (const wx of [-0.52, 0.52]) { const w0 = solid(new THREE.TorusGeometry(0.31, 0.022, 4, 14), S.black); w0.translate(wx, 0.33, 0); parts.push(w0); }
        const tube = (x0, y0, x1, y1, cell = fc, r = 0.018) => {
          const L = Math.hypot(x1 - x0, y1 - y0), t = solid(new THREE.BoxGeometry(L, r * 2, r * 2), cell);
          t.rotateZ(Math.atan2(y1 - y0, x1 - x0)); t.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); parts.push(t);
        };
        tube(-0.52, 0.33, -0.1, 0.33); tube(-0.1, 0.33, -0.2, 0.85); tube(-0.1, 0.33, 0.42, 0.82); tube(-0.2, 0.85, 0.42, 0.82);
        tube(-0.52, 0.33, -0.2, 0.85); tube(0.52, 0.33, 0.42, 0.95); tube(-0.27, 0.92, -0.08, 0.92, S.black, 0.035); // zadel
        const bar = solid(new THREE.BoxGeometry(0.04, 0.04, 0.55), S.black); bar.translate(0.42, 0.97, 0); parts.push(bar);
        const bike = mergeGeometries(parts.map(clean));
        if (hash01(soc.id, `fietsdir${p.s}`) < 0.5) bike.rotateY(Math.PI);
        bike.rotateX(-0.14); // leunt tegen de gevel (−z)
        place(bike);
      } else if (p.kind === 'table') {
        const parts = [];
        const top = solid(new THREE.BoxGeometry(2.2, 0.04, 0.62), S.wood); top.translate(0, 0.76, 0); parts.push(top);
        for (const bz of [-0.6, 0.6]) { const bb = solid(new THREE.BoxGeometry(2.2, 0.04, 0.25), S.wood); bb.translate(0, 0.47, bz); parts.push(bb); }
        for (const x of [-0.85, 0.85]) {
          const l1 = solid(new THREE.BoxGeometry(0.05, 0.74, 0.5), S.metal); l1.translate(x, 0.37, 0); parts.push(l1);
          for (const bz of [-0.6, 0.6]) { const l2 = solid(new THREE.BoxGeometry(0.05, 0.45, 0.2), S.metal); l2.translate(x, 0.225, bz); parts.push(l2); }
        }
        // een paar glazen en een kratje op tafel
        for (let k = 0; k < 4; k++) { const gl = solid(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 6), S.bulbY); gl.translate(-0.8 + k * 0.5, 0.85, (k % 2 ? 0.12 : -0.1)); parts.push(gl); }
        const tab = mergeGeometries(parts.map(clean));
        place(tab);
      } else if (p.kind === 'beerbike') {
        const poly = beerbikePolygon(p, e); collisionPolygons.push(poly); beerbikes.push({ x: p.x, z: p.z, heading: Math.atan2(e.u[0], -e.u[1]), len: BEERBIKE.len, wid: BEERBIKE.wid });
        const parts = [];
        const deck = solid(new THREE.BoxGeometry(3.6, 0.12, 1.5), S.wood); deck.translate(0, 0.42, 0); parts.push(deck);
        for (const x of [-1.4, 1.4]) for (const z of [-0.8, 0.8]) { const wh = solid(new THREE.TorusGeometry(0.3, 0.05, 4, 12), S.black); wh.translate(x, 0.3, z); parts.push(wh); }
        const bar = solid(new THREE.BoxGeometry(2.4, 0.55, 0.45), S.wood); bar.translate(0, 0.76, 0); parts.push(bar);
        const counter = solid(new THREE.BoxGeometry(2.6, 0.05, 0.6), S.metal); counter.translate(0, 1.06, 0); parts.push(counter);
        for (const x of [-1.7, 1.7]) for (const z of [-0.7, 0.7]) { const post = solid(new THREE.BoxGeometry(0.05, 1.85, 0.05), S.metal); post.translate(x, 1.4, z); parts.push(post); }
        const roof = solid(new THREE.BoxGeometry(3.8, 0.06, 1.7), S.canvas); roof.translate(0, 2.33, 0); parts.push(roof);
        for (let k = 0; k < 8; k++) { const stool = solid(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 8), S.black); stool.translate(-1.05 + (k % 4) * 0.7, 0.85, k < 4 ? -0.62 : 0.62); parts.push(stool); }
        for (let k = 0; k < 5; k++) { const gl = solid(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 6), S.bulbY); gl.translate(-0.9 + k * 0.45, 1.16, (k % 2 ? 0.1 : -0.12)); parts.push(gl); }
        place(mergeGeometries(parts.map(clean)));
      }
    }
  }

  const tex = new THREE.CanvasTexture(A.c), etex = new THREE.CanvasTexture(A.e);
  tex.colorSpace = THREE.SRGBColorSpace; etex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4; tex.generateMipmaps = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: etex, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.85, side: THREE.DoubleSide });
  if (geos.length) {
    const deco = new THREE.Mesh(mergeGeometries(geos), mat);
    deco.name = 'studenten-deco';
    deco.receiveShadow = true;
    group.add(deco);
  }

  // studenten
  const people = layouts.flatMap((L) => L.people.map((p) => ({ ...p, soc: L.society })));
  stats.people = people.length;
  const fig = createVatFigures(people);
  for (const m of fig.meshes) group.add(m);

  let lastNight = -1;
  function update(t, dayMode) {
    const night = nightFactor(dayMode);
    if (Math.abs(night - lastNight) > 1e-3) { mat.emissiveIntensity = 1.6 * night; lastNight = night; }
    const shown = new Map();
    for (const L of layouts) shown.set(L.society.id, visibleCount(L.people.length, night));
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      fig.setPerson(i, p, poseAt(p, t), p.rank < shown.get(p.soc.id));
    }
    fig.commit();
  }
  update(0, undefined);
  // één hookregel in main.js: bijwerken vlak voor het tekenen, met de dag/nacht-stand van de scène
  fig.meshes[0].onBeforeRender = (_r, scene) => update(performance.now() / 1000, scene?.userData?.dayMode);

  group.userData = { stats, layouts, beerbikes };
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === '1') console.info('studenten', stats);
  return { group, layouts, update, stats, collisionPolygons, beerbikes };
}
