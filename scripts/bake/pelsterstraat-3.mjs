// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Pelsterstraat, plak 3. Westwand (oneven, gevels kijken naar het oosten; links = zuid): 23, 25, 27, 29a. Oostwand (even, gevels kijken naar het westen; links = noord): 20 en BAG 953356 (laag bijgebouw, geen adres).
// Bakken: node scripts/bake/pelsterstraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/pelsterstraat-3.md.
// Voor geen van deze zes panden is een bruikbare foto: alles GESCHAT uit BAG (breedte, hoogte, bouwjaar, gebruik) en OSM (namen); daken = BAG-dakkleur.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const WIT = 'e6e2d6', RAAM = 'd9d5c8', DONKER = '2b3036', GLAS = '1d2328';
const dak = (id) => bagPand(id).roofColor.slice(1);
/** Deur (donker, met omlijsting) op x vanaf links, drempel y0. */
const deur = (c, x, { w = 1.0, h = 2.3, y0 = 0.3, col = DONKER, om = WIT } = {}) => {
  k.mat('schrijnwerk').block(c.s(x) - w / 2 - 0.1, y0, WALL, c.s(x) + w / 2 + 0.1, y0 + h + 0.1, WALL + 0.05, om);
  k.block(c.s(x) - w / 2, y0, WALL + 0.05, c.s(x) + w / 2, y0 + h, WALL + 0.09, col);
};
const plint = (c, h, col) => k.mat('natuursteen').block(c.L - 0.01, 0, 0, c.R + 0.01, h, WALL + 0.05, col);

// ── Pelsterstraat 23 (BAG 0014100010906586, 5,5 m, BAG h 14,67; 1913; wonen, 23-23e): hoog smal woonhuis van vier lagen, GESCHAT (geen foto): baksteen, twee assen, deur links, witte kozijnen, kroonlijst.
//    Kleur geschat (geen foto) #86584a; kozijnen wit.
const BAG23 = '0014100010906586';
const g23 = gevel(BAG23, [-2.9, 320.7], [-5.4, 315.8]);
huis(k, {
  knoop: 'ps23-voor', W: g23.breedte, mat: 'baksteen', col: '86584a', eave: 12.4, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 3.2, cols: [3.9], w: 1.2, rows: 4 },
    { y0: 4.1, y1: 6.6, cols: [1.45, 4.05], w: 1.1, rows: 5 },
    { y0: 7.3, y1: 9.8, cols: [1.45, 4.05], w: 1.1, rows: 5 },
    { y0: 10.4, y1: 12.0, cols: [1.45, 4.05], w: 1.1, rows: 3 },
  ],
  cornice: { y: 12.4, col: WIT, big: 1.1 },
  roof: { y0: 13.0, y1: 14.67, diep: 9, col: dak(BAG23), uit: 0.3 },
  extra: (c) => { plint(c, 0.6, '4a4d52'); deur(c, 1.3, { w: 0.95, h: 2.4, y0: 0.5 }); },
});

// ── Pelsterstraat 25 (BAG 0014100010951600, 5,7 m, BAG h 10,84; 1910; horeca: café 'Cafe de Walrus' volgens OSM, 25a-c): GESCHAT: baksteen, begane grond met groot caféraam en deur, twee verdiepingen, kroonlijst.
//    Kleur geschat #8c5f4d. Opschrift = OSM-naam (huisstijl onbekend: wit op donker bord, geschat).
const BAG25 = '0014100010951600';
const g25 = gevel(BAG25, [-0.3, 325.7], [-2.8, 320.6]);
huis(k, {
  knoop: 'ps25-voor', W: g25.breedte, mat: 'baksteen', col: '8c5f4d', eave: 8.6, winCol: WIT, glass: GLAS, puiH: 3.1,
  pui: (c) => {
    k.pane(c.s(2.0), 0.55, 2.85, 2.7, { z: WALL - 0.06, colour: '2f3a34', glass: GLAS, cols: 3, rows: 1, transom: 2.2, frame: 0.08 });
    k.mat('schrijnwerk').block(c.s(4.15) - 0.55, 0.15, WALL - 0.06, c.s(4.15) + 0.55, 2.9, WALL + 0.04, '2f3a34');
    k.block(c.s(4.15) - 0.4, 0.2, WALL + 0.04, c.s(4.15) + 0.4, 2.6, WALL + 0.07, '1d2a24');
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.5, WALL + 0.04, '4a4d52');
    merkBord(k, 'Cafe de Walrus', { x: c.s(c.W / 2), y: 3.15, z: WALL + 0.0, w: Math.min(3.8, c.W - 0.5), h: 0.5, tekst: 'Cafe de Walrus', bord: true, bg: '23302b', fg: 'efe6cf', bordDiepte: 0.04 });
  },
  rows: [
    { y0: 4.0, y1: 6.2, cols: [1.45, 4.25], w: 1.1, rows: 4 },
    { y0: 6.8, y1: 8.2, cols: [1.45, 4.25], w: 1.1, rows: 3 },
  ],
  cornice: { y: 8.6, col: WIT, big: 1.0 },
  roof: { y0: 9.2, y1: 10.84, diep: 8, col: dak(BAG25), uit: 0.3 },
});

// ── Pelsterstraat 27 (BAG 0014100010932092, 5,6 m, BAG h 10,66; 1930; winkel: Antiquariaat Berger & De Vries volgens OSM; 27a-g): GESCHAT: jaren-dertig baksteen met brede bandvensters en houten winkelpui.
//    Kleur geschat #7d4e3d. Opschrift = OSM-naam (huisstijl onbekend, geschat).
const BAG27 = '0014100010932092';
const g27 = gevel(BAG27, [1.9, 330.9], [-0.3, 325.7]);
huis(k, {
  knoop: 'ps27-voor', W: g27.breedte, mat: 'baksteen', col: '7d4e3d', eave: 9.0, winCol: 'd8d4c6', glass: GLAS, puiH: 3.0,
  pui: (c) => {
    k.pane(c.s(2.2), 0.45, 2.8, 3.2, { z: WALL - 0.06, colour: '3a2f26', glass: GLAS, cols: 3, rows: 1, transom: 2.25, frame: 0.09 });
    k.mat('schrijnwerk').block(c.s(4.5) - 0.5, 0.15, WALL - 0.06, c.s(4.5) + 0.5, 2.85, WALL + 0.04, '3a2f26');
    k.block(c.s(4.5) - 0.38, 0.2, WALL + 0.04, c.s(4.5) + 0.38, 2.5, WALL + 0.07, '241c16');
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.4, WALL + 0.04, '5c5f63');
    merkBord(k, 'Antiquariaat Berger & De Vries', { x: c.s(c.W / 2), y: 3.1, z: WALL, w: c.W - 0.4, h: 0.55, tekst: 'Antiquariaat Berger & De Vries', bord: true, bg: '2d251d', fg: 'e8d9b0', bordDiepte: 0.04, frac: 0.5 });
  },
  rows: [
    { y0: 4.3, y1: 6.2, cols: [2.8], w: 4.4, rows: 3, paneO: { colour: 'd8d4c6', cols: 4 } },
    { y0: 7.0, y1: 8.6, cols: [2.8], w: 4.4, rows: 3, paneO: { colour: 'd8d4c6', cols: 4 } },
  ],
  cornice: { y: 9.0, col: 'd8d4c6', big: 0.8 },
  roof: { y0: 9.5, y1: 10.66, diep: 8, col: dak(BAG27), uit: 0.25 },
});

// ── Pelsterstraat 27-2 / 29a-c (BAG 0014100010913525, 5,9 m, BAG h 8,27; 1887; winkel): GESCHAT: negentiende-eeuws gepleisterd pand van drie lagen met winkelpui, twee assen, kroonlijst.
//    Kleur geschat #cfc6b2 (pleister).
const BAG29 = '0014100010913525';
const g29 = gevel(BAG29, [4.6, 336.1], [1.9, 330.9]);
huis(k, {
  knoop: 'ps29a-voor', W: g29.breedte, mat: 'pleister', col: 'cfc6b2', eave: 7.0, winCol: 'f0ece0', glass: GLAS, puiH: 3.1,
  pui: (c) => {
    k.pane(c.s(2.0), 0.5, 2.9, 2.7, { z: WALL - 0.06, colour: '3d4a44', glass: GLAS, cols: 3, rows: 1, transom: 2.3, frame: 0.08 });
    k.mat('schrijnwerk').block(c.s(4.7) - 0.5, 0.15, WALL - 0.06, c.s(4.7) + 0.5, 2.9, WALL + 0.04, '3d4a44');
    k.block(c.s(4.7) - 0.38, 0.2, WALL + 0.04, c.s(4.7) + 0.38, 2.55, WALL + 0.07, '28312d');
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.45, WALL + 0.04, '6a6d70');
  },
  rows: [
    { y0: 3.9, y1: 5.5, cols: [1.5, 4.3], w: 1.1, rows: 4 },
    { y0: 6.0, y1: 6.8, cols: [1.5, 4.3], w: 1.0, rows: 2 },
  ],
  cornice: { y: 7.0, col: 'f0ece0', big: 0.9 },
  roof: { y0: 7.5, y1: 8.27, diep: 7, col: dak(BAG29), uit: 0.25 },
});

// ── Pelsterstraat 20 (BAG 0014100010909230, 6,2 m, BAG h 9,65; 1915; winkel: Swing Master (muziekwinkel) volgens OSM; 20a): GESCHAT: baksteen, winkelpui, drie lagen.
//    Kleur geschat #8a5645. Opschrift = OSM-naam (huisstijl onbekend, geschat).
const BAG20 = '0014100010909230';
const g20 = gevel(BAG20, [10.3, 320.7], [12.8, 326.4]);
huis(k, {
  knoop: 'ps20-voor', W: g20.breedte, mat: 'baksteen', col: '8a5645', eave: 8.1, winCol: WIT, glass: GLAS, puiH: 3.0,
  pui: (c) => {
    k.pane(c.s(2.2), 0.45, 2.8, 3.4, { z: WALL - 0.06, colour: '2b3036', glass: GLAS, cols: 3, rows: 1, transom: 2.25, frame: 0.08 });
    k.mat('schrijnwerk').block(c.s(5.0) - 0.5, 0.15, WALL - 0.06, c.s(5.0) + 0.5, 2.85, WALL + 0.04, '2b3036');
    k.block(c.s(5.0) - 0.38, 0.2, WALL + 0.04, c.s(5.0) + 0.38, 2.5, WALL + 0.07, '1a1d21');
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.4, WALL + 0.04, '55585c');
    merkBord(k, 'Swing Master', { x: c.s(c.W / 2), y: 3.1, z: WALL, w: Math.min(3.6, c.W - 0.5), h: 0.5, tekst: 'Swing Master', bord: true, bg: '1d1d22', fg: 'f0e6c8', bordDiepte: 0.04 });
  },
  rows: [
    { y0: 4.0, y1: 6.0, cols: [1.6, 4.6], w: 1.1, rows: 4 },
    { y0: 6.5, y1: 7.9, cols: [1.6, 4.6], w: 1.1, rows: 3 },
  ],
  cornice: { y: 8.1, col: WIT, big: 0.9 },
  roof: { y0: 8.6, y1: 9.65, diep: 8, col: dak(BAG20), uit: 0.25 },
});

// ── BAG 0014100010953356 (geen adres in BAG/OSM, 6,6 m, BAG h 5,38; 1915): laag bijgebouw naast nr 20, GESCHAT: gepleisterd, één bouwlaag met garagepoort en klein raam, plat/laag dak.
//    Kleur geschat #a39d8f (pleister).
const BAGL = '0014100010953356';
const gL = gevel(BAGL, [13.0, 326.6], [15.8, 332.6]);
huis(k, {
  knoop: 'ps-laag-voor', W: gL.breedte, mat: 'pleister', col: 'a39d8f', eave: 4.4, winCol: 'e6e2d6', glass: GLAS,
  rows: [{ y0: 1.2, y1: 2.9, cols: [5.1], w: 0.9, rows: 3 }, { y0: 3.2, y1: 4.0, cols: [1.6, 3.2], w: 0.8, rows: 2 }],
  cornice: { y: 4.4, col: 'e6e2d6', big: 0.6 },
  roof: { y0: 4.9, y1: 5.38, diep: 6, col: dak(BAGL), uit: 0.2 },
  extra: (c) => { k.mat('schrijnwerk').block(c.s(2.4) - 1.5, 0, WALL, c.s(2.4) + 1.5, 3.0, WALL + 0.05, '3d4147'); },
});

const delen = [
  { knoop: 'ps23-voor', bag: BAG23, gevel: g23 },
  { knoop: 'ps25-voor', bag: BAG25, gevel: g25 },
  { knoop: 'ps27-voor', bag: BAG27, gevel: g27 },
  { knoop: 'ps29a-voor', bag: BAG29, gevel: g29 },
  { knoop: 'ps20-voor', bag: BAG20, gevel: g20 },
  { knoop: 'ps-laag-voor', bag: BAGL, gevel: gL },
];
save('pelsterstraat-3', k, delen, { bron: 'docs/panden/pelsterstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
