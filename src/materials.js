import * as THREE from 'three';

const BRICK_PALETTE = ['#8a4b32', '#9b5a3c', '#7a3f2b', '#b0714f', '#c9b79c', '#e2d8c3', '#6e4a3a', '#a86a4a'];
const buildingMats = BRICK_PALETTE.map((c) => new THREE.MeshLambertMaterial({ color: c }));

export function buildingMaterialIndex(id) { return id % BRICK_PALETTE.length; }
export function buildingMaterialFor(id) { return buildingMats[buildingMaterialIndex(id)]; }
export const BUILDING_MATERIALS = buildingMats;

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
