// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oosterstraat, plak 5. Westwand (kijkt naar het westen, links = zuid): 23, 21, 19. Oostwand (kijkt naar het oosten, links = noord): 24, 22, 20 (20 noordelijkst).
// Bakken: node scripts/bake/oosterstraat-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oosterstraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkBord, schijf } from './merk.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
await loadMerkFonts();
zuinigePane(k);
const WIT = 'f2eee2', GLAS = '1f282c', DAK = '2a2e33', ZWART = '1c1c1e';
const L0 = 0.01; // inzet tegen coplanaire zijvlakken

// ── Oosterstraat 24 (BAG 0014100010937320, 11,4 m, 14 m hoog): restaurant Het zusje van André Dokter. Zwarte pui met brede etalage en rond bordeauxrood uithangbord;
//    erboven drie lagen witte ramen. Bovenverdiepingen NIET gezien (foto 139657821516959 toont alleen de pui): kleur geschat = gemeten baksteen van 20 (#775f5e). ──
const g24 = gevel('0014100010937320', [205.2, 192.2], [210.4, 202.4]);
huis(k, {
  knoop: 'o24-voor', W: g24.breedte, mat: 'baksteen', col: '775f5e', eave: 13.6, puiH: 4.4,
  rows: [4.9, 8.0, 11.0].map((y0, i) => ({ y0, y1: y0 + (i === 2 ? 2.0 : 2.4), cols: [1.5, 4.2, 7.0, 9.8], w: 1.3, rows: 4 })),
  cornice: { y: 13.4, col: 'cfc9bb', big: 1.0 },
  roof: { y0: 13.6, y1: 14.6, diep: 8, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 4.5, WALL + 0.06, ZWART);
    k.pane(c.s(4.2), 0.4, 3.5, 7.0, { z: WALL - 0.06, colour: '262628', glass: '1d2328', cols: 5, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(9.4), 0.15, 3.5, 1.6, { z: WALL - 0.06, colour: '262628', glass: '14181a', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 0.9, panelColour: '262628' });
    letters(k, 'Het zusje van André Dokter', c.s(4.2), 3.95, WALL + 0.1, 6.5, 0.34, { font: 'archivo', colour: 'e8e6e0', depth: 0.02 });
    for (const side of [1, -1]) k.at({ x: c.s(10.4) + side * 0.06, y: 0, z: WALL + 0.9, yaw: (side * Math.PI) / 2 }, () => { // rond bord
      k.mat('schrijnwerk'); schijf(k, 0, 3.9, 0, 0.62, '6b2a46', 0.03);
      k.mat('neon'); letters(k, 'Het zusje van\nAndré Dokter'.split('\n')[0], 0, 4.0, 0.04, 0.8, 0.14, { font: 'archivo', colour: 'f0e8e8', depth: 0.01 });
      letters(k, 'André Dokter', 0, 3.8, 0.04, 0.8, 0.16, { font: 'pacifico', colour: 'f0e8e8', depth: 0.01 });
    });
  },
});

// ── Oosterstraat 23 (BAG 0014100010927718, 4,6 m; RCE 486002): rode baksteen lijstgevel c. 1860 met houten kroonlijst en zwarte golfpan; art-deco pui 1928 met teak
//    omlijsting en zwart marmeren plint. Foto 1014595959074552 toont de pui niet scherp: pui en verdeling geschat naar de RCE-omschrijving; kleur geschat = gemeten baksteen van 21 (#4e423d). ──
const g23 = gevel('0014100010927718', [194.4, 199.3], [192.6, 195.1]);
huis(k, {
  knoop: 'o23-voor', W: g23.breedte, mat: 'baksteen', col: '4e423d', eave: 11.4, puiH: 4.0,
  rows: [4.6, 7.4].map((y0) => ({ y0, y1: y0 + 2.2, cols: [1.15, 3.45], w: 1.05, rows: 4 })).concat([{ y0: 10.2, y1: 11.1, cols: [1.15, 3.45], w: 1.0, rows: 2 }]),
  cornice: { y: 11.2, col: 'e2dccd', big: 1.0, mat: 'schrijnwerk' },
  roof: { y0: 11.4, y1: 12.6, diep: 8, col: '1e1f22', uit: 0.3 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.6, WALL + 0.08, '1b1b1d'); // zwart marmeren plint
    k.mat('schrijnwerk'); k.block(c.L + L0, 3.2, 0, c.R - L0, 4.0, WALL + 0.1, '6b4a2c'); // teak omlijsting/fries
    k.block(c.L + L0, 0.6, 0, c.L + 0.4, 3.2, WALL + 0.1, '6b4a2c'); k.block(c.R - 0.4, 0.6, 0, c.R - L0, 3.2, WALL + 0.1, '6b4a2c');
    k.pane(c.s(2.3), 0.6, 3.2, 3.5, { z: WALL - 0.06, colour: '6b4a2c', glass: '1a1d20', cols: 3, rows: 1, frame: 0.07, depth: 0.12 });
  },
});

// ── Oosterstraat 22 (BAG 0014100010913546, 5,9 m): 't Oortje. Zwarte pui met zwart bord, erboven een bleekgroen-crème gepleisterde gevel met witte ramen (drie lagen).
//    Kleur gemeten: Mapillary 139657821516959 (2020-04-16), vak 1303,200,12,160, --zon --wb 1486,120,6,140 (wit kozijn; R,G geklipt = ondergrens) → #ffffde. Pui gezien, aantal ramen geschat. ──
const g22 = gevel('0014100010913546', [202.5, 187.0], [205.2, 192.2]);
huis(k, {
  knoop: 'o22-voor', W: g22.breedte, mat: 'pleister', col: 'ffffde', eave: 10.8, puiH: 4.0,
  rows: [4.6, 7.4].map((y0) => ({ y0, y1: y0 + 2.2, cols: [1.5, 4.4], w: 1.4, rows: 4 })).concat([{ y0: 10.0, y1: 10.7, cols: [1.5, 4.4], w: 1.2, rows: 2 }]),
  cornice: { y: 10.6, col: 'd9d6c8', big: 1.0 },
  roof: { y0: 10.8, y1: 11.8, diep: 7, col: DAK, uit: 0.25 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 4.1, WALL + 0.06, '202022');
    k.pane(c.s(3.0), 0.4, 3.1, 4.2, { z: WALL - 0.06, colour: '2b2b2e', glass: '1d2328', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    merkBord(k, "'t Oortje", { x: c.s(2.2), y: 3.35, z: WALL + 0.1, w: 3.0, h: 0.6, tekst: "'t OORTJE", bg: '1c1c1e', fg: 'f2f0ea', font: 'archivoBlack', frac: 0.5 });
  },
});

// ── Oosterstraat 21 (BAG 0014100010958772, 4,6 m): rood-bruine baksteen met witte ramen (twee lagen) boven een donkere baksteen opening met rolluik (naast FIFTYSIX).
//    Kleur gemeten: Mapillary 321022152754642 (2020-06-22), vak 45,80,45,150, --zon --wb 5,30,18,130 (wit kozijn) → #4e423d. Pui gezien, ramen geschat (4 ruiten/raam). ──
const g21 = gevel('0014100010958772', [192.0, 194.7], [190.0, 190.6]);
huis(k, {
  knoop: 'o21-voor', W: g21.breedte, mat: 'baksteen', col: '4e423d', eave: 9.2, puiH: 3.6,
  rows: [{ y0: 4.2, y1: 6.6, cols: [1.2, 3.4], w: 1.1, rows: 4 }, { y0: 7.2, y1: 8.8, cols: [1.2, 3.4], w: 1.0, rows: 3 }],
  roof: { y0: 9.2, y1: 10.2, diep: 8, col: DAK, uit: 0.2 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.5, 0, 0, c.R - 0.5, 3.0, WALL + 0.05, '38383b'); // rolluik
    for (let y = 0.15; y < 3.0; y += 0.15) k.block(c.L + 0.5, y, WALL + 0.05, c.R - 0.5, y + 0.02, WALL + 0.07, '2a2a2d');
    k.mat('natuursteen').block(c.L + L0, 3.0, 0, c.R - L0, 3.6, WALL + 0.08, '5e4a46'); // latei
  },
});

// ── Oosterstraat 20 (BAG 0014100010937322, 5,5 m): rode baksteen met brede witte schuiframen (drie lagen) boven een zwarte pui met sage-groen bord (Oddity).
//    Kleur gemeten: Mapillary 1206687656449815 (2020-07-01), vak 1588,150,30,300, --zon --wb 1842,150,12,200 (wit kozijn) → #775f5e. Pui en ramen gezien. ──
const g20 = gevel('0014100010937322', [199.7, 182.0], [202.4, 186.8]);
huis(k, {
  knoop: 'o20-voor', W: g20.breedte, mat: 'baksteen', col: '775f5e', eave: 9.8, puiH: 3.9,
  rows: [{ y0: 4.5, y1: 6.9, cols: [1.5, 4.0], w: 1.45, rows: 4 }, { y0: 7.5, y1: 9.3, cols: [1.5, 4.0], w: 1.3, rows: 3 }],
  cornice: { y: 9.6, col: 'cdc6b6', big: 0.9 },
  roof: { y0: 9.8, y1: 10.8, diep: 8, col: DAK, uit: 0.25 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 4.0, WALL + 0.06, ZWART);
    k.pane(c.s(2.5), 0.4, 3.0, 4.2, { z: WALL - 0.06, colour: '262628', glass: '1d2328', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    merkBord(k, 'Oddity', { x: c.s(2.0), y: 3.1, z: WALL + 0.1, w: 1.9, h: 0.65, tekst: 'oddity', bg: '9fb89a', fg: 'f2f0ea', font: 'pacifico', frac: 0.55 });
  },
});

// ── Oosterstraat 19 (BAG 0014100010938879, 5,8 m; RCE 485994): Art Nouveau 1906 (Van Elmpt). Granieten pui (grijs-roze graniet, staal-fries FIFTYSIX, rolluik), op de eerste laag drie
//    bruin omkaderde boogramen tussen granieten pilasters, zwarte fries, tweede laag crème verblendsteen met groene kozijnen, bovenin een groot boograam met groene mansardezijden en blauwe geveltop.
//    Kleur gemeten: Wikimedia Commons 'Oosterstraat 19.JPG' (2010, CC BY-SA 3.0, bewolkt), vak 723,497,92,174, --wb 40,1200,12,330 (wit kozijn buurpand) → crème #e4d8cc; graniet vak 417,1793,81,347 → #a39993.
//    Gezien (frontaal): alles; hoogtes uit de foto geschaald op de BAG-breedte (maatstok 5,8 m = 880 px). ──
const g19 = gevel('0014100010938879', [189.7, 189.6], [187.1, 184.4]);
const KOZ = '5a3a28', GROEN = '2f5a46';
huis(k, {
  knoop: 'o19-voor', W: g19.breedte, mat: 'pleister', col: 'e4d8cc', eave: 11.0, puiH: 4.2,
  top: { kind: 'hals', x0: 0.5, x1: g19.breedte - 0.5, top: 12.9, neck: 3.0, cap: 1.4 },
  rows: [
    { y0: 4.6, y1: 7.7, cols: [1.15], w: 1.05, arch: 0.5, rows: 3, paneO: { colour: KOZ, glass: '3a3228', arched: 0.5 } },
    { y0: 4.6, y1: 7.5, cols: [3.0], w: 2.3, rows: 3, paneO: { colour: KOZ, glass: '3a3a3a', cols: 2 } },
    { y0: 4.6, y1: 7.7, cols: [4.85], w: 0.95, arch: 0.5, rows: 3, paneO: { colour: KOZ, glass: '3a3228', arched: 0.5 } },
    { y0: 9.0, y1: 10.9, cols: [1.05], w: 0.8, rows: 3, paneO: { colour: GROEN, glass: '23282c' } },
    { y0: 8.7, y1: 10.9, cols: [3.0], w: 1.65, rows: 4, paneO: { colour: GROEN, glass: '23282c', cols: 3 } },
    { y0: 9.2, y1: 10.9, cols: [4.8], w: 0.65, rows: 3, paneO: { colour: GROEN, glass: '23282c' } },
  ],
  roof: { y0: 11.0, y1: 12.0, diep: 8, col: '3d5a45', uit: 0.2 },
  pui: (c) => {
    k.mat('natuursteen');
    k.block(c.L + L0, 0, 0, c.L + 0.65, 4.4, WALL + 0.18, 'a39993'); k.block(c.R - 0.65, 0, 0, c.R - L0, 4.4, WALL + 0.18, 'a39993'); // granieten pilasters
    k.block(c.L + L0, 4.0, 0, c.R - L0, 4.5, WALL + 0.12, 'a39993');
    k.mat('ijzer').block(c.L + 0.65, 3.0, 0, c.R - 0.65, 3.95, WALL + 0.1, 'b9bbbc'); // stalen fries
    letters(k, 'FIFTYSIX', c.s(c.W / 2), 3.47, WALL + 0.12, 3.6, 0.55, { font: 'archivoBlack', colour: '1a1a1a', depth: 0.03 });
    k.pane(c.s(c.W / 2), 0.2, 2.95, c.W - 1.5, { z: WALL - 0.06, colour: '8e9296', glass: '2a2e32', cols: 2, rows: 1, frame: 0.08, depth: 0.1 });
    k.mat('natuursteen').block(c.L + 0.65, 3.95, 0, c.R - 0.65, 4.6, WALL + 0.08, '2a2a2c'); // zwarte fries (onder de ramen)
  },
  extra: (c) => {
    k.mat('natuursteen'); // granieten pilasters tussen de boogramen
    for (const x of [1.95, 4.1]) k.block(c.s(x) - 0.13, 4.6, 0, c.s(x) + 0.13, 8.0, WALL + 0.12, 'a39993');
    k.block(c.L + L0, 7.9, 0, c.R - L0, 8.5, WALL + 0.06, '2a2a2c'); // zwarte fries boven de boogramen
    k.pane(c.s(3.0), 11.0, 12.5, 1.9, { z: WALL - 0.06, colour: GROEN, glass: '23282c', cols: 3, rows: 1, frame: 0.07, depth: 0.1, arched: 0.8 });
    k.mat('dak'); // groene mansardezijden en blauwe geveltop
    k.block(c.L + 0.1, 10.9, 0, c.L + 1.0, 12.3, WALL + 0.1, '3d5a45'); k.block(c.R - 1.0, 10.9, 0, c.R - 0.1, 12.3, WALL + 0.1, '3d5a45');
    k.block(c.s(2.3), 12.9, 0, c.s(3.7), 13.6, WALL + 0.08, '3c5a8c');
  },
});

const delen = [
  { knoop: 'o24-voor', bag: '0014100010937320', gevel: g24 },
  { knoop: 'o23-voor', bag: '0014100010927718', gevel: g23 },
  { knoop: 'o22-voor', bag: '0014100010913546', gevel: g22 },
  { knoop: 'o21-voor', bag: '0014100010958772', gevel: g21 },
  { knoop: 'o20-voor', bag: '0014100010937322', gevel: g20 },
  { knoop: 'o19-voor', bag: '0014100010938879', gevel: g19 },
];
save('oosterstraat-5', k, delen, { bron: 'docs/panden/oosterstraat-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
