// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Spilsluizen, plak 2. Noordwand (kijkt naar het ZZO): nr. 5 (rm 18687) en nr. 7 (rm 18688, 'Lege Opslag', 1634).
// Niet gebakken: 6, 8, Eerste Drift 3 (alleen dashcam met steiger), 9 (alleen aangeslagen op één foto), zie docs/panden/spilsluizen-2.md.
// Bakken: node scripts/bake/spilsluizen-2.mjs. Bronnen/gemeten kleuren: docs/panden/spilsluizen-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, cornice, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const ZWART = '1d2328';
/** Witte omlijsting om een venster (pleister): twee stijlen, een latei en een lage dorpel. */
function omlijsting(c, x, y0, y1, w, col, t = 0.11) {
  k.mat('pleister');
  k.block(c.s(x) - w / 2 - t, y0 - 0.05, 0, c.s(x) - w / 2 + 0.012, y1 + t, WALL + 0.05, col);
  k.block(c.s(x) + w / 2 - 0.012, y0 - 0.05, 0, c.s(x) + w / 2 + t, y1 + t, WALL + 0.05, col);
  k.block(c.s(x) - w / 2, y1 - 0.012, 0, c.s(x) + w / 2, y1 + t, WALL + 0.05, col);
  k.block(c.s(x) - w / 2 - t, y0 - 0.12, 0, c.s(x) + w / 2 + t, y0 - 0.02, WALL + 0.09, col);
}

// ── Spilsluizen 5 (BAG 0014100010909593, 11,95 m, BAG h 9,74; rm 18687, ca. 1650): bruine baksteen, drie lagen
//    (vijf traveeën), witte kroonlijst met 'DE SPILSLUIZEN' in goud, hoge dakkapel met MDCXXXIV, deur met rijk bovenlicht.
//    Kleur gemeten: Commons 'Groningen Spilsluizen 5.JPG' (2010-10, CC BY-SA 3.0 nl, bewolkt), baksteen vak 830,640,60,200 --wb 900,1000,12,250
//    (wit kozijn deuromlijsting in hetzelfde licht) → #8a746d (controle 1100,640,40,200: #836a62); kroonlijst vak 400,520,400,25 → #c6c4c0;
//    dakpan vak 620,330,120,80 → #a88e8e; deur vak 930,1120,120,200 → #925427. Frontaal gezien (112,6 px/m: gevel 1345 px = 11,95 m). ──
const g5 = gevel('0014100010909593', [-139.7, -296.8], [-129.2, -302.5]);
const BR5 = '8a746d', WIT5 = 'c6c4c0';
huis(k, {
  knoop: 's5-voor', W: g5.breedte, mat: 'baksteen', col: BR5, eave: 7.0, winCol: ZWART, glass: '1d2328',
  rows: [
    { y0: 4.45, y1: 6.85, cols: [1.575, 3.775, 5.975, 8.175, 10.375], w: 1.15, rows: 3, sill: false, paneO: { colour: ZWART, cols: 2 } },
    { y0: 1.0, y1: 3.25, cols: [1.575, 3.775, 8.175, 10.375], w: 1.25, rows: 3, sill: false, paneO: { colour: ZWART, cols: 2 } },
  ],
  roof: { y0: 8.1, y1: 11.3, diep: 5.5, col: 'a88e8e', uit: 0.15 },
  extra: (c) => {
    for (const x of [1.575, 3.775, 5.975, 8.175, 10.375]) omlijsting(c, x, 4.45, 6.85, 1.15, WIT5);
    for (const x of [1.575, 3.775, 8.175, 10.375]) omlijsting(c, x, 1.0, 3.25, 1.25, WIT5);
    // witte kroonlijst met fries
    k.mat('pleister').block(c.L - 0.05, 7.0, 0, c.R + 0.05, 8.1, WALL + 0.16, WIT5);
    cornice(k, c.L + 0.04, c.R - 0.04, 8.1, WIT5, 1);
    merkBord(k, 'DE SPILSLUIZEN', { x: c.s(5.45), y: 7.34, z: WALL + 0.16, w: 2.3, h: 0.34, tekst: 'DE SPILSLUIZEN', bord: false, fg: 'c8a24a', font: 'playfair', depth: 0.02 });
    // deur met omlijsting en waaierlicht
    const dx = 5.975;
    k.mat('pleister').block(c.s(dx) - 0.82, 0, 0, c.s(dx) + 0.82, 3.75, WALL + 0.1, WIT5);
    k.mat('schrijnwerk').block(c.s(dx) - 0.6, 0.12, WALL + 0.1, c.s(dx) + 0.6, 2.4, WALL + 0.14, '925427');
    k.block(c.s(dx) - 0.6, 2.45, WALL + 0.1, c.s(dx) + 0.6, 3.45, WALL + 0.13, '3a2a1c');
    k.block(c.s(dx) - 0.32, 2.62, WALL + 0.13, c.s(dx) + 0.32, 3.3, WALL + 0.15, 'c8a24a'); // vergulde krul in het bovenlicht
    k.mat('pleister').block(c.s(dx) - 0.95, 3.75, 0, c.s(dx) + 0.95, 3.92, WALL + 0.17, WIT5); // lijst boven de deur
    // dakkapel met jaartal
    const px = c.s(5.46);
    k.mat('pleister').block(px - 2.1, 8.1, -0.5, px + 2.1, 9.95, WALL + 0.12, WIT5);
    k.mat('schrijnwerk').pane(px, 8.35, 9.55, 3.7, { z: WALL + 0.1, colour: ZWART, glass: '1d2328', cols: 4, rows: 3, frame: 0.06, depth: 0.06 });
    k.mat('dak').block(px - 2.25, 9.95, -0.6, px + 2.25, 10.1, WALL + 0.25, 'a88e8e');
    merkBord(k, 'MDCXXXIV', { x: px, y: 9.65, z: WALL + 0.12, w: 1.2, h: 0.2, tekst: 'MDCXXXIV', bord: false, fg: 'c8a24a', font: 'playfair', depth: 0.02 });
    // schoorstenen links en rechts
    k.mat('baksteen').block(c.s(1.0), 8.3, -2.2, c.s(1.9), 12.2, -1.4, BR5);
    k.block(c.s(10.1), 8.3, -2.2, c.s(11.0), 12.4, -1.4, BR5);
  },
});

// ── Spilsluizen 7 (BAG 0014100010959147, 13,46 m, BAG h 9,6; rm 18688, 1634, 'Lege Opslag'): bruine baksteen, vijf traveeën met rode
//    valuiken en sierankers, witte kroonlijst met LEGE OPSLAG (gouden letters op zwarte plaat), spitsboogdeur met gouden krul,
//    klokkentorentje op het dak. Kleur gemeten: Commons 'Groningen Spilsluizen 7.JPG' (2010-10, CC BY-SA 3.0 nl, bewolkt), baksteen
//    vak 1290,640,70,180 zonder wb (de kroonlijst is crème: geen wb) → #947b71 (controle 1290,950,70,180: #84726c); kroonlijst vak 480,520,330,20 → #cdc4bb;
//    valuik vak 1120,560,130,25 → #914a45; dakpan vak 620,330,150,80 → #a58581. Frontaal gezien (97 px/m), geschat: schoorstenen, torentje. ──
const g7 = gevel('0014100010959147', [-151.6, -290.5], [-139.7, -296.8]);
const BR7 = '947b71', WIT7 = 'cdc4bb', RODE = '914a45';
huis(k, {
  knoop: 's7-voor', W: g7.breedte, mat: 'baksteen', col: BR7, eave: 7.45, winCol: ZWART, glass: '1d2328',
  rows: [
    { y0: 4.8, y1: 7.2, cols: [1.83, 4.28, 6.73, 9.18, 11.63], w: 1.2, rows: 3, sill: false, paneO: { colour: ZWART, cols: 2 } },
    { y0: 0.7, y1: 3.45, cols: [1.83, 4.28, 9.18, 11.63], w: 1.2, rows: 3, sill: false, paneO: { colour: ZWART, cols: 2 } },
  ],
  roof: { y0: 8.45, y1: 11.1, diep: 5.5, col: 'a58581', uit: 0.15 },
  extra: (c) => {
    for (const x of [1.83, 4.28, 6.73, 9.18, 11.63]) { omlijsting(c, x, 4.8, 7.2, 1.2, WIT7, 0.08); k.mat('schrijnwerk').block(c.s(x) - 0.75, 6.65, WALL + 0.04, c.s(x) + 0.75, 7.3, WALL + 0.22, RODE); }
    for (const x of [1.83, 4.28, 9.18, 11.63]) { omlijsting(c, x, 0.7, 3.45, 1.2, WIT7, 0.08); k.mat('schrijnwerk').block(c.s(x) - 0.75, 2.9, WALL + 0.04, c.s(x) + 0.75, 3.55, WALL + 0.22, RODE); }
    // sierankers (ijzer) tussen de vensters
    k.mat('ijzer');
    for (const y of [4.1, 7.6]) for (const x of [3.05, 5.5, 7.95, 10.4, 0.6]) k.block(c.s(x) - 0.04, y, WALL, c.s(x) + 0.04, y + 0.5, WALL + 0.05, '1a1a1a');
    k.mat('pleister').block(c.L - 0.05, 7.45, 0, c.R + 0.05, 8.45, WALL + 0.16, WIT7);
    cornice(k, c.L + 0.04, c.R - 0.04, 8.45, WIT7, 1);
    k.mat('schrijnwerk').block(c.s(5.3), 7.55, WALL + 0.16, c.s(7.5), 7.95, WALL + 0.19, '1a1a1a'); // zwarte plaat
    merkBord(k, 'LEGE OPSLAG', { x: c.s(6.4), y: 7.6, z: WALL + 0.19, w: 1.9, h: 0.3, tekst: 'LEGE OPSLAG', bord: false, fg: 'c8a24a', font: 'archivoBlack', depth: 0.02 });
    // spitsboogdeur met witte omlijsting
    const dx = 6.73;
    k.mat('pleister').block(c.s(dx) - 0.95, 0, 0, c.s(dx) + 0.95, 3.2, WALL + 0.1, WIT7);
    k.mat('schrijnwerk').block(c.s(dx) - 0.6, 0.1, WALL + 0.1, c.s(dx) + 0.6, 2.5, WALL + 0.14, '14181b');
    k.block(c.s(dx) - 0.55, 2.55, WALL + 0.1, c.s(dx) + 0.55, 3.15, WALL + 0.13, '2a2218');
    k.block(c.s(dx) - 0.3, 2.65, WALL + 0.13, c.s(dx) + 0.3, 3.05, WALL + 0.15, 'c8a24a');
    k.mat('pleister').block(c.s(dx) - 1.05, 3.2, 0, c.s(dx) + 1.05, 3.55, WALL + 0.17, WIT7);
    // klokkentorentje (wit, klok met gouden wijzerplaat) op de dakvoet
    const tx = c.s(6.4);
    k.mat('pleister').block(tx - 1.0, 8.45, -0.5, tx + 1.0, 10.6, WALL + 0.05, 'e8e4d8');
    k.mat('schrijnwerk').block(tx - 0.5, 9.0, WALL + 0.05, tx + 0.5, 10.0, WALL + 0.08, '1a1a1a');
    k.block(tx - 0.3, 9.2, WALL + 0.08, tx + 0.3, 9.8, WALL + 0.1, 'c8a24a');
    k.mat('dak').add([[tx - 1.15, 10.6, WALL + 0.15], [tx + 1.15, 10.6, WALL + 0.15], [tx + 0.0, 11.4, -0.2], [tx - 1.15, 10.6, -0.7], [tx + 1.15, 10.6, -0.7]], [[0, 1, 2], [0, 2, 3], [1, 4, 2]], 'e8e4d8');
    // schoorstenen
    k.mat('baksteen').block(c.s(2.3), 8.8, -2.6, c.s(3.3), 12.0, -1.7, BR7);
    k.block(c.s(11.8), 8.8, -2.6, c.s(12.8), 12.4, -1.7, BR7);
  },
});

const delen = [
  { knoop: 's5-voor', bag: '0014100010909593', gevel: g5 },
  { knoop: 's7-voor', bag: '0014100010959147', gevel: g7 },
];
save('spilsluizen-2', k, delen, { bron: 'docs/panden/spilsluizen-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
