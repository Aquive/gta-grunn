// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 9 (voetgangersdeel tussen Grote Markt-kant en Hoogstraatje).
// Westwand van zuid naar noord: 37 (gele baksteen, vier assen, beige pui met zwarte fascia), een strook in het BAG-gat
// 37|35, 35 (wit gepleisterd, drie assen, stenen band, zwarte pui) en 33 (crèmekleurige eclectische stucgevel met
// kuiven, balkonhekjes en zware kroonlijst). Oostwand van noord naar zuid: 26 (voormalig café 1893: rode baksteen met
// witte stucomlijstingen, balkon, natuurstenen pui, mansarde), 32 (baksteen, zwarte pui) en 34 (grijze stenen pui,
// baksteen met olijfgele omlijstingen). Zie docs/panden/herestraat-9.md.
// Opschriften: echte namen in huisstijl zoals op de foto's (PME Legend, steps, New Cvltr, Lady Sting, Calzedonia,
// intimissimi), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-9.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Smal BAG-gat (< 0,4 m): richting van de buurgevel, breedte = het gat langs de gevel, anker in het midden. */
const gapStrip = (a, b, ref) => {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, off = 0.12;
  const breedte = +Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1]).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06 } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass: '22282b', cols, frame, ...(transom != null ? { transom, top: { cols } } : {}) });

// ── Herestraat 37 (BAG 0014100010924804; OSM: kledingwinkel; huisnummer "37" op de penant naast 35, Commons 2014):
//    gele baksteen, vier assen met wit gekozijnde vensters (bovenlicht met fijne roeden, onder één ruit), witte
//    gootlijst. Pui (2023): beige pilasters en lijst, zwarte fascia met gouden letters PME LEGEND, zwart
//    gekozijnde glaspui, zwarte hangkast aan de zuidkant. Vensterhoogtes op de frontale foto van 35 (zelfde
//    gevelvlak, 116 px/m); assen uit de schuine foto's van 2023. Goot geschat (BAG 10,0). ──
const g37 = gevel('0014100010924804', [54.4, 263.0], [50.9, 255.6]);
{
  k.node('h37-voor');
  const W = g37.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'c7a873', frame: 'f2f0ea', grid: '2a2c2e', glass: '2a3034', beige: 'd8c7a2', black: '1c1d1f', gold: 'e6b640', cornice: 'eeece4', sill: 'dcd6c6' };
  // maten (foto 2014, rechter as): venster 1e 5,52–7,59 (bovenlicht vanaf 6,68), 2e 8,88–10,56 (bovenlicht vanaf
  // 9,68), breedte 1,12; noordelijke as 0,86 m uit de hoek; pui-lijst 4,45–5,45; goot ~10,85 (geschat)
  const PUI = 5.45, F1 = [5.55, 7.59], T1 = 6.68, F2 = [8.88, 10.56], T2 = 9.72, GOOT = 10.85, WW = 1.12;
  const AX = [0.86, 3.02, 5.18, 7.34].map(s);
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    for (const [F, T] of [[F1, T1], [F2, T2]]) {
      k.pane(x, F[0], F[1], WW, { colour: C.frame, glass: C.glass, cols: 1, transom: T, top: { cols: 4, rows: 2 }, frame: 0.09 });
      k.mat('natuursteen').block(x - WW / 2 - 0.04, F[0] - 0.08, 0, x + WW / 2 + 0.04, F[0], WALL + 0.05, C.sill);
      k.mat('schrijnwerk').block(x - WW / 2, F[1], WALL - 0.01, x + WW / 2, F[1] + 0.08, WALL + 0.02, '3a3634');
    }
  }
  k.mat('schrijnwerk').ledge(L, R, GOOT, prof([[0.06, 0.1], [0.16, 0.18], [0.24, 0.3]]), C.cornice, { ends: true });
  roofBack(L, R, GOOT + 0.3, GOOT + 2.4, 4.0, '4a4441', { uit: 0.2 });
  // pui: beige pilasters, beige lijst, zwarte fascia met letters, glaspui
  k.mat('pleister');
  k.block(L, 0, 0, s(0.35), PUI, WALL + 0.14, C.beige);
  k.block(s(7.85), 0, 0, R, PUI, WALL + 0.14, C.beige);
  k.block(L, 5.2, 0, R, PUI, WALL + 0.3, C.beige); // ronde 2: dunne lijst, fascia tot 5,2 (pose s37.json)
  k.mat('steenplaat').block(s(0.35), 4.1, 0, s(7.85), 5.2, WALL + 0.12, C.black);
  merkBord(k, 'PME Legend', { x: s(4.1), y: 4.3, z: WALL + 0.12, w: 2.2, h: 0.55, tekst: 'PME LEGEND', bord: false, fg: C.gold, font: 'archivoBlack', frac: 0.8, depth: 0.04 });
  shopGlass(s(0.35), s(3.2), 0.0, 4.1, C.black, { cols: 2, transom: 3.3, frame: 0.07 });
  shopGlass(s(3.2), s(4.9), 0.0, 4.1, C.black, { cols: 2, transom: 3.3, frame: 0.07 });
  shopGlass(s(4.9), s(7.85), 0.0, 4.1, C.black, { cols: 2, transom: 3.3, frame: 0.07 });
  // hangkast aan de zuidkant (zwart met goudkleurige rand)
  // ronde 3: hoger en groter (foto 2023: boven de lijst, ~4,9–6,1)
  k.mat('steenplaat').block(s(0.42), 4.9, WALL + 0.32, s(0.58), 6.1, WALL + 1.2, C.black);
  k.mat('neon').block(s(0.41), 5.05, WALL + 0.45, s(0.59), 5.15, WALL + 1.08, C.gold);
}

// ── Strook in het BAG-gat 37|35 (0,28 m): zwarte penant naast de pui van 35 (Commons 2014), daarboven de gele
//    baksteen van 37 (gezien). ──
const g35 = gevel('0014100010931893', [50.7, 255.4], [48.6, 250.9]);
const gS = gapStrip([50.9, 255.6], [50.7, 255.4], g35);
{
  k.node('h35-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('steenplaat').block(L - 0.02, 0, 0, R + 0.02, 4.45, WALL + 0.1, '26272a');
  k.mat('baksteen').block(L - 0.02, 4.45, 0, R + 0.02, 10.85, WALL, 'c7a873');
}

// ── Herestraat 35 (BAG 0014100010931893; gemeentelijk monument; OSM: kledingwinkel): wit gepleisterde gevel, drie
//    assen. Eerste verdieping hoge schuiframen met roedenbovenlicht, tweede verdieping lage vensters, vlakke fries en
//    witte kroonlijst; grijze natuurstenen band boven de pui; zwarte pui met wit reclamebord en rode letters
//    (steps: rode kleine letters op een wit bord). Commons 2014, frontaal en perspectiefgecorrigeerd (5,0 m BAG = 585 px): gezien. De 3D-BAG-hoogte
//    3,6 m hoort bij het achterhuis; de gevel is ~10,1 m. ──
{
  k.node('h35-voor');
  const W = g35.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e4e1d9', cornice: 'f0eee8', frame: 'f4f3ef', glass: '2a3034', stone: 'b7b3aa', black: '222325', panel: 'e8e8e6', red: 'd8222a' };
  // maten (116 px/m, grond y 1240): pui 0–4,41; band 4,41–5,13; ramen 1e 5,34–7,63 (bovenlicht vanaf 6,77);
  // ramen 2e 8,1–8,9; fries 9,0–9,6; kroonlijst 9,6–10,1. Assen 1,18 / 2,65 / 4,07, breedte 1,13
  const PUI = 4.41, BAND = 5.13, F1 = [5.34, 7.63], T1 = 6.77, F2 = [8.1, 8.9], CORN = 9.6, TOP = 10.1, WW = 1.13;
  const AX = [1.18, 2.65, 4.07].map(s);
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, BAND, R, CORN), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 1, transom: T1, top: { cols: 4, rows: 2 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08 });
    k.mat('pleister');
    for (const y of [F1[0], F2[0]]) k.block(x - WW / 2 - 0.05, y - 0.08, 0, x + WW / 2 + 0.05, y, WALL + 0.05, C.cornice);
    for (const F of [F1, F2]) k.arch(x, F[1], WW + 0.06, 0.06, 0.08, WALL - 0.01, WALL + 0.03, C.cornice);
  }
  // fries met lijstjes en kroonlijst
  k.mat('pleister').ledge(L, R, 9.0, prof([[0.03, 0.06], [0.06, 0.1]]), C.cornice, { ends: true });
  k.ledge(L - 0.05, R + 0.05, CORN, prof([[0.06, 0.08], [0.14, 0.2], [0.26, 0.38], [0.32, 0.5]]), C.cornice, { ends: true });
  roofBack(L, R, TOP, TOP + 1.8, 3.5, '4a4441', { uit: 0.1 });
  // natuurstenen band en zwarte pui
  k.mat('natuursteen').block(L, PUI, 0, R, BAND, WALL + 0.06, C.stone);
  k.mat('steenplaat');
  k.block(L, 0, 0, s(0.35), PUI, WALL + 0.12, C.black);
  k.block(s(4.65), 0, 0, R, PUI, WALL + 0.12, C.black);
  k.block(s(0.35), 2.52, 0, s(4.65), PUI, WALL + 0.1, C.black);
  k.mat('schrijnwerk').block(s(0.45), 2.95, WALL + 0.1, s(4.75), 4.0, WALL + 0.14, C.panel);
  merkBord(k, 'steps', { x: s(2.6), y: 3.1, z: WALL + 0.14, w: 1.5, h: 0.75, bord: false, fg: C.red, font: 'archivoBlack', frac: 0.6, depth: 0.04, slant: 0.22 }); // cursief zoals op de foto (2014)
  shopGlass(s(0.35), s(1.55), 0.17, 2.52, C.black, { cols: 1 });
  shopGlass(s(1.55), s(3.6), 0.0, 2.52, C.black, { cols: 2 });
  shopGlass(s(3.6), s(4.65), 0.17, 2.52, C.black, { cols: 1 });
}

// ── Herestraat 33 (BAG 0014100010917797, ook Pelsterstraat 4; gemeentelijk monument): crèmekleurige eclectische
//    stucgevel, drie assen met hoge vensters in een geprofileerde omlijsting met rococo-kuif, smeedijzeren
//    balkonhekjes voor de eerste verdieping, zware kroonlijst. Pui (2023) donker met glas en letters (New Cvltr, OSM;
//    KLEDING). Zuidelijke as gezien op de frontale foto van 35 (2014, zelfde schaal); de gevel schuin gezien op de
//    foto van 2023; tweede verdieping boven 10,6 m, kroonlijst en noordelijke assen geschat (BAG 15,2). ──
const g33 = gevel('0014100010917797', [48.6, 250.9], [46.2, 245.5]);
{
  k.node('h33-voor');
  const W = g33.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ebe5d1', stuc: 'f3efe3', frame: '2d2f31', glass: '2a3034', dark: '2a2b2d', iron: '1e1f21', cornice: 'efeadc', white: 'f2f2ee' };
  // maten: pui 0–5,15; 1e verdieping 5,25–7,63 met kuif tot ~8,2; band 8,6–8,75; 2e verdieping 8,75–11,0 (boven
  // 10,6 geschat), kuif tot ~11,6; hoofdgestel 11,8–12,4, kroonlijst tot ~13,3 (geschat). Assen 0,82 / 2,95 / 5,08
  const PUI = 5.15, F1 = [5.25, 7.63], F2 = [8.85, 11.0], ENT = 11.85, CORN = 12.5, WW = 1.1;
  const AX = [0.82, 2.95, 5.08].map(s);
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    for (const F of [F1, F2]) {
      k.pane(x, F[0], F[1], WW - 0.1, { colour: C.frame, glass: C.glass, cols: 2, transom: F[1] - 0.6, top: { cols: 2 }, frame: 0.07 });
      k.mat('pleister');
      // geprofileerde omlijsting met oren, lekdorpel en kuif
      for (const xx of [x - WW / 2 - 0.14, x + WW / 2]) k.block(xx, F[0], WALL - 0.01, xx + 0.14, F[1] + 0.12, WALL + 0.08, C.stuc);
      k.block(x - WW / 2 - 0.2, F[1] + 0.02, WALL - 0.01, x + WW / 2 + 0.2, F[1] + 0.2, WALL + 0.12, C.stuc);
      k.block(x - WW / 2 - 0.12, F[0] - 0.1, 0, x + WW / 2 + 0.12, F[0], WALL + 0.12, C.stuc);
      k.block(x - 0.25, F[1] + 0.2, WALL + 0.02, x + 0.25, F[1] + 0.45, WALL + 0.12, C.stuc);
      k.turned(x, F[1] + 0.4, WALL + 0.1, [[0, 0.12], [0.1, 0.18], [0.22, 0.1], [0.3, 0.02]], C.stuc, { n: 6 });
    }
    // balkonhekje voor de eerste verdieping
    k.mat('natuursteen').block(x - WW / 2 - 0.15, F1[0] - 0.08, 0, x + WW / 2 + 0.15, F1[0] + 0.02, WALL + 0.35, C.stuc);
    k.mat('ijzer');
    k.block(x - WW / 2 - 0.1, F1[0] + 0.8, WALL + 0.27, x + WW / 2 + 0.1, F1[0] + 0.84, WALL + 0.31, C.iron);
    for (let i = 0; i <= 7; i++) { const xx = x - WW / 2 - 0.1 + ((WW + 0.2) * i) / 7; k.block(xx - 0.012, F1[0], WALL + 0.28, xx + 0.012, F1[0] + 0.8, WALL + 0.3, C.iron); }
  }
  // hoekpilasters, band, hoofdgestel en zware kroonlijst
  k.mat('pleister');
  k.block(L, PUI, 0, s(0.2), ENT, WALL + 0.08, C.stuc);
  k.block(s(5.7), PUI, 0, R, ENT, WALL + 0.08, C.stuc);
  k.ledge(L, R, 8.55, prof([[0.04, 0.08], [0.1, 0.16]]), C.cornice, { ends: true });
  k.ledge(L, R, ENT, prof([[0.05, 0.1], [0.1, 0.25]]), C.cornice, { ends: true });
  k.ledge(L - 0.05, R + 0.05, CORN, prof([[0.08, 0.1], [0.2, 0.25], [0.45, 0.6], [0.55, 0.8]]), C.cornice, { ends: true });
  for (let i = 0; i < 6; i++) { const xx = L + 0.35 + ((W - 0.7) * i) / 5; k.block(xx - 0.08, ENT + 0.25, WALL, xx + 0.08, CORN, WALL + 0.4, C.stuc); }
  roofBack(L, R, CORN + 0.8, CORN + 2.4, 3.5, '45403d', { uit: 0.2 });
  // donkere pui met glas en letters
  k.mat('steenplaat');
  k.block(L, 0, 0, s(0.35), PUI, WALL + 0.12, C.dark);
  k.block(s(5.55), 0, 0, R, PUI, WALL + 0.12, C.dark);
  k.block(s(0.35), 3.6, 0, s(5.55), PUI, WALL + 0.12, C.dark);
  merkBord(k, 'New Cvltr', { x: s(2.95), y: 3.85, z: WALL + 0.12, w: 2.6, h: 0.42, tekst: 'NEW CVLTR', bord: false, fg: C.white, font: 'archivo', depth: 0.04 });
  shopGlass(s(0.35), s(5.55), 0.0, 3.6, '303235', { cols: 3, transom: 3.0, frame: 0.06 });
}

// ── Herestraat 26 (BAG 0014100010955946; RCE 485779, voormalig café 1893): rode baksteen met witte stucomlijstingen
//    (speklagen op de hoeken, pilasters met rankenwerk tussen de vensters), lage tussenverdieping onder een fries met
//    segmentfronton en putti, balkon met smeedijzeren hek, kroonlijst met fries en een leien mansarde; natuurstenen
//    pui met drie openingen, donkere fascia, zilveren letters LADY STING en een rood bord 'NETWORK OF BRANDS' boven de deur. Commons 2010,
//    frontaal opwaarts (pose met de solver, camerahoogte 1,5 m aangenomen; ± 0,5 m). De 3D BAG (8,9 m) is het
//    achterhuis. ──
const g26 = gevel('0014100010955946', [54.1, 236.3], [56.8, 242.1]);
{
  k.node('h26-voor');
  const W = g26.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'a0392b', stuc: 'efede6', stucD: 'dedbd2', frame: '2e3133', glass: '2a3034', stone: 'ddd7ca', fascia: '575c5e', iron: '1e1f21', slate: '30353a', red: 'c8242c', silver: 'c9cccc' };
  // maten (solver s26.json): pui-steen 0–4,25, glas tot 3,55; fascia 4,34–4,66; balkon 4,8–5,56; ramen 1e 5,56–7,37;
  // band 7,54; tussenverdieping 7,76–8,45; fries tot 9,42; ramen 2e 9,86–12,17; kroonlijst 12,68–13,92
  const PUI = 4.7, F1 = [5.56, 7.37], FM = [7.76, 8.45], F3 = [9.86, 12.17], CORN = 12.68, TOP = 13.92;
  const WIN = [[0.92, 1.96], [2.38, 3.71], [4.23, 5.33]];
  const WIN3 = [[0.96, 1.98], [2.63, 3.6], [4.25, 5.34]];
  const holes = [...WIN.flatMap(([a, b]) => [rect(s(a), F1[0], s(b), F1[1]), rect(s(a), FM[0], s(b), FM[1])]), ...WIN3.map(([a, b]) => rect(s(a), F3[0], s(b), F3[1]))];
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes });
  for (const [a, b] of WIN) {
    k.pane(s((a + b) / 2), F1[0], F1[1], b - a, { colour: C.frame, glass: C.glass, cols: b - a > 1.2 ? 2 : 1, frame: 0.07 });
    k.pane(s((a + b) / 2), FM[0], FM[1], b - a, { colour: C.frame, glass: C.glass, cols: 1, frame: 0.06 });
  }
  for (const [a, b] of WIN3) k.pane(s((a + b) / 2), F3[0], F3[1], b - a, { colour: C.frame, glass: C.glass, cols: 1, transom: F3[1] - 0.5, frame: 0.07 });
  k.mat('pleister');
  // ronde 2: witte stucplaat achter de hele vensterpartij (foto: geen baksteen tussen de vensters)
  k.slab(rect(s(0.6), F1[0] - 0.3, s(5.8), CORN), WALL, WALL + 0.02, C.stuc, { holes });
  // witte omlijsting rond de vensterpartij: pilasters tussen en naast de vensters (1e en tussenverdieping)
  for (const [a, b] of [[0.6, 0.92], [1.96, 2.38], [3.71, 4.23], [5.33, 5.8]]) {
    k.block(s(a), F1[0] - 0.2, 0, s(b), 9.42, WALL + 0.08, C.stuc);
    k.block(s(a + 0.06), F1[0], WALL + 0.08, s(b - 0.06), F1[1], WALL + 0.11, C.stucD); // rankenpaneel
  }
  for (const [a, b] of [[0.7, 0.96], [1.98, 2.63], [3.6, 4.25], [5.34, 5.65]]) {
    k.block(s(a), F3[0] - 0.15, 0, s(b), F3[1] + 0.25, WALL + 0.08, C.stuc);
    k.block(s(a + 0.08), F3[0] + 0.2, WALL + 0.08, s(b - 0.08), F3[1] - 0.2, WALL + 0.11, C.stucD);
  }
  // borstweringen, band met tandlijst, fries met segmentfronton
  k.block(s(0.6), F1[0] - 0.3, 0, s(5.8), F1[0], WALL + 0.1, C.stuc);
  k.block(s(0.6), F1[1], 0, s(5.8), FM[0], WALL + 0.1, C.stuc);
  k.ledge(s(0.5), s(5.9), 7.48, prof([[0.04, 0.06], [0.1, 0.14]]), C.stuc, { ends: true });
  k.block(s(0.6), FM[1], 0, s(5.8), 9.42, WALL + 0.08, C.stuc);
  k.ledge(s(0.45), s(5.95), 9.42, prof([[0.05, 0.08], [0.14, 0.2]]), C.stuc, { ends: true });
  k.arch(s(3.15), 9.0, 2.2, 0.55, 0.14, WALL + 0.06, WALL + 0.16, C.stuc);
  k.block(s(2.6), 8.95, WALL + 0.08, s(3.7), 9.4, WALL + 0.14, C.stucD);
  k.block(s(0.7), F3[0] - 0.3, 0, s(5.65), F3[0] - 0.15, WALL + 0.1, C.stuc);
  k.block(s(0.7), F3[1] + 0.25, 0, s(5.65), CORN, WALL + 0.06, C.stuc);
  // speklagen op de bakstenen hoekstroken
  for (let y = 5.0; y < CORN - 0.3; y += 0.62) {
    k.block(L, y, 0, s(0.6), y + 0.18, WALL + 0.02, C.stuc);
    k.block(s(5.8), y, 0, R, y + 0.18, WALL + 0.02, C.stuc);
  }
  // kroonlijst met fries, leien mansarde
  k.block(L, CORN, 0, R, 13.35, WALL + 0.1, C.stuc);
  k.ledge(L - 0.05, R + 0.05, 13.35, prof([[0.08, 0.12], [0.2, 0.3], [0.32, 0.57]]), C.stuc, { ends: true });
  roofBack(L + 0.2, R - 0.2, TOP, TOP + 1.1, 1.2, C.slate, { uit: -0.1 });
  // balkon met smeedijzeren hek voor de middelste as
  // ronde 2: breder (s 1,95–4,35) en het hek lager (tot 5,6)
  k.mat('natuursteen').block(s(1.95), 4.82, 0, s(4.35), 5.05, WALL + 0.75, C.stucD);
  k.mat('ijzer');
  k.block(s(2.0), 5.56, WALL + 0.66, s(4.3), 5.61, WALL + 0.71, C.iron);
  for (let i = 0; i <= 14; i++) { const xx = s(2.0 + (2.3 * i) / 14); k.block(xx - 0.012, 5.05, WALL + 0.67, xx + 0.012, 5.56, WALL + 0.7, C.iron); }
  for (const xx of [s(2.0), s(4.3)]) k.block(xx - 0.015, 5.05, WALL + 0.05, xx + 0.015, 5.61, WALL + 0.7, C.iron);
  // pui: natuursteen, drie openingen, donkere fascia
  k.mat('natuursteen');
  k.block(L - 0.05, 3.55, 0, R + 0.05, 4.34, WALL + 0.14, C.stone);
  for (const [a, b] of [[-0.05, 0.49], [1.85, 2.19], [3.98, 4.37], [5.75, 6.45]]) k.block(s(a), 0, 0, s(b), 3.55, WALL + 0.14, C.stone);
  for (const y of [0.9, 1.8, 2.7]) k.block(L - 0.05, y, WALL + 0.14, R + 0.05, y + 0.012, WALL + 0.15, 'c9c3b6');
  k.mat('steenplaat').block(L - 0.1, 4.34, 0, R + 0.1, 4.68, WALL + 0.32, C.fascia);
  merkBord(k, 'Lady Sting', { x: s(3.1), y: 3.7, z: WALL + 0.14, w: 1.6, h: 0.3, tekst: 'LADY STING', bord: false, fg: C.silver, font: 'archivoBlack', depth: 0.04 });
  merkBord(k, 'The Sting', { x: s(3.085), y: 2.85, z: WALL - 0.03, w: s(3.98) - s(2.19), h: 0.65, tekst: 'NETWORK OF BRANDS', bg: C.red, fg: 'f4f4f0', font: 'archivo', bordDiepte: 0.03, frac: 0.2, depth: 0.01 });
  shopGlass(s(0.49), s(1.85), 0.35, 3.55, '8a8d8f', { cols: 1, frame: 0.04 });
  shopGlass(s(2.19), s(3.98), 0.0, 2.85, '8a8d8f', { cols: 2, frame: 0.04 });
  shopGlass(s(4.37), s(5.75), 0.35, 3.55, '8a8d8f', { cols: 1, frame: 0.04 });
}

// ── Herestraat 32 (BAG 0014100010934652; OSM: winkel in beenmode): baksteen met twee smalle hoge vensters met een
//    puntvormige stucborstwering, zwarte pui met witte letters CALZEDONIA. Pui en eerste verdieping schuin
//    gezien (Commons 2023, foto van 34); hoogtes via de deur van de pui geschaald, goot geschat (BAG 8,6). ──
const g32 = gevel('0014100010934652', [60.9, 250.3], [62.8, 254.5]);
{
  k.node('h32-voor');
  const W = g32.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a3a2f', frame: '3b2a24', glass: '2a3034', black: '1b1c1e', stuc: 'a9a69e', cornice: 'd9d6cc' };
  // ronde 1: hoogtes uit de pose van de foto van 34 (scratchpad/herestraat-9/s34.json, rms 13 px): pui-top 4,2–4,4
  const PUI = 4.4, F1 = [5.15, 7.55], GOOT = 8.6, WW = 0.75;
  const AX = [1.4, 3.15].map(s);
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes: AX.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1])) });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 1, transom: F1[1] - 0.45, frame: 0.06 });
    k.mat('natuursteen').slab([[x - WW / 2 - 0.05, F1[0]], [x, F1[0] - 0.4], [x + WW / 2 + 0.05, F1[0]]], 0, WALL + 0.04, C.stuc);
  }
  k.mat('schrijnwerk').ledge(L, R, GOOT, prof([[0.06, 0.1], [0.14, 0.2]]), C.cornice, { ends: true });
  roofBack(L, R, GOOT + 0.2, GOOT + 2.0, 3.5, '4a4441', { uit: 0.15 });
  k.mat('steenplaat');
  k.block(L, 0, 0, s(0.35), PUI, WALL + 0.12, C.black);
  k.block(s(4.25), 0, 0, R, PUI, WALL + 0.12, C.black);
  k.block(s(0.35), 3.4, 0, s(4.25), PUI, WALL + 0.12, C.black);
  merkBord(k, 'Calzedonia', { x: s(2.3), y: 3.5, z: WALL + 0.12, w: 2.7, h: 0.4, tekst: 'CALZEDONIA', bord: false, fg: 'f2f2ee', font: 'archivoBlack', depth: 0.04 });
  shopGlass(s(0.35), s(4.25), 0.0, 3.4, '2b2c2e', { cols: 3, transom: 2.75, frame: 0.06 });
}

// ── Herestraat 34 (BAG 0014100010906552; huisnummer "34" op de penant, Commons 2023): grijze natuurstenen pui tot
//    ~6 m met een brede penant aan de zuidkant, grote etalage met deur en losse witte letters intimissimi / Italian lingerie;
//    daarboven baksteen met twee hoge vensters in olijfgele omlijstingen met roodbruine kozijnen. Pui gezien (2023,
//    schuin); bovenbouw en goot grotendeels geschat. ──
const g34 = gevel('0014100010906552', [62.8, 254.5], [64.5, 258.4]);
{
  k.node('h34-voor');
  const W = g34.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6b3a2e', olive: 'b3aa68', frame: '7a3328', glass: '2a3034', stone: '4b5258', stoneD: '3f454a', black: '1e1f21', cornice: 'd9d6cc' };
  // ronde 1: pose s34.json: steen tot ~5,0–5,3 aan de noordhoek, glas tot ~3,45, vensterdorpel ~5,1
  const PUI = 5.3, F1 = [5.5, 8.1], GOOT = 8.8, WW = 1.3;
  const AX = [1.1, 3.0].map(s);
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes: AX.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1])) });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW - 0.24, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.6, top: { cols: 2 }, frame: 0.06 });
    k.mat('pleister');
    k.block(x - WW / 2, F1[0], WALL - 0.04, x - WW / 2 + 0.12, F1[1], WALL + 0.05, C.olive);
    k.block(x + WW / 2 - 0.12, F1[0], WALL - 0.04, x + WW / 2, F1[1], WALL + 0.05, C.olive);
    k.block(x - WW / 2, F1[1] - 0.12, WALL - 0.04, x + WW / 2, F1[1], WALL + 0.05, C.olive);
  }
  k.mat('schrijnwerk').ledge(L, R, GOOT, prof([[0.06, 0.1], [0.14, 0.2]]), C.cornice, { ends: true });
  roofBack(L, R, GOOT + 0.2, GOOT + 2.2, 3.8, '4a4441', { uit: 0.15 });
  // grijze stenen pui met lijst bovenaan
  k.mat('steenplaat');
  k.block(L, 3.45, 0, R, PUI, WALL + 0.14, C.stone);
  k.block(L, 0, 0, s(0.3), 3.45, WALL + 0.14, C.stone);
  k.block(s(3.6), 0, 0, R, 3.45, WALL + 0.14, C.stone);
  k.block(L - 0.03, PUI - 0.15, 0, R + 0.03, PUI, WALL + 0.24, C.stoneD);
  for (const y of [1.15, 2.3, 4.4]) k.block(s(3.6), y, WALL + 0.14, R, y + 0.012, WALL + 0.15, C.stoneD);
  merkBord(k, 'Intimissimi', { x: s(2.0), y: 4.45, z: WALL + 0.14, w: 2.8, h: 0.42, tekst: 'intimissimi', bord: false, fg: 'f4f4f0', font: 'varela', depth: 0.04 });
  k.mat('neon');
  letters(k, 'Italian lingerie', s(2.3), 4.08, WALL + 0.14, 2.0, 0.24, { font: 'varela', colour: 'f4f4f0', depth: 0.03 });
  shopGlass(s(0.3), s(3.6), 0.0, 3.45, C.black, { cols: 3, transom: 2.7, frame: 0.06 });
}

save('herestraat-9', k, [
  { knoop: 'h37-voor', bag: '0014100010924804', gevel: g37 },
  { knoop: 'h35-strook', bag: '0014100010931893', gevel: gS },
  { knoop: 'h35-voor', bag: '0014100010931893', gevel: g35 },
  { knoop: 'h33-voor', bag: '0014100010917797', gevel: g33 },
  { knoop: 'h26-voor', bag: '0014100010955946', gevel: g26 },
  { knoop: 'h32-voor', bag: '0014100010934652', gevel: g32 },
  { knoop: 'h34-voor', bag: '0014100010906552', gevel: g34 },
], { bron: 'docs/panden/herestraat-9.md', append: true });
for (const [n, g] of Object.entries({ g37, gS, g35, g33, g26, g32, g34 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','), 'links', g.links.join(','));
