// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 6: zuidwand (even) bij de Herestraat: 28, 30-2, 30 (hoekpand 1960, Dagblad van het Noorden), plus het Albert Heijn-blok (nr. 12 en de baksteentoren).
// Herestraat 89 (BAG 0014100010941736) stond al in herestraat-3 en is overgeslagen.
// Bakken: node scripts/bake/gedempte-zuiderdiep-6.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gedempte-zuiderdiep-6.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten. Zuidwand: links = oost.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkVerticaal } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const WIT = 'f2f2f2', GLAS = '1d2328';

// ── ZD 28 (BAG 0014100010920573, 6,50 m, BAG h 10,34; 1890; Nice Mood / 'Girley fashion'): witte winkelpui met luifel en rood-bruine deuren, crème stuc met twee assen, kroonlijst, dakkapel met tegeldak.
//    Kleur gemeten: Mapillary 200201715271165 (2020-06-24 12:45, zonnig, noordgevel in de schaduw), vak 1155,500,36,58 --schaduw --wb 1682,40,12,200 (wit kozijn van de buur, zelfde schaduw) → #c3b6a7. Pui wit: foto geklipt (#fff3d1) → geschat #f2eee2.
//    Schuin/grazend gezien (46°): assen en hoogtes uit de verhoudingen op de BAG-breedte; dakkapel en nokhoogte uit de BAG. ──
const g28 = gevel('0014100010920573', [182.3, 472.9], [176.3, 475.4]);
huis(k, {
  knoop: 'zd28-voor', W: g28.breedte, mat: 'pleister', col: '978878', eave: 8.7, winCol: WIT, glass: GLAS, puiH: 3.7,
  rows: [
    { y0: 4.25, y1: 6.6, cols: [1.8, 4.7], w: 1.25, rows: 4, paneO: { colour: WIT } },
    { y0: 7.05, y1: 8.4, cols: [1.8, 4.7], w: 1.15, rows: 3, paneO: { colour: WIT } },
  ],
  cornice: { y: 8.7, col: 'e6dfd0', big: 1.2 },
  roof: { y0: 8.8, y1: 10.34, diep: 9, col: '828880', uit: 0.25 },
  pui: (c) => {
    k.mat('pleister').block(c.L, 0, 0, c.L + 0.55, 3.7, WALL + 0.08, 'f2eee2'); k.block(c.R - 0.55, 0, 0, c.R, 3.7, WALL + 0.08, 'f2eee2');
    k.block(c.L, 3.35, 0, c.R, 3.7, WALL + 0.12, 'f2eee2'); // fascia onder de luifel
    k.mat('schrijnwerk').block(c.L + 0.55, 0, 0.02, c.R - 0.55, 0.25, WALL, '5a3a2e');
    k.pane(c.s(3.25), 0.3, 3.3, 4.8, { z: WALL - 0.04, colour: '5a2a24', glass: GLAS, cols: 4, rows: 2, frame: 0.07, depth: 0.07 });
    k.mat('natuursteen').block(c.L + 0.4, 3.7, 0, c.R - 0.4, 3.85, WALL + 0.7, 'ded8c8'); // luifel
  },
  extra: (c) => {
    // dakkapel met tegeldak
    k.mat('pleister').block(c.s(3.25) - 1.1, 8.8, -1.2, c.s(3.25) + 1.1, 10.1, WALL + 0.1, '978878');
    k.pane(c.s(3.25), 8.95, 9.95, 1.1, { z: WALL + 0.11, colour: WIT, glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
    k.mat('dak').block(c.s(3.25) - 1.3, 10.1, -1.3, c.s(3.25) + 1.3, 10.3, WALL + 0.25, '828880');
    // neonbord 'GIRLEY fashion' (foto): verticaal blauw + horizontaal rood, geschat qua kleur
    merkVerticaal(k, 'GIRLEY', { x: c.s(0.12) - 0.0, y: 4.9, z: WALL + 0.02, w: 0.4, h: 2.0, fg: 'c8e060', bg: '1a2a5a', font: 'archivoBlack' });
    merkBord(k, 'fashion', { x: c.s(0.12), y: 4.2, z: WALL + 0.12, w: 1.1, h: 0.6, tekst: 'fashion', bord: true, bg: '1a2a5a', fg: 'ff5a3c', font: 'archivoBlack', frac: 0.55, bordDiepte: 0.08, pad: 0.1 });
  },
});

// ── ZD 30-2 (BAG 0014100010932604, 6,58 m, BAG h 9,67; 1890): taupe/zandkleurig stuc, drie boogramen op de eerste verdieping met crème omlijsting, crème kroonlijst, begane grond met groen/zwart kozijn en een gele-baksteenpijler rechts.
//    Kleur gemeten: Mapillary 200201715271165, vak 1230,585,150,40 --schaduw --wb 1682,40,12,200 → #ffe3b8 (R geklipt: geschat); gele baksteen pijler: niet gemeten (geschat #b99a56).
//    Schuin gezien; tweede rij kleine ramen en dak geschat. ──
const g302 = gevel('0014100010932604', [176.3, 475.4], [170.3, 478.1]);
huis(k, {
  knoop: 'zd30-2-voor', W: g302.breedte, mat: 'pleister', col: 'c2a482', eave: 8.4, winCol: WIT, glass: GLAS, puiH: 3.8,
  rows: [
    { y0: 4.3, y1: 7.0, cols: [1.15, 3.3, 5.45], w: 1.15, arch: 0.5, rows: 4, paneO: { colour: WIT, arched: 0.5 } },
  ],
  cornice: { y: 8.4, col: 'e6dfd0', big: 1.1 },
  roof: { y0: 8.5, y1: 9.67, diep: 9, col: '747b73', uit: 0.25 },
  pui: (c) => {
    k.mat('baksteen').block(c.R - 0.95, 0, 0, c.R, 3.8, WALL + 0.06, 'b99a56'); // gele baksteenpijler
    k.mat('pleister').block(c.L, 3.3, 0, c.R - 0.95, 3.8, WALL + 0.07, 'c2a482');
    k.pane(c.s(2.85), 0.1, 3.3, 5.2, { z: WALL - 0.04, colour: '2f4a3a', glass: GLAS, cols: 4, rows: 2, frame: 0.07, depth: 0.07 });
  },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.05, 7.1, 0, c.R + 0.05, 7.35, WALL + 0.08, 'e6dfd0'); // band onder de zolder
  },
});

// ── ZD 30 (BAG 0014100010927692, 10,16 m, BAG h 12,3; 1960; hoekpand Dagblad van het Noorden / Herestraat 80): drie lagen beige-grijze baksteen met grote witte kozijnen, witte band boven de pui, begane grond met verticale houten delen en grote donkere ruiten.
//    Kleur gemeten: Mapillary 200201715271165, baksteen vak 1839,143,110,220 --schaduw --wb 1682,40,12,200 → #ffffff (geklipt: gebruikt #f2f0ec, geschat); houten delen vak 1790,500,70,400 → #beb1a3.
//    Schuin gezien (assen uit de verhouding, 3 per laag); dak vlak. ──
const g30 = gevel('0014100010927692', [169.7, 478.3], [160.4, 482.4]);
const wit30 = { colour: WIT };
huis(k, {
  knoop: 'zd30-voor', W: g30.breedte, mat: 'baksteen', col: 'dfc7ac', eave: 12.0, winCol: WIT, glass: GLAS, puiH: 4.0,
  rows: [
    { y0: 4.6, y1: 6.9, cols: [1.7, 5.1, 8.5], w: 2.0, rows: 3, paneO: { ...wit30, cols: 2 } },
    { y0: 7.5, y1: 9.8, cols: [1.7, 5.1, 8.5], w: 2.0, rows: 3, paneO: { ...wit30, cols: 2 } },
    { y0: 10.3, y1: 11.7, cols: [1.7, 5.1, 8.5], w: 2.0, rows: 2, paneO: { ...wit30, cols: 2 } },
  ],
  roof: { y0: 12.05, y1: 12.3, diep: 8, col: '737a70', uit: 0.15 },
  pui: (c) => {
    k.mat('schrijnwerk').slab(rect(c.L, 0, c.R, 4.0), WALL - 0.04, WALL + 0.05, '948475', { holes: [rect(c.s(0.8), 0.5, c.s(4.6), 3.3), rect(c.s(5.6), 0.5, c.s(9.4), 3.3)] });
    for (const x of [2.7, 7.5]) k.pane(c.s(x), 0.5, 3.3, 3.8, { z: WALL - 0.04, colour: '2a2e33', glass: GLAS, cols: 3, rows: 2, frame: 0.08, depth: 0.08 });
  },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 4.0, 0, c.R + 0.03, 4.3, WALL + 0.12, WIT); // witte band
    k.block(c.L - 0.03, 11.9, 0, c.R + 0.03, 12.2, WALL + 0.12, WIT);
  },
});

// ── Albert Heijn-blok (1999/2000): donkerbruine baksteen (meerkleurig), bovenvolume met glaslint, begane grond in donkergrijze natuursteen met Albert Heijn-pui. ──
//    Kleur gemeten: Mapillary 694814125251745 (2020-07-05, bewolkt/half, schaduwgevel), baksteen vak 1002,300,200,146 --bewolkt --wb 658,1156,175,58 (wit zebrapad, geschat: ander licht dan de muur) → #887a6e; natuursteen vak 819,519,220,102 → #6f716f.
const BRK = '887a6e', STEEN = '6f716f';
const ah = (knoop, id, a, b, eave, { bord = false, groot = true } = {}) => {
  const g = gevel(id, a, b);
  huis(k, {
    knoop, W: g.breedte, mat: 'baksteen', col: BRK, eave, winCol: '3a3f44', glass: GLAS, puiH: 3.9,
    rows: [
      { y0: 4.5, y1: 5.5, cols: [g.breedte / 2], w: g.breedte - 0.6, sill: false, paneO: { colour: '3a3f44', cols: Math.max(3, Math.round(g.breedte / 1.8)), rows: 1 } },
      ...(groot ? [{ y0: 7.6, y1: Math.min(eave - 1.3, 11.2), cols: [g.breedte * 0.62], w: Math.min(3.6, g.breedte * 0.45), sill: false, paneO: { colour: '3a3f44', cols: 3, rows: 4 } }] : []),
    ],
    roof: { y0: eave + 0.02, y1: eave + 0.4, diep: 6, col: '858f84', uit: 0.1 },
    pui: (c) => {
      k.mat('natuursteen').block(c.L + 0.01, 0, WALL - 0.03, c.L + 0.8, 3.88, WALL + 0.07, STEEN); k.block(c.R - 0.8, 0, WALL - 0.03, c.R - 0.01, 3.88, WALL + 0.07, STEEN);
      k.block(c.L + 0.01, 3.3, WALL - 0.03, c.R - 0.01, 3.88, WALL + 0.09, STEEN);
      k.pane(c.s(g.breedte / 2), 0.1, 3.3, g.breedte - 1.6, { z: WALL - 0.04, colour: '4a5a66', glass: '5d7480', cols: Math.max(3, Math.round(g.breedte / 1.5)), rows: 2, frame: 0.07, depth: 0.07 });
    },
    extra: (c) => {
      if (bord) merkBord(k, 'Albert Heijn', { x: c.s(g.breedte / 2), y: 3.45, z: WALL + 0.1, w: Math.min(3.6, g.breedte - 1.6), h: 0.42, tekst: 'Albert Heijn', bord: true, bg: '00a0e2', fg: 'ffffff', font: 'archivoBlack', frac: 0.62, bordDiepte: 0.07, pad: 0.15 });
    },
  });
  return g;
};
const gT = ah('zd-ahtoren-voor', '0014100010917776', [250.5, 442.9], [244.9, 447.1], 17.5, {});
const gA = ah('zd12a-voor', '0014100010904049', [253.4, 441.7], [248.1, 444.4], 12.4, { groot: false });
const gB = ah('zd12b-voor', '0014100010904049', [253.7, 442.3], [261.8, 435.4], 12.4, { bord: true });
const gC = ah('zd12c-voor', '0014100010904049', [261.3, 434.8], [269.6, 429.4], 12.4, { bord: true });

const delen = [
  { knoop: 'zd28-voor', bag: '0014100010920573', gevel: g28 },
  { knoop: 'zd30-2-voor', bag: '0014100010932604', gevel: g302 },
  { knoop: 'zd30-voor', bag: '0014100010927692', gevel: g30 },
  { knoop: 'zd-ahtoren-voor', bag: '0014100010917776', gevel: gT },
  { knoop: 'zd12a-voor', bag: '0014100010904049', gevel: gA },
  { knoop: 'zd12b-voor', bag: '0014100010904049', gevel: gB },
  { knoop: 'zd12c-voor', bag: '0014100010904049', gevel: gC },
];
save('gedempte-zuiderdiep-6', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-6.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
