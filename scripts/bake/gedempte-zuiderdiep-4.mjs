// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 4 (docs/panden/gedempte-zuiderdiep-4.md). Zuidwand (kijkt naar het noorden), van oost naar west:
// 48, 50, 54, 56, 62, daarna 86 en 88. Bakken: node scripts/bake/gedempte-zuiderdiep-4.mjs. Assen per knoop: x rechts gezien
// vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkUithang, merkVerticaal, letters, ovaal } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken): kozijn + roeden + glas; grote ruiten (etalage), bogen en deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
  const prev = k.material;
  k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev);
  return k;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const archHole = (xc, y0, w, spring, rise) => [[xc - w / 2, y0], [xc + w / 2, y0], ...k.roundTop(xc, spring, w, { rise, n: 6 }).reverse()];
/** Dak achter de gevel: voorvlak van de dakrand (y0) naar de nok (y1) op `diep` achter de gevel. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const win = (x, y0, y1, w, o = {}) => k.pane(x, y0, y1, w, { z: WALL - 0.06, frame: 0.07, ...o });
const sill = (x, y, w, col, mat = 'natuursteen') => k.mat(mat).block(x - w / 2 - 0.06, y - 0.09, 0, x + w / 2 + 0.06, y, WALL + 0.07, col);
const cornice = (L, R, y, col, big = 1, mat = 'pleister') => k.mat(mat).ledge(L - 0.08, R + 0.08, y, prof([[0.08 * big, 0.06], [0.2 * big, 0.14], [0.34 * big, 0.26]]), col, { ends: true });
/** Steen-/stucomlijsting van een boogvenster: twee stijlen + segmentboog. */
const surround = (xc, y0, w, spring, rise, band, col, mat, z1 = WALL + 0.06) => {
  k.mat(mat);
  k.block(xc - w / 2 - band, y0, 0, xc - w / 2, spring, z1, col); k.block(xc + w / 2, y0, 0, xc + w / 2 + band, spring, z1, col);
  k.arch(xc, spring, w, rise, band, 0, z1, col, { n: 8 });
};
/** Doekluifel (schuin) met rechte voorrand. */
const awning = (x0, x1, y0, y1, uit, col) => {
  k.mat('schrijnwerk').add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};

// Kleuren: herkleur 2026-12-24: baksteen (BR) ×1,4 lineair lichter dan de oude, tegen de ~1,6×-shader gekozen waarden; hex = muurkleur overdag.
const C = { black: '18181a', glass: '1f282c', glassD: '12161a', white: 'e9e4d6', roof: '2c2f33' };

// ── Gedempte Zuiderdiep 86 (BAG 0014100010905469, 6,4 m; gemeentelijk monument): crèmekleurig stucwerk met tanbruine
//    omlijstingen, vier boogvensters boven, onder twee ingangen (dubbele deur, losse deur) en twee etalages, kroonlijst met
//    dakkapel onder een groenig pannendak. GEZIEN: Commons 'Gedempte Zuiderdiep 88-88a' (Hardscarf, 2017-03-11, frontaal,
//    152 px/m; maten ± 0,1 m) en Mapillary 2020/2025 (2020 lichtblauw geschilderd met zalmkleurige lijsten, 2025 weer crème). ──
const g86 = gevel('0014100010905469', [-47.6, 564.2], [-41.1, 564.5]);
{
  k.node('zd86-voor');
  const W = g86.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 6.4);
  const CR = 'c9bfa4', TAN = '9a7650', RED = '57201b', EAVE = 6.35;
  const gnd = [[0.97, 1.68, 0.08, 2.1], [2.75, 1.35, 0.95, 2.1], [4.3, 1.38, 0.95, 2.1], [5.8, 1.0, 0.08, 2.1]];
  const upp = [1.05, 2.45, 3.88, 5.37];
  const holes = [];
  for (const [c, w, y0, sp] of gnd) holes.push(archHole(s(c), y0, w, sp, 0.42));
  for (const c of upp) holes.push(archHole(s(c), 3.45, 1.05, 4.75, 0.5));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, CR, { holes });
  // plint en bandlijst tussen de verdiepingen
  k.mat('pleister').block(L, 0, 0, R, 0.3, WALL + 0.03, 'a79e86');
  k.mat('pleister').ledge(L, R, 3.0, prof([[0.04, 0.1], [0.08, 0.2]]), 'd3cab0');
  for (const [c, w, y0, sp] of gnd) surround(s(c), y0 + (y0 > 0.5 ? 0 : 0.0), w, sp, 0.42, 0.12, TAN, 'pleister');
  for (const c of upp) surround(s(c), 3.45, 1.05, 4.75, 0.5, 0.13, TAN, 'pleister');
  // sleutelstukken boven de bogen
  for (const [c] of gnd) k.mat('pleister').block(s(c) - 0.12, 2.7, 0, s(c) + 0.12, 2.98, WALL + 0.1, TAN);
  for (const c of upp) k.mat('pleister').block(s(c) - 0.13, 5.35, 0, s(c) + 0.13, 5.68, WALL + 0.1, TAN);
  // deuren (donkerrood) en etalages
  k.mat('schrijnwerk');
  k.pane(s(0.97), 0.08, 2.1, 1.68, { z: WALL - 0.06, arched: 0.42, colour: RED, glass: '3a2420', cols: 2, rows: 2, panel: 1.0, panelColour: RED, frame: 0.1, depth: 0.08 });
  k.pane(s(5.8), 0.08, 2.1, 1.0, { z: WALL - 0.06, arched: 0.42, colour: RED, glass: '3a2420', cols: 1, rows: 2, panel: 1.0, panelColour: RED, frame: 0.1, depth: 0.08 });
  k.pane(s(2.75), 0.95, 2.1, 1.35, { z: WALL - 0.06, arched: 0.42, colour: C.white, glass: '9aa3a6', cols: 1, rows: 1, frame: 0.08, depth: 0.08 });
  k.pane(s(4.3), 0.95, 2.1, 1.38, { z: WALL - 0.06, arched: 0.42, colour: C.white, glass: '2a2624', cols: 1, rows: 1, frame: 0.08, depth: 0.08 });
  for (const c of upp) k.pane(s(c), 3.45, 4.75, 1.05, { z: WALL - 0.06, arched: 0.5, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.07, depth: 0.08 });
  for (const c of [2.75, 4.3]) sill(s(c), 0.95, 1.35, TAN, 'pleister');
  cornice(L, R, EAVE - 0.4, 'd6ccb2', 1.2);
  // dakkapel met fronton boven het midden (x 3,1; 1,9 m breed) en tegelkleurig dak
  const dx = s(3.09);
  k.mat('pleister').block(dx - 0.95, EAVE + 0.1, 0, dx + 0.95, EAVE + 1.35, WALL + 0.12, CR);
  surround(dx, EAVE + 0.35, 0.78, EAVE + 0.95, 0.3, 0.1, TAN, 'pleister', WALL + 0.17);
  k.pane(dx, EAVE + 0.35, EAVE + 0.95, 0.78, { z: WALL - 0.02, arched: 0.3, colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.06, depth: 0.08 });
  k.mat('pleister').ledgeAlong(dx - 1.05, EAVE + 1.35, dx, EAVE + 1.85, prof([[0.05, 0.08], [0.16, 0.14]]), 'd6ccb2');
  k.mat('pleister').ledgeAlong(dx, EAVE + 1.85, dx + 1.05, EAVE + 1.35, prof([[0.05, 0.08], [0.16, 0.14]]), 'd6ccb2');
  k.mat('pleister').slab([[dx - 1.0, EAVE + 1.35], [dx + 1.0, EAVE + 1.35], [dx, EAVE + 1.8]], 0, WALL + 0.12, CR, { sides: false });
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 7.5, 3.2, '39452f', { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 88, 88a (BAG 0014100010938860, 6,0 m; 1915): donkerbruinrode baksteen, begane grond met zwarte
//    fascia 'CHRISTINE le DUC' (wit, met masker), glazen etalage, zwarte tegelwand, blauwe deur (88a) tussen witte
//    gestapelde natuurstenen stijlen; boven twee verdiepingsvensters en drie ramen, steil zwart pannendak met dakramen.
//    GEZIEN: Mapillary 2020 (o.a. 165414435515850, 497034945054574), Commons 2017 (rechterrand). Maten geschat (± 0,3 m). ──
const g88 = gevel('0014100010938860', [-56.2, 563.3], [-50.2, 564.1]);
{
  k.node('zd88-voor');
  const W = g88.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 6.0);
  const BR = '643126', EAVE = 7.0, FRAME = '1b2520';
  const wins = [[0.8, 0.95], [2.15, 0.95], [4.7, 1.6]];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.3)];
  for (const [c, w] of wins) holes.push(rect(s(c - w / 2), 4.25, s(c + w / 2), 6.2));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  // pui: plint, glazen etalage (links), zwarte tegelwand, witte stijlen met blauwe deur (rechts)
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.45, WALL + 0.06, '202022');
  k.pane(s(1.75), 0.45, 3.0, 3.1, { z: WALL - 0.06, colour: 'd9d6cc', glass: '1a1d20', cols: 3, rows: 1, frame: 0.07, depth: 0.1 });
  k.mat('schrijnwerk').block(s(3.3), 0.45, 0, s(4.0), 3.0, WALL + 0.03, '16181a');
  k.mat('natuursteen');
  for (let y = 0.1; y < 3.0; y += 0.5) { k.block(s(4.0), y, 0, s(4.55), y + 0.47, WALL + 0.12, 'c9c6bb'); k.block(s(5.45), y, 0, s(6.0), y + 0.47, WALL + 0.12, 'c9c6bb'); }
  k.pane(s(5.0), 0.1, 2.6, 0.9, { z: WALL - 0.04, colour: '1d2a63', glass: '1a2040', cols: 1, rows: 1, panel: 1.9, panelColour: '1d2a63', frame: 0.07, depth: 0.08 });
  k.mat('schrijnwerk').block(L, 3.0, 0, R, 4.0, WALL + 0.1, '131315'); // zwarte fascia over de hele breedte
  letters(k, 'CHRISTINE', s(1.45), 3.5, WALL + 0.1, 2.2, 0.42, { font: 'archivo', colour: 'f0ece2', depth: 0.02 });
  ovaal(k, s(2.85), 3.55, WALL + 0.1, 0.22, 0.09, 'f0ece2', 0.02); ovaal(k, s(3.45), 3.55, WALL + 0.1, 0.22, 0.09, 'f0ece2', 0.02);
  letters(k, 'le DUC', s(4.4), 3.5, WALL + 0.1, 1.3, 0.42, { font: 'archivo', colour: 'f0ece2', depth: 0.02 });
  for (const [c, w] of wins) {
    win(s(c), 4.25, 6.2, w, { colour: FRAME, glass: C.glass, cols: 2, rows: 3 });
    k.mat('natuursteen').block(s(c) - w / 2 - 0.06, 4.16, 0, s(c) + w / 2 + 0.06, 4.25, WALL + 0.07, '3a2a24');
  }
  k.mat('schrijnwerk').ledge(L - 0.05, R + 0.05, EAVE - 0.3, prof([[0.1, 0.06], [0.28, 0.2]]), '1a2024', { ends: true });
  // steil zwart pannendak met twee dakramen
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 9.3, 3.3, '24272a', { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 62 (BAG 0014100010910221, 4,5 m; gemeentelijk monument, 1895): onder gebosseerde cr\u00e8mekleurige
//    natuursteen met drie boogopeningen, erboven donkerbruine baksteen met twee boogvensters in crème omlijsting,
//    borstweringspaneel met ruit, hoekkwaders en rijke kroonlijst; koffieshop-uithangbord (blauw met groene rand).
//    GEZIEN: Mapillary 1893003310876276, 819700971981563, 920041421904656 (2020). De zijkant van het bord verbergt rechts
//    het derde boogveld; verdiepingshoogte geschat. ──
const g62 = gevel('0014100010910221', [25.7, 544.8], [29.8, 543.0]);
{
  k.node('zd62-voor');
  const W = g62.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 4.5);
  const BR = '57372f', ST = 'cfc3a0', EAVE = 8.2;
  const wins = [[1.05, 1.0], [3.2, 1.15]];
  const holes = [];
  for (const c of [0.65, 2.0, 3.55]) holes.push(archHole(s(c), 0.2, 0.95, 2.35, 0.4));
  for (const [c, w] of wins) holes.push(archHole(s(c), 4.15, w, 6.0, 0.55));
  k.mat('baksteen').slab(rect(L, 3.45, R, EAVE), 0, WALL, BR, { holes: holes.slice(3) });
  k.mat('natuursteen').slab(rect(L, 0, R, 3.45), 0, WALL, ST, { holes: holes.slice(0, 3) });
  k.mat('natuursteen').ledge(L, R, 3.45, prof([[0.04, 0.1], [0.09, 0.2]]), 'e2d8b8');
  // gebosseerde voegen (horizontale lijnen) op de onderverdieping
  for (let y = 0.5; y < 3.4; y += 0.4) k.mat('natuursteen').block(L, y, WALL, R, y + 0.03, WALL + 0.02, '8f8567');
  for (const c of [0.65, 2.0, 3.55]) {
    surround(s(c), 0.2, 0.95, 2.35, 0.4, 0.14, 'e2d8b8', 'natuursteen');
    k.pane(s(c), 0.2, 2.35, 0.95, { z: WALL - 0.06, arched: 0.4, colour: '1c1c1e', glass: '15191c', cols: 1, rows: 2, frame: 0.06, depth: 0.08 });
  }
  for (const [c, w] of wins) {
    surround(s(c), 4.15, w, 6.0, 0.55, 0.16, 'e2d8b8', 'natuursteen');
    k.pane(s(c), 4.15, 6.0, w, { z: WALL - 0.06, arched: 0.55, colour: '1c1c1e', glass: C.glass, cols: 2, rows: 3, frame: 0.07, depth: 0.08 });
    k.mat('natuursteen').block(s(c) - w / 2 - 0.2, 3.5, 0, s(c) + w / 2 + 0.2, 4.15, WALL + 0.06, 'e2d8b8'); // borstwering
    k.mat('natuursteen').block(s(c) - 0.16, 3.72, WALL + 0.06, s(c) + 0.16, 3.96, WALL + 0.08, '9d9174');
  }
  // hoekkwaders links en rechts
  for (let y = 0.3, i = 0; y < 7.9; y += 0.55, i++) {
    const wd = i % 2 ? 0.34 : 0.5;
    k.mat('natuursteen').block(L, y, 0, L + wd, y + 0.5, WALL + 0.05, 'e2d8b8'); k.block(R - wd, y, 0, R, y + 0.5, WALL + 0.05, 'e2d8b8');
  }
  cornice(L, R, EAVE - 0.55, 'e2d8b8', 1.3, 'natuursteen');
  for (const c of [1.0, 2.25, 3.5]) k.mat('natuursteen').block(s(c) - 0.12, EAVE - 0.9, 0, s(c) + 0.12, EAVE - 0.5, WALL + 0.14, 'c8bea2');
  merkUithang(k, 'koffie shop', { x: s(4.35), y: 2.55, z: WALL, w: 1.0, h: 0.8, tekst: 'koffie\nshop', fg: 'e9d27a', bg: '10285e', font: 'archivo', frac: 0.62 });
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 9.9, 4, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 54 (BAG 0014100010931339, 5,6 m; BAG-adres 52–54c): donkerbruine baksteen met crème segmentbogen op
//    kraagstenen, onder een witte pui met grote boogetalage, witte deur (links) en blinde witte nis (rechts); fascia
//    'KON NED VER EHBO AFD GRONINGEN' (Rode Kruis, kleine zwarte letters). GEZIEN: Mapillary 1770775383101126, 400415051431204,
//    2923993317923687 (2020, door parasol deels bedekt). Verdiepingshoogtes en tweede verdieping geschat. ──
const g54 = gevel('0014100010931339', [56.6, 531.5], [61.7, 529.3]);
{
  k.node('zd54-voor');
  const W = g54.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 5.6);
  const BR = '452927', EAVE = 10.2, CRM = 'cdc4aa';
  const wins1 = [[1.45, 1.1], [3.95, 1.35]];
  const holes = [rect(L + 0.01, 0, R - 0.01, 4.1)];
  for (const [c, w] of wins1) holes.push(archHole(s(c), 4.55, w, 6.9, 0.55));
  for (const [c, w] of wins1) holes.push(archHole(s(c), 7.7, w * 0.85, 9.2, 0.4));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  // pui (wit): plint, deur links, boogetalage midden, blinde nis rechts, fascia
  k.mat('pleister').block(L, 0, 0, R, 0.4, WALL + 0.06, '2a2a2c');
  k.pane(s(0.75), 0.4, 3.1, 1.05, { z: WALL - 0.06, colour: 'e6e3da', glass: '30363a', cols: 2, rows: 2, transom: 2.35, top: { cols: 2, rows: 1 }, frame: 0.08, depth: 0.1 });
  k.pane(s(3.0), 0.8, 3.3, 2.3, { z: WALL - 0.06, arched: 0.2, colour: 'e6e3da', glass: '3a4144', cols: 1, rows: 1, frame: 0.08, depth: 0.1, transom: 2.8, top: { cols: 8, rows: 1 } });
  k.mat('pleister').block(s(4.3), 0.4, 0, R - 0.02, 3.2, WALL + 0.05, 'e6e3da');
  k.mat('pleister').block(s(1.4), 0.4, 0, s(1.7), 3.6, WALL + 0.1, 'e6e3da'); // pilaster
  k.mat('pleister').block(L, 3.6, 0, R, 4.2, WALL + 0.12, 'e6e3da'); // fascia
  letters(k, 'KON NED VER EHBO  AFD GRONINGEN', s(2.8), 3.9, WALL + 0.12, 3.6, 0.17, { font: 'archivo', colour: '1c1c1e', depth: 0.01 });
  k.mat('pleister').ledge(L - 0.02, R + 0.02, 4.1, prof([[0.04, 0.1], [0.14, 0.2]]), 'e6e3da');
  for (const [c, w] of wins1) {
    surround(s(c), 4.55, w, 6.9, 0.55, 0.15, CRM, 'natuursteen');
    win(s(c), 4.55, 6.9, w, { arched: 0.55, colour: C.white, glass: C.glass, cols: 2, rows: 3, z: WALL - 0.06 });
    surround(s(c), 7.7, w * 0.85, 9.2, 0.4, 0.13, CRM, 'natuursteen');
    win(s(c), 7.7, 9.2, w * 0.85, { arched: 0.4, colour: C.white, glass: C.glass, cols: 2, rows: 2, z: WALL - 0.06 });
  }
  cornice(L, R, EAVE - 0.4, 'cdc4aa', 1.1, 'natuursteen');
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 11.6, 5, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 56, 56a (BAG 0014100010945559, 10,8 m; gemeentelijk monument, 1894): Grand Café Mr. Bakels, oud
//    Koopmansvereniging-pand: oranjerode baksteen met crème speklagen, bogen met crème kraagstenen, groenblauw lettervlak
//    (fries) boven de pui, donkere plint, houten pui met twee donkergrijze luifels; rechts een erker met smeedijzeren balkon
//    op crème kraagsteen en een boogdeur. GEZIEN: Mapillary 804454816843130, 1139744776488997, 2095228043953704 (2020, schuin).
//    Friestekst niet leesbaar en niet nagebouwd (alleen de kleur); luifeltekst 'LUNCH DINER CAFÉ'. ──
const g56 = gevel('0014100010945559', [44.8, 536.5], [54.7, 532.3]);
{
  k.node('zd56-voor');
  const W = g56.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 10.8);
  const BR = '7c3d29', BAND = 'b09a62', EAVE = 11.3;
  const winsX = [1.0, 3.0, 5.0, 7.0];
  const holes = [rect(L + 0.01, 0, R - 0.01, 4.3)];
  for (const c of winsX) { holes.push(archHole(s(c), 5.0, 1.05, 7.6, 0.5)); holes.push(archHole(s(c), 8.55, 1.0, 10.2, 0.45)); }
  holes.push(rect(s(8.55), 5.0, s(9.95), 7.8)); // erkerdeur/-raam eerste verdieping (naar het balkon)
  holes.push(archHole(s(9.25), 8.55, 1.0, 10.2, 0.45));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  // speklagen (crème banden) tussen de ramen; plint donker
  const gaps = [[-W / 2, s(1.0) - 0.62], ...winsX.slice(0, -1).map((c, i) => [s(c) + 0.62, s(winsX[i + 1]) - 0.62]), [s(7.0) + 0.62, s(8.4)]];
  for (let y = 4.9; y < 10.9; y += 0.62) for (const [a, b] of gaps) if (b - a > 0.2) k.mat('baksteen').block(a, y, 0, b, y + 0.2, WALL + 0.025, BAND);
  k.mat('schrijnwerk').block(L, 0, 0, R, 1.1, WALL + 0.05, '2c3238');
  // houten pui links (tot de erker): twee etalageblokken, deur, luifels
  k.pane(s(2.0), 1.1, 3.9, 3.4, { z: WALL - 0.06, colour: '7a3f1c', glass: '14181b', cols: 4, rows: 1, frame: 0.1, depth: 0.12, transom: 3.2, top: { cols: 4, rows: 1 } });
  k.pane(s(5.5), 1.1, 3.9, 3.4, { z: WALL - 0.06, colour: '7a3f1c', glass: '14181b', cols: 4, rows: 1, frame: 0.1, depth: 0.12, transom: 3.2, top: { cols: 4, rows: 1 } });
  k.pane(s(8.7), 0.15, 3.7, 1.7, { z: WALL - 0.06, colour: '7a3f1c', glass: '14181b', cols: 2, rows: 1, frame: 0.1, depth: 0.12, transom: 2.9, top: { cols: 2, rows: 1 } });
  k.mat('baksteen').block(s(0.0), 3.95, 0, s(8.0), 4.35, WALL + 0.05, 'a89463');
  awning(s(0.2), s(3.7), 3.95, 3.3, 1.1, '33373b');
  awning(s(3.9), s(7.6), 4.0, 3.2, 1.4, '33373b');
  letters(k, 'LUNCH DINER CAFE', s(5.75), 3.35, WALL + 1.38, 2.8, 0.15, { font: 'archivo', colour: 'e6e2d8', depth: 0.01 });
  letters(k, 'Mr. Bakels', s(4.9), 3.7, WALL + 0.9, 1.5, 0.17, { font: 'playfair', colour: 'e6e2d8', depth: 0.01 });
  // fries: groenblauw lettervlak
  k.mat('natuursteen').block(s(0.0), 4.4, 0, s(8.4), 5.0, WALL + 0.04, '2f554f');
  k.mat('natuursteen').ledge(L - 0.02, s(8.4), 5.0, prof([[0.04, 0.1], [0.12, 0.2]]), 'd0c48c');
  // ramen met crème boogomlijsting en kraagstenen
  for (const c of winsX) {
    surround(s(c), 5.0, 1.05, 7.6, 0.5, 0.15, BAND, 'baksteen');
    win(s(c), 5.0, 7.6, 1.05, { arched: 0.5, colour: '4a5058', glass: C.glass, cols: 2, rows: 2, z: WALL - 0.06 });
    surround(s(c), 8.55, 1.0, 10.2, 0.45, 0.14, BAND, 'baksteen');
    win(s(c), 8.55, 10.2, 1.0, { arched: 0.45, colour: '4a5058', glass: C.glass, cols: 2, rows: 2, z: WALL - 0.06 });
    k.mat('baksteen').block(s(c) - 0.5, 7.0, 0, s(c) - 0.3, 7.5, WALL + 0.1, BAND); k.block(s(c) + 0.3, 7.0, 0, s(c) + 0.5, 7.5, WALL + 0.1, BAND);
  }
  // erker: crème kraagsteen met balkon
  k.mat('natuursteen').block(s(8.5), 4.4, 0, s(10.8), 5.0, WALL + 0.55, 'cdc4aa');
  k.mat('natuursteen').block(s(8.45), 4.95, 0, s(10.8), 5.15, WALL + 0.7, 'cdc4aa');
  k.mat('ijzer');
  for (let x = s(8.5); x < s(10.8); x += 0.22) k.block(x, 5.15, WALL + 0.62, x + 0.03, 6.1, WALL + 0.65, '1c1c1e');
  k.block(s(8.5), 6.05, WALL + 0.6, s(10.8), 6.12, WALL + 0.68, '1c1c1e');
  win(s(9.25), 5.15, 7.8, 1.4, { colour: '4a5058', glass: C.glass, cols: 2, rows: 4, z: WALL - 0.02 });
  surround(s(9.25), 8.55, 1.0, 10.2, 0.45, 0.14, BAND, 'baksteen');
  win(s(9.25), 8.55, 10.2, 1.0, { arched: 0.45, colour: '4a5058', glass: C.glass, cols: 2, rows: 2, z: WALL - 0.06 });
  cornice(L, R, EAVE - 0.4, 'c2b484', 1.3, 'natuursteen');
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 12.6, 5, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 50, 50a (BAG 0014100010917262, 4,8 m; gemeentelijk monument): La Coupe (kapper), zwarte pui met grote
//    etalage onder donkerrode baksteen met witte ramen op drie verdiepingen en een zwart verticaal bord 'La Coupe Coiffures'.
//    GEZIEN: Mapillary 4151118928260861, 1124054124769550 (2020, op afstand); verdiepingen geschat. ──
const g50 = gevel('0014100010917262', [66.3, 527.6], [71.0, 526.6]);
{
  k.node('zd50-voor');
  const W = g50.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 4.8);
  const BR = '5d2e27', EAVE = 10.1;
  const FL = [[4.45, 6.55], [7.25, 9.2]];
  const cols = [1.25, 3.45];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.9)];
  for (const [y0, y1] of FL) for (const c of cols) holes.push(rect(s(c - 0.55), y0, s(c + 0.55), y1));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.5, WALL + 0.06, '121214');
  k.pane(s(2.4), 0.5, 3.1, 4.2, { z: WALL - 0.06, colour: '1a1a1c', glass: '14181b', cols: 3, rows: 1, frame: 0.1, depth: 0.12, transom: 2.5, top: { cols: 6, rows: 1 } });
  k.mat('schrijnwerk').block(L, 3.1, 0, R, 3.95, WALL + 0.1, '141416'); // zwarte fascia
  letters(k, 'La Coupe', s(2.6), 3.52, WALL + 0.1, 2.6, 0.4, { font: 'playfair', colour: 'ece6d8', depth: 0.02 });
  for (const [y0, y1] of FL) for (const c of cols) {
    win(s(c), y0, y1, 1.1, { colour: C.white, glass: C.glass, cols: 2, rows: y1 - y0 > 2 ? 3 : 2, transom: y1 - 0.6, top: { cols: 2, rows: 1 } });
    sill(s(c), y0, 1.1, C.white);
  }
  cornice(L, R, EAVE - 0.4, 'c8bfa6', 1.2);
  merkVerticaal(k, 'La Coupe', { x: s(0.1), y: 4.4, z: WALL, w: 0.5, h: 1.9, tekst: 'LA COUPE', fg: 'f0ece2', bg: '151517', font: 'playfair', d: 0.12 });
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 11.4, 5, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 48, 48a (BAG 0014100010945561, 4,0 m): smal bruinrood huis met oranje voordeur (links), pizza-
//    afhaalpui (rechts, zwart kozijn, 'PIZZA SLICE') en wit stucwerk fronton-kroonlijst, twee witte ramen met groene binnenkant,
//    erboven mansardedak met dakkapel. GEZIEN: Mapillary 300271408230156, 381070769845210 (2020). Dak en dakkapel geschat. ──
const g48 = gevel('0014100010945561', [71.0, 525.8], [74.8, 524.6]);
{
  k.node('zd48-voor');
  const W = g48.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 4.0);
  const BR = '7d4535', EAVE = 7.3;
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.5), rect(s(0.35), 4.4, s(1.45), 6.5), rect(s(2.4), 4.4, s(3.5), 6.5)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.4, WALL + 0.06, '1a1a1c');
  k.pane(s(0.55), 0.1, 3.0, 0.95, { z: WALL - 0.06, colour: 'd8693a', glass: '3a3330', cols: 1, rows: 1, panel: 1.5, panelColour: 'd8693a', transom: 2.55, top: { cols: 1, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.pane(s(2.55), 0.4, 3.0, 2.2, { z: WALL - 0.06, colour: '2c2f33', glass: '1b2023', cols: 2, rows: 1, frame: 0.09, depth: 0.1 });
  k.mat('pleister').block(s(1.1), 0, 0, s(1.35), 3.5, WALL + 0.06, 'e6e3da');
  k.mat('schrijnwerk').block(s(1.3), 3.0, 0, R, 3.55, WALL + 0.12, '1a1a1c');
  letters(k, 'SLICE', s(2.7), 3.28, WALL + 0.12, 1.0, 0.28, { font: 'archivoBlack', colour: 'f0ece2', depth: 0.02 });
  merkUithang(k, 'Pizza Slice', { x: s(3.9), y: 2.5, z: WALL, w: 0.8, h: 0.4, tekst: 'PIZZA\nSLICE', fg: '1c1c1e', bg: 'ece8dc', font: 'archivoBlack', frac: 0.5 });
  k.mat('pleister').block(L, 3.5, 0, R, 4.0, WALL + 0.1, 'd6d0c0'); // fries boven de pui
  for (const [a, b] of [[0.35, 1.45], [2.4, 3.5]]) {
    win(s((a + b) / 2), 4.4, 6.5, b - a, { colour: C.white, glass: '1f3a30', cols: 2, rows: 3, transom: 5.8, top: { cols: 2, rows: 1 } });
    sill(s((a + b) / 2), 4.4, b - a, C.white, 'pleister');
  }
  cornice(L, R, EAVE - 0.55, 'd6d0c0', 1.6, 'pleister');
  // mansardedak: steil onderdeel met dakkapel
  const dx = s(2.0);
  k.mat('dak').add([[L, EAVE + 0.05, WALL + 0.15], [R, EAVE + 0.05, WALL + 0.15], [R, EAVE + 1.8, -0.4], [L, EAVE + 1.8, -0.4]], [[0, 1, 2, 3]], C.roof);
  k.mat('pleister').block(dx - 0.55, EAVE + 0.3, 0, dx + 0.55, EAVE + 1.7, WALL + 0.0, 'd6d0c0');
  k.pane(dx, EAVE + 0.4, EAVE + 1.55, 0.7, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.06, depth: 0.1 });
  roofBack(L + 0.05, R - 0.05, EAVE + 1.8, 9.0, 3.5, C.roof, { uit: -0.4 });
}

const delen = [
  { knoop: 'zd86-voor', bag: '0014100010905469', gevel: g86 },
  { knoop: 'zd88-voor', bag: '0014100010938860', gevel: g88 },
  { knoop: 'zd62-voor', bag: '0014100010910221', gevel: g62 },
  { knoop: 'zd54-voor', bag: '0014100010931339', gevel: g54 },
  { knoop: 'zd56-voor', bag: '0014100010945559', gevel: g56 },
  { knoop: 'zd50-voor', bag: '0014100010917262', gevel: g50 },
  { knoop: 'zd48-voor', bag: '0014100010945561', gevel: g48 },
];
save('gedempte-zuiderdiep-4', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
