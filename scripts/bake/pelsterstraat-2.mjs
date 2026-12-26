// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Pelsterstraat, plak 2. Westwand (oneven, gevels kijken naar het oosten; kijkend naar de gevel is links = zuid): 19 (rijksmonument, grijsgroen gebosseerd stucwerk), 17 (1988, oranje baksteen en wit tegelwerk).
// 21, 14 en 16: geen bruikbare foto, niet gebakken. Zie docs/panden/pelsterstraat-2.md. Bakken: node scripts/bake/pelsterstraat-2.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

const C = { pleister19: '878682', creme: 'b5b3ab', plint: '4b4d4e', brick17: '82756a', tegel17: 'c5c5c9', zwart: '1d2022', roof: '3c4046' };

// ── Pelsterstraat 19 (BAG 0014100010927696, ~6,4 m, rijksmonument 18651, 15e eeuw, gevel 18e eeuw): gebosseerd grijsgroen stuc, crème omlijstingen en kroonlijst met consoles, zwarte kozijnen, portaal met pilasters links, zwarte plint. ──
const g19 = gevel('0014100010927696', [-8.3, 309.2], [-10.8, 303.3]);
huis(k, {
  knoop: 'ps19-voor', W: g19.breedte, mat: 'pleister', col: C.pleister19, eave: 9.4, winCol: C.zwart, glass: '1d2328', sillCol: C.creme,
  rows: [
    { y0: 1.15, y1: 4.0, cols: [3.4, 5.1], w: 1.2, rows: 5, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 4.8, y1: 7.1, cols: [1.4, 3.2, 4.85], w: 1.15, rows: 5, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 7.9, y1: 9.3, cols: [1.4, 3.2, 4.85], w: 1.1, rows: 3, paneO: { colour: C.zwart, cols: 2 } },
  ],
  cornice: { y: 9.4, col: C.creme, big: 1.8 },
  roof: { y0: 10.4, y1: 11.6, diep: 8, col: C.roof, uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 1.1, WALL + 0.06, C.plint); // zwarte plint
    k.mat('pleister');
    for (const x of [3.4, 5.1]) { k.block(c.s(x) - 0.75, 1.0, 0, c.s(x) - 0.62, 4.15, WALL + 0.05, C.creme); k.block(c.s(x) + 0.62, 1.0, 0, c.s(x) + 0.75, 4.15, WALL + 0.05, C.creme); k.block(c.s(x) - 0.75, 4.0, 0, c.s(x) + 0.75, 4.15, WALL + 0.05, C.creme); }
    for (const x of [1.4, 3.2, 4.85]) for (const [y0, y1] of [[4.65, 7.3], [7.75, 9.35]]) { // omlijstingen
      k.block(c.s(x) - 0.72, y0, 0, c.s(x) - 0.6, y1, WALL + 0.05, C.creme); k.block(c.s(x) + 0.6, y0, 0, c.s(x) + 0.72, y1, WALL + 0.05, C.creme);
      k.block(c.s(x) - 0.72, y1 - 0.12, 0, c.s(x) + 0.72, y1, WALL + 0.05, C.creme);
    }
    // portaal: pilasters, deur, bovenlicht, kroonlijst
    k.block(c.s(0.3), 0.1, 0, c.s(0.65), 4.7, WALL + 0.12, C.creme); k.block(c.s(1.95), 0.1, 0, c.s(2.3), 4.7, WALL + 0.12, C.creme);
    k.block(c.s(0.2), 4.6, 0, c.s(2.4), 4.95, WALL + 0.25, C.creme);
    k.mat('schrijnwerk').block(c.s(0.65), 0.1, WALL, c.s(1.95), 3.0, WALL + 0.05, '16191a'); // deur
    k.pane(c.s(1.3), 3.1, 4.5, 1.3, { z: WALL + 0.02, colour: C.creme, glass: '1d2328', cols: 2, rows: 1, frame: 0.06, depth: 0.05 });
  },
});

// ── Pelsterstraat 17 (BAG 0014100010927680, ~6,6 m, 1988, 5 lagen): oranje baksteenpijler aan de zuidzijde, rest wit tegelwerk met grote witte kozijnen, winkelpui op de begane grond (blauwe luifel 'House of …'; opschrift niet leesbaar, niet nagebouwd). ──
const g17 = gevel('0014100010927680', [-10.8, 303.3], [-14, 297.5]);
huis(k, {
  knoop: 'ps17-voor', W: g17.breedte, mat: 'pleister', col: C.tegel17, eave: 13.2, winCol: 'eef0f0', glass: '1d2328',
  rows: [3.9, 6.5, 9.1, 11.2].map((y0, i) => ({ y0, y1: y0 + (i === 3 ? 1.6 : 1.8), cols: [3.7], w: 2.5, rows: 3, paneO: { colour: 'eef0f0', cols: 3 } })),
  roof: { y0: 13.3, y1: 13.9, diep: 6, col: '6a6d70', uit: 0.15 },
  extra: (c) => {
    k.mat('baksteen').block(c.L + 0.04, 0, 0, c.s(0.95), 13.2, WALL + 0.1, C.brick17); // oranje pijler
    k.mat('glas').add([[c.s(1.2), 0.3, WALL + 0.02], [c.R - 0.2, 0.3, WALL + 0.02], [c.R - 0.2, 3.2, WALL + 0.02], [c.s(1.2), 3.2, WALL + 0.02]], [[0, 1, 2, 3]], '2b3438'); // etalage
    k.mat('schrijnwerk').block(c.s(1.1), 3.2, 0, c.R - 0.1, 3.7, WALL + 0.25, '1f3a6a'); // blauwe luifelband
  },
});

const delen = [
  { knoop: 'ps19-voor', bag: '0014100010927696', gevel: g19 },
  { knoop: 'ps17-voor', bag: '0014100010927680', gevel: g17 },
];
save('pelsterstraat-2', k, delen, { bron: 'docs/panden/pelsterstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
