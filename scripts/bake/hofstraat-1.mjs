// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hofstraat, plak 1: hoek Oude Ebbingestraat/Hofstraat. Gebakken: Oude Ebbingestraat 77 (BAG 0014100010909147, wit hoekpand met
// puntgevel, westgevel + zuidgevel), Hofstraat 2 (0014100010916143, wit, pizzazaak) en Oude Ebbingestraat 75 (0014100010913459,
// Guikema). Niet gebakken (geen foto): Hofstraat 1, 4a en 6. Zie docs/panden/hofstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

const B77 = '0014100010909147', B2 = '0014100010916143', B75 = '0014100010913459';
const g77w = gevel(B77, [-47.3, -234.6], [-46.5, -230.6]); // westgevel aan de Oude Ebbingestraat (4 m)
const g77z = gevel(B77, [-46.5, -230.6], [-40.1, -230.1]); // zuidgevel aan de Hofstraat (6,4 m)
const g2 = gevel(B2, [-40.1, -230.1], [-33.4, -229.7]);    // Hofstraat 2 (6,7 m)
const g75 = gevel(B75, [-44.5, -222.9], [-42.8, -217.8]);  // Guikema, westgevel (5,4 m)

const WIT = 'e6e2d8', KOZ = 'f4f1e8', GLAS = '2b3338', DAK = '3a3d45';

// ═══ Oude Ebbingestraat 77, westgevel: wit, begane grond twee winkels (Coca-Cola-rood kozijn, Bami to go), deur zuid.
//   Gezien: Commons 'Oude Ebbingestraat 1177.jpg' (2016). Indeling geschat. ═══
{
  k.node('oe77-west');
  const W = g77w.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, EAVE = 7.6;
  const holes = [rect(s(0.3), 1.0, s(1.55), 2.9), rect(s(1.75), 1.0, s(3.0), 2.9), rect(s(0.5), 4.3, s(1.4), 6.3), rect(s(2.5), 4.3, s(3.4), 6.3)];
  k.mat('pleister').slab(rect(L, 0.4, R, EAVE), 0, WALL, WIT, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.4, WALL + 0.04, '2f3944');
  k.pane(s(0.925), 1.0, 2.9, 1.25, { colour: 'b3262d', glass: GLAS, cols: 1, rows: 1, frame: 0.08 });
  k.pane(s(2.375), 1.0, 2.9, 1.25, { colour: 'b3262d', glass: GLAS, cols: 1, rows: 1, frame: 0.08 });
  for (const x of [0.95, 2.95]) k.pane(s(x), 4.3, 6.3, 0.9, { colour: KOZ, glass: GLAS, cols: 2, rows: 3, frame: 0.07, bar: 0.03 });
  merkBord(k, 'Coca-Cola', { x: s(0.925), y: 3.0, z: WALL + 0.08, w: 1.2, h: 0.5, tekst: 'Coca-Cola', fg: 'ffffff', bg: 'c8102e', font: 'archivoBlack', depth: 0.03 });
  merkBord(k, 'Bami to go', { x: s(2.375), y: 3.0, z: WALL + 0.08, w: 1.2, h: 0.5, tekst: 'BAMI TO GO', fg: '1f1f1f', bg: 'f4f1e8', font: 'archivoBlack', depth: 0.03 });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.1, 0.12], [0.3, 0.14]]), KOZ, { ends: true });
}

// ═══ Oude Ebbingestraat 77, zuidgevel aan de Hofstraat: wit met puntgevel (nok ±11 m), twee rood-wit luikramen op de
//   verdieping, klein zolderraam en twee ronde raampjes. Gezien: Commons 1177 (schuin). ═══
{
  k.node('oe77-zuid');
  const W = g77z.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, EAVE = 7.6, TOP = 11.2;
  const holes = [rect(s(0.7), 4.3, s(1.8), 6.4), rect(s(4.0), 4.3, s(5.1), 6.4), rect(s(1.0), 1.0, s(2.6), 3.2), rect(s(3.5), 1.0, s(5.3), 3.2),
    rect(s(2.3), 8.3, s(3.3), 9.9)];
  k.mat('pleister').slab([[L, 0.4], [R, 0.4], [R, EAVE], [0, TOP], [L, EAVE]], 0, WALL, WIT, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.4, WALL + 0.04, '2f3944');
  for (const x of [1.25, 4.55]) k.pane(s(x), 4.3, 6.4, 1.1, { colour: KOZ, glass: GLAS, cols: 2, rows: 3, frame: 0.07, bar: 0.03 });
  k.pane(s(1.8), 1.0, 3.2, 1.6, { colour: KOZ, glass: GLAS, cols: 2, rows: 1, frame: 0.07 });
  k.pane(s(4.4), 1.0, 3.2, 1.8, { colour: KOZ, glass: GLAS, cols: 2, rows: 1, frame: 0.07 });
  k.pane(0, 8.3, 9.9, 1.0, { colour: 'a8323a', glass: GLAS, cols: 2, rows: 2, frame: 0.07 });
  roofBack(L, R, EAVE, TOP, 5.5, DAK, { uit: 0.05 });
}

// ═══ Hofstraat 2: wit gepleisterd, twee verdiepingen boven een winkel met grote ramen (pizza), donkere plint,
//   grijze stenen dorpels. Gezien: Mapillary 1673384836185516 (CC BY-SA 4.0). ═══
{
  k.node('hf2-voor');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, EAVE = 7.8;
  const holes = [rect(s(0.4), 1.0, s(3.1), 3.3), rect(s(3.5), 1.0, s(6.3), 3.3),
    rect(s(0.8), 4.3, s(2.0), 6.3), rect(s(2.7), 4.3, s(3.9), 6.3), rect(s(4.6), 4.3, s(5.8), 6.3)];
  k.mat('pleister').slab(rect(L, 0.6, R, EAVE), 0, WALL, WIT, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.45, WALL + 0.04, '2a323b');
  k.pane(s(1.75), 1.0, 3.3, 2.7, { colour: KOZ, glass: GLAS, cols: 3, rows: 1, frame: 0.08 });
  k.pane(s(4.9), 1.0, 3.3, 2.8, { colour: KOZ, glass: GLAS, cols: 3, rows: 1, frame: 0.08 });
  for (const x of [1.4, 3.3, 5.2]) {
    k.pane(s(x), 4.3, 6.3, 1.2, { colour: KOZ, glass: GLAS, cols: 2, rows: 3, frame: 0.07, bar: 0.03 });
  }
  for (const [a, b] of [[0.4, 3.1], [3.5, 6.3]]) k.mat('natuursteen').block(s(a) - 0.05, 0.94, 0, s(b) + 0.05, 1.02, WALL + 0.1, '8d9096');
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.1, 0.14], [0.3, 0.16]]), KOZ, { ends: true });
  roofBack(L, R, EAVE + 0.3, 10.6, 5.5, DAK, { uit: 0.2 });
}

// ═══ Oude Ebbingestraat 75, westgevel: Guikema (kapper). Crème geribbelde pui met zwarte letterband en zwart zonnescherm;
//   boven donkerrode baksteen met witte kozijnen, erker. Gezien: Commons 1177 (2016). ═══
{
  k.node('oe75-west');
  const W = g75.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, EAVE = 15.0;
  const holes = [];
  for (const y of [5.3, 8.1, 10.9, 13.0]) for (const x of [1.3, 3.9]) holes.push(rect(s(x - 0.6), y, s(x + 0.6), y + 1.6));
  k.mat('baksteen').slab(rect(L, 4.4, R, EAVE), 0, WALL, '3c231d', { holes });
  for (const y of [5.3, 8.1, 10.9, 13.0]) for (const x of [1.3, 3.9]) k.pane(s(x), y, y + 1.6, 1.2, { colour: KOZ, glass: GLAS, cols: 2, rows: 3, frame: 0.07, bar: 0.03 });
  k.mat('pleister').block(L, 0, 0, R, 4.4, WALL, 'd4c892'); // crème pui
  for (let x = L + 0.15; x < R; x += 0.3) k.block(x, 0.5, WALL, x + 0.04, 3.1, WALL + 0.03, 'bfb07a');
  k.pane(s(2.7), 0.5, 2.9, W - 0.8, { z: WALL - 0.04, colour: '1d1d1f', glass: GLAS, cols: 2, rows: 1, frame: 0.07 });
  k.mat('pleister').block(L, 3.1, WALL, R, 4.1, WALL + 0.12, '1d1d1f'); // zwarte letterband
  merkBord(k, 'Guikema', { x: 0, y: 3.35, z: WALL + 0.14, w: W - 0.4, h: 0.55, tekst: 'GUIKEMA', fg: 'e4d9a8', bg: '1d1d1f', font: 'archivoBlack', bord: false, depth: 0.03 });
  k.mat('schrijnwerk').add([[L, 3.0, WALL + 0.05], [R, 3.0, WALL + 0.05], [R, 2.5, WALL + 0.9], [L, 2.5, WALL + 0.9]], [[0, 1, 2, 3]], '1a1a1c'); // zonnescherm
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.1, 0.15], [0.35, 0.2]]), KOZ, { ends: true });
  roofBack(L, R, EAVE + 0.4, 17.0, 5.0, DAK, { uit: 0.2 });
}

save('hofstraat-1', k, [
  { knoop: 'oe77-west', bag: B77, gevel: g77w },
  { knoop: 'oe77-zuid', bag: B77, gevel: g77z },
  { knoop: 'hf2-voor', bag: B2, gevel: g2 },
  { knoop: 'oe75-west', bag: B75, gevel: g75 },
], { bron: 'docs/panden/hofstraat-1.md', append: true });
