// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Broerstraat, plak 1: alleen Oude Boteringestraat 24 (BAG 0014100010934571, vrijstaand voormalig gerechtsgebouw): de oostgevel met bordes.
// Oude Kijk in 't Jatstraat 21 en Oude Boteringestraat 26: niet gebakken (zie docs/panden/broerstraat-1.md).
// Bakken: node scripts/bake/broerstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat, y omhoog (0 = straat), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Oude Boteringestraat 24 (BAG 0014100010934571, 8,6 m breed, h 18,16): grijze, gevoegde pleistergevel met crème omlijsting, bordes van vijf treden naar een
//    groene dubbele deur met bovenlicht, twee hoge ramen met groene kozijnen en schelpreliëfs erboven. Gemeten (Mapillary 844378519500142, 2020-05-09, iPhone Display P3):
//    pleister vak 940,610,150,35 `--schaduw --wit 776,590,12,50` (crème omlijsting in dezelfde schaduw) → #6a6a6c; (bovenste wandvak 878,102,58,102: #99a1ad: lichter, niet gebruikt).
//    Geschat: maten (foto schuin en gekanteld), asindeling, hoogte tot de kroonlijst, dak, groen, crème #e6e0cc.
const GR = '1f3a30', CR = 'e6e0cc', PL = '6a6a6c', DAK = '606068';
const g = gevel('0014100010934571', [-134.6, 14.5], [-138.5, 6.8]); // links = zuid, rechts = noord (kijkend naar het westen)
const c = huis(k, {
  knoop: 'ob24-oost', W: g.breedte, mat: 'natuursteen', col: PL, eave: 7.4, winCol: GR, glass: '1d2328', puiH: null,
  rows: [
    { y0: 1.9, y1: 5.0, cols: [5.4, 7.35], w: 1.05, rows: 6, paneO: { colour: GR, cols: 2 } },
    { y0: 1.1, y1: 4.9, cols: [3.4], w: 1.45, arch: 0, rows: 1, paneO: { colour: '1d2328', cols: 1 } },
  ],
  cornice: { y: 7.4, col: CR, big: 1.5, mat: 'natuursteen' },
  roof: { y0: 7.9, y1: 12.5, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen');
    // crème omlijsting van de deur (jambes en lijst), reliëfs boven de ramen, dorpels
    k.block(c.s(3.4) - 1.05, 1.1, 0, c.s(3.4) - 0.8, 6.4, WALL + 0.1, CR); k.block(c.s(3.4) + 0.8, 1.1, 0, c.s(3.4) + 1.05, 6.4, WALL + 0.1, CR);
    k.block(c.s(3.4) - 1.05, 6.4, 0, c.s(3.4) + 1.05, 6.7, WALL + 0.12, CR);
    for (const x of [5.4, 7.35]) { k.block(c.s(x) - 0.5, 5.5, WALL, c.s(x) + 0.5, 6.1, WALL + 0.05, 'a09c90'); k.block(c.s(x) - 0.6, 1.8, 0, c.s(x) + 0.6, 1.9, WALL + 0.1, CR); }
    k.mat('schrijnwerk').block(c.s(3.4) - 0.72, 1.1, WALL - 0.02, c.s(3.4) + 0.72, 3.7, WALL + 0.06, GR); // dubbele deur
    k.pane(c.s(3.4), 3.8, 4.8, 1.3, { z: WALL - 0.02, colour: GR, glass: '1d2328', cols: 3, rows: 2, frame: 0.06, depth: 0.08 });
    // plint en bordes (vijf treden)
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 1.1, WALL + 0.06, '55575a');
    for (let i = 0; i < 5; i++) k.block(c.s(3.4) - 1.3 - i * 0.0, i * 0.22, WALL + 0.06, c.s(3.4) + 1.3, (i + 1) * 0.22, WALL + 0.06 + (5 - i) * 0.3, '5f6063');
  },
});
const delen = [{ knoop: 'ob24-oost', bag: '0014100010934571', gevel: g }];
save('broerstraat-1', k, delen, { bron: 'docs/panden/broerstraat-1.md', append: true });
console.log(g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
