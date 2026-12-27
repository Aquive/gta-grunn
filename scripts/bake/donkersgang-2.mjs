// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Donkersgang, plak 2 = westwand Oosterstraat 29, 31, 33 (gevels kijken naar het oosten, links = zuid). BAG 0014100010951594
// (Oosterstraat 29-1 / Gelkingestraat 36) is niet gebakken: geen identificeerbare foto, zie docs/panden/donkersgang-2.md.
// Bakken: node scripts/bake/donkersgang-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/donkersgang-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, letters, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// ── Oosterstraat 33 (BAG 0014100010913533, 8,1 m, BAG h 11,91; rijksmonument 18603, midden 18e eeuw): donkere baksteen, okergele kozijnen met roeden, twee hoge lagen en een lage tweede verdieping, kroonlijst met consoles (Lodewijk XV), schilddak, stoep met balies.
//    Kleur gemeten: Mapillary 765809774122494 (2020-06-20, zon, schuin ±53°; koele telefoonfoto, geen wit anker → geschat): baksteen vak 300,367,44,333 --zon → #3e3635 (vak 67,111,111,133: #453d3c); okerkozijn vak 22,330,40,350 --zon → #5c503d.
//    Schuin gezien: drie assen (twee ramen en deur rechts), hoogtes uit de foto, bovenste laag geschat. ──
const g33 = gevel('0014100010913533', [213.5, 242.2], [210.2, 234.8]);
const OKER = '5c503d';
huis(k, {
  knoop: 'ds33-voor', W: g33.breedte, mat: 'baksteen', col: '3e3635', eave: 9.0, winCol: OKER, glass: '1d2328',
  rows: [
    { y0: 0.7, y1: 3.4, cols: [1.3, 3.9], w: 1.25, rows: 6, paneO: { colour: OKER, cols: 2 } },
    { y0: 0.55, y1: 3.2, cols: [6.4], w: 1.1, sill: false, rows: 4, paneO: { colour: OKER, glass: '25282b', cols: 1 } },
    { y0: 4.3, y1: 6.9, cols: [1.3, 3.9, 6.4], w: 1.25, rows: 6, paneO: { colour: OKER, cols: 2 } },
    { y0: 7.6, y1: 8.7, cols: [1.3, 3.9, 6.4], w: 1.1, rows: 3, paneO: { colour: OKER, cols: 2 } },
  ],
  cornice: { y: 9.0, col: OKER, big: 1.3 },
  roof: { y0: 9.3, y1: 11.9, diep: 8, col: '4c4f55', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen');
    for (let x = 0.5; x < c.W - 0.3; x += 1.4) k.block(c.s(x), 8.55, 0, c.s(x) + 0.22, 8.98, WALL + 0.26, OKER); // consoles
    k.block(c.L, 0, 0, c.s(0.3), 3.6, WALL + 0.07, '75624e'); // hoekblok (natuursteen, geschat)
    // stoep met balies: vier palen met ijzeren hek
    k.block(c.L, 0, WALL, c.R, 0.45, WALL + 0.9, '8c8780');
    for (const x of [0.2, 2.9, 5.5, c.W - 0.2]) k.block(c.s(x) - 0.1, 0.45, WALL + 0.75, c.s(x) + 0.1, 1.15, WALL + 0.9, '8c8780');
    k.mat('ijzer');
    for (let x = 0.4; x < c.W - 0.3; x += 0.2) k.rod([c.s(x), 0.5, WALL + 0.83], [c.s(x), 1.05, WALL + 0.83], 0.012, '1c1c1e', { n: 4 });
    k.block(c.L + 0.2, 1.05, WALL + 0.8, c.R - 0.2, 1.1, WALL + 0.86, '1c1c1e');
  },
});

// ── Oosterstraat 31 (BAG 0014100010923273, 5,6 m, BAG h 10,48; 19e eeuw, rijksmonument 18602): smal pand met gepleisterde, crèmekleurige lijstgevel, hoge vensters met sierbogen met schelpvullingen boven de eerste verdieping, rechte kroonlijst; beneden een winkel (Bas Optiek) met oranje luifel.
//    Kleur gemeten: Mapillary 765809774122494 (2020-06-20, zon), pleister vak 540,160,60,170 --zon --wb 565,368,50,10 (wit bord MAD in dezelfde zon, niet perfect neutraal: geschat) → #827770 (zonder wb #767884); luifel vak 570,520,70,60 --zon → #9d6a5c.
//    Schuin gezien (Mapillary 765809774122494, 357461605792405): twee assen, hoogtes uit de foto; de sierbogen zijn eenvoudig nagemaakt. ──
const g31 = gevel('0014100010923273', [210.3, 234.1], [208, 229]);
const CR = 'e8e4d8';
huis(k, {
  knoop: 'ds31-voor', W: g31.breedte, mat: 'pleister', col: '827770', eave: 9.4, winCol: CR, glass: '1d2328', puiH: 3.4,
  rows: [
    { y0: 4.3, y1: 7.0, cols: [1.5, 4.1], w: 1.15, rows: 5, paneO: { colour: CR, cols: 2 } },
    { y0: 7.7, y1: 9.0, cols: [1.5, 4.1], w: 1.0, arch: 0.3, rows: 3, paneO: { colour: CR, arched: 0.3 } },
  ],
  cornice: { y: 9.4, col: CR, big: 1.5 },
  roof: { y0: 9.9, y1: 10.5, diep: 8, col: '4c4f55', uit: 0.2 },
  pui: (c) => {
    k.mat('schrijnwerk');
    k.pane(c.s(1.9), 0.1, 3.3, 3.1, { z: WALL, colour: '2a2c2f', glass: '3d3f42', cols: 2, rows: 2, frame: 0.07, depth: 0.08 });
    k.pane(c.s(4.7), 0.1, 3.3, 1.2, { z: WALL, colour: '2a2c2f', glass: '4b4f55', cols: 1, rows: 3, frame: 0.07, depth: 0.08 });
  },
  extra: (c) => {
    // oranje luifel (schuin) met voorrand en opschrift
    const AW = '9d6a5c';
    k.mat('schrijnwerk');
    const q = [[c.L, 3.6, WALL], [c.R, 3.6, WALL], [c.R, 2.9, WALL + 1.3], [c.L, 2.9, WALL + 1.3]];
    k.add(q, [[0, 1, 2, 3]], AW); k.add([...q].reverse(), [[0, 1, 2, 3]], AW);
    k.block(c.L, 2.5, WALL + 1.28, c.R, 2.95, WALL + 1.34, AW);
    k.mat('neon');
    letters(k, 'bas optiek', 0, 2.72, WALL + 1.35, 3.4, 0.3, { font: 'archivo', colour: '2a1d18', depth: 0.02 });
    k.mat('natuursteen').block(c.L, 4.1, 0, c.R, 4.3, WALL + 0.12, CR); // lijst boven de pui
  },
});

// ── Oosterstraat 29 (BAG 0014100010923271, 8,9 m, BAG h 10,36; 1650, rijksmonument 18601): vier traveeën, twee verdiepingen met acht vensters, rococo-kroonlijst met vijf consoles, natuurstenen hoekblokken, dwars schilddak; beneden crème winkelpui (Betties Creative Casuals) met vele ruitjes en zwart uithangbord.
//    Kleur gemeten: Mapillary 765809774122494 (2020-06-20, zon, schuin): baksteen vak 730,270,40,120 --zon → #6d635f; hoekblok vak 713,250,25,300 --zon → #75624e. Pui en kozijnen niet gemeten (crème 'e8e4d8' geschat).
//    Schuin gezien; assen uit RCE (vier traveeën); hoogtes uit de foto. ──
const g29 = gevel('0014100010923271', [207.1, 227.2], [203.6, 219]);
const XS29 = [1.1, 3.35, 5.6, 7.85];
huis(k, {
  knoop: 'ds29-voor', W: g29.breedte, mat: 'baksteen', col: '6d635f', eave: 9.3, winCol: CR, glass: '1d2328', puiH: 3.5,
  rows: [
    { y0: 4.3, y1: 6.8, cols: XS29, w: 1.0, rows: 6, paneO: { colour: CR, cols: 2 } },
    { y0: 7.4, y1: 8.9, cols: XS29, w: 1.0, rows: 3, paneO: { colour: CR, cols: 2 } },
  ],
  cornice: { y: 9.3, col: CR, big: 1.6 },
  roof: { y0: 9.9, y1: 10.4, diep: 8, col: '4c4f55', uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk');
    k.pane(c.s(2.3), 0.1, 3.4, 4.0, { z: WALL, colour: CR, glass: '34383a', cols: 5, rows: 4, frame: 0.06, depth: 0.08, bar: 0.03 });
    k.pane(c.s(6.5), 0.1, 3.4, 3.4, { z: WALL, colour: CR, glass: '34383a', cols: 4, rows: 4, frame: 0.06, depth: 0.08, bar: 0.03 });
  },
  extra: (c) => {
    k.mat('natuursteen');
    for (let i = 0; i < 5; i++) k.block(c.s(0.5 + i * 1.97), 8.75, 0, c.s(0.5 + i * 1.97) + 0.25, 9.28, WALL + 0.3, CR); // rococo-consoles (vereenvoudigd)
    for (let y = 0.2; y < 9.0; y += 0.9) { k.block(c.L, y, 0, c.s(0.35), y + 0.45, WALL + 0.05, '75624e'); k.block(c.R - 0.35, y + 0.45, 0, c.R, y + 0.9, WALL + 0.05, '75624e'); } // hoekblokken
    k.block(c.L, 3.5, 0, c.R, 3.7, WALL + 0.1, CR); // lijst boven de pui
    merkUithang(k, 'Betties', { x: c.s(3.3), y: 2.4, z: WALL + 0.5, w: 0.7, h: 0.7, tekst: 'SB', bg: '151515', fg: 'f2f2f2', font: 'archivoBlack', frac: 0.55 });
  },
});

const delen = [
  { knoop: 'ds33-voor', bag: '0014100010913533', gevel: g33 },
  { knoop: 'ds31-voor', bag: '0014100010923273', gevel: g31 },
  { knoop: 'ds29-voor', bag: '0014100010923271', gevel: g29 },
];
save('donkersgang-2', k, delen, { bron: 'docs/panden/donkersgang-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
