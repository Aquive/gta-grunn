import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCarMesh, carProfile } from './car-mesh.js';
import { glowLayout, POLICE_KINDS, BAR_WIDTH, ATLAS, RECTS, SPAN_Y, HOOD_SPAN, COLORS, faceClass, livUV, lampLayout } from './lib/policeLivery.js';

// Politieauto-carrosserieën: de generieke autovormen uit car-mesh.js (stationwagon, compacte MPV, bestelbus) samengevoegd tot
// één geometrie per soort (vertexkleur voor ruiten/banden/lampen, UV's naar de striping-atlas voor de lak).
// Eén atlas-canvas met een tegel per carrosserie, één materiaal; zwaailichten zijn aparte, losse blokken (lib/policeLivery.lampLayout).

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();

/** Eén mesh uit de auto -> niet-geïndexeerde geometrie met position/normal/uv/color in autoruimte. */
function bakeMesh(mesh, kindIndex, kind, p) {
  const src = mesh.geometry;
  const g = src.index ? src.toNonIndexed() : src.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  g.applyMatrix4(mesh.matrixWorld);
  const pos = g.attributes.position, n = pos.count;
  const uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  const paint = mesh.userData.carPart === 'paint';
  const mc = paint ? new THREE.Color('#ffffff') : mesh.material.color;
  for (let i = 0; i < n; i++) { col[i * 3] = mc.r; col[i * 3 + 1] = mc.g; col[i * 3 + 2] = mc.b; }
  for (let t = 0; t < n; t += 3) {
    _a.fromBufferAttribute(pos, t); _b.fromBufferAttribute(pos, t + 1); _c.fromBufferAttribute(pos, t + 2);
    _n.subVectors(_b, _a).cross(_c.clone().sub(_a)).normalize();
    const cls = paint ? faceClass([_n.x, _n.y, _n.z], { y: (_a.y + _b.y + _c.y) / 3, z: (_a.z + _b.z + _c.z) / 3 }, p) : 'plain';
    for (let k = 0; k < 3; k++) {
      const v = [_a, _b, _c][k];
      const [u, w] = livUV(kindIndex, cls, v.x, v.y, v.z, p, kind);
      uv[(t + k) * 2] = u; uv[(t + k) * 2 + 1] = w;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function plainBox(w, h, d, x, y, z, color, kindIndex, kind, p) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, c = new THREE.Color(color);
  const col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const [u, v] = livUV(kindIndex, 'plain', 0, 0, 0, p, kind);
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); uv[i * 2] = u; uv[i * 2 + 1] = v; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Geometrie van één politieauto (carrosserie `kind`, lichtbalktype `bar`); voorkant = -z. Zonder zwaailichten zelf. */
export function createPoliceBodyGeometry(kind, bar = 'full') {
  const kindIndex = POLICE_KINDS.indexOf(kind);
  if (kindIndex < 0) throw new Error(`onbekende politiecarrosserie: ${kind}`);
  const p = carProfile(kind);
  const car = createCarMesh(kind);
  car.group.updateMatrixWorld(true);
  const parts = [];
  car.group.traverse((o) => { if (o.isMesh) parts.push(bakeMesh(o, kindIndex, kind, p)); });
  const lamps = lampLayout(p, bar), roof = lamps.find((l) => l.part === 'roof');
  const bw = BAR_WIDTH[bar];
  parts.push(plainBox(bw + 0.04, 0.07, roof.size[2] + 0.06, 0, p.H + 0.035, roof.pos[2], '#202226', kindIndex, kind, p)); // voet van de balk
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  merged.computeBoundingBox();
  return merged;
}

/** Zwaailicht-instanties van één eenheid: [{side:'L'|'R', matrix}] in autoruimte (translate + schaal van een eenheidsblok). */
export function policeLampMatrices(kind, bar) {
  const m = new THREE.Matrix4();
  return lampLayout(carProfile(kind), bar).map((l) => ({
    side: l.side, part: l.part,
    matrix: m.clone().compose(new THREE.Vector3(...l.pos), new THREE.Quaternion(), new THREE.Vector3(...l.size)),
  }));
}

/** Tekent de striping-atlas (alle carrosserieën) op een 2D-context (canvas of test-dubbel). */
export function drawPoliceAtlas(ctx) {
  ctx.fillStyle = COLORS.white; ctx.fillRect(0, 0, ATLAS.w, ATLAS.h);
  POLICE_KINDS.forEach((kind, ki) => {
    const p = carProfile(kind), span = SPAN_Y[kind], y0 = ki * ATLAS.tileH;
    // flank: voorkant rechts (frontOnRight) of links
    for (const [rect, frontOnRight] of [[RECTS.sideR, true], [RECTS.sideL, false]]) {
      const [rx, ry, rw, rh] = rect;
      const X = (z) => rx + rw * (frontOnRight ? 1 - (z + p.L / 2) / p.L : (z + p.L / 2) / p.L); // z = autoruimte, -L/2 = voor
      const Y = (y) => y0 + ry + rh * (1 - y / span);
      ctx.fillStyle = COLORS.white; ctx.fillRect(rx, y0 + ry, rw, rh);
      // Battenburg: twee rijen blauw/geel blokken (schaakbordversprong) laag op de flank, daarboven blauwe band en rode streep
      const bz0 = -p.L / 2 + 0.5, bz1 = p.L / 2 - 0.3, bl = 0.42, rows = [[0.2, 0.33], [0.33, 0.46]];
      rows.forEach(([ya, yb], r) => {
        for (let z = bz0, i = 0; z < bz1; z += bl, i++) {
          ctx.fillStyle = (i + r) % 2 ? COLORS.yellow : COLORS.blue;
          const za = z, zb = Math.min(z + bl, bz1), xa = X(za), xb = X(zb);
          ctx.fillRect(Math.min(xa, xb), Y(yb), Math.abs(xb - xa), Y(ya) - Y(yb));
        }
      });
      ctx.fillStyle = COLORS.blue; ctx.fillRect(rx, Y(0.51), rw, Y(0.46) - Y(0.51)); // blauwe band
      ctx.fillStyle = COLORS.red; ctx.fillRect(rx, Y(0.545), rw, Y(0.51) - Y(0.545)); // rode streep
      // embleem bij de voordeur, daarachter een groot POLITIE (hoogte 0,58..0,92 van de flank)
      const ez = -p.L / 2 + p.hood + 0.4, ex = X(ez), ey = Y(0.75);
      drawEmblem(ctx, ex, ey, Math.abs(Y(0.58) - Y(0.92)) * 0.5);
      ctx.fillStyle = COLORS.blue; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      const fs = Math.round(Math.abs(Y(0.58) - Y(0.92)) * 1.25);
      ctx.font = `bold ${fs}px Arial, Helvetica, sans-serif`;
      ctx.fillText('POLITIE', X(ez + 1.5), ey, Math.abs(X(ez + 2.5) - X(ez + 0.5)));
    }
    // achterkant
    { const [rx, ry, rw, rh] = RECTS.rear; const Y = (y) => y0 + ry + rh * (1 - y / span);
      ctx.fillStyle = COLORS.white; ctx.fillRect(rx, y0 + ry, rw, rh);
      const bw = p.W / 6;
      [[0.36, 0.52], [0.52, 0.68]].forEach(([ya, yb], r) => {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = (i + r) % 2 ? COLORS.yellow : COLORS.blue;
          ctx.fillRect(rx + i * rw / 6, Y(yb), rw / 6 + 0.5, Y(ya) - Y(yb));
        }
      });
      ctx.fillStyle = COLORS.blue; ctx.fillRect(rx, Y(0.74), rw, Y(0.68) - Y(0.74));
      ctx.fillStyle = COLORS.red; ctx.fillRect(rx, Y(0.77), rw, Y(0.74) - Y(0.77));
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.font = `bold ${Math.round((Y(0.78) - Y(0.96)) * -0.9)}px Arial, Helvetica, sans-serif`;
      ctx.fillText('POLITIE', rx + rw / 2, Y(0.87), rw * 0.8); void bw; }
    // motorkap: blauwe voorrand, POLITIE leesbaar vanaf de voorkant
    { const [rx, ry, rw, rh] = RECTS.hood;
      ctx.fillStyle = COLORS.white; ctx.fillRect(rx, y0 + ry, rw, rh);
      ctx.fillStyle = COLORS.blue; ctx.fillRect(rx, y0 + ry + rh * 0.8, rw, rh * 0.2);
      ctx.fillStyle = COLORS.yellow; ctx.fillRect(rx, y0 + ry + rh * 0.76, rw, rh * 0.04);
      ctx.fillStyle = COLORS.blue; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.font = `bold ${Math.round(rh * 0.32)}px Arial, Helvetica, sans-serif`;
      ctx.fillText('POLITIE', rx + rw / 2, y0 + ry + rh * 0.4, rw * 0.9); }
    { const [rx, ry, rw, rh] = RECTS.plain; ctx.fillStyle = '#ffffff'; ctx.fillRect(rx, y0 + ry, rw, rh); }
  });
}

/** Generiek embleem: blauwe cirkel, gele vijfpuntster met een vlammetje (geen kopie van het officiële logo). */
function drawEmblem(ctx, cx, cy, r) {
  ctx.fillStyle = COLORS.blueDark; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.yellow; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.38 : r * 0.82;
    i ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.white; ctx.beginPath(); // vlam
  ctx.moveTo(cx, cy - r * 0.28); ctx.quadraticCurveTo(cx + r * 0.22, cy + r * 0.05, cx, cy + r * 0.3);
  ctx.quadraticCurveTo(cx - r * 0.22, cy + r * 0.05, cx, cy - r * 0.28); ctx.fill();
}

/** Materiaal met de striping-atlas (alleen in de browser: canvas-textuur). Eén materiaal voor alle carrosserieën. */
export function createPoliceMaterial() {
  const c = document.createElement('canvas'); c.width = ATLAS.w; c.height = ATLAS.h;
  drawPoliceAtlas(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.42, metalness: 0.2 });
}

/** Koplamp-/achterlicht-instanties van één eenheid: [{tail:boolean, matrix}] in autoruimte. */
export function policeGlowMatrices(kind) {
  const m = new THREE.Matrix4();
  return glowLayout(carProfile(kind)).map((l) => ({
    tail: l.tail, matrix: m.clone().compose(new THREE.Vector3(...l.pos), new THREE.Quaternion(), new THREE.Vector3(...l.size)),
  }));
}
