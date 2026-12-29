// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Leliestraat, plak 2: nr. 8 en 10 (even kant, gevel naar het NW) en nr. 9 (oneven kant, gevel naar het ZO).
// Bakken: node scripts/bake/grote-leliestraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/grote-leliestraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
// Alle gevels zijn schuin gezien (smalle straat, Mapillary 2018-09-04 vooruitkijkend vanaf ≈ 1,1 m): indeling uit het aantal assen en de
// verhouding tot de gevelbreedte (BAG), maten uit raam- en deurhoogtes.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328', WIT = 'e8e6dd';

// ── Grote Leliestraat 8 (BAG 0014100010921079, 1870, 8,5 m): rode baksteen met marsrode kozijnen, lichte natuurstenen omlijsting en grijze dorpels, zwarte plint.
//    Kleur: Mapillary 1162037504210213, vak 200,380,150,250 --schaduw --wit 650,100,18,400 (lichte stenen dagkant, raw #7d7b7d: geen puur wit, dus ondergrens)
//    → #816458 = BOVENGRENS (anker is grijze steen, geen wit); ondergrens = fotogemiddelde #513c35. Gebruikt: geometrisch midden #675047 (GESCHAT). Kozijnkleur marsrood: geschat. Alleen het zuidwestelijke deel van de gevel is gezien; deur en rest geschat.
const g8 = gevel('0014100010921079', [-469.7, -265.5], [-474.8, -262.3]);
const BR8 = '675047', MAROON = '6e2a33', STONE = 'a9a5a0';
huis(k, {
  knoop: 'gl2-8-voor', W: g8.breedte, mat: 'baksteen', col: BR8, eave: 6.9, winCol: MAROON, glass: GLAS, sillCol: STONE,
  rows: [
    { y0: 0, y1: 2.5, cols: [0.95], w: 1.0, sill: false, paneO: { colour: MAROON, cols: 1, rows: 1, panel: 2.0, panelColour: '5a2229', transom: 2.1, frame: 0.08 } }, // deur (geschat)
    { y0: 0.8, y1: 3.0, cols: [2.7, 4.45], w: 1.2, rows: 3, paneO: { colour: MAROON, cols: 2 } },
    { y0: 3.6, y1: 5.6, cols: [0.95, 2.7, 4.45], w: 1.2, rows: 3, paneO: { colour: MAROON, cols: 2 } },
  ],
  cornice: { y: 6.9, col: STONE, big: 0.7, mat: 'natuursteen' },
  roof: { y0: 7.0, y1: 8.5, diep: 4.5, col: '594b46', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.55, WALL + 0.05, '23262a'); // zwarte plint
    // lichte lateien boven de ramen
    for (const x of [2.7, 4.45]) k.block(c.s(x) - 0.75, 3.0, WALL, c.s(x) + 0.75, 3.2, WALL + 0.06, STONE);
    for (const x of [0.95, 2.7, 4.45]) k.block(c.s(x) - 0.75, 5.6, WALL, c.s(x) + 0.75, 5.8, WALL + 0.06, STONE);
  },
});

// ── Grote Leliestraat 10 (BAG 0014100010930501, 1870, 10,3 m): donkerrode baksteen met segmentbogen, zwarte kozijnen, plint van natuursteenblokken, huisnummer 10.
//    Kleur: Mapillary 213809843615224, vak 40,250,100,300 --schaduw --wit 360,150,16,400 (dagkant, raw #6d6d71: ondergrens) → #a0867f = BOVENGRENS (anker is een grijze dagkant); ondergrens = fotogemiddelde #655654. Gebruikt: geometrisch midden #826e69 (GESCHAT).
//    Plint (natuursteen, grijs) en kozijnzwart: geschat. Deur niet gezien: rechts geschat.
const g10 = gevel('0014100010930501', [-474.8, -262.3], [-479.4, -259.4]);
const BR10 = '826e69', ZW = '1f2326';
huis(k, {
  knoop: 'gl2-10-voor', W: g10.breedte, mat: 'baksteen', col: BR10, eave: 9.0, winCol: ZW, glass: GLAS, sillCol: '9a9894',
  rows: [
    { y0: 1.05, y1: 3.1, cols: [1.4], w: 1.5, rows: 3, paneO: { colour: ZW, cols: 2 } },
    { y0: 0, y1: 2.6, cols: [4.1], w: 1.0, sill: false, paneO: { colour: ZW, cols: 1, rows: 1, panel: 2.0, panelColour: '2a2d30', transom: 2.1, frame: 0.08 } }, // deur (geschat)
    { y0: 3.6, y1: 5.6, cols: [1.4, 4.1], w: 1.3, rows: 3, paneO: { colour: ZW, cols: 2 } },
    { y0: 6.4, y1: 8.2, cols: [1.4, 4.1], w: 1.2, rows: 3, paneO: { colour: ZW, cols: 2 } },
  ],
  cornice: { y: 9.0, col: '8d8a86', big: 0.8, mat: 'natuursteen' },
  roof: { y0: 9.1, y1: 10.3, diep: 4.5, col: '5a4a44', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.95, WALL + 0.05, '7f8184'); // plint van natuursteenblokken
    for (const y of [0.32, 0.64]) k.block(c.L + 0.01, y, WALL + 0.05, c.R - 0.01, y + 0.02, WALL + 0.058, '5c5f62');
    for (const x of [1.4, 4.1]) for (const [y0, y1] of [[3.1, 3.3], [5.6, 5.8], [8.2, 8.4]]) k.block(c.s(x) - 0.7, y0, WALL, c.s(x) + 0.7, y1, WALL + 0.06, '5a3f3c'); // segmentbogen (donkerder baksteen)
  },
});

// ── Grote Leliestraat 9 (BAG 0014100010935162, 1915, 7,1 m): gele baksteen met winkelraam op de begane grond en witte kozijnen boven, witte kroonlijst (oneven kant, zonzijde).
//    Kleur: Mapillary 213809843615224 (zon), vak 1600,330,120,70 --zon --wb: 9 % overbelicht, hex klemt aan 255 → alleen de tint (h 92°) is gebruikt: #d8c37c is GESCHAT.
const g9 = gevel('0014100010935162', [-485.5, -269.5], [-481.6, -272.0]);
const GEEL = 'd8c37c';
huis(k, {
  knoop: 'gl2-9-voor', W: g9.breedte, mat: 'baksteen', col: GEEL, eave: 6.4, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.75, y1: 2.55, cols: [1.75], w: 2.8, rows: 2, paneO: { colour: '8a7864', cols: 4, glass: '3a3530' } }, // winkelraam met bruine ruiten
    { y0: 0, y1: 2.6, cols: [3.95], w: 0.95, sill: false, paneO: { colour: WIT, cols: 1, rows: 1, panel: 2.0, panelColour: '2a2d30', transom: 2.1, frame: 0.08 } }, // deur (geschat)
    { y0: 3.2, y1: 4.8, cols: [1.15, 3.4], w: 1.15, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 6.4, col: 'e4e1d6', big: 0.9, mat: 'pleister' },
  extra: (c) => {
    k.mat('dak').block(c.L + 0.1, 6.55, -9, c.R - 0.1, 6.85, -0.5, 'cad0d6'); // plat dak (geschat)
  },
});

const delen = [
  { knoop: 'gl2-8-voor', bag: '0014100010921079', gevel: g8 },
  { knoop: 'gl2-10-voor', bag: '0014100010930501', gevel: g10 },
  { knoop: 'gl2-9-voor', bag: '0014100010935162', gevel: g9 },
];
save('grote-leliestraat-2', k, delen, { bron: 'docs/panden/grote-leliestraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
