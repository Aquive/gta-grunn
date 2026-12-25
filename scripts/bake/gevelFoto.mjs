// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hulpjes voor bakscripts die een gevel uit een (gerectificeerde of bijna frontale) foto aflezen: pixel → meter,
// vensters met omlijsting/strek/dorpel/markies, daken en een massief trapprofiel. Gebruikt door
// oude-boteringestraat-3.mjs en -4.mjs (plak 3 en 4 van de Oude Boteringestraat).
import { polygonNormal } from './kit.mjs';

export const WALL = 0.14;
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Gat met een segmentboog bovenin (links → rechts onder, boog terug); y1 = aanzet van de boog. */
export const archHole = (x0, y0, x1, y1, rise, n = 8) => {
  const pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};

/**
 * Blokken die op de muurplaat beginnen (z = 0) starten vóór op het muurvlak en laten hun achterkant weg: geen
 * coplanaire dubbele vlakken met de plaat (z-fighting-bewaker, zie hoge-der-a-4). Blokken vanaf de grond blijven.
 */
export function fixBlocks(k) {
  const raw = k.block.bind(k);
  k.block = (x0, y0, z0, x1, y1, z1, col, opts) => (z0 === 0 && y0 > 0.001 && z1 > WALL
    ? raw(x0, y0, WALL, x1, y1, z1, col, { ...opts, skip: [...(opts?.skip ?? []), 'back'] })
    : raw(x0, y0, z0, x1, y1, z1, col, opts));
  return k;
}

/**
 * Pixel → meter voor één gevel op een foto. `l`/`r` = linker-/rechtermuurrand in px, `gy` = grondlijn (px), `vs` =
 * verticale schaalcorrectie (foto's van onderaf rekken de top uit; vs < 1 trekt de hoogte op de BAG-hoogte).
 */
export function maatFoto(g, { l, r, gy, vs = 1 }) {
  const W = g.breedte, ppm = (r - l) / W;
  return {
    W, ppm, L: -W / 2, R: W / 2,
    X: (p) => (p - l) / ppm - W / 2,
    Y: (p) => Math.max(0, ((gy - p) / ppm) * vs),
    w: (a, b) => (b - a) / ppm,
    h: (a, b) => (Math.abs(b - a) / ppm) * vs,
  };
}

/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = −diep), met zijwangen. */
export const roofBack = (k, x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

/** Schilddak achter een gevel: voorvlak van de goot (y0) naar een kortere nok (y1, z = −zr), zijvlakken terug tot −diep. */
export const hipRoof = (k, x0, x1, y0, y1, xr0, xr1, zr, diep, col, { uit = 0.4 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [xr1, y1, -zr], [xr0, y1, -zr], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

/** Bordes met trap als één massief profiel (geen overlappende blokken): bordes op hoogte `hi`, `steps` treden naar de straat. */
export function treden(k, x0, x1, hi, { depth = 1.0, steps = 5, tread = 0.3, col = '8c8a86' } = {}) {
  k.mat('natuursteen');
  const q = (pts, out) => {
    const n = polygonNormal(pts);
    k.add(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [...pts].reverse() : pts, [pts.map((_, i) => i)], col);
  };
  const r = hi / (steps + 1), z0 = WALL;
  const zs = [z0, z0 + depth], ys = [hi];
  for (let i = 1; i <= steps; i++) { zs.push(zs[i] + tread); ys.push(hi - i * r); }
  for (let i = 0; i <= steps; i++) {
    const za = zs[i], zb = zs[i + 1], y = ys[i];
    q([[x0, 0, za], [x0, 0, zb], [x0, y, zb], [x0, y, za]], [-1, 0, 0]);
    q([[x1, 0, za], [x1, 0, zb], [x1, y, zb], [x1, y, za]], [1, 0, 0]);
    q([[x0, y, za], [x1, y, za], [x1, y, zb], [x0, y, zb]], [0, 1, 0]);
    const yNext = i === steps ? 0 : ys[i + 1];
    q([[x0, yNext, zb], [x1, yNext, zb], [x1, y, zb], [x0, y, zb]], [0, 0, 1]);
  }
}

/** Hek van spijlen langs x (z vast), als platte staven. */
export function hek(k, x0, x1, y0, y1, z, col, { gap = 0.2, w = 0.022 } = {}) {
  k.mat('ijzer');
  k.block(x0, y1 - 0.05, z - 0.02, x1, y1, z + 0.02, col);
  k.block(x0, y0 + 0.1, z - 0.02, x1, y0 + 0.14, z + 0.02, col);
  const n = Math.max(1, Math.floor((x1 - x0) / gap));
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; k.block(x - w, y0, z - w, x + w, y1 - 0.05, z + w, col, { skip: ['top', 'bottom'] }); }
}

/** Gestreepte markies (valletje + schuin doek) boven een raam: x0..x1, aanzet y (bovenkant raam), uitstek `uit`. */
export function markies(k, x0, x1, y, c1, c2, { uit = 0.5, val = 0.38, stripe = 0.13 } = {}) {
  k.mat('schrijnwerk');
  const n = Math.max(2, Math.round((x1 - x0) / stripe)), dx = (x1 - x0) / n, z0 = WALL + 0.02;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * dx, b = a + dx, col = i % 2 ? c2 : c1;
    // schuin doek (bovenkant) en valletje (voorkant) als twee vlakken per streep
    k.add([[a, y + 0.02, z0], [b, y + 0.02, z0], [b, y - 0.05, z0 + uit], [a, y - 0.05, z0 + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
    k.add([[a, y - 0.05, z0 + uit], [b, y - 0.05, z0 + uit], [b, y - 0.05 - val, z0 + uit - 0.05], [a, y - 0.05 - val, z0 + uit - 0.05]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  }
}

/**
 * Venster (px-coördinaten van de foto) met gat in de muur, kozijn, glas en wat erbij hoort. Geeft het gat terug.
 * o: x0,x1 (px), yTop,yBot (px; bij boog = top van de boog), boog (m), cols/rows, transom (px), tcols/trows (boven
 * het tussendorpel), kozijn, glas, frame, depth, z, sill (kleur of null), strek { col, h, mat, boog }, omlijst { col, b, mat },
 * markies [c1, c2], luik { col } (twee open luiken naast het raam).
 */
export function raamGat(M, o) {
  const xa = M.X(o.x0), xb = M.X(o.x1), ya = M.Y(o.yBot), yt = M.Y(o.yTop);
  if (o.boog) return archHole(xa, ya, xb, yt - o.boog, o.boog);
  return rect(xa, ya, xb, yt);
}
export function raamDelen(k, M, o) {
  const xa = M.X(o.x0), xb = M.X(o.x1), ya = M.Y(o.yBot), yt = M.Y(o.yTop), w = xb - xa, xm = (xa + xb) / 2;
  const boog = o.boog ?? 0;
  const dag = o.dag ?? 0.03;
  const popts = { z: o.z ?? dag, colour: o.kozijn ?? 'f2eee2', glass: o.glas ?? '2b3438', cols: o.cols ?? 1, rows: o.rows ?? 1, frame: o.frame ?? 0.07, depth: o.depth ?? 0.07, lean: true };
  if (o.transom != null) { popts.transom = M.Y(o.transom); popts.top = { cols: o.tcols ?? o.cols ?? 1, rows: o.trows ?? 1 }; }
  if (o.panel != null) { popts.panel = M.Y(o.panel); popts.panelColour = o.panelKleur ?? popts.colour; }
  if (boog) popts.arched = boog;
  k.mat('schrijnwerk').pane(xm, ya, yt - boog, w, popts);
  if (o.sill !== null && o.sill !== undefined && o.sill !== false) {
    k.mat('natuursteen').block(xa - 0.07, ya - 0.07, WALL, xb + 0.07, ya, WALL + (o.sillUit ?? 0.07), o.sill, { skip: ['back'] });
  }
  if (o.omlijst) {
    const { col, b = 0.12, mat = 'pleister', uit = 0.03 } = o.omlijst;
    k.mat(mat);
    const top = yt + (boog ? 0 : 0);
    k.block(xa - b, ya, WALL, xa, top + b * 0.6, WALL + uit, col, { skip: ['back'] });
    k.block(xb, ya, WALL, xb + b, top + b * 0.6, WALL + uit, col, { skip: ['back'] });
    if (!boog) k.block(xa, top, WALL, xb, top + b * 0.6, WALL + uit, col, { skip: ['back'] });
  }
  if (o.strek) {
    const { col, h = 0.3, mat = 'baksteen', uit = 0.025, boog: sb = 0 } = o.strek;
    k.mat(mat);
    if (sb) k.arch(xm, yt - boog + (boog ? 0 : 0), w + 0.05, boog || sb, h, WALL, WALL + uit, col);
    else k.block(xa - 0.1, yt + 0.02, WALL, xb + 0.1, yt + 0.02 + h, WALL + uit, col, { skip: ['back'] });
  }
  if (o.markies) markies(k, xa - 0.1, xb + 0.1, yt + 0.12, o.markies[0], o.markies[1], { uit: o.markiesUit ?? 0.5 });
  if (o.luik) {
    k.mat('schrijnwerk');
    const lw = w * 0.45, h = yt - ya;
    for (const s of [-1, 1]) {
      const xs = s < 0 ? xa - lw * 0.15 : xb + lw * 0.15;
      k.add([[xs, ya, WALL + 0.02], [xs + s * lw * 0.6, ya, WALL + 0.35], [xs + s * lw * 0.6, yt, WALL + 0.35], [xs, yt, WALL + 0.02]], [[0, 1, 2, 3], [3, 2, 1, 0]], o.luik.col);
    }
  }
}
