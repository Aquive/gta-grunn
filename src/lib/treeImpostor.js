/**
 * Boom-impostors (pure logica, geen three.js): atlasindeling, aanzichtkeuze, overgangsafstanden.
 * src/treeImpostor.js bakt per boommodel IMPOSTOR_VIEWS aanzichten rondom (kleur + dekking) in één atlas en tekent ver
 * weg per boom één billboard dat het juiste aanzicht kiest en tussen de twee dichtstbijzijnde blendt. De GLSL in
 * src/treeImpostor.js / src/treeModels.js volgt dezelfde formules (hier getest).
 */

/** Aanzichten rondom per model (8-hoek, elke 45°). */
export const IMPOSTOR_VIEWS = 8;
/** Tegelmaat in de atlas (px); bomen zijn hoger dan breed, het model wordt in de tegel uitgerekt (de quad rekt terug). */
export const IMPOSTOR_TILE_W = 48;
export const IMPOSTOR_TILE_H = 96;
/** Lege rand per tegel (px) tegen doorlopen van buurtegels in de lagere mipmaps. */
export const IMPOSTOR_GUTTER = 3;
/** Maximaal aantal tegels naast elkaar. */
export const IMPOSTOR_MAX_COLS = 32;

/** Dither-overgang vertakt model → impostor (m, afstand zoals treeDist). Buiten FADE_END alleen nog de impostor. */
export const FADE_START = 112;
export const FADE_END = 128;
/** CPU-LOD van het vertakte model: zichtbaar onder NEAR_SHOW, weg boven NEAR_HIDE (hysterese; marge > 2 m camerastap). */
export const NEAR_SHOW = FADE_END + 4;
export const NEAR_HIDE = NEAR_SHOW + 6;

/** Noodterugval (impostor-bak mislukt): vertakte bomen alleen tot deze straal, daarbuiten verborgen (hysterese). */
export const FAIL_SHOW = 250;
export const FAIL_HIDE = 262;
/** Zelfde CPU-LOD als nearLod, met de ruime noodstraal: 0 = getekend, 1 = verborgen. */
export function failLod(dist, prev = 0) {
  return nearLod(dist, prev, FAIL_SHOW, FAIL_HIDE);
}

/** Afstand camera–boom zoals de LOD hem ziet (hoge camera telt half mee); zelfde formule in de shaders. */
export function treeDist(tx, tz, camX, camY, camZ) {
  return Math.hypot(tx - camX, tz - camZ, camY * 0.5);
}

/** 0 = alleen het vertakte model, 1 = alleen de impostor. Lineair tussen start en end. */
export function lodFade(dist, start = FADE_START, end = FADE_END) {
  return Math.min(1, Math.max(0, (dist - start) / (end - start)));
}

/** CPU-LOD met hysterese: 0 = vertakt model getekend, 1 = alleen impostor. */
export function nearLod(dist, prev = 0, show = NEAR_SHOW, hide = NEAR_HIDE) {
  if (prev === 0) return dist > hide ? 1 : 0;
  return dist < show ? 0 : 1;
}

/**
 * Atlasindeling voor `models` modellen × `views` aanzichten. Tegel k = model·views + aanzicht, rij 0 onderaan (uv 0).
 * @returns {{cols:number, rows:number, width:number, height:number, tileW:number, tileH:number, gutter:number, bytes:number}}
 */
export function atlasLayout(models, views = IMPOSTOR_VIEWS, { tileW = IMPOSTOR_TILE_W, tileH = IMPOSTOR_TILE_H, gutter = IMPOSTOR_GUTTER, maxCols = IMPOSTOR_MAX_COLS } = {}) {
  const tiles = Math.max(1, models * views);
  const cols = Math.min(maxCols, tiles), rows = Math.ceil(tiles / cols);
  const width = cols * tileW, height = rows * tileH;
  return { cols, rows, width, height, tileW, tileH, gutter, bytes: atlasBytes(width, height) };
}

/** GPU-geheugen (bytes) van een RGBA8-textuur met volledige mipmapketen (≈ 4/3 van niveau 0). */
export function atlasBytes(width, height) {
  let b = 0, w = width, h = height;
  for (;;) {
    b += w * h * 4;
    if (w === 1 && h === 1) break;
    w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
  }
  return b;
}

/** Binnenrechthoek (uv, zonder rand) van tegel (model, aanzicht): [u0, v0, u1, v1]. */
export function tileRect(layout, model, view, views = IMPOSTOR_VIEWS) {
  const k = model * views + view;
  const col = k % layout.cols, row = Math.floor(k / layout.cols);
  const gu = layout.gutter / layout.tileW, gv = layout.gutter / layout.tileH;
  return [(col + gu) / layout.cols, (row + gv) / layout.rows, (col + 1 - gu) / layout.cols, (row + 1 - gv) / layout.rows];
}

/**
 * Welke twee gebakken aanzichten bij een kijkrichting horen. (dx, dz) = camera − boom (wereld), rot = draaiing van de
 * boom om +y (zoals in de instancematrix). Aanzicht k = model gezien vanuit lokale richting (sin θk, 0, cos θk),
 * θk = k·2π/views. @returns {{a:number, b:number, t:number}} blend: (1−t)·a + t·b
 */
export function impostorView(dx, dz, rot, views = IMPOSTOR_VIEWS) {
  const tau = Math.PI * 2;
  let f = ((Math.atan2(dx, dz) - rot) / tau) * views;
  f = ((f % views) + views) % views;
  const a = Math.floor(f) % views;
  return { a, b: (a + 1) % views, t: f - Math.floor(f) };
}

/**
 * Omhullende van een boommodel voor de billboard: horizontale straal r (over alle richtingen) en hoogte y0..y1, met
 * een kleine marge. `positions`: lijst Float32Arrays (xyz).
 */
export function modelBox(positions, margin = 0.03) {
  let r = 0, y0 = 0, y1 = 0;
  for (const p of positions) {
    for (let i = 0; i < p.length; i += 3) {
      const h = Math.hypot(p[i], p[i + 2]);
      if (h > r) r = h;
      if (p[i + 1] < y0) y0 = p[i + 1];
      if (p[i + 1] > y1) y1 = p[i + 1];
    }
  }
  const pad = Math.max(r, y1 - y0) * margin;
  return { r: r + pad, y0: y0 - (y0 < 0 ? pad : 0), y1: y1 + pad };
}

/**
 * Bolnormaal van de kroon (ellipsoïde, straal r, halve hoogte ry) op billboardpunt (x opzij, y boven kroonmidden),
 * in het assenstelsel (rechts, omhoog, naar de camera). Buiten de ellips: op de rand geklemd (wijst opzij).
 */
export function crownNormal(x, y, r, ry) {
  let qx = x / r, qy = y / ry;
  const l = Math.hypot(qx, qy);
  if (l > 1) { qx /= l; qy /= l; }
  const qz = Math.sqrt(Math.max(0, 1 - qx * qx - qy * qy));
  const nx = qx / r, ny = qy / ry, nz = qz / r;
  const n = Math.hypot(nx, ny, nz) || 1;
  return [nx / n, ny / n, nz / n];
}

/** Interleaved-gradient-noise in [0, 1) op schermpixel (x, y): de dither van de overgang (zelfde ruis als lodFade.js). */
export { ign as ditherNoise } from './lodFade.js';
