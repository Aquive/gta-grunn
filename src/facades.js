import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRoadIndex } from './lib/nearestRoad.js';
import { signedArea2 } from './lib/polygon.js';
import { streetEdge, STREET_MAX_DIST } from './lib/streetEdge.js';
import { specGable } from './lib/streetRef.js';

export { streetEdge, STREET_MAX_DIST };
import { facadeHex } from './materials.js';
import { MONUMENT_MATERIAL_COLORS } from './lib/facadePalette.js';
import { selectGroteMarktBuildings, styleFor } from './facades-grotemarkt.js';
import { pullTowardCamera, hideBackEdges } from './depth.js';
import { decodeFc } from './lib/facadeClass.js';
import { accentHex } from './lib/facadeStyleData.js';
import { FastEdgesGeometry } from './lib/fastEdges.js';

/**
 * Gevelverfijning op basis van BAG-bouwjaar (taak 28): geveltoppen, schoorstenen, dakkapellen en deuren.
 * Alles deterministisch per pand-id; samengevoegd tot één vertex-gekleurde mesh (+ randlijnen op de geveltoppen).
 */

export const CHIMNEY_COLOR = '#7a4a3a';
export const DORMER_COLOR = '#f1ede4';
export const DORMER_WINDOW_COLOR = '#23272e';
export const DOOR_COLORS = ['#1f3b2c', '#17171a', '#4a2f20']; // donkergroen, zwart, bruin
export const STEP_COLOR = '#9a958c';
const GABLE_THICKNESS = 0.4;

/** FNV-1a op de id → [0, 1); `salt` geeft onafhankelijke keuzes per onderdeel. */
export function rand(id, salt = '') {
  let h = 2166136261;
  const s = `${id}:${salt}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** RCE-geveltype (taak 44) → gevelvorm. */
const MONUMENT_KIND = { trapgevel: 'trap', klokgevel: 'klok', halsgevel: 'hals', lijstgevel: 'lijst', tuitgevel: 'punt', puntgevel: 'punt' };
export const MATERIAL_COLORS = MONUMENT_MATERIAL_COLORS; // zelfde kleur als de gevel (facadePalette)
export const ANCHOR_COLOR = '#0b0b0b';
export const LIJST_HEIGHT = 0.5;

/** Gevelclassificatie (taak 45, fc) → gevelvorm; moderne rechte gevel = geen top. */
const FC_KIND = { lijstgevel: 'lijst', trapgevel: 'trap', tuitgevel: 'punt', klokgevel: 'klok', ornamentale_topgevel: 'orn', moderne_rechte_gevel: null };
/** Lijstkleur per stijl: natuursteen (S01/S02), roomwit (S03, herenhuisreferentie), wit (S04), crème (S05). */
export const LIJST_COLORS = { S01: '#d8cfba', S02: '#d8cfba', S03: '#efe7d2', S04: '#f4f1ea', S05: '#ece5d2' };
export const HIJSBALK_COLOR = '#3b2a20';

/**
 * Geveltop: rijksmonument-type wint; dan de gevelclassificatie (fc, taak 45): 'trap' | 'klok' | 'punt' | 'lijst' | 'orn' | null;
 * zonder fc de bouwjaar-heuristiek: 'trap' (< 1700), 'klok' (1700–1800, 40 %) of null.
 */
export function gableKind(b) {
  const fromSpec = specGable(b.sr); // straatreferentie (gezien op beeld) gaat voor alles
  if (fromSpec !== undefined) return fromSpec;
  const fromMonument = MONUMENT_KIND[b.monument?.type];
  if (fromMonument) return fromMonument;
  const fc = decodeFc(b.fc);
  if (fc) return FC_KIND[fc.facade_top] ?? null;
  if (!Number.isFinite(b.bouwjaar)) return null;
  if (b.bouwjaar < 1700) return 'trap';
  if (b.bouwjaar < 1800 && rand(b.id, 'klok') < 0.4) return 'klok';
  return null;
}
/** Aantal treden van een trapgevel: 3–5. */
export const stepCount = (id) => 3 + Math.floor(rand(id, 'treden') * 3);
/** 1 schoorsteen per 8 m nok (minstens 1, hoogstens 4). */
export const chimneyCount = (ridgeLength) => Math.min(4, Math.max(1, Math.round(ridgeLength / 8)));
const isSlanted = (b) => b.dakType === 'slanted' || b.dakType === 'multiple horizontal' || b.dakType === 'multiple';
/** Woonhuis met schuin dak (footprint 40–200 m²) krijgt met 50 % kans een dakkapel. */
export function wantsDormer(b, area) {
  return b.dakType === 'slanted' && area >= 40 && area <= 200 && rand(b.id, 'dakkapel') < 0.5;
}
export const doorColor = (id) => DOOR_COLORS[Math.floor(rand(id, 'deur') * DOOR_COLORS.length)];

// --- geometrie --------------------------------------------------------------------------------------------

const tmpColor = new THREE.Color();
/** Non-indexed, alleen position/normal + effen kleur (sRGB-hex → lineair, zoals material.color). */
function painted(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  tmpColor.set(hex);
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) { c[i] = tmpColor.r; c[i + 1] = tmpColor.g; c[i + 2] = tmpColor.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Plaats geo (lokaal: x langs de zijde, y omhoog, z naar buiten) met de oorsprong op [x, y, z]. */
function place(geo, u, n, [x, y, z]) {
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(u[0], 0, u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], 0, n[1]),
  );
  // rechtshandig vereist u × y = n, d.w.z. n = (−uz, ux); anders spiegelt de basis: draai dan de x-as om
  if (u[0] * n[1] - u[1] * n[0] < 0) m.makeBasis(new THREE.Vector3(-u[0], 0, -u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], 0, n[1]));
  m.setPosition(x, y, z);
  geo.applyMatrix4(m);
  return geo;
}

/** Muur- en dakvertices van één pand in meters. */
function runVerts(positions, start, count) {
  const s = 1, out = []; // positions in meters (bag.decodeBuildings)
  for (let i = start; i < start + count; i += 3) out.push([positions[i] * s, positions[i + 1] * s, positions[i + 2] * s]);
  return out;
}

/** Dakhoogte op (x, z): hoogste dakdriehoek boven het punt, of null. */
function roofHeightAt(roof, x, z) {
  let best = null;
  for (let t = 0; t + 2 < roof.length; t += 3) {
    const [a, b, c] = [roof[t], roof[t + 1], roof[t + 2]];
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(d) < 1e-9) continue;
    const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
    const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
    const l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * a[1] + l2 * b[1] + l3 * c[1];
    if (best === null || y > best) best = y;
  }
  return best;
}

/** Gevelvlak van de straatzijde: goot (laagste hoektop), top (hoogste muurpunt op de zijde) en uitstek t.o.v. de footprint. */
function facePlane(walls, e) {
  let eaveA = -Infinity, eaveB = -Infinity, top = -Infinity, out = -Infinity;
  for (const [x, y, z] of walls) {
    const rx = x - e.a[0], rz = z - e.a[1];
    const along = rx * e.u[0] + rz * e.u[1], across = rx * e.n[0] + rz * e.n[1];
    if (Math.abs(across) > 0.5 || along < -0.5 || along > e.length + 0.5) continue;
    top = Math.max(top, y);
    out = Math.max(out, across);
    if (Math.hypot(rx, rz) < 0.6) eaveA = Math.max(eaveA, y);
    if (Math.hypot(x - e.b[0], z - e.b[1]) < 0.6) eaveB = Math.max(eaveB, y);
  }
  const eave = Math.min(eaveA, eaveB);
  if (!Number.isFinite(eave) || !Number.isFinite(top)) return null;
  return { eave, top, out };
}

/** Trapgevel: n treden, oplopend naar het midden; op de puntgevel (goot → nok) of bovenop een rechte muur. */
function stepGable(e, f, n, at) {
  const geos = [];
  const rise = f.top - f.eave >= 2 ? f.top - f.eave + 0.6 : Math.min(4, Math.max(2, e.length * 0.45));
  const y0 = f.top - f.eave >= 2 ? f.eave : f.top;
  const h = rise / n;
  for (let i = 0; i < n; i++) {
    const w = e.length * (1 - i / n);
    const box = new THREE.BoxGeometry(w, h, GABLE_THICKNESS);
    geos.push(place(box, e.u, e.n, [at[0], y0 + (i + 0.5) * h, at[1]]));
  }
  return geos;
}

/** Klokgevel: klokprofiel (holle schouders, halve cirkel boven) als ExtrudeGeometry, 0,4 m dik. */
function bellGable(e, f, at) {
  const w = e.length;
  const pointed = f.top - f.eave >= 2;
  const H = pointed ? f.top - f.eave + 0.8 : Math.min(5, Math.max(2.5, w * 0.6));
  const y0 = pointed ? f.eave : f.top;
  const half = w / 2, body = w * 0.3, shoulder = H * 0.45;
  const r = Math.min(body, H - shoulder - 0.3);
  const pts = [];
  const N = 8;
  // rechterschouder: kwartcirkel om (half, shoulder) van (half, 0) naar (body, shoulder) — hol, als een klok
  for (let k = 0; k <= N; k++) {
    const t = (k / N) * (Math.PI / 2);
    pts.push(new THREE.Vector2(half - (half - body) * Math.sin(t), shoulder - shoulder * Math.cos(t)));
  }
  // halve (elliptische) boog over de top
  for (let k = 0; k <= 2 * N; k++) {
    const t = (k / (2 * N)) * Math.PI;
    pts.push(new THREE.Vector2(body * Math.cos(t), H - r + r * Math.sin(t)));
  }
  // linkerschouder, gespiegeld
  for (let k = N; k >= 0; k--) {
    const t = (k / N) * (Math.PI / 2);
    pts.push(new THREE.Vector2(-(half - (half - body) * Math.sin(t)), shoulder - shoulder * Math.cos(t)));
  }
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: GABLE_THICKNESS, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -GABLE_THICKNESS / 2);
  return [place(geo, e.u, e.n, [at[0], y0, at[1]])];
}

/** Halsgevel: klokgevel met rechte hals (verticale zijkanten) onder de klokkroon. */
function neckGable(e, f, at) {
  const w = e.length, pointed = f.top - f.eave >= 2;
  const H = pointed ? f.top - f.eave + 0.8 : Math.min(5, Math.max(2.5, w * 0.6));
  const y0 = pointed ? f.eave : f.top;
  const nw = w * 0.32, hs = H * 0.3, r = Math.min(nw, H - hs - 0.2), half = w / 2;
  const pts = [new THREE.Vector2(half, 0), new THREE.Vector2(half, hs * 0.5), new THREE.Vector2(nw, hs), new THREE.Vector2(nw, H - r)];
  for (let k = 1; k <= 12; k++) { const t = (k / 12) * Math.PI; pts.push(new THREE.Vector2(nw * Math.cos(t), H - r + r * Math.sin(t))); }
  pts.push(new THREE.Vector2(-nw, hs), new THREE.Vector2(-half, hs * 0.5), new THREE.Vector2(-half, 0));
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: GABLE_THICKNESS, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -GABLE_THICKNESS / 2);
  return [place(geo, e.u, e.n, [at[0], y0, at[1]])];
}

/** Tuit-/puntgevel: driehoekige gevelpunt. */
function pointGable(e, f, at) {
  const w = e.length, pointed = f.top - f.eave >= 2;
  const H = pointed ? f.top - f.eave + 0.8 : Math.min(4, Math.max(2, w * 0.5));
  const y0 = pointed ? f.eave : f.top;
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, H)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: GABLE_THICKNESS, bevelEnabled: false });
  geo.translate(0, 0, -GABLE_THICKNESS / 2);
  return [place(geo, e.u, e.n, [at[0], y0, at[1]])];
}

/** Lijstgevel: kroonlijst van 0,5 m langs de hele gevel, iets uitstekend. */
function cornice(e, f, at) {
  const y = (f.top - f.eave >= 2 ? f.eave : f.top) + LIJST_HEIGHT / 2;
  return [place(new THREE.BoxGeometry(e.length + 0.2, LIJST_HEIGHT, GABLE_THICKNESS + 0.3), e.u, e.n, [at[0], y, at[1]])];
}

/**
 * Ornamentale topgevel (S05, jugendstil/eclectisch): verhoogd middendeel boven de goot met afgeronde schouders
 * en een rondboog, ± 45 % van de gevelbreedte.
 */
function ornamentGable(e, f, at) {
  const w = Math.min(5, Math.max(2.4, e.length * 0.45)), H = 2.2;
  const y0 = f.top - f.eave >= 2 ? f.eave : f.top;
  const half = w / 2, r = Math.min(half * 0.55, 0.9);
  const pts = [new THREE.Vector2(half, 0), new THREE.Vector2(half, H * 0.55)];
  for (let k = 1; k <= 6; k++) { const t = (k / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(half - (half - r) * Math.sin(t), H * 0.55 + (H * 0.2) * Math.sin(t))); }
  for (let k = 0; k <= 12; k++) { const t = (k / 12) * Math.PI; pts.push(new THREE.Vector2(r * Math.cos(t), H - r + r * Math.sin(t))); }
  for (let k = 6; k >= 1; k--) { const t = (k / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(-(half - (half - r) * Math.sin(t)), H * 0.55 + (H * 0.2) * Math.sin(t))); }
  pts.push(new THREE.Vector2(-half, H * 0.55), new THREE.Vector2(-half, 0));
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: GABLE_THICKNESS, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -GABLE_THICKNESS / 2);
  return [place(geo, e.u, e.n, [at[0], y0, at[1]])];
}

/** Hijsbalk (pakhuis B04): houten balk 1,2 m uit de gevel, net onder de top, midden boven de laaddeuren. */
function hoistBeam(e, f) {
  const y = f.top - f.eave >= 2 ? f.top - 1.2 : f.top - 0.4;
  const off = Math.max(0, f.out) + 0.6;
  const x = e.mid[0] + e.n[0] * off, z = e.mid[1] + e.n[1] * off;
  return [painted(place(new THREE.BoxGeometry(0.22, 0.22, 1.2), e.u, e.n, [x, y, z]), HIJSBALK_COLOR)];
}

/** Jaartalankers: 4 zwarte muurankers (0,3 × 0,05 × 0,05) op 1/3 en 2/3 van de gevelhoogte, aan weerszijden van het midden. */
function wallAnchors(e, f) {
  const geos = [];
  for (const h of [1 / 3, 2 / 3]) for (const t of [0.3, 0.7]) {
    const x = e.a[0] + e.u[0] * e.length * t + e.n[0] * (Math.max(0, f.out) + 0.03);
    const z = e.a[1] + e.u[1] * e.length * t + e.n[1] * (Math.max(0, f.out) + 0.03);
    geos.push(painted(place(new THREE.BoxGeometry(0.3, 0.05, 0.05), e.u, e.n, [x, f.eave * h, z]), ANCHOR_COLOR));
  }
  return geos;
}

/** Hoogste dakvertices = nok; schoorstenen gelijkmatig erlangs, 1 m opzij. */
function chimneys(roof, id) {
  let top = -Infinity;
  for (const v of roof) top = Math.max(top, v[1]);
  if (!(top > 6)) return [];
  const ridge = [];
  for (const v of roof) if (v[1] > top - 0.1 && !ridge.some((p) => Math.hypot(p[0] - v[0], p[2] - v[2]) < 0.2)) ridge.push(v);
  let a = ridge[0], b = ridge[0], len = 0;
  for (const p of ridge) for (const q of ridge) {
    const d = Math.hypot(p[0] - q[0], p[2] - q[2]);
    if (d > len) { len = d; a = p; b = q; }
  }
  const count = chimneyCount(len);
  const ux = len > 0 ? (b[0] - a[0]) / len : 1, uz = len > 0 ? (b[2] - a[2]) / len : 0;
  const side = rand(id, 'schoorsteen') < 0.5 ? 1 : -1;
  const geos = [];
  for (let i = 0; i < count; i++) {
    const t = len * ((i + 0.5) / count);
    const x = a[0] + ux * t - uz * side, z = a[2] + uz * t + ux * side;
    const base = roofHeightAt(roof, x, z) ?? top - 0.5;
    geos.push(painted(new THREE.BoxGeometry(0.6, 1.2, 0.6).translate(x, base + 0.6 - 0.15, z), CHIMNEY_COLOR));
  }
  return geos;
}

/** Dakkapel op het dakvlak aan de straatzijde, 1,2 m boven de dakvoet; null als het dak daar niet oploopt. */
function dormer(roof, e, f) {
  const [mx, mz] = e.mid;
  const foot = roofHeightAt(roof, mx - e.n[0] * 0.2, mz - e.n[1] * 0.2);
  if (foot === null) return null;
  for (let d = 0.4; d <= 5; d += 0.2) {
    const x = mx - e.n[0] * d, z = mz - e.n[1] * d;
    const y = roofHeightAt(roof, x, z);
    if (y === null) return null;
    if (y - foot >= 1.2) {
      if (y + 0.9 > f.top + 0.5 && f.top - f.eave < 2) return null; // geen dakkapel boven de nok uit
      const body = place(new THREE.BoxGeometry(1.8, 1.2, 1.2), e.u, e.n, [x, y + 0.45, z]);
      const win = place(new THREE.PlaneGeometry(1.1, 0.7), e.u, e.n, [x + e.n[0] * 0.64, y + 0.45, z + e.n[1] * 0.64]);
      return [painted(body, DORMER_COLOR), painted(win, DORMER_WINDOW_COLOR)];
    }
  }
  return null;
}

/** Deur (1,0 × 2,2 m) op 1/3 van de straatzijde, 0,04 m vóór de gevel (geen z-fighting op afstand), plus een stoeptrede. */
function door(e, f, id) {
  const t = e.length / 3;
  const off = Math.max(0, f.out) + 0.04;
  const x = e.a[0] + e.u[0] * t + e.n[0] * off, z = e.a[1] + e.u[1] * t + e.n[1] * off;
  const leaf = place(new THREE.PlaneGeometry(1.0, 2.2), e.u, e.n, [x, 1.1, z]);
  const step = place(new THREE.BoxGeometry(1.4, 0.15, 0.4), e.u, e.n, [x + e.n[0] * 0.2, 0.075, z + e.n[1] * 0.2]);
  return [painted(leaf, doorColor(id)), painted(step, STEP_COLOR)];
}

function areaOf(fp) { return Math.abs(signedArea2(fp)) / 2; }

/**
 * Geveltoppen, schoorstenen, dakkapellen en deuren voor alle BAG-panden behalve landmarks en Grote Markt-panden.
 * @returns {THREE.Group}  ≤ 2 draw calls (detailmesh met vertexkleuren + randlijnen van de geveltoppen).
 */
export function buildFacadeDetails(city, positions = new Float32Array(0)) {
  const group = new THREE.Group();
  group.name = 'gevel-details';
  const roadIndex = createRoadIndex(city.roads ?? []);
  const skip = selectGroteMarktBuildings(city);
  const details = [], gables = [];
  const counts = { trap: 0, klok: 0, hals: 0, lijst: 0, punt: 0, orn: 0, hijsbalk: 0, anker: 0, schoorsteen: 0, dakkapel: 0, deur: 0 };
  for (const b of city.buildings) {
    // Grote Markt-panden: alleen als een spec ze naar de generator stuurt (plein: 'gen') krijgen ze geveldetails
    if (b.landmark || b.pand3d || b.source !== 'bag' || (skip.has(b.id) && !(b.sr && styleFor(skip.get(b.id), b) === null)) || !b.footprint || b.footprint.length < 4) continue;
    const roof = runVerts(positions, b.roofStart, b.roofCount);
    if (isSlanted(b)) {
      const c = chimneys(roof, b.id);
      counts.schoorsteen += c.length;
      details.push(...c);
    }
    const e = b.srEdge ?? streetEdge(b.footprint, roadIndex); // straatreferentie: de straatgevel aan de eigen straat (hoekpanden)
    if (!e) continue;
    const f = facePlane(runVerts(positions, b.wallStart, b.wallCount), e);
    if (!f) continue;
    const fc = decodeFc(b.fc);
    if (!fc) { details.push(...door(e, f, b.id)); counts.deur++; } // met fc tekent de beganegrondmodule (facadegen) de deur
    if (fc?.building_type === 'B04') { details.push(...hoistBeam(e, f)); counts.hijsbalk++; }
    if (b.monument?.ankers) { details.push(...wallAnchors(e, f)); counts.anker += 4; }
    const kind = gableKind(b);
    // top − goot > breedte: hoger bouwdeel naast de zijde, geen eigen puntgevel → geen geveltop
    // lijst uit de classificatie op een puntgevel (nok loodrecht op de straat) zou als richel halverwege hangen: overslaan
    const ledge = kind === 'lijst' && fc && !MONUMENT_KIND[b.monument?.type] && f.top - f.eave >= 2 && !b.sr?.top;
    // straatreferentie: een gezien geveltop gaat voor de BAG-regel; bij een hoger bouwdeel boven de zijde komt de top op de goot
    const f2 = b.sr?.top && kind && f.top - f.eave > Math.max(2, e.length * 1.1) ? { ...f, top: f.eave } : f;
    if (kind && !ledge && !b.g3d?.gable && e.length >= 3 && (e.length <= 14 || kind === 'lijst') && f2.top - f2.eave <= Math.max(2, e.length * 1.1)) {
      const at = [e.mid[0] + e.n[0] * (f.out - GABLE_THICKNESS / 2), e.mid[1] + e.n[1] * (f.out - GABLE_THICKNESS / 2)];
      const g = kind === 'trap' ? stepGable(e, f2, stepCount(b.id), at) : kind === 'klok' ? bellGable(e, f2, at)
        : kind === 'hals' ? neckGable(e, f2, at) : kind === 'lijst' ? cornice(e, f2, at) : kind === 'orn' ? ornamentGable(e, f2, at) : pointGable(e, f2, at);
      // monumentmateriaal, anders de gevelkleur; een lijst uit de classificatie in de lijstkleur van de stijl (natuursteen/roomwit)
      // lijst: gemeten lichte accentkleur (facade-styles.json) gaat voor de stijlkleur
      const hex = MATERIAL_COLORS[b.monument?.materiaal] ?? ((kind === 'lijst' && (accentHex(b.ps) ?? LIJST_COLORS[fc?.facade_style])) || facadeHex(b));
      gables.push(...g.map((geo) => painted(geo, hex)));
      counts[kind]++;
    }
    if (wantsDormer(b, areaOf(b.footprint))) {
      const d = dormer(roof, e, f);
      if (d) { details.push(...d); counts.dakkapel++; }
    }
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const all = [...details, ...gables];
  if (all.length) {
    const m = new THREE.Mesh(mergeGeometries(all, false), mat);
    m.castShadow = m.receiveShadow = true;
    m.name = 'gevel-details';
    group.add(m);
  }
  if (gables.length) {
    const g = mergeGeometries(gables, false);
    const edges = new THREE.LineSegments(new FastEdgesGeometry(g, 40, { faceNormals: true }),
      hideBackEdges(pullTowardCamera(new THREE.LineBasicMaterial({ color: '#2b1d16', transparent: true, opacity: 0.55 }))));
    edges.name = 'gevel-topgevel-randen';
    group.add(edges);
  }
  group.userData.counts = counts;
  return group;
}
