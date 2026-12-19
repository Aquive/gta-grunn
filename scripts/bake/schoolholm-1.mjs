// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Schoolholm, plak 1: de westwand van het Schoolholm-eind (42 wit huisje, 40 rode baksteen met trapgevel) en de
// 1977-blokken aan de Gedempte Zuiderdiep (113-1 donkere baksteen met Chef Piri-Piri, 115 met Lokanta Günes).
// Schoolholm 36 en 38/38a: geen bruikbare foto (alleen veraf en schuin), niet gebakken (docs/panden/schoolholm-1.md).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Maten geschat uit Mapillary
// (schuin, 2019-2020) en de BAG-breedtes. Bakken: node scripts/bake/schoolholm-1.mjs.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const roofBack = (x0, x1, y0, y1, diep, col, uit = 0.3) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

// Schoolholm 42 (BAG 0014100010913507, 1915): de korte westgevel (6,9 m) aan de Schoolholm is het witte huisje met het
// eenrichtingbord (gecontroleerd met de BAG-footprint en Mapillary 179286684101559, 3157174804519719, 2020). Het grijze
// hoekhuis met de zwarte begane grond en het roze buurdeel zitten op het BAG-pand 0014100010925012 (zonder adres, aan de
// Nieuwstad) en horen niet bij deze plak.
const g42 = gevel('0014100010913507', [-175.4, 497.2], [-173.1, 503.7]);
{
  k.node('sh42-voor');
  const W = g42.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'd6d3c8', frame: 'efede6', glass: '2b3338', door: 'e9e7de', roof: '9a4a2c', plint: '4a4c4e' };
  const TOP = 3.9;
  const holes = [rect(s(0.4), 0.55, s(1.4), 2.4), rect(s(1.8), 0.55, s(2.8), 2.4), rect(s(3.5), 0.05, s(4.5), 2.45)];
  k.mat('pleister').slab(rect(L, 0, R, TOP), 0, WALL, C.white, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.3, WALL + 0.04, C.plint);
  for (const x of [0.9, 2.3]) k.pane(s(x), 0.55, 2.4, 1.0, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 1, frame: 0.06, transom: 1.9, top: { cols: 1 } });
  k.pane(s(4.0), 0.05, 2.45, 1.0, { z: WALL - 0.05, colour: C.door, glass: '3a4044', cols: 1, frame: 0.07, panel: 1.7, panelColour: C.door, transom: 2.15, top: { cols: 1 } });
  k.mat('pleister').block(L - 0.03, TOP - 0.25, 0, R + 0.03, TOP, WALL + 0.14, 'f0eee6');
  roofBack(L, R, TOP, 6.0, 4.5, C.roof, 0.3);
}

// ── Schoolholm 40 (BAG 0014100010920555, 1915, 7,5 m hoog): rode baksteen met trapgevel, twee verdiepingen met
//    hoge vensters (witte kozijnen), begane grond met deur en vensters. Schuin gezien (Mapillary 179286684101559); geschat. ──
const g40 = gevel('0014100010920555', [-176.9, 492.8], [-175.4, 497.2]);
{
  k.node('sh40-voor');
  const W = g40.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a2e24', white: 'e6e2d6', frame: 'efede6', glass: '2b3338', sill: '8b8a84' };
  const TOP = 6.9;
  const holes = [rect(s(0.4), 0.5, s(1.7), 2.5), rect(s(2.2), 0.05, s(3.2), 2.4), rect(s(0.55), 3.4, s(1.65), 5.2), rect(s(2.65), 3.4, s(3.75), 5.2), rect(s(1.3), 5.7, s(3.1), 6.7)];
  k.mat('baksteen').slab(rect(L, 0, R, TOP), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.3, WALL + 0.04, '3a3c3e');
  k.pane(s(1.05), 0.5, 2.5, 1.3, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 1, frame: 0.06, transom: 2.0, top: { cols: 1 } });
  k.pane(s(2.7), 0.05, 2.4, 1.0, { z: WALL - 0.05, colour: '2a2a2e', glass: '3a4044', cols: 1, frame: 0.07, panel: 1.6, panelColour: '2a2a2e', transom: 2.1, top: { cols: 1 } });
  for (const x of [1.1, 3.2]) k.pane(s(x), 3.4, 5.2, 1.1, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: 4.6, top: { cols: 2 } });
  k.pane(s(2.2), 5.7, 6.7, 1.8, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
  k.mat('natuursteen').block(L - 0.03, 3.0, 0, R + 0.03, 3.12, WALL + 0.06, C.sill);
  k.mat('pleister').block(L - 0.04, TOP, 0, R + 0.04, TOP + 0.2, WALL + 0.12, C.white);
  roofBack(L, R, TOP + 0.2, 8.0, 5.0, '2f3033', 0.1);
}

// ── Gedempte Zuiderdiep 113-1 (BAG 0014100010918491, 1977): donkere baksteen, drie verdiepingen, steil zwart pannendak
//    met twee dakkapellen; begane grond met drie grote etalageruiten (Chef Piri-Piri, Aksaray Supermarkt).
//    Mapillary 3902090569909132 (2020, schuin): gezien; maten geschat. ──
const g113 = gevel('0014100010918491', [-181.3, 524.7], [-180.7, 516.9]);
{
  k.node('zd113-voor');
  const W = g113.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '3b312e', band: '8b8a84', frame: 'e9e7e0', glass: '14181b', roof: '2b2e33' };
  const G1 = 3.6, EAVE = 9.4;
  const AX = [1.5, 3.9, 6.3];
  const holes = [
    ...[0.35, 2.85, 5.35].map((x) => rect(s(x), 0.55, s(x + 2.1), 3.1)),
    ...AX.flatMap((x) => [rect(s(x) - 0.45, 4.2, s(x) + 0.45, 6.0), rect(s(x) - 0.45, 7.0, s(x) + 0.45, 8.6)]),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.04, '262626');
  // betonband boven de winkelpui
  k.block(L - 0.03, 3.15, 0, R + 0.03, 3.65, WALL + 0.12, C.band);
  for (const x of [0.35, 2.85, 5.35]) k.pane(s(x + 1.05), 0.55, 3.1, 2.1, { z: WALL - 0.05, colour: '1c1e20', glass: C.glass, cols: 2, frame: 0.06, transom: 2.6, top: { cols: 2 } });
  for (const x of AX) for (const [y0, y1] of [[4.2, 6.0], [7.0, 8.6]]) {
    k.pane(s(x), y0, y1, 0.9, { z: WALL - 0.05, colour: C.frame, glass: '2a3338', cols: 1, frame: 0.06 });
    k.mat('natuursteen').block(s(x) - 0.55, y0 - 0.08, 0, s(x) + 0.55, y0, WALL + 0.06, C.band);
  }
  k.mat('natuursteen').block(L - 0.03, EAVE - 0.18, 0, R + 0.03, EAVE, WALL + 0.2, C.band);
  roofBack(L, R, EAVE, 11.83, 3.0, C.roof, 0.2);
  // dakramen (Velux) op het dak: z volgt het dakvlak (EAVE → nok 11,83 over 3 m diepte)
  const rz = (y) => WALL + 0.2 - ((y - EAVE) * (3 + WALL + 0.2)) / (11.83 - EAVE) + 0.03;
  for (const x of [AX[0], AX[2]]) k.mat('glas').add([[s(x) - 0.4, EAVE + 0.5, rz(EAVE + 0.5)], [s(x) + 0.4, EAVE + 0.5, rz(EAVE + 0.5)], [s(x) + 0.4, EAVE + 1.3, rz(EAVE + 1.3)], [s(x) - 0.4, EAVE + 1.3, rz(EAVE + 1.3)]], [[0, 1, 2, 3]], '1a2228');
  merkBord(k, 'Chef Piri-Piri', { x: s(1.4), y: 3.4, z: WALL + 0.14, w: 2.3, h: 0.3, tekst: 'CHEF PIRI-PIRI', bord: true, bg: '16110f', fg: 'f2f0ea', font: 'archivo', frac: 0.7, depth: 0.02, bordDiepte: 0.05 });
  merkBord(k, 'Aksaray Supermarkt', { x: s(6.4), y: 3.4, z: WALL + 0.14, w: 2.4, h: 0.3, tekst: 'AKSARAY', bord: true, bg: 'c2262d', fg: 'f6f4ee', font: 'archivo', frac: 0.7, depth: 0.02, bordDiepte: 0.05 });
}

// ── Gedempte Zuiderdiep 115 (BAG 0014100010916193, 1977; horeca Lokanta Günes): donkere baksteen, lager gedeelte
//    met half schuin dak en zonnepanelen; begane grond restaurantpui met groen zonnescherm. Schuin gezien; geschat. ──
const g115 = gevel('0014100010916193', [-180.7, 516.9], [-180.1, 509.7]);
{
  k.node('zd115-voor');
  const W = g115.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4a342d', band: '8b8a84', frame: 'e9e7e0', glass: '14181b', roof: '2b2e33' };
  const EAVE = 6.4;
  const holes = [rect(s(0.4), 0.55, s(3.2), 3.0), rect(s(3.7), 0.15, s(4.8), 3.05), rect(s(5.2), 0.55, s(6.8), 3.0),
    rect(s(1.0), 4.0, s(2.0), 5.6), rect(s(3.2), 4.0, s(4.2), 5.6), rect(s(5.4), 4.0, s(6.4), 5.6)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.04, '262626');
  k.block(L - 0.03, 3.15, 0, R + 0.03, 3.55, WALL + 0.1, C.band);
  k.pane(s(1.8), 0.55, 3.0, 2.8, { z: WALL - 0.05, colour: '1c1e20', glass: C.glass, cols: 2, frame: 0.06, transom: 2.5, top: { cols: 2 } });
  k.pane(s(4.25), 0.15, 3.05, 1.1, { z: WALL - 0.05, colour: '1c1e20', glass: '2a3036', cols: 1, frame: 0.07, panel: 1.0, panelColour: '1c1e20', transom: 2.5, top: { cols: 1 } });
  k.pane(s(6.0), 0.55, 3.0, 1.6, { z: WALL - 0.05, colour: '1c1e20', glass: C.glass, cols: 2, frame: 0.06, transom: 2.5, top: { cols: 2 } });
  for (const x of [1.5, 3.7, 5.9]) k.pane(s(x), 4.0, 5.6, 1.0, { z: WALL - 0.05, colour: C.frame, glass: '2a3338', cols: 1, frame: 0.06 });
  k.mat('schrijnwerk').block(s(0.3), 3.2, WALL, s(3.3), 3.7, WALL + 0.9, '2e6b3e'); // groen zonnescherm Lokanta Günes
  k.mat('natuursteen').block(L - 0.03, EAVE - 0.18, 0, R + 0.03, EAVE, WALL + 0.2, C.band);
  roofBack(L, R, EAVE, 10.0, 5.0, C.roof, 0.2);
  merkBord(k, 'Lokanta Günes', { x: s(5.9), y: 3.3, z: WALL + 0.05, w: 1.6, h: 0.28, tekst: 'LOKANTA GÜNES', bord: false, fg: 'e8c34a', font: 'archivo', frac: 0.8, depth: 0.02 });
  merkUithang(k, 'Chef Piri-Piri', { x: s(0.15), y: 2.9, z: WALL + 0.05, w: 0.7, h: 0.35, d: 0.06, uit: 0.08, tekst: 'CHEF PIRI-PIRI', bg: '16110f', fg: 'f2f0ea', font: 'archivo', frac: 0.2 });
}

save('schoolholm-1', k, [
  { knoop: 'sh42-voor', bag: '0014100010913507', gevel: g42 },
  { knoop: 'sh40-voor', bag: '0014100010920555', gevel: g40 },
  { knoop: 'zd113-voor', bag: '0014100010918491', gevel: g113 },
  { knoop: 'zd115-voor', bag: '0014100010916193', gevel: g115 },
], { bron: 'docs/panden/schoolholm-1.md', append: true });
