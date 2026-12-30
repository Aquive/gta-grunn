// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Kromme Elleboog, plak 2. Noordwand (gevels kijken naar het zuiden/zuidwesten; links = west): 9, 7, 3-5 (voor- en zuidwestgevel). Zuidwand: 12. Oostgevel van 18 (Dille & Kamille, kijkt naar het oosten).
// Bakken: node scripts/bake/grote-kromme-elleboog-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/grote-kromme-elleboog-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkVerticaal } from './merk.mjs';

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


const gate = (c, y0, y1, x0, x1, col) => k.mat('schrijnwerk').block(c.s(x0), y0, WALL, c.s(x1), y1, WALL + 0.05, col);
const DAKR = '9a4a2c';
/** Dakkapel op een pannendak: wang + dak + raam. */
const kapel = (c, x, y0, y1, w) => {
  k.mat('pleister').block(c.s(x) - w / 2, y0, 0, c.s(x) + w / 2, y1, WALL + 0.1, 'e4e0d6');
  k.pane(c.s(x), y0 + 0.2, y1 - 0.2, w * 0.7, { z: WALL + 0.11, colour: '27302f', glass: GLAS, cols: 2, rows: 2 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.05, y1, 0, c.s(x) + w / 2 + 0.05, y1 + 0.12, WALL + 0.25, DAKR);
};

// ── GKE 12 (BAG 0014100010928119, Bonbonatelier Luca, 1915, h 10,8): smalle donkerbruine baksteen, zwarte steenpui met BONBONS, houten erker met gele lijsten, twee smalle boogramen, gele kantelen.
//    Kleur: Mapillary 271056844773876 (2020-07-08, bewolkt) vak 528,387,41,114 (900-weergave) → #7f6d5b (geschat: bewolkt). Zeer schuin gezien: GESCHAT. ──
const g12 = gevel('0014100010928119', [-262.9, 158.1], [-266.9, 159.4]);
const GEEL12 = 'd8b030';
huis(k, {
  knoop: 'gke12-voor', W: g12.breedte, mat: 'baksteen', col: '7f6d5b', eave: 10.1, winCol: GEEL12, glass: GLAS, puiH: 3.7,
  rows: [{ y0: 7.4, y1: 9.4, cols: [1.1, 3.1], w: 0.8, arch: 0.4, rows: 4, paneO: { colour: GEEL12, arched: 0.4, cols: 1 } }],
  extra: (c) => {
    pui(c, { x0: 0.1, x1: c.W - 0.1, h: 3.5, frame: '1c1a19', glas: '3a3026', stijlen: [2.6], plint: 0.5 });
    erker(c, { x: 2.1, w: 2.4, y0: 4.2, y1: 6.7, uit: 0.6, frame: GEEL12, glas: '2b3438' });
    merkVerticaal(k, 'BONBONS', { x: c.s(3.5), y: 1.0, z: WALL + 0.07, w: 0.35, h: 2.0, tekst: 'BONBONS', bg: '2a2420', fg: 'd9b86a', font: 'archivo', frac: 0.8 });
    k.mat('natuursteen').block(c.L, 10.1, 0, c.R, 10.77, WALL + 0.12, GEEL12);
    for (const x of [0.6, 1.6, 2.6, 3.6]) k.block(c.s(x) - 0.2, 10.77, 0, c.s(x) + 0.2, 11.0, WALL + 0.12, GEEL12); // kantelen
  },
});

// ── GKE 3 en 5 (BAG 0014100010921033, 1904, h 11,5): rode baksteen met ochre banden, boogramen, ochre houten pui (Paruccies). Voorgevel 5,8 m (zuid) en zuidwestgevel 4,4 m.
//    Kleur: Commons 'monumentaal pand aan de GKE 7' (2015-03-22, zon) vak 628,200,40,200 (900-weergave) --zon → #6e514a (gemeten, zonfoto, geen wb). ──
const g35 = gevel('0014100010921033', [-268.3, 149.1], [-262.9, 146.9]);
const g35w = gevel('0014100010921033', [-273.8, 146], [-270.4, 148.8]);
const ROOD35 = '6e514a', OCH35 = 'c58a3a';
const rij35 = (cols) => [
  { y0: 4.5, y1: 7.0, cols, w: 1.25, arch: 0.5, rows: 4, paneO: { colour: 'c9a14a', arched: 0.5, cols: 2 } },
  { y0: 7.8, y1: 10.0, cols, w: 1.1, arch: 0.4, rows: 4, paneO: { colour: 'c9a14a', arched: 0.4, cols: 2 } },
];
const pui35 = (c) => {
  pui(c, { x0: 0.0, x1: c.W, h: 3.7, frame: OCH35, glas: '2f2a26', stijlen: [c.W / 2], plint: 0.8 });
  k.mat('natuursteen').block(c.L - 0.03, 3.7, 0, c.R + 0.03, 4.1, WALL + 0.12, '6a3a30');
  for (const y of [7.2, 10.2]) k.block(c.L - 0.01, y, 0, c.R + 0.01, y + 0.18, WALL + 0.05, OCH35);
};
huis(k, {
  knoop: 'gke35-voor', W: g35.breedte, mat: 'baksteen', col: ROOD35, eave: 10.6, winCol: 'c9a14a', glass: GLAS, puiH: 3.9,
  rows: rij35([1.5, 4.3]), roof: { y0: 10.7, y1: 11.5, diep: 6, col: '3f4650', uit: 0.3 }, extra: pui35,
});
huis(k, {
  knoop: 'gke35-zw', W: g35w.breedte, mat: 'baksteen', col: ROOD35, eave: 10.6, winCol: 'c9a14a', glass: GLAS, puiH: 3.9,
  rows: rij35([1.2, 3.3]), roof: { y0: 10.7, y1: 11.5, diep: 6, col: '3f4650', uit: 0.3 }, extra: pui35,
});

// ── GKE 7 (BAG 0014100010921035, gem. monument GM0014102134, 1650, h 7,7): crèmegrijs gestuct met voegen als natuursteen, groene deuren links, drie traveeën sprossenramen, pannendak met dakkapel.
//    Kleur: Commons 'monumentaal pand aan de GKE 7' (2015-03-22, zon) vak 303,430,20,150 (900-weergave) --zon → #c2c1b6 (gemeten, zonfoto). Frontale foto: horizontaal 86 px/m (BAG 5,0 m), verticaal uit eave/nok geschaald. ──
const g7 = gevel('0014100010921035', [-277.5, 142.6], [-273.8, 146]);
const GRN = '1f3a2e';
huis(k, {
  knoop: 'gke7-voor', W: g7.breedte, mat: 'pleister', col: 'c2c1b6', eave: 6.3, winCol: 'e9e6dc', glass: GLAS, puiH: 0,
  rows: [
    { y0: 0.9, y1: 3.2, cols: [2.2, 4.0], w: 1.15, rows: 4, paneO: { colour: GRN, cols: 2 } },
    { y0: 3.9, y1: 5.8, cols: [0.9, 2.3, 4.0], w: 1.0, rows: 4, paneO: { colour: GRN, cols: 2 } },
  ],
  roof: { y0: 6.4, y1: 7.74, diep: 5, col: DAKR, uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(0.2), 0, WALL, c.s(1.55), 2.9, WALL + 0.07, GRN);
    k.block(c.s(0.25), 0.0, WALL + 0.07, c.s(1.5), 2.6, WALL + 0.11, '1a3328');
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.35, WALL + 0.05, '3a3d3c'); // plint
    k.block(c.L - 0.03, 6.3, 0, c.R + 0.03, 6.5, WALL + 0.14, '2a2d2d'); // goot
    kapel(c, 3.1, 6.5, 7.6, 1.3);
  },
});

// ── GKE 9 (BAG 0014100010928124, 1880, h 8,0): lage rode baksteen met witte kozijnen en pannendak met dakkapel; links van GKE 7.
//    Kleur: Commons GKE 7 (zon), vak linkerbuur 5,560,25,150 (900-weergave) --zon → #64534c (gemeten). Alleen aan de fotorand gezien: indeling GESCHAT. ──
const g9 = gevel('0014100010928124', [-281, 139.7], [-277.6, 142.6]);
huis(k, {
  knoop: 'gke9-voor', W: g9.breedte, mat: 'baksteen', col: '64534c', eave: 6.4, winCol: 'e9e6dc', glass: GLAS, puiH: 0,
  rows: [
    { y0: 0.8, y1: 3.0, cols: [1.0, 3.3], w: 0.95, rows: 4, paneO: { colour: 'e9e6dc', cols: 2 } },
    { y0: 3.7, y1: 5.6, cols: [1.0, 3.3], w: 0.95, rows: 4, paneO: { colour: 'e9e6dc', cols: 2 } },
  ],
  roof: { y0: 6.5, y1: 7.99, diep: 5, col: DAKR, uit: 0.3 },
  extra: (c) => { kapel(c, 2.15, 6.6, 7.7, 1.2); k.mat('natuursteen').block(c.L - 0.03, 6.4, 0, c.R + 0.03, 6.55, WALL + 0.12, 'bdb6a6'); },
});

// ── GKE 18, 18a (BAG 0014100010913995, Dille & Kamille, 1890, h 7,2): oostgevel aan het eind van de straat, rode baksteen, twee lagen boogramen, crème kroonlijst, mansarde met dakkapel, twee zwart-wit gestreepte schermen boven de winkelpui.
//    Kleur: Mapillary 520217915641360 (2020-07-08, bewolkt) vak 497,214,14,56 (900-weergave) → #9a6956 (geschat: bewolkt). Pose ±20°: assen geschat. ──
const g18 = gevel('0014100010913995', [-277.3, 154.3], [-284.6, 143.9]);
huis(k, {
  knoop: 'gke18-voor', W: g18.breedte, mat: 'baksteen', col: '9a6956', eave: 6.6, winCol: 'e9e6dc', glass: GLAS, puiH: 3.3,
  rows: [
    { y0: 3.6, y1: 5.6, cols: [1.7, 4.9, 8.0, 11.0], w: 1.1, arch: 0.45, rows: 4, paneO: { colour: 'e9e6dc', arched: 0.45, cols: 2 } },
  ],
  cornice: { y: 6.6, col: 'e4dccb', big: 0.9 },
  roof: { y0: 6.8, y1: 8.2, diep: 7, col: '3f4650', uit: 0.3 },
  extra: (c) => {
    pui(c, { x0: 0.2, x1: c.W - 0.2, h: 3.0, frame: '2a2724', glas: '4a4034', stijlen: [3.2, 6.2, 9.2], plint: 0.6 });
    for (const [a, b] of [[1.4, 5.6], [6.4, 10.8]]) { // gestreepte schermen
      const n = 7, dw = (b - a) / n;
      for (let i = 0; i < n; i++) scherm(c, a + i * dw, a + (i + 1) * dw, 3.5, 2.95, 0.9, i % 2 ? 'efece4' : '1a1a1a');
    }
    k.mat('dak').block(c.s(4.5), 6.8, 0, c.s(6.6), 8.2, WALL + 0.12, '3f4650');
    k.pane(c.s(5.55), 7.0, 7.9, 1.2, { z: WALL + 0.13, colour: 'e9e6dc', glass: GLAS, cols: 2, rows: 2 });
    merkBord(k, 'Dille & Kamille', { x: c.s(3.6), y: 3.05, z: WALL + 0.9, w: 2.2, h: 0.2, tekst: 'DILLE & KAMILLE', bord: false, fg: 'f0f0ec', font: 'archivo', frac: 0.8 });
  },
});

const delen = [
  { knoop: 'gke12-voor', bag: '0014100010928119', gevel: g12 },
  { knoop: 'gke35-voor', bag: '0014100010921033', gevel: g35 },
  { knoop: 'gke35-zw', bag: '0014100010921033', gevel: g35w },
  { knoop: 'gke7-voor', bag: '0014100010921035', gevel: g7 },
  { knoop: 'gke9-voor', bag: '0014100010928124', gevel: g9 },
  { knoop: 'gke18-voor', bag: '0014100010913995', gevel: g18 },
];
save('grote-kromme-elleboog-2', k, delen, { bron: 'docs/panden/grote-kromme-elleboog-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
