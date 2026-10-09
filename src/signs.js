import * as THREE from 'three';
import { placeSign, chainStyle, SIGN_HEIGHT, SIGN_Y } from './lib/signPlacement.js';

const ATLAS = 2048;
const CELL_W = 256, CELL_H = 32;
const COLS = ATLAS / CELL_W; // 8
export const MAX_SIGNS = COLS * (ATLAS / CELL_H); // 512

/** Tekent één bord in zijn atlascel; de tekst wordt horizontaal gerekt zodat hij op een bord van `width` m onvervormd staat. */
function drawCell(g, col, row, name, style, width) {
  const x0 = col * CELL_W, y0 = row * CELL_H;
  g.fillStyle = style.bg; g.fillRect(x0, y0, CELL_W, CELL_H);
  g.fillStyle = style.fg; g.globalAlpha = 0.55;
  g.fillRect(x0, y0, CELL_W, 1); g.fillRect(x0, y0 + CELL_H - 1, CELL_W, 1); // dun randje
  g.globalAlpha = 1;
  const sx = (SIGN_HEIGHT / CELL_H) / (width / CELL_W); // m per px verticaal / horizontaal
  let size = 24;
  g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
  const tw = g.measureText(name).width * sx;
  const avail = CELL_W * 0.94;
  if (tw > avail) { size = Math.max(10, Math.floor(size * avail / tw)); g.font = `bold ${size}px Arial, Helvetica, sans-serif`; }
  g.save();
  g.beginPath(); g.rect(x0, y0, CELL_W, CELL_H); g.clip();
  g.translate(x0 + CELL_W / 2, y0 + CELL_H / 2 + 1);
  g.scale(sx, 1);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = style.fg;
  g.fillText(name, 0, 0);
  g.restore();
}

/**
 * Gevelborden voor city.pois: één atlas (2048², 256×32 px per bord, max 512) en één gemergede mesh (1 draw call).
 * @returns {THREE.Group & {userData: {placed: number, skipped: number, capped: number}}}
 */
export function buildSigns(city) {
  const group = new THREE.Group();
  group.name = 'signs';
  const pois = city.pois ?? [];
  const roads = (city.roads ?? []).filter((r) => r.group === 'road' || r.group === 'pedestrian');
  const stats = { placed: 0, skipped: 0, capped: Math.max(0, pois.length - MAX_SIGNS) };
  group.userData = stats;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ATLAS;
  const g = canvas.getContext('2d');
  const pos = [], uv = [], idx = [];

  for (const poi of pois) {
    if (stats.placed >= MAX_SIGNS) break;
    const s = placeSign(poi, city.buildings, roads);
    if (!s) { stats.skipped++; continue; }
    const i = stats.placed++;
    const col = i % COLS, row = Math.floor(i / COLS);
    drawCell(g, col, row, poi.name, chainStyle(poi.name, poi.kind), s.width);

    const rx = s.nz, rz = -s.nx; // rechts gezien vanaf buiten
    const hw = s.width / 2;
    const y0 = SIGN_Y - SIGN_HEIGHT / 2, y1 = SIGN_Y + SIGN_HEIGHT / 2;
    const base = pos.length / 3;
    pos.push(
      s.cx - rx * hw, y0, s.cz - rz * hw,
      s.cx + rx * hw, y0, s.cz + rz * hw,
      s.cx + rx * hw, y1, s.cz + rz * hw,
      s.cx - rx * hw, y1, s.cz - rz * hw,
    );
    const u0 = (col * CELL_W + 0.5) / ATLAS, u1 = ((col + 1) * CELL_W - 0.5) / ATLAS;
    const v1 = 1 - (row * CELL_H + 0.5) / ATLAS, v0 = 1 - ((row + 1) * CELL_H - 0.5) / ATLAS;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  if (!stats.placed) return group;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: true }));
  mesh.frustumCulled = false;
  group.add(mesh);
  return group;
}
