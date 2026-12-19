// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Haddingestraat, plak 1. Oostwand (even, kijken naar het W): 38 (baksteen, groot raam), 919534 (wit, rode deuren),
// 44 (Café d'Olle Grieze, wit gepleisterd hoekpand). Westwand (oneven, kijken naar het O): 41 (baksteen met witte banden),
// 45 (jaren-90 baksteen, Tattoo). Nr. 32: geen bruikbare foto (alleen de rand van een deur): niet gebakken.
// Bakken: node scripts/bake/haddingestraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/haddingestraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, schijfUithang } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const dak = (L, R, CB, top, col = '3a3a3d') => k.mat('dak').add([[L, CB + 0.4, WALL + 0.3], [R, CB + 0.4, WALL + 0.3], [R, top, WALL - 1.0], [L, top, WALL - 1.0], [L, CB + 0.4, -3.5], [R, CB + 0.4, -3.5]],
  [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Vensterrij: gat-lijst + kozijnen + (optioneel) lintelen/dorpels. */
const holes = (axes, [y0, y1], w) => axes.map((x) => rect(x - w / 2, y0, x + w / 2, y1));
function ramen(s, axes, [y0, y1], w, { frame, glass, trim = null, mat = 'pleister', cols = 2, tr = 0.5 }) {
  for (const x of axes) {
    k.mat('schrijnwerk');
    k.pane(s(x), y0, y1, w, { colour: frame, glass, cols, transom: y1 - tr, frame: 0.07 });
    if (trim) { k.mat(mat); k.block(s(x) - w / 2 - 0.12, y1, 0, s(x) + w / 2 + 0.12, y1 + 0.2, WALL + 0.06, trim); k.block(s(x) - w / 2 - 0.1, y0 - 0.1, 0, s(x) + w / 2 + 0.1, y0, WALL + 0.08, trim); }
  }
}

// ── Haddingestraat 38 (BAG 0014100010948948, monument): lage rode baksteengevel (machinaal, oranjerood), breed tweedelig
//    raam met witte kozijnen en klepramen, grijze plint, kleine boven­ramen. Mapillary 482901902861358 (2020). Geschat: bovenverdieping. ──
const g38 = gevel('0014100010948948', [-24.1, 430], [-21.9, 434.8]);
{
  k.node('h38-voor');
  const W = g38.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '6e3226', plint: '5a5a58', frame: 'e8e6dc', glass: '2e383d' };
  const CB = 5.9, G = [0.95, 3.1], U = [3.9, 5.3];
  k.mat('baksteen').slab(rect(L, 0.5, R, CB), 0, WALL, C.brick, { holes: [...holes([s(W * 0.5)], G, W - 1.1), ...holes([s(1.3), s(W - 1.3)], U, 0.9)] });
  ramen(s, [W * 0.5], G, W - 1.1, { frame: C.frame, glass: C.glass, cols: 3, tr: 0.7 });
  ramen(s, [1.3, W - 1.3], U, 0.9, { frame: C.frame, glass: C.glass });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.06, C.plint);
  k.mat('schrijnwerk').block(L, CB, 0, R, CB + 0.18, WALL + 0.14, 'd8d4c6');
  dak(L, R, CB + 0.18, 7.6, '4a3b3a');
}

// ── 919534 (naast 40/42): witgepleisterd, twee rode plankendeuren met kantelicht, bakstenen penant links, zwarte plint,
//    raam rechts. Mapillary 462537924811623 (2020). Geschat: bovenverdiepingen. ──
const g19 = gevel('0014100010919534', [-19.4, 440.3], [-16.8, 446.2]);
{
  k.node('h4x-voor');
  const W = g19.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'd8d4c4', trim: 'b4b4ac', frame: '1d3a30', glass: '2a3236', door: '4c0f14', plint: '25282a', pier: '6c3a2c' };
  const CB = 8.6, G = [0.9, 3.6], F1 = [4.3, 6.3], F2 = [6.9, 8.1];
  const AXD = [1.7, 3.1], AXW = [4.9];
  k.mat('pleister').slab(rect(L, 0.9, R, CB), 0, WALL, C.wall, { holes: [...holes(AXD.map(s), [0.9, 3.4], 1.05), ...holes(AXW.map(s), [1.2, 3.4], 1.4), ...holes([1.9, 4.8].map(s), F1, 1.0), ...holes([1.9, 4.8].map(s), F2, 0.9)] });
  for (const x of AXD) k.mat('schrijnwerk').pane(s(x), 0.05, 3.4, 1.05, { z: WALL - 0.04, colour: C.frame, glass: '2a1a1c', frame: 0.1, panel: 2.4, panelColour: C.door, transom: 2.7 });
  ramen(s, AXW, [1.2, 3.4], 1.4, { frame: C.frame, glass: C.glass, trim: C.trim, cols: 2 });
  ramen(s, [1.9, 4.8], F1, 1.0, { frame: C.frame, glass: C.glass, trim: C.trim });
  ramen(s, [1.9, 4.8], F2, 0.9, { frame: C.frame, glass: C.glass, trim: C.trim });
  k.mat('schrijnwerk'); for (const x of AXD) { k.block(s(x) - 0.65, 0, 0, s(x) - 0.5, 3.7, WALL + 0.08, C.frame); k.block(s(x) + 0.5, 0, 0, s(x) + 0.65, 3.7, WALL + 0.08, C.frame); k.block(s(x) - 0.65, 3.4, 0, s(x) + 0.65, 3.7, WALL + 0.08, C.frame); }
  k.mat('natuursteen').block(L, 0, 0, R, 0.9, WALL + 0.06, C.plint);
  k.mat('baksteen').block(L, 0.9, 0, s(0.45), CB, WALL + 0.06, C.pier);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.24, 0.2]]), C.trim);
  dak(L, R, CB + 0.2, 10.0);
}

// ── Haddingestraat 44 (BAG 0014100010932255): Café d'Olle Grieze, wit gepleisterd hoekpand met pilasters en grijze
//    lateien, donkergroene kozijnen, grote ruiten, zwarte plint. Zwarte vlag met toren, Heineken-schijf. Mapillary
//    931646551003308, 904118113650675, 462537924811623. OSM: Café d'Olle Grieze. Geschat: aantal traveeën, boven­verdiepingen. ──
const g44 = gevel('0014100010932255', [-16.8, 446.2], [-12.6, 457.5]);
{
  k.node('h44-voor');
  const W = g44.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'dedacd', trim: 'a9aaa4', frame: '1d3b30', glass: '2b3338', plint: '1c1f21' };
  const CB = 9.4, G = [1.2, 3.7], F1 = [4.4, 6.6], F2 = [7.1, 8.8];
  const AX = [1.5, 4.0, 6.5, 9.0, 11.2];
  k.mat('pleister').slab(rect(L, 1.2, R, CB), 0, WALL, C.wall, { holes: [...holes(AX.slice(0, 4).map(s), G, 1.9), ...holes(AX.map(s), F1, 1.1), ...holes(AX.map(s), F2, 1.0)] });
  ramen(s, AX.slice(0, 4), G, 1.9, { frame: C.frame, glass: C.glass, trim: C.trim, cols: 1, tr: 0.7 });
  ramen(s, AX, F1, 1.1, { frame: C.frame, glass: C.glass, trim: C.trim });
  ramen(s, AX, F2, 1.0, { frame: C.frame, glass: C.glass, trim: C.trim });
  k.mat('pleister');
  for (const x of [0.15, 2.75, 5.25, 7.75, 10.1, W - 0.15]) k.block(s(x) - 0.2, 1.2, 0, s(x) + 0.2, CB, WALL + 0.06, C.wall); // pilasters
  k.mat('natuursteen').block(L, 0, 0, R, 1.2, WALL + 0.06, C.plint);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.26, 0.22], [0.4, 0.3]]), C.trim);
  k.mat('schrijnwerk'); for (let x = 0.5; x < W - 0.3; x += 0.85) k.block(s(x) - 0.08, CB - 0.45, 0, s(x) + 0.08, CB, WALL + 0.2, C.frame); // klossen onder de kroonlijst
  dak(L, R, CB + 0.3, 11.0);
  // vlag (zwart, wit omlijst) en Heineken-schijf
  k.mat('schrijnwerk').block(s(10.6), 8.0, WALL, s(11.5), 9.6, WALL + 0.06, '1b1b1c');
  merkBord(k, "Café d'Olle Grieze", { x: s(11.05), y: 8.2, z: WALL + 0.06, w: 0.8, h: 0.3, tekst: "Café d'Olle Grieze", bord: false, fg: 'e8e6dc', font: 'playfair', depth: 0.01 });
  schijfUithang(k, { x: s(9.8), y: 4.0, z: WALL, r: 0.33 });
}

// ── Haddingestraat 41, 41a, 41b / Entensgang 13 (BAG 0014100010937338): bruinrode baksteen met witte banden, drie lagen
//    en kroonlijst (Mapillary 482901902861358, 2020: rechterrand van het beeld). Geschat: deur, indeling. ──
const g41 = gevel('0014100010937338', [-29.3, 439.8], [-31.5, 433.8]);
{
  k.node('h41-voor');
  const W = g41.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '5a2a20', band: 'd6d0c0', frame: 'e8e6dc', glass: '2e383d', plint: '4d4b48', door: '233028' };
  const CB = 9.4, G = [0.9, 3.0], F1 = [3.9, 6.1], F2 = [6.8, 8.7], AX = [1.6, 4.8];
  k.mat('baksteen').slab(rect(L, 0.5, R, CB), 0, WALL, C.brick, { holes: [...holes([1.6].map(s), G, 1.3), ...holes([3.5].map(s), [0.5, 3.0], 0.9), ...holes(AX.map(s), F1, 1.2), ...holes(AX.map(s), F2, 1.1)] });
  ramen(s, [1.6], G, 1.3, { frame: C.frame, glass: C.glass, trim: C.band });
  k.mat('schrijnwerk').pane(s(3.5), 0.5, 3.0, 0.9, { z: WALL - 0.04, colour: C.door, glass: '1e2630', frame: 0.07, panel: 1.0, panelColour: C.door, transom: 2.4 });
  ramen(s, AX, F1, 1.2, { frame: C.frame, glass: C.glass, trim: C.band });
  ramen(s, AX, F2, 1.1, { frame: C.frame, glass: C.glass, trim: C.band });
  k.mat('pleister');
  for (const y of [3.15, 6.45]) k.block(L, y, 0, R, y + 0.14, WALL + 0.05, C.band); // doorgaande banden
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.06, C.plint);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.2], [0.44, 0.28]]), C.band);
  dak(L, R, CB + 0.44, 11.4, '3b3636');
}

// ── Haddingestraat 45 (BAG 0014100010927658): smal bakstenen pand uit 1998 met etalage (Tattoo Willem, OSM), drie
//    verdiepingen met ramen en een zwart balkonhek; rood uithangbord TATTOO (Mapillary 904118113650675, 482901902861358). ──
const g45 = gevel('0014100010927658', [-25.5, 450.1], [-26.9, 446.5]);
{
  k.node('h45-voor');
  const W = g45.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '5c2a21', frame: '24282a', glass: '2e383d', band: 'b9b2a4' };
  const CB = 10.6, G = [0.5, 3.1], F = [[3.9, 5.6], [6.5, 8.2]], AX = [W / 2];
  k.mat('baksteen').slab(rect(L, 0.4, R, CB), 0, WALL, C.brick, { holes: [rect(L + 0.4, G[0], R - 0.4, G[1]), ...F.flatMap((f) => holes(AX.map(s), f, 1.8)), ...holes(AX.map(s), [9.0, 9.9], 1.6)] });
  k.mat('schrijnwerk').pane(s(W / 2), G[0], G[1], W - 0.8, { z: WALL - 0.02, colour: C.frame, glass: '30393e', frame: 0.07, cols: 2, transom: 2.4 });
  for (const f of F) k.pane(s(W / 2), f[0], f[1], 1.8, { colour: C.frame, glass: C.glass, cols: 2, transom: f[1] - 0.5, frame: 0.06 });
  k.pane(s(W / 2), 9.0, 9.9, 1.6, { colour: C.frame, glass: C.glass, cols: 2, transom: 9.4, frame: 0.06 });
  k.mat('ijzer').block(L + 0.3, 6.5, WALL, R - 0.3, 6.56, WALL + 0.22, '151617'); // balkonhek
  k.mat('ijzer').block(L + 0.3, 6.5, WALL + 0.2, R - 0.3, 7.4, WALL + 0.23, '151617');
  k.mat('natuursteen').block(L, 0, 0, R, 0.4, WALL + 0.06, '4a4947');
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.06], [0.2, 0.14]]), C.band);
  dak(L, R, CB + 0.2, 12.0, '3b3636');
  merkUithang(k, 'TATTOO', { x: s(0.18), y: 3.5, z: WALL, w: 0.9, h: 0.38, d: 0.07, uit: 0.1, tekst: 'TATTOO', bg: 'c61f26', fg: 'f2efe8', font: 'archivoBlack', frac: 0.55 });
}

save('haddingestraat-1', k, [
  { knoop: 'h38-voor', bag: '0014100010948948', gevel: g38 },
  { knoop: 'h4x-voor', bag: '0014100010919534', gevel: g19 },
  { knoop: 'h44-voor', bag: '0014100010932255', gevel: g44 },
  { knoop: 'h41-voor', bag: '0014100010937338', gevel: g41 },
  { knoop: 'h45-voor', bag: '0014100010927658', gevel: g45 },
], { bron: 'docs/panden/haddingestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g38, g19, g44, g41, g45 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
