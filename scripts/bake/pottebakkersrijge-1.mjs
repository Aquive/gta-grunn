// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Pottebakkersrijge, plak 1: alleen Astraat 2 (hoekpand, BAG 0014100010958170) is gebakken: twee gevels (oost = Pottebakkersrijge, noord = Astraat).
// Bakken: node scripts/bake/pottebakkersrijge-1.mjs. Bronnen/gezien/geschat/kleuren: docs/panden/pottebakkersrijge-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// Kleuren: Mapillary 791305101503206 (2020-07-08, bewolkt): onderbouw #996453 en bovenbouw #e8b37f zijn fotogemiddelden (geschat, niet fotometrisch);
// omlijsting mauve en oker-kozijn geschat.
const BRUIN = '996453', ORANJE = 'e8b37f', MAUVE = '7a4642', OKER = 'd8b050', GRIJS = '60646a', STEEN = '8f8a7c', GLAS = '1f282c';

/** Omlijsting (mauve) rond een raam met oker kozijn, voor de gevel van `c`. */
const omlijst = (c, x, y0, y1, w, d = 0.16) => {
  k.mat('pleister');
  k.block(c.s(x) - w / 2 - d, y0 - 0.12, 0, c.s(x) - w / 2 + 0.012, y1, WALL + 0.05, MAUVE);
  k.block(c.s(x) + w / 2 - 0.012, y0 - 0.12, 0, c.s(x) + w / 2 + d, y1, WALL + 0.05, MAUVE);
  k.block(c.s(x) - w / 2 - d - 0.02, y1, 0, c.s(x) + w / 2 + d + 0.02, y1 + 0.2, WALL + 0.07, MAUVE); // bekroning
};

/** Bruine onderbouw (0-4,3 m) in stukken rond de ramen (`gaten` = [[x-midden, breedte]]), zodat de ramen vrij blijven. */
const onderbouw = (c0, gaten) => {
  const c = { ...c0, L: c0.L + 0.01, R: c0.R - 0.01 };
  k.mat('pleister');
  const b = (x0, y0, x1, y1) => { if (x1 - x0 > 0.01) k.block(x0, y0, 0, x1, y1, WALL + 0.03, BRUIN, { skip: ['back', 'bottom'] }); };
  b(c.L, 0, c.R, 0.97); b(c.L, 3.43, c.R, 4.3);
  const g = gaten.map(([x, w]) => [c.s(x) - w / 2 - 0.01, c.s(x) + w / 2 + 0.01]).sort((a, b2) => a[0] - b2[0]);
  let x = c.L; for (const [a, e] of g) { b(x, 0.97, a, 3.43); x = e; } b(x, 0.97, c.R, 3.43);
};

const gevelHuis = (knoop, g, cols, extra) => huis(k, {
  knoop, W: g.breedte, mat: 'pleister', col: ORANJE, eave: 12.1, winCol: GRIJS, glass: GLAS,
  zones: [{ x0: 0, x1: g.breedte, col: ORANJE, eave: 12.1 }],
  rows: [
    { y0: 0.95, y1: 3.45, cols: cols.grond, w: 1.15, rows: 2, paneO: { colour: OKER, cols: 1 } },
    { y0: 4.85, y1: 7.55, cols: cols.boven, w: 1.15, rows: 3, paneO: { colour: GRIJS } },
    { y0: 8.65, y1: 11.0, cols: cols.boven, w: 1.0, rows: 3, paneO: { colour: GRIJS } },
  ],
  cornice: { y: 12.1, col: MAUVE, big: 1.2 },
  roof: { y0: 12.2, y1: 13.5, diep: 7, col: '6a625a', uit: 0.25 },
  extra,
});

// ── Astraat 2, oostgevel aan Pottebakkersrijge (13,1 m): onderbouw bruin met twee grote winkelramen (BeoLab, BeoCom), dan de ingang van Bang & Olufsen
//    (diepe nis, stenen omlijsting, balkon erboven), twee smalle ramen; bovenbouw oranje met mauve omlijstingen. Hoek rechts (noord). ──
const gO = gevel('0014100010958170', [-493.8, 325.8], [-494.1, 312.7]);
gevelHuis('as2-oost', gO, { grond: [10.6, 7.5, 1.6], boven: [10.6, 7.5, 4.4, 1.6] }, (c) => {
  // onderbouw bruin: plint + band onder de lijst (de muurplaat is oranje, de onderbouw ligt erop)
  onderbouw(c, [[10.6, 1.15], [7.5, 1.15], [4.4, 3.1], [1.6, 1.15]]);
  // omlijstingen
  for (const x of [10.6, 7.5]) omlijst(c, x, 0.95, 3.45, 1.15);
  for (const x of [10.6, 7.5, 1.6]) omlijst(c, x, 4.85, 7.55, 1.15);
  for (const x of [10.6, 7.5, 1.6]) omlijst(c, x, 8.65, 11.0, 1.0, 0.12);
  // Bang & Olufsen: nis met donkere pui, stenen omlijsting, balkon met ijzeren hekje
  k.mat('natuursteen').block(c.s(4.4) - 1.55, 0, 0, c.s(4.4) - 1.3, 4.1, WALL + 0.08, STEEN);
  k.block(c.s(4.4) + 1.3, 0, 0, c.s(4.4) + 1.55, 4.1, WALL + 0.08, STEEN);
  k.block(c.s(4.4) - 1.55, 3.85, 0, c.s(4.4) + 1.55, 4.1, WALL + 0.08, STEEN);
  k.mat('glas').block(c.s(4.4) - 1.3, 0.3, WALL - 0.02, c.s(4.4) + 1.3, 3.85, WALL + 0.02, '14181b');
  k.mat('pleister').block(c.s(4.4) - 1.7, 4.3, 0, c.s(4.4) + 1.7, 4.55, WALL + 0.8, '6b4a3c'); // balkonplaat
  k.mat('ijzer').block(c.s(4.4) - 1.7, 4.55, WALL + 0.74, c.s(4.4) + 1.7, 5.45, WALL + 0.78, '1c1d1f');
});

// ── Astraat 2, noordgevel aan de Astraat (11,4 m): gezien alleen de rechterrand (één hoog raam met oker kozijn); indeling geschat naar de oostgevel. ──
const gN = gevel('0014100010958170', [-505.5, 311.8], [-494.1, 312.7]);
gevelHuis('as2-noord', gN, { grond: [1.7, 4.4, 7.1, 9.8], boven: [1.7, 4.4, 7.1, 9.8] }, (c) => {
  onderbouw(c, [[1.7, 1.15], [4.4, 1.15], [7.1, 1.15], [9.8, 1.15]]);
  for (const x of [1.7, 4.4, 7.1, 9.8]) { omlijst(c, x, 0.95, 3.45, 1.15); omlijst(c, x, 4.85, 7.55, 1.15); omlijst(c, x, 8.65, 11.0, 1.0, 0.12); }
});

const delen = [
  { knoop: 'as2-oost', bag: '0014100010958170', gevel: gO },
  { knoop: 'as2-noord', bag: '0014100010958170', gevel: gN },
];
save('pottebakkersrijge-1', k, delen, { bron: 'docs/panden/pottebakkersrijge-1.md', append: true });
for (const dl of delen) console.log(dl.knoop, dl.gevel.breedte.toFixed(2), 'uit', dl.gevel.uit.toFixed(2));
