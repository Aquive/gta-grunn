// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat 1 (BAG 0014100010946111; hoek Oude Boteringestraat/Herestraat-zuid, 1960/70-jaren warenhuisblok, beige natuursteenplaten):
// alleen de zuidgevel (29,7 m) aan het plein, schuin/frontaal gezien. Toren (blauwgrijs, west) + 8 winkelbeuken met lintramen.
// Bakken: node scripts/bake/oude-boteringestraat-8.mjs. Bronnen/gezien/geschat/kleuren: docs/panden/oude-boteringestraat-8.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '66798a', ALU = 'c9c8c2';
// Kleuren gemeten op Mapillary 310921190525077 (2020-06-20, zon): steenplaat vak 1046,29,80,146 --zon → #7f786f; toren vak 878,219,146,293 --zon → #677d91.
const STEEN = '7f786f', TOREN = '677d91';

const g = gevel('0014100010946111', [-80.7, 76.6], [-53.5, 64.6]);
const W = g.breedte;
const T = 3.1; // toren (m vanaf de westhoek), uit de gerectificeerde foto
const N = 8, bw = (W - T) / N, pier = 0.55, bi = bw - pier; // winkelbeuken: pijler + glas
const mid = (i) => T + i * bw + pier + bi / 2;
const cols = Array.from({ length: N }, (_, i) => mid(i));

huis(k, {
  knoop: 'ob1-zuid', W, mat: 'natuursteen', col: STEEN, eave: 13.0, winCol: ALU, glass: GLAS, puiH: 4.25,
  rows: [
    { y0: 5.45, y1: 8.25, cols, w: bi, rows: 3, sill: false, paneO: { cols: 3, colour: ALU, glass: GLAS } },
    { y0: 9.5, y1: 12.3, cols, w: bi, rows: 3, sill: false, paneO: { cols: 3, colour: ALU, glass: GLAS } },
  ],
  extra: (c) => {
    // winkelpui: donkere nis met glaspuien tussen de steenpijlers
    k.mat('schrijnwerk').block(c.L + T, 0.1, WALL - 0.02, c.R - 0.01, 4.2, WALL + 0.02, '58646d');
    for (let i = 0; i < N; i++) k.pane(c.s(mid(i)), 0.3, 4.1, bi - 0.1, { z: WALL - 0.04, colour: ALU, glass: '8a9ba6', cols: 2, rows: 1, frame: 0.06, depth: 0.07 });
    // steenbanden onder en boven de lintramen
    k.mat('natuursteen'); for (const y of [4.25, 8.25]) k.block(c.L + T, y, 0, c.R + 0.02, y + 0.12, WALL + 0.06, STEEN);
    // toren: blauwgrijze tegelgevel tot BAG-hoogte, op de westhoek
    k.mat('pleister').block(c.L - 0.02, 0, 0, c.L + T, 15.5, WALL + 0.12, TOREN);
    k.mat('schrijnwerk').block(c.L + 0.5, 0.1, WALL + 0.1, c.L + T - 0.5, 2.6, WALL + 0.13, '2a2f33'); // trappenhuisdeur
    // plat dak met opstaande rand
    k.mat('dak').block(c.L + T, 13.0, -9, c.R, 13.2, WALL + 0.12, '55585c');
  },
});

save('oude-boteringestraat-8', k, [{ knoop: 'ob1-zuid', bag: '0014100010946111', gevel: g }], { bron: 'docs/panden/oude-boteringestraat-8.md', append: true });
console.log('ob1-zuid', W.toFixed(2), 'uit', g.uit.toFixed(2));
