// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat, plak 5 (tussen Butjesstraat/Hardewikerstraat en Havenstraat).
// Westwand (even, kijkt naar ONO) van zuid naar noord: 44 (Louis XVI-herenhuis 1791, nu RUG), 46 en 48 (smalle buren, BAG
// 22188729 en 40038461) en 50 (BAG 40038460, "bij 52"). Oostwand (oneven, kijkt naar WZW): 45 (crème pleister), 51 (De Witte Wolf).
// Bakken: node scripts/bake/oude-boteringestraat-5.mjs. Zie docs/panden/oude-boteringestraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: 50 en 51 uit (bijna) frontale Commons-foto's op de BAG-breedte geschaald (px → m via maatFoto); 44 uit Commons 28215975-77
// (traveeën gelijkmatig over de BAG-breedte, hoogtes uit de foto's); 45, 46, 48 grotendeels geschat. Kleuren = de kleur overdag op de foto.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';
import { WALL, rect, fixBlocks, maatFoto, hipRoof, roofBack, treden, hek, raamGat, raamDelen } from './gevelFoto.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const prof = (layers) => steppedProfile(layers, WALL);
const meters = (g) => ({ W: g.breedte, L: -g.breedte / 2, R: g.breedte / 2, X: (v) => v, Y: (v) => v });
const slabDeel = (mat, col, L, R, y0, y1, holes) => k.mat(mat).slab(rect(L, y0, R, y1), 0, WALL, col, { holes });
const muur = (mat, col, L, R, top, holes) => slabDeel(mat, col, L, R, 0, top, holes);
const band = (mat, x0, x1, y0, y1, col, uit = 0.04) => k.mat(mat).block(x0, y0, WALL, x1, y1, WALL + uit, col, { skip: ['back'] });
const tanden = (x0, x1, y0, y1, col, mat = 'pleister') => { for (let x = x0; x < x1 - 0.1; x += 0.3) k.mat(mat).block(x, y0, WALL, x + 0.14, y1, WALL + 0.09, col, { skip: ['back'] }); };

// ── Oude Boteringestraat 44 (BAG 0014100022188730; Hardewikerstraat 5b / Grote Appelstraat 33d; 1791, rijksmonument, RUG): zeven
//    traveeën mauve-bruine baksteen met olijfgroene (khaki) omlijstingen, het middenrisaliet met pilasters, ornamentele
//    deuromlijsting en gebogen deur, brede fries 'MDCCXCI' met tandlijst, kroonlijst en balustrade met pijlers. Beneden hoge
//    ramen (3,1 m), 1e verdieping hoge schuiframen, 2e verdieping lage. Stoep met trap en smeedijzeren hek.
//    Gezien: Commons 28215975-77 (2013-09-08, schuin van onderen; traveeën gelijkmatig, hoogtes geschat ± 0,4 m), 105601550 (2015). ──
const g44 = gevel('0014100022188730', [-191.6, -86.2], [-183.8, -68.6]);
{
  k.node('ob44-voor');
  const M = meters(g44), L = M.L, R = M.R, p = M.W / 7, cx = (i) => L + (i + 0.5) * p;
  const C = { brick: '8b6b66', olijf: 'a9a276', olijfD: '8d8860', glass: '5a6b7a', frame: '1d2226', door: '14171a' };
  const W = [];
  for (const i of [0, 1, 2, 4, 5, 6]) {
    if (i === 3) continue;
    W.push({ x0: cx(i) - 0.78, x1: cx(i) + 0.78, yBot: 1.9, yTop: 5.0, cols: 2, rows: 4, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: 'a09d95', omlijst: { col: C.olijf, b: 0.09, mat: 'natuursteen' } });
  }
  for (let i = 0; i < 7; i++) {
    W.push({ x0: cx(i) - 0.7, x1: cx(i) + 0.7, yBot: 6.0, yTop: 8.6, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: 'a09d95', omlijst: { col: C.olijf, b: 0.09, mat: 'natuursteen' } });
    W.push({ x0: cx(i) - 0.62, x1: cx(i) + 0.62, yBot: 9.5, yTop: 11.0, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: 'a09d95', omlijst: { col: C.olijf, b: 0.07, mat: 'natuursteen' } });
  }
  // deur in het middenrisaliet: gebogen bovenlicht
  W.push({ x0: cx(3) - 0.85, x1: cx(3) + 0.85, yBot: 1.15, yTop: 4.3, boog: 0.55, cols: 2, rows: 1, transom: 3.0, tcols: 2, trows: 1, panel: 2.5, panelKleur: C.door, kozijn: C.door, glas: '20262b', frame: 0.07 });
  const top = 11.7;
  muur('baksteen', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 1.15, '9a968e', 0.06); // hardstenen plint met souterrain
  // middenrisaliet: olijfgroene pilasters en omlijsting tot de fries, deurportaal met kroon
  const c3 = cx(3);
  band('natuursteen', c3 - 1.45, c3 - 1.0, 1.15, 11.7, C.olijf, 0.1);
  band('natuursteen', c3 + 1.0, c3 + 1.45, 1.15, 11.7, C.olijf, 0.1);
  band('natuursteen', c3 - 1.55, c3 + 1.55, 4.55, 5.05, C.olijf, 0.2); // kuif boven de deur
  band('natuursteen', c3 - 1.1, c3 + 1.1, 8.75, 9.2, C.olijf, 0.14); // waterlijst boven 1e verdieping
  band('natuursteen', c3 - 0.75, c3 + 0.75, 11.0, 11.55, C.olijf, 0.12);
  for (const s of [-1, 1]) k.mat('natuursteen').block(c3 + s * 1.15 - 0.1, 3.7, WALL, c3 + s * 1.15 + 0.1, 4.55, WALL + 0.16, C.olijfD, { skip: ['back'] });
  // fries met jaartal, tandlijst en kroonlijst
  band('natuursteen', L - 0.03, R + 0.03, top, 12.45, 'a4a077', 0.06);
  letters(k, 'MDCCXCI', c3, 12.05, WALL + 0.07, 2.2, 0.28, { font: 'archivo', colour: '8d8860', depth: 0.02 });
  tanden(L + 0.1, R - 0.1, 12.45, 12.75, C.olijf, 'natuursteen');
  k.mat('natuursteen').ledge(L - 0.1, R + 0.1, 12.75, prof([[0.12, 0.1], [0.28, 0.16], [0.46, 0.22]]), C.olijf, { ends: true });
  // balustrade (open spijlen) met pijlers
  k.mat('natuursteen');
  for (let x = L + 0.2; x < R - 0.1; x += 0.28) k.block(x, 13.25, WALL + 0.16, x + 0.1, 13.95, WALL + 0.26, 'b3ad88', { skip: ['back'] });
  band('natuursteen', L, R, 13.95, 14.12, C.olijf, 0.4);
  for (const x of [L + 0.3, c3 - 3.2, c3, c3 + 3.2, R - 0.3]) k.mat('natuursteen').block(x - 0.25, 13.25, WALL + 0.12, x + 0.25, 14.4, WALL + 0.52, C.olijf, { skip: ['back'] });
  hipRoof(k, L + 0.3, R - 0.3, 14.1, 15.4, -2.0, 2.0, 2.2, 6, '5b5a60', { uit: 0.3 });
  // bordes: trap met gebogen leuningen (één massief profiel) en hek langs de stoep
  treden(k, c3 - 1.3, c3 + 1.3, 1.15, { depth: 1.0, steps: 4, tread: 0.32, col: '8f8c86' });
  hek(k, L + 0.3, c3 - 1.4, 0.0, 1.0, WALL + 0.5, '1b1e21');
  hek(k, c3 + 1.4, R - 0.3, 0.0, 1.0, WALL + 0.5, '1b1e21');
}

// ── Oude Boteringestraat 46 (BAG 0014100022188729; 1850, kantoor): smal pand van vier lagen donkere baksteen met witte
//    omlijstingen en een witte kroonlijst, links van 44's noordbuur gezien aan de rechterrand van Commons 28215975 en op
//    het Mapillary-beeld 2020 (tegenover het hotel); verdeling, hoogtes en kleuren **geschat**. ──
const g46 = gevel('0014100022188729', [-193.8, -91.4], [-191.6, -86.2]);
{
  k.node('ob46-voor');
  const M = meters(g46), L = M.L, R = M.R, cx = (i) => L + (i + 0.5) * (M.W / 2);
  const C = { brick: '6e5148', white: 'eeeae0', glass: '5a6b78', frame: '2a2d30', sill: 'b5b0a6' };
  const W = [];
  for (const i of [0, 1]) {
    W.push({ x0: cx(i) - 0.55, x1: cx(i) + 0.55, yBot: 1.1, yTop: 3.3, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.07 } });
    W.push({ x0: cx(i) - 0.55, x1: cx(i) + 0.55, yBot: 4.0, yTop: 6.6, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.07 } });
    W.push({ x0: cx(i) - 0.55, x1: cx(i) + 0.55, yBot: 7.3, yTop: 9.5, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.07 } });
    W.push({ x0: cx(i) - 0.5, x1: cx(i) + 0.5, yBot: 10.2, yTop: 11.4, cols: 2, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.07 } });
  }
  const top = 11.9;
  muur('baksteen', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.7, '8f8a82', 0.05);
  band('pleister', L - 0.03, R + 0.03, top, top + 0.5, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.08, R + 0.08, top + 0.5, prof([[0.12, 0.1], [0.28, 0.14], [0.42, 0.18]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, top + 1.0, 14.2, 5, '5b5a60', { uit: 0.3 });
}

// ── Oude Boteringestraat 48 (BAG 0014100040038461; 1450, 10,3 m): smal grijs gepleisterd pand van drie lagen met witte
//    omlijste vensters en links een deur; gezien aan de linkerrand van Commons 28216064 (2013). Indeling en kleur **geschat**. ──
const g48 = gevel('0014100040038461', [-195.9, -95.7], [-193.8, -91.4]);
{
  k.node('ob48-voor');
  const M = meters(g48), L = M.L, R = M.R, cx = (i) => L + (i + 0.5) * (M.W / 2);
  const C = { wall: 'a29d93', white: 'efece4', glass: '5d6f7c', frame: '2a2d30', sill: 'bdb8ac', door: '16181a' };
  const W = [];
  W.push({ x0: cx(0) - 0.45, x1: cx(0) + 0.45, yBot: 0.25, yTop: 3.0, cols: 1, rows: 1, panel: 2.0, panelKleur: C.door, transom: 2.1, tcols: 1, trows: 1, kozijn: C.door, glas: '20262b', frame: 0.06, omlijst: { col: C.white, b: 0.08 } });
  W.push({ x0: cx(1) - 0.55, x1: cx(1) + 0.55, yBot: 1.0, yTop: 3.2, cols: 1, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: C.sill });
  for (const i of [0, 1]) {
    W.push({ x0: cx(i) - 0.55, x1: cx(i) + 0.55, yBot: 3.9, yTop: 6.4, cols: 1, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.07 } });
    W.push({ x0: cx(i) - 0.55, x1: cx(i) + 0.55, yBot: 7.0, yTop: 9.1, cols: 1, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.07 } });
  }
  const top = 9.8;
  muur('pleister', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.35, '8a867e', 0.05);
  band('pleister', L - 0.03, R + 0.03, top, top + 0.45, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.08, R + 0.08, top + 0.45, prof([[0.12, 0.1], [0.26, 0.14], [0.4, 0.18]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, top + 0.9, 12.0, 5, '5b5a60', { uit: 0.3 });
}

// ── Oude Boteringestraat 50 (BAG 0014100040038460, 'bij 52'; 1450): drie traveeën warme roodbruine baksteen met crème
//    omlijste ramen en strekken met boogstrekken, rechts de deur met crème pilasters, kuif en wit krullend bovenlicht, een brede crème
//    kroonlijst en een schilddakje. Gezien: Commons 28216064 (2013-09-08, frontaal, 209 px/m op 6,75 m). ──
const g50 = gevel('0014100040038460', [-199.1, -101.7], [-196.0, -95.7]);
{
  k.node('ob50-voor');
  const M = maatFoto(g50, { l: 345, r: 1755, gy: 2490, vs: 0.92 });
  const C = { brick: '9b5f4c', lint: 'a46a56', cream: 'e4dac3', frame: '3a4650', glass: '8d9fb0', door: '16181a', sill: '6b7a86' };
  const W = [];
  for (const [a, b] of [[515, 770], [905, 1160], [1300, 1555]]) W.push({ x0: a, x1: b, yTop: 555, yBot: 765, cols: 2, rows: 1, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: C.sill, omlijst: { col: C.cream, b: 0.07 }, strek: { col: C.lint, h: 0.3 } });
  for (const [a, b] of [[495, 745], [900, 1165], [1325, 1590]]) W.push({ x0: a, x1: b, yTop: 910, yBot: 1370, cols: 2, rows: 1, transom: 1040, tcols: 2, trows: 1, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: C.sill, omlijst: { col: C.cream, b: 0.07 }, strek: { col: C.lint, h: 0.3 } });
  for (const [a, b] of [[433, 710], [890, 1165]]) W.push({ x0: a, x1: b, yTop: 1710, yBot: 2290, cols: 2, rows: 3, kozijn: C.frame, glas: '5f6d77', frame: 0.06, sill: C.sill, omlijst: { col: C.cream, b: 0.1 } });
  W.push({ x0: 1390, x1: 1645, yTop: 1945, yBot: 2455, cols: 1, rows: 1, panel: 2300, panelKleur: C.door, kozijn: C.door, glas: '14181c', frame: 0.08 });
  W.push({ x0: 1380, x1: 1605, yTop: 1670, yBot: 1865, cols: 3, rows: 1, kozijn: C.cream, glas: '6b707a', frame: 0.04 });
  const top = M.Y(478);
  muur('baksteen', C.brick, M.L, M.R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', M.L, M.R, 0, 0.25, '7c7a75', 0.05);
  // kuiven boven de benedenramen, deurpilasters met kroonlijst
  for (const [a, b] of [[410, 735], [870, 1190]]) band('pleister', M.X(a), M.X(b), M.Y(1710) + 0.02, M.Y(1630), C.cream, 0.12);
  band('pleister', M.X(1310), M.X(1380), 0, M.Y(1680), C.cream, 0.1);
  band('pleister', M.X(1650), M.X(1720), 0, M.Y(1680), C.cream, 0.1);
  band('pleister', M.X(1290), M.X(1740), M.Y(1700), M.Y(1625), C.cream, 0.16);
  // brede kroonlijst (crème): fries + lijst
  band('pleister', M.L - 0.04, M.R + 0.04, top, M.Y(280), C.cream, 0.05);
  k.mat('pleister').ledge(M.L - 0.1, M.R + 0.1, M.Y(280), prof([[0.12, 0.1], [0.3, 0.16], [0.5, 0.22]]), C.cream, { ends: true });
  hipRoof(k, M.L + 0.3, M.R - 0.3, M.Y(270) + 0.1, M.Y(205), -1.2, 1.2, 1.4, 5, '4a4a52', { uit: 0.5 });
  hek(k, M.X(360), M.X(600), 0, 0.9, WALL + 0.6, '1a1d20');
}

// ── Oude Boteringestraat 45 (BAG 0014100040038457; 1450, 12,8 m): crème gepleisterd pand van vier lagen met witte kozijnen en
//    een zwart gezet plint, links een donkere deur; gezien aan de linkerrand van Mapillary 750451985599024 (2020-05-24, schuin) en de
//    rand van Commons 56999386 (2017); indeling, hoogtes en kleur **geschat**. ──
const g45 = gevel('0014100040038457', [-176.9, -84.3], [-174.6, -78.8]);
{
  k.node('ob45-voor');
  const M = meters(g45), L = M.L, R = M.R, cx = (i) => L + (i + 0.5) * (M.W / 2);
  const C = { wall: 'e3d9bd', white: 'f4f1e8', glass: '3a4650', frame: '24282b', sill: 'cfc9b8' };
  const W = [];
  W.push({ x0: cx(0) - 0.5, x1: cx(0) + 0.5, yBot: 0.3, yTop: 3.2, cols: 1, rows: 1, panel: 2.2, panelKleur: '16181a', transom: 2.4, tcols: 1, trows: 3, kozijn: '16181a', glas: '2a3238', frame: 0.07 });
  W.push({ x0: cx(1) - 0.55, x1: cx(1) + 0.55, yBot: 1.1, yTop: 3.3, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.1 } });
  for (const i of [0, 1]) {
    W.push({ x0: cx(i) - 0.6, x1: cx(i) + 0.6, yBot: 4.0, yTop: 6.6, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.1 } });
    W.push({ x0: cx(i) - 0.6, x1: cx(i) + 0.6, yBot: 7.4, yTop: 9.8, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.1 } });
    W.push({ x0: cx(i) - 0.55, x1: cx(i) + 0.55, yBot: 10.5, yTop: 11.8, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: C.sill, omlijst: { col: C.white, b: 0.08 } });
  }
  const top = 12.2;
  muur('pleister', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.9, '2b2b2e', 0.05);
  band('pleister', L - 0.03, R + 0.03, top, top + 0.5, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.08, R + 0.08, top + 0.5, prof([[0.12, 0.1], [0.26, 0.14], [0.4, 0.18]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, top + 1.0, 14.0, 5, '55555c', { uit: 0.3 });
}

// ── Oude Boteringestraat 51 (BAG 0014100010941645; 1444, OSM-adres 51, 51a; café De Witte Wolf, Metalcafé): drie traveeën donkerbruine
//    baksteen met witte lintelblokken en banden, hoge ramen met roodbruine kozijnen en gordijnen, gele fries, uitkragende roodbruine
//    kroonlijst en dak met zwarte pannen; beneden een zwarte fascia, crème betegelde pui met etalage, open deurnis en krijtbord.
//    Gezien: Commons 56999527 (2017-02-12, frontaal, 322 px/m op 5,5 m); naam en wolf-logo van de ruit en het krijtbord. ──
const g51 = gevel('0014100010941645', [-185.7, -103.1], [-183.3, -97.8]);
{
  k.node('ob51-voor');
  const M = maatFoto(g51, { l: 435, r: 2205, gy: 3620, vs: 0.95 });
  const C = { brick: '5c4136', white: 'efebe2', frame: '8a3a30', cream: 'e6dfbf', yellow: 'd8c880', glass: 'c9c4b6' };
  const Wb = [], Wg = [];
  for (const [a, b] of [[680, 1015], [1150, 1490], [1645, 1995]]) Wb.push({ x0: a, x1: b, yTop: 1600, yBot: 2320, cols: 2, rows: 1, transom: 1840, tcols: 2, trows: 2, kozijn: C.frame, glas: C.glass, frame: 0.07, sill: '9a9488' });
  Wg.push({ x0: 575, x1: 1220, yTop: 2880, yBot: 3500, cols: 1, rows: 1, kozijn: C.cream, glas: '23282c', frame: 0.07 });
  Wg.push({ x0: 1250, x1: 1750, yTop: 2800, yBot: 3500, cols: 2, rows: 1, transom: 3000, tcols: 2, trows: 1, kozijn: C.cream, glas: '14161a', frame: 0.07 }); // open deurnis
  Wg.push({ x0: 1760, x1: 2050, yTop: 2900, yBot: 3300, cols: 1, rows: 1, kozijn: C.cream, glas: '1d1f21', frame: 0.06 });
  // begane grond (crème tegels) tot de fascia, bakstenen verdieping, gele fries
  slabDeel('pleister', C.cream, M.L, M.R, 0, M.Y(2330), Wg.map((w) => raamGat(M, w)));
  slabDeel('baksteen', C.brick, M.L, M.R, M.Y(2330), M.Y(1450), Wb.map((w) => raamGat(M, w)));
  slabDeel('pleister', C.yellow, M.L, M.R, M.Y(1450), M.Y(1230));
  for (const w of [...Wb, ...Wg]) raamDelen(k, M, w);
  band('pleister', M.L, M.R, M.Y(1455), M.Y(1385), C.white, 0.06);
  band('pleister', M.L, M.R, M.Y(1830), M.Y(1790), C.white, 0.05);
  band('pleister', M.L, M.R, M.Y(2335), M.Y(2300), C.white, 0.06);
  for (const [a, b] of [[790, 870], [1230, 1320], [1740, 1820]]) band('pleister', M.X(a), M.X(b), M.Y(1560), M.Y(1440), C.white, 0.1);
  for (const [a, b] of [[700, 1000], [1170, 1470], [1660, 1980]]) band('pleister', M.X(a), M.X(b), M.Y(1615), M.Y(1590), C.white, 0.04);
  // zwarte fascia, markies en deurnis
  band('schrijnwerk', M.L + 0.02, M.R - 0.02, M.Y(2680), M.Y(2410), '17181a', 0.1);
  band('schrijnwerk', M.L, M.R, M.Y(2790), M.Y(2700), 'd4ccb0', 0.15);
  band('natuursteen', M.L, M.R, 0, M.Y(3500), 'ded6b4', 0.04);
  // kroonlijst (roodbruin, uitkragend) en dak met zwarte pannen
  k.mat('pleister').ledge(M.L - 0.1, M.R + 0.1, M.Y(1230), prof([[0.08, 0.08], [0.18, 0.12], [0.3, 0.2]]), '7a4034', { ends: true });
  hipRoof(k, M.L + 0.2, M.R - 0.2, M.Y(1075), M.Y(830), -1.1, 1.1, 1.5, 5, '3f4048', { uit: 0.5 });
  // opschriften: De Witte Wolf op de ruit, Metalcafé op het krijtbord
  letters(k, 'De Witte Wolf', M.X(900), M.Y(3010), WALL + 0.06, M.w(640, 1150), 0.17, { font: 'archivo', colour: 'f0f0ea', depth: 0.015 });
  letters(k, 'METALCAFE', M.X(1905), M.Y(2955), WALL + 0.06, M.w(1790, 2020), 0.09, { font: 'archivo', colour: 'e8e8e0', depth: 0.012 });
}

save('oude-boteringestraat-5', k, [
  { knoop: 'ob44-voor', bag: '0014100022188730', gevel: g44 },
  { knoop: 'ob46-voor', bag: '0014100022188729', gevel: g46 },
  { knoop: 'ob48-voor', bag: '0014100040038461', gevel: g48 },
  { knoop: 'ob50-voor', bag: '0014100040038460', gevel: g50 },
  { knoop: 'ob45-voor', bag: '0014100040038457', gevel: g45 },
  { knoop: 'ob51-voor', bag: '0014100010941645', gevel: g51 },
], { bron: 'docs/panden/oude-boteringestraat-5.md', append: true });
for (const [n, g] of Object.entries({ g44, g46, g48, g50, g45, g51 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
