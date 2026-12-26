// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gelkingestraat, plak 3, oostwand (gevels kijken naar het westen; links = noord): 20 (0014100010923276), 24 (…27713), 26 (…44502),
// 28 (…16221), 30 (…27712), 23 (…34701) en 25 (…09223). Bakken: node scripts/bake/gelkingestraat-3.mjs.
// Bronnen, gemeten kleuren en gezien/geschat: docs/panden/gelkingestraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const DAK = '4d4a48';

// ── Gelkingestraat 20 (BAG 0014100010923276, 10,7 m; rijksmonument 18461, 1600; BAG h 9,55): donkerrode baksteen, één
//    verdieping met drie hoge ramen in crème omlijsting onder een groot oranje pannendak met dakramen, op de begane grond
//    witte pilasters en lijsten (links Peking-winkel, deur met rode deur, rechts grote etalage); verticale Peking-bord.
//    Kleur: Commons 'Groningen Gelkingestraat 20.JPG' (2010-10-05, zon; schuin) vak 1045,430,70,230 --zon → #4c3332
//    (witte pilaster overbelicht, dus geen anker; geschat dakpan #b8562e). ──
const g20 = gevel('0014100010923276', [120.4, 198.1], [124.5, 208]);
huis(k, {
  knoop: 'g20-voor', W: g20.breedte, mat: 'baksteen', col: '4c3332', eave: 7.6, puiH: 4.0, winCol: 'e0d6bd', glass: '1f282c',
  rows: [{ y0: 4.6, y1: 7.0, cols: [1.9, 5.4, 9.0], w: 1.15, rows: 4, paneO: { colour: 'e0d6bd', cols: 2 } }],
  cornice: { y: 7.6, col: 'e8dcc0', big: 0.9, mat: 'pleister' },
  roof: { y0: 7.8, y1: 10.2, diep: 9, col: 'b8562e', uit: 0.35 },
  extra: (c) => {
    const { s } = c, W = c.W;
    k.mat('pleister').block(c.L, 3.95, 0.02, c.R, 4.55, WALL + 0.06, 'e6e2d8'); // witte fries boven de pui
    for (const x of [0.15, 3.3, 3.9, 5.9, W - 0.18]) k.block(s(x) - 0.14, 0.0, 0.02, s(x) + 0.14, 4.0, WALL + 0.1, 'e6e2d8'); // pilasters
    k.pane(s(1.7), 1.0, 3.7, 2.7, { z: WALL - 0.04, colour: 'e6e2d8', glass: '23272a', cols: 3, rows: 1, frame: 0.08, transom: 2.9, top: { cols: 3 } });
    k.pane(s(4.7), 0.4, 3.9, 1.7, { z: WALL - 0.02, colour: 'e6e2d8', glass: '23272a', cols: 1, rows: 1, frame: 0.08, panel: 2.3, panelColour: '7a1f26' }); // rode deur
    k.pane(s(8.0), 0.9, 3.6, 3.9, { z: WALL - 0.04, colour: 'e6e2d8', glass: '23272a', cols: 3, rows: 1, frame: 0.1, transom: 2.9, top: { cols: 3 } });
    merkBord(k, 'PEKING', { x: s(1.9), y: 3.2, z: WALL + 0.1, w: 1.5, h: 0.55, tekst: 'PEKING', bord: true, bg: 'e8c52b', fg: '1f8e8a', font: 'archivoBlack', bordDiepte: 0.1 });
  },
});

// ── Gelkingestraat 24 (BAG 0014100010927713, 5,9 m; rijksmonument 18462, 1539; natuursteen): renaissance-trapgevel van rode
//    baksteen met oker lijsten en voluten, drie hoge ramen met waaiervormige lunetten, brede deuromlijsting met schelp,
//    rechts twee etalages met schelpbogen. Commons 'Groningen Gelkingestraat 24.JPG' (2010-09-27, bewolkt), frontaal
//    (192 px/m). Kleur: vak 1500,960,90,400 --bewolkt → #9d7c73 (6 % overbelicht: geschat); oker vak 450,1650,40,700 → #bf9661. ──
const g24 = gevel('0014100010927713', [127.5, 213.4], [130.2, 218.6]);
{
  const OK = 'bf9661', BR = '9d7c73', DR = '5a1f26';
  huis(k, {
    knoop: 'g24-voor', W: g24.breedte, mat: 'baksteen', col: BR, eave: 9.3, puiH: 4.4, winCol: '4a2a26', glass: '1f282c',
    rows: [{ y0: 5.55, y1: 8.0, cols: [1.17, 2.93, 4.7], w: 1.3, rows: 4, paneO: { colour: '4a2a26', cols: 2 } }],
    top: { kind: 'trap', top: 12.6, neck: 1.4, steps: 3, col: BR },
    roof: { y0: 9.4, y1: 12.0, diep: 8, col: DAK, uit: 0.2 },
    extra: (c) => {
      const { s } = c, W = c.W;
      k.mat('natuursteen');
      for (const x of [1.17, 2.93, 4.7]) { // oker omlijsting + lunet
        k.block(s(x) - 0.82, 5.5, 0.02, s(x) - 0.65, 8.3, WALL + 0.07, OK); k.block(s(x) + 0.65, 5.5, 0.02, s(x) + 0.82, 8.3, WALL + 0.07, OK);
        k.block(s(x) - 0.82, 8.0, 0.02, s(x) + 0.82, 8.45, WALL + 0.09, OK);
        k.block(s(x) - 0.6, 8.45, 0.02, s(x) + 0.6, 8.75, WALL + 0.08, OK);
      }
      k.block(c.L - 0.03, 9.05, 0, c.R + 0.03, 9.45, WALL + 0.16, OK); // kroonlijst
      k.block(c.L, 4.45, 0.02, c.R, 4.7, WALL + 0.06, OK); // band boven de pui
      k.block(c.L - 0.03, 0, 0, c.R + 0.03, 0.55, WALL + 0.08, '5e625f'); // plint
      k.block(s(0.1), 0.55, 0.02, s(2.1), 4.6, WALL + 0.07, OK); k.block(s(0.3), 0.55, WALL + 0.07, s(1.9), 4.4, WALL + 0.09, BR); // deuromlijsting
      k.pane(s(1.1), 0.55, 3.35, 1.3, { z: WALL + 0.0, colour: DR, glass: DR, cols: 2, rows: 3, frame: 0.1, panel: 2.8, panelColour: DR });
      k.pane(s(1.1), 3.4, 4.35, 1.4, { z: WALL + 0.02, colour: OK, glass: '1f282c', cols: 2, rows: 1, frame: 0.07 });
      for (const x of [3.35, 4.95]) k.pane(s(x), 1.2, 4.0, 1.4, { z: WALL - 0.04, colour: DR, glass: 'cfc6b5', cols: 1, rows: 2, frame: 0.1, transom: 3.1, top: { cols: 2 } });
      k.block(s(2.4), 0.55, 0.02, c.R, 1.2, WALL + 0.1, '5e625f'); // stenen onderpui
      // gevel-bovenvenster
      k.pane(s(W / 2), 9.7, 11.0, 0.95, { z: WALL - 0.02, colour: OK, glass: '1f282c', cols: 2, rows: 2, frame: 0.07, depth: 0.06 });
    },
  });
}

// ── Gelkingestraat 26 (BAG 0014100010944502, 5,4 m; gem. monument, 1550, winkelhuis; BAG h 7,68 maar op de foto ±10 m
//    tot de goot): rode baksteen met segmentbogen, witte kozijnen, brede witte kroonlijst, zwarte pui (Captain Cook,
//    bruin bord). Alleen de linker 1,6 m frontaal (rechterbuur op de foto van nr. 24); het overige schuin (Mapillary
//    171743868199066, 2020-06-24). Kleur: Commons 24, vak 1640,950,55,430 --bewolkt → #a07767; kroonlijst vak
//    1700,540,200,50 → #b4aa9f (geschat). ──
const g26 = gevel('0014100010944502', [130.2, 218.9], [133, 223.5]);
huis(k, {
  knoop: 'g26-voor', W: g26.breedte, mat: 'baksteen', col: 'a07767', eave: 10.0, puiH: 5.0, winCol: 'e8e6e0', glass: '1f282c',
  rows: [
    { y0: 5.4, y1: 7.9, cols: [1.0, 2.7, 4.4], w: 1.1, rows: 4, paneO: { colour: 'e8e6e0', cols: 2 } },
    { y0: 8.2, y1: 9.2, cols: [1.0, 2.7, 4.4], w: 1.0, rows: 2, paneO: { colour: 'e8e6e0', cols: 2 } },
  ],
  cornice: { y: 9.6, col: 'b4aa9f', big: 1.3, mat: 'pleister' },
  roof: { y0: 10.0, y1: 11.2, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.02, 0, 0.04, c.R - 0.02, 4.97, WALL - 0.09, '17171a');
    k.pane(c.s(2.7), 0.5, 3.6, 4.4, { z: WALL - 0.04, colour: '2a2220', glass: '1d2124', cols: 3, rows: 1, frame: 0.07 });
    merkBord(k, 'CAPTAIN COOK', { x: c.s(2.7), y: 3.9, z: WALL + 0.03, w: 3.8, h: 0.9, tekst: 'CAPTAIN COOK', bord: true, bg: '6b3a25', fg: 'e8dcc8', font: 'playfair', bordDiepte: 0.08 });
  },
});

// ── Gelkingestraat 28 (BAG 0014100010916221, 6,2 m; gem. monument, 1550; BAG h 9,09): crème stucgevel, twee grote
//    rondboogpuien met witte pilasters, erboven twee lagen witte ramen en een witte kroonlijst. Alleen schuin gezien
//    (Mapillary 1754672194712534, 474893330426072, 2020). Kleur: Mapillary 474893330426072 (bewolkt, regen) vak 30,300,60,120
//    --bewolkt → #a5a195 (geschat). ──
const g28 = gevel('0014100010916221', [133.2, 223.8], [136, 229.3]);
huis(k, {
  knoop: 'g28-voor', W: g28.breedte, mat: 'pleister', col: 'a5a195', eave: 9.6, puiH: 4.3, winCol: 'e8e6dd', glass: '1f282c',
  rows: [
    { y0: 5.0, y1: 7.3, cols: [1.5, 4.7], w: 1.15, rows: 4, paneO: { colour: 'e8e6dd', cols: 2 } },
    { y0: 7.9, y1: 9.2, cols: [1.5, 4.7], w: 1.0, rows: 3, paneO: { colour: 'e8e6dd', cols: 2 } },
  ],
  cornice: { y: 9.6, col: 'e8e6dd', big: 1.2 },
  roof: { y0: 9.9, y1: 10.9, diep: 8, col: DAK, uit: 0.25 },
  extra: (c) => {
    for (const x of [0.1, 3.1, c.W - 0.1]) k.mat('pleister').block(c.s(x) - 0.15, 0, 0, c.s(x) + 0.15, 4.3, WALL + 0.1, 'e8e6dd');
    for (const x of [1.6, 4.65]) k.pane(c.s(x), 0.7, 4.0, 2.5, { z: WALL - 0.04, colour: 'e8e6dd', glass: '23272a', cols: 3, rows: 1, frame: 0.08, arched: 0.6 });
    k.mat('natuursteen').block(c.L, 4.3, 0.02, c.R, 4.6, WALL + 0.1, 'e8e6dd');
  },
});

// ── Gelkingestraat 30 (BAG 0014100010927712, 5,0 m; 1870; BAG h 8,32): wit geschilderde baksteen, twee lagen ramen met rode
//    kozijnen, begane grond: donkergrijze pui met groene kozijnen en glas-in-lood bovenlicht, groene deur. Mapillary
//    800052467304150 (2020-06-06, bewolkt), schuin. Kleur: vak 330,330,80,90 --bewolkt → #c4c2ba (geschat). ──
const g30 = gevel('0014100010927712', [136, 229.3], [138.3, 233.7]);
huis(k, {
  knoop: 'g30-voor', W: g30.breedte, mat: 'baksteen', col: 'c4c2ba', eave: 9.4, puiH: 3.9, winCol: 'a02f35', glass: '1f282c',
  rows: [
    { y0: 4.6, y1: 6.9, cols: [1.3, 3.6], w: 1.05, rows: 4, paneO: { colour: 'a02f35', cols: 2 } },
    { y0: 7.5, y1: 9.0, cols: [1.3, 3.6], w: 1.0, rows: 3, paneO: { colour: 'a02f35', cols: 2 } },
  ],
  cornice: { y: 9.4, col: 'd9d6cd', big: 0.8 },
  roof: { y0: 9.7, y1: 10.6, diep: 8, col: DAK, uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.02, 0, 0.04, c.R - 0.02, 3.87, WALL - 0.09, '3d3f3b');
    k.pane(c.s(1.4), 0.7, 3.5, 2.4, { z: WALL - 0.04, colour: '3f9a3e', glass: 'b9b2a2', cols: 2, rows: 1, frame: 0.08, transom: 2.8, top: { cols: 4 } });
    k.pane(c.s(3.9), 0.2, 3.5, 1.0, { z: WALL - 0.02, colour: '3f9a3e', glass: '2a3a2b', cols: 1, rows: 1, frame: 0.1, panel: 1.3, panelColour: '3f9a3e' });
  },
});

// ── Gelkingestraat 23 (BAG 0014100010934701, 4,8 m; 1885; BAG h 11,15): GESCHAT — alleen als buurfragment gezien links van
//    nr. 25 (Commons 'Groningen Gelkingestraat 25.JPG'): rode baksteen, donkere begane grond, drie lagen. Kleur: vak
//    5,1000,55,260 --bewolkt → #b28b81 (buurfragment: geschat). ──
const g23 = gevel('0014100010934701', [126.8, 260.2], [128.8, 264.6]);
huis(k, {
  knoop: 'g23-voor', W: g23.breedte, mat: 'baksteen', col: 'b28b81', eave: 10.6, puiH: 3.9, winCol: 'dcd8cc', glass: '1f282c',
  rows: [
    { y0: 4.7, y1: 7.2, cols: [2.4], w: 1.5, rows: 4, paneO: { colour: 'dcd8cc', cols: 2 } },
    { y0: 7.9, y1: 10.1, cols: [2.4], w: 1.5, rows: 4, paneO: { colour: 'dcd8cc', cols: 2 } },
  ],
  cornice: { y: 10.6, col: 'dcd8cc', big: 0.9 },
  roof: { y0: 10.9, y1: 12.0, diep: 8, col: '6a4a3c', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.02, 0, 0.04, c.R - 0.02, 3.87, WALL - 0.09, '1c1c1f');
    k.pane(c.s(2.4), 0.5, 3.4, 3.4, { z: WALL - 0.04, colour: '2a2a2e', glass: '1b2023', cols: 3, rows: 1, frame: 0.06 });
  },
});

// ── Gelkingestraat 25 (BAG 0014100010909223, 9,0 m; 1885; BAG h 12,9; lijstgevel, rijksmonument 485600): eclectische gevel
//    van donkerpaarsbruine baksteen met grijze pilasters en rustica, twee lagen vier rondboogramen (groene kozijnen), baluster-
//    borstwering, geprofileerde kroonlijst met fries en een leien dak; begane grond: crème pui met twee etalages, middendoorgang
//    en een boogdeur links (pizzabakkerij Hans en Johnny, 2010). Commons 'Groningen Gelkingestraat 25.JPG' (2010-10-09,
//    bewolkt), frontaal (176 px/m). Kleur: vak 898,1010,56,450 --bewolkt → #928783 (6 % overbelicht: geschat); grijs vak
//    1625,900,50,650 → #9f9ea0; crème vak 365,1800,60,600 → #cbc6b3. ──
const g25 = gevel('0014100010909223', [126.8, 274.8], [123.5, 266.4]);
huis(k, {
  knoop: 'g25-voor', W: g25.breedte, mat: 'baksteen', col: '928783', eave: 12.2, puiH: 4.6, winCol: '1f3a2e', glass: '1f282c',
  rows: [
    { y0: 5.25, y1: 7.9, cols: [1.86, 3.54, 5.31, 7.08], w: 1.15, arch: 0.45, rows: 4, paneO: { colour: '1f3a2e', arched: 0.45, cols: 2 } },
    { y0: 9.65, y1: 11.45, cols: [2.0, 3.65, 5.3, 6.95], w: 1.15, arch: 0.45, rows: 3, paneO: { colour: '1f3a2e', arched: 0.45, cols: 2 } },
  ],
  cornice: { y: 12.55, col: 'cbc6b3', big: 1.6, mat: 'pleister' },
  roof: { y0: 13.1, y1: 14.0, diep: 9, col: '4a4d52', uit: 0.3 },
  extra: (c) => {
    const { s } = c, W = c.W;
    k.mat('natuursteen');
    for (const x of [0.3, W - 0.3]) k.block(s(x) - 0.28, 4.6, 0.02, s(x) + 0.28, 12.3, WALL + 0.12, '9f9ea0'); // grijze pilasters
    k.block(c.L - 0.03, 8.55, 0.02, c.R + 0.03, 9.1, WALL + 0.1, '9f9ea0'); // grijze tussenlijst
    k.mat('natuursteen').block(c.L, 4.45, 0.02, c.R, 5.0, WALL + 0.07, 'cbc6b3'); // lijst boven de pui
    for (let i = 0; i < 4; i++) k.mat('natuursteen').block(s(1.86 + i * 1.74) - 0.55, 4.7, WALL + 0.0, s(1.86 + i * 1.74) + 0.55, 5.1, WALL + 0.06, '2b2b2e'); // balusterborstwering
    // begane grond: crème pui, twee etalages, middendoorgang, boogdeur links
    k.mat('schrijnwerk').block(c.L + 0.02, 0, 0.04, c.R - 0.02, 4.42, WALL - 0.09, '1f2a26');
    for (const x of [1.9, 3.95, 5.1, 7.2]) k.mat('pleister').block(s(x) - 0.13, 0.5, 0.02, s(x) + 0.13, 4.45, WALL + 0.06, 'cbc6b3'); // stijlen
    k.pane(s(2.9), 0.55, 3.7, 1.9, { z: WALL - 0.04, colour: 'cbc6b3', glass: '23272a', cols: 1, rows: 1, frame: 0.08 });
    k.pane(s(7.2), 0.55, 3.7, 2.1, { z: WALL - 0.04, colour: 'cbc6b3', glass: '23272a', cols: 1, rows: 1, frame: 0.08 });
    k.pane(s(5.03), 0.2, 3.6, 1.0, { z: WALL - 0.06, colour: 'cbc6b3', glass: '3a3a38', cols: 1, rows: 1, frame: 0.08, arched: 0.3 });
    k.pane(s(0.95), 0.2, 3.3, 1.0, { z: WALL - 0.02, colour: 'cbc6b3', glass: '1f3a2e', cols: 1, rows: 1, frame: 0.08, panel: 3.3, panelColour: '1f3a2e' });
    merkBord(k, 'PIZZABAKKERIJ', { x: s(2.9), y: 2.6, z: WALL - 0.02, w: 1.7, h: 0.3, tekst: 'PIZZABAKKERIJ', bord: false, fg: 'e8e6e0', font: 'playfair' });
    merkBord(k, 'PIZZABAKKERIJ', { x: s(7.2), y: 2.6, z: WALL - 0.02, w: 1.7, h: 0.3, tekst: 'PIZZABAKKERIJ', bord: false, fg: 'e8e6e0', font: 'playfair' });
  },
});

const delen = [
  { knoop: 'g20-voor', bag: '0014100010923276', gevel: g20 },
  { knoop: 'g24-voor', bag: '0014100010927713', gevel: g24 },
  { knoop: 'g26-voor', bag: '0014100010944502', gevel: g26 },
  { knoop: 'g28-voor', bag: '0014100010916221', gevel: g28 },
  { knoop: 'g30-voor', bag: '0014100010927712', gevel: g30 },
  { knoop: 'g23-voor', bag: '0014100010934701', gevel: g23 },
  { knoop: 'g25-voor', bag: '0014100010909223', gevel: g25 },
];
save('gelkingestraat-3', k, delen, { bron: 'docs/panden/gelkingestraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
