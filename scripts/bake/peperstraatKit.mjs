// Gedeelde hulpjes voor de Peperstraat-plakken 2 en 3 (zie docs/panden/peperstraat-2.md en -3.md).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { steppedProfile } from './kit.mjs';

export const WALL = 0.14;
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const prof = (layers) => steppedProfile(layers, WALL);

/** Dak achter de gevel (schaduwvlak onder het schil-dak): van de lijst naar achteren. */
export const roofBack = (k, x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

/** Rondboog-gat (links → rechts onder, boog boven). */
export const archHole = (x0, y0, x1, y1, rise, n = 8) => {
  const pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};

/** Spitsboog-gat (lancet): zijkanten tot y1, spits `rise` erboven. */
export const spitsHole = (x0, y0, x1, y1, rise, n = 8) => {
  const xm = (x0 + x1) / 2, pts = [[x0, y0], [x1, y0], [x1, y1]];
  for (let i = 1; i < n; i++) { const u = 1 - i / n; pts.push([xm + (x1 - xm) * u, y1 + rise * (1 - u ** 1.7)]); }
  pts.push([xm, y1 + rise]);
  for (let i = n - 1; i >= 1; i--) { const u = 1 - i / n; pts.push([xm - (xm - x0) * u, y1 + rise * (1 - u ** 1.7)]); }
  pts.push([x0, y1]);
  return pts;
};

/** Luifel (wig): van de muur (hoogte yw) naar buiten (uit) en omlaag (yf), met schort. */
export const luifel = (k, x0, x1, yw, yf, uit, col, schort = 0.3) =>
  k.mat('dak').add([[x0, yw, WALL], [x1, yw, WALL], [x1, yf, WALL + uit], [x0, yf, WALL + uit], [x1, yf - schort, WALL + uit], [x0, yf - schort, WALL + uit]],
    [[3, 2, 1, 0], [5, 4, 2, 3], [0, 3, 5], [1, 4, 2]], col);

/**
 * Standaard lijstgevel: muurplaat met onderpui-gaten en bovenramen, kozijnen met sierlijke omlijsting, kroonlijst, dak.
 * o = { g (gevel), mat, wall, CORN, floors: [[y0, y1], ...], axes: [[a, b], ...] (vanaf de linkerhoek), ground: { holes, y1 },
 *       win: { colour, glass, cols, rows }, sill (kleur), corn (kleur), cornProf, roofCol, roofTo, bandY (waterlijst) }
 */
export function lijstgevel(k, o) {
  const W = o.g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const w = { colour: 'f1eee6', glass: '2a2f33', cols: 2, rows: 1, ...(o.win ?? {}) };
  const holes = [...(o.ground?.holes ?? []).map((h) => h(s)), ...o.floors.flatMap(([a, b]) => o.axes.map(([x0, x1]) => rect(s(x0), a, s(x1), b)))];
  k.mat(o.mat).slab(rect(L, o.ground?.y0 ?? 0, R, o.CORN), 0, WALL, o.wall, { holes });
  k.mat('schrijnwerk');
  for (const [a, b] of o.floors) for (const [x0, x1] of o.axes) {
    k.pane((s(x0) + s(x1)) / 2, a, b, x1 - x0, { colour: w.colour, glass: w.glass, cols: w.cols, rows: w.rows, transom: a + (b - a) * 0.68, top: { cols: w.cols }, frame: 0.06 });
    k.mat('natuursteen').block(s(x0) - 0.08, a - 0.1, WALL, s(x1) + 0.08, a, WALL + 0.07, o.sill ?? 'cfc9bc', { skip: ['back'] });
    k.mat('schrijnwerk');
  }
  if (o.bandY) k.mat('natuursteen').ledge(L, R, o.bandY, prof([[0.04, 0.06]]), o.sill ?? 'cfc9bc', { ends: true });
  k.mat(o.cornMat ?? 'natuursteen').ledge(L, R, o.CORN, o.cornProf ?? prof([[0.05, 0.1], [0.16, 0.16], [0.3, 0.12]]), o.corn ?? o.sill ?? 'cfc9bc', { ends: true });
  roofBack(k, L, R, o.CORN + 0.3, o.roofTo ?? o.CORN + 2.4, 6.0, o.roofCol ?? '46494e', { uit: 0.35 });
  return { W, L, R, s };
}
