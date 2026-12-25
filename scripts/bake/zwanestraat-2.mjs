// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Zwanestraat, plak 2 (midden-west): noordkant (oneven) 29 (donkere baksteen, witte pui met blauw scherm), 25 (donkerbruine
// baksteen met witte lijstgevel, frontaal 2017), 9 (crème stuc met zwarte art-nouveau-pui, 1913); zuidkant (even) 28 (witte
// stucgevel met schelpen en guirlandes, 1613, Eetcafé Ugly Duck), 26 (crème stuc met okerkleurige omlijstingen, Bakkerscafé),
// 2-4 (wederopbouw 1940, donkere baksteen, De Overkant van Cleding Raad).
// Bakken: node scripts/bake/zwanestraat-2.mjs. Zie docs/panden/zwanestraat-2.md. Alles in meters; kleuren = de kleur overdag op de foto.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkUithang } from './merk.mjs';
import { WALL, maatFoto, hipRoof, roofBack, treden, hek, raamGat, raamDelen, markies } from './gevelFoto.mjs';
import { zwKit } from './zwanestraatKit.mjs';

await loadMerkFonts();
const { k, prof, meters, assen, slabDeel, muur, band, tanden, kroon, schelp, guirlande, balustrade, rij } = zwKit();
const bouw = (M, mat, col, top, W) => { muur(mat, col, M.L, M.R, top, W.map((w) => raamGat(M, w))); for (const w of W) raamDelen(k, M, w); };

// ════════════════════════════ noordkant (oneven nummers) ════════════════════════════

// ── Zwanestraat 29, 29a (BAG 0014100010948865; 1700, gemeentelijk monument): drie bouwlagen donkerbruine baksteen onder een
//    witte kroonlijst, twee assen hoge vensters met witte omlijsting; beneden een witte pui met blauw zonnescherm (2012: Bubble's;
//    OSM 2026 kent geen naam). Gezien: Mapillary 262965672183511 (2012-08-04, schuin vanaf het oosten, ultragroothoek); assen,
//    verdiepingshoogtes en kleur **geschat** uit dat ene beeld. ──
const g29 = gevel('0014100010948865', [-178.1, 123.6], [-173, 122.5]);
{
  k.node('z29-voor');
  const M = meters(g29), L = M.L, R = M.R, cx = assen(g29, 2);
  const C = { brick: '6b4236', white: 'f1efe8', frame: '24272a', glass: '4a5560', blue: '3a6cb0' };
  const W = [
    ...rij(cx, 4.2, 6.6, 1.0, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'd8d4c8', omlijst: { col: C.white, b: 0.1 } }),
    ...rij(cx, 7.1, 8.6, 0.9, { cols: 2, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'd8d4c8', omlijst: { col: C.white, b: 0.08 } }),
  ];
  // witte pui: fascia met pilasters, etalage en deur links
  const G = [
    { x0: L + 0.45, x1: L + 1.35, yBot: 0.05, yTop: 3.2, cols: 1, rows: 1, panel: 2.3, panelKleur: 'e8e4d8', kozijn: C.white, glas: '2f353a', frame: 0.06 },
    { x0: L + 1.55, x1: R - 0.4, yBot: 0.5, yTop: 3.2, cols: 2, rows: 1, kozijn: C.white, glas: '353c42', frame: 0.06 },
  ];
  muur('baksteen', C.brick, L, R, 9.0, [...W, ...G].map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('pleister', L, R, 0, 0.35, 'd9d6cc', 0.06);
  band('pleister', L, L + 0.3, 0, 3.4, C.white, 0.08); band('pleister', R - 0.3, R, 0, 3.4, C.white, 0.08);
  band('pleister', L, R, 3.4, 4.0, C.white, 0.08);
  for (const w of G) raamDelen(k, M, w);
  markies(k, L + 1.5, R - 0.3, 3.3, C.blue, C.blue, { uit: 0.8, val: 0.3 }); // blauw zonnescherm (2012)
  band('pleister', L - 0.03, R + 0.03, 9.0, 9.35, C.white, 0.05);
  kroon('pleister', L, R, 9.35, C.white);
  roofBack(k, L + 0.1, R - 0.1, 9.9, 12.2, 5, '5a5a52', { uit: 0.3 });
}

// ── Zwanestraat 25, 25a, 25b (BAG 0014100010937249; 1915, gemeentelijk monument): drie assen donkerbruine baksteen met witte,
//    afgeronde omlijstingen en roedenvensters, hoge witte lijstgevel met consoles; beneden witte pui met wit zonnescherm
//    (2017: Musjes; OSM 2025: leegstand, dus geen opschrift). Gezien: Commons 57605985 (2017-03-24, frontaal, 110 px/m). ──
const g25 = gevel('0014100010937249', [-167, 121.1], [-161.8, 120]);
{
  k.node('z25-voor');
  const M = maatFoto(g25, { l: 195, r: 780, gy: 1320, vs: 0.9 });
  const C = { brick: '5c362b', white: 'ece8e0', frame: '262a30', glass: '4d5868', pui: 'f1efe9' };
  const W = [];
  for (const [a, b] of [[272, 398], [443, 555], [595, 700]]) W.push({ x0: a, x1: b, yTop: 282, yBot: 432, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, frame: 0.055, sill: 'dcd8d0', omlijst: { col: C.white, b: 0.09 } });
  for (const [a, b] of [[272, 398], [447, 555], [600, 702]]) W.push({ x0: a, x1: b, yTop: 488, yBot: 797, cols: 2, rows: 4, kozijn: C.frame, glas: C.glass, frame: 0.055, sill: 'dcd8d0', omlijst: { col: C.white, b: 0.09 } });
  const top = M.Y(262), yPui = M.Y(808);
  const Gs = { x0: 268, x1: 722, yTop: 1075, yBot: 1295, cols: 3, rows: 1, kozijn: C.pui, glas: '2f353c', frame: 0.05 };
  slabDeel('pleister', C.pui, M.L, M.R, 0, yPui, [raamGat(M, Gs)]);
  slabDeel('baksteen', C.brick, M.L, M.R, yPui, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  // witte pui: fascia, pilasters, etalage; wit zonnescherm
  band('pleister', M.L, M.R, M.Y(950), M.Y(808), C.pui, 0.1);
  band('pleister', M.L, M.X(268), 0, M.Y(950), C.pui, 0.1); band('pleister', M.X(722), M.R, 0, M.Y(950), C.pui, 0.1);
  raamDelen(k, M, Gs);
  band('pleister', M.L, M.R, 0, M.Y(1305), 'cfcbc2', 0.12);
  markies(k, M.X(262), M.X(728), M.Y(965), 'f6f4ee', 'f6f4ee', { uit: 0.85, val: 0.3 });
  // lijstgevel: wit fries met paneelvakken, kroonlijst en consoles
  band('pleister', M.L - 0.04, M.R + 0.04, top, M.Y(100), C.white, 0.05);
  for (const [a, b] of [[250, 500], [520, 760]]) band('pleister', M.X(a), M.X(b), M.Y(235), M.Y(150), 'e2ded5', 0.09);
  kroon('pleister', M.L, M.R, M.Y(100), C.white, [[0.12, 0.1], [0.28, 0.16], [0.46, 0.22]]);
  for (const x of [M.L + 0.12, M.R - 0.2]) k.mat('pleister').block(x, M.Y(268), WALL, x + 0.18, top, WALL + 0.16, C.white, { skip: ['back'] });
  roofBack(k, M.L + 0.1, M.R - 0.1, M.Y(90) + 0.4, 12.0, 5, '5f5d52', { uit: 0.3 });
}

// ── Zwanestraat 9, 9a (BAG 0014100010906507; ca. 1870 met houten winkelpui van 1913, rijksmonument 486713): crème stuc met witte
//    omlijstingen en stucwerk (kuiven), drie assen: boven rechthoekige vensters, daaronder hoge boogvensters; beneden zwarte
//    art-nouveau-pui met gouden ornament, ronde etalage en deur. 2010: Scotch & Soda met blauw-wit scherm; OSM 2026: Cledingraad
//    (huisstijl niet gezien: geschat). Gezien: Commons 11904146 (2010-10, bijna frontaal, 109 px/m). ──
const g9 = gevel('0014100010906507', [-125.6, 104.1], [-121, 102]);
{
  k.node('z9-voor');
  const P = maatFoto(g9, { l: 285, r: 840, gy: 1370, vs: 1.0 }); // px → m (foto 11904146 op 1125 px breed)
  const M = meters(g9), L = M.L, R = M.R;
  const C = { wall: 'e4d7bd', white: 'f5f2ea', frame: '25302c', glass: '56626a', pui: '1f2022', gold: 'b9ad7a', crest: 'f0ece0' };
  const cx = assen(g9, 3), Wd = [];
  for (const c of cx) Wd.push({ x0: c - 0.5, x1: c + 0.5, yBot: P.Y(400), yTop: P.Y(228), cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: 'e8e4da', omlijst: { col: C.white, b: 0.12 } });
  for (const c of cx) Wd.push({ x0: c - 0.55, x1: c + 0.55, yBot: P.Y(770), yTop: P.Y(450), boog: 0.5, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.055, sill: 'e8e4da', omlijst: { col: C.white, b: 0.12 }, transom: P.Y(560) });
  const top = P.Y(165);
  const px = (a) => P.X(a);
  const G = [
    { x0: px(330), x1: px(560), yBot: 0.6, yTop: 4.1, cols: 3, rows: 1, kozijn: C.pui, glas: '3a3a34', frame: 0.06 },
    { x0: px(575), x1: px(655), yBot: 0.6, yTop: 4.1, cols: 1, rows: 1, kozijn: C.pui, glas: '3a3a34', frame: 0.06 },
    { x0: px(670), x1: px(790), yBot: 0.1, yTop: 4.1, cols: 1, rows: 1, panel: 1.5, panelKleur: C.pui, kozijn: C.pui, glas: '2e2c28', frame: 0.07 },
  ];
  muur('pleister', C.wall, L, R, top, [...Wd, ...G].map((w) => raamGat(M, w)));
  for (const w of Wd) raamDelen(k, M, w);
  for (const c of cx) { schelp(c, P.Y(420), 0.3, C.crest, 0.06); }
  band('pleister', L, R, P.Y(790), P.Y(775), C.white, 0.07);
  // zwarte houten pui: plint, pilasters met ornament, etalage, deur, fascia met opschrift
  const Z = 'schrijnwerk';
  band(Z, L, R, P.Y(840), P.Y(770), C.pui, 0.14); // fascia
  band(Z, L, L + 0.34, 0, P.Y(840), C.pui, 0.14); band(Z, R - 0.34, R, 0, P.Y(840), C.pui, 0.14);
  band('natuursteen', L, R, 0, 0.5, '2c2c2c', 0.18);
  for (const w of G) raamDelen(k, M, w);
  for (const x of [L + 0.17, R - 0.17]) for (let i = 0; i < 5; i++) band(Z, x - 0.06, x + 0.06, 0.9 + i * 0.75, 1.25 + i * 0.75, C.gold, 0.19); // ornament op de pilasters
  letters(k, 'CLEDINGRAAD', 0, P.Y(805), WALL + 0.15, 3.0, 0.2, { font: 'archivo', colour: C.gold, depth: 0.015 });
  markies(k, px(320), px(810), P.Y(900), '2e4a82', 'f0eee6', { uit: 0.85, val: 0.3 });
  kroon('pleister', L, R, top, C.white, [[0.1, 0.1], [0.24, 0.14], [0.4, 0.2]]);
  roofBack(k, L + 0.1, R - 0.1, top + 0.5, 13.6, 5, '54524e', { uit: 0.3 });
}

// ════════════════════════════ zuidkant (even nummers) ════════════════════════════

// ── Zwanestraat 28 (BAG 0014100010960305; gevel 1613, rijksmonument 18744; Eetcafé Ugly Duck): witte stucgevel van drie assen
//    met schelpvullingen boven de vensters, guirlandefries onder de kroonlijst en roedenvensters met bovenlichten boven de pui;
//    beneden een groen-geel scherm. Gezien: Commons 11623963 (2010-09-28, schuin van onderen: verdiepingen naar verhouding
//    over de BAG-hoogte); pui en breedte **geschat**. ──
const g28 = gevel('0014100010960305', [-192.4, 136.5], [-199.1, 137.8]);
{
  k.node('z28-voor');
  const M = meters(g28), L = M.L, R = M.R, cx = assen(g28, 3);
  const C = { wall: 'f0eee4', orn: 'dcd5ad', frame: '1f2326', glass: '3d4852', green: '1f5a34', yellow: 'e7b32a' };
  const W = [
    ...rij(cx, 3.35, 4.0, 1.25, { cols: 4, rows: 2, kozijn: C.frame, glas: C.glass, frame: 0.04 }),
    ...rij(cx, 4.9, 7.5, 1.2, { cols: 2, rows: 4, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: 'dcd9cc', omlijst: { col: C.orn, b: 0.09 } }),
    ...rij(cx, 8.45, 10.0, 1.05, { cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: 'dcd9cc', omlijst: { col: C.orn, b: 0.09 } }),
    { x0: L + 0.4, x1: L + 1.3, yBot: 0.1, yTop: 3.1, cols: 1, rows: 1, panel: 2.0, panelKleur: '23262a', kozijn: '23262a', glas: '2a2f33', frame: 0.06 },
    { x0: L + 1.55, x1: R - 0.5, yBot: 0.55, yTop: 3.1, cols: 3, rows: 1, kozijn: '23262a', glas: '30363b', frame: 0.06 },
  ];
  const top = 11.0;
  muur('pleister', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  for (const c of cx) { schelp(c, 7.62, 0.38, C.orn, 0.05); schelp(c, 10.12, 0.32, C.orn, 0.05); }
  band('natuursteen', L, R, 0, 0.4, '4a4a46', 0.07);
  for (const x of [L, R - 0.3]) band('pleister', x, x + 0.3, 3.1, top, C.orn, 0.05); // hoekpilasters
  band('pleister', L, R, 3.1, 3.3, 'e4e0d2', 0.07); band('pleister', L, R, 4.05, 4.45, C.orn, 0.05);
  // guirlandefries onder de kroonlijst
  band('pleister', L, R, 10.5, 10.95, 'e7e3d4', 0.04);
  guirlande(L + 0.2, R - 0.2, 10.9, C.orn);
  kroon('pleister', L, R, top, C.wall);
  // scherm (groene valletjes, gele banen) met opschrift, uithangbord
  markies(k, L + 1.45, R + 0.1, 3.35, C.yellow, C.yellow, { uit: 0.95, val: 0.38 });
  k.mat('neon'); letters(k, 'UGLY DUCK', (L + R) / 2 + 0.6, 2.95, WALL + 0.93, 3.0, 0.2, { font: 'archivoBlack', colour: 'c8201c', depth: 0.012 });
  k.mat('schrijnwerk').block(L + 1.45, 2.72, WALL + 0.8, R + 0.1, 3.0, WALL + 0.97, C.green, { skip: ['back', 'top'] });
  merkUithang(k, 'Ugly Duck', { x: L + 0.35, y: 3.45, z: WALL + 0.02, w: 0.7, h: 0.55, d: 0.05, uit: 0.04, tekst: 'Ugly Duck\nEetcafé', fg: 'f2e9c9', bg: '1d3a2a', font: 'playfair', frac: 0.36 });
  hipRoof(k, L + 0.3, R - 0.3, top + 0.4, 13.2, -1.4, 1.4, 2.0, 6, '9a4b36', { uit: 0.35 });
}

// ── Zwanestraat 26, 26a-e (BAG 0014100010958697; rijksmonument 18743; 2010: El Rubio, OSM: Bakkerscafe): drie assen crème stuc
//    met okerkleurige omlijstingen en kuiven, daarboven een leien dak met dakkapel; beneden links een deur met hardstenen trap, rechts
//    twee etalagevensters met gele stoffen valletjes. Gezien: Commons 11623828 (2010-09-28, schuin van onderen); breedte/dak
//    **geschat**. ──
const g26 = gevel('0014100010958697', [-185.7, 134.9], [-192.2, 136.5]);
{
  k.node('z26-voor');
  const M = meters(g26), L = M.L, R = M.R, cx = assen(g26, 3);
  const C = { wall: 'e9dab6', orn: 'bda266', frame: '2b3a33', glass: '3c4c52', dak: '4a4d52' };
  const W = [
    ...rij(cx, 8.0, 9.7, 1.0, { boog: 0.35, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, omlijst: { col: C.orn, b: 0.08 }, sill: 'cfc7ae' }),
    ...rij(cx, 4.5, 7.1, 1.15, { boog: 0.45, cols: 2, rows: 4, kozijn: C.frame, glas: C.glass, frame: 0.055, omlijst: { col: C.orn, b: 0.09 }, sill: 'cfc7ae' }),
    { x0: cx[0] - 0.65, x1: cx[0] + 0.65, yBot: 0.9, yTop: 3.7, boog: 0.4, cols: 2, rows: 1, panel: 2.5, panelKleur: '15181a', transom: 2.8, tcols: 2, trows: 1, kozijn: '1c2124', glas: '1a1f22', frame: 0.07, omlijst: { col: C.orn, b: 0.13 } },
    ...rij([cx[1], cx[2]], 1.4, 3.7, 1.1, { boog: 0.4, cols: 2, rows: 3, kozijn: C.frame, glas: '2c3438', frame: 0.06, omlijst: { col: C.orn, b: 0.12 }, sill: 'cfc7ae' }),
  ];
  const top = 10.2;
  muur('pleister', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.9, '8a8a86', 0.06); // plint
  // kuiven boven de vensters (kleine kroontjes), consoles bij de kroonlijst
  for (const c of cx) { schelp(c, 7.75, 0.28, C.orn, 0.05); schelp(c, 10.4, 0.25, C.orn, 0.05); }
  for (const x of [L + 0.1, cx[1], R - 0.3]) band('pleister', x, x + 0.2, top - 0.5, top, C.orn, 0.11);
  kroon('pleister', L, R, top, C.wall);
  // gele valletjes boven de etalages
  for (const c of [cx[1], cx[2]]) markies(k, c - 0.6, c + 0.6, 3.6, 'e8b92e', 'e8b92e', { uit: 0.3, val: 0.3, stripe: 0.2 });
  // trap met hek bij de deur
  treden(k, cx[0] - 0.8, cx[0] + 0.8, 0.9, { depth: 0.8, steps: 3, tread: 0.3, col: '6f7377' });
  hek(k, cx[0] + 0.9, cx[0] + 1.5, 0.0, 0.8, WALL + 0.6, '1b1e21');
  // naam: Bakkerscafé (OSM), huisstijl geschat — kleine gevelletters op de plint boven de etalages
  letters(k, 'Bakkerscafé', (cx[1] + cx[2]) / 2, 3.95, WALL + 0.04, 2.6, 0.22, { font: 'playfair', colour: '6a4a1c', depth: 0.012 });
  hipRoof(k, L + 0.3, R - 0.3, top + 0.4, 13.0, -1.2, 1.2, 2.0, 6, C.dak, { uit: 0.35 });
}

// ── Zwanestraat 2-4, 2-4a/b (BAG 0014100010913480; 1940; OSM: De Overkant van Cleding Raad): wederopbouwblok van vijf lagen
//    donkere baksteen met twee assen hoge smalle vensters, witte natuursteenbanden per verdieping en een platte dakrand; beneden
//    een moderne pui. Geen foto van de gevel gezien (alleen RCE 1977-straatbeelden en Mapillary 2020 van de overkant), dus
//    vensterverdeling en kleur **geschat** (zusterpanden 2-2/2-3 in plak 3). ──
const g24 = gevel('0014100010913480', [-118.4, 110], [-124.1, 112.9]);
{
  k.node('z24-voor');
  const M = meters(g24), L = M.L, R = M.R, cx = assen(g24, 2);
  const C = { brick: '6a3d33', stone: 'd9d2c2', frame: '2b2e32', glass: '4b5660', pui: '24272a' };
  const W = [];
  for (let f = 0; f < 4; f++) W.push(...rij(cx, 4.4 + f * 2.4, 6.55 + f * 2.4, 1.3, { cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: C.stone }));
  W.push({ x0: L + 0.4, x1: R - 0.4, yBot: 0.55, yTop: 3.7, cols: 3, rows: 1, kozijn: C.pui, glas: '2b3238', frame: 0.07 });
  const top = 14.2;
  muur('baksteen', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.5, '34363a', 0.08);
  band('schrijnwerk', L, R, 3.7, 4.3, C.pui, 0.1);
  for (let f = 0; f < 4; f++) band('natuursteen', L, R, 6.6 + f * 2.4, 6.8 + f * 2.4, C.stone, 0.06); // banden onder de borstwering
  band('natuursteen', L - 0.03, R + 0.03, top, top + 0.3, C.stone, 0.09); // dakrand
  roofBack(k, L + 0.1, R - 0.1, top + 0.25, 15.0, 5, '5a5c5e', { uit: 0.1 });
}

save('zwanestraat-2', k, [
  { knoop: 'z29-voor', bag: '0014100010948865', gevel: g29 },
  { knoop: 'z25-voor', bag: '0014100010937249', gevel: g25 },
  { knoop: 'z9-voor', bag: '0014100010906507', gevel: g9 },
  { knoop: 'z28-voor', bag: '0014100010960305', gevel: g28 },
  { knoop: 'z26-voor', bag: '0014100010958697', gevel: g26 },
  { knoop: 'z24-voor', bag: '0014100010913480', gevel: g24 },
], { bron: 'docs/panden/zwanestraat-2.md', append: true });
for (const [n, g] of Object.entries({ g29, g25, g9, g28, g26, g24 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
