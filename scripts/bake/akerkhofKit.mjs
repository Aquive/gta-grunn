// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedeelde hulpjes voor de Akerkhof-plakken 1 en 2 (akerkhof-1.mjs, akerkhof-2.mjs): meters-maat, muur met gaten,
// banden, tandlijst, kroonlijst en een parametrische rij vensters.
import { steppedProfile } from './kit.mjs';
import { WALL, rect, archHole, raamGat, raamDelen } from './gevelFoto.mjs';

export { WALL, rect, archHole, raamGat, raamDelen };
export const prof = (layers) => steppedProfile(layers, WALL);
/** Maat in meters t.o.v. het midden van de gevel (x = 0 in het midden), zodat raamGat/raamDelen meters kunnen krijgen. */
export const meters = (g) => ({ W: g.breedte, L: -g.breedte / 2, R: g.breedte / 2, X: (v) => v, Y: (v) => v });

export function helpers(k) {
  const muur = (mat, col, outline, holes) => k.mat(mat).slab(outline, 0, WALL, col, { holes });
  const band = (mat, x0, x1, y0, y1, col, uit = 0.04) => k.mat(mat).block(x0, y0, WALL, x1, y1, WALL + uit, col, { skip: ['back'] });
  const tanden = (x0, x1, y0, y1, col, mat = 'pleister') => { for (let x = x0; x < x1 - 0.1; x += 0.3) k.mat(mat).block(x, y0, WALL, x + 0.14, y1, WALL + 0.09, col, { skip: ['back'] }); };
  /** Consoles (kraagstenen) onder een kroonlijst. */
  const consoles = (xs, yTop, col, { h = 0.5, b = 0.14, uit = 0.2 } = {}) => { for (const x of xs) k.mat('pleister').block(x - b / 2, yTop - h, WALL, x + b / 2, yTop, WALL + uit, col, { skip: ['back'] }); };
  /** Rij gelijke vensters: centra `xs` (m), onder/boven (m), breedte `w`; o = opties van raamDelen. */
  const rij = (M, xs, y0, y1, w, o = {}) => xs.map((x) => ({ x0: x - w / 2, x1: x + w / 2, yBot: y0, yTop: y1, ...o }));
  return { muur, band, tanden, consoles, rij };
}
