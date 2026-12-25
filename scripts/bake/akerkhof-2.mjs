// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkhof, plak 2, docs/panden/akerkhof-2.md. Noordwand (kijkt naar het zuiden), van oost naar west: 19a/b, 21, 23, 25 en,
// voorbij de Akerkstraat, 35 (Bakker de Rappe, gevel 1890) en 37 (Hugo Boss).
// Bakken: node scripts/bake/akerkhof-2.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: 35 uit de Commons-foto "Groningen Akerkhof 33.JPG" (CWKramer, 2010-10-01, schuin van onderen); alle andere panden
// uit grazende Mapillary-beelden (2012, 2021, 2024) en RCE-tekst: **geschat**. Kleuren = de kleur overdag op de foto (geen compensatie).
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';
import { fixBlocks, roofBack } from './gevelFoto.mjs';
import { WALL, rect, archHole, prof, meters, helpers, raamGat, raamDelen } from './akerkhofKit.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const { muur, band, tanden, consoles, rij } = helpers(k);
const bouwRamen = (M, W) => { for (const w of W) raamDelen(k, M, w); };

// ── Akerkhof 19a/b (BAG 0014100010921029, 6,6 m; gemeentelijk monument, 1550): drie lagen donkere baksteen met witte schuiframen
//    (twaalfruits), onderaan een zwart houten pui met crème lijst en rode accenten. Gezien alleen aan de linkerrand van Commons
//    "Groningen Akerkhof 17.JPG" (2010) en schuin in Mapillary 2024: indeling en kleuren **geschat**. ──
const g19 = gevel('0014100010921029', [-243.9, 269.8], [-237.7, 267.6]);
{
  k.node('ak19-voor');
  const M = meters(g19), L = M.L, R = M.R;
  const C = { brick: '764838', white: 'ece6d6', glass: '4a545a', pui: '1c1d1f', cream: 'dccdb0' };
  const EAVE = 11.3, GND = 4.5;
  const W = [...rij(M, [-1.8, 0, 1.8], 5.0, 7.5, 1.3, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: 'd6d2c8', strek: { col: '9c6652', h: 0.28 } }),
    ...rij(M, [-1.8, 0, 1.8], 8.2, 10.3, 1.2, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: 'd6d2c8', strek: { col: '9c6652', h: 0.28 } })];
  muur('baksteen', C.brick, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  muur('schrijnwerk', C.pui, rect(L, 0, R, GND), [rect(L + 0.5, 0.15, R - 0.5, 3.7)]);
  k.mat('schrijnwerk').pane(0, 0.15, 3.7, R - L - 1.0, { z: WALL - 0.06, colour: '2a2220', glass: '1a1d20', cols: 3, rows: 1, transom: 2.7, top: { cols: 3, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  band('pleister', L, R, 3.95, 4.3, C.cream, 0.1);
  band('pleister', L, R, EAVE, EAVE + 0.4, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.4, prof([[0.1, 0.1], [0.24, 0.14], [0.36, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.8, 12.9, 7, '6a3a2c', { uit: 0.3 });
}

// ── Akerkhof 21 (BAG 0014100010935121, 8,1 m; gemeentelijk monument, 1555; 2012 Purdey Mode, 2024 summum): witte gepleisterde
//    begane grond met drie rondbogen (links de houten ingang, rechts twee etalages), erboven bakstenen verdiepingen met drie
//    hoge boogvensters in witte omlijsting en kleine ramen onder de kroonlijst. Gezien: Mapillary 1647940222429160 (2024-07-07,
//    55° t.o.v. de normaal) en 473700143936688 (2012); maten **geschat**. ──
const g21 = gevel('0014100010935121', [-251.6, 272.2], [-243.9, 269.8]);
{
  k.node('ak21-voor');
  const M = meters(g21), L = M.L, R = M.R;
  const C = { brick: '7a4a3c', white: 'e9e3d6', glass: '3a4248', wood: '9a6a3c', frame: 'e8e2d4' };
  const EAVE = 8.9, GND = 4.0;
  const xs = [-2.55, 0, 2.55];
  const W = [];
  for (const x of xs) W.push({ x0: x - 0.65, x1: x + 0.65, yBot: 4.6, yTop: 6.7, boog: 0.65, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, sill: 'd6d2c8', omlijst: { col: C.white, b: 0.1 } });
  for (const x of xs) W.push({ x0: x - 0.5, x1: x + 0.5, yBot: 7.4, yTop: 8.4, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, sill: 'd6d2c8' });
  muur('baksteen', C.brick, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  // begane grond: wit pleisterwerk met drie rondbogen
  const gh = [archHole(xs[0] - 0.85, 0.12, xs[0] + 0.85, 1.75, 0.85), archHole(xs[1] - 0.85, 0.5, xs[1] + 0.85, 1.75, 0.85), archHole(xs[2] - 0.85, 0.5, xs[2] + 0.85, 1.75, 0.85)];
  muur('pleister', C.white, rect(L, 0, R, GND), gh);
  k.mat('schrijnwerk').pane(xs[0], 0.12, 1.75, 1.7, { z: WALL - 0.06, colour: C.wood, glass: '1a1d20', cols: 2, rows: 1, panel: 1.3, panelColour: C.wood, arched: 0.85, frame: 0.08, depth: 0.08, lean: true });
  for (const x of [xs[1], xs[2]]) k.mat('schrijnwerk').pane(x, 0.5, 1.75, 1.7, { z: WALL - 0.06, colour: '2a2a2c', glass: '2b3338', cols: 2, rows: 1, arched: 0.85, frame: 0.06, depth: 0.08, lean: true });
  band('natuursteen', L, R, 0, 0.5, '8e8a82', 0.06);
  merkBord(k, 'summum', { x: 0, y: 3.5, z: WALL + 0.04, w: 3.4, h: 0.34, tekst: 'summum', bord: false, fg: 'cfc8b8', font: 'archivo' }); // witte reliëfletters op wit (foto 2024)
  band('pleister', L, R, EAVE, EAVE + 0.35, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.35, prof([[0.1, 0.1], [0.24, 0.14], [0.36, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.75, 11.2, 8, '6a3a2c', { uit: 0.3 });
}

// ── Akerkhof 23 (BAG 0014100010951704, 6,4 m; Tommy Hilfiger, 2024 State of Art): wit gepleisterd pand van vier lagen met hoge witte
//    schuiframen (drie traveeën) en zwarte pui met het opschrift STATE OF ART. De BAG-hoogte (7 m) past niet bij de foto: het pand
//    is hoger (± 12,5 m). Gezien: Mapillary 1647940222429160 (2024-07-07, 55°); maten **geschat**. ──
const g23 = gevel('0014100010951704', [-257.7, 274.1], [-251.6, 272.2]);
{
  k.node('ak23-voor');
  const M = meters(g23), L = M.L, R = M.R;
  const C = { wall: 'e6e3dc', white: 'f4f2ec', glass: '5a666c', pui: '16181a' };
  const EAVE = 12.0, GND = 4.2;
  const W = [];
  for (const [y0, y1] of [[4.8, 7.2], [7.9, 10.0], [10.5, 11.5]]) W.push(...rij(M, [-1.95, 0, 1.95], y0, y1, 1.25, { cols: 2, rows: y1 - y0 > 2 ? 3 : 2, kozijn: C.white, glas: C.glass, sill: 'd6d2c8' }));
  muur('pleister', C.wall, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  muur('schrijnwerk', C.pui, rect(L, 0, R, GND), [rect(L + 0.4, 0.15, R - 0.4, 3.5)]);
  k.mat('schrijnwerk').pane(0, 0.15, 3.5, R - L - 0.8, { z: WALL - 0.06, colour: '24262a', glass: '1c2226', cols: 3, rows: 1, transom: 2.6, top: { cols: 3, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  merkBord(k, 'STATE OF ART', { x: -1.2, y: 3.62, z: WALL + 0.03, w: 1.9, h: 0.32, tekst: 'STATE OF ART', bord: false, fg: 'f1f1ee', font: 'archivoBlack' });
  band('pleister', L, R, EAVE, EAVE + 0.4, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.4, prof([[0.12, 0.1], [0.28, 0.14], [0.44, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.8, 13.6, 7, '55585c', { uit: 0.3 });
}

// ── Akerkhof 25 (BAG 0014100010930452, 5,1 m; Akerkstraat 7a-c): smal bakstenen pand van twee lagen onder een lijstgevel. Niet
//    herkenbaar op een foto: alles **geschat** uit de BAG (hoogte 7,9 m) en de aanpalende gevels. ──
const g25 = gevel('0014100010930452', [-262.6, 275.5], [-257.7, 274.1]);
{
  k.node('ak25-voor');
  const M = meters(g25), L = M.L, R = M.R;
  const C = { brick: '7e5040', white: 'ece6d6', glass: '4a545a' };
  const EAVE = 7.2, GND = 3.9;
  const W = rij(M, [-1.0, 1.0], 4.5, 6.6, 1.2, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: 'd6d2c8', strek: { col: 'a06a56', h: 0.26 } });
  muur('baksteen', C.brick, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  muur('schrijnwerk', '2a2a2c', rect(L, 0, R, GND), [rect(L + 0.4, 0.15, R - 0.4, 3.3)]);
  k.mat('schrijnwerk').pane(0, 0.15, 3.3, R - L - 0.8, { z: WALL - 0.06, colour: '3a3a3c', glass: '1a1d20', cols: 2, rows: 1, transom: 2.5, top: { cols: 2, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  band('pleister', L, R, EAVE, EAVE + 0.35, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.35, prof([[0.1, 0.1], [0.24, 0.14], [0.36, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.75, 9.0, 7, '6a3a2c', { uit: 0.3 });
}

// ── Akerkhof 33/35 (BAG 0014100010939445, 5,0 m; RCE 18421 "smal pand onder zadeldak tegen puntgevel", 1890; Bakker de Rappe,
//    schoenlapper): bakstenen trapgevel met witte natuursteenbanden (speklagen) en hoekblokken, twee grote vensters op de
//    verdieping, begane grond bekleed met zwarte geglazuurde tegels met gele accenten, marineblauw bord BAKKER DE RAPPE SCHOEN
//    LAPPER (gele letters en figuurtje) en glazen pui. Gezien: Commons "Groningen Akerkhof 33.JPG" (CWKramer, 2010-10-01) en Mapillary
//    495369178465351 (2021-04-20). Verdieping/topgevel uit de foto geschaald op 5,0 m; zijkanten niet gezien. ──
const g35 = gevel('0014100010939445', [-292.3, 284.5], [-287.5, 283.2]);
{
  k.node('ak35-voor');
  const M = meters(g35), L = M.L, R = M.R;
  const C = { brick: '6f3f30', white: 'ece5d6', glass: '2e3438', tile: '1a1a1c', geel: 'f0c020', navy: '1c2340' };
  const EAVE = 8.8, GAB = 13.0, GND = 4.4, neck = 0.9, steps = 3;
  const dx = (R - neck / 2) / steps, dy = (GAB - EAVE) / (steps + 1);
  const right = [[R, GND], [R, EAVE]];
  for (let i = 0; i < steps; i++) right.push([R - i * dx, EAVE + (i + 1) * dy], [R - (i + 1) * dx, EAVE + (i + 1) * dy]);
  right.push([neck / 2, GAB]);
  const outline = [...right, ...right.slice(1, -1).map(([x, y]) => [-x, y]).reverse(), [-neck / 2, GAB]].slice();
  // links: spiegel van de rechterkant, van boven naar beneden
  const left = right.slice(1).map(([x, y]) => [-x, y]).reverse();
  const poly = [[L, GND], [R, GND], ...right.slice(1), ...left.slice(0, -1)];
  void outline;
  const W = [{ x0: -1.6, x1: -0.45, yBot: 4.9, yTop: 7.4, cols: 2, rows: 3, kozijn: '2a2c2e', glas: C.glass, omlijst: { col: C.white, b: 0.14 }, sill: C.white },
    { x0: 0.35, x1: 1.5, yBot: 4.8, yTop: 7.3, cols: 2, rows: 3, kozijn: '2a2c2e', glas: C.glass, omlijst: { col: C.white, b: 0.14 }, sill: C.white },
    { x0: -0.5, x1: 0.5, yBot: 9.4, yTop: 11.6, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.white }];
  muur('baksteen', C.brick, poly, W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  // speklagen: witte banden en hoekblokken
  for (const y of [7.55, 8.5]) band('natuursteen', L, R, y, y + 0.22, C.white, 0.06);
  for (let y = 4.6; y < 8.5; y += 0.72) { band('natuursteen', L, L + 0.5, y, y + 0.34, C.white, 0.06); band('natuursteen', R - 0.5, R, y + 0.36, y + 0.7, C.white, 0.06); }
  for (let i = 0; i < steps; i++) { const yy = EAVE + (i + 1) * dy; band('natuursteen', R - (i + 1) * dx - 0.02, R - i * dx + 0.04, yy - 0.04, yy + 0.2, C.white, 0.08); band('natuursteen', -(R - i * dx) - 0.04, -(R - (i + 1) * dx) + 0.02, yy - 0.04, yy + 0.2, C.white, 0.08); }
  // begane grond: zwarte tegels, gele accenten, marineblauw bord, glazen pui
  muur('pleister', C.tile, rect(L, 0, R, GND), [rect(-1.65, 0.12, 1.65, 3.1)]);
  k.mat('schrijnwerk').pane(0, 0.12, 3.1, 3.3, { z: WALL - 0.06, colour: 'e8e4da', glass: '2a2f33', cols: 3, rows: 1, transom: 2.6, top: { cols: 3, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  for (const x of [L + 0.2, R - 0.45]) band('pleister', x, x + 0.25, 0.3, 4.4, C.geel, 0.04);
  band('pleister', -0.6, 0.45, 4.0, 4.28, C.geel, 0.04);
  k.mat('schrijnwerk').block(-1.7, 3.2, WALL, 1.7, 4.0, WALL + 0.1, C.navy, { skip: ['back'] });
  k.mat('neon');
  ['BAKKER', 'DE RAPPE', 'SCHOEN', 'LAPPER'].forEach((t, i) => letters(k, t, -0.75, 3.88 - i * 0.18, WALL + 0.11, 0.9, 0.14, { font: 'archivo', colour: C.geel, depth: 0.012, align: 'center' }));
  letters(k, 'Sleutelservice & Schoenmakerij', 0.6, 3.42, WALL + 0.11, 1.4, 0.12, { font: 'archivo', colour: C.geel, depth: 0.012 });
  // topgevel: venster en pui-kroon
  k.mat('pleister').ledge(L - 0.04, R + 0.04, EAVE - 0.05, prof([[0.08, 0.06], [0.16, 0.12], [0.24, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.4, 11.2, 7, '9a4a32', { uit: 0.1 });
}

// ── Akerkhof 37 (BAG 0014100010909328, 7,9 m; gemeentelijk monument, Hugo Boss): hoog pand van vier lagen donkerrode baksteen
//    met witte natuursteenbanden (speklagen) rond de grote vensters; begane grond zwart met bord HUGO BOSS. De BAG-hoogte (5 m)
//    past niet bij de foto's (het pand steekt boven de trapgevel van 35 uit). Gezien alleen aan de linkerrand van Commons "Groningen
//    Akerkhof 33.JPG" (2010) en grazend in Mapillary 2021/2024; indeling **geschat**. ──
const g37 = gevel('0014100010909328', [-299.9, 286.8], [-292.3, 284.5]);
{
  k.node('ak37-voor');
  const M = meters(g37), L = M.L, R = M.R;
  const C = { brick: '6a4036', white: 'ece5d6', glass: '3a4248', pui: '17181a' };
  const EAVE = 14.2, GND = 4.5;
  const W = [];
  for (const [y0, y1] of [[5.0, 7.4], [8.2, 10.6], [11.4, 13.4]]) W.push(...rij(M, [-1.9, 1.9], y0, y1, 1.5, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.white, omlijst: { col: C.white, b: 0.16 } }));
  muur('baksteen', C.brick, rect(L, GND, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  for (const y of [7.7, 10.9]) band('natuursteen', L, R, y, y + 0.2, C.white, 0.06);
  muur('schrijnwerk', C.pui, rect(L, 0, R, GND), [rect(L + 0.5, 0.15, R - 0.5, 3.4)]);
  k.mat('schrijnwerk').pane(0, 0.15, 3.4, R - L - 1.0, { z: WALL - 0.06, colour: '2c2c2e', glass: '1c2024', cols: 3, rows: 1, transom: 2.6, top: { cols: 3, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  merkBord(k, 'HUGO BOSS', { x: 0, y: 3.6, z: WALL + 0.03, w: 2.6, h: 0.5, tekst: 'HUGO BOSS', bord: true, bg: '101010', fg: 'f4f4f2', font: 'archivo' });
  band('pleister', L, R, EAVE, EAVE + 0.4, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.4, prof([[0.12, 0.1], [0.28, 0.14], [0.44, 0.2]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.8, 16.0, 7, '6a3a2c', { uit: 0.3 });
}

save('akerkhof-2', k, [
  { knoop: 'ak19-voor', bag: '0014100010921029', gevel: g19 },
  { knoop: 'ak21-voor', bag: '0014100010935121', gevel: g21 },
  { knoop: 'ak23-voor', bag: '0014100010951704', gevel: g23 },
  { knoop: 'ak25-voor', bag: '0014100010930452', gevel: g25 },
  { knoop: 'ak35-voor', bag: '0014100010939445', gevel: g35 },
  { knoop: 'ak37-voor', bag: '0014100010909328', gevel: g37 },
], { bron: 'docs/panden/akerkhof-2.md', append: true });
