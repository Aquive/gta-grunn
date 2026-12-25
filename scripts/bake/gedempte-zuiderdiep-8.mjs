// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 8 (oneven kant, gevels kijken naar het zuidoosten; links = zuidwest): 11, 13, 17 (hoek Burchtstraat-kant), 19 (Burchtstraat 5b, 1986), 21, 23/23a.
// Bakken: node scripts/bake/gedempte-zuiderdiep-8.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gedempte-zuiderdiep-8.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const GLAS = '1d2328';
const cornice = (c, y, col, h = 0.4, uit = 0.2) => k.mat('pleister').block(c.L - 0.06, y, 0, c.R + 0.06, y + h, WALL + uit, col);
/** Winkelpui: grote ruit (kozijn + glas) met plint. */
const winkel = (c, x, w, y1, frame, o = {}) => k.pane(c.s(x), 0.3, y1, w, { z: WALL - 0.06, colour: frame, glass: o.glass ?? GLAS, cols: o.cols ?? 2, rows: 1, frame: 0.07, depth: 0.07, ...o.extra });

// ── Gedempte Zuiderdiep 11 (BAG 0014100010910976, 5,10 m, BAG h 10,07; 1915): wit geschilderde gevel, twee lagen met hoge ramen met witte omlijsting en witte kroonlijst; beneden winkel/terras met rode luifels (La Martina-restaurant, glasopschrift).
//    Kleur: Mapillary 465524821176965 (2020-05-05, avondschaduw), vak 1870,240,40,160: de meting klemt op wit (--schaduw, hex #ffffff) → GESCHAT wit #f0efec (geen fotometrische meting mogelijk).
//    Schuin gezien (±25°); vensterassen en verdiepingshoogtes uit de overlay op Mapillary 465524821176965 en 1213821299071409, hoogtes geschat. ──
const g11 = gevel('0014100010910976', [238.1, 405.3], [242.6, 402.9]);
const WIT = 'f0efec';
huis(k, {
  knoop: 'gz11-voor', W: g11.breedte, mat: 'pleister', col: WIT, eave: 9.4, winCol: 'f4f3ef', glass: GLAS, puiH: 3.6,
  rows: [
    { y0: 4.15, y1: 6.5, cols: [1.3, 3.8], w: 1.5, rows: 3, paneO: { colour: 'f4f3ef', cols: 2 } },
    { y0: 6.95, y1: 8.95, cols: [1.3, 3.8], w: 1.5, rows: 3, paneO: { colour: 'f4f3ef', cols: 2 } },
  ],
  cornice: { y: 9.4, col: WIT, big: 1.2 },
  roof: { y0: 9.8, y1: 10.0, diep: 8, col: '5b5d62', uit: 0.2 },
  extra: (c) => {
    winkel(c, 2.55, 4.7, 3.55, 'f4f3ef', { cols: 3 });
    for (const x of [1.25, 3.85]) k.mat('schrijnwerk').block(c.s(x) - 1.0, 3.2, WALL, c.s(x) + 1.0, 3.55, WALL + 0.45, 'a01c22'); // rode luifels
  },
});

// ── Gedempte Zuiderdiep 13 (BAG 0014100010948977, 5,78 m, BAG h 9,04; 1915; gemeentelijk monument; La Martina steak & grill café): rode baksteen, vier segmentboogramen met witte omlijsting, brede witte kroonlijst met krullen, rode pannen dak met witte dakkapel.
//    Kleur gemeten: Commons 'Gedempte Zuiderdiep 13.jpg' (2017-02-12, CC BY-SA 4.0), baksteen vak 560,1110,40,170 --zon, foto eerst van ProPhoto naar sRGB omgezet (kroonlijst is crème, dus geen wb) → #741f27 (zonvak 235,1100,50,180: #611d26); kroonlijst/kozijnen crème → #d8c7b1 (vak 400,860,700,50, 40 % overbelicht: ondergrens, geschat); dak: geschat #8a4a35.
//    Frontaal gezien (≈ 220 px/m): assen en raamhoogtes uit de foto; de 2020-gevel (Mapillary) toont de buur op nr. 11 wit. ──
const g13 = gevel('0014100010948977', [233.1, 408.4], [238.1, 405.5]);
const R13 = '741f27', CREME = 'd8c7b1';
huis(k, {
  knoop: 'gz13-voor', W: g13.breedte, mat: 'baksteen', col: R13, eave: 7.6, winCol: CREME, glass: GLAS, puiH: 3.5,
  rows: [{ y0: 4.25, y1: 6.5, cols: [0.88, 2.29, 3.64, 4.95], w: 1.1, arch: 0.18, rows: 4, paneO: { colour: CREME, arched: 0.18, cols: 1 } }],
  cornice: { y: 6.95, col: CREME, big: 1.5 },
  roof: { y0: 7.6, y1: 9.0, diep: 7, col: '8a4a35', uit: 0.3 },
  extra: (c) => {
    // dakkapel (wit) op het dak
    k.mat('pleister').block(c.s(2.9) - 0.7, 7.7, -0.6, c.s(2.9) + 0.7, 9.0, WALL + 0.35, CREME);
    k.pane(c.s(2.9), 7.95, 8.8, 0.7, { z: WALL + 0.36, colour: 'f2eee2', glass: GLAS, cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    // winkelpui: donkere luifel en glas
    k.mat('schrijnwerk').block(c.L + 0.1, 3.3, WALL, c.R - 0.1, 3.7, WALL + 0.9, '2b2d31');
    winkel(c, 2.2, 3.4, 3.2, '2b2d31', { cols: 3 });
  },
});

// ── Gedempte Zuiderdiep 17 (BAG 0014100010937330, voorgevel 8,80 m + zijgevel Burchtstraat 7,93 m, BAG h 10,79; 1850; rijksmonument): hoekhuis met rode pannen kap, bruinrode baksteen, vier hoge ramen met witte omlijsting en witte kroonlijst met dakkapel, beneden winkelpui met groene luifels.
//    Kleur: Commons 'Groningen Gedempte Zuiderdiep 17.JPG' (2010-10-05, CC BY-SA 3.0 nl): de zonzijde is overbelicht (22 % ≥ 250), dus GESCHAT; muur gemeten op de schaduwzijde (Burchtstraat-kant, vak 400,1560,250,300 --schaduw) → #6c554a; controle Mapillary 506550273722707 (2020-07-05, bewolkt) vak 480,600,150,150 --wb 1790,500,100,400 (wit beton) → #654637. Gekozen: #654637 (bewolkte foto, geschat).
//    Wit kozijn → #f3f2f1 (vak 1118,960,16,380, voorzijde zon, geklipt: gebruikt #efede8); dak: rode pan geschat #9c4a2e. Hoek met MF horeca-bord (2010) niet geplaatst. ──
const g17 = gevel('0014100010937330', [220.1, 416.2], [227.6, 411.6]);
const B17 = '654637', WIT17 = 'efede8', PAN = '9c4a2e';
huis(k, {
  knoop: 'gz17-voor', W: g17.breedte, mat: 'baksteen', col: B17, eave: 7.3, winCol: WIT17, glass: GLAS, puiH: 3.5,
  rows: [{ y0: 4.25, y1: 6.95, cols: [1.25, 3.2, 5.15, 7.2], w: 1.0, rows: 5, paneO: { colour: WIT17, cols: 2 } }],
  cornice: { y: 7.3, col: WIT17, big: 1.5 },
  roof: { y0: 7.7, y1: 10.8, diep: 6, col: PAN, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.s(5.9) - 0.7, 7.7, -1.0, c.s(5.9) + 0.7, 9.7, WALL + 0.45, WIT17); // dakkapel
    k.pane(c.s(5.9), 8.0, 9.4, 0.7, { z: WALL + 0.46, colour: 'f2eee2', glass: GLAS, cols: 1, rows: 3, frame: 0.05, depth: 0.05 });
    winkel(c, 1.6, 1.5, 3.2, WIT17, { cols: 1 }); winkel(c, 3.55, 1.5, 3.2, WIT17, { cols: 1 });
    for (const x of [1.6, 3.55]) k.mat('schrijnwerk').block(c.s(x) - 0.85, 2.6, WALL, c.s(x) + 0.85, 3.4, WALL + 0.4, '1f5b3c'); // groene luifels
    k.mat('schrijnwerk').block(c.s(6.2) - 0.55, 0.1, WALL, c.s(6.2) + 0.55, 3.0, WALL + 0.08, WIT17); // deuromlijsting
    k.block(c.s(6.2) - 0.42, 0.1, WALL + 0.08, c.s(6.2) + 0.42, 2.9, WALL + 0.12, '2c3234');
    winkel(c, 7.7, 1.3, 3.2, WIT17, { cols: 1 });
  },
});
const z17 = gevel('0014100010937330', [216.2, 409.3], [220.1, 416.2]);
huis(k, {
  knoop: 'gz17-zij', W: z17.breedte, mat: 'baksteen', col: B17, eave: 7.3, winCol: WIT17, glass: GLAS,
  rows: [
    { y0: 1.2, y1: 3.1, cols: [1.4, 3.0], w: 0.9, rows: 4, paneO: { colour: '3c4a44', cols: 2 } },
    { y0: 4.35, y1: 6.7, cols: [1.5, 3.6, 5.7, 7.1], w: 0.95, rows: 5, paneO: { colour: WIT17, cols: 2 } },
  ],
  roof: { y0: 7.4, y1: 9.6, diep: 6, col: PAN, uit: 0.3 },
  extra: (c) => { k.mat('pleister').block(c.L - 0.06, 7.1, 0, c.R + 0.06, 7.45, WALL + 0.18, WIT17); },
});

// ── Gedempte Zuiderdiep 19 / Burchtstraat 5b (BAG 0014100010931885, 11,97 m front, BAG h 14,63; 1986): modern appartementengebouw, beige baksteen met witte betonnen kolom en balkons, beneden donker glas en stalen kolommen (arcade).
//    Kleur gemeten: Mapillary 506550273722707 (2020-07-05, bewolkt, 2048×1536), baksteen vak 1410,100,130,250 --bewolkt --wb 1790,500,100,400 (witte betonkolom, neutraal #c8c5c3) → #c9b598; wit beton → #c8c5c3 (geschat, zelfde vak); staal/glas #1f2328 geschat.
//    Alleen schuin gezien; verdiepingshoogtes uit BAG (14,63 m / 5 lagen) en de overlay op Mapillary 506550273722707. ──
const g19 = gevel('0014100010931885', [204.4, 425.9], [214.7, 419.8]);
const BG = 'c9b598', BETON = 'c8c5c3';
huis(k, {
  knoop: 'gz19-voor', W: g19.breedte, mat: 'baksteen', col: BG, eave: 14.3, winCol: 'dcd8d0', glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.6, y1: 6.2, cols: [1.4, 4.0, 9.8], w: 1.6, rows: 2, paneO: { colour: 'dcd8d0', cols: 2 } },
    { y0: 7.5, y1: 9.1, cols: [1.4, 4.0, 9.8], w: 1.6, rows: 2, paneO: { colour: 'dcd8d0', cols: 2 } },
    { y0: 10.4, y1: 12.0, cols: [1.4, 4.0, 9.8], w: 1.6, rows: 2, paneO: { colour: 'dcd8d0', cols: 2 } },
  ],
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.05, 0.1, WALL, c.R - 0.05, 3.85, WALL + 0.06, GLAS); // donkere arcade
    for (const x of [0.5, 3.0, 5.5, 8.0, 11.4]) k.block(c.s(x) - 0.12, 0, WALL, c.s(x) + 0.12, 3.9, WALL + 0.5, '2a3036'); // stalen kolommen
    k.mat('natuursteen').block(c.L - 0.02, 3.9, 0, c.R + 0.02, 4.2, WALL + 0.7, BETON); // plaat boven de arcade
    k.block(c.s(6.0), 4.2, 0, c.s(7.1), 14.4, WALL + 0.12, BETON); // witte betonkolom
    for (const y of [6.6, 9.5, 12.4]) k.block(c.s(7.4), y, WALL, c.s(10.6), y + 0.2, WALL + 1.1, BETON); // balkons
    for (const y of [6.8, 9.7, 12.6]) k.block(c.s(7.4), y, WALL + 1.0, c.s(10.6), y + 1.0, WALL + 1.04, '9aa0a4'); // balustrade (glas/staal)
    k.block(c.L - 0.02, 14.3, 0, c.R + 0.02, 14.63, WALL + 0.1, BETON); // dakrand
  },
});

// ── Gedempte Zuiderdiep 21 (BAG 0014100010919446, 5,47 m, BAG h 10,82; 1915): rode baksteen met zandstenen banden, hoge ramen met witte kozijnen, brede moderne winkelpui op de begane grond.
//    Kleur gemeten: Mapillary 2880739705472905 (2020-06-26, zon), baksteen vak 1895,130,50,200 --zon (witte borden/kozijnen ongeveer neutraal; geen wb) → #87584f.
//    Schuin gezien aan de rand van de foto; de assen zijn geschat (2 per laag), de rest uit de foto. ──
const g21 = gevel('0014100010919446', [199.8, 428.8], [204.5, 426]);
huis(k, {
  knoop: 'gz21-voor', W: g21.breedte, mat: 'baksteen', col: '87584f', eave: 10.2, winCol: 'e9e4d6', glass: GLAS, puiH: 3.7,
  rows: [
    { y0: 4.3, y1: 6.9, cols: [1.4, 4.0], w: 1.4, rows: 4, paneO: { colour: 'e9e4d6', cols: 2 } },
    { y0: 7.6, y1: 9.7, cols: [1.4, 4.0], w: 1.4, rows: 3, paneO: { colour: 'e9e4d6', cols: 2 } },
  ],
  roof: { y0: 10.4, y1: 10.8, diep: 6, col: '5b5d62', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [3.8, 7.1, 10.0]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.22, WALL + 0.08, 'cdb99b'); // zandsteenbanden (geschat)
    k.mat('schrijnwerk').block(c.L + 0.1, 0.1, WALL, c.R - 0.1, 3.65, WALL + 0.05, '3c4046'); // winkelpui grijs
    winkel(c, 2.74, 4.9, 3.5, 'bcbcb8', { cols: 3 });
  },
});

// ── Gedempte Zuiderdiep 23 / 23a (BAG 0014100010946098, 9,49 m, BAG h 10,35; 1904): gele baksteen met paarsbruine banden, beneden de snackbar LEKKEL LEKKEL WOK (rood bord) en rechts een wit deurtje (23a) met boogvenster, boven twee erkers met crème kozijnen, bovenin een getrapte topgevel.
//    Kleur gemeten: Mapillary 2880739705472905 (2020-06-26, zon), geel vak 1541,400,14,100 --zon (wb op wit bord: factoren ≈ 1,0, geen effect) → #dfa067 (vak 1810,180,50,70 deels in schaduw van het bord: #cc905a); paarsbruine band geschat #7c5a62; crème kozijn geschat #e6d8a8; rood bord #c8202a geschat.
//    Frontaal-schuin gezien (±22°, ≈ 50 px/m); erkers en deur uit de foto, topgevel geschat. ──
const g23 = gevel('0014100010946098', [191.7, 433.9], [199.7, 428.8]);
const GEEL23 = 'dfa067', PAARS = '7c5a62', KR = 'e6d8a8';
huis(k, {
  knoop: 'gz23-voor', W: g23.breedte, mat: 'baksteen', col: GEEL23, eave: 8.9, winCol: KR, glass: GLAS,
  top: { kind: 'trap', top: 10.3, neck: 2.4, steps: 2, col: GEEL23 },
  rows: [
    { y0: 0.25, y1: 3.1, cols: [3.7], w: 5.0, sill: false, paneO: { colour: KR, glass: '2b2a26', cols: 4, rows: 1 } }, // snackbar-pui
    { y0: 0.1, y1: 3.0, cols: [8.1], w: 1.2, arch: 0.55, sill: false, paneO: { colour: 'f2f2ee', arched: 0.55, cols: 1 } }, // 23a (witte deur)
    { y0: 1.4, y1: 3.1, cols: [0.75], w: 0.6, arch: 0.3, sill: false, paneO: { colour: KR, arched: 0.3 } },
    { y0: 7.0, y1: 8.7, cols: [1.5, 5.3], w: 1.6, rows: 3, paneO: { colour: KR, cols: 2 } },
    { y0: 4.3, y1: 6.5, cols: [8.0], w: 1.0, rows: 4, paneO: { colour: KR, cols: 2 } },
    { y0: 7.0, y1: 8.7, cols: [8.0], w: 1.0, rows: 3, paneO: { colour: KR, cols: 2 } },
  ],
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [3.3, 6.75]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.3, WALL + 0.08, PAARS); // paarsbruine banden
    // twee erkers boven de pui (eerste verdieping): kozijnen + wit paneel eronder
    for (const [x, w] of [[1.5, 2.2], [5.3, 2.5]]) {
      k.mat('schrijnwerk').block(c.s(x) - w / 2, 3.65, 0.1, c.s(x) + w / 2, 4.2, WALL + 0.6, 'f1ede0'); // wit paneel
      k.block(c.s(x) - w / 2, 4.2, 0.1, c.s(x) + w / 2, 6.6, WALL + 0.6, KR);
      k.pane(c.s(x), 4.35, 6.45, w - 0.3, { z: WALL + 0.61, colour: KR, glass: GLAS, cols: 3, rows: 3, frame: 0.06, depth: 0.05 });
      k.mat('dak').block(c.s(x) - w / 2 - 0.1, 6.6, 0.1, c.s(x) + w / 2 + 0.1, 6.75, WALL + 0.7, 'f1ede0');
    }
    for (const x of [2.9, 6.6]) k.pane(c.s(x), 9.0, 9.9, 0.7, { z: WALL + 0.01, colour: KR, glass: GLAS, cols: 1, rows: 2, frame: 0.06, depth: 0.05 }); // zolderraampjes in de topgevel
    // rood bord LEKKEL LEKKEL – WOK boven de pui (echte naam, foto 2020)
    merkBord(k, 'LEKKEL LEKKEL', { x: c.s(3.7), y: 3.0, z: WALL + 0.03, w: 4.8, h: 0.65, tekst: 'LEKKEL LEKKEL  WOK', bord: true, bg: 'c8202a', fg: 'f6f1e4', font: 'archivo', frac: 0.55, bordDiepte: 0.06, pad: 0.3 });
  },
});

const delen = [
  { knoop: 'gz11-voor', bag: '0014100010910976', gevel: g11 },
  { knoop: 'gz13-voor', bag: '0014100010948977', gevel: g13 },
  { knoop: 'gz17-voor', bag: '0014100010937330', gevel: g17 },
  { knoop: 'gz17-zij', bag: '0014100010937330', gevel: z17 },
  { knoop: 'gz19-voor', bag: '0014100010931885', gevel: g19 },
  { knoop: 'gz21-voor', bag: '0014100010919446', gevel: g21 },
  { knoop: 'gz23-voor', bag: '0014100010946098', gevel: g23 },
];
save('gedempte-zuiderdiep-8', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-8.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
