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

let buildingMats = null;
/** Lazy: de canvas-textuur heeft `document` nodig. */
export function getBuildingMaterials() {
  if (!buildingMats) {
    const map = facadeTexture();
    buildingMats = BRICK_PALETTE.map((c) => new THREE.MeshLambertMaterial({ color: c, map }));
  }
  return buildingMats;
}
export function buildingMaterialIndex(id) { return id % BRICK_PALETTE.length; }
export const BUILDING_MATERIAL_COUNT = BRICK_PALETTE.length;

export const ROAD_COLORS = { road: '#3a3a3c', pedestrian: '#b9a78a', cycleway: '#8c3b2e' };
export const GROUND_COLOR = '#cfc6b4';
export const WATER_COLOR = '#2f6f7a';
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
