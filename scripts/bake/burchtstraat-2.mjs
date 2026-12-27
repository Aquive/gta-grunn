// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Burchtstraat, plak 2: hoekpand Oosterstraat 71 (BAG 956002, twee gevels), de luifelvleugel Burchtstraat 13a (941769),
// Burchtstraat 6 (927709) en Burchtstraat 9 (913557). Niet gebakken: Burchtstraat 8 (937386) en Gedempte Zuiderdiep 7-9
// (927724): geen gevelbeeld. Zie docs/panden/burchtstraat-2.md.
// Bakken: node scripts/bake/burchtstraat-2.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
// gele luifel (schuin doek) boven een raam
const luifel = (x0, x1, y, col, uit = 0.65, h = 0.45) => k.mat('schrijnwerk').add(
  [[x0, y, WALL + uit], [x1, y, WALL + uit], [x1, y + h, WALL + 0.04], [x0, y + h, WALL + 0.04]], [[0, 1, 2, 3]], col);
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse()];
// raam in een muur: gat + kozijn + (optioneel) omlijsting en dorpel
const venster = (cx, y0, y1, w, o) => {
  k.mat('schrijnwerk').pane(cx, y0, y1, w, { colour: o.kozijn, glass: o.glas, cols: o.cols ?? 2, rows: o.rows ?? 3, transom: o.transom ?? y1 - 0.5, frame: o.frame ?? 0.07, bar: 0.03 });
  if (o.lijst) {
    k.mat('pleister');
    k.block(cx - w / 2 - 0.1, y0 - 0.1, 0, cx + w / 2 + 0.1, y0, WALL + 0.09, o.lijst);
    k.block(cx - w / 2 - 0.1, y1, 0, cx + w / 2 + 0.1, y1 + 0.1, WALL + 0.07, o.lijst);
    for (const sx of [-1, 1]) k.block(cx + sx * (w / 2 + 0.05) - 0.05, y0, 0, cx + sx * (w / 2 + 0.05) + 0.05, y1, WALL + 0.06, o.lijst);
  }
};

const GLAS = '1d2528';

// ═══════════ Oosterstraat 71 / hoek (BAG 0014100010956002, 10,3 m): drie lagen, donkere baksteen, ochre houten pui met
//   kroonlijst op de Oosterstraat-zijde (oost), brede brede zuidmuur met Four Roses-doek. Gezien: Commons 'LG-Groningen-
//   Oosterstraat 71' (2013-09-08, schuin vanuit het zuidoosten, door een plataan); bovenverdiepingen deels door het blad. ═══
const gO = gevel('0014100010956002', [271.3, 378.3], [268.4, 372.6]);
{
  k.node('hoek-oost');
  const W = gO.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '866c63', ochre: 'c58f2c', ochreD: 'a87722', plint: '3a3a3c', white: 'e9e5d8', glas: GLAS, zwart: '1c1f22', roof: '7a4a3a' };
  const PUI = 4.3, F1 = [5.0, 7.1], F2 = [7.9, 9.7], EAVE = 10.2, AX = [1.6, 4.7], WW = 1.0;
  const holes = AX.flatMap((x) => [rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]), rect(s(x) - WW / 2, F2[0], s(x) + WW / 2, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, EAVE), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [a, b] of [F1, F2]) venster(s(x), a, b, WW, { kozijn: C.white, glas: C.glas, rows: 4, transom: b - 0.7, lijst: C.white });
  // houten pui: pilasters, twee etalages, glazen deur, boven- en kroonlijst
  k.mat('schrijnwerk');
  k.block(L, 0.5, 0, R, PUI - 0.55, WALL - 0.02, '241d14');
  for (const x of [0, 1.85, 4.05]) k.block(s(x), 0, 0, s(x + 0.32), PUI - 0.4, WALL + 0.14, C.ochre);
  k.block(R - 0.32, 0, 0, R, PUI - 0.4, WALL + 0.14, C.ochre);
  k.block(L, 0, 0, R, 0.55, WALL + 0.08, C.plint);
  for (const [a, b] of [[0.32, 1.85], [4.37, 6.08]]) {
    k.pane((s(a) + s(b)) / 2, 0.7, 3.3, b - a, { z: WALL - 0.05, colour: C.ochreD, glass: '2b2f2d', cols: 1, rows: 1, transom: 2.7, frame: 0.05, bar: 0.04 });
  }
  k.pane(s(3.2), 0.55, 3.35, 1.3, { z: WALL - 0.05, colour: C.ochreD, glass: '1b1d1b', cols: 1, rows: 1, transom: 2.7, frame: 0.06, bar: 0.04 });
  k.mat('pleister');
  k.block(L - 0.03, PUI - 0.55, 0, R + 0.03, PUI - 0.15, WALL + 0.2, C.ochre);
  k.ledge(L - 0.06, R + 0.06, PUI - 0.15, prof([[0.1, 0.18], [0.24, 0.25], [0.36, 0.3]]), C.ochre, { ends: true });
  k.ledge(L - 0.05, R + 0.05, EAVE, prof([[0.06, 0.12], [0.2, 0.16], [0.36, 0.2]]), C.white, { ends: true });
  roofBack(L, R, EAVE + 0.4, 12.4, 6.0, C.roof, { uit: 0.35 });
}
const gS = gevel('0014100010956002', [266.8, 380.5], [271.3, 378.3]);
{
  k.node('hoek-zuid');
  const W = gS.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '866c63', white: 'e9e5d8', glas: GLAS, red: '8c1620', gold: 'c9962b', roof: '7a4a3a', geel: 'd9a82a' };
  const F1 = [5.0, 7.1], F2 = [7.9, 9.7], EAVE = 10.2, AX = [3.7];
  const holes = AX.flatMap((x) => [rect(s(x) - 0.5, F1[0], s(x) + 0.5, F1[1]), rect(s(x) - 0.5, F2[0], s(x) + 0.5, F2[1])]);
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [a, b] of [F1, F2]) venster(s(x), a, b, 1.0, { kozijn: C.white, glas: C.glas, rows: 4, transom: b - 0.7, lijst: C.white });
  luifel(s(3.2), s(4.2), 7.2, C.geel, 0.6, 0.4);
  // Four Roses: rood doek met gouden leeuw
  k.mat('schrijnwerk').block(s(0.9), 1.0, WALL - 0.02, s(2.3), 3.7, WALL + 0.04, C.red);
  k.block(s(1.2), 1.9, WALL + 0.03, s(2.0), 2.9, WALL + 0.05, C.gold);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.06, 0.12], [0.2, 0.16], [0.36, 0.2]]), C.white, { ends: true });
  roofBack(L, R, EAVE + 0.4, 12.4, 6.0, C.roof, { uit: 0.35 });
}

// ═══════════ Burchtstraat 13a (BAG 0014100010941769, 9,4 m): lage vleugel van rode baksteen met een tweede bouwlaag onder een
//   pannendak, gele luifels boven de ramen. Gezien: dezelfde Commons-foto (schuin; ramen en luifels van de bovenlaag
//   gezien, benedenramen achter hagen en fietsen: geschat). ═══
const gW = gevel('0014100010941769', [254.5, 387.2], [266.8, 380.5]);
{
  k.node('wing-voor');
  const W = gW.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '866c63', white: 'e9e5d8', glas: GLAS, geel: 'd9a82a', roof: '8b4a38' };
  const G = [0.9, 2.9], F1 = [3.6, 5.2], EAVE = 6.2, AX = [1.7, 4.6, 7.5, 10.4, 12.7], WW = 0.85;
  const holes = AX.flatMap((x) => [rect(s(x) - WW / 2, G[0], s(x) + WW / 2, G[1]), rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1])]);
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    venster(s(x), G[0], G[1], WW, { kozijn: C.white, glas: C.glas, rows: 3, transom: G[1] - 0.6 });
    venster(s(x), F1[0], F1[1], WW, { kozijn: C.white, glas: C.glas, rows: 3, transom: F1[1] - 0.6 });
    luifel(s(x) - 0.55, s(x) + 0.55, F1[1] - 0.15, C.geel);
    luifel(s(x) - 0.55, s(x) + 0.55, G[1] - 0.15, C.geel);
  }
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.1, 0.14], [0.25, 0.2], [0.4, 0.22]]), C.white, { ends: true });
  roofBack(L, R, EAVE + 0.45, 9.5, 6.0, C.roof, { uit: 0.4 });
}

// ═══════════ Burchtstraat 6 (BAG 0014100010927709, 8,8 m): smal huis van twee lagen met zolderkap, gepleisterde gevel in
//   lichtgele kleur met blokvoegen, drie assen boven (twee ramen + deur beneden), witte lijsten, zwarte kozijnen, zwarte
//   deur met bovenlicht, dakkapel met klokgevel, witte kroonlijst. Gezien: Commons 'Burchtstraat 6' (2017-02-12, schuin). ═══
const g6 = gevel('0014100010927709', [234, 383.4], [238.4, 381.1]);
{
  k.node('b6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (u) => L + u * W;
  const C = { pleister: 'aeab90', white: 'ece8dc', zwart: '1c1f22', glas: '2a3032', dak: '7b5040', plint: '2b2b2d' };
  const GW = [0.8, 3.0], F1 = [3.9, 5.9], EAVE = 6.5;
  const gat = [rect(s(0.14) - 0.45, GW[0], s(0.14) + 0.45, GW[1]), rect(s(0.47) - 0.55, GW[0], s(0.47) + 0.55, GW[1]), rect(s(0.85) - 0.42, 0.3, s(0.85) + 0.42, 3.55),
    ...[0.15, 0.45, 0.76].map((u) => rect(s(u) - 0.45, F1[0], s(u) + 0.45, F1[1]))];
  k.mat('pleister').slab(rect(L, 0.3, R, EAVE), 0, WALL, C.pleister, { holes: gat });
  k.mat('pleister').block(L, 0, 0, R, 0.3, WALL + 0.03, C.plint);
  venster(s(0.14), GW[0], GW[1], 0.9, { kozijn: C.zwart, glas: C.glas, rows: 3, transom: GW[1] - 0.8, lijst: C.white });
  venster(s(0.47), GW[0], GW[1], 1.1, { kozijn: C.zwart, glas: C.glas, rows: 3, transom: GW[1] - 0.8, lijst: C.white });
  for (const u of [0.15, 0.45, 0.76]) venster(s(u), F1[0], F1[1], 0.9, { kozijn: C.zwart, glas: C.glas, rows: 4, transom: F1[1] - 0.8, lijst: C.white });
  k.mat('schrijnwerk').pane(s(0.85), 0.3, 2.9, 0.84, { z: WALL - 0.03, colour: C.zwart, glass: C.zwart, cols: 1, rows: 1, panel: 2.6, panelColour: C.zwart, frame: 0.06 });
  k.pane(s(0.85), 2.9, 3.55, 0.84, { z: WALL - 0.03, colour: C.white, glass: '4d5456', cols: 1, rows: 1, frame: 0.05 });
  k.mat('pleister');
  k.block(s(0.85) - 0.52, 0.3, 0, s(0.85) - 0.42, 3.7, WALL + 0.06, C.white);
  k.block(s(0.85) + 0.42, 0.3, 0, s(0.85) + 0.52, 3.7, WALL + 0.06, C.white);
  k.block(s(0.85) - 0.52, 3.55, 0, s(0.85) + 0.52, 3.7, WALL + 0.06, C.white);
  k.ledge(L - 0.05, R + 0.05, EAVE, prof([[0.1, 0.16], [0.24, 0.22], [0.4, 0.26]]), C.white, { ends: true });
  // dakkapel met klokgevel boven de middelste as
  const dx = s(0.46);
  k.mat('pleister').block(dx - 0.8, EAVE + 0.2, WALL - 0.3, dx + 0.8, EAVE + 2.3, WALL + 0.12, C.white);
  k.mat('schrijnwerk').pane(dx, EAVE + 0.5, EAVE + 2.0, 0.8, { z: WALL + 0.14, colour: C.zwart, glass: C.glas, cols: 2, rows: 3, transom: EAVE + 1.3, frame: 0.05, bar: 0.025 });
  roofBack(L, R, EAVE + 0.45, 8.9, 5.0, C.dak, { uit: 0.4 });
}

// ═══════════ Burchtstraat 9 (BAG 0014100010913557, 7,9 m): rode baksteen, twee lagen met zes assen, crème omlijste hoge
//   schuiframen met zwarte kozijnen en grijsblauwe dorpels, drie zwarte deuren onder een gedeeld bovenlicht, crème
//   kroonlijst met consoles, mosgroen pannendak met dakkapel. Gezien: Commons 'Groningen - Burchtstraat 9' (2017-02-12,
//   frontaal, bewolkt). ═══
const g9 = gevel('0014100010913557', [239.7, 388.1], [230.7, 392.7]);
{
  k.node('b9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (u) => L + u * W;
  const C = { brick: 'a88880', trim: 'c0bfb5', zwart: '1c1f22', glas: '22262d', dak: '4b5348', dorpel: '7d879a' };
  const GW = [0.85, 3.3], F1 = [4.3, 6.9], EAVE = 7.7, U = [0.08, 0.25, 0.42, 0.58, 0.75, 0.92];
  const ww = [1.5, 1.3, 1.1, 1.0, 0.9, 0.9];
  const holes = [];
  U.forEach((u, i) => holes.push(rect(s(u) - ww[i] / 2, F1[0], s(u) + ww[i] / 2, F1[1])));
  for (const i of [0, 1, 4, 5]) holes.push(rect(s(U[i]) - ww[i] / 2, GW[0], s(U[i]) + ww[i] / 2, GW[1]));
  holes.push(rect(s(0.425), 0.2, s(0.575), 3.8));
  k.mat('baksteen').slab(rect(L, 0.2, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.2, WALL + 0.04, '5d5a58');
  U.forEach((u, i) => venster(s(u), F1[0], F1[1], ww[i], { kozijn: C.zwart, glas: C.glas, rows: 4, transom: F1[1] - 0.9, lijst: C.trim }));
  for (const i of [0, 1, 4, 5]) venster(s(U[i]), GW[0], GW[1], ww[i], { kozijn: C.zwart, glas: C.glas, rows: 4, transom: GW[1] - 0.9, lijst: C.trim });
  // drie deuren onder gedeeld bovenlicht
  const d0 = s(0.425), dw = (s(0.575) - s(0.425)) / 3;
  for (let i = 0; i < 3; i++) {
    k.mat('schrijnwerk').pane(d0 + dw * (i + 0.5), 0.2, 2.9, dw - 0.14, { z: WALL - 0.03, colour: C.zwart, glass: C.zwart, cols: 1, rows: 1, panel: 2.7, panelColour: C.zwart, frame: 0.05 });
    k.pane(d0 + dw * (i + 0.5), 2.9, 3.7, dw - 0.14, { z: WALL - 0.03, colour: C.zwart, glass: C.glas, cols: 2, rows: 1, frame: 0.05, bar: 0.03 });
  }
  k.mat('pleister');
  for (let i = 0; i <= 3; i++) k.block(d0 + dw * i - 0.05, 0.2, 0, d0 + dw * i + 0.05, 3.85, WALL + 0.06, C.trim);
  k.block(d0 - 0.1, 3.7, 0, d0 + dw * 3 + 0.1, 3.85, WALL + 0.06, C.trim);
  k.ledge(L - 0.05, R + 0.05, EAVE, prof([[0.08, 0.14], [0.22, 0.2], [0.4, 0.26]]), C.trim, { ends: true });
  for (const u of [0.1, 0.33, 0.5, 0.66, 0.83]) k.block(s(u) - 0.1, EAVE - 0.5, 0, s(u) + 0.1, EAVE - 0.05, WALL + 0.12, C.trim);
  // dakkapel rechts van het midden
  const dx = s(0.62);
  k.mat('pleister').block(dx - 0.9, EAVE + 0.3, WALL - 0.4, dx + 0.9, EAVE + 2.6, WALL + 0.1, C.trim);
  k.mat('schrijnwerk').pane(dx, EAVE + 0.55, EAVE + 2.3, 1.0, { z: WALL + 0.12, colour: C.zwart, glass: C.glas, cols: 3, rows: 3, transom: EAVE + 1.6, frame: 0.05, bar: 0.025 });
  roofBack(L, R, EAVE + 0.45, 11.5, 7.0, C.dak, { uit: 0.4 });
}

save('burchtstraat-2', k, [
  { knoop: 'hoek-oost', bag: '0014100010956002', gevel: gO },
  { knoop: 'hoek-zuid', bag: '0014100010956002', gevel: gS },
  { knoop: 'wing-voor', bag: '0014100010941769', gevel: gW },
  { knoop: 'b6-voor', bag: '0014100010927709', gevel: g6 },
  { knoop: 'b9-voor', bag: '0014100010913557', gevel: g9 },
], { bron: 'docs/panden/burchtstraat-2.md', append: true });
for (const [n, g] of Object.entries({ gO, gS, gW, g6, g9 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'normaal', g.normaal ?? '', );
