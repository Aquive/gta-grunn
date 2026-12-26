// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 9. Oostwand (gevels kijken naar het westen; links = noord): Nieuwstad 23. Westwand (gevels naar het oosten; links = zuid): 59a/61, 63, 65, 87 (oostgevel, hoek Gedempte Zuiderdiep).
// (Folkingestraat 56 uit de plaklijst staat al in plak 8.)
// Bakken: node scripts/bake/folkingestraat-9.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/folkingestraat-9.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e6dd', GLAS = '1d2328', ZWART = '1a1c1e';
/** Doekluifel (schuin) met rechte voorrand. */
const awning = (x0, x1, y0, y1, uit, col) => {
  k.mat('schrijnwerk').add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};
/** Etalagepui: donkere achterwand, plint, ruiten met kozijnen (x vanaf links), deur optioneel, fries optioneel. */
const pui = (c, { h, kozijn = WIT, achter = '2a2e33', ruiten = [], deur = null, plint = 0.45, plintCol = '3a3d42', fries = null }) => {
  k.mat('schrijnwerk').block(c.L, 0, 0, c.R, h, WALL - 0.1, achter);
  k.block(c.L, 0, 0, c.R, plint, WALL + 0.04, plintCol);
  for (const [x, w, o] of ruiten) k.pane(c.s(x), plint, h - 0.1, w, { z: WALL - 0.06, colour: kozijn, glass: GLAS, cols: Math.max(1, Math.round(w / 1.1)), rows: 1, frame: 0.08, depth: 0.08, ...(o || {}) });
  if (deur) k.pane(c.s(deur.x), 0.12, h - 0.1, deur.w, { z: WALL - 0.06, colour: deur.col ?? kozijn, glass: deur.glass ?? GLAS, cols: 1, rows: 1, frame: 0.09, depth: 0.09, panel: deur.panel ?? 0.9, panelColour: deur.col ?? kozijn });
  if (fries) k.mat('schrijnwerk').block(c.L, h, 0, c.R, h + fries.h, WALL + 0.08, fries.col);
};
const bandjes = (c, ys, col, mat = 'natuursteen') => { k.mat(mat); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.12, WALL + 0.05, col); };
const ax = (W, n) => Array.from({ length: n }, (_, i) => (W * (2 * i + 1)) / (2 * n));

// ── Folkingestraat 59a/61 (BAG 0014100010946791, 9,6 m, BAG h 9,26; 1874): donkerbruine baksteen met witte vensters (vier assen, twee lagen), witte kroonlijst, bruine houten pilasterpui met olijfgroene panelen, drie deuren/etalages (hoek Nieuwstad).
//    Kleur gemeten: Mapillary 177807400801583 (2020-05-03, zon), baksteen van buurpand 57 vak 1505,90,30,200 --zon --wb 1555,232,90,12 → #6f645d (zelfde baksteen). Pui geschat (bruin #5a4034, olijf #6b6a3c).
//    Gezien: schuin (±40°). ──
const g59 = gevel('0014100010946791', [-92.8, 486.4], [-96.0, 477.4]);
const BR59 = '6f645d';
huis(k, {
  knoop: 'f59-voor', W: g59.breedte, mat: 'baksteen', col: BR59, eave: 8.5, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.5, y1: 6.9, cols: ax(g59.breedte, 4), w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 8.3, cols: ax(g59.breedte, 4), w: 1.1, rows: 2, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.5, col: WIT, big: 1.0 },
  roof: { y0: 8.6, y1: 9.3, diep: 7, col: '5a4d49', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.9, kozijn: '5a4034', achter: '2a2e33', plintCol: '2f3a4a', ruiten: [[c.W * 0.2, 1.9, { cols: 1, rows: 2 }], [c.W * 0.5, 1.9, { cols: 1, rows: 2 }]], deur: { x: c.W * 0.82, w: 1.1, col: '6b6a3c' } });
    for (const x of [0.05, c.W * 0.35, c.W * 0.66, c.W - 0.05]) k.mat('schrijnwerk').block(c.s(x) - 0.14, 0, WALL - 0.05, c.s(x) + 0.14, 3.9, WALL + 0.1, '5a4034'); // pilasters
    k.mat('schrijnwerk').block(c.L, 3.9, 0, c.R, 4.3, WALL + 0.12, '5a4034');
  },
});

// ── Nieuwstad 23 (BAG 0014100010934666, 7,2 m, BAG h 7,94; 1915): wit gepleisterd hoekpand met crème-gele vensteromlijsting, tweemaal drie hoge ramen, effen gevel; zijgevel aan de Nieuwstad.
//    Kleur GESCHAT (wit pleister #d9d4c4, omlijsting #e6dba0): foto's in schaduw of overbelicht (Mapillary 495240324956631/134501925387774, 2020-05-09: geen wit anker in dezelfde schaduw).
//    Gezien: schuin vanaf het noorden en frontaal vanaf de Nieuwstad. ──
const g23 = gevel('0014100010934666', [-86.6, 476.3], [-84.3, 483.1]);
huis(k, {
  knoop: 'n23-voor', W: g23.breedte, mat: 'pleister', col: 'd9d4c4', eave: 7.2, winCol: 'e6dba0', glass: GLAS, sillCol: 'e6dba0',
  rows: [
    { y0: 0.9, y1: 3.3, cols: ax(g23.breedte, 3), w: 1.05, rows: 4, paneO: { colour: 'e6dba0', cols: 2 } },
    { y0: 4.3, y1: 6.5, cols: ax(g23.breedte, 3), w: 1.05, rows: 4, paneO: { colour: 'e6dba0', cols: 2 } },
  ],
  cornice: { y: 7.2, col: 'e6dfc8', big: 0.9 },
  roof: { y0: 7.3, y1: 8.0, diep: 6, col: '5a4d49', uit: 0.15 },
});

// ── Folkingestraat 63 (BAG 0014100010926628, 14,7 m, BAG h 9,62; 1880): rode baksteen met witte kozijnen en brede witte etalage op de hoek met de Nieuwstad (frietwinkel, groen logo, zwarte deur), links daarvan lagere bakstenen voorbouw met drie boogramen.
//    Kleur: bewolkte foto (Mapillary 311161230412211, 2020-06-27) vak 1157,205,72,205 → #6d5b5e (GESCHAT: geen zon, geen wb-vak).
//    Gezien: schuin vanaf de Nieuwstad (±35°). ──
const g63 = gevel('0014100010926628', [-86.6, 507.4], [-90.6, 493.3]);
const BR63 = '6d5b5e';
huis(k, {
  knoop: 'f63-voor', W: g63.breedte, mat: 'baksteen', col: BR63, eave: 8.9, winCol: WIT, glass: GLAS, puiH: 3.5,
  rows: [
    { y0: 4.3, y1: 6.6, cols: [1.6, 4.2, 6.8], w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 4.5, y1: 7.0, cols: [10.3, 13.2], w: 1.15, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.4, y1: 8.7, cols: [10.3, 13.2], w: 1.15, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.9, col: WIT, big: 0.9 },
  roof: { y0: 9.0, y1: 9.65, diep: 8, col: '4c4f55', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.5, kozijn: WIT, achter: '2a2e33', plintCol: '24313c', ruiten: [[1.6, 1.5], [4.2, 1.5, { cols: 1 }], [6.8, 1.5], [11.9, 3.6, { cols: 2, rows: 2 }]], deur: { x: 9.1, w: 1.0, col: ZWART } });
  },
  extra: (c) => { merkBord(k, 'frietwinkel', { x: c.s(11.9), y: 3.6, z: WALL + 0.04, w: 2.4, h: 0.3, tekst: 'frietwinkel', bord: true, bg: '1a1c1e', fg: 'f4f4f2', font: 'archivo' }); },
});

// ── Folkingestraat 65 (BAG 0014100010919544, 9,6 m, BAG h 6,14; 1880): crème gepleisterd pand met twee grote rondboogramen met okerbruine houten kozijnen op de begane grond, consolelijst en één hoge verdieping met breed raam.
//    Kleur GESCHAT (crème #cfc8b4, kozijn oker #8a6a2a): muur in schaduw (Mapillary 2694208490877135, 2018-09-04) zonder wit anker in dezelfde schaduw.
//    Gezien: schuin vanaf het noorden (±40°). ──
const g65 = gevel('0014100010919544', [-83.8, 516.6], [-86.6, 507.4]);
huis(k, {
  knoop: 'f65-voor', W: g65.breedte, mat: 'pleister', col: 'cfc8b4', eave: 5.6, winCol: 'e0dac8', glass: GLAS, puiH: 3.9,
  rows: [{ y0: 4.2, y1: 5.3, cols: [g65.breedte * 0.3, g65.breedte * 0.7], w: 1.6, rows: 2, paneO: { colour: 'e0dac8', cols: 2 } }],
  cornice: { y: 5.6, col: 'e0dac8', big: 1.2 },
  roof: { y0: 5.7, y1: 6.2, diep: 6, col: '5a4d49', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.9, kozijn: '8a6a2a', achter: '2a2e33', plint: 0.5, plintCol: '3a3d42', ruiten: [[c.W * 0.2, 2.2, { arched: 0.6, cols: 1, rows: 2 }], [c.W * 0.58, 2.2, { arched: 0.6, cols: 1, rows: 2 }]], deur: { x: c.W * 0.86, w: 0.9, col: '8a6a2a' } });
  },
});

// ── Gedempte Zuiderdiep 87 (BAG 0014100010948933, oostgevel aan de Folkingestraat 9,0 m, BAG h 9,84; 1915): rode baksteen met sierstenen, witte vensteromlijsting, twee grote etalageramen met donkere ruiten (doppio), hoge ramen en een rond venster boven.
//    Kleur gemeten: Mapillary 2261168400681772 (2018-09-04, zon), vak 30,365,130,220 --zon --wb 208,250,22,300 (wit kozijn, zelfde zon) → #614d45 (zonder wb #624d42).
//    Gezien: frontaal-schuin vanaf het zuiden (±35°); de zuidgevel aan het Gedempte Zuiderdiep niet gebakken. ──
const g87 = gevel('0014100010948933', [-81.5, 530.3], [-82.3, 521.3]);
const BR87 = '614d45';
huis(k, {
  knoop: 'f87-voor', W: g87.breedte, mat: 'baksteen', col: BR87, eave: 9.1, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.9, y1: 3.3, cols: [1.7, 4.6], w: 1.9, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 4.3, y1: 6.7, cols: [1.5, 4.3, 7.3], w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 8.7, cols: [1.5, 4.3, 7.3], w: 1.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.1, col: WIT, big: 0.9 },
  roof: { y0: 9.2, y1: 9.9, diep: 7, col: '5a4d49', uit: 0.15 },
  extra: (c) => {
    k.mat('baksteen').block(c.L + 0.02, 0, 0, c.R - 0.02, 0.5, WALL + 0.05, '3a3d42'); // plint (geschat)
    merkBord(k, 'doppio', { x: c.s(1.7), y: 2.6, z: WALL + 0.02, w: 1.4, h: 0.3, tekst: 'doppio', bord: false, fg: 'e8643a', font: 'archivo' });
  },
});

const delen = [
  { knoop: 'f59-voor', bag: '0014100010946791', gevel: g59 },
  { knoop: 'n23-voor', bag: '0014100010934666', gevel: g23 },
  { knoop: 'f63-voor', bag: '0014100010926628', gevel: g63 },
  { knoop: 'f65-voor', bag: '0014100010919544', gevel: g65 },
  { knoop: 'f87-voor', bag: '0014100010948933', gevel: g87 },
];
save('folkingestraat-9', k, delen, { bron: 'docs/panden/folkingestraat-9.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
