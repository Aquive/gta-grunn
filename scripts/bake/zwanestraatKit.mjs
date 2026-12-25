// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedeelde hulpjes voor zwanestraat-2.mjs en zwanestraat-3.mjs (plak 2 en 3): muur met gaten, banden, tandlijst/guirlande,
// schelp (halve schijf), balustrade, erker. Bouwt voort op gevelFoto.mjs (raamGat/raamDelen/hipRoof/roofBack/treden/hek).
import { createKit, steppedProfile } from './kit.mjs';
import { WALL, rect, fixBlocks } from './gevelFoto.mjs';

/** Kit met alle korte hulpjes die elke gevelknoop nodig heeft. */
export function zwKit() {
  const k = fixBlocks(createKit());
  const prof = (layers) => steppedProfile(layers, WALL);
  const meters = (g) => ({ W: g.breedte, L: -g.breedte / 2, R: g.breedte / 2, X: (v) => v, Y: (v) => v });
  /** x-middens van n gelijke traveeën over de gevelbreedte. */
  const assen = (g, n) => Array.from({ length: n }, (_, i) => -g.breedte / 2 + ((i + 0.5) * g.breedte) / n);
  const slabDeel = (mat, col, L, R, y0, y1, holes) => k.mat(mat).slab(rect(L, y0, R, y1), 0, WALL, col, { holes });
  const muur = (mat, col, L, R, top, holes) => slabDeel(mat, col, L, R, 0, top, holes);
  const band = (mat, x0, x1, y0, y1, col, uit = 0.04) => k.mat(mat).block(x0, y0, WALL, x1, y1, WALL + uit, col, { skip: ['back'] });
  const tanden = (x0, x1, y0, y1, col, mat = 'pleister', stap = 0.3, br = 0.14) => { for (let x = x0; x < x1 - 0.1; x += stap) k.mat(mat).block(x, y0, WALL, x + br, y1, WALL + 0.09, col, { skip: ['back'] }); };
  /** Kroonlijst (uitkragend) over de volle breedte. */
  const kroon = (mat, L, R, y, col, lagen = [[0.1, 0.1], [0.24, 0.14], [0.4, 0.2]]) => k.mat(mat).ledge(L - 0.08, R + 0.08, y, prof(lagen), col, { ends: true });
  /** Halve schijf (schelp/waaier) met middelpunt (x, y), straal r, uitsteek `uit` voor de muur. */
  const schelp = (x, y, r, col, uit = 0.05, mat = 'pleister', n = 12) => {
    const o = [[x - r, y]];
    for (let i = 1; i < n; i++) { const a = Math.PI - (Math.PI * i) / n; o.push([x + r * Math.cos(a), y + r * Math.sin(a) * 0.9]); }
    o.push([x + r, y]);
    k.mat(mat).slab(o, WALL, WALL + uit, col, { sides: true });
    for (let i = 1; i < 5; i++) { const a = (Math.PI * i) / 5; k.mat(mat).block(x + r * 0.85 * Math.cos(a) - 0.008, y + 0.02, WALL + uit, x + r * 0.85 * Math.cos(a) + 0.008, y + r * 0.8 * Math.sin(a), WALL + uit + 0.012, col, { skip: ['back'] }); }
  };
  /** Guirlande (festoen) onder een fries: kleine blokjes die in een boogje hangen. */
  const guirlande = (x0, x1, yTop, col, { stap = 0.34, diep = 0.18, mat = 'pleister' } = {}) => {
    const n = Math.max(2, Math.round((x1 - x0) / stap)), dx = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const y = yTop - Math.sin((Math.PI * ((i % 3) + 0.5)) / 3) * diep; // drie blokjes per festoen: laag in het midden
      k.mat(mat).block(x0 + i * dx + 0.02, y - 0.1, WALL, x0 + (i + 1) * dx - 0.02, y, WALL + 0.06, col, { skip: ['back'] });
    }
  };
  /** Balustrade met pijlers en spijlen tussen x0 en x1 (onderkant y0, hoogte h), voor het muurvlak op z. */
  const balustrade = (x0, x1, y0, h, z, col, { mat = 'natuursteen', gap = 0.22 } = {}) => {
    k.mat(mat);
    k.block(x0, y0 + h - 0.1, z - 0.07, x1, y0 + h, z + 0.07, col);
    k.block(x0, y0, z - 0.07, x1, y0 + 0.1, z + 0.07, col);
    const n = Math.max(1, Math.floor((x1 - x0) / gap));
    for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n; k.block(x - 0.035, y0 + 0.1, z - 0.035, x + 0.035, y0 + h - 0.1, z + 0.035, col, { skip: ['top', 'bottom'] }); }
    for (const x of [x0, x1]) k.block(x - 0.08, y0, z - 0.08, x + 0.08, y0 + h + 0.08, z + 0.08, col);
  };
  /** Rij vensters op gelijke middens: `cxs` (x), y0..y1, breedte w, rest = raamGat/raamDelen-opties. */
  const rij = (cxs, y0, y1, w, o = {}) => cxs.map((c) => ({ x0: c - w / 2, x1: c + w / 2, yBot: y0, yTop: y1, ...o }));
  return { k, prof, meters, assen, slabDeel, muur, band, tanden, kroon, schelp, guirlande, balustrade, rij };
}
