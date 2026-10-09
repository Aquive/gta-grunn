import * as THREE from 'three';
import { filterAdsBySigns } from './lib/signDedupe.js';
import { frontAt, MAX_FRONT } from './lib/signFront.js';
import { SIGN_OFFSET } from './lib/signPlacement.js';
import { findBlindWalls, AD_TEXTS, hash01 } from './lib/billboards.js';

const TEX_W = 512, ROW_H = 160; // atlas: één rij per tekst

/** Canvas-atlas: wit op donkerrood, verweerd (ruis-alpha: krasserige gaten die alphaTest wegsnijdt). */
function adAtlas() {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = ROW_H * AD_TEXTS.length;
  const g = c.getContext('2d');
  g.fillStyle = '#7a1f1f';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  AD_TEXTS.forEach((text, i) => {
    let size = 76;
    g.font = `900 ${size}px Georgia, serif`;
    while (g.measureText(text).width > TEX_W - 40 && size > 20) { size -= 4; g.font = `900 ${size}px Georgia, serif`; }
    g.fillText(text, TEX_W / 2, i * ROW_H + ROW_H / 2);
    g.strokeStyle = '#fff'; g.lineWidth = 4;
    g.strokeRect(10, i * ROW_H + 10, TEX_W - 20, ROW_H - 20);
  });
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = hash01(`n${i}`);
    const w = 0.82 + 0.18 * hash01(`w${i >> 6}`);        // vlekkerige verbleking per blokje
    d[i] *= w; d[i + 1] *= w; d[i + 2] *= w;
    d[i + 3] = n < 0.07 ? 0 : 255;                        // afgebladderde stippen
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Muurreclames op blinde muren: één merged mesh, SIGN_OFFSET (0,15 m) vóór de muur, bij een uitsteeksel er net voor; > MAX_FRONT: weglaten. */
export function buildWallAds(city, signRects = [], frontIndex = null) {
  const group = new THREE.Group();
  // gevelbord wint: muurreclames die een gevelbord overlappen vervallen
  const all = findBlindWalls(city.buildings, city.roads).map((w) => {
    const aw = Math.min(w.width - 1, 5), ah = aw * (ROW_H / TEX_W);
    const y0 = Math.min(w.height - ah - 1, Math.max(3, w.height * 0.5));
    return { ...w, w: aw, y0, y1: y0 + ah };
  });
  const walls = filterAdsBySigns(all, signRects).map((w) => {
    const front = frontIndex ? frontAt(frontIndex, { x: w.x, z: w.z, nx: w.nx, nz: w.nz, half: w.w / 2, y0: w.y0, y1: w.y1 }) : 0;
    return { ...w, dist: SIGN_OFFSET + front, front };
  }).filter((w) => w.front <= MAX_FRONT);
  if (!walls.length) return { group, count: 0 };
  const pos = [], uv = [], idx = [];
  for (const w of walls) {
    const aw = Math.min(w.width - 1, 5), ah = aw * (ROW_H / TEX_W);
    const y0 = Math.min(w.height - ah - 1, Math.max(3, w.height * 0.5));
    const tx = -w.nz, tz = w.nx; // langs de muur
    const cx = w.x + w.nx * w.dist, cz = w.z + w.nz * w.dist;
    const row = AD_TEXTS.indexOf(w.text);
    const v0 = 1 - (row + 1) / AD_TEXTS.length, v1 = 1 - row / AD_TEXTS.length;
    const base = pos.length / 3;
    // hoeken: links-onder, rechts-onder, rechts-boven, links-boven (gezien vanaf buiten: rechts = +t omgekeerd)
    for (const [s, y, u, v] of [[-1, y0, 1, v0], [1, y0, 0, v0], [1, y0 + ah, 0, v1], [-1, y0 + ah, 1, v1]]) {
      pos.push(cx + tx * s * aw / 2, y, cz + tz * s * aw / 2); uv.push(u, v);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ map: adAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'muurreclames';
  group.add(mesh);
  return { group, count: walls.length };
}
