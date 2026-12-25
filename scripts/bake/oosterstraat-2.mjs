// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oosterstraat, plak 2. Westwand (kijkt naar het oosten): 47, 49, 51, 53 (Hotel Schimmelpenninck Huys). Oostwand (kijkt naar het westen):
// 46-50 (wederopbouwblok) en 52. Bakken: node scripts/bake/oosterstraat-2.mjs. Bronnen/gezien/geschat: docs/panden/oosterstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';
import { huis, zuinigePane, rect, WALL, roofBack } from './huisKit.mjs';

const k = createKit();
await loadMerkFonts();
zuinigePane(k);
const WIT = 'e9e4d6', GLAS = '1f282c', GLASD = '12161a', DAK = '2a2e33';
/** Deel van een gevel (x0..x1 vanaf de linkerhoek) als eigen plaatsing: zelfde BAG-pand, andere breedte en anker. */
const deel = (g, x0, x1) => ({ ...g, breedte: x1 - x0, anker: [g.anker[0] + g.rechts[0] * ((x0 + x1) / 2 - g.breedte / 2), g.anker[1] + g.rechts[1] * ((x0 + x1) / 2 - g.breedte / 2)] });
const luifel = (c, x0, x1, y0, y1, uit, col) => {
  k.mat('schrijnwerk').add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};
const dakkapel = (x, y0, h, w, col = WIT) => {
  k.mat('pleister').slab([[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y0 + h], [x - w / 2, y0 + h]], WALL, WALL + 0.3, col, { holes: [rect(x - w / 2 + 0.15, y0 + 0.15, x + w / 2 - 0.15, y0 + h - 0.15)] });
  k.pane(x, y0 + 0.15, y0 + h - 0.15, w - 0.3, { z: WALL + 0.12, colour: WIT, glass: GLAS, cols: 2, rows: 2 });
  k.mat('dak').block(x - w / 2 - 0.1, y0 + h, WALL, x + w / 2 + 0.1, y0 + h + 0.18, WALL + 0.5, DAK);
};

// ── Oosterstraat 47 (BAG 0014100010953819, 4,9 m): roodbruine baksteen onder een zwart mansardedak met witte dakkapel, twee lagen
//    witte vensters met luiken, pui met witte dubbele glazen deuren. Kleur gemeten: Mapillary 883360812242357 (2020-06-06, bewolkt)
//    vak 462,380,36,160 → #493330 (bewolkt, --wb 548,410,10,140 = wit kozijn van 47). Pui en verdelingen: gezien (schuin); dakhoogte geschat. ──
const g47 = gevel('0014100010953819', [230.5, 282.9], [228.5, 278.4]);
huis(k, {
  knoop: 'o47-voor', W: g47.breedte, mat: 'baksteen', col: '493330', eave: 7.9, puiH: 3.5,
  rows: [{ y0: 3.95, y1: 5.85, cols: [1.2, 3.55], w: 0.95, rows: 3 }, { y0: 6.4, y1: 7.7, cols: [1.2, 3.55], w: 0.95, rows: 2 }],
  roof: { y0: 7.9, y1: 9.9, diep: 5, col: DAK, uit: 0.45 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L, 0, 0, c.R, 0.4, WALL + 0.06, '2a2420');
    k.pane(c.s(2.9), 0.4, 3.1, 3.2, { z: WALL - 0.06, colour: 'ece7da', glass: '1a1d20', cols: 4, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(0.55), 0.4, 3.1, 0.7, { z: WALL - 0.06, colour: '2a2420', glass: '1a1d20', cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
    k.mat('schrijnwerk').block(c.L, 3.1, 0, c.R, 3.5, WALL + 0.1, '3a2a24');
  },
  extra: (c) => dakkapel(c.s(2.45), 8.1, 1.2, 1.5),
});

// ── Oosterstraat 49 (BAG 0014100010932590, 4,8 m): donkerbruine baksteen met anker-ijzers en een gevelrand, twee lagen witte
//    vensters met kleine ruiten, grijze steenplaat boven de winkel met bordeauxrood luifeltje en het opschrift Scheich (juwelier).
//    Kleur gemeten: Mapillary 883360812242357, vak 95,150,70,200 → #504742 (bewolkt, --wb 548,410,10,140). Top geschat (klokgevel op de foto). ──
const g49 = gevel('0014100010932590', [232.5, 287.3], [230.5, 282.9]);
huis(k, {
  knoop: 'o49-voor', W: g49.breedte, mat: 'baksteen', col: '504742', eave: 8.9, puiH: 3.7,
  rows: [{ y0: 4.4, y1: 6.7, cols: [1.25, 3.55], w: 1.0, rows: 4 }, { y0: 7.3, y1: 8.6, cols: [1.25, 3.55], w: 1.0, rows: 3 }],
  top: { kind: 'hals', x0: 0.35, x1: 4.45, top: 10.7, neck: 2.2, cap: 0.5 },
  cornice: { y: 8.55, col: 'bdb6a6', big: 0.7 },
  roof: { y0: 8.9, y1: 10.2, diep: 5, col: DAK, uit: 0.2 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L, 3.0, 0, c.R, 3.95, WALL + 0.06, '7e8286'); // grijze plaat boven de winkel
    k.pane(c.s(2.4), 0.2, 2.9, 3.9, { z: WALL - 0.06, colour: '3a3a3c', glass: '1a1d20', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    luifel(c, c.L + 0.1, c.R - 0.1, 3.0, 2.55, 0.9, '6e1f2a'); // bordeauxrood luifeltje
    letters(k, 'Scheich', c.s(2.4), 3.55, WALL + 0.1, 3.0, 0.55, { font: 'pacifico', colour: 'a8323a', depth: 0.04 });
  },
});

// ── Oosterstraat 51 (BAG 0014100010953820, 9,2 m; RCE 18604): twee witte gepleisterde gevels onder één bedrijf: links de
//    halsgevel van 1778 (5,1 m) met donkergroene houten pui, bruine deur en het opschrift H. WITTING & ZN, rechts een lagere klokgevel
//    (4,1 m) met pui. Kleur gemeten (zonfoto, --zon --wb 392,110,10,80 = wit kozijn; herijkt na zonTint-fix): Mapillary 238556074709997, vak 200,40,60,100 → #aba7a2; rechter pand vak 560,270,80,80 → #898888. ──
const g51 = gevel('0014100010953820', [236.6, 295.5], [232.5, 287.3]);
const g51a = deel(g51, 0, 5.1), g51b = deel(g51, 5.1, g51.breedte);
const witting = (c, x, w) => { // etalage: donkergroene pui met witte fascia en zwart opschrift
  k.mat('schrijnwerk').block(x - w / 2, 0, 0, x + w / 2, 0.45, WALL + 0.08, '1d2b26');
  k.mat('pleister').block(x - w / 2, 3.0, 0, x + w / 2, 3.65, WALL + 0.1, 'd9d4c6');
  k.mat('schrijnwerk'); letters(k, 'H. WITTING & ZN', x, 3.32, WALL + 0.12, w - 0.3, 0.42, { font: 'archivoBlack', colour: '1b1b1b', depth: 0.02 });
};
huis(k, {
  knoop: 'o51a-voor', W: g51a.breedte, mat: 'pleister', col: 'aba7a2', eave: 7.8, puiH: 3.65,
  rows: [{ y0: 4.2, y1: 6.1, cols: [1.3, 3.8], w: 0.95, rows: 4 }, { y0: 6.7, y1: 8.0, cols: [1.3, 3.8], w: 0.95, rows: 3 }, { y0: 9.2, y1: 10.3, cols: [2.55], w: 0.85, rows: 2 }],
  top: { kind: 'hals', x0: 0.3, x1: 4.8, top: 11.4, neck: 3.4, cap: 1.2 },
  roof: { y0: 7.9, y1: 9.0, diep: 5, col: '3b3d47', uit: 0.2 },
  pui: (c) => {
    witting(c, c.s(2.55), 5.1);
    k.pane(c.s(3.7), 0.45, 3.0, 2.2, { z: WALL - 0.06, colour: '1d2b26', glass: '1a1d20', cols: 2, rows: 1, frame: 0.1, depth: 0.12 });
    k.pane(c.s(1.3), 0.15, 3.0, 1.0, { z: WALL - 0.06, colour: '7a3a1e', glass: '1a1d20', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 1.0, panelColour: '7a3a1e', transom: 2.4, top: { cols: 1, rows: 1 } });
  },
});
huis(k, {
  knoop: 'o51b-voor', W: g51b.breedte, mat: 'pleister', col: '898888', eave: 7.0, puiH: 3.65,
  rows: [{ y0: 4.2, y1: 6.0, cols: [1.1, 3.0], w: 0.9, rows: 3 }],
  top: { kind: 'klok', x0: 0.05, x1: 4.05, top: 9.4, neck: 2.0, waist: 1.0, cap: 0.5 },
  roof: { y0: 7.1, y1: 8.2, diep: 5, col: '3b3d47', uit: 0.2 },
  pui: (c) => {
    witting(c, c.s(2.05), 4.1);
    k.pane(c.s(2.05), 0.45, 3.0, 3.5, { z: WALL - 0.06, colour: '1d2b26', glass: '1a1d20', cols: 2, rows: 1, frame: 0.1, depth: 0.12 });
  },
  extra: (c) => { k.pane(c.s(2.05), 7.4, 8.6, 0.8, { z: WALL - 0.06, colour: WIT, glass: GLAS, cols: 1, rows: 2 }); },
});

// ── Oosterstraat 53 (BAG 0014100010944563, 10,6 m aan de Oosterstraat; hoek Heresingel): Hotel Schimmelpenninck Huys, drie lagen hoge
//    zwarte kozijnen in okergele omlijsting op een crèmekleurige gevel, fries onder de kroonlijst, rode neonletters en HOTEL-bord, terras
//    met wijnvaten (niet gebakken). Kleur gemeten (zonfoto, --wb 765,450,35,100 = zonbeschenen witte gevel van 51): Mapillary 821740931805985, vak 395,170,30,160 → #928e82; okergeel geschat. ──
const g53 = gevel('0014100010944563', [241.6, 304.9], [236.6, 295.5]);
const OKER = 'c9a24a';
huis(k, {
  knoop: 'o53-voor', W: g53.breedte, mat: 'pleister', col: '928e82', eave: 10.6, puiH: 0, sillCol: OKER,
  rows: [
    { y0: 0.5, y1: 3.5, cols: [1.4, 4.0, 6.6], w: 1.35, rows: 5, colour: '1c1c1e' },
    { y0: 4.5, y1: 7.5, cols: [1.4, 4.0, 6.6, 9.2], w: 1.35, rows: 5, colour: '1c1c1e' },
    { y0: 8.3, y1: 10.2, cols: [1.4, 4.0, 6.6, 9.2], w: 1.35, rows: 4, colour: '1c1c1e' },
  ].map((r) => ({ ...r, paneO: { colour: '1c1c1e', glass: '1a2024', frame: 0.08 } })),
  cornice: { y: 10.3, col: 'b09a6a', big: 1.2 },
  roof: { y0: 10.6, y1: 11.6, diep: 6, col: '4a4440', uit: 0.2 },
  extra: (c) => {
    k.mat('pleister');
    for (const [y0, y1, cs] of [[0.5, 3.5, [1.4, 4.0, 6.6]], [4.5, 7.5, [1.4, 4.0, 6.6, 9.2]], [8.3, 10.2, [1.4, 4.0, 6.6, 9.2]]])
      for (const x of cs) { // okergele omlijsting
        k.block(c.s(x) - 0.85, y0 - 0.05, 0, c.s(x) - 0.68, y1 + 0.12, WALL + 0.05, OKER); k.block(c.s(x) + 0.68, y0 - 0.05, 0, c.s(x) + 0.85, y1 + 0.12, WALL + 0.05, OKER);
        k.block(c.s(x) - 0.85, y1, 0, c.s(x) + 0.85, y1 + 0.17, WALL + 0.05, OKER);
      }
    k.pane(c.s(9.2), 0.15, 3.3, 1.2, { z: WALL - 0.06, colour: '1c1c1e', glass: '12161a', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 0.9, panelColour: '1c1c1e', transom: 2.6, top: { cols: 1, rows: 1 } });
    k.block(c.s(9.2) - 0.85, 0, 0, c.s(9.2) - 0.68, 3.5, WALL + 0.05, OKER); k.block(c.s(9.2) + 0.68, 0, 0, c.s(9.2) + 0.85, 3.5, WALL + 0.05, OKER);
    k.mat('pleister').block(c.L, 9.9, 0, c.R, 10.3, WALL + 0.05, 'b09a6a'); // fries
    k.mat('neon'); letters(k, 'Schimmelpenninck Huys', c.s(4.6), 3.95, WALL + 0.12, 5.6, 0.5, { font: 'pacifico', colour: 'd8283a', depth: 0.03 });
    k.mat('neon'); letters(k, 'HOTEL', c.s(9.2), 4.0, WALL + 0.5, 1.3, 0.35, { font: 'archivoBlack', colour: 'e0283a', depth: 0.04 });
  },
});

// ── Oosterstraat 46-50 (BAG 0014100010925014, 19,3 m; wederopbouw): vier lagen met witgepleisterde gevel, glazen erkers/ribbonvensters
//    en zwarte balkonhekken, begane grond met witte kolommen en gele bandreclame (2020: Vera, TUI, ANWB). Kleur gemeten: Mapillary
//    883360812242357, vak 1856,420,10,120 (witte penant, --wb 548,410,10,140 = wit kozijn van 47) → #bab8aa (bewolkt); borstweringen van baksteen geschat (#6a3a30). Verdelingen geschat (alleen gezien in schuine straatbeelden). ──
const g46 = gevel('0014100010925014', [240.4, 271.2], [250.3, 287.8]);
huis(k, {
  knoop: 'o46-voor', W: g46.breedte, mat: 'pleister', col: 'bab8aa', eave: 12.4, puiH: 3.8,
  rows: [4.3, 7.2, 10.0].map((y0) => ({ y0, y1: y0 + 2.2, cols: [2.3, 6.3, 10.3, 14.3, 18.0], w: 2.6, rows: 3, sill: false, paneO: { cols: 3, rows: 2, colour: 'f1f0ea', glass: '233036' } })),
  roof: { y0: 12.4, y1: 12.9, diep: 4, col: '3a3f45', uit: 0.15 },
  pui: (c) => {
    for (let x = 0.6; x < c.W; x += 4.7) k.mat('pleister').block(c.s(x) - 0.25, 0, 0, c.s(x) + 0.25, 3.7, WALL + 0.18, 'ece9e0'); // witte kolommen
    k.mat('schrijnwerk').block(c.L, 3.05, WALL + 0.1, c.R, 3.75, WALL + 0.2, 'e8c21a'); // gele band
    for (let x = 1.7; x < c.W - 1; x += 4.7) k.pane(c.s(x + 0.9), 0.3, 3.0, 3.6, { z: WALL - 0.06, colour: 'ece9e0', glass: '1a2024', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
  },
  extra: (c) => {
    k.mat('ijzer');
    for (const y0 of [4.3, 7.2, 10.0]) for (const x of [2.3, 6.3, 10.3, 14.3, 18.0]) { k.block(c.s(x) - 1.35, y0 + 0.9, WALL + 0.44, c.s(x) + 1.35, y0 + 0.97, WALL + 0.5, '1c1c1e'); k.mat('baksteen').block(c.s(x) - 1.3, y0 - 0.85, WALL, c.s(x) + 1.3, y0 - 0.012, WALL + 0.05, '6a3a30'); k.mat('ijzer'); }
    k.mat('natuursteen'); for (const y of [3.85, 6.75, 9.6, 12.1]) k.block(c.L, y, 0, c.R, y + 0.15, WALL + 0.12, 'd8d9d4');
  },
});

// ── Oosterstraat 52 (BAG 0014100010955993, 8,9 m, 5 m hoog): laag winkelpand; niet op beeld gezien: geschat uit de BAG, kleur van 46
//    overgenomen (#bab8aa, geschat). ──
const g52 = gevel('0014100010955993', [250.3, 287.8], [255.3, 295.2]);
huis(k, {
  knoop: 'o52-voor', W: g52.breedte, mat: 'pleister', col: 'bab8aa', eave: 4.8, puiH: 3.3,
  rows: [{ y0: 3.7, y1: 4.5, cols: [1.6, 4.4, 7.2], w: 1.4, rows: 1, sill: false }],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L, 0, 0, c.R, 0.4, WALL + 0.06, '2a2a2c');
    k.pane(c.s(3.0), 0.4, 3.2, 5.0, { z: WALL - 0.06, colour: '2a2a2c', glass: '1a2024', cols: 4, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(7.1), 0.15, 3.2, 1.2, { z: WALL - 0.06, colour: '2a2a2c', glass: '1a2024', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 0.9, panelColour: '2a2a2c' });
  },
});

const delen = [
  { knoop: 'o47-voor', bag: '0014100010953819', gevel: g47 },
  { knoop: 'o49-voor', bag: '0014100010932590', gevel: g49 },
  { knoop: 'o51a-voor', bag: '0014100010953820', gevel: g51a },
  { knoop: 'o51b-voor', bag: '0014100010953820', gevel: g51b },
  { knoop: 'o53-voor', bag: '0014100010944563', gevel: g53 },
  { knoop: 'o46-voor', bag: '0014100010925014', gevel: g46 },
  { knoop: 'o52-voor', bag: '0014100010955993', gevel: g52 },
];
save('oosterstraat-2', k, delen, { bron: 'docs/panden/oosterstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
