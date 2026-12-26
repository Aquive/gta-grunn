// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 3. Westwand (even, gevels kijken naar het oosten; links = zuid): 68, 66a, 64. Oostwand (oneven,
// gevels kijken naar het westen; links = noord): 73, 71, 69a.
// Bakken: node scripts/bake/oude-ebbingestraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oude-ebbingestraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;
const WIT = 'eeece4', GLAS = '1d2328', DAK = '4a4d52';

/** Eén rij gelijke ramen: kolommen op regelmatige afstand. */
const kol = (W, n, rand = 1.0) => Array.from({ length: n }, (_, i) => +(rand + ((W - 2 * rand) * i) / Math.max(1, n - 1)).toFixed(2));

// ── Oude Ebbingestraat 68 (BAG 0014100010941643, 4,00 m, BAG h 8,98; OSM: Nedgame (videogames), 2020: leeg, TE HUUR): crème gepleisterd, twee lagen met twee hoge ramen, kroonlijst; winkelpui met
//    bordeauxrode fascia, rode deur links, grote etalage rechts met TE HUUR-bordje en grijze lisenen.
//    Kleur gemeten: Mapillary 318736276312645 (2020-06-09, dashcam, bewolkt), vak 1520,355,90,25 --wb 550,850,400,80 (asfalt) → zie CR68 (bewolkt: geschat). Grazend gezien (±15°). ──
const CR68 = '8a8b85';
const g68 = gevel('0014100010941643', [-53.1, -204.6], [-54, -208.5]);
huis(k, {
  knoop: 'oe68-voor', W: g68.breedte, mat: 'pleister', col: CR68, eave: 9.5, winCol: WIT, glass: GLAS,
  puiH: 3.5,
  rows: [
    { y0: 4.0, y1: 6.6, cols: [1.05, g68.breedte - 1.05], w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.15, y1: 9.1, cols: [1.05, g68.breedte - 1.05], w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.5, WALL + 0.06, '6f7479'); // grijze lisenen/plint
    k.block(c.L + L0, 2.95, WALL + 0.06, c.R - L0, 3.5, WALL + 0.12, '7a3144'); // bordeauxrode fascia
    k.pane(c.s(0.65), 0.0, 2.8, 0.9, { z: WALL + 0.07, colour: '7a3144', glass: '5d2230', cols: 1, rows: 1, frame: 0.07, depth: 0.09, panel: 0.9, panelColour: '8c2f33' }); // rode deur
    k.pane(c.s(2.45), 0.45, 2.8, 2.2, { z: WALL + 0.07, colour: 'e9e6d8', glass: '3a3e1c', cols: 1, rows: 1, frame: 0.08, depth: 0.1, transom: 2.15 });
    merkBord(k, 'TE HUUR', { x: c.s(2.45), y: 1.4, z: WALL + 0.09, w: 0.5, h: 0.55, tekst: 'TE HUUR', bord: true, bg: 'f2e600', fg: '1e1e1e', font: 'archivoBlack', frac: 0.3, bordDiepte: 0.02, pad: 0.04, depth: 0.01 });
  },
  cornice: { y: 9.5, col: 'f3f1e8', big: 0.9 },
  roof: { y0: 9.6, y1: 10.2, diep: 8, col: DAK, uit: 0.3 },
});

// ── Oude Ebbingestraat 66a (BAG 0014100010927594, 6,26 m, BAG h 10,27; 1650, verbouwd; OSM 66: Olaf Jansen, galerie): wit gepleisterd, drie hoge boogramen per laag, kroonlijst; begane grond donkere winkelpui met zwart zonnescherm.
//    Kleur gemeten: Mapillary 318736276312645 (2020-06-09, bewolkt), vak 1371,411,100,25 --wb 550,850,400,80 → zie WIT66 (bewolkt: geschat). Grazend gezien; aantal assen uit de foto, hoogtes geschat. ──
const WIT66 = 'abaca7';
const g66 = gevel('0014100010927594', [-51.3, -198.6], [-53.1, -204.6]);
huis(k, {
  knoop: 'oe66a-voor', W: g66.breedte, mat: 'pleister', col: WIT66, eave: 9.7, winCol: WIT, glass: GLAS,
  puiH: 3.5,
  rows: [
    { y0: 3.95, y1: 6.5, cols: kol(g66.breedte, 3, 1.2), w: 1.0, arch: 0.4, rows: 4, paneO: { colour: WIT, arched: 0.4, cols: 2 } },
    { y0: 7.05, y1: 9.3, cols: kol(g66.breedte, 3, 1.2), w: 0.95, arch: 0.4, rows: 4, paneO: { colour: WIT, arched: 0.4, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.5, WALL + 0.06, '2e3134');
    k.pane(c.s(1.7), 0.5, 2.8, 2.3, { z: WALL + 0.07, colour: '4a4d50', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(4.3), 0.0, 2.8, 1.0, { z: WALL + 0.07, colour: '4a4d50', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
    const y0 = 3.2, y1 = 2.8, z1 = WALL + 1.0;
    k.mat('schrijnwerk').add([[c.L + 0.2, y0, WALL + 0.1], [c.R - 0.2, y0, WALL + 0.1], [c.R - 0.2, y1, z1], [c.L + 0.2, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], '1f2124');
  },
  cornice: { y: 9.7, col: 'f3f1e8', big: 1.0 },
  roof: { y0: 9.8, y1: 10.3, diep: 8, col: DAK, uit: 0.3 },
});

// ── Oude Ebbingestraat 64 (BAG 0014100010911457, 5,51 m, BAG h 9,04; 1600, verbouwd; Kleine Butjesstraat 11a op de hoek): donkerbruine baksteen met crèmekleurige kozijnen, drie lagen met drie ramen, oranje zonwering,
//    kleine winkelpui met een geel zeshoekig uithangbord. Kleur gemeten: Mapillary 318736276312645 (2020-06-09, bewolkt), vak 1268,360,10,55 --wb 550,850,400,80 → zie BR64 (smal vak; bewolkt: geschat).
//    Grazend gezien (≥ 30° tegen de gevel). ──
const BR64 = '524945';
const g64 = gevel('0014100010911457', [-49.8, -192.9], [-51.3, -198.2]);
huis(k, {
  knoop: 'oe64-voor', W: g64.breedte, mat: 'baksteen', col: BR64, eave: 9.0, winCol: 'e6dcbf', glass: GLAS,
  puiH: 3.4,
  rows: [
    { y0: 3.9, y1: 6.0, cols: kol(g64.breedte, 3, 0.95), w: 0.9, rows: 4, paneO: { colour: 'e6dcbf', cols: 2 } },
    { y0: 6.5, y1: 8.6, cols: kol(g64.breedte, 3, 0.95), w: 0.9, rows: 4, paneO: { colour: 'e6dcbf', cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.4, WALL + 0.06, '3a3d40');
    k.pane(c.s(1.6), 0.5, 2.8, 2.1, { z: WALL + 0.07, colour: '6a6d70', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(4.2), 0.0, 2.8, 1.0, { z: WALL + 0.07, colour: '6a6d70', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
  },
  cornice: { y: 9.0, col: 'e6dcbf', big: 0.8 },
  roof: { y0: 9.1, y1: 9.9, diep: 8, col: DAK, uit: 0.3 },
});

// ── Oude Ebbingestraat 73 (BAG 0014100010941670, 5,47 m, BAG h 12,41; hoek Hofstraat): wit gepleisterd naoorlogs blok met drie lagen glazen balkons (witte platen, glazen balustrades), plat dak;
//    begane grond winkelpui onder het gele houten zonnescherm van 75. Kleur gemeten: Mapillary 166561858804819 (2020-06-09, bewolkt), (vak 165,280,70,20 bevatte glas en gaf een blauwige #6e7580: verworpen) → zie WIT73 = de witte buur 69a (geschat).
//    Grazend gezien; balkonverdeling uit de foto, maten geschat. ──
const WIT73 = '858785';
const g73 = gevel('0014100010941670', [-42.8, -217.8], [-41.1, -212.6]);
huis(k, {
  knoop: 'oe73-voor', W: g73.breedte, mat: 'pleister', col: WIT73, eave: 12.2, winCol: WIT, glass: '2a3438',
  puiH: 3.4,
  rows: [
    { y0: 4.2, y1: 6.5, cols: [1.45], w: 2.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.2, y1: 9.5, cols: [1.45], w: 2.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.2, y1: 12.0, cols: [1.45], w: 2.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.4, WALL + 0.06, '3b3e41');
    k.pane(c.s(1.6), 0.5, 2.9, 2.6, { z: WALL + 0.07, colour: '8a8d90', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(4.3), 0.0, 2.9, 0.95, { z: WALL + 0.07, colour: '8a8d90', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
  },
  extra: (c) => {
    // glazen balkons rechts naast de ramen, per laag een witte plaat met glazen balustrade en een witte zijwand
    for (const y of [3.95, 6.95, 9.95]) {
      k.mat('pleister').block(c.s(2.7), y, 0, c.R - 0.05, y + 0.14, WALL + 0.9, 'f2f0ea');
      k.mat('glas').block(c.s(2.7), y + 0.14, WALL + 0.86, c.R - 0.05, y + 1.1, WALL + 0.9, '3a464c');
      k.mat('pleister').block(c.s(2.7), y + 0.14, WALL, c.s(2.78), y + 1.1, WALL + 0.9, 'f2f0ea'); // zijwand
    }
    k.mat('pleister').block(c.L - 0.04, 12.2, 0, c.R + 0.04, 12.45, WALL + 0.18, 'f2f0ea'); // dakrand
  },
});

// ── Oude Ebbingestraat 71 (BAG 0014100010913460, 5,89 m, BAG h 15,22; 1896; OSM: LUI, café, 2018): rood-bruine baksteen met witte kozijnen, vier lagen met drie ramen, witte kroonlijst en een dakopbouw met vier kleine ramen;
//    donkere winkelpui met groene letters. Kleur gemeten: Mapillary 318736276312645 (2020-06-09, bewolkt), vak 30,230,30,60 --wb 550,850,400,80 → zie BR71 (bewolkt: geschat). Redelijk frontaal gezien (±20°). ──
const BR71 = '45332f';
const g71 = gevel('0014100010913460', [-41.1, -212.6], [-39, -207.1]);
huis(k, {
  knoop: 'oe71-voor', W: g71.breedte, mat: 'baksteen', col: BR71, eave: 13.3, winCol: WIT, glass: GLAS,
  puiH: 3.6,
  rows: [
    { y0: 4.0, y1: 6.7, cols: kol(g71.breedte, 3, 1.0), w: 1.05, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 9.9, cols: kol(g71.breedte, 3, 1.0), w: 1.05, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.5, y1: 13.0, cols: kol(g71.breedte, 3, 1.0), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.06, '26292c');
    k.pane(c.s(1.9), 0.5, 3.0, 2.8, { z: WALL + 0.07, colour: '3a3d40', glass: '14181b', cols: 3, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(4.75), 0.0, 3.0, 0.95, { z: WALL + 0.07, colour: '3a3d40', glass: '1a2024', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
    merkBord(k, 'LUI', { x: c.s(2.2), y: 3.05, z: WALL + 0.1, w: 1.5, h: 0.42, tekst: 'LUI', bord: false, fg: '3f8a4a', font: 'archivoBlack', frac: 0.9, depth: 0.03 });
  },
  cornice: { y: 13.3, col: 'f3f1e8', big: 1.2 },
  roof: { y0: 13.4, y1: 15.2, diep: 9, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.L + 0.45, 13.4, 0, c.R - 0.45, 14.9, WALL + 0.25, 'ece9de'); // dakopbouw (witte kap)
    for (const x of kol(g71.breedte, 4, 0.95)) k.pane(c.s(x), 13.75, 14.6, 0.5, { z: WALL + 0.26, colour: WIT, glass: GLAS, cols: 1, rows: 2, frame: 0.04, depth: 0.05 });
  },
});

// ── Oude Ebbingestraat 69a (BAG 0014100010920497, 6,33 m, BAG h 15,34; 1896): wit gepleisterd, vier lagen met drie hoge ramen en witte lijsten, kroonlijst met dakopbouw; grijze winkelpui (fotozaak, opschrift onleesbaar).
//    Kleur gemeten: Mapillary 318736276312645 (2020-06-09, bewolkt), vak 322,400,90,22 --wb 550,850,400,80 → zie WIT69 (bewolkt: geschat). Redelijk frontaal gezien; aantal assen uit de foto, hoogtes geschat. ──
const WIT69 = '858785';
const g69 = gevel('0014100010920497', [-39, -207.1], [-37, -201.1]);
huis(k, {
  knoop: 'oe69a-voor', W: g69.breedte, mat: 'pleister', col: WIT69, eave: 13.2, winCol: WIT, glass: GLAS,
  puiH: 3.6,
  rows: [
    { y0: 4.0, y1: 6.7, cols: kol(g69.breedte, 3, 1.1), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 9.9, cols: kol(g69.breedte, 3, 1.1), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.5, y1: 12.9, cols: kol(g69.breedte, 3, 1.1), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.06, '3b3e41');
    k.pane(c.s(1.8), 0.5, 3.0, 2.9, { z: WALL + 0.07, colour: '5a5d60', glass: GLAS, cols: 3, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(4.9), 0.0, 3.0, 1.1, { z: WALL + 0.07, colour: '5a5d60', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
  },
  cornice: { y: 13.2, col: 'f3f1e8', big: 1.2 },
  roof: { y0: 13.3, y1: 15.3, diep: 9, col: DAK, uit: 0.3 },
});

const delen = [
  { knoop: 'oe68-voor', bag: '0014100010941643', gevel: g68 },
  { knoop: 'oe66a-voor', bag: '0014100010927594', gevel: g66 },
  { knoop: 'oe64-voor', bag: '0014100010911457', gevel: g64 },
  { knoop: 'oe73-voor', bag: '0014100010941670', gevel: g73 },
  { knoop: 'oe71-voor', bag: '0014100010913460', gevel: g71 },
  { knoop: 'oe69a-voor', bag: '0014100010920497', gevel: g69 },
];
save('oude-ebbingestraat-3', k, delen, { bron: 'docs/panden/oude-ebbingestraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
