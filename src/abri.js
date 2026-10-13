// Abri (bushokje) naar referentiefoto: antraciet stalen frame, plat glazen dak, glazen achterwand met markeringsband,
// vrijstaande reclamevitrine (Abri-formaat 118,5 × 175 cm) links, infovitrine rechts op de achterwand, zitbank aan een balk,
// haltepaal met naambord op de rechter voorhoek. Lokaal assenstelsel: y = 0 op de grond, +z = open voorkant (wegkant),
// x langs de weg. Alles per materiaal samengevoegd: frame (vertexkleuren, instanced), glas (instanced), posters (atlas, merged).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { POSTER_W_M, POSTER_H_M, PLACEHOLDERS } from './lib/abriPosters.js';
import { packAtlas, fitRect } from './lib/adAtlas.js';
import { createCampaignRegistry, placeholderCampaigns } from './lib/campaigns.js';
import { createSurfaceRegistry, ABRI_SURFACES, abriSurfaceId } from './lib/surfaces.js';

const STEEL = '#3b3f44', STEEL_DARK = '#2c2f33', ALU = '#b8bcbf', STRIPE = '#f2f2f2', SIGN_BOARD = '#e8e8e8';

/** Afmetingen (m), gedeeld met plaatsing en botsing. */
export const ABRI = {
  roof: { x0: -2.3, x1: 1.55, z0: -0.8, z1: 0.78, y: 2.42 },
  back: { x0: -0.95, x1: 1.45, z: -0.65 },
  side: { x: 1.45 },
  vitrine: { x: -1.62, z: -0.42, w: POSTER_W_M + 0.14, h: POSTER_H_M + 0.15, d: 0.09, y0: 0.14 },
  info: { x: 1.0, z: -0.62, w: 0.74, h: 1.08, y0: 1.0 },
  pole: { x: 1.62, z: 0.7, top: 3.25, r: 0.045 },
  // naambord: aan beide kanten van de paal een eigen bord, `gap` vrij van het paaloppervlak, `t` dik
  sign: { w: 1.0, h: 0.5, y: 2.88, gap: 0.015, t: 0.014 },
};
/** Botsingsrechthoek in lokale coördinaten: middelpunt-x en halve maten. */
export const ABRI_FOOTPRINT = { cx: (ABRI.roof.x0 + ABRI.roof.x1) / 2, halfW: (ABRI.roof.x1 - ABRI.roof.x0) / 2, halfL: 0.8 };

function coloured(geo, colour) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(colour);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
/** Doos tussen twee hoekpunten (x0..x1, y0..y1, z0..z1). */
const bx = (x0, x1, y0, y1, z0, z1, colour) =>
  coloured(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), colour);

/** Stalen frame + bank + markeringsband + vitrinekasten + haltepaal: één geometrie met vertexkleuren. */
export function abriFrameGeometry() {
  const { roof: R, back: B, side: S, vitrine: V, info: I, pole: P, sign: N } = ABRI;
  const p = [], t = 0.07; // profieldikte
  const yTop = R.y;
  // staanders: achter links/rechts, voor rechts (links draagt de vitrine-zijde het dak via de achterstaander + overstek)
  for (const [x, z] of [[B.x0, B.z], [S.x, B.z], [S.x, R.z1 - 0.12]]) p.push(bx(x - t / 2, x + t / 2, 0, yTop, z - t / 2, z + t / 2, STEEL));
  // dakrand rondom (fascia) + twee dwarsliggers + langsligger boven de achterwand
  const fy0 = yTop - 0.04, fy1 = yTop + 0.1;
  p.push(bx(R.x0, R.x1, fy0, fy1, R.z1 - 0.06, R.z1, STEEL), bx(R.x0, R.x1, fy0, fy1, R.z0, R.z0 + 0.06, STEEL));
  p.push(bx(R.x0, R.x0 + 0.06, fy0, fy1, R.z0, R.z1, STEEL), bx(R.x1 - 0.06, R.x1, fy0, fy1, R.z0, R.z1, STEEL));
  for (const x of [B.x0, (B.x0 + S.x) / 2 + 0.4]) p.push(bx(x - 0.025, x + 0.025, yTop - 0.03, yTop + 0.06, R.z0, R.z1, STEEL));
  p.push(bx(B.x0, S.x, yTop - 0.14, yTop - 0.02, B.z - 0.04, B.z + 0.04, STEEL));
  p.push(bx(S.x - 0.035, S.x + 0.035, yTop - 0.14, yTop - 0.02, B.z, R.z1 - 0.12, STEEL)); // ligger boven zijwand
  // onderregel achterwand en zijwand
  p.push(bx(B.x0, S.x, 0.06, 0.12, B.z - 0.03, B.z + 0.03, STEEL), bx(S.x - 0.03, S.x + 0.03, 0.06, 0.12, B.z, R.z1 - 0.12, STEEL));
  // dunne glasprofielen tussen de panelen
  const panelW = (S.x - B.x0) / 3;
  for (let k = 1; k < 3; k++) { const x = B.x0 + k * panelW; p.push(bx(x - 0.012, x + 0.012, 0.12, yTop - 0.14, B.z - 0.015, B.z + 0.015, STEEL)); }
  // witte gestreepte markeringsband op ooghoogte (achterwand binnen- en buitenkant, zijwand)
  for (const y of [1.42, 1.47, 1.52]) {
    p.push(bx(B.x0 + 0.04, I.x - I.w / 2 - 0.04, y, y + 0.022, B.z - 0.008, B.z + 0.008, STRIPE));
    p.push(bx(S.x - 0.008, S.x + 0.008, y, y + 0.022, B.z + 0.04, R.z1 - 0.16, STRIPE));
  }
  // bank: draagbalk langs de achterwand + aluminium zitting met twee beugels
  p.push(bx(B.x0, S.x, 0.4, 0.48, B.z + 0.03, B.z + 0.11, STEEL));
  const s0 = -0.3, s1 = 0.85;
  p.push(bx(s0, s1, 0.48, 0.52, B.z + 0.09, B.z + 0.42, ALU));
  p.push(bx(s0, s1, 0.44, 0.52, B.z + 0.40, B.z + 0.43, ALU)); // afgezette voorrand
  for (const x of [s0 + 0.08, s1 - 0.08]) {
    p.push(bx(x - 0.015, x + 0.015, 0.52, 0.62, B.z + 0.11, B.z + 0.14, ALU), bx(x - 0.015, x + 0.015, 0.6, 0.63, B.z + 0.11, B.z + 0.3, ALU), bx(x - 0.015, x + 0.015, 0.52, 0.63, B.z + 0.27, B.z + 0.3, ALU));
  }
  // reclamevitrine: dikke kast met omlijsting en twee voetjes
  const vx0 = V.x - V.w / 2, vx1 = V.x + V.w / 2, vy1 = V.y0 + V.h;
  p.push(bx(vx0, vx1, V.y0, vy1, V.z - V.d / 2 + 0.012, V.z + V.d / 2 - 0.012, STEEL_DARK)); // kern
  const fw = 0.06, fz0 = V.z - V.d / 2, fz1 = V.z + V.d / 2;
  p.push(bx(vx0, vx0 + fw, V.y0, vy1, fz0, fz1, STEEL), bx(vx1 - fw, vx1, V.y0, vy1, fz0, fz1, STEEL));
  p.push(bx(vx0, vx1, V.y0, V.y0 + fw, fz0, fz1, STEEL), bx(vx0, vx1, vy1 - fw, vy1, fz0, fz1, STEEL));
  for (const x of [vx0 + 0.2, vx1 - 0.2]) p.push(bx(x - 0.12, x + 0.12, 0, V.y0, V.z - 0.07, V.z + 0.07, STEEL));
  // infovitrine op de achterwand (binnenkant), smalle kast
  const ix0 = I.x - I.w / 2, ix1 = I.x + I.w / 2, iy1 = I.y0 + I.h;
  p.push(bx(ix0, ix1, I.y0, iy1, B.z + 0.01, I.z + 0.035, STEEL));
  // haltepaal met naambord-drager (bord zelf zit in de bordenmesh)
  p.push(coloured(new THREE.CylinderGeometry(P.r - 0.005, P.r, P.top, 8).translate(P.x, P.top / 2, P.z), STEEL));
  // twee borden (voor/achter de paal, dwars op de weg) met elk twee klembeugels naar de paal
  const b0 = P.r + N.gap, b1 = b0 + N.t;
  for (const s of [1, -1]) {
    const [x0, x1] = s > 0 ? [P.x + b0, P.x + b1] : [P.x - b1, P.x - b0];
    p.push(bx(x0, x1, N.y - N.h / 2 - 0.02, N.y + N.h / 2 + 0.02, P.z - N.w / 2 - 0.02, P.z + N.w / 2 + 0.02, SIGN_BOARD));
    const [c0, c1] = s > 0 ? [P.x, P.x + b0] : [P.x - b0, P.x];
    for (const y of [N.y - N.h / 2 + 0.04, N.y + N.h / 2 - 0.04]) p.push(bx(c0, c1, y - 0.015, y + 0.015, P.z - 0.02, P.z + 0.02, STEEL));
  }
  return mergeGeometries(p);
}

/** Glas: drie panelen achterwand, zijwand rechts, dakplaat. */
export function abriGlassGeometry() {
  const { roof: R, back: B, side: S } = ABRI;
  return mergeGeometries([
    new THREE.BoxGeometry(S.x - B.x0, R.y - 0.26, 0.012).translate((B.x0 + S.x) / 2, 0.12 + (R.y - 0.26) / 2, B.z),
    new THREE.BoxGeometry(0.012, R.y - 0.26, R.z1 - 0.12 - B.z).translate(S.x, 0.12 + (R.y - 0.26) / 2, (B.z + R.z1 - 0.12) / 2),
    new THREE.BoxGeometry(R.x1 - R.x0 - 0.1, 0.02, R.z1 - R.z0 - 0.1).translate((R.x0 + R.x1) / 2, R.y + 0.03, (R.z0 + R.z1) / 2),
  ].map((g) => g.toNonIndexed()));
}

/**
 * Posterquads per abri in lokale coördinaten: reclame voor (+z) en achter (-z), info (+z).
 * @returns {{slot: 'front'|'back'|'info', geo: THREE.PlaneGeometry}[]}
 */
export function abriPosterQuads() {
  const { vitrine: V, info: I } = ABRI;
  const cy = V.y0 + V.h / 2, off = V.d / 2 + 0.003;
  const front = new THREE.PlaneGeometry(POSTER_W_M, POSTER_H_M).translate(V.x, cy, V.z + off);
  const back = new THREE.PlaneGeometry(POSTER_W_M, POSTER_H_M).rotateY(Math.PI).translate(V.x, cy, V.z - off);
  const ih = I.h - 0.08, iw = ih * (POSTER_W_M / POSTER_H_M);
  const info = new THREE.PlaneGeometry(iw, ih).translate(I.x, I.y0 + I.h / 2, I.z + 0.04);
  return [{ slot: 'front', geo: front }, { slot: 'back', geo: back }, { slot: 'info', geo: info }];
}

/**
 * Naambord-quads dwars op de weg bovenaan de haltepaal, lokaal: één op de buitenkant van elk bord (+x en -x van de paal),
 * dus vrij van de paal. Beide zijn van hun eigen kant gezien niet gespiegeld (u loopt naar rechts voor de kijker).
 */
export function abriSignQuads() {
  const { pole: P, sign: N } = ABRI;
  const off = P.r + N.gap + N.t + 0.002;
  const a = new THREE.PlaneGeometry(N.w, N.h).rotateY(Math.PI / 2).translate(P.x + off, N.y, P.z);
  const b = new THREE.PlaneGeometry(N.w, N.h).rotateY(-Math.PI / 2).translate(P.x - off, N.y, P.z);
  return [a, b];
}

// ---------- posteratlas (browser) ----------

export function drawPlaceholder(g, r, d) {
  const { x, y, w, h } = r;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  const grad = g.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, d.bg); grad.addColorStop(1, shade(d.bg, -0.35));
  g.fillStyle = grad; g.fillRect(x, y, w, h);
  const u = w / 100; // 1 eenheid = 1 % van de breedte
  g.fillStyle = d.accent;
  if (d.kind === 'game') { // schuine strepen + ster
    g.globalAlpha = 0.25;
    for (let k = -4; k < 12; k++) { g.beginPath(); g.moveTo(x + k * 14 * u, y + h); g.lineTo(x + k * 14 * u + 60 * u, y + h * 0.45); g.lineTo(x + k * 14 * u + 66 * u, y + h * 0.45); g.lineTo(x + k * 14 * u + 6 * u, y + h); g.fill(); }
    g.globalAlpha = 1;
  } else if (d.kind === 'koek') { // plak koek met spikkels
    g.fillStyle = d.accent; roundRect(g, x + 18 * u, y + h * 0.5, 64 * u, 34 * u, 4 * u); g.fill();
    g.fillStyle = shade(d.bg, 0.15); for (let k = 0; k < 14; k++) g.fillRect(x + (22 + (k * 37) % 58) * u, y + h * 0.5 + (4 + (k * 13) % 26) * u, 2.4 * u, 2.4 * u);
  } else if (d.kind === 'fiets') { // twee wielen
    g.strokeStyle = d.accent; g.lineWidth = 3 * u;
    for (const cx of [32, 68]) { g.beginPath(); g.arc(x + cx * u, y + h * 0.62, 15 * u, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(x + 32 * u, y + h * 0.62); g.lineTo(x + 50 * u, y + h * 0.62); g.lineTo(x + 68 * u, y + h * 0.62); g.lineTo(x + 58 * u, y + h * 0.5); g.lineTo(x + 40 * u, y + h * 0.5); g.closePath(); g.stroke();
  } else { // zon/cirkel + golflijnen
    g.globalAlpha = 0.85; g.beginPath(); g.arc(x + 70 * u, y + h * 0.58, 26 * u, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = d.ink; g.lineWidth = 1.6 * u; g.globalAlpha = 0.5;
    for (let k = 0; k < 4; k++) { g.beginPath(); for (let s = 0; s <= 20; s++) { const px = x + s * 5 * u, py = y + h * (0.72 + k * 0.04) + Math.sin(s * 0.9 + k) * 1.5 * u; s ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
    g.globalAlpha = 1;
  }
  g.fillStyle = d.ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  fitText(g, d.title.toUpperCase(), x + 8 * u, y + h * 0.12, 84 * u, 9 * u, '700');
  g.fillStyle = d.accent;
  fitText(g, d.big, x + 7 * u, y + h * 0.3, 86 * u, 26 * u, '900');
  g.fillStyle = d.ink;
  fitText(g, d.sub, x + 8 * u, y + h * 0.93, 84 * u, 5.5 * u, '600');
  g.fillStyle = d.accent; g.fillRect(x + 8 * u, y + h * 0.33, 30 * u, 1.6 * u);
  g.restore();
}

function drawInfo(g, r) {
  const { x, y, w, h } = r, u = w / 100;
  g.fillStyle = '#f7f7f4'; g.fillRect(x, y, w, h);
  g.fillStyle = '#1d3b6e'; g.fillRect(x, y, w, 14 * u);
  g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle';
  fitText(g, 'DIENSTREGELING', x + 6 * u, y + 7 * u, 88 * u, 8 * u, '800');
  g.fillStyle = '#f5c400'; g.fillRect(x, y + 14 * u, w, 2 * u);
  g.fillStyle = '#26292c';
  const lines = ['Lijn 1  Station – Zernike', 'Lijn 3  Lewenborg', 'Lijn 5  Vinkhuizen', 'Lijn 15 Beijum', 'Lijn 61 Hoogkerk'];
  lines.forEach((t, k) => fitText(g, t, x + 6 * u, y + (24 + k * 9) * u, 88 * u, 5 * u, '700'));
  g.fillStyle = '#9aa0a6';
  for (let row = 0; row < 18; row++) for (let col = 0; col < 6; col++) g.fillRect(x + (6 + col * 15) * u, y + (72 + row * 4.6) * u, 10 * u, 1.6 * u);
  g.strokeStyle = '#1d3b6e'; g.lineWidth = 0.8 * u; g.strokeRect(x + 6 * u, y + h - 34 * u, 88 * u, 28 * u); // netkaartje
  g.beginPath(); g.moveTo(x + 10 * u, y + h - 10 * u); g.lineTo(x + 40 * u, y + h - 26 * u); g.lineTo(x + 70 * u, y + h - 14 * u); g.lineTo(x + 90 * u, y + h - 28 * u); g.stroke();
}

function fitText(g, text, x, y, maxW, size, weight) {
  let s = size;
  g.font = `${weight} ${s}px "Arial Black", Arial, sans-serif`;
  while (g.measureText(text).width > maxW && s > 6) g.font = `${weight} ${--s}px "Arial Black", Arial, sans-serif`;
  g.fillText(text, x, y);
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function shade(hex, k) { const c = new THREE.Color(hex); return '#' + (k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#ffffff'), k)).getHexString(); }

const FORMAT = 'poster_abri';
const INFO_ASSET = Object.freeze({ campaignId: 'info', path: null, placeholder: { title: 'dienstregeling' } });

/** Laad een afbeelding (cache per assetpad: identieke posters maar één keer); null bij een fout. */
const imageCache = new Map();
function loadImage(path) {
  if (!imageCache.has(path)) {
    imageCache.set(path, new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => { console.warn(`reclame: ${path} niet geladen`); ok(null); };
      im.src = path.split('/').map(encodeURIComponent).join('/');
    }));
  }
  return imageCache.get(path);
}

/**
 * Posteratlas + materiaal voor de abri-reclame (generiek reclamesysteem, zie docs/map.md): campagnes uit
 * `public/campaigns.json` (lib/campaigns.js), atlas per formaat (lib/adAtlas.js), één surface per postervlak
 * (lib/surfaces.js). `setTargets(...)` registreert de surfaces en zet de UV's per abri; zonder geladen campagne-assets
 * blijven de procedurele placeholders staan. Zonder DOM (tests): effen materiaal, geen atlas.
 */
export function createPosterAtlas() {
  const hasDom = typeof document !== 'undefined';
  // Tot de campagnes geladen zijn blijft de vitrine donker (effen), zodat de placeholders niet even oplichten.
  const material = new THREE.MeshStandardMaterial({ color: '#202326', roughness: 0.32, metalness: 0, emissive: '#000000', emissiveIntensity: 0 });
  const surfaces = createSurfaceRegistry();
  let targets = null; // { ids, geo, quads: [{abri, slot, start, uv0, surfaceId}] }
  let layout = null, campaigns = null, slotOf = new Map(); // asset → atlasslot; laatste slot = dienstregeling

  /** entries = [{asset, image|null}] in atlasvolgorde; image null = placeholder-ontwerp. */
  function paint(entries, registry) {
    campaigns = registry;
    slotOf = new Map(entries.map((e, i) => [e.asset, i]));
    const images = entries.some((e) => e.image);
    // zelfde maten als de oude abri-atlas: foto's 1024 px breed (2 × het §4-slot), placeholders 384 px
    layout = packAtlas([{ format: FORMAT, count: entries.length + 1 }], { scale: images ? 2 : 0.75, maxSize: 4096 });
    const fit = surfaces.size ? surfaces.fitFor(FORMAT) : 'cover';
    const c = document.createElement('canvas');
    c.width = layout.width; c.height = layout.height;
    const g = c.getContext('2d');
    g.fillStyle = '#202326'; g.fillRect(0, 0, c.width, c.height);
    entries.forEach((e, i) => {
      const r = layout.rect(FORMAT, i);
      if (e.image) {
        const k = fitRect(e.image.naturalWidth, e.image.naturalHeight, r.w, r.h, fit);
        g.drawImage(e.image, k.sx, k.sy, k.sw, k.sh, r.x + k.dx, r.y + k.dy, k.dw, k.dh);
      } else drawPlaceholder(g, r, e.asset.placeholder);
    });
    drawInfo(g, layout.rect(FORMAT, entries.length));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const old = material.map;
    material.color.set('#ffffff'); material.emissive.set('#ffffff');
    material.map = tex; material.emissiveMap = tex; material.needsUpdate = true;
    old?.dispose();
    applyUVs();
  }

  function registerSurfaces() {
    const pos = targets.geo.attributes.position;
    const tpl = Object.fromEntries(ABRI_SURFACES.map((d) => [d.slot, d]));
    for (const q of targets.quads) {
      let id = abriSurfaceId(targets.ids[q.abri], q.slot);
      if (surfaces.get(id)) id = `${id}#${q.abri}`; // twee haltes met dezelfde stopId
      const p = [0, 0, 0];
      for (let k = 0; k < 4; k++) { p[0] += pos.getX(q.start + k) / 4; p[1] += pos.getY(q.start + k) / 4; p[2] += pos.getZ(q.start + k) / 4; }
      const { slot, ...desc } = tpl[q.slot];
      surfaces.register({ ...desc, id, position: p.map((v) => Math.round(v * 100) / 100) });
      q.surfaceId = id;
    }
  }

  function applyUVs() {
    if (!targets || !layout) return;
    const uvAttr = targets.geo.attributes.uv;
    const infoSlot = slotOf.size;
    const picks = new Map();
    for (const q of targets.quads) {
      let asset = INFO_ASSET, idx = infoSlot;
      if (q.slot !== 'info') {
        const key = `abri:${targets.ids[q.abri]}`;
        if (!picks.has(key)) picks.set(key, campaigns.pickFor(key, { format: FORMAT, count: 2, filter: (a) => slotOf.has(a) }));
        const [front, back] = picks.get(key);
        asset = (q.slot === 'front' ? front : back ?? front) ?? null;
        idx = asset ? slotOf.get(asset) : infoSlot;
      }
      surfaces.assign(q.surfaceId, asset);
      const r = layout.uv(FORMAT, idx);
      for (let k = 0; k < 4; k++) {
        const u = q.uv0[k * 2], v = q.uv0[k * 2 + 1];
        uvAttr.setXY(q.start + k, u ? r.u1 : r.u0, v ? r.v1 : r.v0);
      }
    }
    uvAttr.needsUpdate = true;
  }

  function usePlaceholders() {
    const reg = createCampaignRegistry(placeholderCampaigns(PLACEHOLDERS, FORMAT));
    paint(reg.assets(FORMAT).map((asset) => ({ asset, image: null })), reg);
  }

  if (hasDom) {
    fetch('campaigns.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((json) => {
        const reg = createCampaignRegistry(json);
        for (const e of reg.errors) console.warn(`reclame: ${e}`);
        const list = reg.assets(FORMAT).filter((a) => a.path);
        return Promise.all(list.map((a) => loadImage(a.path))).then((ims) => {
          const entries = list.map((asset, i) => ({ asset, image: ims[i] })).filter((e) => e.image);
          if (entries.length) paint(entries, reg); else usePlaceholders(); // geen posters: placeholders pas nu
        });
      });
    if (new URLSearchParams(location.search).get('debug') === '1') {
      window.__ads = {
        surfaces,
        get campaigns() { return campaigns; },
        list: () => surfaces.debugList(),
        get: (id) => surfaces.debugList().find((s) => s.id === id) ?? null,
        near: (x, z, r = 30) => { const all = surfaces.debugList(); return surfaces.near(x, z, r).map((s) => all.find((d) => d.id === s.id)); },
      };
    }
  } else material.color.set('#7a5aa8');

  return {
    material,
    surfaces,
    get posterCount() { return slotOf.size; },
    /** Registreer de samengevoegde postergeometrie: quads = [{abri, slot, start, uv0}] (start = eerste vertex). */
    setTargets(t) { targets = t; registerSurfaces(); applyUVs(); },
  };
}
