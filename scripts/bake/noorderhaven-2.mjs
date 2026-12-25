// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 2. Noordwand (oneven, gevels kijken naar het zuiden, het water): 7, 9, 11. Zuidwand (even, gevels kijken naar het noorden): 12, 10, 8.
// Bakken: node scripts/bake/noorderhaven-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-2.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const DAK = '2a2e33', L0 = 0.01;

/** Eenvoudige dakkapel op de dakrand: wangen en front in de gevelkleur, raam erin. */
const kapel = (c, x, y0, y1, w, col, frame, glass) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, 0, c.s(x) + w / 2 + 0.12, y1, WALL + 0.12, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.13, colour: frame, glass, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, 0, c.s(x) + w / 2 + 0.2, y1 + 0.16, WALL + 0.3, DAK);
};

// ── Noorderhaven 12 (BAG 0014100010956476, 4,5 m, BAG h 9,8; gemeentelijk monument 1650): crème gepleisterd, drie assen, op de begane grond twee rondboogramen en de deur met bovenlicht, boven drie ramen, kroonlijst, dakkapel; donkerblauwe kozijnen en deur.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 12.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt), vak 440,1200,60,350 → #c8cace (vak 762,1855,66,460: #c5c7c7); deur vak 1325,2186,170,330 → #252734. Geen neutraal vak: koele foto, hex is geschat.
//    Frontaal gezien (van onderaf). Hoogtes uit de foto geschaald. ──
const g12 = gevel('0014100010956476', [-404.6, -98.9], [-408.5, -96.6]);
const BLAUW = '252734';
huis(k, {
  knoop: 'nh12-voor', W: g12.breedte, mat: 'pleister', col: 'c8cace', eave: 6.4, winCol: BLAUW, glass: '1d2328',
  rows: [
    { y0: 0.55, y1: 3.2, cols: [0.85, 2.2], w: 0.95, arch: 0.45, rows: 4, paneO: { arched: 0.45, colour: BLAUW }, sill: false },
    { y0: 4.1, y1: 6.0, cols: [0.85, 2.2, 3.7], w: 0.95, rows: 3, paneO: { colour: BLAUW } },
  ],
  cornice: { y: 6.25, col: 'dcdad0', big: 1.0 },
  roof: { y0: 6.5, y1: 9.1, diep: 7, col: DAK, uit: 0.25 },
  puiH: null,
  extra: (c) => {
    // deur met bovenlicht op de derde as (gat zit niet in de muur: deur ligt als paneel voor de muur)
    k.mat('schrijnwerk').block(c.s(3.7) - 0.52, 0, WALL, c.s(3.7) + 0.52, 2.6, WALL + 0.06, BLAUW);
    k.pane(c.s(3.7), 2.65, 3.6, 1.0, { z: WALL + 0.07, colour: BLAUW, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.06 });
    kapel(c, 2.2, 6.45, 8.4, 1.1, 'dcdad0', BLAUW, '1d2328');
  },
});

// ── Noorderhaven 10 (BAG 0014100010913989, 4,3 m, BAG h 10,1; gemeentelijk monument 1650): rode baksteen in één verdieping met drie hoge ramen in crème omlijsting en blauwgrijze dorpels, crème kroonlijst met dakkapel in kleine klokvorm, op de begane grond een crème pui met roodbruine zijpilasters, twee etalageramen en een zwarte deur met bovenlicht (nr. 10).
//    Kleur gemeten: Commons 'Noorderhaven 10.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt), baksteen vak 366,1440,293,85 → #85796b (vak 700,1445,300,70: #847667; pier 700,900,45,200: #867866); crème kozijn/pilaster vak 1074,890,24,460 → #d5d6c9 (twee controlevakken #dddfd9, #cdcfc5);
//    rode pilasters vak 362,1740,40,260 → #653723; dak vak 230,380,300,150 → #6f7178. Geen neutraal vak: geschat (bewolkt). Frontaal gezien. ──
const g10 = gevel('0014100010913989', [-400.9, -101.1], [-404.6, -98.9]);
const CREME = 'd5d6c9';
huis(k, {
  knoop: 'nh10-voor', W: g10.breedte, mat: 'baksteen', col: '85796b', eave: 6.0, puiH: 3.1, winCol: CREME, glass: '1d2328',
  rows: [{ y0: 3.97, y1: 5.81, cols: [0.70, 2.25, 3.70], w: 1.0, rows: 4, paneO: { colour: '252734' } }],
  cornice: { y: 5.9, col: CREME, big: 1.1 },
  roof: { y0: 6.15, y1: 9.5, diep: 7.5, col: '6f7178', uit: 0.25 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.1, WALL + 0.06, CREME);
    k.block(c.L + L0, 0, WALL + 0.06, c.L + 0.38, 3.0, WALL + 0.1, '653723'); // roodbruine zijpilasters
    k.block(c.R - 0.38, 0, WALL + 0.06, c.R - L0, 3.0, WALL + 0.1, '653723');
    k.pane(c.s(0.95), 0.25, 2.75, 1.2, { z: WALL + 0.07, colour: '252734', glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.08, transom: 2.15 });
    k.pane(c.s(2.4), 0.25, 2.75, 1.2, { z: WALL + 0.07, colour: '252734', glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.08, transom: 2.15 });
    k.pane(c.s(3.55), 0.2, 2.8, 0.85, { z: WALL + 0.07, colour: '151717', glass: '14181a', cols: 1, rows: 1, frame: 0.07, depth: 0.08, panel: 2.2, panelColour: '151717' });
  },
  extra: (c) => { kapel(c, 2.15, 6.1, 8.0, 1.0, CREME, '252734', '1d2328'); },
});

// ── Noorderhaven 8 (BAG 0014100010949385, 4,3 m, BAG h 9,85; gemeentelijk monument 1650): wit gepleisterde gevel met natuurstenen blokvoegen, drie assen boven, op de begane grond een zwarte deur met smeedijzeren bovenlicht en twee ramen, smeedijzeren muurankers, kroonlijst.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 6.jpg' (cache noorderhaven-1, 2010, CC BY-SA 3.0, bewolkt; nr. 8 staat rechts van nr. 6), vak 1087,460,33,33 → #e1e1e5 (tweede vak 1078,285,12,85: #e2e2e4). Geen neutraal vak: geschat.
//    Schuin gezien (±55°): assen uit de verhouding, hoogtes geschat. ──
const g8 = gevel('0014100010949385', [-397.2, -103.3], [-400.9, -101.1]);
huis(k, {
  knoop: 'nh8-voor', W: g8.breedte, mat: 'pleister', col: 'e1e1e5', eave: 5.7, winCol: '252734', glass: '1d2328',
  rows: [
    { y0: 0.15, y1: 2.4, cols: [2.33, 3.56], w: 0.75, rows: 4, paneO: { colour: '252734' }, sill: false },
    { y0: 3.2, y1: 5.2, cols: [0.82, 2.2, 3.45], w: 0.85, rows: 4, paneO: { colour: '252734' } },
  ],
  cornice: { y: 5.55, col: 'f0efe9', big: 1.0 },
  roof: { y0: 5.85, y1: 9.3, diep: 7, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(1.0) - 0.45, 0, WALL, c.s(1.0) + 0.45, 2.35, WALL + 0.06, '151717'); // zwarte deur
    k.pane(c.s(1.0), 2.4, 3.0, 0.85, { z: WALL + 0.07, colour: '252734', glass: '1d2328', cols: 1, rows: 1, frame: 0.04, depth: 0.05 });
    k.mat('ijzer');
    for (const x of [0.4, 1.4, 2.5, 3.5]) k.block(c.s(x) - 0.02, 2.7, WALL, c.s(x) + 0.02, 3.2, WALL + 0.05, '1c1c1e'); // muurankers
  },
});

// ── Noorderhaven 7 'De Drie Pijlers' (BAG 0014100010956532, 8,5 m, BAG h 8,55; rijksmonument 18587, 1650): wit gepleisterd met blokvoegen, twee lagen met twee ramen (glas-in-lood bovenlichten) en rechts de portaaldeur met bovenlicht en kroonlijstje; brede overstekende kroonlijst, dakkapel rechts.
//    Kleur gemeten: Commons '20101009 Noorderhaven 7 Groningen NL.jpg' (2010-10-09, CC BY-SA 3.0, zon), vak 630,780,100,350 --zon → #cfcecb (wb op een kozijn in de schaduw gaf perzik en is verworpen); deur vak 1270,1440,150,300 --zon → #151717; dak vak 520,380,600,100 --zon → #1e2228. Frontaal gezien. ──
const g7 = gevel('0014100010956532', [-429.8, -159.3], [-422.3, -163.3]);
huis(k, {
  knoop: 'nh7-voor', W: g7.breedte, mat: 'pleister', col: 'cfcecb', eave: 6.9, winCol: 'f2eee2', glass: '1d2326',
  rows: [
    { y0: 0.9, y1: 3.4, cols: [1.53, 3.75], w: 1.3, rows: 3, paneO: { colour: 'f2eee2', transom: 2.5, top: { cols: 4, rows: 2 } } },
    { y0: 4.0, y1: 6.5, cols: [1.53, 3.75, 6.78], w: 1.3, rows: 3, paneO: { colour: 'f2eee2', transom: 5.6, top: { cols: 4, rows: 2 } } },
  ],
  cornice: { y: 6.75, col: 'f0ede6', big: 1.5 },
  roof: { y0: 7.1, y1: 8.5, diep: 8, col: '1e2228', uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(6.78) - 0.62, 0, WALL, c.s(6.78) + 0.62, 2.7, WALL + 0.06, 'f2eee2'); // portaallijst
    k.pane(c.s(6.78), 0.0, 2.5, 0.95, { z: WALL + 0.07, colour: 'f2eee2', glass: '14181a', cols: 1, rows: 1, frame: 0.06, depth: 0.08, panel: 1.55, panelColour: '151717' });
    k.mat('pleister').block(c.s(6.78) - 0.8, 3.0, 0, c.s(6.78) + 0.8, 3.3, WALL + 0.25, 'f0ede6'); // kroonlijstje boven de deur
    kapel(c, 6.7, 7.0, 8.5, 1.25, 'f0ede6', '252734', '1d2328');
  },
});

// ── Noorderhaven 9 (BAG 0014100010935164, 7,7 m, BAG h 11,3; gemeentelijk monument): donkerbruine baksteen met klokgevel (bolle schouders, krulstenen) en natuurstenen deklijst, twee ramen boven, op de begane grond de deur links en twee ramen met ruitjes-glas, witte omlijstingen met donkergroene zonneschermen, zwarte kozijnen.
//    Kleur gemeten: Commons 'N07-09-2011-03-07-10.04.06.jpg' (2011-03-07, CC BY-SA 3.0 nl, zon), vak 1200,1060,230,250 --zon --wb 932,930,18,330 (wit kozijn in de zon) → #837369 (tweede vak 900,330,150,260: #84786e); zonnescherm vak 639,922,160,25 --zon → #1a2625. Frontaal gezien. ──
const g9 = gevel('0014100010935164', [-436.6, -155.8], [-429.8, -159.3]);
const GROEN = '1a2625';
huis(k, {
  knoop: 'nh9-voor', W: g9.breedte, mat: 'baksteen', col: '837369', eave: 7.1, winCol: 'e8e4d8', glass: '1d2326',
  top: { kind: 'klok', top: 11.2, neck: 2.4, waist: 1.8, cap: 0.6, col: '837369' },
  rows: [
    { y0: 0.5, y1: 3.45, cols: [3.6, 5.83], w: 1.3, rows: 3, paneO: { colour: 'e8e4d8', transom: 2.6, top: { cols: 4, rows: 2 } } },
    { y0: 4.46, y1: 7.0, cols: [2.67, 4.75], w: 1.1, rows: 3, paneO: { colour: 'e8e4d8' } },
  ],
  cornice: { y: 3.75, col: 'd9d3c2', big: 0.5 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(1.56) - 0.6, 0, WALL, c.s(1.56) + 0.6, 3.3, WALL + 0.07, 'e8e4d8'); // witte deuromlijsting
    k.pane(c.s(1.56), 0.0, 2.45, 0.9, { z: WALL + 0.08, colour: '1a1a1c', glass: '14181a', cols: 1, rows: 1, frame: 0.06, depth: 0.08, panel: 1.7, panelColour: '1a1a1c' });
    k.pane(c.s(1.56), 2.5, 3.2, 0.9, { z: WALL + 0.08, colour: '1a1a1c', glass: '1d2326', cols: 1, rows: 1, frame: 0.04, depth: 0.06 });
    k.mat('schrijnwerk');
    for (const x of [3.6, 5.83]) k.block(c.s(x) - 0.75, 3.35, WALL, c.s(x) + 0.75, 3.65, WALL + 0.35, GROEN); // zonneschermen (begane grond)
    for (const x of [2.67, 4.75]) k.block(c.s(x) - 0.65, 6.65, WALL, c.s(x) + 0.65, 7.05, WALL + 0.3, GROEN); // zonneschermen (eerste verdieping)
    k.pane(c.s(3.82), 7.86, 9.3, 1.0, { z: WALL - 0.04, colour: 'e8e4d8', glass: '1d2326', cols: 2, rows: 2, frame: 0.06, depth: 0.08 }); // gevelraam
  },
});

// ── Noorderhaven 11 (BAG 0014100010949452, 6,5 m, BAG h 8,6; rijksmonument 18588, 1850; 'Anno 1623' in de poortomlijsting): rode baksteen, twee lagen met drie assen en hoge ramen met zwarte kozijnen in grijze omlijsting, witte kroonlijst met tandlijst, rechts de witte omlijste rondboogingang (pilasters, kraagstenen, bovenlicht) met zwarte dubbele deur.
//    Kleur gemeten: Commons '20110217 Noorderhaven 11-13 Groningen NL.jpg' (2011-02-17, CC BY-SA 3.0, zon), vakken 1055,720,70,350 / 1310,740,80,300, --zon --wb 870,1300,18,380 (witte portaalpilaster in de zon) → #71554d (zonder wb #6e554e).
//    Schuin gezien (±35°); de assen links/rechts zijn naar het beeld geschat (de poort staat in de eerste as links, gezien vanaf het water), dak en hoogtes geschat. ──
const g11 = gevel('0014100010949452', [-442.9, -152.6], [-437.1, -155.5]);
huis(k, {
  knoop: 'nh11-voor', W: g11.breedte, mat: 'baksteen', col: '71554d', eave: 6.6, winCol: '2a2e33', glass: '1d2326',
  rows: [
    { y0: 0.5, y1: 3.0, cols: [3.15, 5.2], w: 1.15, rows: 4, paneO: { colour: '2a2e33' } },
    { y0: 3.8, y1: 6.3, cols: [1.1, 3.15, 5.2], w: 1.15, rows: 4, paneO: { colour: '2a2e33' } },
  ],
  cornice: { y: 6.35, col: 'e6e1d3', big: 1.5 },
  roof: { y0: 6.7, y1: 8.6, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen'); // witte rondboogingang
    k.block(c.s(0.2), 0, 0, c.s(0.55), 3.0, WALL + 0.12, 'e6e1d3'); k.block(c.s(1.65), 0, 0, c.s(2.0), 3.0, WALL + 0.12, 'e6e1d3');
    k.block(c.s(0.2), 3.0, 0, c.s(2.0), 3.45, WALL + 0.2, 'e6e1d3');
    k.pane(c.s(1.1), 0.0, 3.0, 1.0, { z: WALL + 0.07, colour: '1a1a1c', glass: '1d2326', cols: 1, rows: 1, frame: 0.06, depth: 0.1, arched: 0.45, panel: 1.9, panelColour: '1a1a1c' });
  },
});

const delen = [
  { knoop: 'nh12-voor', bag: '0014100010956476', gevel: g12 },
  { knoop: 'nh10-voor', bag: '0014100010913989', gevel: g10 },
  { knoop: 'nh8-voor', bag: '0014100010949385', gevel: g8 },
  { knoop: 'nh7-voor', bag: '0014100010956532', gevel: g7 },
  { knoop: 'nh9-voor', bag: '0014100010935164', gevel: g9 },
  { knoop: 'nh11-voor', bag: '0014100010949452', gevel: g11 },
];
save('noorderhaven-2', k, delen, { bron: 'docs/panden/noorderhaven-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
