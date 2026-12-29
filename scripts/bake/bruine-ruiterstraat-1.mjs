// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Bruine Ruiterstraat, plak 1: het hoekpand "Grote Markt 46" (BAG 0014100010913522; monument Delftse School, hoek Herestraat/Bruine Ruiterstraat)
// en G-Star Raw (BAG 0014100010910756, Herestraatgevel). Overige BAG's van de plak zijn niet gebakken (geen foto): zie docs/panden/bruine-ruiterstraat-1.md.
// Bakken: node scripts/bake/bruine-ruiterstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// Kleuren: alle geschat (foto's in tegenlicht/schaduw, zie doc). Donkerrode Delftse-Schoolbaksteen, witte kozijnen, donkere nissen.
const STEEN = '713d33', WIT = 'ece8de', DONKER = '1a1c1e', GLAS = '1d2328', BAND = '5d3128';

// ── Grote Markt 46, noordgevel aan de Bruine Ruiterstraat (11,6 m; links = west, hoekpijler rechts): witte dubbele deur met kap bij de hoek, grote witte ramen, twee verdiepingen ramen. ──
const dak = (c) => k.mat('dak').add([[c.L, 11.3, WALL + 0.1], [c.R, 11.3, WALL + 0.1], [c.R, 12.9, -7], [c.L, 12.9, -7], [c.L, 11.3, -7], [c.R, 11.3, -7]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], '5a4a44');
const banden = (c) => {
  k.mat('baksteen').block(c.L - 0.03, 3.5, 0, c.R + 0.03, 3.85, WALL + 0.12, BAND); // waterlijst
  k.block(c.L - 0.03, 10.4, 0, c.R + 0.03, 10.8, WALL + 0.12, BAND); // kroonband
  dak(c);
};
const gN = gevel('0014100010913522', [114.6, 440.1], [125.3, 435.7]);
huis(k, {
  knoop: 'gm46-noord', W: gN.breedte, mat: 'baksteen', col: STEEN, eave: 11.3, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.9, y1: 3.3, cols: [2.0, 4.6, 7.2], w: 1.3, rows: 4 },
    { y0: 0, y1: 2.9, cols: [9.8], w: 1.3, sill: false, rows: 3, paneO: { cols: 2, colour: WIT } },
    { y0: 4.5, y1: 6.7, cols: [1.9, 4.9, 7.9, 10.3], w: 1.2, rows: 4 },
    { y0: 7.8, y1: 10.0, cols: [1.9, 4.9, 7.9, 10.3], w: 1.2, rows: 4 },
  ],
  extra: banden,
});

// ── Grote Markt 46, oostgevel aan de Herestraat (8,1 m; links = zuid, hoekpijler rechts): arcade van twee diepe bogen op baksteenpijlers, daarboven twee lagen witte kozijnen. ──
const gO = gevel('0014100010913522', [129.2, 443.3], [126.2, 435.8]);
huis(k, {
  knoop: 'gm46-oost', W: gO.breedte, mat: 'baksteen', col: STEEN, eave: 11.3, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0, y1: 3.4, cols: [1.9, 4.9], w: 2.2, arch: 1.0, sill: false, rows: 1, paneO: { colour: DONKER, glass: DONKER, arched: 1.0, cols: 1 } },
    { y0: 4.5, y1: 6.7, cols: [1.9, 4.9, 7.0], w: 1.2, rows: 4 },
    { y0: 7.8, y1: 10.0, cols: [1.9, 4.9, 7.0], w: 1.2, rows: 4 },
  ],
  extra: (c) => {
    banden(c);
    for (const x of [1.9, 4.9]) k.mat('schrijnwerk').block(c.s(x) - 1.15, 0, 0.0, c.s(x) + 1.15, 3.3, 0.03, DONKER); // donkere nis achter de bogen
  },
});

// ── G-Star Raw (BAG ...910756), Herestraatgevel (6,8 m; links = zuid): lichtgrijze pleisterband met winkelraam en donkere deur, bord G-STAR RAW; daarboven baksteen. ──
const gG = gevel('0014100010910756', [120.4, 430.3], [117.8, 424.0]);
huis(k, {
  knoop: 'gstar-oost', W: gG.breedte, mat: 'baksteen', col: '8a4a3e', eave: 13.4, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.35, y1: 3.0, cols: [2.1], w: 3.0, sill: false, rows: 1, paneO: { colour: '2a2a2c', glass: '2b343a', cols: 3 } },
    { y0: 0, y1: 3.0, cols: [5.4], w: 1.2, sill: false, rows: 1, paneO: { colour: DONKER, glass: DONKER, cols: 1 } },
    { y0: 4.6, y1: 6.8, cols: [1.5, 3.4, 5.3], w: 1.0, rows: 4 },
    { y0: 8.0, y1: 10.2, cols: [1.5, 3.4, 5.3], w: 1.0, rows: 4 },
    { y0: 11.4, y1: 13.0, cols: [3.4], w: 1.0, rows: 3 },
  ],
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.02, 0, 0, c.R + 0.02, 3.5, WALL + 0.03, 'c9c6bf', { skip: ['back', 'bottom'] }); // grijze onderbouw (geschat)
    k.mat('glas').block(c.s(2.1) - 1.5, 0.35, WALL + 0.025, c.s(2.1) + 1.5, 3.0, WALL + 0.035, '2b343a');
    k.mat('schrijnwerk').block(c.s(5.4) - 0.6, 0, WALL + 0.025, c.s(5.4) + 0.6, 3.0, WALL + 0.04, DONKER);
    merkBord(k, 'G-Star Raw', { x: c.s(2.1), y: 3.25, z: WALL + 0.04, w: 3.0, h: 0.4, tekst: 'G-STAR RAW', bord: true, bg: '111111', fg: 'ffffff', font: 'bebas', pad: 0.1 });
  },
});

const delen = [
  { knoop: 'gm46-noord', bag: '0014100010913522', gevel: gN },
  { knoop: 'gm46-oost', bag: '0014100010913522', gevel: gO },
  { knoop: 'gstar-oost', bag: '0014100010910756', gevel: gG },
];
save('bruine-ruiterstraat-1', k, delen, { bron: 'docs/panden/bruine-ruiterstraat-1.md', append: true });
for (const dl of delen) console.log(dl.knoop, dl.gevel.breedte.toFixed(2), 'uit', dl.gevel.uit.toFixed(2));
