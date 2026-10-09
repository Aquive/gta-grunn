import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Kentekens en taxi-opbouw voor het verkeer: één canvas-atlas, twee extra draw calls.
//  - kentekens: gele NL-plaat (zwarte letters) voor en achter op gewone auto's
//  - taxi: blauwe taxiplaat (lichtblauwe letters) voor en achter en een daklicht "TAXI" over het daklicht van de
//    'taxi'-carrosserie (sedan) uit car-mesh.js
// Zelfde lokale assen als car-mesh.js: -z = voor, y omhoog. De plaat-z hangt af van de carrosserie (bumpervlak).

const W = 512, H = 256;
/** Atlasregio's in canvas-pixels [x0, y0, x1, y1]. */
export const ATLAS = {
  yellow: [0, 0, 512, 96],
  blue: [0, 100, 512, 196],
  sign: [0, 200, 384, 256],
  glass: [400, 210, 500, 250],
};
const PLATE_W = 0.52, PLATE_H = 0.12, PLATE_Y = 0.35, PLATE_Z = 2.125;

/** Zet de uv's (0..1) van een geometrie om naar een atlasregio (CanvasTexture: flipY, dus v = 1 - y/H). */
function toRegion(geo, [x0, y0, x1, y1]) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / W, 1 - (y1 - uv.getY(i) * (y1 - y0)) / H);
  }
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  return g;
}

function plates(region, z) {
  const front = new THREE.PlaneGeometry(PLATE_W, PLATE_H);
  front.rotateY(Math.PI); // kijkt naar -z (voor)
  front.translate(0, PLATE_Y, -z);
  const rear = new THREE.PlaneGeometry(PLATE_W, PLATE_H);
  rear.translate(0, PLATE_Y, z);
  return [toRegion(front, ATLAS[region]), toRegion(rear, ATLAS[region])];
}

/**
 * Gele kentekens (voor + achter) voor gewone auto's op z = ±z. Met z = 1 schaalt de instance-matrix de platen naar de
 * bumper van elke carrosserie (vlakke platen loodrecht op z vervormen niet).
 */
export function plateGeometry(z = PLATE_Z) {
  return mergeGeometries(plates('yellow', z));
}

/**
 * Taxi-opbouw: blauwe kentekens op ±plateZ en een TAXI-daklicht dat het daklicht van de taxi-carrosserie (0,62 × 0,2 ×
 * 0,28 m, top op signTop, z −0,1) net omsluit.
 */
export function taxiGeometry({ plateZ = PLATE_Z, signTop = 1.57 } = {}) {
  const sign = new THREE.BoxGeometry(0.66, 0.22, 0.32);
  sign.translate(0, signTop + 0.005 - 0.11, -0.1);
  return mergeGeometries([...plates('blue', plateZ), toRegion(sign, ATLAS.sign)]);
}

/** Canvas-atlas met beide kentekens, het daklicht en een effen ruitkleur (alleen in de browser). */
export function createPlateTexture() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const plate = ([x0, y0, x1, y1], bg, fg, text) => {
    g.fillStyle = bg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = '#1d3f9e'; g.fillRect(x0, y0, 44, y1 - y0); // EU-strook
    g.fillStyle = '#f3d23a'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('NL', x0 + 22, y1 - 22);
    g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
    g.fillStyle = fg; g.font = 'bold 66px sans-serif';
    g.fillText(text, (x0 + 44 + x1) / 2, (y0 + y1) / 2 + 3);
  };
  plate(ATLAS.yellow, '#f2c318', '#111111', 'GR-050-N');
  plate(ATLAS.blue, '#1747b5', '#d8ecff', 'T-123-XZ');
  const [sx0, sy0, sx1, sy1] = ATLAS.sign;
  g.fillStyle = '#ffd21a'; g.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
  g.fillStyle = '#111111'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('TAXI', (sx0 + sx1) / 2, (sy0 + sy1) / 2 + 2);
  const [gx0, gy0, gx1, gy1] = ATLAS.glass;
  g.fillStyle = '#1b2a3a'; g.fillRect(gx0 - 10, gy0 - 10, gx1 - gx0 + 20, gy1 - gy0 + 20);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Gele kentekens zonder tekst als vertexkleur-geometrie (position/normal/color), om in een bestaande detail-mesh te mergen. */
export function paintedPlateGeometry(color = '#f2c318', z = PLATE_Z) {
  const g = plateGeometry(z);
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
