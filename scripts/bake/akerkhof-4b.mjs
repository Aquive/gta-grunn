// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkhof, plak 4b, docs/panden/akerkhof-4b.md: de twee panden die plak 4 oversloeg. Zuidwand: Akerkhof 22 (De Globe, voormalig
// klooster, hoek Schoolholm) en, aan de westkant van het plein, Akerkhof 32/34 (hoekpand, BAG 0014100010920610).
// Bakken: node scripts/bake/akerkhof-4b.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten 22: uit de frontale Commons-foto "Groningen Akerkhof 22.JPG" (CWKramer, 2010; oostelijk deel 8,4 m = 745 px); 32/34: oostgevel
// uit Commons "Groningen Akerkhof 34.JPG" (links), zuidgevel uit de Mapillary-dashcam 2020-06-09 (grazend) en grotendeels geschat.
// Kleuren: gemeten met scripts/fotokleur.mjs (geen factor), zie docs/panden/akerkhof-4b.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts } from './merk.mjs';
import { fixBlocks, maatFoto, roofBack } from './gevelFoto.mjs';
import { WALL, rect, prof, meters, helpers, raamGat, raamDelen } from './akerkhofKit.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const { muur, band, tanden, rij } = helpers(k);
const bouwRamen = (M, W) => { for (const w of W) raamDelen(k, M, w); };

// ── Akerkhof 22 (BAG 0014100010948986, 1908, RCE 485413 "Akerkhof 22", voormalig klooster; Eeterie de Globe, Humanitas): twee bouwdelen met
//    een gang ertussen. Oostelijk deel (8,4 m, hoek Schoolholm): drie traveeën donkerrode baksteen in drie lagen met tweelichtsvensters
//    onder dubbele boogjes met rooster-metselwerk en grijze natuursteen impostblokken, een kleurrijke tandlijst, bekroond door
//    geknopte schoorstenen/pijlers. Westelijk deel (7,4 m, onder een stompe hoek): lage poort met boog, ronde erker met kegeldak
//    en trapgevel, rechts een tweede poort met hek. Gezien: Commons "Groningen Akerkhof 22.JPG" (frontaal, 88,7 px/m op 1600 breed). ──
const C22 = { brick: '85625c', dark: '6b4a42', stone: 'a9a396', frame: 'd8d0aa', glass: '36413c', roof: '5f6468', gutter: '2c3a33', voeg: 'c9b6ae' };
const g22o = gevel('0014100010948986', [-269.9, 359.1], [-261.9, 356.4]);
{
  k.node('ak22-oost');
  const M = maatFoto(g22o, { l: 245, r: 990, gy: 1030, vs: 0.93 });
  const X = M.X, Y = M.Y, L = M.L, R = M.R;
  const up = (px, py) => [X(px), Y(py)];
  // contour: muur met pijlers (geknopte schoorsteenkoppen) en een lagere rechterhoek
  const top = [up(245, 24), up(330, 24), up(330, 88), up(530, 88), up(530, 50), up(592, 50), up(592, 100), up(740, 100), up(740, 90), up(792, 90), up(792, 165), up(916, 165), up(916, 128), up(990, 128)];
  const outline = [[L, 0], [R, 0], ...top.slice().reverse()];
  const W = [];
  const dubbel = (a, b, y0, y1) => ({ x0: a, x1: b, yTop: y0, yBot: y1, cols: 2, rows: 1, transom: y0 + (y1 - y0) * 0.3, tcols: 4, trows: 2, kozijn: C22.frame, glas: C22.glass, frame: 0.07, depth: 0.08, sill: C22.stone, strek: { col: C22.voeg, h: 0.42 } });
  for (const [a, b] of [[340, 490], [590, 722], [810, 932]]) W.push(dubbel(a, b, 290, 505));
  for (const [a, b] of [[330, 485], [585, 728], [815, 940]]) W.push({ ...dubbel(a, b, 700, 950), sill: C22.stone });
  muur('baksteen', C22.brick, outline, W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  // dubbele rondboogjes (rooster-metselwerk) boven de vensters en de grijze impostblokken
  for (const [a, b, yb] of [[340, 490, 270], [590, 722, 300], [810, 932, 320], [330, 485, 685], [585, 728, 690], [815, 940, 700]]) {
    const xc = (X(a) + X(b)) / 2, span = X(b) - X(a);
    k.mat('baksteen').arch(xc, Y(yb), span + 0.2, 0.3, 0.2, WALL, WALL + 0.04, C22.dark);
    k.mat('natuursteen').block(X(a) - 0.1, Y(yb) - 0.1, WALL, X(a) + 0.08, Y(yb) + 0.18, WALL + 0.05, C22.stone, { skip: ['back'] });
    k.mat('natuursteen').block(X(b) - 0.08, Y(yb) - 0.1, WALL, X(b) + 0.1, Y(yb) + 0.18, WALL + 0.05, C22.stone, { skip: ['back'] });
  }
  // plint en banden: donkere plint, patroonlijst onder de bovenvensters, kroonfries met tandlijst
  band('baksteen', L, R, Y(1030), Y(955), C22.dark, 0.05);
  band('natuursteen', L, R, Y(545) + 0.03, Y(530), C22.stone, 0.05);
  band('baksteen', L, R, Y(570), Y(545), C22.dark, 0.04);
  tanden(L, R, Y(190), Y(165), C22.dark, 'baksteen');
  band('baksteen', L, R, Y(215), Y(190), C22.dark, 0.05);
  // pijlers met geknopte kop
  for (const [a, b, yt] of [[245, 330, 24], [530, 592, 50], [740, 792, 90]]) {
    k.mat('natuursteen').block(X(a) - 0.04, Y(yt) - 0.05, WALL, X(b) + 0.04, Y(yt), WALL + 0.12, C22.stone, { skip: ['back'] });
    band('baksteen', X(a), X(b), Y(yt + 80), Y(yt + 66), C22.dark, 0.09);
  }
  roofBack(k, L + 0.1, R - 0.1, Y(165) + 0.2, Y(165) + 1.6, 7, C22.roof, { uit: 0.2 });
}

const g22w = gevel('0014100010948986', [-283.4, 363.8], [-276.1, 362.6]);
{
  k.node('ak22-west');
  const M = maatFoto(g22w, { l: 995, r: 1780, gy: 1010, vs: 0.95 });
  const X = M.X, Y = M.Y, L = M.L, R = M.R;
  const up = (px, py) => [X(px), Y(py)];
  // trapgevel links (kraagstenen), muur rechts lager; het kegeldak van de erker komt er los voor
  const top = [up(995, 330), up(1005, 330), up(1005, 262), up(1060, 262), up(1060, 225), up(1110, 225), up(1110, 190), up(1160, 190), up(1160, 150), up(1215, 150), up(1215, 100), up(1260, 100),
    up(1260, 160), up(1330, 160), up(1330, 235), up(1560, 235), up(1560, 300), up(1780, 300)];
  const outline = [[L, 0], [R, 0], ...top.slice().reverse()];
  const W = [];
  // gang links: boogpoort met donkere deur
  W.push({ x0: 1010, x1: 1095, yTop: 780, yBot: 1000, boog: 0.45, cols: 1, rows: 1, kozijn: '2b2420', glas: '1d1e1c', frame: 0.08, depth: 0.12, sill: null });
  // smalle spitse vensters in de gangmuur
  W.push({ x0: 1000, x1: 1022, yTop: 380, yBot: 520, boog: 0.15, cols: 1, rows: 2, kozijn: C22.frame, glas: C22.glass, frame: 0.05, sill: null });
  // erker: twee boogvensters boven (op de verdieping) en twee hoge vensters beneden
  for (const [a, b] of [[1155, 1212], [1255, 1302]]) W.push({ x0: a, x1: b, yTop: 335, yBot: 490, boog: 0.3, cols: 1, rows: 2, kozijn: C22.frame, glas: C22.glass, frame: 0.06, sill: C22.stone });
  for (const [a, b] of [[1168, 1236], [1270, 1338]]) W.push({ x0: a, x1: b, yTop: 655, yBot: 865, cols: 1, rows: 2, kozijn: '5a3f33', glas: C22.glass, frame: 0.07, sill: C22.stone, strek: { col: C22.voeg, h: 0.3 }, transom: 705, tcols: 2, trows: 1 });
  // rechts: klein raam en venster met luifel, poort met hek
  W.push({ x0: 1430, x1: 1472, yTop: 395, yBot: 470, cols: 1, rows: 1, kozijn: C22.frame, glas: C22.glass, frame: 0.05, sill: C22.stone });
  W.push({ x0: 1425, x1: 1505, yTop: 665, yBot: 710, cols: 2, rows: 1, kozijn: '2b2a28', glas: C22.glass, frame: 0.05, sill: C22.stone });
  W.push({ x0: 1425, x1: 1515, yTop: 770, yBot: 935, boog: 0.4, cols: 1, rows: 1, kozijn: '2b2420', glas: '1d1e1c', frame: 0.08, depth: 0.12, sill: null });
  muur('baksteen', C22.brick, outline, W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  band('baksteen', L, R, Y(1010), Y(955), C22.dark, 0.05);
  band('natuursteen', L, R, Y(560), Y(548), C22.stone, 0.05);
  // erker: ronde (achthoekige) uitbouw als blok met schuine hoeken, kegeldak van leien
  const ex0 = X(1150), ex1 = X(1345), ey0 = Y(880), ey1 = Y(250), uit = 0.75;
  const ring = (y, g = 0) => [[ex0 - g, y, WALL], [ex0 - g, y, WALL + 0.3], [ex0 + 0.45 - g, y, WALL + uit + g], [ex1 - 0.45 + g, y, WALL + uit + g], [ex1 + g, y, WALL + 0.3], [ex1 + g, y, WALL]];
  k.mat('baksteen').add([...ring(ey0), ...ring(ey1)], [0, 1, 2, 3, 4].map((i) => [i, i + 1, i + 7, i + 6]), C22.brick);
  const xm = (ex0 + ex1) / 2;
  k.mat('dak').add([...ring(ey1, 0.12), [xm, Y(95), WALL + 0.5]], [0, 1, 2, 3, 4].map((i) => [i, i + 1, 6]), C22.roof);
  band('natuursteen', ex0 - 0.04, ex1 + 0.04, Y(560) + 0.03, Y(548) + 0.05, C22.stone, uit + 0.05);
  roofBack(k, L + 0.1, R - 0.1, Y(235) + 0.2, Y(235) + 2.2, 7, C22.roof, { uit: 0.2 });
}

// Schoolholm-zijgevel van 22 (de smalle, schuin gezien traveeën links op de foto): zelfde indeling, geschat.
const g22s = gevel('0014100010948986', [-260.1, 357.1], [-251.1, 370.2]);
{
  k.node('ak22-schoolholm');
  const M = meters(g22s), L = M.L, R = M.R, w = R - L;
  const n = Math.max(3, Math.round(w / 2.6)), xs = Array.from({ length: n }, (_, i) => L + (w * (i + 0.5)) / n);
  const Wn = [...rij(M, xs, 5.1, 7.4, 1.1, { cols: 1, rows: 2, kozijn: C22.frame, glas: C22.glass, sill: C22.stone, boog: 0.3, strek: { col: C22.voeg, h: 0.3 } }),
    ...rij(M, xs, 1.1, 3.6, 1.1, { cols: 1, rows: 2, kozijn: C22.frame, glas: C22.glass, sill: C22.stone, boog: 0.3, strek: { col: C22.voeg, h: 0.3 } })];
  muur('baksteen', C22.brick, rect(L, 0, R, 9.4), Wn.map((q) => raamGat(M, q)));
  bouwRamen(M, Wn);
  band('baksteen', L, R, 0, 0.8, C22.dark, 0.05);
  band('natuursteen', L, R, 4.2, 4.35, C22.stone, 0.05);
  tanden(L, R, 8.6, 8.9, C22.dark, 'baksteen');
  roofBack(k, L + 0.1, R - 0.1, 9.6, 11.0, 8, C22.roof, { uit: 0.2 });
}

// ── Akerkhof 32/34 (BAG 0014100010920610, 1906, 15,5 m; Lente Verswaren): hoog hoekpand van vier lagen in donkere, grijsbruine baksteen met
//    witte speklagen en witte kozijnen; begane grond: wit/grijs gestreept portaal met zwarte deur (oostgevel, de plein-zijde) en een
//    bakstenen onderbouw met grote ramen (zuidgevel, aan de zijstraat). Gezien: Commons "Groningen Akerkhof 34.JPG" (2010, links van
//    het midden, schuin) en Mapillary 272241694629681 / 534705424223469 (2020-06-09, schuin); de indeling en de dakvorm zijn **geschat**. ──
const C34 = { brick: '4d3f41', white: 'efece4', frame: 'f0ede6', glass: '2f363a', plint: '3d3d42', pale: 'd8d6d4', grey: '52535b', roof: '5a5e60', door: '1b1c1e' };
function hoekpand(naam, g, o) {
  k.node(naam);
  const M = meters(g), L = M.L, R = M.R, w = R - L;
  const GND = 4.3, EAVE = 14.6;
  const n = o.travee, xs = Array.from({ length: n }, (_, i) => L + (w * (i + 0.5)) / n);
  const Wn = [];
  for (const [y0, y1] of [[5.0, 7.3], [8.4, 10.7], [11.8, 14.0]]) Wn.push(...rij(M, xs, y0, y1, o.breed ?? 1.3, { cols: 2, rows: 2, transom: undefined, kozijn: C34.frame, glas: C34.glass, sill: C34.white, omlijst: { col: C34.white, b: 0.1 } }));
  muur('baksteen', C34.brick, rect(L, GND, R, EAVE), Wn.map((q) => raamGat(M, q)));
  bouwRamen(M, Wn);
  // speklagen: witte banden op borstwering- en lateihoogte, bredere lijst boven de begane grond en onder de goot
  for (const y of [7.5, 8.2, 10.9, 11.6]) band('pleister', L, R, y, y + 0.14, C34.white, 0.05);
  band('pleister', L, R, GND, GND + 0.35, C34.white, 0.08);
  band('pleister', L, R, EAVE - 0.5, EAVE, C34.white, 0.08);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.1, 0.1], [0.24, 0.16], [0.38, 0.26]]), C34.white, { ends: true });
  // begane grond
  const gw = o.begane(M, L, R, w);
  muur('baksteen', o.plint ?? C34.brick, rect(L, 0, R, GND), gw.holes);
  bouwRamen(M, gw.parts);
  band('natuursteen', L, R, 0, 0.5, C34.plint, 0.06);
  hipLike(L, R, EAVE);
}
function hipLike(L, R, EAVE) { roofBack(k, L + 0.1, R - 0.1, EAVE + 0.4, EAVE + 3.0, 8, C34.roof, { uit: 0.3 }); }

const g34o = gevel('0014100010920610', [-336.3, 358.0], [-333.5, 369.3]);
hoekpand('ak34-oost', g34o, {
  travee: 4,
  begane: (M, L, R) => {
    const parts = [
      // noordelijk deel (links gezien vanaf het plein: zuid): boogvenster; zuidelijk portaal rechts: boograam boven zwarte deur
      { x0: L + 0.5, x1: L + 2.6, yBot: 0.8, yTop: 3.7, boog: 0.5, cols: 2, rows: 2, kozijn: C34.frame, glas: C34.glass, frame: 0.08, sill: C34.white, omlijst: { col: C34.white, b: 0.1 } },
      { x0: L + 3.2, x1: L + 5.6, yBot: 0.8, yTop: 3.7, boog: 0.5, cols: 2, rows: 2, kozijn: C34.frame, glas: C34.glass, frame: 0.08, sill: C34.white, omlijst: { col: C34.white, b: 0.1 } },
      { x0: R - 3.2, x1: R - 1.3, yBot: 0.1, yTop: 3.2, cols: 2, rows: 1, panel: 1.5, panelKleur: C34.door, transom: 2.5, tcols: 2, trows: 1, kozijn: C34.door, glas: '15171a', frame: 0.08, sill: null },
    ];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
});
// wit/grijs gestreept portaal (oostgevel, rechts): panelen op de muur
{
  const L = g34o.breedte / 2 - 4.4, R = g34o.breedte / 2;
  k.mat('pleister').block(L, 0.5, WALL, R, 4.3, WALL + 0.06, C34.pale, { skip: ['back'] });
  for (const y of [0.9, 1.7, 2.5, 3.3, 4.0]) k.mat('natuursteen').block(L, y, WALL + 0.06, R, y + 0.22, WALL + 0.09, C34.grey, { skip: ['back'] });
}

const g34z = gevel('0014100010920610', [-333.5, 369.3], [-351.1, 375.7]);
hoekpand('ak34-zuid', g34z, {
  travee: 7, breed: 1.35,
  begane: (M, L, R, w) => {
    const xs = Array.from({ length: 6 }, (_, i) => L + 0.9 + ((w - 1.8) * (i + 0.5)) / 6);
    const parts = [
      ...rij(M, xs.slice(0, 5), 0.9, 3.8, 1.8, { cols: 2, rows: 2, kozijn: C34.frame, glas: C34.glass, sill: C34.white, frame: 0.08, omlijst: { col: C34.white, b: 0.1 } }),
      { x0: R - 2.2, x1: R - 0.8, yBot: 0.15, yTop: 3.3, cols: 1, rows: 1, panel: 1.5, panelKleur: C34.door, transom: 2.5, tcols: 1, trows: 1, kozijn: C34.door, glas: '15171a', frame: 0.08, sill: null },
    ];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
});

save('akerkhof-4b', k, [
  { knoop: 'ak22-oost', bag: '0014100010948986', gevel: g22o },
  { knoop: 'ak22-west', bag: '0014100010948986', gevel: g22w },
  { knoop: 'ak22-schoolholm', bag: '0014100010948986', gevel: g22s },
  { knoop: 'ak34-oost', bag: '0014100010920610', gevel: g34o },
  { knoop: 'ak34-zuid', bag: '0014100010920610', gevel: g34z },
], { bron: 'docs/panden/akerkhof-4b.md', append: true });
