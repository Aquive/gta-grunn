// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Uurwerkersgang plak 1: nr. 11-16 (BAG 923381, 3 gevels), 10a (BAG 956491), het binnenblok BAG 921043 (twee westgevels),
// Poststraat 1 / nr. 7 (BAG 928141, twee gevels) en nr. 5 (BAG 22186918). Niet gebakken: nr. 3 (BAG 933679) en Oude Kijk in 't Jatstraat 24 (BAG 956501): geen bruikbaar beeld.
// Bakken: node scripts/bake/uurwerkersgang-1.mjs. Bronnen/gezien/geschat: docs/panden/uurwerkersgang-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'e8e6dd', DONKER = '3a3836';
const delen = [];
const bouw = (knoop, bag, a, b, o) => { const g = gevel(bag, a, b); huis(k, { knoop, W: g.breedte, glass: '1d2328', winCol: WIT, ...o(g) }); delen.push({ knoop, bag, gevel: g }); };
const rij = (W, x0, dx) => { const c = []; for (let x = x0; x < W - 0.8; x += dx) c.push(+x.toFixed(2)); return c; };

// ── 11-16 (BAG 923381, 1980, h 9,0): donkerbruine baksteen, hoge ramen met witte kozijnen in twee lagen, smalle crème deurstijlen (Mapillary 1106098363205145, 768699000673782; schuin, in de schaduw).
const BRUIN = '6e5048';
for (const [naam, a, b] of [['uw11-a', [-399.5, 103.9], [-404.9, 108.4]], ['uw11-b', [-408.1, 105], [-412.8, 108.2]], ['uw11-c', [-412.8, 108.2], [-422, 112.9]]]) {
  bouw(naam, '0014100010923381', a, b, (g) => ({
    mat: 'baksteen', col: BRUIN, eave: 8.4,
    rows: [{ y0: 0.9, y1: 3.5, cols: rij(g.breedte, 1.1, 2.3), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 1 } }, { y0: 4.7, y1: 7.3, cols: rij(g.breedte, 1.1, 2.3), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 1 } }],
    cornice: { y: 8.4, col: 'c9c4b8', big: 0.5 },
  }));
}

// ── 10a (BAG 956491, 1800, h 5,05): rode baksteen, witte dakrand, garagedeur (Mapillary 489709178899708, zon). Westgevel.
bouw('uw10a-voor', '0014100010956491', [-373.3, 90.9], [-375.8, 84.1], (g) => ({
  mat: 'baksteen', col: 'a5553f', eave: 5.0, rows: [],
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.03, 4.6, 0, c.R + 0.03, 5.1, WALL + 0.1, WIT); // witte dakrand
    k.mat('ijzer').block(c.s(0.5), 0, WALL, c.s(3.2), 2.5, WALL + 0.05, DONKER); // garagedeur
    k.block(c.s(3.8), 0, WALL, c.s(4.8), 2.1, WALL + 0.05, '2a2e33'); // deur
  },
}));

// ── Binnenblok BAG 921043 (1915, h 7,3): rode baksteen, hoge boogramen met witte kozijnen (westgevel 9,9 m) en een donkerrode garagefront met witte lijst (7,9 m) (Mapillary 1698044383711404).
bouw('uw-blok-a', '0014100010921043', [-393, 102.4], [-388.7, 111.3], (g) => ({
  mat: 'baksteen', col: '9c4a3a', eave: 7.0,
  rows: [{ y0: 1.0, y1: 4.2, cols: [1.7, 4.9, 8.1], w: 1.3, arch: 0.45, rows: 4, paneO: { colour: WIT, arched: 0.45 } }],
  cornice: { y: 7.0, col: WIT, big: 0.4 },
}));
bouw('uw-blok-b', '0014100010921043', [-401.7, 97.8], [-398.3, 104.9], (g) => ({
  mat: 'baksteen', col: '9c4a3a', eave: 7.0,
  rows: [{ y0: 1.0, y1: 4.2, cols: [6.0], w: 1.3, arch: 0.45, rows: 4, paneO: { colour: WIT, arched: 0.45 } }],
  cornice: { y: 7.0, col: WIT, big: 0.4 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 0, 0, c.s(3.9), 3.6, WALL + 0.05, '7a2f2f'); // donkerrood garagefront
    k.block(c.L - 0.02, 3.35, 0, c.s(3.95), 3.65, WALL + 0.12, WIT); // witte lijst
    k.mat('ijzer').block(c.s(0.4), 0, WALL + 0.05, c.s(3.5), 2.6, WALL + 0.09, DONKER); // garagepoort
  },
}));

// ── Poststraat 1 / Uurwerkersgang 7 (BAG 928141, 1915, h 9,05): oranjerode baksteen, witte kozijnen, begane grond een horecapui (Mapillary 462363518210524, 888421571762313; klimop op de foto weggelaten).
for (const [naam, a, b] of [['uw7-w', [-334.7, 69.1], [-336.7, 64.8]], ['uw7-z', [-329.1, 67.1], [-334.7, 69.1]]]) {
  bouw(naam, '0014100010928141', a, b, (g) => ({
    mat: 'baksteen', col: 'a8553b', eave: 8.4,
    rows: [
      { y0: 0.4, y1: 2.9, cols: g.breedte > 5 ? [1.5, 4.3] : [1.2, 3.4], w: 1.7, rows: 2, sill: false, paneO: { colour: '2a2e33' } },
      { y0: 3.7, y1: 5.7, cols: g.breedte > 5 ? [1.5, 4.3] : [1.2, 3.4], w: 1.0, rows: 3, paneO: { colour: WIT } },
      { y0: 6.4, y1: 8.0, cols: g.breedte > 5 ? [1.5, 4.3] : [1.2, 3.4], w: 1.0, rows: 2, paneO: { colour: WIT } },
    ],
    cornice: { y: 8.4, col: WIT, big: 0.5 },
  }));
}

// ── Uurwerkersgang 5 (BAG 22186918, 1906, h 7,9): crèmewitte gevel, begane grond met zwart stalen puiramen (café; Mapillary 888421571762313, 247515330491733).
bouw('uw5-voor', '0014100022186918', [-327.8, 66.6], [-330.2, 60.4], (g) => ({
  mat: 'pleister', col: 'e7e3d8', eave: 7.4,
  rows: [
    { y0: 0.4, y1: 3.2, cols: [1.8, 4.9], w: 2.6, rows: 2, sill: false, paneO: { colour: '26292b', cols: 3 } },
    { y0: 4.2, y1: 6.5, cols: [1.6, 5.0], w: 1.3, rows: 3, paneO: { colour: '26292b' } },
  ],
  cornice: { y: 7.4, col: 'e7e3d8', big: 0.5 },
}));

save('uurwerkersgang-1', k, delen, { bron: 'docs/panden/uurwerkersgang-1.md' });
