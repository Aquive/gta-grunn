// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Pelsterstraat, plak 5. Oostwand (even; gevels kijken naar het westen, links = noord): 44 (bankgebouw 1905, hoek Kleine Pelsterstraat; twee gevels) en 46 (1948).
// Niet gebakken (geen foto van de straatgevel): 36e/40 (…909276), 42 (…941704), 39 Pelstergasthuiskerk (…948912; ligt aan het hof), Kleine Pelsterstraat 9 (…920539).
// Bakken: node scripts/bake/pelsterstraat-5.mjs. Bronnen/gezien/geschat/kleuren: docs/panden/pelsterstraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328';
const bandjes = (c, ys, col, h = 0.16) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + 0.05, col); };

// ── Pelsterstraat 44 (BAG 0014100010955939, 1905/1910, h 11,39; RCE 486141 'Bankgebouw' Berlagiaans, A.J. Sanders): twee lagen en zolder onder leien schilddak; gele verblendsteen met natuursteen; per bouwdeel een topgevel met vierdelige vensterstrook onder een lateien.
//    GESCHAT, alleen zwart-wit gezien (Commons RCE 'Overzicht Pelsterstraat - Kleine Pelsterstr.' 20092324, 1980; RCE 'Voor- en zijgevel' 20093904 (1967) is Herestraat 69-71, niet dit pand). Kleur: omschrijving 'gele verblendsteen' → #b8a275 (geschat, niet gemeten); natuursteen #d8d2c0 (geschat); leisteen #4c4f55.
const BR44 = 'b8a275', ST44 = 'd8d2c0', RAAM44 = '2d3033';
const g44w = gevel('0014100010955939', [45.8, 397.9], [48.9, 404.3]);
huis(k, {
  knoop: 'pe44-voor', W: g44w.breedte, mat: 'baksteen', col: BR44, eave: 7.6, winCol: ST44, glass: GLAS,
  top: { kind: 'trap', top: 10.8, neck: 3.2, steps: 2, col: BR44 },
  rows: [
    { y0: 0.9, y1: 3.6, cols: [1.8, 5.2], w: 1.3, rows: 5, paneO: { colour: RAAM44, cols: 3 } },
    { y0: 4.4, y1: 6.6, cols: [1.8, 5.2], w: 1.2, rows: 4, paneO: { colour: RAAM44, cols: 2 } },
    { y0: 8.2, y1: 9.8, cols: [3.5], w: 3.0, rows: 3, paneO: { colour: RAAM44, cols: 4 } }, // vierdelige vensterstrook in de topgevel
  ],
  roof: { y0: 7.7, y1: 11.0, diep: 6, col: '4c4f55', uit: 0.3 },
  extra: (c) => { bandjes(c, [0.7, 4.0, 7.45], ST44, 0.25); k.mat('natuursteen').block(c.s(2.0), 7.5, 0, c.s(5.0), 8.0, WALL + 0.06, ST44); },
});
const g44n = gevel('0014100010955939', [54.1, 394.5], [45.8, 397.9]);
huis(k, {
  knoop: 'pe44-kleine', W: g44n.breedte, mat: 'baksteen', col: BR44, eave: 7.6, winCol: ST44, glass: GLAS,
  top: { kind: 'trap', top: 10.8, neck: 3.4, steps: 2, col: BR44, x0: 0, x1: 4.5 },
  rows: [
    { y0: 0.9, y1: 3.6, cols: [1.5, 3.8, 6.0], w: 1.3, rows: 5, paneO: { colour: RAAM44, cols: 3 } },
    { y0: 4.4, y1: 6.6, cols: [1.5, 3.8, 6.0, 8.0], w: 1.2, rows: 4, paneO: { colour: RAAM44, cols: 2 } },
    { y0: 8.2, y1: 9.8, cols: [2.3], w: 3.0, rows: 3, paneO: { colour: RAAM44, cols: 4 } },
  ],
  roof: { y0: 7.7, y1: 10.8, diep: 6, col: '4c4f55', uit: 0.3 },
  extra: (c) => { bandjes(c, [0.7, 4.0, 7.45], ST44, 0.25); },
});

// ── Pelsterstraat 46 (BAG 0014100010920540, 9,66 m, 1948, h 8,32; hoek Kleine Pelsterstraat 6a): GESCHAT uit zwart-wit (RCE 20092323, 1980): donkere baksteen, hoge smalle ramen met witte kozijnen, trapsgewijs gemetselde hoek, plat dak.
//    Kleur niet te meten (zwart-wit): baksteen #7a4e3f geschat (gemiddelde baksteen), kozijnen wit.
const g46 = gevel('0014100010920540', [58.2, 420.9], [62.6, 429.5]);
huis(k, {
  knoop: 'pe46-voor', W: g46.breedte, mat: 'baksteen', col: '7a4e3f', eave: 7.6, winCol: 'ece8dc', glass: GLAS,
  rows: [
    { y0: 1.0, y1: 3.2, cols: [1.4, 3.7, 6.0, 8.2], w: 1.05, rows: 4, paneO: { colour: 'ece8dc', cols: 2 } },
    { y0: 4.5, y1: 6.7, cols: [1.4, 3.7, 6.0, 8.2], w: 1.05, rows: 4, paneO: { colour: 'ece8dc', cols: 2 } },
  ],
  extra: (c) => { k.mat('natuursteen').block(c.L - 0.03, 7.55, 0, c.R + 0.03, 7.8, WALL + 0.1, '8d8a84'); },
});

const delen = [
  { knoop: 'pe44-voor', bag: '0014100010955939', gevel: g44w },
  { knoop: 'pe44-kleine', bag: '0014100010955939', gevel: g44n },
  { knoop: 'pe46-voor', bag: '0014100010920540', gevel: g46 },
];
save('pelsterstraat-5', k, delen, { bron: 'docs/panden/pelsterstraat-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
