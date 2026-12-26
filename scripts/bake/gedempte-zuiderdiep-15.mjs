// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 15 (docs/panden/gedempte-zuiderdiep-15.md). Noordwand (kijkt naar het zuiden), van west naar oost:
// 135, 133, 131, 129, 127, 125. Bakken: node scripts/bake/gedempte-zuiderdiep-15.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { winkelPui, luifel } from './gz1011Kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const GLAS = '1d2328', WIT = 'ebe7da', ZWART = '1c1d1f';

/** Dakkapel op het schuine dak: front op de gevelwand, raam, kapje. */
const kapel = (c, x, y0, y1, w, col, frame, dak) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, -0.9, c.s(x) + w / 2 + 0.12, y1, WALL + 0.05, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.06, colour: frame, glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, -0.9, c.s(x) + w / 2 + 0.2, y1 + 0.16, WALL + 0.25, dak);
};

// ── 135 (BAG 0014100010906578, 3,6 m, BAG h 9,54; 1890, gemeentelijk monument; Torenstraat 18-2): smalle neorenaissancegevel van bruinrode baksteen met crème banden en boogjes (polychroom), twee assen met glas-in-loodbovenlichten, trapgevel met kuif en dakkapel.
//    Kleur gemeten: Mapillary 3041357756076566 (2020-06-26, zon), vak 3009,870,50,100 --zon (geen wb) → #8b6650; crème geschat (#d8c79a: de gele omlijsting op 2020 is waarschijnlijk geverfd). GEZIEN: Mapillary 2018/2020 schuin, voorgevel 2018 frontaal; pui en dak geschat. ──
const g135 = gevel('0014100010906578', [-251.4, 510.6], [-248, 511.8]);
const CR135 = 'd8c79a';
huis(k, {
  knoop: 'zd135-voor', W: g135.breedte, mat: 'baksteen', col: '8b6650', eave: 8.4, winCol: CR135, glass: GLAS, puiH: 3.4,
  top: { kind: 'trap', top: 10.3, neck: 1.0, steps: 2, col: '8b6650' },
  rows: [
    { y0: 4.5, y1: 6.7, cols: [0.95, 2.65], w: 0.95, rows: 4, paneO: { colour: CR135, cols: 1, top: { cols: 2, rows: 1 } } },
    { y0: 7.2, y1: 8.1, cols: [0.95, 2.65], w: 0.9, rows: 2, paneO: { colour: CR135 } },
  ],
  roof: { y0: 8.5, y1: 9.54, diep: 7, col: '2f2c2e', uit: 0.2 },
  pui: (c) => winkelPui(k, c, { h: 3.4, frame: CR135, plint: 0.5, plintCol: 'a89e90', back: '3a2c26', wins: [{ x: 2.4, w: 1.3, y0: 0.6, y1: 3.1, cols: 1, rows: 3 }], doors: [{ x: 0.85, w: 0.9, col: '3a2a22' }] }),
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [3.45, 4.2, 6.95, 8.25]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.14, WALL + 0.05, CR135); // crème banden
    for (const x of [0.95, 2.65]) k.block(c.s(x) - 0.6, 6.75, 0, c.s(x) + 0.6, 6.95, WALL + 0.06, CR135); // boogjes boven de assen (blokvorm)
    kapel(c, 1.8, 8.6, 10.1, 0.8, '8b6650', CR135, '2f2c2e');
  },
});

// ── 133 (BAG 0014100010927685, 5,4 m, BAG h 8,99; 1915, gemeentelijk monument; Torenstraat 18-1): donkerbruine baksteen, drie wijde vensters met witte kozijnen en glas-in-loodbovenlicht, brede witte kroonlijst, houten winkelpui (oranjebruin) met zwarte tegels.
//    Kleur gemeten: Mapillary 3041357756076566 (2020-06-26, zon), vak 3324,827,177,98 --zon (geen wb) → #584742. Pui-hout geschat (#9a5a22). GEZIEN: Mapillary 2018 frontaal (293661402369233) en 2020 schuin. ──
const g133 = gevel('0014100010927685', [-248, 511.8], [-242.8, 513.4]);
huis(k, {
  knoop: 'zd133-voor', W: g133.breedte, mat: 'baksteen', col: '584742', eave: 8.0, winCol: WIT, glass: GLAS, puiH: 3.7,
  rows: [{ y0: 4.4, y1: 7.0, cols: [0.9, 2.7, 4.5], w: 1.15, rows: 4, paneO: { colour: WIT, cols: 2, top: { cols: 2, rows: 1 } } }],
  cornice: { y: 8.0, col: WIT, big: 1.6 },
  roof: { y0: 8.5, y1: 8.99, diep: 8, col: '2c2f33', uit: 0.3 },
  pui: (c) => {
    winkelPui(k, c, { h: 3.7, frame: '9a5a22', plint: 0.95, plintCol: '16191b', back: '2a1d15', wins: [{ x: 2.0, w: 3.0, y0: 1.05, y1: 3.3, cols: 3, rows: 2 }], doors: [{ x: 4.4, w: 1.0, col: '9a5a22' }] });
    k.mat('schrijnwerk').block(c.L + 0.01, 3.45, 0, c.R - 0.01, 3.95, WALL + 0.08, '9a5a22'); // houten fries boven de pui
  },
});

// ── 131 (BAG 0014100010920553, 5,1 m, BAG h 8,91; 1870, gemeentelijk monument; OSM: H. de Boer Antiek): bruine baksteen als 133, drie vensters met groenwit gestreepte luifels, dezelfde witte kroonlijst, begane grond met crème fries 'Antiquités', etalage met groenwitte luifel en deur rechts.
//    Kleur: zelfde baksteen als 133, GESCHAT (geen eigen meting; 2020-foto met de pui in schaduw). GEZIEN: Mapillary 2018 (293661402369233) frontaal, 2020 schuin. ──
const g131 = gevel('0014100010920553', [-242.8, 513.4], [-237.9, 514.8]);
huis(k, {
  knoop: 'zd131-voor', W: g131.breedte, mat: 'baksteen', col: '584742', eave: 8.0, winCol: WIT, glass: GLAS, puiH: 3.6,
  rows: [{ y0: 4.7, y1: 7.0, cols: [0.85, 2.55, 4.25], w: 1.05, rows: 4, paneO: { colour: WIT, cols: 2 } }],
  cornice: { y: 8.0, col: WIT, big: 1.6 },
  roof: { y0: 8.5, y1: 8.91, diep: 8, col: '2c2f33', uit: 0.3 },
  pui: (c) => {
    winkelPui(k, c, { h: 3.6, frame: '2f2a26', plint: 0.6, plintCol: '8a8378', back: '2a2420', wins: [{ x: 1.7, w: 2.3, y0: 0.7, y1: 3.0, cols: 2, rows: 2, colour: WIT }], doors: [{ x: 4.2, w: 0.95, col: '2f3a36' }] });
    k.mat('pleister').block(c.L + 0.01, 3.65, 0, c.R - 0.01, 4.35, WALL + 0.07, 'e4dcc2'); // crème fries
    merkBord(k, 'Antiquités', { x: c.s(c.W / 2), y: 4.0, z: WALL + 0.09, w: 3.0, h: 0.5, tekst: 'Antiquités', bord: false, fg: '5a554c', font: 'playfair', frac: 0.7 });
    luifel(k, c.s(0.4), c.s(3.0), 3.3, 3.0, 0.7, ['1f6b55', 'efeee6'], { strook: 0.3 });
    for (const x of [0.85, 2.55, 4.25]) luifel(k, c.s(x - 0.55), c.s(x + 0.55), 7.05, 6.6, 0.35, ['1f6b55', 'efeee6'], { strook: 0.25, val: 0.14 });
  },
});

// ── 129 (BAG 0014100010934662, 5,5 m, BAG h 10,59; 1915): lichte baksteen, twee verdiepingen met wijde vensters in witte kozijnen, witte pui en witte kroonlijst, donker pannendak.
//    Kleur: GESCHAT = buurmeting 125 (#a9887e, Mapillary 799467274334975 2018, telefoon; 129 zelf alleen schuin en overbelicht: vak 106,1613,43,85 gaf #d1b0a8 met 5 % clip). Dit pand was in 2018 een leeg winkelpand (dichtgeplakte ruiten). ──
const g129 = gevel('0014100010934662', [-237.9, 514.8], [-232.6, 516.4]);
huis(k, {
  knoop: 'zd129-voor', W: g129.breedte, mat: 'baksteen', col: 'a9887e', eave: 9.6, winCol: WIT, glass: GLAS, puiH: 3.6,
  rows: [
    { y0: 4.3, y1: 6.5, cols: [1.4, 4.1], w: 1.7, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.2, y1: 9.0, cols: [1.4, 4.1], w: 1.7, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.6, col: WIT, big: 1.2 },
  roof: { y0: 10.0, y1: 10.59, diep: 8, col: '2c2f33', uit: 0.25 },
  pui: (c) => winkelPui(k, c, { h: 3.6, frame: WIT, plint: 0.5, plintCol: 'b9b2a4', back: '2a2824', wins: [{ x: 1.8, w: 2.6, y0: 0.6, y1: 3.2, cols: 2, rows: 1 }, { x: 4.5, w: 1.3, y0: 0.6, y1: 3.2, cols: 1, rows: 1 }] }),
  extra: (c) => { k.mat('pleister').block(c.L + 0.01, 3.65, 0, c.R - 0.01, 4.1, WALL + 0.06, WIT); k.block(c.L, 6.7, 0, c.R, 6.85, WALL + 0.05, WIT); },
});

// ── 127 (BAG 0014100010941712, 5,4 m, BAG h 10,25; 1915; OSM nu Richie Sneakers, 2018 kunstgalerie 'KUNST…'): donkerrode baksteen, drie vensters met donkere kozijnen en donkere strekken, donkergrijze kroonlijst, erboven een zinken dakopbouw met donkere kozijnen; begane grond met crème fries en houten etalage.
//    Kleur gemeten: Mapillary 799467274334975 (2018, telefoon, zon), vak 744,1289,213,27 --zon → #928078 (licht: telefoonbeeld; pand 127 zelf). ──
const g127 = gevel('0014100010941712', [-232.6, 516.4], [-227.4, 518]);
huis(k, {
  knoop: 'zd127-voor', W: g127.breedte, mat: 'baksteen', col: '928078', eave: 7.4, winCol: '2b2d30', glass: GLAS, puiH: 3.7,
  rows: [{ y0: 4.4, y1: 6.5, cols: [0.9, 2.7, 4.5], w: 1.0, rows: 4, paneO: { colour: '2b2d30', cols: 1 } }],
  cornice: { y: 7.4, col: '3b3f45', big: 1.1 },
  pui: (c) => {
    winkelPui(k, c, { h: 3.7, frame: '3a2c26', plint: 0.5, plintCol: '3b3f45', back: '2a211c', wins: [{ x: 2.0, w: 2.7, y0: 0.6, y1: 3.2, cols: 2, rows: 1 }], doors: [{ x: 4.5, w: 0.95, col: '3a2c26' }] });
    k.mat('pleister').block(c.L + 0.01, 3.1, 0, c.R - 0.01, 3.9, WALL + 0.07, 'e6dcbc'); // crème fries van de winkelpui
  },
  extra: (c) => {
    k.mat('dak').block(c.L + 0.3, 7.5, -4.5, c.R - 0.3, 10.25, -0.6, '3b3f45'); // zinken dakopbouw, terug van de gevel
    k.mat('schrijnwerk'); k.block(c.L + 0.6, 8.0, -0.62, c.R - 0.6, 9.9, -0.5, '2b2d30');
    k.mat('glas').add([[c.L + 0.75, 8.15, -0.48], [c.R - 0.75, 8.15, -0.48], [c.R - 0.75, 9.75, -0.48], [c.L + 0.75, 9.75, -0.48]], [[0, 1, 2, 3]], '3d4a52');
  },
});

// ── 125 (BAG 0014100010920552, 5,3 m, BAG h 9,65; 1915; OSM Alida Hairfacts): lichtrode baksteen met drie vensters in witte kozijnen, witte lijst, rood pannendak met dakkapel; begane grond wit geschilderd met zwart raam 'Alida' en glazen deur.
//    Kleur gemeten: Mapillary 799467274334975 (2018, telefoon, zon), vak 1084,1316,43,85 --zon → #a9887e. Commons 31221267 (2013, 'Zuiderdiep 123', nr. 125 aan de linkerrand): bevestigt baksteen en witte pui met nummer 125. ──
const g125 = gevel('0014100010920552', [-227.4, 518], [-222.2, 519]);
huis(k, {
  knoop: 'zd125-voor', W: g125.breedte, mat: 'baksteen', col: 'a9887e', eave: 7.2, winCol: WIT, glass: GLAS, puiH: 3.7,
  rows: [{ y0: 4.4, y1: 6.2, cols: [0.9, 2.65, 4.4], w: 0.95, rows: 3, paneO: { colour: WIT, cols: 2 } }],
  cornice: { y: 7.2, col: WIT, big: 1.1 },
  roof: { y0: 7.6, y1: 9.65, diep: 7, col: 'a5503a', uit: 0.3 },
  pui: (c) => {
    winkelPui(k, c, { h: 3.7, frame: WIT, plint: 0.5, plintCol: 'bfb9ad', back: WIT, wins: [{ x: 1.4, w: 2.2, y0: 0.7, y1: 3.0, cols: 1, rows: 1, glass: '1a1c1e' }, { x: 4.2, w: 1.5, y0: 0.6, y1: 3.0, cols: 2, rows: 1 }], doors: [{ x: 2.95, w: 0.8, col: 'cfd2d2' }] });
    k.mat('pleister').block(c.L + 0.01, 3.1, 0, c.R - 0.01, 3.7, WALL + 0.07, WIT);
    merkBord(k, 'Alida', { x: c.s(1.4), y: 1.85, z: WALL + 0.03, w: 1.5, h: 0.55, tekst: 'Alida', bord: false, fg: 'f2f2ee', font: 'playfair', frac: 0.6 });
  },
  extra: (c) => kapel(c, 2.65, 7.8, 9.3, 0.9, WIT, WIT, 'a5503a'),
});

const delen = [
  { knoop: 'zd135-voor', bag: '0014100010906578', gevel: g135 },
  { knoop: 'zd133-voor', bag: '0014100010927685', gevel: g133 },
  { knoop: 'zd131-voor', bag: '0014100010920553', gevel: g131 },
  { knoop: 'zd129-voor', bag: '0014100010934662', gevel: g129 },
  { knoop: 'zd127-voor', bag: '0014100010941712', gevel: g127 },
  { knoop: 'zd125-voor', bag: '0014100010920552', gevel: g125 },
];
save('gedempte-zuiderdiep-15', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-15.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
