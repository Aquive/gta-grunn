// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkhof, plak 1, docs/panden/akerkhof-1.md. Noordwand (kijkt naar het zuiden), van oost naar west: 5 (1949), 9, 11, 13, 15, 17.
// Bakken: node scripts/bake/akerkhof-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: 11, 15, 17 uit (bijna) frontale Commons-foto's (CWKramer, 2010) op de BAG-breedte geschaald (maatFoto: px → m); 13 schuin
// gezien; 9 en 5 alleen grazend (Mapillary 2021, dashcam) en geschat. Kleuren = de kleur overdag op de foto (geen compensatie).
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';
import { fixBlocks, maatFoto, roofBack, hek } from './gevelFoto.mjs';
import { WALL, rect, prof, meters, helpers, raamGat, raamDelen } from './akerkhofKit.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const { muur, band, tanden, consoles, rij } = helpers(k);
const bouwRamen = (M, W) => { for (const w of W) raamDelen(k, M, w); };

// ── Akerkhof 11 (BAG 0014100010921028, 7,8 m; Claudia Sträter): vier traveeën roodbruine baksteen met witte omlijsting, zwarte
//    kozijnen met glas-in-lood bovenlicht, brede witte kroonlijst met tandlijst; begane grond (5,3 m hoog) in lichtgrijs
//    marmer met één groot glazen pui. Gezien: Commons "Groningen Akerkhof 11.JPG" (CWKramer, 2010-09-27, frontaal, 144 px/m). ──
const g11 = gevel('0014100010921028', [-219.6, 261.7], [-212.2, 259.2]);
{
  k.node('ak11-voor');
  const M = maatFoto(g11, { l: 250, r: 1370, gy: 1805 });
  const C = { brick: '7a5f59', lint: '876862', white: 'ece8e0', frame: '26282b', stone: 'b9bdbf', stoneD: '9da3a6', sill: 'd3cfc6' };
  const W = [];
  for (const [a, b] of [[342, 520], [592, 770], [847, 1010], [1100, 1280]]) W.push({ x0: a, x1: b, yTop: 625, yBot: 1030, cols: 2, rows: 1, transom: 745, tcols: 3, trows: 2, kozijn: C.frame, glas: '8c969a', sill: C.sill, omlijst: { col: C.white, b: 0.1 }, strek: { col: C.lint, h: 0.3 } });
  for (const [a, b] of [[385, 535], [607, 775], [845, 1005], [1087, 1255]]) W.push({ x0: a, x1: b, yTop: 235, yBot: 430, cols: 2, rows: 1, transom: 310, tcols: 3, trows: 1, kozijn: C.frame, glas: '4a545a', sill: C.sill, omlijst: { col: C.white, b: 0.1 } });
  const top = M.Y(215), gnd = M.Y(1045);
  muur('baksteen', C.brick, rect(M.L, gnd, M.R, top), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  // begane grond: marmergrijs stenen kader met één groot glazen pui
  const px0 = M.X(330), px1 = M.X(1280);
  muur('natuursteen', C.stone, rect(M.L, 0, M.R, gnd), [rect(px0, 0.12, px1, M.Y(1155))]);
  band('natuursteen', M.L - 0.04, M.R + 0.04, gnd - 0.12, gnd, C.stoneD, 0.12);
  k.mat('schrijnwerk').pane((px0 + px1) / 2, 0.12, M.Y(1155), px1 - px0, { z: WALL - 0.06, colour: '8d9598', glass: '2c3336', cols: 4, rows: 1, transom: M.Y(1415), top: { cols: 4, rows: 1 }, frame: 0.06, depth: 0.08, lean: true });
  k.mat('schrijnwerk');
  letters(k, 'claudia sträter', M.X(800), M.Y(1285), WALL + 0.02, 3.0, 0.5, { font: 'playfair', colour: 'a9b2b5', depth: 0.012 });
  // kroonlijst: witte fries met tandlijst en uitkragende lijst
  band('pleister', M.L, M.R, top, top + 0.5, C.white, 0.05);
  tanden(M.L + 0.1, M.R - 0.1, top + 0.3, top + 0.5, C.white);
  k.mat('pleister').ledge(M.L - 0.06, M.R + 0.06, top + 0.5, prof([[0.12, 0.1], [0.28, 0.14], [0.44, 0.2]]), C.white, { ends: true });
  roofBack(k, M.L + 0.1, M.R - 0.1, top + 0.9, 13.1, 7, '55585c', { uit: 0.3 });
}

// ── Akerkhof 13 (BAG 0014100010956480, 7,0 m; RCE 18417; Sissy-Boy): drie traveeën baksteen met witte houten kozijnen, de
//    bovenste verdieping lager, witte kroonlijst met vier gesneden consoles; begane grond: wit geschilderd houten kader met
//    zwarte stijlen en grote etalage. Gezien schuin van onderen (Commons "Groningen Akerkhof 13;.JPG", 2010-10-01); maten geschat. ──
const g13 = gevel('0014100010956480', [-226.2, 264.0], [-219.6, 261.7]);
{
  k.node('ak13-voor');
  const M = meters(g13), L = M.L, R = M.R;
  const C = { brick: '70615f', lint: '7b6b68', white: 'efece6', glass: '7a828a', sill: 'd6d2c8', frame: '24282c' };
  const EAVE = 9.6, GND = 4.8;
  const W = [...rij(M, [-2.15, 0, 2.15], 4.95, 7.25, 1.35, { cols: 2, rows: 2, kozijn: C.white, glas: C.glass, sill: C.sill, strek: { col: C.lint, h: 0.3 } }),
    ...rij(M, [-2.15, 0, 2.15], 7.85, 9.15, 1.25, { cols: 2, rows: 1, kozijn: C.white, glas: C.glass, sill: C.sill, strek: { col: C.lint, h: 0.25 } })];
  muur('baksteen', C.brick, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  muur('pleister', C.white, rect(L, 0, R, GND), [rect(L + 0.7, 0.12, R - 0.7, 3.9)]);
  k.mat('schrijnwerk').pane(0, 0.12, 3.9, R - L - 1.4, { z: WALL - 0.06, colour: C.frame, glass: '23272b', cols: 3, rows: 1, transom: 2.6, top: { cols: 3, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  k.mat('schrijnwerk');
  letters(k, 'SISSY-BOY', 0, 3.35, WALL + 0.02, 2.4, 0.4, { font: 'archivoBlack', colour: 'e9e9e9', depth: 0.012 });
  band('pleister', L, R, EAVE, EAVE + 0.45, C.white, 0.05);
  consoles([-2.55, -0.85, 0.85, 2.55], EAVE + 0.45, C.white, { h: 0.6, b: 0.2, uit: 0.28 });
  k.mat('pleister').ledge(L - 0.06, R + 0.06, EAVE + 0.45, prof([[0.12, 0.1], [0.28, 0.14], [0.44, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.85, 10.1, 7, '55585c', { uit: 0.3 });
}

// ── Akerkhof 15 (BAG 0014100010949394, 6,0 m; Junior Shop): drie traveeën baksteen (bleker, oranjebruin) met witte kozijnen,
//    groen glas-in-lood bovenlicht in de lange vensters, onderaan een donkergrijs front met drie aluminium luifelkasten (de
//    middelste draagt het bord JUNIOR SHOP) en twee pijlers van rolsteen; witte kroonlijst. Gezien: Commons "Groningen Akerkhof 15.JPG"
//    (CWKramer, 2010-10-01, frontaal van onderen; 223 px/m). ──
const g15 = gevel('0014100010949394', [-232.0, 265.7], [-226.2, 264.0]);
{
  k.node('ak15-voor');
  const M = maatFoto(g15, { l: 146, r: 1484, gy: 2300 });
  const C = { brick: '947569', lint: 'a07e71', white: 'f1ede5', slate: '5f666b', box: 'dad8d3', stone: '6a5d4a' };
  const W = [];
  for (const [a, b] of [[255, 555], [655, 975], [1060, 1400]]) W.push({ x0: a, x1: b, yTop: 595, yBot: 1190, cols: 1, rows: 1, transom: 770, tcols: 1, trows: 1, kozijn: C.white, glas: '8e9aa0', frame: 0.09, sill: C.white, strek: { col: C.lint, h: 0.3 } });
  for (const [a, b] of [[295, 585], [672, 945], [1040, 1235]]) W.push({ x0: a, x1: b, yTop: 295, yBot: 500, cols: 2, rows: 1, kozijn: C.white, glas: '4a545a', frame: 0.09, sill: C.white, strek: { col: C.lint, h: 0.25 } });
  const fasc = M.Y(1215), top = M.Y(250);
  muur('baksteen', C.brick, rect(M.L, fasc, M.R, top), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  // groen glas-in-lood bovenlicht (kleurvlak achter het bovenlicht) is al het glas van het raam; hier alleen de kleur
  muur('pleister', C.slate, rect(M.L, M.Y(1450), M.R, fasc), []);
  // pijlers van rolsteen en glazen pui met drie luifelkasten
  const pw = 0.7;
  k.mat('natuursteen').block(M.L, 0, WALL, M.L + pw, M.Y(1450), WALL + 0.12, C.stone, { skip: ['back'] });
  k.block(M.R - pw, 0, WALL, M.R, M.Y(1450), WALL + 0.12, C.stone, { skip: ['back'] });
  muur('pleister', '3c4044', rect(M.L + pw, 0.1, M.R - pw, M.Y(1450)), []);
  k.mat('schrijnwerk').pane(0, 0.12, M.Y(1750), M.R - M.L - 2 * pw, { z: WALL + 0.01, colour: '77797c', glass: '1c2024', cols: 4, rows: 1, frame: 0.06, depth: 0.08, lean: true });
  k.mat('ijzer');
  const bz = (x0, x1, dz) => k.block(M.X(x0), M.Y(1690), WALL, M.X(x1), M.Y(1380), WALL + dz, C.box, { skip: ['back'] });
  bz(60, 520, 0.7); bz(605, 1055, 0.85); bz(1100, 1600, 0.7);
  merkBord(k, 'JUNIOR SHOP', { x: M.X(830), y: M.Y(1560) - 0.2, z: WALL + 0.85, w: 1.7, h: 0.38, tekst: 'JUNIOR SHOP', bord: false, fg: '5e5f62', font: 'playfair' });
  band('pleister', M.L, M.R, top, M.Y(150), C.white, 0.05);
  k.mat('pleister').ledge(M.L - 0.1, M.R + 0.1, M.Y(150), prof([[0.12, 0.1], [0.3, 0.14], [0.5, 0.2]]), C.white, { ends: true });
  roofBack(k, M.L + 0.1, M.R - 0.1, M.Y(40) + 0.2, 11.6, 7, '55585c', { uit: 0.3 });
}

// ── Akerkhof 17 (BAG 0014100010947954, 6,0 m; RCE 18419, halsgevel 1733; Apotheek Venema): donkerbruine baksteen, drie
//    traveeën (twee grote vensters met gestreepte markies en een balkonhek, één links), halsgevel met gouden randen, kartelrand en
//    cartouche 1733; begane grond: twee winkelramen met crèmekleurige houten lijst, ingang met zwarte deur, grijs stenen plint.
//    Gezien: Commons "Groningen Akerkhof 17.JPG" (CWKramer, 2010-09-27, frontaal; 145 px/m). ──
const g17 = gevel('0014100010947954', [-237.7, 267.6], [-232.0, 265.7]);
{
  k.node('ak17-voor');
  const M = maatFoto(g17, { l: 272, r: 1140, gy: 1995 });
  const C = { brick: '786562', lint: '87706d', cream: 'e4d6ba', frame: '24282a', gold: 'd8b860', slate: '4a4d52', plint: '9a968e', glass: '5d6970' };
  const L = M.L, R = M.R, xc = M.X(706), EAVE = M.Y(500);
  const W = [];
  for (const [a, b] of [[615, 775], [850, 1030], [385, 525]]) W.push({ x0: a, x1: b, yTop: 850, yBot: 1190, cols: 2, rows: 3, transom: 960, tcols: 2, trows: 1, kozijn: C.frame, glas: C.glass, frame: 0.07, omlijst: { col: C.cream, b: 0.1 }, strek: { col: '87706d', h: 0.28 }, markies: a === 385 ? null : ['c9a964', 'efe6cf'] });
  W.push({ x0: 635, x1: 770, yTop: 545, yBot: 715, cols: 1, rows: 2, kozijn: C.cream, glas: C.glass, frame: 0.07, sill: C.plint });
  // ground floor: shop windows and the door
  W.push({ x0: 335, x1: 515, yTop: 1400, yBot: 1870, cols: 2, rows: 3, transom: 1580, tcols: 2, trows: 1, kozijn: C.cream, glas: '3a4046', frame: 0.07, sill: C.plint });
  W.push({ x0: 868, x1: 1075, yTop: 1405, yBot: 1865, cols: 2, rows: 3, transom: 1580, tcols: 2, trows: 1, kozijn: C.cream, glas: '3a4046', frame: 0.07, sill: C.plint });
  W.push({ x0: 598, x1: 780, yTop: 1385, yBot: 1975, cols: 1, rows: 1, panel: 1800, panelKleur: '16181a', transom: 1530, tcols: 3, trows: 1, kozijn: '16181a', glas: '1f2428', frame: 0.07 });
  const h = 1.0; // halsbreedte/2
  const yc = M.Y(150), top = M.Y(65);
  const arc = []; for (let i = 1; i < 12; i++) { const a = (Math.PI * i) / 12; arc.push([xc + h * Math.cos(a), yc + (top - yc) * Math.sin(a)]); }
  const outline = [[L, 0], [R, 0], [R, EAVE], [xc + h + 0.55, EAVE], [xc + h + 0.12, EAVE + 0.4], [xc + h, EAVE + 0.55], [xc + h, yc], ...arc, [xc - h, yc], [xc - h, EAVE + 0.55], [xc - h - 0.12, EAVE + 0.4], [xc - h - 0.55, EAVE], [L, EAVE]];
  muur('baksteen', C.brick, outline, W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  band('natuursteen', L, R, 0, M.Y(1870), C.plint, 0.08); // grijs stenen plint
  band('pleister', M.X(320), M.X(530), M.Y(1400), M.Y(1320), C.cream, 0.1);
  band('pleister', M.X(865), M.X(1085), M.Y(1405), M.Y(1325), C.cream, 0.1);
  band('pleister', M.X(595), M.X(785), M.Y(1385), M.Y(1330), C.cream, 0.1);
  hek(k, M.X(615), M.X(775), M.Y(1190), M.Y(1190) + 0.9, WALL + 0.1, '1d2124');
  hek(k, M.X(850), M.X(1030), M.Y(1190), M.Y(1190) + 0.9, WALL + 0.1, '1d2124');
  // gouden randen langs hals en schouders, cartouche 1733
  k.mat('schrijnwerk');
  for (const s of [-1, 1]) {
    k.block(xc + s * h - (s > 0 ? 0 : 0.12), EAVE + 0.55, WALL, xc + s * h + (s > 0 ? 0.12 : 0), yc, WALL + 0.06, C.gold, { skip: ['back'] });
    k.block(xc + s * (h + 0.3) - 0.3, EAVE, WALL, xc + s * (h + 0.3) + 0.3, EAVE + 0.14, WALL + 0.06, C.gold, { skip: ['back'] });
  }
  k.block(xc - h - 0.1, yc - 0.06, WALL, xc + h + 0.1, yc + 0.1, WALL + 0.08, C.gold, { skip: ['back'] });
  k.block(xc - 0.6, M.Y(190), WALL, xc + 0.6, M.Y(150) + 0.9, WALL + 0.05, C.slate, { skip: ['back'] });
  k.mat('schrijnwerk');
  letters(k, '1733', xc, M.Y(150) + 0.55, WALL + 0.06, 0.8, 0.25, { font: 'playfair', colour: 'd9d0bc', depth: 0.012 });
  // neon Apotheek Venema in de boogramen
  k.mat('neon');
  letters(k, 'Apotheek Venema', M.X(425), M.Y(1530), WALL + 0.08, 1.15, 0.22, { font: 'pacifico', colour: 'e0304a', depth: 0.014 });
  letters(k, 'Apotheek Venema', M.X(970), M.Y(1530), WALL + 0.08, 1.15, 0.22, { font: 'pacifico', colour: 'e0304a', depth: 0.014 });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.1, EAVE + 2.6, 6, '8a4a32', { uit: 0.3 });
}

// ── Akerkhof 9 (BAG 0014100010921027, 5,1 m; Van Vuure): smal pand van drie lagen: begane grond zwart gepolijst graniet met
//    bronzen deur, daarboven een renaissance-venster met verguld ornament en gestreepte markies, hogerop baksteen. Gezien alleen
//    aan de rand van Commons "Groningen Akerkhof 11.JPG" (rechts) en schuin in Mapillary 2021 (dashcam): verdiepingen **geschat**. ──
const g9 = gevel('0014100010921027', [-212.2, 259.2], [-207.5, 257.3]);
{
  k.node('ak9-voor');
  const M = meters(g9), L = M.L, R = M.R;
  const C = { brick: '705f5c', white: 'e8e0cc', gold: 'd6b25a', glass: '4a545a', granit: '262628', frame: '2a2a2c' };
  const EAVE = 11.3, GND = 4.3;
  const W = [{ x0: -0.85, x1: 0.85, yBot: 5.0, yTop: 7.4, cols: 2, rows: 2, transom: 6.6, tcols: 2, trows: 1, kozijn: '8c2f2a', glas: C.glass, omlijst: { col: C.white, b: 0.14 }, markies: ['c9a964', 'e8dcc0'] },
    { x0: -0.7, x1: 0.7, yBot: 8.2, yTop: 10.4, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: 'd6d2c8', strek: { col: 'a77a66', h: 0.28 } }];
  muur('baksteen', C.brick, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  band('pleister', -1.0, 1.0, 7.5, 7.8, C.gold, 0.1); // verguld ornament boven het venster
  muur('natuursteen', C.granit, rect(L, 0, R, GND), [rect(L + 0.4, 0.15, R - 0.5, 3.6)]);
  k.mat('schrijnwerk').pane((L + 0.4 + R - 0.5) / 2, 0.15, 3.6, R - L - 0.9, { z: WALL - 0.06, colour: '5a4630', glass: '1a1d20', cols: 2, rows: 1, transom: 2.5, top: { cols: 2, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  band('pleister', L, R, EAVE, EAVE + 0.4, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.4, prof([[0.1, 0.1], [0.24, 0.14], [0.36, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.8, 12.9, 6, '55585c', { uit: 0.3 });
}

// ── Akerkhof 5 (BAG 0014100010937446, 4,6 m; gemeentelijk monument, wederopbouw 1949; hoek Stoeldraaierstraat 2e-g): smal
//    hoog pand (14,3 m) in licht natuursteengrijs met regelmatig raster van vensters en een plat dak. Gezien alleen heel schuin in
//    Mapillary 2012/2021 (grijs-crème blok bij de Korenbeurs); alle maten **geschat**. ──
const g5 = gevel('0014100010937446', [-199.7, 254.1], [-195.4, 252.5]);
{
  k.node('ak5-voor');
  const M = meters(g5), L = M.L, R = M.R;
  const C = { wall: 'b8b2a2', frame: '4a4f52', glass: '58656b', band: 'd2cdbf' };
  const EAVE = 13.7, GND = 4.2;
  const W = [];
  for (const [y0, y1] of [[4.9, 6.9], [7.7, 9.7], [10.5, 12.5]]) W.push(...rij(M, [-1.15, 0, 1.15], y0, y1, 0.9, { cols: 1, rows: 2, kozijn: C.frame, glas: C.glass, sill: C.band, frame: 0.06 }));
  muur('natuursteen', C.wall, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  muur('natuursteen', '8e8a82', rect(L, 0, R, GND), [rect(L + 0.4, 0.15, R - 0.4, 3.5)]);
  k.mat('schrijnwerk').pane(0, 0.15, 3.5, R - L - 0.8, { z: WALL - 0.06, colour: '3a3d40', glass: '1c2024', cols: 2, rows: 1, transom: 2.5, top: { cols: 2, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  band('natuursteen', L, R, EAVE, EAVE + 0.3, C.band, 0.1);
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.3, 14.5, 6, '55585c', { uit: 0.1 });
}

save('akerkhof-1', k, [
  { knoop: 'ak5-voor', bag: '0014100010937446', gevel: g5 },
  { knoop: 'ak9-voor', bag: '0014100010921027', gevel: g9 },
  { knoop: 'ak11-voor', bag: '0014100010921028', gevel: g11 },
  { knoop: 'ak13-voor', bag: '0014100010956480', gevel: g13 },
  { knoop: 'ak15-voor', bag: '0014100010949394', gevel: g15 },
  { knoop: 'ak17-voor', bag: '0014100010947954', gevel: g17 },
], { bron: 'docs/panden/akerkhof-1.md', append: true });
