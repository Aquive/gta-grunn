// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 10. Oostwand van noord naar zuid (gevels kijken naar het westen, links = noord): 66, 68 (samen één gebandeerd baksteenontwerp 1901), 70 (1954), 72 (Café de Sleutel), dan het hoekpand Hoge der A 37 (westzijde + zuidgevel).
// Grote Markt 3 (BAG 0014100010904962) staat niet in deze plak gebakken: zie docs/panden/noorderhaven-9.md. Bakken: node scripts/bake/noorderhaven-10.mjs. Bronnen/kleuren: docs/panden/noorderhaven-10.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

const WIT = 'ece9e2', CREME = 'e8e0d2', SLATE = '4a4c52';
const bandjes = (c, ys, col = CREME, h = 0.14) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + 0.04, col); };
const kapel = (c, x, y0, y1, w, col, frame, glass, dak) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, 0, c.s(x) + w / 2 + 0.12, y1, WALL + 0.12, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.13, colour: frame, glass, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, 0, c.s(x) + w / 2 + 0.2, y1 + 0.16, WALL + 0.3, dak);
};

// ── Noorderhaven 66 (BAG 0014100010956472, 5,46 m, BAG h 12,58; 1901): donkere paarsbruine baksteen met crème banden en versierde segmentbogen boven de ramen, drie lagen, witte kroonlijst; rechterbuur-ontwerp van 68.
//    Kleur gemeten: Commons '20100602 Hoek van Ameland Noorderhaven Groningen NL' (2010-06-02, CC BY-SA 3.0, zon, helder), baksteen vak 1358,209,15,28 --zon --wb 1198,275,62,16 (wit stucco van 64 in dezelfde zon, zelfde gevelvlak) → #605956 (vak 1394,214,10,26: #5e5958; zonder wb #5f5959; de wb poetst het bruin dus niet weg). Controle Commons 44699871 (2015, wolken, wb 1130,340,280,30): #7c6a66 (lichter: andere belichting; zonfoto gaat voor).
//    Banden crème #e8e0d2 (geklipt, 44699871 vak 1490,340,20,4 met wb: #f4e8dc). Schuin/frontaal gezien; assen en lagen uit foto's; daken geschat. ──
const BR = '605956';
const g66 = gevel('0014100010956472', [-596.2, 18.4], [-593.8, 23.3]);
huis(k, {
  knoop: 'nh66-w', W: g66.breedte, mat: 'baksteen', col: BR, eave: 10.8, winCol: 'e8e0d2', glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.2, cols: [1.4, 3.9], w: 1.05, rows: 4, paneO: { colour: 'e8e0d2', cols: 2 } },
    { y0: 4.1, y1: 6.7, cols: [1.4, 3.9], w: 1.05, rows: 5, paneO: { colour: 'e8e0d2', cols: 2 } },
    { y0: 7.4, y1: 9.9, cols: [1.4, 3.9], w: 1.05, rows: 5, paneO: { colour: 'e8e0d2', cols: 2 } },
  ],
  cornice: { y: 10.8, col: WIT, big: 1.2 },
  roof: { y0: 10.9, y1: 12.4, diep: 6, col: SLATE, uit: 0.25 },
  extra: (c) => bandjes(c, [3.45, 6.95, 10.2], CREME, 0.15),
});

// ── Noorderhaven 68 (BAG 0014100010907022, 6,21 m, BAG h 14,94; 1901): zelfde ontwerp als 66 maar een laag hoger, vier lagen, torentje op de dakrand. Kleur en bron als 66 (#605956). ──
const g68 = gevel('0014100010907022', [-593.8, 23.3], [-590.4, 28.5]);
huis(k, {
  knoop: 'nh68-w', W: g68.breedte, mat: 'baksteen', col: BR, eave: 13.0, winCol: 'e8e0d2', glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.2, cols: [1.2, 3.1, 5.0], w: 1.0, rows: 4, paneO: { colour: 'e8e0d2', cols: 2 } },
    { y0: 4.1, y1: 6.7, cols: [1.2, 3.1, 5.0], w: 1.0, rows: 5, paneO: { colour: 'e8e0d2', cols: 2 } },
    { y0: 7.4, y1: 9.9, cols: [1.2, 3.1, 5.0], w: 1.0, rows: 5, paneO: { colour: 'e8e0d2', cols: 2 } },
    { y0: 10.5, y1: 12.4, cols: [1.2, 3.1, 5.0], w: 1.0, rows: 4, paneO: { colour: 'e8e0d2', cols: 2 } },
  ],
  cornice: { y: 13.0, col: WIT, big: 1.3 },
  roof: { y0: 13.1, y1: 14.9, diep: 6, col: SLATE, uit: 0.25 },
  extra: (c) => bandjes(c, [3.45, 6.95, 10.2, 12.6], CREME, 0.15),
});

// ── Noorderhaven 70 (BAG 0014100010921019, 8,80 m, BAG h 11,90; 1954): vooroorlogs-modern appartementenblok van rode baksteen met doorlopende loggia's en witte balkonranden, rode zonwering, drie lagen, plat dak.
//    Kleur gemeten: Commons 'Hoek van Ameland' 2010, baksteen (zonbeschenen eindpijler) vak 1462,215,6,100 --zon --wb 1198,275,62,16 → #5c4742 (de borstweringen onder de loggia's liggen in de schaduw van de balkons en zijn niet gebruikt). Loggia's en ramen geschat uit de foto. ──
const g70 = gevel('0014100010921019', [-590.4, 28.5], [-585.8, 36]);
huis(k, {
  knoop: 'nh70-w', W: g70.breedte, mat: 'baksteen', col: '5c4742', eave: 11.0, winCol: 'f0eee8', glass: '1d2328',
  rows: [
    { y0: 1.2, y1: 3.1, cols: [3.0, 6.4], w: 2.6, rows: 3, paneO: { colour: 'f0eee8', cols: 3 } },
    { y0: 4.6, y1: 6.4, cols: [3.0, 6.4], w: 2.6, rows: 3, paneO: { colour: 'f0eee8', cols: 3 } },
    { y0: 7.9, y1: 9.7, cols: [3.0, 6.4], w: 2.6, rows: 3, paneO: { colour: 'f0eee8', cols: 3 } },
  ],
  extra: (c) => {
    k.mat('natuursteen');
    for (const y of [3.5, 6.9, 10.2]) k.block(c.L + 0.3, y, 0, c.R - 0.3, y + 0.22, WALL + 0.7, 'ece9e2'); // balkonranden
    for (const y of [3.7, 7.1]) k.block(c.L + 0.3, y, WALL + 0.62, c.R - 0.3, y + 0.8, WALL + 0.68, 'ece9e2'); // hekwerk
    k.block(c.L - 0.03, 10.9, 0, c.R + 0.03, 11.2, WALL + 0.25, 'ece9e2'); // dakrand
  },
});

// ── Noorderhaven 72 'Café de Sleutel' (BAG 0014100010928106, 19,20 m, BAG h 10,58; 1650, rijksmonument 18599): lang pakhuisachtig pand met okergele pleistergevel, donkere plint, kleine vensters met luiken, houten dubbele pui, ocher dakrand, hoog zwart pannendak met dakkapellen en een lantaarntje.
//    Kleur gemeten: Commons 'Hoek van Ameland' 2010, ocher pleister vak 1582,330,28,20 --zon --wb 1198,275,62,16 → #8b7c64; dak vak 1600,245,50,25 --zon --wb → #2f2e2f; plint/deuren (donker, geschat #2a2624). Opschrift: geen (naam op de foto niet leesbaar). ──
const g72 = gevel('0014100010928106', [-585.8, 36], [-575.5, 52.2]);
huis(k, {
  knoop: 'nh72-w', W: g72.breedte, mat: 'pleister', col: '8b7c64', eave: 7.6, winCol: '2a2624', glass: '1d2328',
  rows: [
    { y0: 3.6, y1: 5.0, cols: [2.6, 5.4, 13.0, 16.3], w: 0.9, rows: 3, paneO: { colour: '2a2624', cols: 2 } },
    { y0: 3.3, y1: 5.8, cols: [9.2], w: 1.2, rows: 4, paneO: { colour: '2a2624', cols: 2 } },
    { y0: 1.0, y1: 2.4, cols: [1.8, 4.2], w: 0.8, rows: 3, paneO: { colour: '2a2624', cols: 1 } },
  ],
  roof: { y0: 7.7, y1: 12.2, diep: 7.5, col: '2f2e2f', uit: 0.35 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.9, WALL + 0.05, '2a2624'); // zwarte plint
    k.mat('pleister').block(c.L - 0.05, 7.3, 0, c.R + 0.05, 7.7, WALL + 0.2, 'b89a4a'); // okergele dakrand (geschat)
    k.mat('schrijnwerk').block(c.s(7.0), 0, WALL, c.s(10.4), 2.8, WALL + 0.06, '3a2f26'); // houten dubbele deur
    k.block(c.s(7.0) + 0.3, 0.3, WALL + 0.06, c.s(10.4) - 0.3, 2.6, WALL + 0.09, '1d1a18');
    for (const x of [1.6, 5.4]) k.block(c.s(x) - 0.5, 1.0, WALL, c.s(x) + 0.5, 2.5, WALL + 0.05, '2a2624');
    k.block(c.s(11.6), 0, WALL, c.s(12.6), 2.6, WALL + 0.06, '8a2a22'); // rode deur
    k.block(c.s(15.0), 0, WALL, c.s(16.0), 2.6, WALL + 0.06, '8a2a22');
    kapel(c, 6.0, 8.0, 10.0, 0.9, '8b7c64', '2a2624', '1d2328', '2f2e2f');
    kapel(c, 14.5, 8.0, 9.8, 0.9, '8b7c64', '2a2624', '1d2328', '2f2e2f');
  },
});

// ── Hoge der A 37, westzijde aan de Noorderhaven (BAG 0014100010914002, 10,32 m, BAG h 10,47; 1550, rijksmonument; voormalig brouwerij-pakhuis 'Hoek van Ameland'): olijf/zandgroene pleistergevel met gele omlijsting, vijf assen, twee lagen en dakkapellen onder een tegeldak.
//    Kleur gemeten: Commons '20100812 Hoge der A 37 Groningen NL' (2010-08-12, CC BY-SA 3.0, zon/wolken), pleister vak 380,1060,50,150 --zon → #716e5c; gele omlijsting vak 421,1050,8,150 --zon → #837344. Geen wb (het verkeersbord, enige wit, staat in de schaduw: ander licht dan de muren). ──
const OLIJF = '716e5c', GEEL = '837344';
const gHw = gevel('0014100010914002', [-575.5, 52.2], [-569.8, 60.8]);
huis(k, {
  knoop: 'hda37-w', W: gHw.breedte, mat: 'pleister', col: OLIJF, eave: 7.9, winCol: GEEL, glass: '1d2328',
  rows: [
    { y0: 1.1, y1: 3.3, cols: [1.1, 3.3, 5.6, 7.9], w: 1.0, rows: 5, paneO: { colour: GEEL, cols: 2 } },
    { y0: 4.4, y1: 6.7, cols: [1.1, 3.3, 5.6, 7.9], w: 1.0, rows: 5, paneO: { colour: GEEL, cols: 2 } },
  ],
  roof: { y0: 8.0, y1: 11.0, diep: 5, col: '3a3b3e', uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.05, 7.5, 0, c.R + 0.05, 8.0, WALL + 0.25, GEEL); // gele dakrand
    kapel(c, 2.2, 8.2, 10.0, 0.9, GEEL, GEEL, '1d2328', '3a3b3e');
    kapel(c, 6.9, 8.2, 10.0, 0.9, GEEL, GEEL, '1d2328', '3a3b3e');
  },
});

// ── Hoge der A 37, zuidgevel aan de Hoge der A (zelfde BAG): bruinrode baksteen met gele omlijstingen, twee lagen grote ramen met ontlastingsbogen, deur rechts met stoep, kleine ramen onder de zware gele kroonlijst, tegeldak.
//    Kleur gemeten: dezelfde foto, baksteen vak 1100,660,75,300 --zon (#5f4f47) en vak 1390,700,70,260 --zon (#71604f) → gebruikt het gemiddelde #68574d; gele omlijsting/kroonlijst #837344. Geen wb (zie boven). Daktegel geschat. ──
const gHs = gevel('0014100010914002', [-569.8, 60.8], [-563.7, 58]);
huis(k, {
  knoop: 'hda37-z', W: gHs.breedte, mat: 'baksteen', col: '68574d', eave: 9.3, winCol: GEEL, glass: '1d2328',
  rows: [
    { y0: 1.1, y1: 3.5, cols: [1.1, 3.2], w: 1.3, rows: 5, paneO: { colour: GEEL, cols: 2 } },
    { y0: 4.3, y1: 7.0, cols: [1.0, 3.3, 5.6], w: 1.3, rows: 5, paneO: { colour: GEEL, cols: 2 } },
    { y0: 7.9, y1: 9.0, cols: [1.9, 4.6], w: 0.9, rows: 2, paneO: { colour: GEEL, cols: 2 } },
  ],
  cornice: { y: 9.3, col: GEEL, big: 1.6 },
  roof: { y0: 10.0, y1: 11.6, diep: 8, col: '3a3b3e', uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(5.4) - 0.7, 0.3, WALL, c.s(5.4) + 0.7, 3.4, WALL + 0.06, GEEL); // deur met gele omlijsting
    k.block(c.s(5.4) - 0.5, 0.3, WALL + 0.06, c.s(5.4) + 0.5, 3.1, WALL + 0.1, '1f3a36');
    k.mat('natuursteen').block(c.s(5.4) - 0.9, 0, 0, c.s(5.4) + 0.9, 0.3, WALL + 0.6, '8f8d89'); // stoep
  },
});

const delen = [
  { knoop: 'nh66-w', bag: '0014100010956472', gevel: g66 },
  { knoop: 'nh68-w', bag: '0014100010907022', gevel: g68 },
  { knoop: 'nh70-w', bag: '0014100010921019', gevel: g70 },
  { knoop: 'nh72-w', bag: '0014100010928106', gevel: g72 },
  { knoop: 'hda37-w', bag: '0014100010914002', gevel: gHw },
  { knoop: 'hda37-z', bag: '0014100010914002', gevel: gHs },
];
save('noorderhaven-10', k, delen, { bron: 'docs/panden/noorderhaven-10.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
