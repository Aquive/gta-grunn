// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oosterstraat, plak 3. Westwand (kijkt naar het westen, links = zuid): 45, 43, 41. Oostwand (kijkt naar het oosten, links = noord): 44, 42, 40.
// Bakken: node scripts/bake/oosterstraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oosterstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkBord, merkUithang, merkVerticaal, schild, schijf } from './merk.mjs';
import { huis, zuinigePane, rect, WALL } from './huisKit.mjs';

const k = createKit();
await loadMerkFonts();
zuinigePane(k);
const WIT = 'e9e4d6', GLAS = '1f282c', DAK = '2a2e33', ZWART = '1c1c1e';

/** Rond uithangbord haaks op de gevel (blauw met witte rand en oranje ring, zoals Vera). */
const vera = (xs, yc, uit) => {
  k.mat('schrijnwerk').block(xs - 0.1, yc - 0.55, WALL, xs + 0.1, yc + 0.55, WALL + 0.14, 'd8d8d4'); // ophangarm/steun
  for (const side of [1, -1]) k.at({ x: xs + side * 0.1, y: 0, z: WALL + uit, yaw: (side * Math.PI) / 2 }, () => {
    k.mat('schrijnwerk'); schijf(k, 0, yc, 0, 0.6, 'f2f2ee', 0.02);
    k.mat('neon'); schijf(k, 0, yc, 0.02, 0.52, 'e0643a', 0.005); schijf(k, 0, yc, 0.025, 0.47, '1a5aa8', 0.005);
    letters(k, 'vera', 0, yc, 0.032, 0.62, 0.3, { font: 'archivoBlack', colour: 'f2f2ee', depth: 0.01 });
  });
};
/** Puntgevel (driehoek) boven de goot. */
const punt = (c, mat, y0, top, col, inset = 0.1) => k.mat(mat).slab([[c.L + inset, y0], [c.R - inset, y0], [(c.L + c.R) / 2, top]], 0, WALL, col);

// ── Oosterstraat 45 (BAG 0014100010918411, 7,0 m): herenmodezaak. Onder een zwart omlijst glazen portaal (volle breedte, lichtblauwe fries met tekst
//    'voor de man die het aantrekt', verticaal bord MANNENMODE), erboven twee lagen grijsgroene (salie) horizontale beplanking met witte schuifvensters.
//    Kleur gemeten: Mapillary 486182859255590 (2020-07-01), vak 622,160,20,200, --zon --wb 601,230,8,160 (wit kozijn) → #8a8d89. Pui gezien; hoogtes geschat (BAG 12,5 m). ──
const g45 = gevel('0014100010918411', [228.2, 277.4], [225.4, 271.0]);
huis(k, {
  knoop: 'o45-voor', W: g45.breedte, mat: 'pleister', col: '8a8d89', eave: 12.0, puiH: 4.9,
  rows: [{ y0: 5.5, y1: 8.1, cols: [1.75, 5.25], w: 1.2, rows: 4 }, { y0: 8.8, y1: 11.3, cols: [1.75, 5.25], w: 1.2, rows: 4 }],
  roof: { y0: 12.0, y1: 13.2, diep: 5, col: DAK, uit: 0.25 },
  pui: (c) => {
    k.mat('schrijnwerk');
    k.block(c.L + 0.01, 0, 0, c.L + 0.55, 4.95, WALL + 0.12, ZWART); k.block(c.R - 0.55, 0, 0, c.R - 0.01, 4.95, WALL + 0.12, ZWART); // zwart portaal
    k.block(c.L + 0.01, 4.15, 0, c.R - 0.01, 4.95, WALL + 0.12, ZWART);
    k.block(c.L + 0.01, 0, 0, c.R - 0.01, 0.35, WALL + 0.08, ZWART);
    k.pane(c.s(c.W / 2), 0.35, 3.3, c.W - 1.3, { z: WALL - 0.06, colour: '23262a', glass: '2f3d44', cols: 4, rows: 1, frame: 0.07, depth: 0.1 });
    k.mat('pleister').block(c.L + 0.55, 3.3, 0, c.R - 0.55, 4.15, WALL + 0.06, 'c9d6dc'); // lichtblauwe fries
    letters(k, 'voor de man die het aantrekt', c.s(c.W / 2), 3.72, WALL + 0.08, c.W - 1.6, 0.3, { font: 'archivo', colour: '5b6a72', depth: 0.02 });
    merkVerticaal(k, 'Mannenmode', { x: c.R - 0.22, y: 1.4, z: WALL + 0.12, w: 0.34, h: 2.3, tekst: 'MANNENMODE', fg: 'f2f0ea', bg: '7a2a2a', font: 'archivoBlack', d: 0.05 });
  },
});

// ── Oosterstraat 43 (BAG 0014100010918410, 7,2 m): smal donkerrood baksteen puntgevel (rode pannen), witte schuiframen, drie lagen; zwarte pui met rood
//    schild MF Horeca (personeelsdiensten). Kleur gemeten: Mapillary 1123837948095709 (2020-06-17), vak 305,40,25,180, --zon --wb 1830,350,10,100 (wit kozijn oostwand) → #453938.
//    Pui, schild en vensters gezien; maten/aantal ramen deels geschat. ──
const g43 = gevel('0014100010918410', [225.2, 270.8], [222.6, 264.1]);
huis(k, {
  knoop: 'o43-voor', W: g43.breedte, mat: 'baksteen', col: '453938', eave: 9.6, puiH: 3.9,
  rows: [{ y0: 4.5, y1: 7.0, cols: [1.3, 3.6, 5.9], w: 1.05, rows: 4 }, { y0: 7.7, y1: 9.2, cols: [1.9, 5.1], w: 0.8, rows: 3 }],
  roof: { y0: 9.6, y1: 12.6, diep: 8, col: '9a4a30', uit: 0.15 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.5, WALL + 0.06, '2a2a2d'); // plint
    k.mat('schrijnwerk').block(c.L + 0.01, 3.0, 0, c.R - 0.01, 3.95, WALL + 0.1, '26272b'); // fries
    letters(k, 'personeelsdiensten', c.s(3.2), 3.45, WALL + 0.12, 3.8, 0.28, { font: 'archivo', colour: 'e8e8e4', depth: 0.02 });
    k.pane(c.s(2.7), 0.5, 2.9, 4.6, { z: WALL - 0.06, colour: '1c1c1e', glass: '1a1d20', cols: 4, rows: 2, frame: 0.07, depth: 0.1 });
    k.pane(c.s(6.2), 0.15, 2.9, 1.1, { z: WALL - 0.06, colour: '1c1c1e', glass: '1a1d20', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 0.9, panelColour: '1c1c1e' });
    // rood MF-schild (haaks, links boven de deur)
    for (const side of [1, -1]) k.at({ x: c.s(0.45) + side * 0.06, y: 0, z: WALL + 0.45, yaw: (side * Math.PI) / 2 }, () => {
      k.mat('neon'); schild(k, 0, 3.2, 0, 0.85, 0.7, 'c8202a', 0.03); letters(k, 'MF', 0, 3.55, 0.035, 0.5, 0.26, { font: 'archivoBlack', colour: 'f4f4f0', depth: 0.01 });
    });
  },
  extra: (c) => {
    punt(c, 'baksteen', 9.6, 12.7, '453938', 0.05);
    k.pane(c.s(3.6), 10.1, 11.4, 0.7, { z: WALL - 0.06, colour: WIT, glass: GLAS, cols: 1, rows: 2 });
  },
});

// ── Oosterstraat 41 (BAG 0014100010953818, 7,4 m; deel van een lang perceel tot de Gelkingestraat): Reshare Store. Donkergrijze pui met gele
//    boogomlijsting rond de ingang, erboven een hoge crème gepleisterde gevel (drie lagen, glas-in-lood bovenlichten, kroonlijst). Kleur gemeten: Mapillary
//    536804857482224 (2020-06-06, bewolkt), vak 160,90,100,130, --wb 1895,200,12,200 (wit kozijn) → #afa9a5. Opvallend: de gevel is veel hoger dan de BAG-hoogte (6,4 m):
//    de foto toont ±13 m; hier 13,2 m. Gezien: pui en gevel; vensterverdeling geschat. ──
const g41 = gevel('0014100010953818', [222.6, 264.1], [219.9, 257.2]);
huis(k, {
  knoop: 'o41-voor', W: g41.breedte, mat: 'pleister', col: 'afa9a5', eave: 13.2, puiH: 4.3,
  rows: [4.9, 8.2, 11.0].map((y0, i) => ({ y0, y1: y0 + (i === 2 ? 2.0 : 2.5), cols: [1.1, 3.7, 6.2], w: 1.15, rows: 4, paneO: { colour: 'f2eee2', glass: '23282c' } })),
  cornice: { y: 13.0, col: 'cfc9bb', big: 1.1 },
  roof: { y0: 13.2, y1: 14.2, diep: 6, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 4.4, WALL + 0.06, '4a4c50'); // donkergrijs pui-vlak
    k.block(c.L + 1.7, 0, WALL, c.R - 0.7, 3.5, WALL + 0.55, 'e2b52a'); // gele boogomlijsting (portiek)
    k.pane(c.s(3.9), 0.3, 3.1, 3.3, { z: WALL + 0.1, colour: '2a2a2e', glass: '33383c', cols: 3, rows: 1, frame: 0.07, depth: 0.1 });
    k.mat('schrijnwerk').block(c.L + 0.01, 3.5, WALL + 0.06, c.R - 0.01, 4.4, WALL + 0.12, '3e4044'); // fascia
    letters(k, 'RESHARE STORE', c.s(2.3), 3.95, WALL + 0.14, 2.9, 0.34, { font: 'archivo', colour: 'dedcd6', depth: 0.02 });
    merkUithang(k, 'Reshare', { x: c.s(0.55), y: 3.4, z: WALL, w: 0.9, h: 0.5, d: 0.08, uit: 0.05, tekst: 'RESHARE\nSTORE', fg: '5b6a1a', bg: 'e9d94a', font: 'archivo', frac: 0.5 });
  },
});

// ── Oosterstraat 44 (BAG 0014100010953685, 10,2 m; RCE 18608): drie traveeën rood baksteen met hoge schuiframen in gele omlijsting en groene kozijnen,
//    donkere geschulpte zonneschermen, hoge stoep (bordes) met smeedijzeren hek; rond blauw bord Vera. Kleur gemeten: Mapillary 1218050865318119 (2020-07-01),
//    vak 1793,520,40,100, --zon --wb 1410,380,10,110 (wit kozijn van 42) → #614842. Gezien: kleur, bordes, ramen; hoogtes geschat. ──
const g44 = gevel('0014100010953685', [234.0, 257.0], [238.0, 266.4]);
const GEEL = 'd9c56e';
huis(k, {
  knoop: 'o44-voor', W: g44.breedte, mat: 'baksteen', col: '614842', eave: 10.2, puiH: 0,
  rows: [
    { y0: 0.4, y1: 1.5, cols: [1.7, 5.1, 8.5], w: 1.0, rows: 2, paneO: { colour: '2c3a32', glass: '14181a' } },
    { y0: 2.2, y1: 4.8, cols: [1.7, 5.1, 8.5], w: 1.4, rows: 5, paneO: { colour: '2f4a3a', glass: '1d2326', cols: 2 } },
    { y0: 5.5, y1: 7.9, cols: [1.7, 5.1, 8.5], w: 1.3, rows: 4, paneO: { colour: '2f4a3a', glass: '1d2326', cols: 2 } },
    { y0: 8.4, y1: 9.8, cols: [1.7, 5.1, 8.5], w: 1.1, rows: 3, paneO: { colour: '2f4a3a', glass: '1d2326' } },
  ],
  cornice: { y: 9.9, col: 'cfc6a8', big: 1.0 },
  roof: { y0: 10.2, y1: 11.4, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister'); // gele omlijsting rond de grote ramen
    for (const [y0, y1, w] of [[2.2, 4.8, 1.4], [5.5, 7.9, 1.3]]) for (const x of [1.7, 5.1, 8.5]) {
      k.block(c.s(x) - w / 2 - 0.2, y0, 0, c.s(x) - w / 2 - 0.03, y1 + 0.1, WALL + 0.05, GEEL); k.block(c.s(x) + w / 2 + 0.03, y0, 0, c.s(x) + w / 2 + 0.2, y1 + 0.1, WALL + 0.05, GEEL);
    }
    k.mat('schrijnwerk'); // donkere zonneschermen boven de ramen van de eerste en tweede laag
    for (const [y, w] of [[4.8, 1.5], [7.9, 1.4]]) for (const x of [1.7, 5.1, 8.5]) k.block(c.s(x) - w / 2, y - 0.5, WALL, c.s(x) + w / 2, y + 0.1, WALL + 0.45, '2a2f2c');
    // bordes en trap rechts (naar de deur van de derde travee), gele deur
    k.mat('natuursteen').block(c.s(7.0), 0, WALL, c.R - 0.01, 1.2, WALL + 1.7, 'a9a49a');
    for (const [i, d] of [[0, 0.55], [1, 1.05], [2, 1.55]]) k.block(c.s(5.9) + i * 0.35 - 0.2, 0, WALL, c.s(7.0) + 0.05, 0.4 + i * 0.4, WALL + d, 'a9a49a');
    k.mat('ijzer'); // smeedijzeren hek langs het bordes
    k.block(c.s(7.0), 1.2, WALL + 1.62, c.R - 0.01, 2.05, WALL + 1.68, ZWART); k.block(c.s(7.0), 1.2, WALL + 1.62, c.s(7.06), 2.05, WALL + 1.7, ZWART);
    k.block(c.L + 0.01, 0.0, WALL + 1.0, c.s(5.0), 0.04, WALL + 1.02, ZWART);
    vera(c.s(8.6), 3.4, 0.9);
  },
});

// ── Oosterstraat 42 (BAG 0014100010918292, 6,5 m, hoog): O'42 interieur. Zwart pui over twee lagen met brede etalage en bord O'42, erboven donkere baksteen met
//    witte schuiframen (drie lagen). Kleur gemeten: Mapillary 813302169287947 (schaduwmuur, bewolkt-modus), vak 1643,320,18,170, --wb 1676,280,8,130 (wit kozijn in de schaduw) → #594c4d.
//    Gezien: pui, bord en kleur; aantal lagen en hoogte geschat (BAG 14,3 m). ──
const g42 = gevel('0014100010918292', [231.4, 250.2], [234.0, 256.2]);
huis(k, {
  knoop: 'o42-voor', W: g42.breedte, mat: 'baksteen', col: '594c4d', eave: 13.8, puiH: 4.6,
  rows: [{ y0: 5.7, y1: 8.4, cols: [1.7, 4.8], w: 1.3, rows: 5 }, { y0: 9.2, y1: 11.9, cols: [1.7, 4.8], w: 1.3, rows: 5 }, { y0: 12.4, y1: 13.5, cols: [1.7, 4.8], w: 1.3, rows: 3 }],
  roof: { y0: 13.8, y1: 14.8, diep: 6, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 5.0, WALL + 0.06, '202022'); // zwart vlak over pui en fries
    k.pane(c.s(3.25), 0.4, 3.0, 5.3, { z: WALL - 0.06, colour: '2b2b2e', glass: '2a343a', cols: 4, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(3.25), 3.2, 4.4, 5.3, { z: WALL - 0.06, colour: '2b2b2e', glass: '2a343a', cols: 4, rows: 1, frame: 0.08, depth: 0.1 });
    merkUithang(k, "O'42", { x: c.s(5.7), y: 3.4, z: WALL, w: 1.0, h: 0.95, d: 0.08, uit: 0.08, tekst: "O'42", fg: 'f2f0ea', bg: '1a1a1c', font: 'archivoBlack', frac: 0.5 });
  },
});

// ── Oosterstraat 40 (BAG 0014100010946666, 5,2 m): smal pand met drie getoogde vensters per laag in donkerrode baksteen, donkergrijze pui. Kleur gemeten: Mapillary
//    813302169287947, vak 1524,550,8,80, bewolkt --wb 1676,280,8,130 → #615152 (smal vak). Naam uit OSM: Olijfboom Greek Canteen (niet op de foto gezien: bord geschat). ──
const g40 = gevel('0014100010946666', [228.6, 244.8], [230.6, 249.6]);
huis(k, {
  knoop: 'o40-voor', W: g40.breedte, mat: 'baksteen', col: '615152', eave: 8.5, puiH: 3.6,
  rows: [{ y0: 4.2, y1: 6.2, cols: [0.95, 2.6, 4.25], w: 0.85, arch: 0.4, rows: 3 }, { y0: 6.7, y1: 8.1, cols: [0.95, 2.6, 4.25], w: 0.85, arch: 0.4, rows: 2 }],
  roof: { y0: 8.5, y1: 9.5, diep: 6, col: DAK, uit: 0.2 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.4, WALL + 0.06, '2e2e32');
    k.pane(c.s(2.0), 0.4, 3.1, 2.7, { z: WALL - 0.06, colour: '26272b', glass: '1a1d20', cols: 2, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(4.2), 0.15, 3.1, 1.0, { z: WALL - 0.06, colour: '26272b', glass: '1a1d20', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 0.9, panelColour: '26272b' });
    merkBord(k, 'Olijfboom', { x: c.s(2.6), y: 3.1, z: WALL + 0.06, w: 3.6, h: 0.5, tekst: 'OLIJFBOOM GREEK CANTEEN', bg: '1f3b2a', fg: 'efeadb', font: 'archivo', frac: 0.5 });
  },
});

const delen = [
  { knoop: 'o45-voor', bag: '0014100010918411', gevel: g45 },
  { knoop: 'o43-voor', bag: '0014100010918410', gevel: g43 },
  { knoop: 'o41-voor', bag: '0014100010953818', gevel: g41 },
  { knoop: 'o44-voor', bag: '0014100010953685', gevel: g44 },
  { knoop: 'o42-voor', bag: '0014100010918292', gevel: g42 },
  { knoop: 'o40-voor', bag: '0014100010946666', gevel: g40 },
];
save('oosterstraat-3', k, delen, { bron: 'docs/panden/oosterstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
