/**
 * Noorderplantsoen ronde 2 (three-kant van lib/festival.js en lib/plantsoenDecor.js): parklantaarns, terras bij het
 * Paviljoen en het festival "Zomer in 't Plantsoen" (kramen, foodtrucks, spiegeltent, tenten, podium, kassa,
 * lange tafels, prullenbakken, lichtsnoeren/lampions/vlaggetjes, loopbrug, toegangsbogen).
 *
 * Draw calls: alles in één BatchedMesh `plantsoen-objecten` (één materiaal, vertexkleur + tekstatlas + aGlow voor
 * het avondlicht) + `plantsoen-lichtvlekken` (additieve lichtvlekken op de grond, alleen 's avonds) = +2.
 * Omrijdbaar (lib/breakable.js + lib/softHit.js `mass`): lantaarns, prullenbakken, tafels, terrassets, kramen, bars;
 * de kassa geeft mee met een schok. Vast (botsvlak zonder massa): foodtrucks (auto's), spiegeltent, tenten, podium. Bogen en snoeren hebben geen botsvlak.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { createFallGroup } from './lib/breakable.js';
import { markSoft, MASS } from './lib/softHit.js';
import { layerMaterial } from './layers.js';
import { FESTIVAL_NAME, STALL_SIZE, sagAt } from './lib/festival.js';
import { hash2 } from './lib/plantsoen.js';
import { windSway } from './wind.js';

// --- tekstatlas: wit blok linksboven (gewone onderdelen), daaronder naamborden ---
const ATLAS_W = 1024, ATLAS_H = 1024, WHITE = [32 / ATLAS_W, 1 - 32 / ATLAS_H];

function createAtlas() {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const labels = new Map();
  let cx = 0, cy = 72, rowH = 0;
  const ctx = canvas?.getContext('2d');
  if (canvas) {
    canvas.width = ATLAS_W; canvas.height = ATLAS_H;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 64, 64);
  }
  /** Bord met tekst; → uv-rechthoek [u0, v0, u1, v1]. */
  function label(key, text, { w = 480, h = 64, bg = '#2a2a2a', fg = '#ffffff', font = 'bold 40px Georgia, serif', border = null } = {}) {
    if (labels.has(key)) return labels.get(key);
    if (cx + w > ATLAS_W) { cx = 0; cy += rowH + 8; rowH = 0; }
    if (cy + h > ATLAS_H) return null;
    const x = cx, y = cy;
    cx += w + 8; rowH = Math.max(rowH, h);
    if (ctx) {
      ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
      if (border) { ctx.strokeStyle = border; ctx.lineWidth = 6; ctx.strokeRect(x + 5, y + 5, w - 10, h - 10); }
      ctx.fillStyle = fg; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let size = parseInt(font.match(/(\d+)px/)?.[1] ?? 40, 10);
      while (size > 12 && ctx.measureText(text).width > w - 24) { size -= 2; ctx.font = font.replace(/\d+px/, `${size}px`); }
      ctx.fillText(text, x + w / 2, y + h / 2 + 2);
    }
    const r = [x / ATLAS_W, 1 - (y + h) / ATLAS_H, (x + w) / ATLAS_W, 1 - y / ATLAS_H];
    labels.set(key, r);
    return r;
  }
  const texture = canvas ? new THREE.CanvasTexture(canvas) : null;
  if (texture) { texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; }
  return { label, texture };
}

// --- geometriekit: niet-geïndexeerd, attributen position/normal/color/uv/aGlow/aSway ---
const _c = new THREE.Color();
function part(geo, color, { glow = 0, uv = null, sway = 0 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (color !== null || !g.attributes.color) { // null = bestaande vertexkleur houden
    _c.set(color ?? '#ffffff');
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const uvs = new Float32Array(n * 2);
  const src = g.attributes.uv;
  for (let i = 0; i < n; i++) {
    if (uv && src) { uvs[i * 2] = uv[0] + (uv[2] - uv[0]) * src.getX(i); uvs[i * 2 + 1] = uv[1] + (uv[3] - uv[1]) * src.getY(i); }
    else { uvs[i * 2] = WHITE[0]; uvs[i * 2 + 1] = WHITE[1]; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
  // aSway: wapper-gewicht per hoekpunt (wind.js 'bunting'): getal = overal gelijk, functie (y, minY, maxY) = verloop over de hoogte
  const sw = new Float32Array(n);
  if (typeof sway === 'function') {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let i = 0; i < n; i++) sw[i] = sway(g.attributes.position.getY(i), lo, hi);
  } else sw.fill(sway);
  g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv', 'aGlow', 'aSway'].includes(k)) g.deleteAttribute(k);
  return g;
}
const box = (w, h, d, x, y, z, color, o, ry = 0) => part(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), color, o);
const cyl = (rt, rb, h, x, y, z, color, o, seg = 8) => part(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), color, o);
const ball = (r, x, y, z, color, o, w = 8, hs = 6) => part(new THREE.SphereGeometry(r, w, hs).translate(x, y, z), color, o);
/** Afstand (m) tussen voor- en achterplaat van een dubbelzijdig bord (zie sign). */
export const SIGN_GAP = 0.02;
/** Tekstbord (vlak, voorkant naar +z) met de atlasrechthoek; achterkant = omgedraaide plaat met dezelfde tekst. */
export function sign(w, h, x, y, z, uv, ry = 0, back = true) {
  const f = part(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z), '#ffffff', { uv });
  // achterkant SIGN_GAP naar achteren: het materiaal is dubbelzijdig, dus twee platen in hetzelfde vlak vochten om de
  // diepte (z-fighting: de tekst en zijn spiegelbeeld van de achterplaat wisselden elkaar af bij het lopen)
  const nx = Math.sin(ry) * SIGN_GAP, nz = Math.cos(ry) * SIGN_GAP;
  const b = back ? part(new THREE.PlaneGeometry(w, h).rotateY(ry + Math.PI).translate(x - nx, y, z - nz), '#ffffff', { uv }) : null;
  return [f, b];
}
/** Staaf tussen twee punten (balk met vierkante doorsnede). */
function rod(a, b, t, color, o) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const g = new THREE.BoxGeometry(t, len, t).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  return part(g.translate(A.x, A.y, A.z), color, o);
}
const merge = (parts) => mergeGeometries(parts.flat().filter(Boolean));

/** Gestreepte kegel (tentdak): `n` banen afwisselend kleur a/b, van straal r op hoogte y0 tot de top y1. */
function stripedCone(r, y0, y1, n, a, b) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      Math.cos(t0) * r, y0, Math.sin(t0) * r, 0, y1, 0, Math.cos(t1) * r, y0, Math.sin(t1) * r,
    ], 3));
    g.computeVertexNormals();
    parts.push(part(g, i % 2 ? a : b));
  }
  return parts;
}
/** Ronde wand (n vlakken) van straal r, hoogte h, kleur per vlak via fn(i). */
function ringWall(r, h, n, fn, y0 = 0, skip = () => false) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    if (skip(i)) continue;
    const t = ((i + 0.5) / n) * Math.PI * 2, w = 2 * r * Math.sin(Math.PI / n);
    const [color, o] = fn(i);
    parts.push(part(new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2 - t).translate(Math.cos(t) * r, y0 + h / 2, Math.sin(t) * r), color, o));
  }
  return parts;
}

// --- modellen (lokaal: +z = voorkant/luik, voet op y = 0) ---
const WOOD = '#8a6440', WOOD_D = '#5e4129', WOOD_L = '#b88a5a', IRON = '#2a2d2b', CANVAS = '#efe9dc', GLASS = '#26323a';
const WARM = '#ffd79a', WARM2 = '#ffb862';

function kraamGeo(s, atlas) {
  const [hw, hd] = STALL_SIZE.kraam;
  const p = [];
  for (const [x, z] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]]) p.push(cyl(0.05, 0.05, 2.5, x, 0, z, WOOD_D));
  p.push(box(hw * 2 - 0.06, 1.0, 0.5, 0, 0.5, hd - 0.3, s.color)); // toonbank (tussen de zijwanden: anders z-fighting op hun bovenkant)
  p.push(box(hw * 2 + 0.1, 0.06, 0.7, 0, 1.03, hd - 0.25, WOOD_L));
  p.push(box(hw * 2, 2.2, 0.06, 0, 1.1, -hd, s.color)); // achterwand in de kraamkleur, met witte bies
  p.push(box(hw * 2 + 0.02, 0.12, 0.07, 0, 1.9, -hd, '#f4efe4'));
  for (const sx of [-1, 1]) p.push(box(0.06, 1.0, hd * 2, sx * hw, 0.5, 0, WOOD));
  // luifel: gestreept (kleur/wit), schuin naar voren
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x = -hw - 0.15 + (i + 0.5) * (hw * 2 + 0.3) / n;
    const g = new THREE.BoxGeometry((hw * 2 + 0.3) / n, 0.04, hd * 2 + 0.9).rotateX(0.22).translate(x, 2.55, 0.25);
    p.push(part(g, i % 2 ? CANVAS : s.color));
  }
  // lampjes onder de luifel en het naambord
  for (let i = 0; i < 5; i++) p.push(ball(0.05, -hw + 0.3 + i * (hw * 2 - 0.6) / 4, 2.25, hd + 0.2, WARM, { glow: 1 }, 6, 4));
  const uv = atlas.label(`kraam:${s.name}`, s.name, { bg: s.color, fg: textOn(s.color), border: '#f4efe4' });
  p.push(sign(hw * 2 - 0.2, 0.42, 0, 2.95, hd + 0.62, uv));
  return merge(p);
}

function truckGeo(s, atlas) {
  const [hw, hd] = STALL_SIZE.truck;
  const p = [];
  const L = hw * 2 - 1.3; // laadbak; cabine aan −x
  p.push(box(L, 2.3, hd * 2, 0.65, 1.55, 0, s.color));
  p.push(box(L + 0.05, 0.12, hd * 2 + 0.05, 0.65, 2.75, 0, '#eeeeee'));
  p.push(box(1.3, 1.7, hd * 2 - 0.1, -hw + 0.65, 1.25, 0, s.color)); // cabine
  p.push(box(0.05, 0.75, hd * 2 - 0.3, -hw - 0.01, 1.55, 0, GLASS)); // voorruit
  p.push(box(1.0, 0.6, 0.04, -hw + 0.7, 1.6, hd - 0.03, GLASS));
  p.push(box(L - 1.0, 1.0, 0.05, 0.65, 1.85, hd + 0.005, '#2a2118', { glow: 0.55 })); // luik (verlicht)
  p.push(box(L - 0.9, 0.08, 0.35, 0.65, 1.3, hd + 0.17, '#d8d4cc')); // toonbankje
  // opengeklapte luifel boven het luik
  p.push(part(new THREE.BoxGeometry(L - 0.9, 0.05, 0.9).rotateX(-0.35).translate(0.65, 2.55, hd + 0.42), s.color));
  for (const x of [-hw + 0.7, hw - 0.9]) for (const z of [-hd + 0.05, hd - 0.05]) p.push(part(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 12).rotateX(Math.PI / 2).translate(x, 0.38, z), '#1b1b1b'));
  p.push(box(hw * 2 - 0.1, 0.25, hd * 2 - 0.2, 0, 0.55, 0, '#3a3a3a')); // chassis, 5 cm binnen laadbak en cabine (anders z-fighting op hun vlakken)
  for (let i = 0; i < 6; i++) p.push(ball(0.05, 0.65 - (L - 1.2) / 2 + i * (L - 1.2) / 5, 2.4, hd + 0.75, WARM, { glow: 1 }, 6, 4));
  const uv = atlas.label(`truck:${s.name}`, s.name, { bg: s.color, fg: textOn(s.color) });
  p.push(sign(L - 0.6, 0.5, 0.65, 3.05, 0.1, uv, 0, false), sign(L - 0.6, 0.5, 0.65, 3.05, 0.02, uv, Math.PI, false));
  p.push(box(L - 0.6, 0.5, 0.04, 0.65, 3.05, 0.06, s.color));
  p.push(sign(L - 1.4, 0.7, 0.65, 1.75, -hd - 0.01, uv, Math.PI, false)); // naam ook op de dichte zijkant
  return merge(p);
}

function barGeo(s, atlas) {
  const [hw, hd] = STALL_SIZE.bar;
  const p = [];
  p.push(box(hw * 2, 2.6, 0.08, 0, 1.3, -hd, WOOD));
  for (const sx of [-1, 1]) p.push(box(0.08, 2.6, hd * 2, sx * hw, 1.3, 0, WOOD));
  p.push(box(hw * 2 - 0.1, 1.1, 0.4, 0, 0.55, hd - 0.2, WOOD_D));
  p.push(box(hw * 2 + 0.2, 0.07, 0.6, 0, 1.13, hd - 0.15, WOOD_L));
  p.push(part(new THREE.BoxGeometry(hw * 2 + 0.6, 0.08, hd * 2 + 1.0).rotateX(0.12).translate(0, 2.75, 0.3), '#3b3b3b'));
  for (let i = 0; i < 7; i++) p.push(ball(0.06, -hw + 0.2 + i * (hw * 2 - 0.4) / 6, 2.45, hd + 0.55, WARM2, { glow: 1 }, 6, 4));
  p.push(box(hw * 2 - 0.4, 1.0, 0.05, 0, 1.75, -hd + 0.08, '#3a2a1a', { glow: 0.35 })); // achterwand met flessen-gloed
  const uv = atlas.label(`bar:${s.name}`, s.name, { bg: s.color, fg: '#fff4d8', font: 'bold 44px Georgia, serif', border: '#e8c870' });
  p.push(sign(hw * 2 - 0.6, 0.55, 0, 3.15, hd + 0.2, uv));
  return merge(p);
}

function spiegeltentGeo(b, atlas) {
  const r = b.r, n = 16, p = [];
  // houten wand met spiegelruitjes (glas, 's avonds warm verlicht), deur aan de voorkant (+z)
  const door = (i) => Math.abs(((i + 0.5) / n) * 360 - 90) < 15;
  p.push(ringWall(r, 0.9, n, () => ['#5a2a1e'], 0));
  p.push(ringWall(r - 0.02, 1.3, n, (i) => (door(i) ? ['#2a1a10', { glow: 0.8 }] : ['#3a3f45', { glow: 0.45 }]), 0.9));
  p.push(ringWall(r, 0.5, n, () => ['#7a3524'], 2.2));
  p.push(ringWall(r + 0.05, 0.18, n, () => ['#d8b45a'], 2.7)); // goudkleurige rand
  p.push(stripedCone(r + 0.6, 2.85, 6.8, 2 * n, '#7a1f22', '#e9dcc4'));
  p.push(cyl(0.06, 0.06, 1.6, 0, 6.6, 0, IRON));
  p.push(part(new THREE.PlaneGeometry(1.0, 0.6).translate(0.5, 7.8, 0), '#d8b45a'));
  for (let i = 0; i < n; i++) { // lampjes langs de dakrand
    const t = (i / n) * Math.PI * 2;
    p.push(ball(0.07, Math.cos(t) * (r + 0.62), 2.83, Math.sin(t) * (r + 0.62), WARM, { glow: 1 }, 6, 4));
  }
  const uv = atlas.label('spiegeltent', b.name, { w: 400, h: 80, bg: '#5a1a1e', fg: '#f2d48a', font: 'italic bold 48px Georgia, serif', border: '#d8b45a' });
  p.push(sign(3.0, 0.6, 0, 3.25, r + 0.05, uv));
  return merge(p);
}

function tentGeo(b, atlas) {
  const r = b.r, n = 14, p = [];
  const door = (i) => Math.abs(((i + 0.5) / n) * 360 - 90) < 14;
  p.push(ringWall(r, 2.4, n, (i) => (door(i) ? ['#241a14', { glow: 0.5 }] : [i % 2 ? b.color : '#f1ece2']), 0));
  p.push(stripedCone(r + 0.4, 2.4, 2.4 + r * 0.75, 2 * n, b.color, '#f4efe6'));
  p.push(cyl(0.07, 0.07, 1.8, 0, 2.2 + r * 0.75, 0, IRON));
  p.push(part(new THREE.PlaneGeometry(0.9, 0.5).translate(0.45, 3.7 + r * 0.75, 0), '#e8c33a'));
  const uv = atlas.label(`tent:${b.name}`, b.name, { w: 360, h: 72, bg: '#f4efe6', fg: b.color, font: 'bold 46px Georgia, serif' });
  p.push(sign(2.4, 0.5, 0, 2.75, r + 0.12, uv));
  return merge(p);
}

function podiumGeo(b, atlas) {
  const w = 8, d = 5.5, p = [];
  p.push(box(w, 1.0, d, 0, 0.5, 0, '#1e1e1e'));
  p.push(box(w + 0.1, 0.06, d + 0.1, 0, 1.02, 0, '#3a3530'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(box(0.25, 5.6, 0.25, sx * (w / 2 - 0.15), 2.8, sz * (d / 2 - 0.15), '#8a8d90'));
  for (const sz of [-1, 1]) p.push(box(w - 0.6, 0.3, 0.3, 0, 5.5, sz * (d / 2 - 0.15), '#8a8d90')); // tussen de zijbalken (geen gedeelde kopse vlakken)
  for (const sx of [-1, 1]) p.push(box(0.3, 0.3, d, sx * (w / 2 - 0.15), 5.5, 0, '#8a8d90'));
  p.push(box(w + 0.6, 0.12, d + 0.8, 0, 5.75, 0, '#2a2a2a'));
  p.push(box(w - 0.5, 4.3, 0.08, 0, 3.2, -d / 2 + 0.3, '#151515')); // achterdoek
  for (const sx of [-1, 1]) { p.push(box(0.8, 1.4, 0.7, sx * (w / 2 + 0.6), 0.7, d / 2 - 0.6, '#111111')); p.push(box(0.6, 1.0, 0.6, sx * (w / 2 + 0.6), 1.9, d / 2 - 0.6, '#111111')); }
  const spots = ['#ff5a5a', '#5aa8ff', '#ffd45a', '#c05aff', '#5affb0', '#ff9a3a'];
  spots.forEach((c, i) => p.push(cyl(0.12, 0.16, 0.3, -w / 2 + 0.8 + i * (w - 1.6) / 5, 5.15, d / 2 - 0.35, c, { glow: 1 }, 8)));
  const uv = atlas.label('podium', FESTIVAL_NAME, { w: 600, h: 80, bg: '#151515', fg: '#f2c94c', font: 'bold 48px Georgia, serif' });
  p.push(sign(w - 1.2, 0.8, 0, 5.5, d / 2 + 0.01, uv));
  return merge(p);
}

function kassaGeo(b, atlas) {
  const p = [];
  p.push(box(3.0, 2.3, 2.2, 0, 1.15, 0, '#2f5a3a'));
  p.push(box(1.8, 0.9, 0.05, 0, 1.4, 1.11, '#2a2118', { glow: 0.6 }));
  p.push(box(2.0, 0.08, 0.35, 0, 0.95, 1.25, WOOD_L));
  p.push(part(new THREE.BoxGeometry(3.6, 0.1, 3.0).rotateX(0.1).translate(0, 2.45, 0.1), '#2a2a2a'));
  const uv = atlas.label('kassa', b.name, { w: 320, h: 72, bg: '#f2c94c', fg: '#1d1d1d', font: 'bold 44px sans-serif' });
  p.push(sign(2.2, 0.5, 0, 2.15, 1.12, uv));
  return merge(p);
}

function tableGeo(n = 3) {
  const p = [];
  for (let k = 0; k < n; k++) {
    const z = (k - (n - 1) / 2) * 2.4;
    p.push(box(5.6, 0.07, 0.8, 0, 0.75, z, WOOD_L));
    for (const sx of [-2.4, 2.4]) p.push(box(0.08, 0.72, 0.7, sx, 0.36, z, WOOD));
    for (const sz of [-0.68, 0.68]) {
      p.push(box(5.6, 0.05, 0.28, 0, 0.45, z + sz, WOOD_L));
      for (const sx of [-2.3, 2.3]) p.push(box(0.06, 0.43, 0.24, sx, 0.21, z + sz, WOOD));
    }
  }
  return merge(p);
}

const binGeo = () => merge([cyl(0.28, 0.25, 0.95, 0, 0, 0, '#3b6b3a', undefined, 10), cyl(0.3, 0.3, 0.06, 0, 0.95, 0, '#2a4a2a', undefined, 10)]);

/** Parklantaarn: slanke grijze mast met kleine kap (gezien op Commons-foto Leliesingel/Noorderplantsoen 2011). */
const lanternGeo = () => merge([
  cyl(0.07, 0.08, 0.4, 0, 0, 0, '#6a7074'), cyl(0.045, 0.055, 3.9, 0, 0.35, 0, '#70777b'),
  cyl(0.16, 0.12, 0.16, 0, 4.25, 0, '#5c6266', undefined, 10), cyl(0.11, 0.11, 0.05, 0, 4.2, 0, '#fff0c8', { glow: 1 }, 10),
  ball(0.075, 0, 4.15, 0, '#ffe7b0', { glow: 1 }, 8, 4),
]);

/** Terrasset Paviljoen: ronde tafel, 4 stoelen, eventueel parasol. */
function terraceGeo(parasol) {
  const p = [cyl(0.4, 0.4, 0.04, 0, 0.72, 0, '#e8e4dc', undefined, 12), cyl(0.04, 0.04, 0.72, 0, 0, 0, IRON)];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.3, x = Math.cos(a) * 0.75, z = Math.sin(a) * 0.75;
    p.push(box(0.42, 0.04, 0.42, x, 0.45, z, '#3a3a3a', undefined, -a));
    p.push(box(0.42, 0.42, 0.04, x + Math.cos(a) * 0.2, 0.66, z + Math.sin(a) * 0.2, '#3a3a3a', undefined, Math.PI / 2 - a));
    for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) p.push(cyl(0.015, 0.015, 0.45, x + dx, 0, z + dz, '#3a3a3a', undefined, 4));
  }
  if (parasol) {
    p.push(cyl(0.025, 0.025, 2.4, 0, 0, 0, '#d8d4cc', undefined, 6));
    p.push(part(new THREE.ConeGeometry(1.3, 0.45, 8, 1, true).translate(0, 2.3, 0), '#efe6d2'));
    p.push(part(new THREE.ConeGeometry(1.3, 0.45, 8, 1, true).rotateX(Math.PI).translate(0, 2.3, 0), '#d8ccb4'));
  }
  return merge(p);
}

/** Toegangsboog over een pad met de festivalnaam (breedte = paddbreedte + marge). */
function archGeo(w, atlas) {
  const p = [];
  for (const sx of [-1, 1]) { p.push(box(0.3, 4.2, 0.3, sx * w / 2, 2.1, 0, WOOD)); p.push(box(0.5, 0.3, 0.5, sx * w / 2, 0.15, 0, WOOD_D)); }
  p.push(box(w + 0.6, 0.9, 0.12, 0, 4.0, 0, '#1f3a5f'));
  const uv = atlas.label('boog', FESTIVAL_NAME, { w: 720, h: 96, bg: '#1f3a5f', fg: '#f2c94c', font: 'bold 60px Georgia, serif' });
  p.push(sign(w + 0.4, 0.78, 0, 4.0, 0.07, uv, 0, false));
  p.push(sign(w + 0.4, 0.78, 0, 4.0, -0.07, uv, Math.PI, false));
  for (let i = 0; i <= 8; i++) p.push(ball(0.06, -w / 2 - 0.2 + i * (w + 0.4) / 8, 4.5, 0, WARM, { glow: 1 }, 6, 4));
  return merge(p);
}

/** Houten loopbrug: dek van planken, leuningen, palen in het water. a/b = oevers; y = dekhoogte. */
function bridgeGeo(br, yA, yB, water, halos = []) {
  const [ax, az] = br.a, [bx, bz] = br.b, L = Math.hypot(bx - ax, bz - az), p = [];
  const ux = (bx - ax) / L, uz = (bz - az) / L, vx = -uz, vz = ux, hw = br.width / 2;
  const at = (t, s, y) => [ax + ux * t + vx * s, y, az + uz * t + vz * s];
  const yAt = (t) => yA + (yB - yA) * (t / L) + 0.25 * Math.sin(Math.PI * t / L); // flauwe boog
  for (let t = 0; t < L; t += 0.6) { // planken
    const [x, y, z] = at(t + 0.3, 0, yAt(t + 0.3));
    p.push(part(new THREE.BoxGeometry(0.55, 0.06, br.width).rotateY(-Math.atan2(uz, ux)).translate(x, y, z), hash2(t, 0, 1) < 0.5 ? WOOD_L : '#a77c50'));
  }
  for (const s of [-hw, hw]) {
    for (let t = 0; t <= L + 1e-6; t += L / Math.max(2, Math.round(L / 2))) {
      const top = at(t, s, yAt(t) + 1.0), bot = at(t, s, yAt(t));
      p.push(rod(bot, top, 0.08, WOOD_D));
      if (t > 1 && t < L - 1) p.push(rod([bot[0], water - 0.6, bot[2]], bot, 0.18, '#4a3a2a'));
    }
    for (let t = 0; t < L; t += 1) p.push(rod(at(t, s, yAt(t) + 1.0), at(Math.min(L, t + 1), s, yAt(Math.min(L, t + 1)) + 1.0), 0.07, WOOD_L));
    for (let t = 0.5; t < L; t += 1.2) { const q = at(t, s, yAt(t) + 1.08); p.push(ball(0.06, ...q, WARM, { glow: 1 }, 6, 4)); halos.push([...q, 0.25, '#ffd08a']); }
  }
  return merge(p);
}

/** Snoer tussen twee boompunten met lampjes, lampions of vlaggetjes. */
function stringGeo(l, ya, yb, halos = []) {
  const [ax, az] = l.a, [bx, bz] = l.b, L = Math.hypot(bx - ax, bz - az), p = [];
  const sag = 0.35 + L * 0.04, n = Math.max(4, Math.round(L / 0.8));
  const pt = (t) => [ax + (bx - ax) * t, sagAt(t, ya, yb, sag), az + (bz - az) * t];
  for (let i = 0; i < n; i++) p.push(rod(pt(i / n), pt((i + 1) / n), 0.02, '#222222'));
  const LAMPION = ['#e8452f', '#f2a32c', '#e8c33a', '#e86a9a', '#4a9ad8', '#f05a3a'];
  const FLAGS = ['#e8452f', '#f2c94c', '#3a7ad8', '#3aa860', '#f4f0e6', '#e86a9a'];
  const ux = (bx - ax) / L, uz = (bz - az) / L;
  if (l.kind === 'lampjes') for (let t = 0.04; t < 1; t += 0.9 / L) { const [x, y, z] = pt(t); p.push(ball(0.06, x, y - 0.08, z, WARM, { glow: 1, sway: 0.3 }, 6, 4)); halos.push([x, y - 0.08, z, 0.26, '#ffd08a']); }
  else if (l.kind === 'lampions') {
    let k = 0;
    for (let t = 0.08; t < 0.95; t += 1.6 / L, k++) {
      const [x, y, z] = pt(t), c = LAMPION[(k + Math.floor(ax)) % LAMPION.length];
      const g = new THREE.SphereGeometry(0.2, 8, 6).scale(1, 0.85, 1).translate(x, y - 0.32, z);
      p.push(part(g, c, { glow: 0.9, sway: 0.75 }), cyl(0.008, 0.008, 0.12, x, y - 0.14, z, '#222222', { sway: (yy, lo, hi) => 0.75 * (hi - yy) / (hi - lo || 1) }, 4));
      halos.push([x, y - 0.32, z, 0.55, c]);
    }
  } else {
    let k = 0;
    for (let t = 0.03; t < 0.97; t += 0.45 / L, k++) {
      const [x, y, z] = pt(t), c = FLAGS[k % FLAGS.length];
      const q = [x + ux * 0.16, y, z + uz * 0.16], r = [x - ux * 0.16, y, z - uz * 0.16], s = [x, y - 0.34, z];
      for (const tri of [[q, r, s], [r, q, s]]) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
        g.computeVertexNormals();
        p.push(part(g, c, { sway: (yy, lo, hi) => 1.1 * Math.pow((hi - yy) / (hi - lo || 1), 1.2) })); // bovenrand aan het snoer, punt wappert
      }
    }
  }
  return merge(p);
}

/** Leesbare tekstkleur op achtergrond `hex`. */
function textOn(hex) {
  _c.set(hex);
  return 0.299 * _c.r + 0.587 * _c.g + 0.114 * _c.b > 0.55 ? '#1d1d1d' : '#fff8ea';
}

/** Materiaal: Lambert met vertexkleur en tekstatlas; aGlow × vertexkleur gloeit 's avonds (emissiveIntensity via daycycle). */
function objectMaterial(map) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow * vColor.rgb;');
  };
  mat.customProgramCacheKey = () => 'plantsoen-objecten';
  return mat;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Rechthoekig botsvlak (gesloten ring) rond (x, z), halve maten hw (lokaal x) en hd (lokaal z), hoek rot. */
function rect(x, z, hw, hd, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pt = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const r = [pt(-hw, -hd), pt(hw, -hd), pt(hw, hd), pt(-hw, hd)];
  r.push(r[0]);
  return r;
}
const circle = (x, z, r, n = 12) => { const o = Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r]); o.push(o[0]); return o; };

/**
 * @param {object} city
 * @param {{plan?: object|null, lanterns?: object[], terrace?: object[], arches?: object[]}} o
 * @returns {{group, collisionPolygons, lightMaterial, step(dt), reset(), update(dt, camera), stats}}
 */
export function buildParkObjects(city, { plan = null, lanterns = [], terrace = [], arches = [], statics = [] } = {}) {
  const group = new THREE.Group();
  group.name = 'plantsoen-objecten-groep';
  const atlas = createAtlas();
  const collisionPolygons = [];
  const level = createWaterLevel(city.quayDrop);
  const items = []; // {geo, x, y, z, rot, breakable?: poly}
  const add = (geo, x, z, rot = 0, { y = null, poly = null, solid = null, mass = 0 } = {}) => {
    items.push({ geo, x, z, rot, y: y ?? surfaceY(x, z), poly });
    if (poly) collisionPolygons.push(markSoft(poly, mass || MASS.paal)); // zacht: valt om, blokkeert geen voertuig (lib/softHit.js)
    if (solid) collisionPolygons.push(solid);
  };
  /** Laagste grond onder een voetafdruk (tenten op een flauwe helling zakken in plaats van te zweven). */
  const lowY = (x, z, r) => Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => surfaceY(x + dx, z + dz)));

  const shared = { lantern: lanternGeo(), bin: binGeo(), t2: tableGeo(2), t3: tableGeo(3), terrasP: terraceGeo(true), terras: terraceGeo(false) };
  for (const g of statics) add(part(g, null), 0, 0, 0, { y: 0 }); // vaste geometrie in wereldcoördinaten (vertexkleur blijft)
  for (const l of lanterns) add(shared.lantern, l.x, l.z, l.rot, { poly: rect(l.x, l.z, 0.18, 0.18, 0), mass: MASS.lantaarn });
  for (const t of terrace) add(t.parasol ? shared.terrasP : shared.terras, t.x, t.z, t.rot, { poly: rect(t.x, t.z, 0.8, 0.8, t.rot), mass: MASS.terras });

  const glowSpots = []; // [x, y, z, r, kleur]
  const halos = []; // [x, y, z, grootte, kleur]: gloed om lampjes ('s avonds, naar de camera gedraaid)
  for (const l of lanterns) { glowSpots.push([l.x, surfaceY(l.x, l.z), l.z, 4.5, '#ffcf8a']); halos.push([l.x, surfaceY(l.x, l.z) + 4.15, l.z, 0.7, '#ffd9a0']); }
  const stats = { lantaarns: lanterns.length, terras: terrace.length, kramen: 0, tenten: 0, tafels: 0, snoeren: 0, bakken: 0 };

  if (plan) {
    for (const s of plan.stalls) {
      const [hw, hd] = STALL_SIZE[s.kind];
      const geo = s.kind === 'truck' ? truckGeo(s, atlas) : s.kind === 'bar' ? barGeo(s, atlas) : kraamGeo(s, atlas);
      const ring = rect(s.x, s.z, hw, hd, s.rot);
      if (s.kind === 'truck') add(geo, s.x, s.z, s.rot, { y: lowY(s.x, s.z, hw), solid: ring }); // auto: blijft staan
      else add(geo, s.x, s.z, s.rot, { y: lowY(s.x, s.z, hw), poly: ring, mass: MASS.kraam });
      glowSpots.push([s.x + Math.sin(s.rot) * (hd + 1.4), surfaceY(s.x, s.z), s.z + Math.cos(s.rot) * (hd + 1.4), 3.6, '#ffc070']);
      for (const lx of [-hw * 0.6, 0, hw * 0.6]) halos.push([s.x + Math.cos(s.rot) * lx + Math.sin(s.rot) * (hd + 0.3), lowY(s.x, s.z, hw) + 2.35, s.z - Math.sin(s.rot) * lx + Math.cos(s.rot) * (hd + 0.3), 0.35, '#ffcf8a']);
    }
    stats.kramen = plan.stalls.length;
    for (const b of plan.big) {
      const geo = b.kind === 'spiegeltent' ? spiegeltentGeo(b, atlas) : b.kind === 'tent' ? tentGeo(b, atlas) : b.kind === 'podium' ? podiumGeo(b, atlas) : kassaGeo(b, atlas);
      const y = lowY(b.x, b.z, b.r * 0.8) - 0.05;
      // tenten en podium staan vast (als een gebouw); de kassa is een houten keet: de auto gaat er met een schok doorheen
      const solid = b.kind === 'podium' ? rect(b.x, b.z, 4, 2.75, b.rot) : b.kind === 'kassa' ? markSoft(rect(b.x, b.z, 1.5, 1.1, b.rot), MASS.kiosk, { shock: true }) : circle(b.x, b.z, b.r);
      add(geo, b.x, b.z, b.rot, { y, solid });
      const front = b.kind === 'kassa' ? 1.8 : b.kind === 'podium' ? 5 : b.r + 1.5;
      glowSpots.push([b.x + Math.sin(b.rot) * front, surfaceY(b.x, b.z), b.z + Math.cos(b.rot) * front, b.kind === 'podium' ? 7 : 4.5, b.kind === 'podium' ? '#d89aff' : '#ffc070']);
    }
    stats.tenten = plan.big.length;
    for (const t of plan.tables) {
      add(t.n === 3 ? shared.t3 : shared.t2, t.x, t.z, t.rot, { y: lowY(t.x, t.z, 2.5), poly: rect(t.x, t.z, 2.9, t.n * 1.2, t.rot), mass: MASS.bank });
    }
    stats.tafels = plan.tables.length;
    for (const b of plan.bins) add(shared.bin, b.x, b.z, 0, { poly: rect(b.x, b.z, 0.3, 0.3, 0), mass: MASS.prullenbak });
    stats.bakken = plan.bins.length;
    // snoeren tussen bomen: één geometrie (statisch)
    const parts = plan.strings.map((l) => stringGeo(l, surfaceY(l.a[0], l.a[1]) + l.h, surfaceY(l.b[0], l.b[1]) + l.h + 0.2 * (hash2(l.b[0], l.b[1], 3) - 0.5), halos));
    if (parts.length) add(mergeGeometries(parts), 0, 0, 0, { y: 0 });
    for (const l of plan.strings) if (l.kind !== 'vlaggetjes') {
      const mx = (l.a[0] + l.b[0]) / 2, mz = (l.a[1] + l.b[1]) / 2;
      glowSpots.push([mx, surfaceY(mx, mz), mz, 4, l.kind === 'lampions' ? '#ff9a6a' : '#ffd08a']);
    }
    stats.snoeren = plan.strings.length;
    if (plan.bridge) {
      const br = plan.bridge, w = level(br.a[0], br.a[1]);
      add(bridgeGeo(br, surfaceY(br.a[0], br.a[1]) + 0.05, surfaceY(br.b[0], br.b[1]) + 0.05, w, halos), 0, 0, 0, { y: 0 });
      const mx = (br.a[0] + br.b[0]) / 2, mz = (br.a[1] + br.b[1]) / 2;
      glowSpots.push([mx, surfaceY(br.a[0], br.a[1]) + 0.1, mz, 5, '#ffcf8a']);
    }
    for (const a of arches) add(archGeo(a.w, atlas), a.x, a.z, a.rot, { y: lowY(a.x, a.z, a.w / 2) });
  }
  if (!items.length) return { group, collisionPolygons, lightMaterial: null, fall: null, step() {}, reset() {}, update() {}, stats };

  // --- één BatchedMesh ---
  const geos = [...new Set(items.map((i) => i.geo))];
  const verts = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const mat = windSway(objectMaterial(atlas.texture), 'bunting'); // vlaggetjes en lampions wapperen (wind.js)
  const mesh = new THREE.BatchedMesh(items.length, verts, 0, mat);
  mesh.name = 'plantsoen-objecten';
  mesh.frustumCulled = false; // omvallende instances (CLAUDE.md)
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.noLift = true; // staat al op surfaceY
  const ids = new Map(geos.map((g) => [g, mesh.addGeometry(g)]));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3();
  const place = (it, angle = 0, dir = null) => {
    Q.setFromAxisAngle(Y, it.rot);
    if (angle && dir) { Q2.setFromAxisAngle(AX.set(dir.z, 0, -dir.x), angle); Q2.multiply(Q); M.compose(V.set(it.x, it.y, it.z), Q2, ONE); }
    else M.compose(V.set(it.x, it.y, it.z), Q, ONE);
    mesh.setMatrixAt(it.id, M);
  };
  for (const it of items) { it.id = mesh.addInstance(ids.get(it.geo)); place(it); }
  group.add(mesh);

  const breakables = items.filter((i) => i.poly);
  const fall = createFallGroup(breakables.length, { place: (i, a, d) => place(breakables[i], a, d), polys: breakables.map((i) => i.poly) });

  // --- lichtvlekken op de grond ('s avonds) ---
  let glowMat = null, glowMesh = null;
  if (glowSpots.length && typeof document !== 'undefined') {
    const pos = [], col = [], uv = [], corner = [], size = [];
    for (const [x, y, z, r, c] of glowSpots) { // vlek op de grond (tegen de klok in van boven: normaal omhoog)
      _c.set(c);
      const q = [[-r, -r, 0, 0], [r, r, 1, 1], [r, -r, 1, 0], [-r, -r, 0, 0], [-r, r, 0, 1], [r, r, 1, 1]];
      for (const [dx, dz, u, v] of q) { pos.push(x + dx, y + 0.05, z + dz); col.push(_c.r, _c.g, _c.b); uv.push(u, v); corner.push(0, 0); size.push(0); }
    }
    for (const [x, y, z, r, c] of halos) { // gloed: hoeken in kijkruimte (vertexshader)
      _c.set(c);
      const q = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, -1, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
      for (const [dx, dy, u, v] of q) { pos.push(x, y, z); col.push(_c.r * 0.8, _c.g * 0.8, _c.b * 0.8); uv.push(u, v); corner.push(dx, dy); size.push(r); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
    glowMat = layerMaterial(new THREE.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), 'MARKING', 3);
    glowMat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aCorner;\nattribute float aSize;')
        .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
mvPosition.xy += aCorner * aSize;
gl_Position = projectionMatrix * mvPosition;`);
    };
    glowMat.customProgramCacheKey = () => 'plantsoen-gloed';
    const gm = glowMesh = new THREE.Mesh(g, glowMat);
    gm.name = 'plantsoen-lichtvlekken';
    gm.renderOrder = 2; gm.visible = false; gm.frustumCulled = false;
    gm.userData.noLift = true;
    group.add(gm);
  }
  const LIGHT_ON = 1.5;
  function update() {
    if (!glowMat) return;
    const k = Math.min(1, mat.emissiveIntensity / LIGHT_ON);
    glowMat.opacity = 0.5 * k;
    glowMesh.visible = k > 0.02;
  }
  return { group, collisionPolygons, lightMaterial: mat, lightOn: LIGHT_ON, fall, step: (dt) => fall.step(dt), reset: () => fall.reset(), update, stats };
}

/**
 * De losse objectgeometrieën (lokale coördinaten) voor tests: dubbelzijdig materiaal, dus geen twee vlakken van één object
 * mogen in hetzelfde vlak overlappen, ook niet rug aan rug (tests/festivalDepth.test.js).
 */
export function festivalPartGeometries() {
  const atlas = createAtlas();
  const stall = (kind, name = 'Test', color = '#c23a2e') => ({ kind, name, color });
  return {
    kraam: kraamGeo(stall('kraam'), atlas), truck: truckGeo(stall('truck'), atlas), bar: barGeo(stall('bar'), atlas),
    spiegeltent: spiegeltentGeo({ r: 7, name: 'Spiegeltent' }, atlas), tent: tentGeo({ r: 4, name: 'Tent', color: '#2f7f8a' }, atlas),
    podium: podiumGeo({}, atlas), kassa: kassaGeo({ name: 'Kassa' }, atlas), boog: archGeo(6, atlas),
    lantaarn: lanternGeo(), bak: binGeo(), tafel: tableGeo(3), terras: terraceGeo(true),
  };
}
