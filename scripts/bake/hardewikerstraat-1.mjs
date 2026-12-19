// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hardewikerstraat, plak 1 (oostelijk deel, hoek Oude Ebbingestraat → westwaarts). Noordwand (oneven, gevels kijken naar het
// zuiden): 1 (rode baksteen met groene deur en twee affiches, gevel over twee BAG-panden), 3 (wit gepleisterd met winkelpui),
// 7 en 9 (pakhuisgevels van baksteen) en 11 (wit, gebandeerd stucwerk). Zuidwand: Oude Ebbingestraat 72 / voorheen Halfords
// (blauwe pui met witte lisenen, donkere bovenbouw).
// Zie docs/panden/hardewikerstraat-1.md. Bakken: node scripts/bake/hardewikerstraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Deel van een gevellijn (s0..s1 vanaf de linkerhoek) met dezelfde uitstek als `g`. */
const sub = (g, bag, s0, s1) => {
  const L = g.breedte, e = [(g.rechtsHoek[0] - g.links[0]) / L, (g.rechtsHoek[1] - g.links[1]) / L];
  const P = (s) => [g.links[0] + e[0] * s, g.links[1] + e[1] * s];
  const pl = edgePlacement(P(s0), P(s1), bagPand(bag).footprint);
  const anker = [+(pl.anker[0] + pl.normaal[0] * g.uit).toFixed(3), +(pl.anker[1] + pl.normaal[1] * g.uit).toFixed(3)];
  return { ...pl, anker, uit: g.uit, links: P(s0), rechtsHoek: P(s1) };
};

// ═══════════════ Hardewikerstraat 1 (BAG 0014100010955891 west + 0014100010920478 oost): één rode baksteengevel van ~8,5 m.
//   West: twee affiches 'Riets lingerie' in de pui; oost: groene deur nr 1 met stoep. Over de pui een witte lijst, op de
//   eerste verdieping hoge ramen met stucomlijsting en gebogen sierstukken. Gezien: Mapillary 938339143666608, 347858863436849 (2018). ═══
const g1w = gevel('0014100010955891', [-66.6, -229.8], [-62.5, -230.7]);
const g1o = gevel('0014100010920478', [-62.5, -230.7], [-58.3, -231.7]);
const C1 = { brick: '8e5240', brickD: '7c4636', frame: 'f0ece2', cornice: 'ece8dd', door: '2e4a38', poster: 'a9d0e2', glass: '25302f', roof: '6a4a40', stone: 'a7a399' };
const upper1 = (W, xs, { eave = 10.5 } = {}) => {
  const L = -W / 2, s = (v) => L + v;
  const F1 = [4.75, 7.35], F2 = [8.15, 9.9];
  const holes = [];
  for (const x of xs) holes.push(rect(s(x - 0.55), F1[0], s(x + 0.55), F1[1]), rect(s(x - 0.45), F2[0], s(x + 0.45), F2[1]));
  return { L, R: W / 2, s, F1, F2, holes, eave };
};
{
  // west
  k.node('hw1w-voor');
  const W = g1w.breedte, U = upper1(W, [1.15, 3.15]);
  const { L, R, s } = U;
  const PW = [[0.45, 1.65], [2.05, 3.25]]; // affiches
  k.mat('baksteen').slab(rect(L, 0, R, U.eave), 0, WALL, C1.brick, { holes: [...U.holes, ...PW.map(([a, b]) => rect(s(a), 0.8, s(b), 3.3))] });
  for (const [a, b] of PW) { k.mat('schrijnwerk').block(s(a) - 0.05, 0.75, 0, s(b) + 0.05, 0.85, WALL + 0.06, C1.frame); k.block(s(a), 0.8, 0.02, s(b), 3.3, 0.05, C1.poster); }
  for (const x of [1.15, 3.15]) {
    k.pane(s(x), U.F1[0], U.F1[1], 1.1, { colour: C1.frame, glass: C1.glass, cols: 2, rows: 3, transom: 6.6, frame: 0.07, bar: 0.03 });
    k.pane(s(x), U.F2[0], U.F2[1], 0.9, { colour: C1.frame, glass: C1.glass, cols: 2, rows: 2, frame: 0.06, bar: 0.03 });
    k.mat('pleister').block(s(x) - 0.12, U.F1[1], 0, s(x) + 0.12, U.F1[1] + 0.3, WALL + 0.05, C1.frame);
  }
  k.mat('pleister').ledge(L, R, 4.1, prof([[0.04, 0.14], [0.1, 0.1], [0.14, 0.06]]), C1.cornice, { ends: false });
  k.mat('pleister').ledge(L - 0.03, R + 0.03, U.eave, prof([[0.06, 0.1], [0.16, 0.14], [0.28, 0.14]]), C1.cornice, { ends: true });
  roofBack(L, R, U.eave + 0.45, 12.0, 5.0, C1.roof);
}
{
  // oost: deur
  k.node('hw1o-voor');
  const W = g1o.breedte, U = upper1(W, [1.5, 3.35]);
  const { L, R, s } = U;
  k.mat('baksteen').slab(rect(L, 0, R, U.eave), 0, WALL, C1.brick, { holes: [...U.holes, rect(s(0.5), 0.0, s(1.9), 3.25), rect(s(2.7), 1.0, s(3.7), 3.1)] });
  k.mat('pleister').block(s(0.42), 0, 0, s(0.52), 3.35, WALL + 0.05, C1.frame); k.block(s(1.88), 0, 0, s(1.98), 3.35, WALL + 0.05, C1.frame); k.block(s(0.42), 3.25, 0, s(1.98), 3.35, WALL + 0.05, C1.frame);
  k.pane(s(1.2), 0, 3.2, 1.2, { z: WALL - 0.08, colour: C1.door, glass: '3b5a49', panel: 2.2, panelColour: C1.door, transom: 2.3, frame: 0.06 });
  k.mat('natuursteen').block(s(0.35), 0, 0, s(2.05), 0.18, WALL + 0.5, C1.stone).block(s(0.35), 0.18, 0, s(2.05), 0.36, WALL + 0.3, C1.stone);
  k.pane(s(3.2), 1.0, 3.1, 1.0, { colour: C1.frame, glass: C1.glass, cols: 2, rows: 3, transom: 2.5, frame: 0.07 });
  for (const x of [1.5, 3.35]) {
    k.pane(s(x), U.F1[0], U.F1[1], 1.1, { colour: C1.frame, glass: C1.glass, cols: 2, rows: 3, transom: 6.6, frame: 0.07, bar: 0.03 });
    k.pane(s(x), U.F2[0], U.F2[1], 0.9, { colour: C1.frame, glass: C1.glass, cols: 2, rows: 2, frame: 0.06, bar: 0.03 });
    k.mat('pleister').block(s(x) - 0.12, U.F1[1], 0, s(x) + 0.12, U.F1[1] + 0.3, WALL + 0.05, C1.frame);
  }
  k.mat('pleister').ledge(L, R, 4.1, prof([[0.04, 0.14], [0.1, 0.1], [0.14, 0.06]]), C1.cornice, { ends: false });
  k.mat('pleister').ledge(L - 0.03, R + 0.03, U.eave, prof([[0.06, 0.1], [0.16, 0.14], [0.28, 0.14]]), C1.cornice, { ends: true });
  roofBack(L, R, U.eave + 0.45, 12.0, 5.0, C1.roof);
}

// ═══════════════ Hardewikerstraat 3 (BAG 0014100010913434): wit gepleisterd, ~8 m breed, gootlijst boven twee lagen, links een
//   brede winkelpui (grote ruit + deur, zwarte plint), rechts twee hoge ramen. Op het dak een dakterras met groen glazen
//   balustrade. Gezien: Mapillary 250907926719516, 347858863436849. Afmetingen geschat. ═══
const g3 = gevel('0014100010913434', [-74.3, -228], [-66.6, -229.8]);
{
  k.node('hw3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eceae2', frame: 'f4f2ea', dark: '2b3a35', glass: '2c3638', plint: '1d1e20', cornice: 'f0eee6', roof: '57453f', rail: '8fb0a6' };
  const F1 = [4.15, 6.5], WX = [1.1, 3.0, 4.9, 6.8];
  k.mat('pleister').slab(rect(L, 0, R, 7.6), 0, WALL, C.wall, {
    holes: [...WX.map((x) => rect(s(x - 0.55), F1[0], s(x + 0.55), F1[1])), rect(s(0.35), 0.5, s(3.55), 3.55), rect(s(4.5), 0.5, s(5.7), 3.4), rect(s(6.3), 0.5, s(7.5), 3.4)],
  });
  for (const x of WX) k.pane(s(x), F1[0], F1[1], 1.1, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: 5.9, frame: 0.07, bar: 0.03 });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.04, C.plint);
  k.pane(s(1.55), 0.5, 3.55, 2.4, { colour: C.dark, glass: C.glass, cols: 2, rows: 1, transom: 2.8, frame: 0.07 });
  k.pane(s(3.15), 0.5, 3.55, 0.8, { colour: C.dark, glass: C.glass, panel: 1.2, panelColour: C.dark, transom: 2.8, frame: 0.07 });
  k.pane(s(5.1), 0.5, 3.4, 1.2, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: 2.7, frame: 0.07 });
  k.pane(s(6.9), 0.5, 3.4, 1.2, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: 2.7, frame: 0.07 });
  k.mat('pleister').block(L, 3.6, 0, R, 3.9, WALL + 0.08, C.frame);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 7.6, prof([[0.07, 0.1], [0.18, 0.16], [0.32, 0.16], [0.44, 0.1]]), C.cornice, { ends: true });
  roofBack(L, R, 8.35, 10.2, 4.5, C.roof, { uit: 0.35 });
  k.mat('ijzer').block(L + 0.2, 8.35, -1.2, R - 0.2, 9.3, -1.15, C.rail); // balustrade dakterras (groen glas)
}

// ═══════════════ Hardewikerstraat 7 en 9 (BAG 0014100010923187, 15,4 m): twee pakhuisgevels van rode baksteen onder trapgevels.
//   9 (west, ~4,5 m): venster met strek en deur met bovenlicht, boven een venster met luik. 7 (oost, ~10,9 m): drie hoge
//   vensters op de begane grond, daarboven boogvensters met luiken. RCE 18486. Gezien: Mapillary 240224777858974,
//   304864911103937, 306215394362280. ═══
const g79 = gevel('0014100010923187', [-95.5, -223.4], [-80.5, -226.7]);
const g9 = sub(g79, '0014100010923187', 0, 4.5), g7 = sub(g79, '0014100010923187', 4.5, g79.breedte);
const C9 = { brick: '884a3a', arch: '9d6149', frame: 'f1ecdd', black: '1c1d1e', glass: '262f31', shut: '3e4d47', roof: '6a4a40', stone: 'a7a399' };
{
  k.node('hw9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 8.6;
  const holes = [rect(s(0.45), 0.8, s(1.75), 3.0), rect(s(2.45), 0.15, s(3.95), 3.3), rect(s(0.7), 4.3, s(1.6), 6.2), rect(s(2.7), 4.3, s(3.6), 6.2)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C9.brick, { holes });
  k.pane(s(1.1), 0.8, 3.0, 1.3, { colour: C9.frame, glass: C9.glass, cols: 2, rows: 2, transom: 2.3, frame: 0.08, bar: 0.035 });
  k.mat('natuursteen').block(s(0.5), 0.75, 0, s(1.7), 0.85, WALL + 0.07, C9.stone);
  k.arch(s(1.1), 3.0, 1.7, 0.18, 0.2, WALL, WALL + 0.03, C9.arch);
  k.pane(s(3.2), 0.15, 3.3, 1.5, { z: WALL - 0.08, colour: C9.frame, glass: C9.glass, panel: 2.3, panelColour: C9.black, transom: 2.45, frame: 0.1 });
  k.arch(s(3.2), 3.3, 1.8, 0.2, 0.22, WALL, WALL + 0.03, C9.arch);
  for (const x of [1.15, 3.15]) k.pane(s(x), 4.3, 6.2, 0.9, { colour: C9.frame, glass: C9.glass, cols: 2, rows: 3, transom: 5.6, frame: 0.06, bar: 0.03, arched: 0.0 });
  k.mat('schrijnwerk').block(s(3.75), 4.25, WALL, s(4.25), 6.15, WALL + 0.06, C9.shut);
  k.mat('baksteen').slab(gableOutline('trap', { x0: L, x1: R, y0: EAVE, top: 11.8, neck: 0.8, steps: 3 }), 0, WALL, C9.brick);
  k.mat('natuursteen').block(L - 0.03, EAVE - 0.04, 0, R + 0.03, EAVE + 0.1, WALL + 0.1, C9.stone);
  roofBack(L, R, EAVE + 0.4, 11.0, 6.0, C9.roof, { uit: 0.12 });
}
{
  k.node('hw7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 9.6, GX = [1.1, 3.9, 6.7, 9.5];
  const holes = [];
  for (const x of [1.4, 5.0, 8.6]) holes.push(rect(s(x - 0.8), 0.75, s(x + 0.8), 3.25));
  for (const x of GX) holes.push(rect(s(x - 0.55), 4.5, s(x + 0.55), 6.7), rect(s(x - 0.55), 7.5, s(x + 0.55), 9.2));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C9.brick, { holes });
  for (const x of [1.4, 5.0, 8.6]) {
    k.pane(s(x), 0.75, 3.25, 1.6, { colour: C9.black, glass: C9.glass, cols: 2, rows: 3, transom: 2.5, frame: 0.07, bar: 0.035 });
    k.mat('pleister').block(s(x) - 0.95, 0.65, 0, s(x) + 0.95, 0.75, WALL + 0.07, C9.frame);
    k.block(s(x) - 0.95, 0.75, 0, s(x) - 0.8, 3.3, WALL + 0.04, C9.frame); k.block(s(x) + 0.8, 0.75, 0, s(x) + 0.95, 3.3, WALL + 0.04, C9.frame);
    k.arch(s(x), 3.25, 2.0, 0.22, 0.24, WALL, WALL + 0.03, C9.arch);
  }
  for (const x of GX) {
    k.pane(s(x), 4.5, 6.7, 1.1, { colour: C9.frame, glass: C9.glass, cols: 2, rows: 4, transom: 6.0, frame: 0.06, bar: 0.03 });
    k.pane(s(x), 7.5, 9.2, 1.1, { colour: C9.frame, glass: C9.glass, cols: 2, rows: 3, frame: 0.06, bar: 0.03 });
    k.mat('schrijnwerk');
    for (const sg of [-1, 1]) k.block(s(x) + sg * 0.75 - 0.2, 4.5, WALL, s(x) + sg * 0.75 + 0.2, 6.7, WALL + 0.05, C9.shut);
  }
  k.mat('baksteen').slab(gableOutline('trap', { x0: L, x1: R, y0: EAVE, top: 13.0, neck: 1.2, steps: 4 }), 0, WALL, C9.brick);
  k.mat('natuursteen').block(L - 0.03, EAVE - 0.04, 0, R + 0.03, EAVE + 0.1, WALL + 0.1, C9.stone);
  roofBack(L, R, EAVE + 0.4, 12.0, 6.0, C9.roof, { uit: 0.12 });
}

// ═══════════════ Hardewikerstraat 11 (BAG 0014100010906487): wit stucwerk met horizontale banden (gebandeerd), zwarte plint,
//   links een venster met bovenlicht en rechts de zwarte deur; boven twee hoge ramen onder een kroonlijst. Gezien: Mapillary
//   240224777858974, 306215394362280, 2833824550202431. ═══
const g11 = gevel('0014100010906487', [-99.9, -221.8], [-95.5, -223.4]);
{
  k.node('hw11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e8e6dc', band: 'd6d3c7', frame: 'f4f2ea', black: '1b1c1e', glass: '2a3336', roof: '58463f' };
  const EAVE = 8.0;
  k.mat('pleister').slab(rect(L, 0.35, R, EAVE), 0, WALL, C.wall, { holes: [rect(s(0.4), 0.9, s(1.9), 3.1), rect(s(2.7), 0.35, s(4.0), 3.3), rect(s(0.5), 4.3, s(1.8), 6.7), rect(s(2.6), 4.3, s(3.9), 6.7)] });
  k.mat('natuursteen').block(L, 0, 0, R, 0.35, WALL + 0.03, C.black);
  for (let y = 0.9; y < EAVE - 0.2; y += 0.6) k.mat('pleister').block(L, y, WALL, R, y + 0.03, WALL + 0.02, C.band);
  k.pane(s(1.15), 0.9, 3.1, 1.5, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: 2.3, frame: 0.08 });
  k.pane(s(3.35), 0.35, 3.3, 1.3, { z: WALL - 0.08, colour: C.frame, glass: C.glass, panel: 2.3, panelColour: C.black, transom: 2.4, frame: 0.1 });
  for (const x of [1.15, 3.25]) k.pane(s(x), 4.3, 6.7, 1.3, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: 6.0, frame: 0.08, bar: 0.03 });
  k.mat('pleister').ledge(L - 0.03, R + 0.03, EAVE, prof([[0.06, 0.1], [0.14, 0.14], [0.26, 0.14]]), 'f0eee5', { ends: true });
  roofBack(L, R, EAVE + 0.4, 10.0, 5.0, C.roof);
}

// ═══════════════ Oude Ebbingestraat 72 / Hardewikerstraat 2 (BAG 0014100010934589, even zijde): de pui van het voormalige Halfords.
//   Rood bakstenen hoekpijler, blauwe etalagepui met witte lisenen, daarboven een donkerblauw bord en donkere bovenbouw met vijf ramen.
//   OSM (2024-11) noemt hier nu Chocolate Company; de foto's (2018) tonen Halfords: bordvorm van de foto, opschrift volgens OSM (geschat). ═══
const g72 = gevel('0014100010934589', [-58.1, -223.4], [-70.2, -221.5]);
{
  k.node('hw72-voor');
  const W = g72.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8a5040', blue: '1d2c8c', blueD: '16206a', rib: 'f0ede4', dark: '3b3f52', glass: '2a3340', cornice: 'e9e5da', roof: '58463f' };
  const FX = [2.2, 4.4, 6.6, 8.8, 11.0];
  k.mat('pleister').slab(rect(L, 4.4, R, 9.3), 0, WALL, C.dark, { holes: FX.map((x) => rect(s(x - 0.5), 5.4, s(x + 0.5), 7.6)).concat(FX.map((x) => rect(s(x - 0.45), 8.0, s(x + 0.45), 9.0))) });
  for (const x of FX) {
    k.pane(s(x), 5.4, 7.6, 1.0, { colour: C.rib, glass: C.glass, cols: 2, rows: 3, transom: 6.8, frame: 0.06, bar: 0.03 });
    k.pane(s(x), 8.0, 9.0, 0.9, { colour: C.rib, glass: C.glass, cols: 2, rows: 1, frame: 0.05 });
  }
  // begane grond: pijler, etalages, lisenen
  k.mat('baksteen').block(L, 0, 0, L + 1.5, 4.4, WALL + 0.02, C.brick);
  k.mat('schrijnwerk').block(s(1.5), 0, 0, R, 0.5, WALL + 0.03, C.blueD);
  k.pane(s(3.6), 0.5, 4.0, 3.5, { z: WALL - 0.1, colour: C.rib, glass: C.blue, cols: 3, rows: 1, transom: 3.1, frame: 0.06 });
  k.pane(s(7.9), 0.5, 4.0, 5.0, { z: WALL - 0.1, colour: C.rib, glass: C.blue, cols: 4, rows: 1, transom: 3.1, frame: 0.06 });
  k.pane(s(11.35), 0.5, 4.0, 1.8, { z: WALL - 0.1, colour: C.rib, glass: C.blue, cols: 2, rows: 1, transom: 3.1, frame: 0.06 });
  k.mat('pleister');
  for (let i = 0; i < 6; i++) { const x = s(5.6 + i * 0.34); k.block(x, 0, 0, x + 0.18, 4.4, WALL + 0.1, C.rib); } // witte lisenen
  k.block(s(1.5), 4.0, 0, R, 4.4, WALL + 0.06, C.blueD);
  merkBord(k, 'Chocolate Company', { x: (s(1.5) + R) / 2, y: 4.45, z: WALL + 0.06, w: 7.0, h: 0.75, tekst: 'CHOCOLATE COMPANY' });
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 9.3, prof([[0.06, 0.1], [0.16, 0.14], [0.3, 0.14]]), C.cornice, { ends: true });
  roofBack(L, R, 10.0, 11.4, 5.0, C.roof);
}

save('hardewikerstraat-1', k, [
  { knoop: 'hw1w-voor', bag: '0014100010955891', gevel: g1w },
  { knoop: 'hw1o-voor', bag: '0014100010920478', gevel: g1o },
  { knoop: 'hw3-voor', bag: '0014100010913434', gevel: g3 },
  { knoop: 'hw9-voor', bag: '0014100010923187', gevel: g9 },
  { knoop: 'hw7-voor', bag: '0014100010923187', gevel: g7 },
  { knoop: 'hw11-voor', bag: '0014100010906487', gevel: g11 },
  { knoop: 'hw72-voor', bag: '0014100010934589', gevel: g72 },
], { bron: 'docs/panden/hardewikerstraat-1.md', append: true });
for (const [n, g] of Object.entries({ g1w, g1o, g3, g9, g7, g11, g72 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
