// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfsingel, plak 7 (docs/panden/turfsingel-7.md): 51 (cream gestuct, rijk versierd, RCE 486448), 72 (kopgevel Bouma-complex),
// Kruitlaan 1 (De Souffleur), 90 (laag huis), 83 (kantoor 1962) en Turfsingel 92 / Nieuwe Sint Jansstraat 2 (Amsterdamse School 1927).
// Bakken: node scripts/bake/turfsingel-7.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Turfsingel 51 (BAG 0014100010946113, 8,30 m, BAG h 10,36; ± 1880): cream gestuct, twee lagen met pilasteromlijsting, deur rechts, balkon-erker met dakkapel, mansardedak.
//    Kleur gemeten: Commons 'Groningen Turfsingel 51.JPG' (CWKramer, 2010-10, CC BY-SA 3.0 nl, bewolkt), wand vak 500,600,45,260 → #c4c0ba (onderste vak 745,1000,45,340 #aaa49a, in boomschaduw); deur vak 1000,1100,60,250 → #2d322f; dak vak 780,260,60,100 → #797c7e (glazuur, spiegelt de lucht). Geen wb (geen neutraal vak).
//    Frontaal gezien (136 px/m): assen, raamhoogtes en kroonlijst uit de foto; dakhoek en erkerdiepte geschat. ──
const g51 = gevel('0014100010946113', [251.4, -191.2], [246.9, -198.2]);
const CR = 'c4c0ba';
huis(k, {
  knoop: 't51-voor', W: g51.breedte, mat: 'pleister', col: CR, eave: 8.1, winCol: '2d322f', glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.5, cols: [1.0, 2.65, 4.4], w: 1.0, rows: 4, paneO: { colour: '2d322f' } },
    { y0: 4.55, y1: 6.75, cols: [1.0, 4.4, 6.35], w: 1.0, rows: 4, paneO: { colour: '2d322f' } },
    { y0: 4.55, y1: 6.75, cols: [2.65], w: 1.0, rows: 4, paneO: { colour: '2d322f' } },
  ],
  cornice: { y: 8.1, col: CR, big: 1.3 },
  roof: { y0: 8.4, y1: 10.2, diep: 8, col: '797c7e', uit: 0.3 },
  extra: (c) => {
    k.mat('pleister');
    // pilasteromlijsting en sluitsteen bij elk raam
    for (const [y0, y1, xs] of [[0.95, 3.5, [1.0, 2.65, 4.4]], [4.55, 6.75, [1.0, 2.65, 4.4, 6.35]]]) for (const x of xs) {
      k.block(c.s(x) - 0.75, y0 - 0.05, 0, c.s(x) - 0.52, y1 + 0.3, WALL + 0.07, CR); k.block(c.s(x) + 0.52, y0 - 0.05, 0, c.s(x) + 0.75, y1 + 0.3, WALL + 0.07, CR);
      k.block(c.s(x) - 0.75, y1, 0, c.s(x) + 0.75, y1 + 0.3, WALL + 0.08, CR); k.block(c.s(x) - 0.17, y1 + 0.3, 0, c.s(x) + 0.17, y1 + 0.5, WALL + 0.1, CR);
    }
    k.mat('natuursteen'); for (const x of [1.0, 2.65, 4.4]) k.block(c.s(x) - 0.62, 0.86, 0, c.s(x) + 0.62, 0.95, WALL + 0.1, '6f7678'); // dorpels
    // deur rechts met bovenlicht
    k.mat('schrijnwerk').block(c.s(6.45) - 0.95, 0, WALL - 0.04, c.s(6.45) + 0.95, 3.55, WALL + 0.06, '2d322f');
    k.block(c.s(6.45) - 0.07, 0.05, WALL + 0.06, c.s(6.45) + 0.07, 2.85, WALL + 0.1, CR);
    k.pane(c.s(6.45), 2.9, 3.5, 1.6, { z: WALL + 0.07, colour: CR, glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    k.mat('pleister').block(c.L, 0, 0, c.R, 0.45, WALL + 0.04, '5c6266'); // plint
    // erker met balkon en dakkapel (midden-links)
    k.mat('pleister').block(c.s(2.2), 7.2, 0, c.s(5.0), 7.5, WALL + 1.0, CR); // balkonvloer
    k.block(c.s(2.3), 7.5, WALL + 0.9, c.s(4.9), 7.6, WALL + 1.0, CR);
    for (let x = 2.35; x < 4.95; x += 0.28) k.block(c.s(x), 7.6, WALL + 0.92, c.s(x) + 0.07, 8.45, WALL + 0.99, CR);
    k.block(c.s(2.3), 8.45, WALL + 0.9, c.s(4.9), 8.55, WALL + 1.0, CR);
    k.block(c.s(2.5), 7.5, 0, c.s(4.7), 10.4, WALL + 0.12, CR);
    k.pane(c.s(3.6), 7.7, 9.8, 1.5, { z: WALL + 0.13, colour: '2d322f', glass: '1d2328', cols: 2, rows: 4, frame: 0.06, depth: 0.06 });
    k.add([[c.s(2.45), 10.4, WALL + 0.15], [c.s(4.75), 10.4, WALL + 0.15], [c.s(3.6), 11.0, WALL + 0.15]], [[0, 1, 2]], CR);
  },
});

// ── Turfsingel 72 (BAG 0014100010907258, 7,00 m, BAG h 11,81; Bouma-complex 1937, RCE 486455): kopgevel met drietal ramen, steenreliëf, trapgevel met schoorsteen.
//    Kleur gemeten: Commons '20100904 Turfsingel 64-74b Groningen NL.jpg' (Wutsje, 2010-09-04, CC BY-SA 3.0, zon), vak 695,362,80,40 --zon → #ab918a (met wb op het witte kozijn 690,410,80,3 (3 px, bleek onbetrouwbaar: olijfgrijs) niet gebruikt).
//    Schuin gezien vanaf het zuiden; ramen en gevelreliëf geschat. ──
const g72 = gevel('0014100010907258', [296.5, -219.3], [299.7, -213.1]);
const BR72 = 'ab918a';
huis(k, {
  knoop: 't72-voor', W: g72.breedte, mat: 'baksteen', col: BR72, eave: 10.0, winCol: 'e6e2d4', glass: '1f2a30',
  top: { kind: 'trap', top: 13.2, neck: 1.0, steps: 4, col: BR72 },
  rows: [
    { y0: 1.0, y1: 2.7, cols: [1.5, 5.5], w: 1.0, rows: 3, paneO: { colour: '2a3a33' } },
    { y0: 4.3, y1: 6.5, cols: [3.5], w: 3.0, rows: 3, paneO: { colour: '2a3a33', cols: 3 } },
    { y0: 7.4, y1: 8.6, cols: [3.5], w: 1.2, rows: 2, paneO: { colour: '2a3a33' } },
  ],
  roof: { y0: 10.1, y1: 13.2, diep: 8, col: '1c1d20', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.s(3.5) - 0.4, 9.0, 0, c.s(3.5) + 0.4, 9.8, WALL + 0.08, '8a8f80'); // steenreliëf
    k.mat('baksteen').block(c.s(3.5) - 0.35, 13.2, -0.2, c.s(3.5) + 0.35, 14.3, 0.5, BR72); // schoorsteen
  },
});

// ── Kruitlaan 1 (BAG 0014100010935345, 5,10 m, BAG h 9,71; 1884; De Souffleur): rode baksteen, balkon op de eerste verdieping, rondboogramen met witte kozijnen, brede grijswitte kroonlijst, mansarde.
//    Kleur gemeten: Mapillary 461350111826383 (2021-06, zon), pijler vak 1810,200,32,180 --zon --wb 1717,345,6,50 (wit raamkozijn in zon) → #89685e; kroonlijst (grijswit) geschat #b9b8b2.
//    Schuin gezien (±54°): assen, balkonbreedte en indeling begane grond geschat. ──
const g1 = gevel('0014100010935345', [354.6, -108.2], [357.2, -103.8]);
const BR1 = '89685e';
huis(k, {
  knoop: 'kl1-voor', W: g1.breedte, mat: 'baksteen', col: BR1, eave: 7.2, winCol: 'dcd8cc', glass: '1d2328',
  rows: [
    { y0: 4.2, y1: 6.6, cols: [1.3, 3.8], w: 1.0, arch: 0.4, rows: 3, paneO: { colour: 'dcd8cc', arched: 0.4 } },
    { y0: 0.9, y1: 3.0, cols: [3.5], w: 1.7, rows: 2, paneO: { colour: '3a3b3e' } },
    { y0: 0.3, y1: 3.0, cols: [1.1], w: 1.0, rows: 3, sill: false, paneO: { colour: '2a2a2a' } },
  ],
  cornice: { y: 7.2, col: 'b9b8b2', big: 1.6 },
  roof: { y0: 7.8, y1: 9.7, diep: 6, col: '3b3e44', uit: 0.3 },
  extra: (c) => { // balkon op consoles met witte balusters
    k.mat('pleister').block(c.L - 0.1, 3.55, 0, c.R + 0.1, 3.8, WALL + 1.0, 'b9b8b2');
    k.block(c.L - 0.1, 4.5, WALL + 0.9, c.R + 0.1, 4.6, WALL + 1.0, 'dcd8cc');
    for (let x = c.L; x < c.R; x += 0.3) k.block(x, 3.8, WALL + 0.92, x + 0.07, 4.5, WALL + 0.99, 'dcd8cc');
  },
});

// ── Turfsingel 90 (BAG 0014100010907254, 4,90 m, BAG h 5,91; 1915): laag huis, rode baksteen, gele kozijnen, pannendak met dakkapel.
//    Kleur gemeten: Mapillary 461350111826383, vak 1908,520,130,70 --zon --wb 1717,345,6,50 → #7c6358; gele kozijnen geschat #d9c27a (meetvak viel in schaduw); grijsgroene kroonlijst geschat. ──
const g90 = gevel('0014100010907254', [357.2, -103.8], [359.8, -99.6]);
huis(k, {
  knoop: 't90-voor', W: g90.breedte, mat: 'baksteen', col: '7c6358', eave: 3.6, winCol: 'd9c27a', glass: '1d2328',
  rows: [{ y0: 0.8, y1: 2.9, cols: [1.1, 3.8], w: 1.4, rows: 3, paneO: { colour: 'd9c27a' } }],
  cornice: { y: 3.6, col: '9a9f94', big: 0.8 },
  roof: { y0: 4.2, y1: 5.9, diep: 5, col: '5b4a44', uit: 0.3 },
});

// ── Turfsingel 83 (BAG 0014100010913472, 20,20 m, BAG h 15,21; 1962): kantoor, donkerrode baksteen met rolluiken, betonnen luifel, houten entree rechts.
//    Kleur gemeten: Mapillary 184361890221357 (bewolkt), vak 1861,413,127,93 --wb 1748,587,67,266 (betonpijler onder de luifel) → #675858; rolluik vak 1770,150,45,150 → #959596.
//    Schuin gezien: assen en hoogtes geschat (6 assen, 3 verdiepingen). ──
const g83 = gevel('0014100010913472', [325.3, -66.4], [315.4, -84.0]);
huis(k, {
  knoop: 't83-voor', W: g83.breedte, mat: 'baksteen', col: '675858', eave: 14.6, winCol: 'c9c9c9', glass: '24292c',
  puiH: 3.6,
  rows: [
    { y0: 5.2, y1: 7.6, cols: [1.9, 5.2, 8.5, 11.8, 15.1, 18.4], w: 2.0, rows: 4, paneO: { colour: '959596', glass: '959596' } },
    { y0: 8.5, y1: 10.9, cols: [1.9, 5.2, 8.5, 11.8, 15.1, 18.4], w: 2.0, rows: 4, paneO: { colour: '959596', glass: '959596' } },
    { y0: 11.8, y1: 14.2, cols: [1.9, 5.2, 8.5, 11.8, 15.1, 18.4], w: 2.0, rows: 4, paneO: { colour: '959596', glass: '959596' } },
  ],
  pui: (c) => {
    k.mat('glas').add([[c.L + 0.1, 0.1, 0.05], [c.R - 0.1, 0.1, 0.05], [c.R - 0.1, 3.4, 0.05], [c.L + 0.1, 3.4, 0.05]], [[0, 1, 2, 3]], '24292c');
    k.mat('natuursteen').block(c.L - 0.1, 3.6, 0, c.R + 0.1, 4.2, WALL + 1.6, 'a9aaae'); // betonnen luifel
    k.mat('schrijnwerk').block(c.s(16.2), 0.1, WALL, c.s(19.2), 3.4, WALL + 0.1, 'b08a54'); // houten entree
    k.block(c.s(17.0), 0.2, WALL + 0.1, c.s(18.2), 3.0, WALL + 0.16, 'c29a5e');
  },
  roof: { y0: 14.7, y1: 15.2, diep: 10, col: '4a4a4c', uit: 0.1 },
});

// ── Turfsingel 92 / Nieuwe Sint Jansstraat 2 (BAG 0014100010909356, 24,40 m, BAG h 10,67; 1927, Amsterdamse School; FIER.): donkerbruine baksteen met ronde, uitkragende pijlers, witte kozijnen, begane grond met garagepoort en winkels.
//    Kleur gemeten: Mapillary 914379082675668 (2021, zon, wand in schaduw), vak 1635,538,88,88 --schaduw → #958986; geen wb. Opschriften op de foto (Afhalen & Bezorgen, reisbureau) niet nagebouwd: bestaan niet meer zeker.
//    Schuin gezien: asverdeling geschat (3 traveeën met pijlers). ──
const g92 = gevel('0014100010909356', [358.6, -97.4], [371.0, -76.4]);
const BR92 = '958986';
huis(k, {
  knoop: 't92-voor', W: g92.breedte, mat: 'baksteen', col: BR92, eave: 10.4, winCol: 'e6e4dc', glass: '1d2328',
  puiH: 3.9,
  rows: [
    { y0: 4.7, y1: 7.0, cols: [2.6, 4.5, 6.6, 10.5, 12.4, 14.3, 18.2, 20.1, 22.0], w: 1.2, rows: 3, paneO: {} },
    { y0: 7.7, y1: 9.9, cols: [2.6, 4.5, 6.6, 10.5, 12.4, 14.3, 18.2, 20.1, 22.0], w: 1.2, rows: 3, paneO: {} },
  ],
  pui: (c) => {
    k.mat('glas').add([[c.s(10.0), 0.1, 0.05], [c.s(23.0), 0.1, 0.05], [c.s(23.0), 3.7, 0.05], [c.s(10.0), 3.7, 0.05]], [[0, 1, 2, 3]], '1d2328'); // winkelpuien
    k.mat('schrijnwerk').block(c.s(2.0), 0.1, WALL, c.s(5.6), 3.5, WALL + 0.06, 'b9bbc0'); // garagepoort
    k.mat('pleister').block(c.s(7.2), 0, 0, c.s(9.4), 3.9, WALL + 0.25, 'f0efe9'); // wit portaal
  },
  extra: (c) => {
    k.mat('baksteen');
    for (const x of [0.7, 8.3, 16.2, 23.7]) k.turned(c.s(x), 3.9, WALL + 0.55, [[0, 0.1], [0.5, 0.62], [6.5, 0.62], [6.7, 0.7]], BR92);
  },
  roof: { y0: 10.5, y1: 11.2, diep: 10, col: '3b3b3d', uit: 0.2 },
});

const delen = [
  { knoop: 't51-voor', bag: '0014100010946113', gevel: g51 },
  { knoop: 't72-voor', bag: '0014100010907258', gevel: g72 },
  { knoop: 'kl1-voor', bag: '0014100010935345', gevel: g1 },
  { knoop: 't90-voor', bag: '0014100010907254', gevel: g90 },
  { knoop: 't83-voor', bag: '0014100010913472', gevel: g83 },
  { knoop: 't92-voor', bag: '0014100010909356', gevel: g92 },
];
save('turfsingel-7', k, delen, { bron: 'docs/panden/turfsingel-7.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
