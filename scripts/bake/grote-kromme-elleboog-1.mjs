// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Kromme Elleboog, plak 1. Noordwand (gevels kijken naar het zuiden; links = west): GKE 3a, 1 (Warhammer), Oude Kijk in 't Jatstraat 2 (hoek, ook oostgevel).
// Zuidwand (gevels kijken naar het noorden; links = oost): 4 (hoekblok Brandfield, ook oostgevel), 6 (Soestdijk), 8-10 (leisteen).
// Bakken: node scripts/bake/grote-kromme-elleboog-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/grote-kromme-elleboog-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const GLAS = '1d2328', WIT = 'eeeae0';

/** Winkelpui: donker kozijn met één groot glasvlak per vak (verdeeld door stijlen), optioneel deur. x0/x1 in modelmaten vanaf links (0..W). */
const pui = (c, { x0, x1, h, frame, glas = '2a3438', stijlen = [], deur = null, plint = 0.35, band = null }) => {
  k.mat('schrijnwerk').block(c.s(x0), 0, WALL, c.s(x1), h, WALL + 0.06, frame);
  const g0 = c.s(x0) + 0.12, g1 = c.s(x1) - 0.12;
  k.mat('glas').add([[g0, plint + 0.12, WALL + 0.07], [g1, plint + 0.12, WALL + 0.07], [g1, h - 0.12, WALL + 0.07], [g0, h - 0.12, WALL + 0.07]], [[0, 1, 2, 3]], glas);
  for (const x of stijlen) k.mat('schrijnwerk').block(c.s(x) - 0.05, plint + 0.12, WALL + 0.06, c.s(x) + 0.05, h - 0.12, WALL + 0.1, frame);
  if (deur) {
    k.mat('schrijnwerk').block(c.s(deur.x) - deur.w / 2, 0, WALL + 0.06, c.s(deur.x) + deur.w / 2, deur.h ?? h - 0.3, WALL + 0.11, deur.col ?? frame);
  }
  if (band) k.mat('pleister').block(c.s(x0) - 0.03, h, 0, c.s(x1) + 0.03, h + band.h, WALL + (band.uit ?? 0.1), band.col);
};

/** Zonnescherm: schuin vlak (voorkant lager) met zijwangen, kleur col. */
const scherm = (c, x0, x1, yTop, yVoor, uit, col) => {
  const a = c.s(x0), b = c.s(x1);
  k.mat('schrijnwerk').add([[a, yTop, WALL], [b, yTop, WALL], [b, yVoor, WALL + uit], [a, yVoor, WALL + uit]], [[0, 1, 2, 3]], col, {});
  k.add([[a, yTop, WALL], [a, yVoor, WALL + uit], [a, yVoor - 0.01, WALL]], [[0, 1, 2]], col);
  k.add([[b, yTop, WALL], [b, yVoor - 0.01, WALL], [b, yVoor, WALL + uit]], [[0, 1, 2]], col);
  k.add([[a, yVoor, WALL + uit], [b, yVoor, WALL + uit], [b, yVoor - 0.28, WALL + uit], [a, yVoor - 0.28, WALL + uit]], [[0, 1, 2, 3]], col);
};

/** Erker: doos die dieper naar buiten steekt, met glasvoorkant en driedelig glas. */
const erker = (c, { x, w, y0, y1, uit = 0.5, frame = WIT, glas = '2b3438', dik = 0.08 }) => {
  const a = c.s(x) - w / 2, b = c.s(x) + w / 2, z1 = WALL + uit;
  k.mat('schrijnwerk').block(a, y0, WALL, b, y0 + dik, z1, frame); // vloer
  k.block(a, y1 - dik, WALL, b, y1, z1, frame); // dak
  k.block(a, y0 + dik, z1 - dik, a + dik, y1 - dik, z1, frame); k.block(b - dik, y0 + dik, z1 - dik, b, y1 - dik, z1, frame);
  k.block(a, y0 + dik, WALL, a + 0.04, y1 - dik, z1, frame); k.block(b - 0.04, y0 + dik, WALL, b, y1 - dik, z1, frame); // zijwangen
  k.mat('glas').add([[a + dik, y0 + dik, z1 - 0.02], [b - dik, y0 + dik, z1 - 0.02], [b - dik, y1 - dik, z1 - 0.02], [a + dik, y1 - dik, z1 - 0.02]], [[0, 1, 2, 3]], glas);
  for (let i = 1; i < 3; i++) { const xx = a + (w * i) / 3; k.mat('schrijnwerk').block(xx - 0.025, y0 + dik, z1 - 0.04, xx + 0.025, y1 - dik, z1 + 0.01, frame); }
  k.block(a + dik, (y0 + y1) / 2 - 0.02, z1 - 0.04, b - dik, (y0 + y1) / 2 + 0.02, z1 + 0.01, frame);
};

// ── Oude Kijk in 't Jatstraat 2, hoek (BAG 0014100010953832, 1915, BAG h 14,5): crème/zandkleurig gestuct, vier lagen, ochre-houten pui met turkoois zonnescherm. Zuidgevel 10,8 m (GKE-zijde) en oostgevel 6,2 m (OKJ-zijde).
//    Kleur: Mapillary 475914453466594 (2020-07-08, bewolkt) vak 1655,95,60,60 → #baa587 (geschat: bewolkt). Schuin gezien (±65°): assen en hoogtes GESCHAT (±0,4 m). ──
const gOkjZuid = gevel('0014100010953832', [-251.6, 142.7], [-241.5, 138.8]);
const gOkjOost = gevel('0014100010953832', [-240.1, 137.2], [-242.8, 131.6]);
const CREME = 'baa587', GROENPUI = '24362c', TURK = '1a9a8a', OCHER = 'c9a14a';
const okjRijen = (cols, w) => [
  { y0: 4.6, y1: 7.1, cols, w, rows: 4, paneO: { colour: WIT, cols: 2 } },
  { y0: 7.8, y1: 10.2, cols, w, rows: 4, paneO: { colour: WIT, cols: 2 } },
  { y0: 10.9, y1: 12.8, cols, w: w * 0.92, rows: 3, paneO: { colour: WIT, cols: 2 } },
];
huis(k, {
  knoop: 'okj2-zuid', W: gOkjZuid.breedte, mat: 'pleister', col: CREME, eave: 13.2, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: okjRijen([1.9, 5.4, 8.9], 1.25),
  cornice: { y: 13.2, col: 'd2c8b0', big: 1.3 },
  roof: { y0: 13.4, y1: 14.5, diep: 6, col: '4a4f58', uit: 0.35 },
  extra: (c) => {
    pui(c, { x0: 0.25, x1: c.W - 0.25, h: 3.4, frame: GROENPUI, glas: '3a4540', stijlen: [2.9, 5.6, 8.2], deur: { x: 9.7, w: 0.95, h: 2.6, col: GROENPUI }, plint: 0.5, band: { h: 0.4, col: 'd2c8b0', uit: 0.12 } });
    scherm(c, 0.4, c.W - 0.5, 3.75, 3.1, 1.2, TURK);
    k.mat('natuursteen').block(c.L - 0.03, 3.9, 0, c.R + 0.03, 4.1, WALL + 0.1, 'd2c8b0'); // band boven pui
  },
});
huis(k, {
  knoop: 'okj2-oost', W: gOkjOost.breedte, mat: 'pleister', col: CREME, eave: 13.2, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: okjRijen([1.5, 4.7], 1.25),
  cornice: { y: 13.2, col: 'd2c8b0', big: 1.3 },
  roof: { y0: 13.4, y1: 14.5, diep: 6, col: '4a4f58', uit: 0.35 },
  extra: (c) => {
    pui(c, { x0: 0.25, x1: c.W - 0.25, h: 3.4, frame: OCHER, glas: '3a4540', stijlen: [2.1, 4.1], plint: 0.6, band: { h: 0.4, col: 'd2c8b0', uit: 0.12 } });
    k.mat('natuursteen').block(c.L - 0.03, 3.9, 0, c.R + 0.03, 4.1, WALL + 0.1, 'd2c8b0');
  },
});

// ── Grote Kromme Elleboog 4, 4a, 4b (BAG 0014100010944633, hoekblok Soestdijk/Brandfield, BAG h 10,8, bouwjaar 1650 (BAG) maar wederopbouw-baksteen): donkerbruine baksteen, noordgevel 5,4 m met twee witte erkers, oostgevel 12,2 m aan de OKJ met witte kolommen en BRANDFIELD-pui.
//    Kleur: Mapillary 199332772029875 (2020-07-08, bewolkt) vak 1805,... → #725749 (geschat: bewolkt). Schuin gezien. ──
const gGke4 = gevel('0014100010944633', [-242.1, 151.2], [-247.2, 152.9]);
const gGke4Oost = gevel('0014100010944633', [-236.9, 162.2], [-242.1, 151.2]);
const BR4 = '725749', GROEN = '1f4a3a';
huis(k, {
  knoop: 'gke4-voor', W: gGke4.breedte, mat: 'baksteen', col: BR4, eave: 10.3, winCol: WIT, glass: GLAS, puiH: 3.8,
  rows: [
    { y0: 4.3, y1: 6.5, cols: [4.55], w: 0.85, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.4, y1: 9.6, cols: [4.55], w: 0.85, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 10.4, y1: 10.8, diep: 6, col: '55524f', uit: 0.2 },
  extra: (c) => {
    erker(c, { x: 1.95, w: 2.6, y0: 4.0, y1: 6.7, uit: 0.55 });
    erker(c, { x: 1.95, w: 2.6, y0: 7.1, y1: 9.8, uit: 0.55 });
    pui(c, { x0: 0.25, x1: c.W - 0.25, h: 3.3, frame: '15251d', glas: '3b3a2e', stijlen: [2.7], plint: 0.5 });
    scherm(c, 0.3, c.W - 0.3, 3.7, 3.05, 1.0, GROEN);
    k.mat('natuursteen').block(c.L - 0.03, 10.3, 0, c.R + 0.03, 10.45, WALL + 0.1, 'b9b2a4');
  },
});
huis(k, {
  knoop: 'gke4-oost', W: gGke4Oost.breedte, mat: 'baksteen', col: BR4, eave: 10.3, winCol: WIT, glass: GLAS, puiH: 3.8,
  rows: [
    { y0: 4.5, y1: 6.6, cols: [1.9, 4.8, 8.4, 10.9], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.5, y1: 9.6, cols: [1.9, 4.8, 8.4, 10.9], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 10.4, y1: 10.8, diep: 6, col: '55524f', uit: 0.2 },
  extra: (c) => {
    // witte betonrand en ronde kolommen boven de glazen winkelpui; BRANDFIELD-opschrift
    k.mat('natuursteen').block(c.L - 0.03, 3.65, 0, c.R + 0.03, 4.15, WALL + 0.55, 'e9e6e0');
    pui(c, { x0: 0.3, x1: c.W - 0.3, h: 3.4, frame: '3c3a38', glas: '34383a', stijlen: [3.0, 6.0, 9.0], plint: 0.5 });
    for (const x of [0.2, 4.0, 8.2, 11.8]) k.mat('natuursteen').turned(c.s(x), 0, WALL + 0.55, [[0, 0.16], [3.65, 0.16]], 'e9e6e0');
    merkBord(k, 'BRANDFIELD', { x: c.s(5.2), y: 3.72, z: WALL + 0.56, w: 3.2, h: 0.38, tekst: 'BRANDFIELD', bord: false, fg: '2a2a2a', font: 'archivo', frac: 0.85 });
  },
});

// ── Grote Kromme Elleboog 6 (BAG 0014100010907046, Dinercafé Soestdijk; 1903 neo-renaissance, rm 485607, drie raamtraveeën, gele verblendsteen, gevelkajuit): frontale Commons-foto 2010 (122 px/m).
//    Kleur: Commons 'Groningen Grote Kromme Elleboog 6.JPG' (2010-10-01, CC BY-SA 3.0 nl), vak 751,984,39,261 → #e0bf8f (22 % overbelicht: ondergrens) → #d2b27c / natuursteen #ecdcb4: GESCHAT. ──
const gGke6 = gevel('0014100010907046', [-247.2, 152.9], [-253, 154.5]);
const GEEL = 'd2b27c', STEEN = 'ecdcb4';
huis(k, {
  knoop: 'gke6-voor', W: gGke6.breedte, mat: 'baksteen', col: GEEL, eave: 10.2, winCol: '27302f', glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.15, y1: 6.7, cols: [1.0, 3.0, 5.0], w: 1.2, rows: 4, paneO: { colour: '27302f', cols: 2 }, sill: false },
    { y0: 7.05, y1: 8.45, cols: [1.0, 3.0, 5.0], w: 1.0, rows: 3, paneO: { colour: '27302f', cols: 2 }, sill: false },
  ],
  roof: { y0: 10.3, y1: 11.3, diep: 5, col: '3f4650', uit: 0.3 },
  extra: (c) => {
    // stenen omlijstingen met frontons (1e etage), omlijstingen 2e etage, fries en kroonlijst
    for (const x of [1.0, 3.0, 5.0]) {
      k.mat('natuursteen');
      k.block(c.s(x) - 0.82, 3.95, WALL, c.s(x) - 0.62, 7.0, WALL + 0.06, STEEN); k.block(c.s(x) + 0.62, 3.95, WALL, c.s(x) + 0.82, 7.0, WALL + 0.06, STEEN);
      k.block(c.s(x) - 0.82, 6.7, WALL, c.s(x) + 0.82, 6.95, WALL + 0.09, STEEN); k.block(c.s(x) - 0.45, 6.95, WALL, c.s(x) + 0.45, 7.2, WALL + 0.07, STEEN); // fronton
      k.block(c.s(x) - 0.78, 6.8, WALL, c.s(x) - 0.55, 8.7, WALL + 0.05, STEEN); k.block(c.s(x) + 0.55, 6.8, WALL, c.s(x) + 0.78, 8.7, WALL + 0.05, STEEN);
      k.block(c.s(x) - 0.78, 8.45, WALL, c.s(x) + 0.78, 8.75, WALL + 0.06, STEEN);
    }
    k.mat('natuursteen').block(c.L + 0.0, 8.95, WALL, c.L + 0.2, 10.2, WALL + 0.06, STEEN); k.block(c.R - 0.2, 8.95, WALL, c.R, 10.2, WALL + 0.06, STEEN); // hoekbanden
    k.block(c.L - 0.05, 9.0, WALL, c.R + 0.05, 9.9, WALL + 0.05, STEEN); // fries (rijk beeldhouwwerk, vlak)
    k.block(c.L - 0.12, 9.9, 0, c.R + 0.12, 10.2, WALL + 0.3, STEEN); // kroonlijst
    // kajuit/dakkapel met fronton, midden
    k.mat('natuursteen').block(c.s(2.15), 10.2, 0, c.s(3.85), 11.75, WALL + 0.08, STEEN);
    k.block(c.s(2.0), 11.5, 0, c.s(4.0), 11.76, WALL + 0.12, STEEN);
    k.pane(c.s(3.0), 10.5, 11.4, 0.95, { z: WALL + 0.0, colour: '27302f', glass: GLAS, cols: 2, rows: 3 });
    // pui: donkergroen met goudkleurige kolommen, groen zonnescherm met opschrift
    pui(c, { x0: 0.12, x1: c.W - 0.12, h: 3.5, frame: '1f3a2c', glas: '2f2a22', stijlen: [1.85, 3.0, 4.15], plint: 0.7 });
    scherm(c, 0.05, c.W - 0.05, 3.85, 3.2, 1.05, '1f4a3a');
    merkBord(k, 'Soestdijk', { x: c.s(3.0), y: 3.25, z: WALL + 1.06, w: 3.8, h: 0.24, tekst: 'DINERCAFE SOESTDIJK', bord: false, fg: 'c9a14a', font: 'alfaslab', frac: 0.8 });
  },
});

// ── Grote Kromme Elleboog 1 (BAG 0014100010932606, Warhammer; 1915, BAG h 12,0): lichtgele gestucte gevel met witte kozijnen, drie lagen paarsgewijs gegroepeerde ramen, witte kroonlijst, hoge witte winkelpui met WARHAMMER-etsing, zwarte vlaggen.
//    Kleur: Mapillary 480336036730712 (2020-07-08, bewolkt) vak 1672,112,45,224 → #c7af7f (geschat: bewolkt). Schuin gezien (±60°); assen geschat. ──
const gGke1 = gevel('0014100010932606', [-259, 145.3], [-253.2, 142.7]);
const GEEL1 = 'c7af7f';
huis(k, {
  knoop: 'gke1-voor', W: gGke1.breedte, mat: 'pleister', col: GEEL1, eave: 11.2, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.5, y1: 6.9, cols: [1.6, 4.7], w: 1.5, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.5, y1: 9.7, cols: [1.6, 4.7], w: 1.5, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.0, y1: 11.0, cols: [1.6, 4.7], w: 1.4, rows: 2, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 11.2, col: 'f2efe6', big: 1.2 },
  roof: { y0: 11.4, y1: 11.96, diep: 6, col: '4a4f58', uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.0, 0, WALL, c.s(0.35), 3.9, WALL + 0.1, WIT); k.block(c.R - 0.35, 0, WALL, c.R, 3.9, WALL + 0.1, WIT); // witte pilasters
    pui(c, { x0: 0.35, x1: c.W - 0.35, h: 3.5, frame: WIT, glas: '38403f', stijlen: [2.2, 4.3], deur: { x: 5.4, w: 0.9, h: 2.5, col: WIT }, plint: 0.55, band: { h: 0.3, col: WIT, uit: 0.12 } });
    k.mat('natuursteen').block(c.L - 0.03, 3.8, 0, c.R + 0.03, 4.1, WALL + 0.16, 'f2efe6');
    merkBord(k, 'Warhammer', { x: c.s(2.9), y: 2.2, z: WALL + 0.075, w: 2.2, h: 0.32, tekst: 'WARHAMMER', bord: false, fg: 'f0f0ec', font: 'alfaslab', frac: 0.85 });
    merkUithang(k, 'Warhammer', { x: c.s(0.5), y: 4.4, z: WALL, w: 1.0, h: 1.3, d: 0.05, uit: 0.1, tekst: 'W', bg: '111111', fg: 'f0f0ec', font: 'archivoBlack', frac: 0.5 });
  },
});

// ── Grote Kromme Elleboog 3a (BAG 0014100010907048, 1870, BAG h 9,3): smalle donkergrijze gestucte gevel, drie lagen paarsgewijs gegroepeerde ramen, donkerbruine kroonlijst, zwart zonnescherm (The Proof) boven een donkere pui, mansarde met dakkapel.
//    Kleur: Mapillary 271056844773876 (2020-07-08, bewolkt) vak 1984,137,46,228 → #766f66 (geschat: bewolkt). Zeer schuin gezien (±75°): alles GESCHAT. ──
const gGke3a = gevel('0014100010907048', [-262.9, 146.9], [-259, 145.3]);
huis(k, {
  knoop: 'gke3a-voor', W: gGke3a.breedte, mat: 'pleister', col: '766f66', eave: 8.4, winCol: 'e4e0d6', glass: GLAS, puiH: 3.6,
  rows: [
    { y0: 4.2, y1: 6.1, cols: [1.1, 3.0], w: 0.95, rows: 3, paneO: { colour: 'e4e0d6', cols: 2 } },
    { y0: 6.7, y1: 8.0, cols: [1.1, 3.0], w: 0.95, rows: 3, paneO: { colour: 'e4e0d6', cols: 2 } },
  ],
  cornice: { y: 8.4, col: '4b3a33', big: 1.1 },
  roof: { y0: 8.6, y1: 9.32, diep: 5, col: '3f4650', uit: 0.3 },
  extra: (c) => {
    pui(c, { x0: 0.15, x1: c.W - 0.15, h: 3.3, frame: '20201f', glas: '2a2f31', stijlen: [2.1], plint: 0.5 });
    scherm(c, 0.0, c.W, 3.75, 3.1, 1.1, '17171a');
    merkBord(k, 'The Proof', { x: c.s(2.1), y: 3.28, z: WALL + 1.11, w: 2.6, h: 0.22, tekst: 'THE PROOF', bord: false, fg: 'f0f0ec', font: 'archivo', frac: 0.85 });
    k.mat('dak').block(c.s(1.4), 8.6, 0, c.s(2.8), 9.5, WALL + 0.12, '3f4650'); // dakkapel
    k.pane(c.s(2.1), 8.75, 9.3, 0.7, { z: WALL + 0.13, colour: 'e4e0d6', glass: GLAS });
  },
});

// ── Grote Kromme Elleboog 8, 8a-8f, 10a, 10b (BAG 0014100010928121, 2002, BAG h 13,1): nieuwbouw met grijze leisteenbekleding, vier lagen, grote bruin omlijste glaspuien met balkonhekjes, winkelpui met uithangbord Leuk & Lekker.
//    Kleur: Mapillary 271056844773876 (2020-07-08, bewolkt) vak 91,273,114,182 (900-weergave) → #8e958c (geschat: bewolkt). Schuin gezien (±70°); assen geschat. ──
const gGke8 = gevel('0014100010928121', [-253, 154.5], [-262.9, 158.1]);
const LEI = '8e958c', BRUIN = '4a3a34', TEAL = '3c6560';
huis(k, {
  knoop: 'gke8-voor', W: gGke8.breedte, mat: 'pleister', col: LEI, eave: 12.9, winCol: BRUIN, glass: TEAL, puiH: 3.9,
  rows: [
    { y0: 4.3, y1: 7.0, cols: [1.85, 5.25, 8.65], w: 2.6, rows: 3, paneO: { colour: BRUIN, cols: 3, frame: 0.08 }, sill: false },
    { y0: 7.6, y1: 10.2, cols: [1.85, 5.25, 8.65], w: 2.6, rows: 3, paneO: { colour: BRUIN, cols: 3, frame: 0.08 }, sill: false },
    { y0: 10.7, y1: 12.6, cols: [1.85, 5.25, 8.65], w: 2.6, rows: 3, paneO: { colour: BRUIN, cols: 3, frame: 0.08 }, sill: false },
  ],
  extra: (c) => {
    for (const x of [1.85, 5.25, 8.65]) { // balkonhekjes voor de portieken van de eerste etage
      k.mat('ijzer').block(c.s(x) - 1.0, 4.3, WALL + 0.1, c.s(x) + 1.0, 4.35, WALL + 0.22, '2a2a2a');
      for (let i = 0; i <= 8; i++) k.block(c.s(x) - 1.0 + i * 0.25 - 0.01, 4.3, WALL + 0.2, c.s(x) - 1.0 + i * 0.25 + 0.01, 5.3, WALL + 0.22, '2a2a2a');
    }
    k.mat('natuursteen').block(c.L - 0.03, 12.9, 0, c.R + 0.03, 13.1, WALL + 0.15, 'a9aaa2'); // dakrand
    pui(c, { x0: 0.2, x1: c.W - 0.2, h: 3.5, frame: BRUIN, glas: '2f4a47', stijlen: [2.6, 5.2, 7.8], deur: { x: 8.9, w: 1.1, h: 2.6, col: BRUIN }, plint: 0.5 });
    merkUithang(k, 'Leuk & Lekker', { x: c.s(2.6), y: 3.05, z: WALL, w: 1.1, h: 0.62, d: 0.08, uit: 0.1, tekst: 'Leuk\n& Lekker', bg: 'f2d640', fg: '1a1a1a', font: 'archivoBlack', frac: 0.7 });
  },
});

const delen = [
  { knoop: 'okj2-zuid', bag: '0014100010953832', gevel: gOkjZuid },
  { knoop: 'okj2-oost', bag: '0014100010953832', gevel: gOkjOost },
  { knoop: 'gke4-voor', bag: '0014100010944633', gevel: gGke4 },
  { knoop: 'gke4-oost', bag: '0014100010944633', gevel: gGke4Oost },
  { knoop: 'gke6-voor', bag: '0014100010907046', gevel: gGke6 },
  { knoop: 'gke1-voor', bag: '0014100010932606', gevel: gGke1 },
  { knoop: 'gke3a-voor', bag: '0014100010907048', gevel: gGke3a },
  { knoop: 'gke8-voor', bag: '0014100010928121', gevel: gGke8 },
];
save('grote-kromme-elleboog-1', k, delen, { bron: 'docs/panden/grote-kromme-elleboog-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
