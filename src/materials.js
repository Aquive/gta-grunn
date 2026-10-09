import * as THREE from 'three';

const BRICK_PALETTE = ['#b5593f', '#c4704f', '#a94e38', '#d08a66', '#e6dccb', '#f1ebe0', '#9c5a44', '#c9825f'];

export function facadeTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); // wit = basiskleur van het materiaal blijft zichtbaar
  g.fillStyle = 'rgba(30,40,60,0.85)'; g.fillRect(40, 28, 48, 64); // raam
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(36, 24, 56, 4); g.fillRect(36, 92, 56, 4); // witte lijsten
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / 6, 1 / 3.2); // één raam per 6 m breed, per verdieping van 3,2 m
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Deterministische hash 0..1 per raam (cel cx,cy) en soort. */
export function windowHash(kind, cx, cy) {
  let h = 2166136261;
  for (const ch of `${kind}:${cx}:${cy}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export const WINDOW_LIT_FRACTION = 0.3;
export const windowLit = (kind, cx, cy) => windowHash(kind, cx, cy) < WINDOW_LIT_FRACTION;

const EMISSIVE_CELLS = 4;
/** Zelfde raamlayout als facadeTexture, maar 4x4 cellen groot; alleen ~30 % van de ramen warmgeel, rest zwart. Zelfde wereldmaat per cel dus zelfde uv. */
export function facadeEmissiveTexture(kind = 'era') {
  const n = EMISSIVE_CELLS;
  const c = document.createElement('canvas');
  c.width = 128 * n; c.height = 128 * n;
  const g = c.getContext('2d');
  g.fillStyle = '#000000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffd890';
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    if (windowLit(kind, cx, cy)) g.fillRect(cx * 128 + 40, cy * 128 + 28, 48, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / (6 * n), 1 / (3.2 * n));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const EMISSIVE = { emissive: '#ffd890', emissiveIntensity: 0 };

let buildingMats = null;
/** Lazy: de canvas-textuur heeft `document` nodig. */
export function getBuildingMaterials() {
  if (!buildingMats) {
    const map = facadeTexture(), emissiveMap = facadeEmissiveTexture('bld');
    buildingMats = BRICK_PALETTE.map((c) => new THREE.MeshLambertMaterial({ color: c, map, emissiveMap, ...EMISSIVE }));
  }
  return buildingMats;
}
export function buildingMaterialIndex(id) { return id % BRICK_PALETTE.length; }
export const BUILDING_MATERIAL_COUNT = BRICK_PALETTE.length;

/** Muurkleur per bouwperiode (3D BAG oorspronkelijkbouwjaar); laatste = onbekend. */
export const ERA_COLORS = ['#8d4a33', '#b5593f', '#a94e38', '#c9b79c', '#d8d2c6', '#b0714f'];
export function eraIndex(bouwjaar) {
  if (!Number.isFinite(bouwjaar)) return 5;
  if (bouwjaar < 1800) return 0;
  if (bouwjaar < 1900) return 1;
  if (bouwjaar < 1945) return 2;
  if (bouwjaar < 1980) return 3;
  return 4;
}

/**
 * Dakkleur [pannen, plat] per driehoek op helling (normaal-y), niet per b3_dak_type: vrijwel alle
 * binnenstadspanden heten 'slanted' terwijl ze ook platte delen hebben, die werden anders rood.
 */
export const ROOF_COLORS = ['#8c3f2c', '#5e5650'];
const FLAT_COS = Math.cos((10 * Math.PI) / 180);
export function roofIndex(normalY) {
  return normalY < FLAT_COS ? 0 : 1;
}

let eraMats = null, roofMats = null;
/** Lazy (canvas). Eén facadeTexture gedeeld door alle bouwperiodes. */
export function getEraMaterials() {
  if (!eraMats) {
    const map = facadeTexture(), emissiveMap = facadeEmissiveTexture('era');
    eraMats = ERA_COLORS.map((color) => new THREE.MeshLambertMaterial({ color, map, emissiveMap, ...EMISSIVE }));
  }
  return eraMats;
}
/** Materialen met verlichte ramen (voor de daycycle). */
export function getLitMaterials() { return [...getBuildingMaterials(), ...getEraMaterials()]; }
export function getRoofMaterials() {
  if (!roofMats) roofMats = ROOF_COLORS.map((color) => new THREE.MeshLambertMaterial({ color }));
  return roofMats;
}

export const ROAD_COLORS = { road: '#3a3a3c', pedestrian: '#b9a78a', cycleway: '#8c3b2e' };
export const GROUND_COLOR = '#cfc6b4';
export const WATER_COLOR = '#3b6e78';
export const GREEN_COLOR = '#5f8f4a';

export function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6b6560';
  g.fillRect(0, 0, 256, 256);
  const size = 16;
  for (let y = 0; y < 256; y += size) {
    for (let x = 0; x < 256; x += size) {
      const off = (y / size) % 2 ? size / 2 : 0;
      const shade = 110 + Math.floor(Math.random() * 40);
      g.fillStyle = `rgb(${shade},${shade - 8},${shade - 14})`;
      g.fillRect(x + off + 1, y + 1, size - 2, size - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.25, 0.25); // 1 textuur per 4 m
  return tex;
}

/** Spitsboogvenster: onderkant y0, hoogte h, breedte w, in tekenmeters. */
function lancet(g, cx, y0, w, h, fill, frame) {
  const shoulder = y0 - h + w * 0.9;
  const path = () => {
    g.beginPath();
    g.moveTo(cx - w / 2, y0);
    g.lineTo(cx - w / 2, shoulder);
    g.quadraticCurveTo(cx - w / 2, shoulder - w * 0.5, cx, y0 - h);
    g.quadraticCurveTo(cx + w / 2, shoulder - w * 0.5, cx + w / 2, shoulder);
    g.lineTo(cx + w / 2, y0);
    g.closePath();
  };
  if (frame) { g.strokeStyle = frame; g.lineWidth = 0.18; path(); g.stroke(); }
  g.fillStyle = fill; path(); g.fill();
}

const SKIN_CACHE = new Map();
const skinTextures = new Map();

/**
 * Procedurele landmark-textuur (256x256). Tekenen gebeurt in meters (g.scale), de repeat zorgt dat
 * één tegel `tw` x `th` meter beslaat; geometrie moet dus uv in meters hebben (zie scaleUv in landmarks.js).
 */
export function skinTexture(kind) {
  if (skinTextures.has(kind)) return skinTextures.get(kind);
  let tw = 6, th = 12;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const paint = (base) => { g.fillStyle = base; g.fillRect(0, 0, tw, th); };
  const hlines = (step, color, lw = 0.05) => {
    g.fillStyle = color;
    for (let y = 0; y < th; y += step) g.fillRect(0, y, tw, lw);
  };
  switch (kind) {
    case 'martinitoren':
    case 'martinikerk': {
      const tall = kind === 'martinitoren';
      th = tall ? 12 : 8;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#d9caa3'); hlines(1.2, '#b9a982');
      lancet(g, tw / 2, tall ? 9 : 6.5, 1.5, tall ? 6 : 4, '#3b3326', '#b9a982');
      break;
    }
    case 'aakerk': {
      th = 12;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#d2b57a'); hlines(0.6, '#b3955c');
      lancet(g, tw / 2, 10.5, 2, 8, '#2f2a24', '#efe2bd');
      break;
    }
    case 'forum': {
      tw = 3; th = 4;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#e3e3df');
      g.fillStyle = '#b4b4b0'; g.fillRect(0, 0, 0.05, th); g.fillRect(0, 0, tw, 0.05); // panelvoegen
      g.fillStyle = '#4a5560';
      g.fillRect(0.55, 0.8, 0.5, 2.4); g.fillRect(1.95, 0.8, 0.5, 2.4);
      break;
    }
    case 'academiegebouw': {
      tw = 4; th = 5.4;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#a94e38'); hlines(0.25, '#8e3f2d', 0.04);
      g.fillStyle = '#f1ede4';
      for (let y = 0; y < th; y += 1.8) g.fillRect(0, y, tw, 0.2); // zandsteen speklagen om de 1,8 m
      g.fillRect(tw / 2 - 0.95, 0.6, 1.9, 4.3); // kozijn: hoog raam op de verdieping
      g.fillStyle = '#2a3140'; g.fillRect(tw / 2 - 0.8, 0.75, 1.6, 4);
      g.fillStyle = '#f1ede4'; g.fillRect(tw / 2 - 0.8, 2.7, 1.6, 0.12); // kalf
      break;
    }
    case 'martinikerk2': {
      tw = 6; th = 25;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#a8553d'); hlines(0.3, '#8a4431', 0.05);
      lancet(g, tw / 2, 22, 2.5, 10, '#2c2a2e', '#d9caa3'); // spitsboograam 2,5 x 10 m
      g.fillStyle = '#d9caa3'; g.fillRect(0, 0, tw, 0.4); g.fillRect(0, th - 3.2, tw, 0.25);
      break;
    }
    case 'korenbeurs': {
      tw = 4; th = 8;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#efe8d8'); hlines(0.5, '#e0d8c3', 0.04);
      g.fillStyle = '#d3cab2'; g.fillRect(0, 0, tw, 0.3); g.fillRect(0, th - 0.2, tw, 0.2);
      g.fillStyle = '#d3cab2'; g.fillRect(tw / 2 - 0.85, 1.5, 1.7, 5);
      g.fillStyle = '#3a3f4a'; g.fillRect(tw / 2 - 0.7, 1.65, 1.4, 4.7);
      break;
    }
    case 'nieuwekerk': {
      tw = 5; th = 18;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#9c4a36'); hlines(0.3, '#7f3a2a', 0.05);
      lancet(g, tw / 2, 14, 1.6, 8, '#2c2a2e', '#d9caa3');
      g.fillStyle = '#d9caa3'; g.fillRect(0, 0, tw, 0.3);
      break;
    }
    case 'prinsenhof': {
      tw = 4; th = 6; // rode baksteen #8c3b2e, witte speklagen om de 1,2 m, kleine ramen
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#8c3b2e'); hlines(0.25, '#762f24', 0.04);
      g.fillStyle = '#f1ede4';
      for (let y = 0; y < th; y += 1.2) g.fillRect(0, y, tw, 0.14);
      g.fillStyle = '#e8e0cf'; g.fillRect(tw / 2 - 0.5, 2.5, 1, 1.6);
      g.fillStyle = '#2a3140'; g.fillRect(tw / 2 - 0.4, 2.6, 0.8, 1.4);
      break;
    }
    case 'ub': {
      tw = 6; th = 3.4; // roodbruine baksteen #9b4a3c, witte betonbanden per verdieping, doorlopende raamstrook
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#9b4a3c'); hlines(0.25, '#823d31', 0.04);
      g.fillStyle = '#2a3340'; g.fillRect(0, 0.75, tw, 1.5);
      g.fillStyle = '#d9d6cc'; g.fillRect(0, 0.7, tw, 0.06); g.fillRect(0, 2.25, tw, 0.06);
      g.fillStyle = '#4a5666'; for (let x = 0; x < tw; x += 1.5) g.fillRect(x, 0.75, 0.05, 1.5); // stijlen
      g.fillStyle = '#ece8de'; g.fillRect(0, 2.95, tw, 0.45); // betonband op verdiepingshoogte
      break;
    }
    case 'stadhuis': {
      tw = 5; th = 6;
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#f1ede4');
      g.fillStyle = '#d6d0c2'; g.fillRect(0, 0, tw, 0.08);
      g.fillStyle = '#c6c0b0'; g.fillRect(tw / 2 - 0.95, 0.9, 1.9, 4.2);
      g.fillStyle = '#2a3140'; g.fillRect(tw / 2 - 0.8, 1, 1.6, 4);
      break;
    }
    case 'station': {
      tw = 4.5; th = 5.5; // neorenaissance: rode baksteen, zandstenen banden, rondboogvenster 3 m hoog
      g.setTransform(256 / tw, 0, 0, 256 / th, 0, 0);
      paint('#8c3b2e'); hlines(0.25, '#76301f', 0.04);
      g.fillStyle = '#d9cfb8'; g.fillRect(0, 0, tw, 0.35); g.fillRect(0, th - 0.9, tw, 0.25); // banden
      const ww = 1.8, wy0 = th - 1.2, wy1 = wy0 - 3, cx = tw / 2; // onderkant 1,2 m boven de tegelvoet
      const arch = (w, grow) => {
        g.beginPath();
        g.moveTo(cx - w / 2, wy0 + grow); g.lineTo(cx - w / 2, wy1 + w / 2);
        g.arc(cx, wy1 + w / 2, w / 2, Math.PI, 0); g.lineTo(cx + w / 2, wy0 + grow); g.closePath(); g.fill();
      };
      g.fillStyle = '#d9cfb8'; arch(ww + 0.36, 0.1); // zandstenen omlijsting
      g.fillStyle = '#26303b'; arch(ww, 0);
      g.fillStyle = '#d9cfb8'; g.fillRect(cx - 0.04, wy1 + ww / 2, 0.08, 3 - ww / 2); g.fillRect(cx - ww / 2, wy0 - 1.1, ww, 0.07); // roedes
      break;
    }
    default:
      g.fillStyle = '#cccccc'; g.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / tw, 1 / th);
  tex.colorSpace = THREE.SRGBColorSpace;
  skinTextures.set(kind, tex);
  return tex;
}

export function skinMaterial(kind) {
  if (!SKIN_CACHE.has(kind)) SKIN_CACHE.set(kind, new THREE.MeshLambertMaterial({ map: skinTexture(kind) }));
  return SKIN_CACHE.get(kind);
}

export const QUAY_COLOR = '#5a4034';
/** Baksteen met voegen voor kademuren; uv in meters (1 m × 1 m = 4 stenen × 8 lagen). Wit/grijs: kleur komt van het materiaal. */
export function quayTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#9a9288'; // voeg
  g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 16 : 0;
    for (let col = -1; col < 5; col++) {
      const v = 205 + ((row * 7 + col * 13) % 5) * 10; // lichte variatie per steen
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
/** Tileable hoogteruis (som van sinussen met gehele frequenties) -> normal-map, 256x256. */
let waterNormal = null;
export function waterNormalTexture() {
  if (waterNormal) return waterNormal;
  const N = 256, h = new Float32Array(N * N);
  const waves = [[3, 1, 0.5], [2, 5, 0.9], [7, 3, 2.1], [5, 11, 4.0], [13, 6, 1.3], [9, 17, 5.2]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (const [fx, fy, ph] of waves) v += Math.sin(((fx * x + fy * y) / N) * 2 * Math.PI + ph) / Math.hypot(fx, fy);
    h[y * N + x] = v;
  }
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 12, dy = (at(x, y + 1) - at(x, y - 1)) * 12;
    const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  waterNormal = new THREE.CanvasTexture(c);
  waterNormal.wrapS = waterNormal.wrapT = THREE.RepeatWrapping;
  return waterNormal;
}
/** uv-scroll 0,02 per seconde. */
export function scrollWater(dt) {
  if (!waterNormal) return;
  waterNormal.offset.x = (waterNormal.offset.x + 0.02 * dt) % 1;
}
export const WATER_UV_METERS = 8; // één normal-map tegel per 8 m
