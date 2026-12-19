// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Burchtstraat, plak 1: alleen de gevels die op Mapillary staan, aan de Oosterstraat: nr. 67 (O'Malley's, BAG 925281)
// en nr. 69 (Café Knarie, BAG 925015). De drie 1915-huisjes in het steegje (913555, 913554, 948976) zijn niet gebakken:
// geen enkel beeld. Zie docs/panden/burchtstraat-1.md.
// Bakken: node scripts/bake/burchtstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse()];
const archWin = (x, y0, y1, w, rise, o) => {
  k.pane(x, y0, y1, w, { ...o, arched: rise });
  k.arch(x, y1, w + 0.12, rise, 0.17, WALL, WALL + 0.03, o.archColour);
};

// ═══════════ Oosterstraat 67 (BAG 0014100010925281, gemeentelijk monument, 6,3 m): O'Malley's. Donkerrode baksteen, twee
//   bouwlagen met segmentboogramen (ruitjesglas) boven een donkergroene pui met vergulde letters, twee etalages en
//   dubbele glazen deur, granieten plint, bordes met treden links. Gezien: Mapillary 1875092659309660 (2020-04-25),
//   185784643408561 (2020-05-09), 777850693102595 (2018-09-04, deur). Verdiepingshoogtes uit de foto's geschat. ═══
const g67 = gevel('0014100010925281', [280.2, 353], [276.7, 347.8]);
{
  k.node('o67-voor');
  const W = g67.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4a1d16', arch: '5a2a20', white: 'e9e3d2', glass: '1f2a2c', pui: '141f1a', black: '1a1b1b', gold: 'd9c58a', stone: '5b5b5c', roof: '4a3d38' };
  const PUI = 4.2, F1 = [4.7, 7.0], F2 = [7.7, 9.6], EAVE = 10.1, AX = [1.05, 3.15, 5.25], WW = 1.0;
  const holes = AX.flatMap((x) => [archHole(s(x), F1[0], F1[1], WW, 0.22), archHole(s(x), F2[0], F2[1], WW, 0.22)]);
  k.mat('baksteen').slab(rect(L, PUI, R, EAVE), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [a, b] of [F1, F2]) {
    archWin(s(x), a, b, WW, 0.22, { colour: C.white, glass: C.glass, cols: 2, rows: 4, transom: b - 0.7, frame: 0.07, bar: 0.025, archColour: C.arch });
    k.mat('natuursteen').block(s(x) - WW / 2 - 0.08, a - 0.08, 0, s(x) + WW / 2 + 0.08, a, WALL + 0.07, C.white);
  }
  k.mat('pleister').ledge(L - 0.04, R + 0.04, PUI, prof([[0.04, 0.1], [0.12, 0.14], [0.2, 0.16]]), C.white, { ends: true });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.06, 0.12], [0.2, 0.16], [0.36, 0.2]]), C.white, { ends: true });
  k.mat('ijzer').block(L, EAVE + 0.2, WALL + 0.35, R, EAVE + 0.32, WALL + 0.47, C.black);
  roofBack(L, R, EAVE + 0.4, 12.2, 6.0, C.roof, { uit: 0.35 });
  // pui: granieten plint, donkergroene fascia, etalages en dubbele deur
  k.mat('baksteen').slab(rect(L, 0.5, R, PUI), 0, WALL, C.pui, {
    holes: [rect(s(0.25), 0.8, s(2.0), 3.3), rect(s(2.35), 0.5, s(3.95), 3.4), rect(s(4.3), 0.8, s(6.05), 3.3)] });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.07, C.stone);
  k.mat('schrijnwerk');
  k.pane(s(1.12), 0.8, 3.3, 1.75, { z: WALL - 0.06, colour: C.black, glass: '2a3434', cols: 3, rows: 1, transom: 2.6, frame: 0.07, bar: 0.04 });
  k.pane(s(3.15), 0.5, 3.4, 1.6, { z: WALL - 0.06, colour: C.black, glass: '2e3a3a', cols: 2, rows: 1, transom: 2.7, frame: 0.08, bar: 0.04 });
  k.pane(s(5.17), 0.8, 3.3, 1.75, { z: WALL - 0.06, colour: C.black, glass: '2a3434', cols: 3, rows: 1, transom: 2.6, frame: 0.07, bar: 0.04 });
  k.mat('pleister').block(L, 3.5, 0, R, PUI, WALL + 0.12, C.pui);
  for (const x of [0.0, 2.1, 4.1]) k.mat('schrijnwerk').block(s(x), 0.5, 0, s(x + 0.22), 3.5, WALL + 0.1, C.pui);
  k.block(R - 0.22, 0.5, 0, R, 3.5, WALL + 0.1, C.pui);
  merkBord(k, "O'Malley's", { x: s(3.15), y: 3.6, z: WALL + 0.12, w: 3.6, h: 0.52, tekst: "O'Malley's", bord: false, fg: C.gold, font: 'playfair', depth: 0.02, slant: 0.1 });
  merkUithang(k, 'Guinness', { x: s(0.2), y: 2.9, z: WALL + 0.12, w: 0.5, h: 0.5, tekst: 'Guinness', bg: '141414', fg: C.gold, font: 'playfair', frac: 0.2 });
  // bordes met drie treden links van de pui
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(L - 1.1 + i * 0.0, i * 0.2, WALL, L, (i + 1) * 0.2, WALL + 0.9 - i * 0.28, '4d4e4f');
}

// ═══════════ Oosterstraat 69 (BAG 0014100010925015, 1699, 8,3 m): Café Knarie, hoek met het Burchtstraatje. RCE 18606:
//   diep onderkelderd pand met verdieping en lagere zolderverdieping, forse kroonlijst met gesneden consoles (rococo,
//   midden 18e eeuw), omlijste ingang (1e helft 19e eeuw), zes- en vierruitsvensters. Gezien: donkerrode baksteen, drie
//   assen, zwarte kozijnen met witte omlijsting, gele Knarie-uithangborden (eendje), houten terrasbank; Mapillary
//   185784643408561 (2020-05-09), 1875092659309660 (2020-04-25), 468013340942990. ═══
const g69 = gevel('0014100010925015', [284.9, 360.7], [280.6, 353.6]);
{
  k.node('o69-voor');
  const W = g69.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4b1f17', white: 'ece6d6', glass: '1d2628', frame: '1f2a26', plint: '3a2a26', yellow: 'e2b522', roof: '4a3d38', stone: 'cfc8b6' };
  const FG = [0.9, 3.5], F1 = [4.1, 6.4], F2 = [7.0, 9.1], F3 = [9.7, 11.2], EAVE = 11.7, AX = [1.3, 4.15, 6.5], WW = 1.3;
  const holes = [];
  for (const x of AX.slice(0, 2)) holes.push(rect(s(x) - WW / 2, FG[0], s(x) + WW / 2, FG[1]));
  for (const x of AX) { holes.push(rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1])); holes.push(rect(s(x) - WW / 2 + 0.05, F2[0], s(x) + WW / 2 - 0.05, F2[1])); holes.push(rect(s(x) - WW / 2 + 0.1, F3[0], s(x) + WW / 2 - 0.1, F3[1])); }
  const dX = s(7.2); // omlijste ingang (rondboog) rechts
  holes.push(archHole(dX, 0.45, 3.4, 1.1, 0.3));
  k.mat('baksteen').slab(rect(L, 0.5, R, EAVE), 0, WALL, C.brick, { holes: holes.filter((h) => h.length) });
  for (const x of AX.slice(0, 2)) {
    k.pane(s(x), FG[0], FG[1], WW, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: FG[1] - 0.7, frame: 0.07, bar: 0.03 });
    k.mat('natuursteen').block(s(x) - WW / 2 - 0.08, FG[0] - 0.1, 0, s(x) + WW / 2 + 0.08, FG[0], WALL + 0.08, C.stone);
  }
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: F1[1] - 0.8, frame: 0.07, bar: 0.03 });
    k.pane(s(x), F2[0], F2[1], WW - 0.1, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: F2[1] - 0.6, frame: 0.06, bar: 0.03 });
    k.pane(s(x), F3[0], F3[1], WW - 0.2, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: F3[1] - 0.5, frame: 0.06, bar: 0.03 });
    k.mat('natuursteen');
    for (const [a, b, ww] of [[F1[0], F1[1], WW], [F2[0], F2[1], WW - 0.1], [F3[0], F3[1], WW - 0.2]]) {
      k.block(s(x) - ww / 2 - 0.1, a - 0.1, 0, s(x) + ww / 2 + 0.1, a, WALL + 0.08, C.white);
      k.block(s(x) - ww / 2 - 0.1, b, 0, s(x) + ww / 2 + 0.1, b + 0.14, WALL + 0.08, C.white);
      for (const sx of [-1, 1]) k.block(s(x) + sx * (ww / 2 + 0.05) - 0.06, a, 0, s(x) + sx * (ww / 2 + 0.05) + 0.06, b, WALL + 0.06, C.white);
    }
  }
  // omlijste ingang: boogvormige deur met steenomlijsting
  k.mat('schrijnwerk').pane(dX, 0.45, 3.4, 1.1, { z: WALL - 0.04, colour: C.frame, glass: '27332c', panel: 1.4, panelColour: C.frame, frame: 0.08, arched: 0.3 });
  k.mat('natuursteen').arch(dX, 3.1, 1.3, 0.3, 0.18, 0, WALL + 0.07, C.stone);
  for (const sx of [-1, 1]) k.block(dX + sx * 0.64 - 0.09, 0.45, 0, dX + sx * 0.64 + 0.09, 3.1, WALL + 0.07, C.stone);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.07, C.plint);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 3.7, prof([[0.04, 0.08], [0.1, 0.12]]), C.white, { ends: true });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.08, 0.14], [0.22, 0.2], [0.4, 0.26]]), C.white, { ends: true });
  // consoles (rococo) onder de kroonlijst: vier forse blokjes tussen de assen
  k.mat('natuursteen');
  for (const x of [0.25, 2.75, 5.55, W - 0.25]) k.block(s(x) - 0.12, EAVE - 0.55, 0, s(x) + 0.12, EAVE - 0.05, WALL + 0.14, C.white);
  roofBack(L, R, EAVE + 0.5, 13.4, 6.0, C.roof, { uit: 0.4 });
  // gele uithangborden (eendje) naast de pui
  merkUithang(k, 'Knarie', { x: s(0.45), y: 2.75, z: WALL + 0.06, w: 0.6, h: 0.6, tekst: 'Knarie', bg: C.yellow, fg: '2a1d10', font: 'archivoBlack', frac: 0.26 });
}

save('burchtstraat-1', k, [
  { knoop: 'o67-voor', bag: '0014100010925281', gevel: g67 },
  { knoop: 'o69-voor', bag: '0014100010925015', gevel: g69 },
], { bron: 'docs/panden/burchtstraat-1.md', append: true });
for (const [n, g] of Object.entries({ g67, g69 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
