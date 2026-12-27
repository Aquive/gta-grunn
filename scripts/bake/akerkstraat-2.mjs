// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkstraat, plak 2 (noordelijk deel). Westwand (even; gevels kijken naar het oosten): 8, 10, 12 (hoektegelpand), 14 (hoek Lutkenieuwstraat).
// Oostwand (oneven; gevels kijken naar het westen): 5, 7 (laag hoekpand, ook noordgevel). Nr. 5 en 7 liggen aan de oostkant, 5 ten zuiden van 7.
// Bakken: node scripts/bake/akerkstraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/akerkstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// Gemeten op bewolkte foto's (fotogemiddelde, `fotokleur.mjs` zonder `--zon`): nr. 12, 14 en de plinten op de dashcam 2021-06-22 met wb, nr. 8/10/5 op de telefoonfoto 2020-07-08 zonder wb; foto/vak/wb-vak per kleur in docs/panden/akerkstraat-2.md. Nr. 7 = nr. 5 en nr. 10 = nr. 8 (geschat).
const KLEUR = {
  b12: '80534e', tegel12: '6d6562', b10: '6c5444', plint10: '5e5c5b', b8: '6c5444', b5: '907d73', b7: '907d73', b14: '60514c', plint14: '7e7f75',
  wit: 'ece8de', zwart: '25272b', marine: '1f2740', dak: '606068',
};
const GLAS = '1d2328';
const L0 = 0.01;

const deur = (c, x, w, h, { kozijn = KLEUR.wit, paneel = KLEUR.zwart, boven = 0, arch = 0 } = {}) => {
  k.mat('schrijnwerk').block(c.s(x) - w / 2 - 0.1, 0, WALL, c.s(x) + w / 2 + 0.1, h + 0.1 + boven, WALL + 0.06, kozijn);
  k.block(c.s(x) - w / 2, 0, WALL + 0.06, c.s(x) + w / 2, h, WALL + 0.1, paneel);
  if (boven) k.pane(c.s(x), h + 0.1, h + 0.05 + boven, w, { z: WALL + 0.07, colour: kozijn, glass: GLAS, cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
};
const plint = (c, h, col, mat = 'natuursteen') => k.mat(mat).block(c.L + L0, 0, 0, c.R - L0, h, WALL + 0.05, col);
const band = (c, y, h, col = 'a89f94') => k.mat('natuursteen').block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + 0.05, col);

// ── Akerkstraat 8 (BAG 0014100010949396, 7,65 m, BAG h 10,06; 1860): donkere baksteen met witte hoge ramen en zwarte roeden, twee zwarte deuren met witte omlijsting en bovenlicht, ruim raam met vitrage.
//    Gezien: Mapillary dashcam 2021-06-22 17:39:52/54 (2599110653727233, 117250517245585: rechterrand) en 2020-07-08 (m463832818037990: twee deuren en een groot raam met vitrage, zuid → noord); verdeling geschat.
const g8 = gevel('0014100010949396', [-289.7, 245.7], [-287.4, 253]);
huis(k, {
  knoop: 'as8-oost', W: g8.breedte, mat: 'baksteen', col: KLEUR.b8, eave: 9.0, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 2.9, cols: [6.2], w: 1.6, rows: 3, paneO: { colour: KLEUR.wit, cols: 2 } },
    { y0: 3.9, y1: 6.2, cols: [1.4, 3.7, 6.0], w: 1.1, rows: 5, paneO: { colour: KLEUR.zwart, cols: 2 } },
    { y0: 6.9, y1: 8.6, cols: [1.4, 3.7, 6.0], w: 1.0, rows: 4, paneO: { colour: KLEUR.zwart, cols: 2 } },
  ],
  roof: { y0: 9.1, y1: 10.6, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    band(c, 3.5, 0.14); band(c, 6.55, 0.14);
    deur(c, 1.2, 0.95, 2.3, { boven: 0.45 }); deur(c, 3.0, 0.95, 2.3, { boven: 0.45 });
  },
});

// ── Akerkstraat 10 (BAG 0014100010949389, 5,03 m, BAG h 10,23; 1923): winkelpui met wit kozijn en bovenlichtroeden op een donkere plint, zwarte deur met witte omlijsting; baksteen met witte ramen erboven.
//    Gezien: Mapillary dashcam 2021-06-22 17:39:50 (1772457276258454: rechterkant; zwarte deur zuid, winkelraam noord); bovenverdiepingen geschat (alleen de rand gezien), baksteenkleur = die van nr. 8 (geschat).
const g10 = gevel('0014100010949389', [-291.2, 240.9], [-289.7, 245.7]);
huis(k, {
  knoop: 'as10-oost', W: g10.breedte, mat: 'baksteen', col: KLEUR.b10, eave: 9.0, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 3.8, y1: 6.2, cols: [1.3, 3.7], w: 1.1, rows: 5, paneO: { colour: KLEUR.wit, cols: 2 } },
    { y0: 6.8, y1: 8.5, cols: [1.3, 3.7], w: 1.1, rows: 4, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 9.1, y1: 10.8, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    plint(c, 0.9, KLEUR.plint10, 'baksteen');
    band(c, 3.45, 0.12, KLEUR.wit);
    // winkelpui: wit kozijn met bovenlichtroeden
    k.mat('schrijnwerk').block(c.s(1.95), 0.9, WALL, c.R - 0.15, 3.4, WALL + 0.05, KLEUR.wit);
    k.pane(c.s(3.4), 1.0, 2.35, 2.7, { z: WALL + 0.06, colour: KLEUR.wit, glass: GLAS, cols: 2, rows: 1, frame: 0.06, depth: 0.05 });
    k.pane(c.s(3.4), 2.4, 3.3, 2.7, { z: WALL + 0.06, colour: KLEUR.wit, glass: GLAS, cols: 6, rows: 2, frame: 0.05, depth: 0.05 });
    deur(c, 0.95, 0.95, 2.3, { boven: 0.5 });
  },
});

// ── Akerkstraat 12 (BAG 0014100010913993, 7,65 m, BAG h 9,37; 1930): bruinrode baksteen op een grijze tegelplint (glazuurtegels, ca. 2,9 m), groot winkelraam (Hub Groningen / Thuisbezorgd.nl, oranje uithangbord) en twee marineblauwe deuren met witte omlijsting en bovenlicht; erboven een witte luifelrand en witte ramen.
//    Gezien: Mapillary dashcam 2021-06-22 17:39:46/48 (790639644983520, 218982920046174) en 2020-07-08 (m874177589829709, m493435772090630); de ramen erboven schuin gezien (geschat).
const g12 = gevel('0014100010913993', [-292.7, 233.4], [-291.2, 240.9]);
huis(k, {
  knoop: 'as12-oost', W: g12.breedte, mat: 'baksteen', col: KLEUR.b12, eave: 8.3, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 3.9, y1: 6.1, cols: [1.7, 5.4], w: 1.3, rows: 5, paneO: { colour: KLEUR.wit, cols: 2 } },
    { y0: 6.8, y1: 8.0, cols: [1.7, 5.4], w: 1.2, rows: 3, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 8.4, y1: 9.9, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    plint(c, 2.9, KLEUR.tegel12, 'natuursteen');
    // groot winkelraam links (zuidkant), twee marineblauwe deuren rechts
    k.mat('schrijnwerk').block(c.s(0.2), 0.9, WALL + 0.05, c.s(3.5), 2.75, WALL + 0.1, KLEUR.wit);
    k.pane(c.s(1.85), 1.0, 2.65, 3.1, { z: WALL + 0.11, colour: KLEUR.wit, glass: '27323f', cols: 1, rows: 1, frame: 0.06, depth: 0.05 });
    deur(c, 4.9, 1.0, 2.3, { boven: 0.45, paneel: KLEUR.marine });
    deur(c, 6.7, 0.95, 2.3, { boven: 0.45, paneel: KLEUR.marine });
    // witte luifel- en vensterrand boven de pui
    k.mat('pleister').block(c.L - 0.03, 2.9, 0, c.R + 0.03, 3.1, WALL + 0.35, KLEUR.wit);
    merkUithang(k, 'Thuisbezorgd', { x: c.s(0.7), y: 3.3, z: WALL, w: 0.9, h: 0.6, d: 0.07, uit: 0.1, tekst: 'Thuisbezorgd.nl', bg: 'f36c21', fg: 'ffffff', font: 'archivo', frac: 0.4 });
  },
});

// ── Akerkstraat 14 (BAG 0014100010942203, oostgevel 6,42 m, BAG h 8,61; 1890; ook Lutkenieuwstraat 9n, 15a): baksteen met hoge witte boogramen en baksteenbogen, zwarte ronde muurankers, grijze cementplint, boogdeur met witte omlijsting.
//    Gezien: Mapillary dashcam 2021-06-22 17:39:46 (790639644983520: rechts) en 2020-07-08 (m493435772090630, m176869487657254); noordgevel (11,63 m) niet gezien, daarom alleen de oostgevel; verdeling geschat.
const g14 = gevel('0014100010942203', [-289.8, 225], [-291.8, 231.1]);
huis(k, {
  knoop: 'as14-oost', W: g14.breedte, mat: 'baksteen', col: KLEUR.b14, eave: 7.9, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 0.95, y1: 2.9, cols: [1.1, 3.1], w: 1.1, arch: 0.4, rows: 4, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.4 } },
    { y0: 3.7, y1: 6.0, cols: [1.1, 3.1, 5.2], w: 1.1, arch: 0.4, rows: 5, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.4 } },
    { y0: 6.6, y1: 7.6, cols: [1.1, 3.1, 5.2], w: 0.9, rows: 2, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 8.0, y1: 9.3, diep: 5, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    plint(c, 0.9, KLEUR.plint14, 'natuursteen');
    deur(c, 5.2, 1.0, 2.35, { boven: 0.0 });
    k.mat('ijzer'); for (const x of [2.1, 4.15]) for (const y of [3.4, 6.35]) k.block(c.s(x) - 0.09, y, WALL, c.s(x) + 0.09, y + 0.18, WALL + 0.05, '1c1c1e'); // muurankers
    band(c, 7.8, 0.14, 'c9c8c1');
  },
});

// ── Akerkstraat 5 (BAG 0014100010942200, 8,13 m westgevel, BAG h 9,34; 1860): baksteen met brede boogopening (zwarte garagedeur met wit meerruits raam erboven), zwarte deur en boogramen met witte omlijsting.
//    Gezien: Mapillary dashcam 2021-06-22 17:39:52 (2599110653727233: linkerrand) en 2020-07-08 (m463832818037990); geschat (alleen schuin vanaf het noorden).
const g5 = gevel('0014100010942200', [-284.7, 239.5], [-282.8, 247.4]);
huis(k, {
  knoop: 'as5-west', W: g5.breedte, mat: 'baksteen', col: KLEUR.b5, eave: 8.3, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 2.9, cols: [6.9], w: 1.0, arch: 0.35, rows: 4, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.35 } },
    { y0: 3.9, y1: 6.2, cols: [1.6, 4.4, 6.9], w: 1.0, arch: 0.35, rows: 5, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.35 } },
    { y0: 6.9, y1: 8.0, cols: [1.6, 4.4, 6.9], w: 0.9, rows: 3, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 8.4, y1: 9.7, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    // garagedeur: boogopening (zwart) met wit raam erboven
    k.mat('schrijnwerk').block(c.s(0.4), 0, WALL, c.s(3.2), 3.0, WALL + 0.06, KLEUR.wit);
    k.block(c.s(0.55), 0, WALL + 0.06, c.s(3.05), 2.6, WALL + 0.1, KLEUR.zwart);
    k.pane(c.s(1.8), 2.65, 3.4, 2.5, { z: WALL + 0.07, colour: KLEUR.wit, glass: GLAS, cols: 4, rows: 1, frame: 0.05, depth: 0.05 });
    deur(c, 5.0, 0.95, 2.3, { boven: 0.45 });
    band(c, 3.5, 0.14);
  },
});

// ── Akerkstraat 7 (BAG 0014100010935102, 4,90 m westgevel + 9,22 m noordgevel, BAG h 6,95; 1947): laag baksteenpand van twee lagen met witte ramen; op de noordgevel een geel bord HEYKENS boven witte dubbele deuren.
//    Gezien: Mapillary dashcam 2021-04-20 13:38:37 (317767353058019: noordgevel schuin, HEYKENS-bord) en 2021-06-22 (1772457276258454: de westgevel linksvoor); alle maten geschat.
const g7w = gevel('0014100010935102', [-285.9, 233.6], [-284.9, 238.4]);
const g7n = gevel('0014100010935102', [-285.8, 233.2], [-276.8, 231.2]);
huis(k, {
  knoop: 'as7-west', W: g7w.breedte, mat: 'baksteen', col: KLEUR.b7, eave: 6.0, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 2.8, cols: [1.4], w: 1.1, rows: 4, paneO: { colour: KLEUR.wit, cols: 2 } },
    { y0: 3.6, y1: 5.3, cols: [1.4, 3.5], w: 1.0, rows: 4, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 6.1, y1: 7.2, diep: 4, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => { deur(c, 3.5, 0.95, 2.3, { boven: 0.4 }); },
});
huis(k, {
  knoop: 'as7-noord', W: g7n.breedte, mat: 'baksteen', col: KLEUR.b7, eave: 6.0, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 3.6, y1: 5.3, cols: [1.5, 3.9, 6.3, 8.2], w: 1.1, rows: 4, paneO: { colour: KLEUR.wit, cols: 2 } },
    { y0: 1.0, y1: 2.6, cols: [1.5, 3.8], w: 1.2, rows: 3, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 6.1, y1: 7.2, diep: 4, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(6.4) - 1.0, 0, WALL, c.s(6.4) + 1.0, 2.9, WALL + 0.06, KLEUR.wit); // witte dubbele deur
    k.block(c.s(6.4) - 0.85, 0, WALL + 0.06, c.s(6.4) + 0.85, 2.6, WALL + 0.1, 'f2efe6');
    k.block(c.s(6.4) - 0.03, 0, WALL + 0.1, c.s(6.4) + 0.03, 2.6, WALL + 0.12, KLEUR.wit);
    merkBord(k, 'Heykens', { x: c.s(5.0), y: 2.95, z: WALL + 0.03, w: 6.4, h: 0.55, tekst: 'HEYKENS', bord: true, bg: 'f0c419', fg: '151717', font: 'archivo', frac: 0.7, bordDiepte: 0.06, pad: 0.4 });
  },
});

const delen = [
  { knoop: 'as8-oost', bag: '0014100010949396', gevel: g8 },
  { knoop: 'as10-oost', bag: '0014100010949389', gevel: g10 },
  { knoop: 'as12-oost', bag: '0014100010913993', gevel: g12 },
  { knoop: 'as14-oost', bag: '0014100010942203', gevel: g14 },
  { knoop: 'as5-west', bag: '0014100010942200', gevel: g5 },
  { knoop: 'as7-west', bag: '0014100010935102', gevel: g7w },
  { knoop: 'as7-noord', bag: '0014100010935102', gevel: g7n },
];
save('akerkstraat-2', k, delen, { bron: 'docs/panden/akerkstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
