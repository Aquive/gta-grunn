// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Lage der A, plak 2 (docs/panden/lage-der-a-2.md). Oostwand langs de Aa, gevels kijken naar het noordoosten (water); van de hoek met
// de Grote Leliestraat (30) naar het zuidoosten: 30, 29, 28, 27, 26, 25. Bakken: node scripts/bake/lage-der-a-2.mjs.
// Assen per knoop: x rechts gezien vanaf het water (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328', WIT = 'e9e5d8', ZWART = '1d1f22', STEEN = 'a39d92';
const bandjes = (c, ys, col, h = 0.14) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + h, WALL + 0.05, col); };

// ── 30 (BAG 0014100010951074; BAG h 10,18; 1935; hoekpand Lage der A 30 / Grote Leliestraat 1, 8,2 m aan de Aa): rode baksteen met grijze steenbanden, hoge vensters in lichte kozijnen, links de hoekerker met spitse torenkap.
//    Kleur GESCHAT (#7a4a40): de gevel ligt op Mapillary 970881673727488 (2018-09-04) in de schaduw en de telefoon klemt de lucht; `--schaduw` zonder wit anker gaf #726368 (vak 3890,831,72,31), niet gebruikt. Geen wit kozijn in dezelfde schaduw.
//    GEZIEN: Mapillary 2018 (970881673727488, 278464673956202, 810918026505131) schuin vanaf de overkant van het water; verdelingen en pui geschat. ──
const g30 = gevel('0014100010951074', [-582.8, 99.9], [-578, 106.6]);
huis(k, {
  knoop: 'lda30-voor', W: g30.breedte, mat: 'baksteen', col: '7a4a40', eave: 8.6, winCol: 'cfc9bb', glass: GLAS,
  rows: [
    { y0: 0.7, y1: 3.0, cols: [4.3, 6.9], w: 1.5, rows: 3, paneO: { colour: 'cfc9bb', cols: 2 } },
    { y0: 3.9, y1: 6.5, cols: [4.3, 6.9], w: 1.4, rows: 4, paneO: { colour: 'cfc9bb', cols: 2 } },
    { y0: 3.9, y1: 6.2, cols: [1.3], w: 0.95, rows: 4, paneO: { colour: 'cfc9bb' } },
    { y0: 6.9, y1: 8.1, cols: [1.3], w: 1.0, rows: 2, sill: false, paneO: { colour: 'cfc9bb', cols: 2 } },
    { y0: 6.9, y1: 8.1, cols: [4.3, 6.9], w: 1.1, rows: 2, paneO: { colour: 'cfc9bb', cols: 2 } },
  ],
  cornice: { y: 8.6, col: 'b9b2a4', big: 1.2 },
  extra: (c) => {
    bandjes(c, [3.45, 6.65], STEEN);
    k.mat('schrijnwerk').block(c.s(1.3) - 0.5, 0, WALL, c.s(1.3) + 0.5, 2.5, WALL + 0.06, '2a1f1b'); // deur in de erker
    // torenkap boven de hoekerker (x 0..2,6)
    k.mat('dak').add([[c.L - 0.1, 8.6, WALL + 0.25], [c.s(2.7), 8.6, WALL + 0.25], [c.s(2.7), 8.6, -2.2], [c.L - 0.1, 8.6, -2.2], [c.s(1.3), 11.4, -0.9]],
      [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], '3a3c42');
    roofBack(k, c.s(2.8), c.R - 0.05, 8.7, 10.18, 7, '3a3c42', { uit: 0.3 });
  },
});

// ── 29 (BAG 0014100010917313; BAG h 10,76; 1915, gemeentelijk monument; 6,6 m): wit geschilderd huis van twee lagen met trapvormige lijst, drie vensters in zwarte kozijnen, donker pannendak, begane grond met twee wijde etalages en zijdeur.
//    Kleur: witte pleister, GESCHAT (#e4e0d4): de witte gevel meet op de telefoonfoto grijs (vak 3450,1050,30,80 = #5d6067: de camera belicht op de lucht). GEZIEN: Mapillary 2018 (970881673727488, 810918026505131); kleine zwarte schijven boven de vensters niet gebouwd. ──
const g29 = gevel('0014100010917313', [-578, 106.6], [-573.5, 111.4]);
huis(k, {
  knoop: 'lda29-voor', W: g29.breedte, mat: 'pleister', col: 'e4e0d4', eave: 7.3, winCol: ZWART, glass: GLAS, puiH: 3.8,
  rows: [{ y0: 4.6, y1: 6.7, cols: [1.1, 3.3, 5.5], w: 1.05, rows: 4, paneO: { colour: ZWART, cols: 2 } }],
  cornice: { y: 7.3, col: 'e4e0d4', big: 1.5 },
  roof: { y0: 7.8, y1: 10.76, diep: 8, col: '3a373a', uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 3.8, 0.05, '2a2623');
    for (const x of [1.7, 4.4]) k.pane(c.s(x), 0.5, 3.3, 2.1, { z: WALL - 0.04, colour: ZWART, glass: GLAS, cols: 2, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(6.0), 0.1, 3.3, 0.8, { z: WALL - 0.04, colour: ZWART, glass: GLAS, cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
    k.mat('pleister').block(c.L + 0.01, 3.4, 0, c.R - 0.01, 3.8, WALL + 0.05, 'e4e0d4');
  },
});

// ── 28 (BAG 0014100010904042; BAG h 8,0; 1870; 4,8 m): laag pand van donkere baksteen met plat dak, twee vensters met kanteldeuren-bovenlicht in zwarte kozijnen, begane grond met deur en garagepoort onder een witte band.
//    Kleur gemeten: Mapillary 970881673727488 (2018-09-04), vak 3280,1130,60,40 --zon (geen wb; schaduwbeeld, telefoon) → #24272c (vrijwel zwart; baksteen is er donker bruinzwart). GEZIEN schuin; indeling geschat. ──
const g28 = gevel('0014100010904042', [-572.9, 112.1], [-569.6, 115.6]);
huis(k, {
  knoop: 'lda28-voor', W: g28.breedte, mat: 'baksteen', col: '24272c', eave: 7.2, winCol: ZWART, glass: GLAS,
  rows: [
    { y0: 4.3, y1: 6.2, cols: [1.2, 3.6], w: 0.95, rows: 3, paneO: { colour: ZWART, cols: 1 } },
    { y0: 0.05, y1: 2.6, cols: [0.75], w: 0.9, rows: 2, sill: false, paneO: { colour: ZWART, panel: 1.2, panelColour: ZWART } },
    { y0: 0.05, y1: 2.75, cols: [3.0], w: 2.4, rows: 3, sill: false, paneO: { colour: '202225', glass: '2a2d30', cols: 4 } },
  ],
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.02, 2.85, 0, c.R + 0.02, 3.35, WALL + 0.06, WIT); // witte band boven de poort
    k.block(c.L - 0.03, 7.2, 0, c.R + 0.03, 7.4, WALL + 0.12, 'b9b2a4'); // dekband plat dak
  },
});

// ── 27 (BAG 0014100010932149; BAG h 6,63; 1920; 5,8 m): lage gevel van rode baksteen met crème banden en ruitjes, drie vensters, garagepoort en deur op de begane grond.
//    Kleur GESCHAT (#7a4036): de banden-baksteen meet op de telefoonfoto te donker (vak 3000,1180,100,40 = #313138 incl. donkere poort). GEZIEN schuin (2018); indeling geschat. ──
const g27 = gevel('0014100010932149', [-568.9, 116.2], [-564.8, 120.3]);
huis(k, {
  knoop: 'lda27-voor', W: g27.breedte, mat: 'baksteen', col: '7a4036', eave: 6.2, winCol: 'e6dcc0', glass: GLAS,
  rows: [
    { y0: 3.8, y1: 5.6, cols: [1.0, 2.9, 4.8], w: 0.95, rows: 3, paneO: { colour: 'e6dcc0', cols: 2 } },
    { y0: 0.05, y1: 2.5, cols: [0.85], w: 0.9, rows: 2, sill: false, paneO: { colour: ZWART, panel: 1.2, panelColour: ZWART } },
    { y0: 0.05, y1: 2.7, cols: [3.4], w: 2.6, rows: 3, sill: false, paneO: { colour: '202225', glass: '2a2d30', cols: 4 } },
  ],
  cornice: { y: 6.2, col: 'e6dcc0', big: 0.8 },
  extra: (c) => { bandjes(c, [3.0, 3.55, 5.75], 'e6dcc0', 0.12); },
});

// ── 26 (BAG 0014100010931884; BAG h 12,1; 1750; 5,8 m): onderbouw van donkerrode baksteen met twee vensters en deur, daarboven een teruggelegen zinken opbouw (grijs, glazen hoek, zonnepanelen op het dak).
//    Kleur GESCHAT (#6e3d36): zelfde schaduwbeeld, baksteen niet apart gemeten. De opbouw (grijs zink) staat terug van de gevel (BAG-hoogte hoort bij de opbouw); GEZIEN op 970881673727488. ──
const g26 = gevel('0014100010931884', [-564.8, 120.3], [-560.6, 124.3]);
huis(k, {
  knoop: 'lda26-voor', W: g26.breedte, mat: 'baksteen', col: '6e3d36', eave: 6.9, winCol: 'e6dcc0', glass: GLAS,
  rows: [
    { y0: 4.0, y1: 6.1, cols: [1.5, 4.3], w: 1.1, rows: 3, paneO: { colour: 'e6dcc0', cols: 2 } },
    { y0: 0.6, y1: 2.9, cols: [4.0], w: 1.8, rows: 3, paneO: { colour: ZWART, cols: 2 } },
    { y0: 0.05, y1: 2.5, cols: [1.2], w: 0.9, rows: 2, sill: false, paneO: { colour: ZWART, panel: 1.2, panelColour: ZWART } },
  ],
  cornice: { y: 6.9, col: 'cfc9bb', big: 0.9 },
  extra: (c) => {
    k.mat('dak').block(c.L + 0.2, 7.2, -9, c.R - 0.2, 10.9, -2.4, '5d6168'); // zinken opbouw
    k.add([[c.L + 0.2, 10.9, -2.4], [c.R - 0.2, 10.9, -2.4], [c.s(c.W / 2), 12.1, -2.4]], [[0, 1, 2]], '5d6168');
    k.add([[c.L + 0.2, 10.9, -2.4], [c.s(c.W / 2), 12.1, -2.4], [c.s(c.W / 2), 12.1, -9], [c.L + 0.2, 10.9, -9]], [[0, 2, 3]], '2b3138');
    k.add([[c.R - 0.2, 10.9, -2.4], [c.R - 0.2, 10.9, -9], [c.s(c.W / 2), 12.1, -9], [c.s(c.W / 2), 12.1, -2.4]], [[0, 1, 2, 3]], '2b3138');
    k.mat('glas').add([[c.L + 0.9, 8.0, -2.38], [c.R - 1.1, 8.0, -2.38], [c.R - 1.1, 10.3, -2.38], [c.L + 0.9, 10.3, -2.38]], [[0, 1, 2, 3]], '3d4a52');
  },
});

// ── 25 (BAG 0014100010936785; BAG h 8,08; 1880, gemeentelijk monument; 6,2 m): wit geschilderd huis met klokgevel, twee vensters op de verdieping, deur en etalage op de begane grond.
//    Kleur: witte pleister, GESCHAT (#e6e2d6); alleen de westrand en een deel van de gevel gezien op Mapillary 970881673727488 (2018); verder geschat. ──
const g25 = gevel('0014100010936785', [-560.6, 124.3], [-556.2, 128.6]);
huis(k, {
  knoop: 'lda25-voor', W: g25.breedte, mat: 'pleister', col: 'e6e2d6', eave: 6.4, winCol: ZWART, glass: GLAS,
  top: { kind: 'klok', top: 8.08, neck: 1.8, waist: 2.2, cap: 0.7, col: 'e6e2d6' },
  rows: [
    { y0: 4.0, y1: 5.9, cols: [1.7, 4.5], w: 1.0, rows: 4, paneO: { colour: ZWART, cols: 2 } },
    { y0: 0.6, y1: 2.9, cols: [4.5], w: 1.5, rows: 3, paneO: { colour: ZWART, cols: 2 } },
    { y0: 0.05, y1: 2.5, cols: [1.5], w: 0.95, rows: 2, sill: false, paneO: { colour: ZWART, panel: 1.2, panelColour: ZWART } },
  ],
  roof: { y0: 6.6, y1: 8.0, diep: 7, col: '3a373a', uit: 0.2 },
  extra: (c) => { k.mat('natuursteen').block(c.L - 0.03, 6.4, 0, c.R + 0.03, 6.6, WALL + 0.1, 'cfc9bb'); },
});

const delen = [
  { knoop: 'lda30-voor', bag: '0014100010951074', gevel: g30 },
  { knoop: 'lda29-voor', bag: '0014100010917313', gevel: g29 },
  { knoop: 'lda28-voor', bag: '0014100010904042', gevel: g28 },
  { knoop: 'lda27-voor', bag: '0014100010932149', gevel: g27 },
  { knoop: 'lda26-voor', bag: '0014100010931884', gevel: g26 },
  { knoop: 'lda25-voor', bag: '0014100010936785', gevel: g25 },
];
save('lage-der-a-2', k, delen, { bron: 'docs/panden/lage-der-a-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
