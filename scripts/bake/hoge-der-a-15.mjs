// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoge der A 15-1 en 15 (BAG 0014100010937434, hoekpand met de Turftorenstraat): twee gevelknopen.
// Voor (west, aan de Hoge der A, 8,5 m): links crème hoekpand 15-1 (2 assen), rechts 15 (bordeaux kozijnen, winkelpui).
// Noordgevel (19,5 m, kijkt de Turftorenstraat in): vlak gepleisterd met bandwerk. De zuidzijde is de gedeelde muur met Hoge der A 14 (BAG 909323).
// Bakken: node scripts/bake/hoge-der-a-15.mjs. Bronnen/kleuren: docs/panden/turftorenstraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

const CREME = 'fcf9ec', LILA = 'f4f1f0', GRIJS = '94968d', BORD = '56363f', DAK = '2f3033', WIT = 'f2eee2', GLAS = '1d2328';
const SIDE = 'cfc6b4';
const surround = (c, x, y0, y1, w) => { // grijze stuc-omlijsting rond een venster
  k.mat('pleister');
  k.block(c.s(x - w / 2) - 0.22, y0 - 0.1, 0, c.s(x - w / 2) - 0.02, y1 + 0.3, WALL + 0.06, GRIJS);
  k.block(c.s(x + w / 2) + 0.02, y0 - 0.1, 0, c.s(x + w / 2) + 0.22, y1 + 0.3, WALL + 0.06, GRIJS);
  k.block(c.s(x - w / 2) - 0.22, y1 + 0.02, 0, c.s(x + w / 2) + 0.22, y1 + 0.3, WALL + 0.08, GRIJS);
  k.block(c.s(x) - 0.17, y1 + 0.3, 0, c.s(x) + 0.17, y1 + 0.55, WALL + 0.08, GRIJS); // sluitsteen
};

// ── Voorgevel (west, aan de Hoge der A, 8,5 m; BAG-footprintzijde 0 — de zijde naar het zuiden is de gedeelde muur met Hoge der A 14, BAG 909323).
//    Links (noord, hoek met de Turftorenstraat) crème hoekpand 15-1 met twee assen, rechts nr. 15 met bordeaux kozijnen en winkelpui.
//    Foto: Commons '20100806 Hoge der A 15 15-1 Groningen NL.jpg' (2010-08-06, CC BY-SA 3.0, zon, schuin vanaf het zuidwesten).
const gv = gevel('0014100010937434', [-462.7, 184.3], [-459.5, 192.2]);
const XC = 5.3; // grens crème (15-1) | bordeaux (15), geschat uit de foto
huis(k, {
  knoop: 'hda15-voor', W: gv.breedte, mat: 'pleister', col: CREME, eave: 9.5, winCol: WIT, glass: GLAS,
  zones: [{ x0: 0, x1: XC, col: CREME, eave: 9.5 }, { x0: XC, x1: gv.breedte, col: LILA, eave: 9.5 }],
  rows: [
    // 15-1: grote pui links, deur, twee ramen per verdieping
    { y0: 0.55, y1: 3.1, cols: [1.55], w: 2.2, sill: false, paneO: { colour: WIT, cols: 3, rows: 2 } },
    { y0: 0.45, y1: 3.0, cols: [3.95], w: 0.85, sill: false, paneO: { colour: '2d4a3a', glass: '2d4a3a', cols: 1, rows: 1 } },
    { y0: 4.35, y1: 6.75, cols: [1.3, 3.9], w: 1.2, rows: 5, paneO: { colour: WIT, cols: 2, glass: GLAS } },
    { y0: 7.45, y1: 8.95, cols: [1.3, 3.9], w: 1.1, rows: 3, paneO: { colour: WIT, cols: 2, glass: GLAS } },
    // 15: winkelpui met glas-in-lood bovenlicht, deur, drie boogramen, twee ramen
    { y0: 0.7, y1: 2.5, cols: [7.4], w: 1.7, sill: false, paneO: { colour: BORD, glass: '9fb0a2', cols: 1, rows: 1 } },
    { y0: 0.35, y1: 2.6, cols: [5.85], w: 0.75, sill: false, paneO: { colour: BORD, glass: '3a2c2e', cols: 1, rows: 3 } },
    { y0: 4.1, y1: 6.2, cols: [5.85, 6.9, 7.95], w: 0.8, arch: 0.3, rows: 4, paneO: { colour: BORD, arched: 0.3, glass: GLAS } },
    { y0: 7.3, y1: 8.8, cols: [6.15, 7.6], w: 0.7, rows: 3, paneO: { colour: BORD, cols: 2, glass: GLAS } },
  ],
  cornice: { y: 9.5, col: WIT, big: 1.5 },
  roof: { y0: 9.6, y1: 10.5, diep: 9, col: DAK, uit: 0.3 },
  extra: (c) => {
    for (const [x, y0, y1, w] of [[1.3, 4.35, 6.75, 1.2], [3.9, 4.35, 6.75, 1.2], [1.3, 7.45, 8.95, 1.1], [3.9, 7.45, 8.95, 1.1]]) surround(c, x, y0, y1, w);
    k.mat('pleister');
    k.block(c.L - 0.02, 3.35, 0, c.s(XC) + 0.02, 4.0, WALL + 0.12, GRIJS); // borstwering met paneelwerk onder de eerste verdieping
    k.block(c.L - 0.02, 6.95, 0, c.s(XC) + 0.02, 7.2, WALL + 0.07, GRIJS);
    k.block(c.s(3.4), 3.1, WALL, c.s(4.5), 3.35, WALL + 0.8, CREME); // luifel boven de deur
    k.mat('natuursteen').block(c.s(3.5), 0, WALL, c.s(4.4), 0.3, WALL + 0.8, 'a9a79e'); // trap
    // 15: bordeaux boven de pui, zwarte tegelplint
    k.mat('schrijnwerk').block(c.s(XC + 0.1), 2.5, WALL, c.R - 0.1, 3.1, WALL + 0.14, BORD);
    k.mat('natuursteen').block(c.s(XC + 1.4), 0, WALL, c.R - 0.15, 0.7, WALL + 0.05, '1b1b1d');
  },
});

// ── Noordgevel (19,5 m, de Turftorenstraat in; links = oost): vlak gepleisterd met bandwerk, smalle witte ramen. Op de foto alleen schuin gezien
//    (westelijke helft): assen geschat.
const gz = gevel('0014100010937434', [-444.7, 176.7], [-462.7, 184.3]);
huis(k, {
  knoop: 'hda15-zij', W: gz.breedte, mat: 'pleister', col: SIDE, eave: 9.5, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.9, y1: 3.0, cols: [1.5, 3.7, 5.9, 8.1, 10.3, 12.5, 14.7, 16.9], w: 0.95, rows: 4, paneO: { colour: WIT, cols: 1 } },
    { y0: 4.2, y1: 6.7, cols: [1.5, 3.7, 5.9, 8.1, 10.3, 12.5, 14.7, 16.9], w: 0.95, rows: 5, paneO: { colour: WIT, cols: 1 } },
    { y0: 7.4, y1: 8.9, cols: [1.5, 3.7, 5.9, 8.1, 10.3, 12.5, 14.7, 16.9], w: 0.95, rows: 3, paneO: { colour: WIT, cols: 1 } },
  ],
  cornice: { y: 9.5, col: WIT, big: 1.5 },
  roof: { y0: 9.6, y1: 10.5, diep: 9, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister');
    for (const y of [3.3, 6.95]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.22, WALL + 0.07, GRIJS);
  },
});

const delen = [
  { knoop: 'hda15-voor', bag: '0014100010937434', gevel: gv },
  { knoop: 'hda15-zij', bag: '0014100010937434', gevel: gz },
];
save('hoge-der-a-15', k, delen, { bron: 'docs/panden/turftorenstraat-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
