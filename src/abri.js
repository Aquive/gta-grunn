// Abri (bushokje) naar referentiefoto: antraciet stalen frame, plat glazen dak, glazen achterwand met markeringsband,
// vrijstaande reclamevitrine (Abri-formaat 118,5 × 175 cm) links, infovitrine rechts op de achterwand, zitbank aan een balk,
// haltepaal met naambord op de rechter voorhoek. Lokaal assenstelsel: y = 0 op de grond, +z = open voorkant (wegkant),
// x langs de weg. Alles per materiaal samengevoegd: frame (vertexkleuren, instanced), glas (instanced), posters (atlas, merged).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { POSTER_W_M, POSTER_H_M, PLACEHOLDERS } from './lib/abriPosters.js';
import { getAdAtlas } from './adAtlas.js';
import { createCampaignRegistry, placeholderCampaigns, placementRegistry } from './lib/campaigns.js';
import { createSurfaceRegistry, ABRI_SURFACES, abriSurfaceId } from './lib/surfaces.js';
import { assignCampaigns } from './lib/adMix.js';
import { vehiclesV2 } from './lib/vehicleLook.js';

const STEEL = '#3b3f44', STEEL_DARK = '#2c2f33', ALU = '#b8bcbf', STRIPE = '#f2f2f2', SIGN_BOARD = '#e8e8e8', FROST = '#dfe6e8';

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
  if (vehiclesV2()) {
    // zandstraalband op ooghoogte (mat glas, ~20 cm) met een dun streepje erboven, achter- en zijwand
    p.push(bx(B.x0 + 0.04, I.x - I.w / 2 - 0.04, 1.36, 1.56, B.z - 0.007, B.z + 0.007, FROST));
    p.push(bx(B.x0 + 0.04, I.x - I.w / 2 - 0.04, 1.6, 1.625, B.z - 0.007, B.z + 0.007, FROST));
    p.push(bx(S.x - 0.007, S.x + 0.007, 1.36, 1.56, B.z + 0.04, R.z1 - 0.16, FROST));
    p.push(bx(S.x - 0.007, S.x + 0.007, 1.6, 1.625, B.z + 0.04, R.z1 - 0.16, FROST));
  } else {
    // witte gestreepte markeringsband op ooghoogte (achterwand binnen- en buitenkant, zijwand)
    for (const y of [1.42, 1.47, 1.52]) {
      p.push(bx(B.x0 + 0.04, I.x - I.w / 2 - 0.04, y, y + 0.022, B.z - 0.008, B.z + 0.008, STRIPE));
      p.push(bx(S.x - 0.008, S.x + 0.008, y, y + 0.022, B.z + 0.04, R.z1 - 0.16, STRIPE));
    }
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
  const glow = [];
  if (vehiclesV2()) {
    // lichtstrook onder de voorrand van het dak (brandt 's nachts) en een lichtbak-rand rondom de dakplaat
    glow.push(bx(R.x0 + 0.1, R.x1 - 0.1, yTop - 0.07, yTop - 0.04, R.z1 - 0.12, R.z1 - 0.06, '#fff6e0'));
    glow.push(bx(R.x0 + 0.06, R.x1 - 0.06, fy1 - 0.035, fy1 - 0.01, R.z1 + 0.001, R.z1 + 0.006, '#f4f6f6'));
    // DRIS-reisinformatiescherm onder het dak bij de paal: zwarte kast, LED-regels (amber) met lijnnummer en tijd
    const dx = 0.62, dy = 2.05, dz = R.z1 - 0.2, dw = 1.0, dh = 0.32;
    p.push(bx(dx - dw / 2, dx + dw / 2, dy - dh / 2, dy + dh / 2, dz - 0.05, dz + 0.05, '#15171a'));
    for (const hx of [dx - 0.3, dx + 0.3]) p.push(bx(hx - 0.015, hx + 0.015, dy + dh / 2, yTop - 0.04, dz - 0.015, dz + 0.015, STEEL));
    for (let r = 0; r < 3; r++) {
      const y = dy + 0.09 - r * 0.09, len = [0.5, 0.42, 0.56][r];
      for (const sz of [1, -1]) {
        const z = dz + sz * 0.052;
        glow.push(bx(dx - 0.44, dx - 0.37, y - 0.025, y + 0.025, z - 0.002, z + 0.002, '#ffb21a'));            // lijnnummer
        glow.push(bx(dx - 0.33, dx - 0.33 + len, y - 0.018, y + 0.018, z - 0.002, z + 0.002, '#ff9e10'));     // bestemming
        glow.push(bx(dx + 0.33, dx + 0.44, y - 0.022, y + 0.022, z - 0.002, z + 0.002, '#ffb21a'));           // minuten
      }
    }
    // prullenbak (Groningse staande bak, antraciet met lichte rand) tegen de linker achterstaander
    p.push(coloured(new THREE.CylinderGeometry(0.2, 0.19, 0.78, 12).translate(-2.05, 0.39, 0.35), '#33383b'));
    p.push(coloured(new THREE.CylinderGeometry(0.215, 0.215, 0.06, 12).translate(-2.05, 0.8, 0.35), '#8d969b'));
    p.push(coloured(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 10).translate(-2.05, 0.835, 0.35), '#0c0d0e'));
  }
  // `glow` = 1 op de onderdelen die 's nachts branden (props.js: emissive × glow)
  for (const g of p) g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  for (const g of glow) g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
  for (const g of [...p, ...glow]) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'glow'].includes(k)) g.deleteAttribute(k);
  return mergeGeometries([...p, ...glow]);
}

/** Materiaal voor het abri-frame: vertexkleur; delen met `glow` = 1 lichten op met de emissive (daycycle.registerEmissive). */
export function abriFrameMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.55, emissive: '#ffffff', emissiveIntensity: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = glow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vGlow * diffuseColor.rgb * 1.6;');
  };
  m.customProgramCacheKey = () => 'abri-frame-glow';
  return m;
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
/** Dezelfde campagne niet op twee abri's binnen deze afstand (m). */
const ABRI_MIN_DIST = 120;
const INFO_ASSET = Object.freeze({ campaignId: 'info', path: null, placeholder: { title: 'dienstregeling' } });

/**
 * Abri-reclame op de gedeelde reclame-atlas (src/adAtlas.js): campagnes uit `public/campaigns.json`, één surface per
 * postervlak (lib/surfaces.js). `setTargets(...)` registreert de surfaces en meldt de postervlakken aan bij de atlas;
 * die neemt ze bij `build` op in de gedeelde mesh `reclame-posters`. Alleen geladen foto's; zonder foto's de
 * procedurele placeholders. Zonder DOM (tests): effen materiaal, geen atlas.
 */
export function createPosterAtlas(ads = getAdAtlas()) {
  const surfaces = createSurfaceRegistry();
  const idOf = new Map(); // `${abri}:${slot}` → surface-id
  // bekijkmodus (main.js): surface-id van poster `slot` ('front'|'back') van abri `i`
  ads.abriSurfaceIdOf = (i, slot) => idOf.get(`${i}:${slot}`) ?? null;

  function registerSurfaces(targets) {
    const pos = targets.geo.attributes.position, nor = targets.geo.attributes.normal;
    const tpl = Object.fromEntries(ABRI_SURFACES.map((d) => [d.slot, d]));
    for (const q of targets.quads) {
      let id = abriSurfaceId(targets.ids[q.abri], q.slot);
      if (surfaces.get(id)) id = `${id}#${q.abri}`; // twee haltes met dezelfde stopId
      const p = [0, 0, 0];
      for (let k = 0; k < 4; k++) { p[0] += pos.getX(q.start + k) / 4; p[1] += pos.getY(q.start + k) / 4; p[2] += pos.getZ(q.start + k) / 4; }
      const { slot, ...desc } = tpl[q.slot];
      const normal = nor ? [nor.getX(q.start), nor.getY(q.start), nor.getZ(q.start)].map((v) => Math.round(v * 1000) / 1000) : null;
      surfaces.register({ ...desc, id, position: p.map((v) => Math.round(v * 100) / 100), normal });
      q.surfaceId = id;
      idOf.set(`${q.abri}:${q.slot}`, id);
    }
  }

  return {
    material: ads.materials.portrait,
    surfaces,
    /** Registreer de samengevoegde postergeometrie: quads = [{abri, slot, start, uv0}] (start = eerste vertex). */
    setTargets(targets) {
      registerSurfaces(targets);
      const { ids, quads } = targets;
      ads.addSource({
        name: 'abri', format: FORMAT, style: 'abri', geo: targets.geo, surfaces,
        quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId, extra: q.slot === 'info' ? 'info' : undefined })),
        draw: (g, r, a) => drawPlaceholder(g, r, a.placeholder),
        registry: (json) => placementRegistry(json, 'abri'), // alleen campagnes met placement `abri`
        imagesOnly: true, // alleen foto's; geen foto geladen → procedurele placeholders
        fallback: () => createCampaignRegistry(placeholderCampaigns(PLACEHOLDERS, FORMAT)),
        scale: { image: 2, placeholder: 0.75 }, // zelfde maten als de oude abri-atlas: foto's 1024 px breed, placeholders 384 px
        fit: surfaces.fitFor(FORMAT), lit: 1, rough: 0.32,
        extras: { info: { draw: drawInfo, asset: INFO_ASSET } },
        pick(reg, { date, filter, areas }) { // verdeler (lib/adMix.js): voor/achter verschillend, zelfde campagne niet binnen 120 m
          const sites = [], at = [];
          quads.forEach((q, i) => {
            if (q.slot === 'info') return;
            const p = surfaces.get(q.surfaceId)?.position ?? [0, 0, 0];
            at[i] = sites.length;
            sites.push({ key: `abri:${ids[q.abri]}:${q.slot}`, x: p[0], z: p[2] });
          });
          const picks = assignCampaigns(sites, reg.candidates(FORMAT, { date, filter }), { seed: 'abri', minDist: ABRI_MIN_DIST, areasAt: areas?.areasAt, streetAt: areas?.streetAt });
          return quads.map((q, i) => (q.slot === 'info' ? null : picks[at[i]] ?? null));
        },
      });
    },
  };
}
