// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 8. Zuidwand (even, gevels kijken naar het noordwesten/water; links = noordoost): 56 (hoek 5e Drift, met zijgevel), 58. Noordwand (oneven, gevels kijken naar het zuidoosten; links = zuidwest): 47, 49, 51 (gezien vanaf de straat), 61 (hoek, westeinde).
// Bakken: node scripts/bake/noorderhaven-8.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-8.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL } from './huisKit.mjs';
import { loadMerkFonts } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const WIT = 'e8e6dd';

const punt = (c, mat, y0, top, col, boord, xTop = 0.5) => {
  const xt = c.L + (c.R - c.L) * xTop;
  k.mat(mat).slab([[c.L, y0], [c.R, y0], [xt, top]], 0, WALL, col);
  if (boord) {
    k.mat('natuursteen');
    k.add([[c.L - 0.05, y0 - 0.05, WALL + 0.02], [xt, top - 0.05, WALL + 0.02], [xt, top + 0.12, WALL + 0.02], [c.L - 0.05, y0 + 0.15, WALL + 0.02]], [[0, 1, 2, 3]], boord);
    k.add([[xt, top - 0.05, WALL + 0.02], [c.R + 0.05, y0 - 0.05, WALL + 0.02], [c.R + 0.05, y0 + 0.15, WALL + 0.02], [xt, top + 0.12, WALL + 0.02]], [[0, 1, 2, 3]], boord);
  }
};

// ── Noorderhaven 56 (BAG 0014100010916337, 7,3 m, BAG h 10,47; gemeentelijk monument, 1650): hoekhuis aan de 5e Drift. Voorgevel (noordwest) van oranjerode geverfde baksteen met witte vensteromlijstingen met rijk bewerkte consoles, kroonlijst, twee dakkapellen en leien dak; links beneden de deur met waaiervenster.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 56.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt; ProPhoto-profiel eerst naar sRGB omgezet), rood vak 770,1100,60,420 --wb 563,1050,14,380 (wit vensterkozijn, zelfde licht; factoren 1,02/1,00/0,93) → #b25041 (zonder wb #b05043); crème zijgevel vak 1120,1500,120,240 --wb idem → #dbccb5.
//    Hoekopname (±50° op beide vlakken): assen uit het beeld teruggerekend op de BAG-breedte, hoogtes geschat. ──
const g56 = gevel('0014100010916337', [-543.8, -25.4], [-549.9, -21.4]);
const ROOD56 = 'b25041', CR56 = 'dbccb5', SLEI = '2f3236';
huis(k, {
  knoop: 'nh56-voor', W: g56.breedte, mat: 'baksteen', col: ROOD56, eave: 7.6, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.3, cols: [3.4, 5.8], w: 1.2, rows: 4, paneO: { colour: WIT } },
    { y0: 4.1, y1: 6.5, cols: [1.2, 3.4, 5.8], w: 1.2, rows: 4, paneO: { colour: WIT } },
  ],
  cornice: { y: 7.6, col: WIT, big: 1.0 },
  roof: { y0: 8.2, y1: 10.9, diep: 7, col: SLEI, uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen'); // vensteromlijstingen (wit) en consoles
    for (const x of [1.2, 3.4, 5.8]) for (const [y0, y1] of x === 1.2 ? [[4.1, 6.5]] : [[0.95, 3.3], [4.1, 6.5]]) {
      k.block(c.s(x) - 0.75, y0 - 0.12, 0, c.s(x) - 0.62, y1 + 0.12, WALL + 0.05, WIT);
      k.block(c.s(x) + 0.62, y0 - 0.12, 0, c.s(x) + 0.75, y1 + 0.12, WALL + 0.05, WIT);
      k.block(c.s(x) - 0.75, y1 + 0.0, 0, c.s(x) + 0.75, y1 + 0.12, WALL + 0.05, WIT);
    }
    // deur links met waaiervenster
    k.mat('schrijnwerk').block(c.s(1.2) - 0.7, 0, WALL, c.s(1.2) + 0.7, 3.3, WALL + 0.05, WIT);
    k.block(c.s(1.2) - 0.5, 0, WALL + 0.05, c.s(1.2) + 0.5, 2.5, WALL + 0.09, '2a2e33');
    k.pane(c.s(1.2), 2.6, 3.15, 0.9, { z: WALL + 0.06, colour: WIT, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    // twee dakkapellen (wangen in wit, kapje in lei)
    for (const x of [2.3, 5.0]) {
      k.mat('pleister').block(c.s(x) - 0.75, 7.8, -0.9, c.s(x) + 0.75, 9.6, WALL + 0.25, WIT);
      k.pane(c.s(x), 8.0, 9.35, 0.8, { z: WALL + 0.26, colour: '2a2e33', glass: '1d2328', cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
      k.mat('dak').block(c.s(x) - 0.9, 9.6, -1.0, c.s(x) + 0.9, 9.78, WALL + 0.4, SLEI);
    }
  },
});
// zijgevel aan de 5e Drift (zuidwest): crème pleister met de steile topgevel en schoorsteen
const g56z = gevel('0014100010916337', [-549.9, -21.4], [-546.3, -15.8]);
huis(k, {
  knoop: 'nh56-zij', W: g56z.breedte, mat: 'pleister', col: CR56, eave: 7.4, winCol: '8a8f94', glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.2, cols: [1.5, 3.4, 5.3], w: 0.8, rows: 4, paneO: { colour: '3a4046' } },
    { y0: 4.1, y1: 6.5, cols: [1.5, 3.4, 5.3], w: 0.8, rows: 4, paneO: { colour: '3a4046' } },
    { y0: 8.0, y1: 9.1, cols: [2.6], w: 0.7, rows: 2, paneO: { colour: '3a4046' } },
  ],
  extra: (c) => {
    punt(c, 'pleister', 7.4, 12.4, CR56, null, 0.3);
    k.mat('baksteen').block(c.s(1.4), 11.2, -0.3, c.s(2.4), 13.4, WALL + 0.25, CR56); // schoorsteen op de top
  },
});

// ── Noorderhaven 58 (BAG 0014100010947905, 13,3 m breed, BAG h 12,48; 1905): GEEN FOTO gevonden, geheel geschat: breed hoekpand van baksteen met drie lagen, zes assen, kroonlijst en schilddak.
//    Kleur: = nr. 45 (#756767, gemeten, Mapillary), GESCHAT voor dit pand. ──
const g58 = gevel('0014100010947905', [-560.8, -14.3], [-572.1, -7.2]);
huis(k, {
  knoop: 'nh58-voor', W: g58.breedte, mat: 'baksteen', col: '756767', eave: 11.0, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.1, cols: [1.4, 3.7, 6.0, 8.3, 10.6, 12.0], w: 1.1, rows: 3, paneO: { colour: WIT } },
    { y0: 4.2, y1: 6.5, cols: [1.4, 3.7, 6.0, 8.3, 10.6, 12.0], w: 1.1, rows: 4, paneO: { colour: WIT } },
    { y0: 7.6, y1: 9.9, cols: [1.4, 3.7, 6.0, 8.3, 10.6, 12.0], w: 1.1, rows: 4, paneO: { colour: WIT } },
  ],
  cornice: { y: 11.0, col: '8a7d75', big: 1.1 },
  roof: { y0: 11.6, y1: 13.8, diep: 9, col: SLEI, uit: 0.3 },
});

// ── Noorderhaven 47 (BAG 0014100010935161, 5,9 m, BAG h 8,14; 1915): lage autostalling (opschrift AUTOSTALLING) met zwarte garagepoort in een okerkleurige omlijsting.
//    Kleur gemeten: Mapillary 179678837371159 (2020-06-08, bewolkt), poort vak 1335,800,80,90 → #12202d; omlijsting vak 1313,760,14,150 → #7e7d6c. Schuin gezien (grazend); de verdiepingshoogte erboven is niet te zien (de muur erboven is de zijgevel van nr. 49). ──
const g47 = gevel('0014100010935161', [-584.2, -77.8], [-579, -80.5]);
huis(k, {
  knoop: 'nh47-voor', W: g47.breedte, mat: 'pleister', col: '7e7d6c', eave: 5.0, winCol: '12202d', glass: '1d2328',
  rows: [],
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.5, 0, WALL, c.R - 0.5, 3.4, WALL + 0.04, '7e7d6c');
    k.block(c.L + 0.8, 0, WALL + 0.04, c.R - 0.8, 3.1, WALL + 0.08, '12202d'); // poort
    k.mat('natuursteen').block(c.L - 0.05, 4.8, 0, c.R + 0.05, 5.1, WALL + 0.1, '7e7d6c'); // dakrand
  },
});

// ── Noorderhaven 49 (BAG 0014100010953307, 5,7 m, BAG h 9,01; 1904): hoog pand van donkerbruine baksteen met gele kozijnen (erkers), vier lagen.
//    Kleur gemeten: Mapillary 1580136602178879 (2020-06-08, bewolkt), baksteen vak 1420,260,200,380 (zijmuur; geen wit kozijn in beeld, geen wb) → #787074; geel kozijn zie doc. Grazend gezien; assen en hoogte geschat. ──
const g49 = gevel('0014100010953307', [-589.2, -75.1], [-584.2, -77.8]);
huis(k, {
  knoop: 'nh49-voor', W: g49.breedte, mat: 'baksteen', col: '787074', eave: 12.0, winCol: 'bead8d', glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.9, cols: [1.4, 4.2], w: 1.1, rows: 3, paneO: { colour: '3a3a3c' } },
    { y0: 4.0, y1: 6.2, cols: [1.4, 4.2], w: 1.2, rows: 4, paneO: { colour: 'bead8d' } },
    { y0: 7.2, y1: 9.4, cols: [1.4, 4.2], w: 1.2, rows: 4, paneO: { colour: 'bead8d' } },
    { y0: 10.2, y1: 11.6, cols: [1.4, 4.2], w: 1.1, rows: 3, paneO: { colour: 'bead8d' } },
  ],
  extra: (c) => { k.mat('natuursteen').block(c.L - 0.05, 12.0, 0, c.R + 0.05, 12.25, WALL + 0.12, '8a7d75'); },
});

// ── Noorderhaven 51 (BAG 0014100010960296, 6,1 m, BAG h 10,56; 1904): donkerrode baksteen met witte gepaarde vensters (smal gezien), vier lagen.
//    Kleur gemeten: Mapillary 1580136602178879, vak 1236,560,14,80 (smal, grazend) → #918589. Zeer grazend gezien (±8°); alles geschat behalve de kleur en de gepaarde vensters. ──
const g51 = gevel('0014100010960296', [-594.6, -72.3], [-589.2, -75.1]);
huis(k, {
  knoop: 'nh51-voor', W: g51.breedte, mat: 'baksteen', col: '918589', eave: 10.6, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.8, cols: [1.5, 4.5], w: 1.2, rows: 3, paneO: { colour: WIT } },
    { y0: 3.9, y1: 6.0, cols: [1.5, 4.5], w: 1.2, rows: 4, paneO: { colour: WIT } },
    { y0: 6.9, y1: 9.0, cols: [1.5, 4.5], w: 1.2, rows: 4, paneO: { colour: WIT } },
  ],
  extra: (c) => { k.mat('natuursteen').block(c.L - 0.05, 10.6, 0, c.R + 0.05, 10.85, WALL + 0.12, '8a7d75'); },
});

// ── Noorderhaven 61 (BAG 0014100010944886, 10,0 m, BAG h 10,96; 1927): school/kantoor van crème baksteen met roodbruine kozijnen en okerbruine bandlagen op een oranje plint, drie lagen, rij hoge ramen, getrapte dakrand.
//    Kleur gemeten: Mapillary 470321417364943 (2020-03-20, bewolkt), crème baksteen vak 1823,550,120,80 (geen wit kozijn: geen wb) → #c7c0b0; kozijnen en plint zie doc. Schuin gezien (±35°), assen uit de zijaanzicht-rij geschat. ──
const g61 = gevel('0014100010944886', [-621.4, -53.7], [-614.9, -61.3]);
huis(k, {
  knoop: 'nh61-voor', W: g61.breedte, mat: 'baksteen', col: 'c7c0b0', eave: 10.2, winCol: '786259', glass: '1d2328',
  rows: [
    { y0: 1.6, y1: 3.8, cols: [1.2, 3.5, 5.8, 8.1], w: 1.2, rows: 4, paneO: { colour: '786259' } },
    { y0: 4.7, y1: 7.0, cols: [1.2, 3.5, 5.8, 8.1], w: 1.2, rows: 4, paneO: { colour: '786259' } },
    { y0: 7.8, y1: 9.8, cols: [1.2, 3.5, 5.8, 8.1], w: 1.2, rows: 4, paneO: { colour: '786259' } },
  ],
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 1.2, WALL + 0.06, '987b60'); // oranje plint
    for (const y of [4.1, 7.3, 10.0]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.22, WALL + 0.04, '987b60'); // okerbruine banden
    k.mat('dak').block(c.L - 0.05, 10.2, -2.5, c.R + 0.05, 10.5, WALL + 0.25, '8a6a58');
  },
});

const delen = [
  { knoop: 'nh56-voor', bag: '0014100010916337', gevel: g56 },
  { knoop: 'nh56-zij', bag: '0014100010916337', gevel: g56z },
  { knoop: 'nh58-voor', bag: '0014100010947905', gevel: g58 },
  { knoop: 'nh47-voor', bag: '0014100010935161', gevel: g47 },
  { knoop: 'nh49-voor', bag: '0014100010953307', gevel: g49 },
  { knoop: 'nh51-voor', bag: '0014100010960296', gevel: g51 },
  { knoop: 'nh61-voor', bag: '0014100010944886', gevel: g61 },
];
save('noorderhaven-8', k, delen, { bron: 'docs/panden/noorderhaven-8.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
