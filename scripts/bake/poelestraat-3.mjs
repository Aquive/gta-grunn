// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poelestraat, oostdeel (plak 3): zuidwand Poelestraat 17 (RCE 486156: gestucte lijstgevel met schijnvoegen, houten
// kroonlijst, neoclassicistische houten winkelpui met pilasters en twee blauwe paneeldeuren), 19 (geschilderde
// baksteen, taupe, drie assen met rode kozijnen, fotozaak-pui met lichtband) en 21 (wit geschilderde baksteen,
// zalmroze omlijstingen, glazen winkelpui, schilddak); noordwand Poelestraat 22 (donkerrode baksteen, cafépui met
// bordeauxrode deuren en luifel) en 24 (wit gepleisterd blok van drie assen met glas-in-lood bovenlichten, zwarte pui
// met witte lijstvelden, schilddak met schoorsteen).
// Opschriften: echte namen zoals op de foto's (MOSSELEN en DE OPERA, FOTO SIPKES met de merkenpaal, WOONN; Bar Players
// volgens OSM), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/poelestraat-3.mjs. Bronnen, maten en gezien/geschat: docs/panden/poelestraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: camerapose per foto opgelost uit de vier gevelhoeken (BAG-breedte, 3D BAG-goot), daarna elk kenmerk
// teruggeprojecteerd op het gevelvlak (s = afstand vanaf de linkerhoek, y = hoogte).
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const plint = (L, R, col = '5f5d5a', d = WALL + 0.1) => k.mat('natuursteen').block(L, 0, 0, R, 0.05, d, col);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Rechthoekig lijstveld (witte bies) op een vlak: vier latjes. */
const frameRect = (x0, y0, x1, y1, z, col, t = 0.05, d = 0.02) => {
  k.block(x0, y0, z, x1, y0 + t, z + d, col);
  k.block(x0, y1 - t, z, x1, y1, z + d, col);
  k.block(x0, y0 + t, z, x0 + t, y1 - t, z + d, col);
  k.block(x1 - t, y0 + t, z, x1, y1 - t, z + d, col);
};
/** Schijnvoegen in stucwerk: horizontale groefjes, onderbroken door de vensters. */
const joints = (L, R, y0, y1, step, wins, col) => {
  for (let y = y0 + step; y < y1 - 0.15; y += step) {
    const cuts = wins.filter(([, a, , b]) => y > a - 0.05 && y < b + 0.05).map(([xa, , xb]) => [xa - 0.08, xb + 0.08]).sort((p, q) => p[0] - q[0]);
    let x0 = L;
    for (const [a, b] of cuts) { if (a > x0 + 0.05) k.block(x0, y - 0.01, WALL, a, y + 0.01, WALL + 0.004, col); x0 = Math.max(x0, b); }
    if (R > x0 + 0.05) k.block(x0, y - 0.01, WALL, R, y + 0.01, WALL + 0.004, col);
  }
};

// ── Poelestraat 17 (BAG 0014100010923269, RCE 486156): 16e eeuw, verbouwd ca. 1885. Twee bouwlagen en een mezzanine
//    onder een schilddak; gestucte gevel met schijnvoegen, drie raamtraveeën, rechtgesloten vensters, gedrukte
//    mezzaninevensters, geprofileerde houten kroonlijst met bakgoot. Houten winkelpui (laatste kwart 19e eeuw):
//    hardstenen plint en borstwering, vier pilasters met spiegels en Corinthische kapitelen, breed etalagevenster
//    tussen twee blauwe paneeldeuren, architraaf en kroonlijst. Maten: Commons 'Groningen Poelestraat 17.JPG'
//    (CWKramer 2010, schuin van oost, f = 5,8 mm → 52,7° verticaal); pose opgelost uit de gevelhoeken: goot 8,55 m. ──
const g17 = gevel('0014100010923269', [238.7, 123.9], [232.6, 124.3]);
{
  k.node('p17-voor');
  const W = g17.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ece6d3', joint: 'd6cdb6', trim: 'f3f0e6', frame: 'f4f2ec', glass: '2b3236', pui: 'e3d6a6', gold: 'c4a04a', blue: '2a3f78', door: '26375f', stone: '55524e', roof: '5e4136', banner: 'a9c3dc', red: 'b3282b' };
  const AX = [0.98, 2.64, 4.36].map(s), WW = 0.95, F1 = [4.0, 5.95], MZ = [6.45, 7.4], PUI = 3.75, CB = 7.85, GOOT = 8.55;
  const XL = L - 0.4; // BAG-gat 238,7–239,1 tot 19: de gevel loopt door (geen gat op de foto)
  const wins = AX.flatMap((x) => [[x - WW / 2, F1[0], x + WW / 2, F1[1]], [x - 0.5, MZ[0], x + 0.5, MZ[1]]]);
  k.mat('pleister').slab(rect(XL, PUI, R, CB), 0, WALL, C.wall, { holes: wins.map(([a, b, c, d]) => rect(a, b, c, d)) });
  joints(XL, R, PUI, CB, 0.42, wins, C.joint);
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, rail: 5.15, frame: 0.08 });
    k.pane(x, MZ[0], MZ[1], 1.0, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('pleister');
    k.block(x - WW / 2 - 0.06, F1[0] - 0.08, 0, x + WW / 2 + 0.06, F1[0], WALL + 0.05, C.trim);
    k.block(x - 0.56, MZ[0] - 0.07, 0, x + 0.56, MZ[0], WALL + 0.04, C.trim);
  }
  // houten kroonlijst met bakgoot
  k.mat('schrijnwerk');
  k.block(XL, CB, 0, R, CB + 0.25, WALL + 0.05, C.trim);
  k.ledge(XL - 0.05, R + 0.05, CB + 0.25, prof([[0.08, 0.06], [0.2, 0.12], [0.38, 0.2], [0.45, 0.32], [0.45, 0.45]]), C.trim);
  roofBack(XL, R, GOOT + 0.12, 11.2, 4.5, C.roof, { uit: 0.25, inset: 1.6 });
  // winkelpui: plint, pilasters op sokkels met blauwe spiegels, kapitelen, architraaf en kroonlijst
  const PIL = [0.3, 1.5, 4.15, 5.8].map(s);
  k.mat('schrijnwerk');
  k.block(XL, 3.05, 0, R, PUI - 0.2, WALL + 0.16, C.pui); // architraaf + fries
  k.ledge(XL - 0.03, R + 0.03, PUI - 0.2, prof([[0.2, 0.06], [0.3, 0.12], [0.36, 0.2]]), C.pui);
  k.block(L, 3.0, WALL + 0.16, R, 3.05, WALL + 0.2, C.gold);
  for (const x of PIL) {
    k.mat('natuursteen').block(x - 0.2, 0, 0, x + 0.2, 0.6, WALL + 0.24, C.stone); // sokkel
    k.mat('schrijnwerk').block(x - 0.15, 0.6, 0, x + 0.15, 2.8, WALL + 0.2, C.pui);
    k.block(x - 0.06, 0.75, WALL + 0.2, x + 0.06, 2.65, WALL + 0.22, C.blue); // spiegel
    k.block(x - 0.19, 2.8, 0, x + 0.19, 3.05, WALL + 0.24, C.gold); // kapiteel
  }
  // deuren (blauw, paneel) met bovenlicht
  for (const [c, w] of [[s(0.9), 0.82], [s(4.95), 0.9]]) {
    k.pane(c, 0.18, 2.2, w, { z: 0.02, colour: C.door, glass: '1f2630', frame: 0.08, panel: 1.0, panelColour: C.door });
    k.pane(c, 2.3, 2.95, w, { z: 0.02, colour: C.pui, glass: C.glass, frame: 0.06 });
    k.mat('schrijnwerk').block(c - w / 2, 2.2, 0, c + w / 2, 2.3, WALL + 0.06, C.pui);
    k.mat('natuursteen').block(c - w / 2 - 0.05, 0, 0, c + w / 2 + 0.05, 0.18, WALL + 0.3, C.stone); // stoep
  }
  // etalage met borstwering, bovenlichten met roeden, banier
  const E0 = s(1.68), E1 = s(3.97);
  k.mat('natuursteen').block(E0, 0, 0, E1, 0.45, WALL + 0.12, C.stone);
  k.pane((E0 + E1) / 2, 0.45, 2.3, E1 - E0, { z: 0.02, colour: C.pui, glass: '2a2623', frame: 0.08 });
  k.mat('schrijnwerk').block(E0, 2.3, 0, E1, 2.38, WALL + 0.06, C.pui);
  k.pane((E0 + E1) / 2, 2.38, 3.0, E1 - E0, { z: 0.02, colour: C.pui, glass: '3a3a34', cols: 7, frame: 0.06, bar: 0.04 });
  k.mat('schrijnwerk').block(E0 + 0.1, 1.95, WALL + 0.02, E1 - 0.1, 2.25, WALL + 0.04, C.banner);
  k.mat('neon').sign('MOSSELEN', (E0 + E1) / 2, 2.0, WALL + 0.04, { font: archivo, size: 0.2, depth: 0.015, colour: C.red, fit: 1.4, curveSegments: 1 });
  // 'Eetcafé DE OPERA' op de etalageruit (Commons)
  letters(k, 'DE OPERA', (E0 + E1) / 2, 1.3, 0.03, 1.2, 0.16, { font: 'playfair', colour: 'f2efe4', depth: 0.01 });
  // vulling tussen pilasters/deuren en etalage
  k.mat('schrijnwerk');
  for (const [a, b] of [[XL, s(0.15)], [s(1.31), s(1.35)], [s(3.97), s(4.0)], [s(5.4), s(5.65)], [s(5.95), R]]) if (b > a) k.block(a, 0, 0, b, 3.0, WALL + 0.02, C.pui);
  plint(XL, R, '3c3a37');
}

// ── Poelestraat 19 (BAG 0014100010930327, gemeentelijk monument): geschilderde baksteen (taupe), drie assen; eerste
//    verdieping hoge vensters met bordeauxrode kozijnen en glas-in-lood bovenlichten (de rechter hoger), tweede
//    verdieping lage vensters; crème lijstwerk en kroonlijst. Pui (fotozaak): donkere lichtband met opschrift
//    (FOTO SIPKES), crème luifelrand, rolluik links, terugliggende ingang rechts. Links (oost) de deurstrook tussen 19
//    en 21 (BAG-gat 245,2–246,1). Maten: Commons 'LG-Groningen- Poelestraat 19.JPG' (Effeietsanders 2013, frontaal
//    van onder); pose uit de gevelhoeken met goot 10,6 m (3D BAG). ──
const g19 = gevel('0014100010930327', [245.2, 123.1], [239.1, 123.8]);
{
  k.node('p19-voor');
  const W = g19.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'b3a598', trim: 'ece4cf', frame: '7a2532', glass: '2b3236', band: '1d2024', canopy: 'efe6c6', edge: '7a2e2a', shutter: '58242a', tile: 'e8dcb2', door: 'e3cf8f', roof: '4a4a4c' };
  const AX = [1.35, 3.0, 4.75].map(s), WW = [1.1, 1.1, 1.15], F1 = [5.15, 7.65], F2 = [8.45, 9.5], PUI = 4.25, CB = 9.8, GOOT = 10.6;
  const holes = AX.flatMap((x, i) => [rect(x - WW[i] / 2, F1[0], x + WW[i] / 2, i === 2 ? 7.9 : F1[1]), rect(x - 0.55, F2[0], x + 0.55, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  AX.forEach((x, i) => {
    const top = i === 2 ? 7.9 : F1[1];
    k.pane(x, F1[0], top, WW[i], { colour: C.frame, glass: C.glass, transom: top - 0.62, top: { cols: 3, rows: 2 }, frame: 0.08, bar: 0.02 });
    k.pane(x, F2[0], F2[1], 1.1, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
    // crème omlijsting en lekdorpel
    k.mat('pleister');
    for (const [a, b, w] of [[F1[0], top, WW[i]], [F2[0], F2[1], 1.1]]) {
      k.block(x - w / 2 - 0.1, a - 0.1, 0, x + w / 2 + 0.1, a, WALL + 0.06, C.trim);
      k.block(x - w / 2 - 0.08, b, 0, x + w / 2 + 0.08, b + 0.08, WALL + 0.03, C.trim);
      for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + 0.04) - 0.04, a, WALL, x + sx * (w / 2 + 0.04) + 0.04, b, WALL + 0.025, C.trim);
    }
  });
  // fries en kroonlijst (crème)
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.3, WALL + 0.05, C.trim);
  k.ledge(L - 0.05, R + 0.05, CB + 0.3, prof([[0.08, 0.08], [0.22, 0.14], [0.36, 0.26], [0.4, 0.5]]), C.trim);
  k.mat('dak').add([[L, GOOT, WALL], [R, GOOT, WALL], [R, GOOT, -6], [L, GOOT, -6]], [[0, 1, 2, 3]], C.roof);
  // pui: lichtband met opschrift, luifelrand, rolluik, terugliggende ingang
  k.mat('schrijnwerk');
  k.block(L, 3.2, 0, R, PUI, WALL + 0.12, C.band);
  k.mat('glas').block(L + 0.1, 3.3, WALL + 0.12, R - 0.1, PUI - 0.12, WALL + 0.13, '2a3036');
  merkBord(k, 'Foto Sipkes', { x: (L + R) / 2 - 0.2, y: 3.35, z: WALL + 0.13, w: 2.8, h: 0.42, tekst: 'FOTO SIPKES', bord: false, fg: 'eef2ff', font: 'archivoBlack', depth: 0.03 });
  // merkenpaal aan de oostkant (wit, donkere letters; Commons)
  merkUithang(k, 'Foto Sipkes', { x: L + 0.15, y: 3.9, z: WALL, w: 0.55, h: 2.6, d: 0.1, uit: 0.15, tekst: "SIGMA\nCANON\nNIKON\nSONY\nSIPKES\nPASFOTO'S", bg: 'f2f2ee', fg: '2a2a2a', font: 'bebas', frac: 0.42 });
  k.mat('schrijnwerk');
  k.block(L, 2.85, 0, s(3.95), 3.2, WALL + 0.7, C.canopy);
  k.block(L, 3.15, WALL + 0.12, s(3.95), 3.22, WALL + 0.72, C.edge);
  k.block(s(0.35), 0.08, 0, s(3.9), 2.85, WALL + 0.04, C.shutter);
  for (let y = 0.25; y < 2.8; y += 0.14) k.block(s(0.38), y, WALL + 0.04, s(3.87), y + 0.02, WALL + 0.05, '5a2328');
  k.mat('baksteen');
  k.block(L, 0, 0, s(0.35), 2.85, WALL, C.brick);
  k.block(s(5.65), 0, 0, R, 3.2, WALL, C.brick);
  k.block(s(3.9), 2.85, 0, s(5.65), 3.2, WALL, C.brick);
  // terugliggende ingang: crème dagkanten, betegelde vloer, deur achterin
  const I0 = s(3.95), I1 = s(5.65);
  k.mat('pleister');
  k.block(I0 - 0.05, 0, -1.0, I0, 2.85, WALL, C.tile);
  k.block(I1, 0, -1.0, I1 + 0.05, 2.85, WALL, C.tile);
  k.block(I0, 2.8, -1.0, I1, 2.85, WALL, C.tile);
  k.mat('natuursteen').block(I0, 0, -1.0, I1, 0.06, WALL, C.tile);
  k.pane((I0 + I1) / 2, 0.06, 2.8, I1 - I0, { z: -1.0, colour: 'd9d4c4', glass: '30363a', frame: 0.06, panel: 0.9, panelColour: 'd9d4c4' });
  // deurstrook tussen 19 en 21 (oost, BAG-gat 0,9 m): crème deurkozijn met gele deur, baksteen erboven
  const D0 = L - 0.9;
  k.mat('baksteen').block(D0, 2.75, 0, L, CB + 0.3, WALL, C.brick);
  k.mat('schrijnwerk').block(D0, 0, 0, L, 2.75, WALL - 0.02, 'efe3c4');
  k.pane((D0 + L) / 2, 0.1, 2.6, 0.7, { z: -0.12, colour: C.door, glass: '30363a', frame: 0.06, panel: 1.4, panelColour: C.door });
  plint(D0, R, '4a4644');
}

// ── Poelestraat 21 (BAG 0014100010956012): wit geschilderde baksteen, rechtgesloten vensters met zalmroze
//    omlijstingen, witte kroonlijst, schilddak met rode pannen en schoorsteen; glazen winkelpui met witte kozijnen,
//    zwarte puilijst, donker betegelde penant (WOONN op de ruit). Alleen de westelijke ~3 m is gezien (rand van
//    de foto van 19, 2013); assen, oostdeel van de pui en hoogtes geschat (3D BAG-goot ~10,9 m). ──
const g21 = gevel('0014100010956012', [254.0, 122.1], [246.1, 123.2]);
{
  k.node('p21-voor');
  const W = g21.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'f0ede6', rose: 'd9aa98', frame: 'f6f4ef', glass: '2b3236', black: '25282b', tile: '3b4046', roof: '934634', trim: 'f6f4ef' };
  const AX = [1.9, 4.0, 6.1].map(s), WW = 1.15, F1 = [5.2, 7.6], F2 = [8.0, 9.2], PUI = 4.4, CB = 9.75, GOOT = 10.55;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - 0.52, F2[0], x + 0.52, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.55, frame: 0.08 });
    k.pane(x, F2[0], F2[1], 1.04, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('pleister');
    for (const [a, b, w] of [[F1[0], F1[1], WW], [F2[0], F2[1], 1.04]]) {
      k.block(x - w / 2 - 0.12, a - 0.1, 0, x + w / 2 + 0.12, a, WALL + 0.05, C.rose);
      k.block(x - w / 2 - 0.12, b, 0, x + w / 2 + 0.12, b + 0.12, WALL + 0.04, C.rose);
      for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + 0.06) - 0.06, a, WALL, x + sx * (w / 2 + 0.06) + 0.06, b, WALL + 0.035, C.rose);
    }
  }
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.3, WALL + 0.05, C.trim);
  k.ledge(L - 0.05, R + 0.05, CB + 0.3, prof([[0.1, 0.08], [0.26, 0.16], [0.38, 0.3], [0.4, 0.5]]), C.trim);
  roofBack(L, R, GOOT + 0.25, 13.0, 4.2, C.roof, { uit: 0.3, inset: 2.0 });
  k.mat('baksteen').block(s(6.7), 11.6, -2.4, s(7.2), 12.6, -1.9, '8a4a3a'); // schoorsteen
  // pui: zwarte puilijst, glazen pui met witte kozijnen, donkere tegelpenant, witte penant rechts (west)
  k.mat('schrijnwerk');
  k.block(L, 4.05, 0, R, PUI, WALL + 0.1, C.black);
  k.mat('pleister').block(s(7.1), 0, 0, R, 4.05, WALL + 0.04, C.trim);
  k.mat('natuursteen').block(s(5.4), 0, 0, s(5.75), 4.05, WALL + 0.06, C.tile);
  k.block(L, 0, 0, s(0.3), 4.05, WALL + 0.06, C.tile);
  k.pane((s(5.75) + s(7.1)) / 2, 0.45, 3.2, s(7.1) - s(5.75), { z: 0.02, colour: C.frame, glass: '323a3e', frame: 0.08, transom: 2.5 });
  k.pane((s(5.75) + s(7.1)) / 2, 3.25, 4.05, s(7.1) - s(5.75), { z: 0.02, colour: C.frame, glass: '3a4246', cols: 2, frame: 0.07 });
  k.mat('schrijnwerk').block(s(5.75), 0, 0, s(7.1), 0.45, WALL + 0.06, C.frame);
  k.pane((s(0.3) + s(5.4)) / 2, 0.3, 3.2, s(5.4) - s(0.3), { z: 0.02, colour: '30343a', glass: '2e363a', cols: 3, frame: 0.08 }); // geschat
  k.pane((s(0.3) + s(5.4)) / 2, 3.25, 4.05, s(5.4) - s(0.3), { z: 0.02, colour: '30343a', glass: '3a4246', cols: 3, frame: 0.07 });
  k.mat('schrijnwerk').block(s(0.3), 0, 0, s(5.4), 0.3, WALL + 0.06, '30343a');
  merkBord(k, 'Woonn', { x: (s(5.75) + s(7.1)) / 2, y: 1.98, z: 0.07, w: 0.85, h: 0.32, tekst: 'WOONN', bg: 'd9e2df', fg: '2a2a2a', font: 'archivoBlack', bordDiepte: 0.01, frac: 0.6, depth: 0.01 });
  plint(L, R, '4a4a48');
}

// ── Poelestraat 22 (BAG 0014100010930264): donkerrode baksteen met witte kozijnen en witte kroonlijst (gezien als
//    smalle rand op de foto van 24, 2013); cafépui 2018: bordeauxrode pilasters, gele baksteen borstwering met een
//    paarse siersteenstrook erboven, wit kozijn met bordeauxrode dubbele deuren, bordeauxrood bord (Bar Players, OSM) en een
//    rode luifel over de hele breedte. Maten: Mapillary 335882401224404 (2018, schuin van dichtbij); assen en
//    hoogtes van de verdiepingen geschat (3D BAG-goot ~9,1 m). ──
const g22 = gevel('0014100010930264', [239.9, 114.8], [245.5, 114.0]);
{
  k.node('p22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5e2c22', frame: 'f4f2ec', glass: '2b3236', trim: 'f4f2ec', maroon: '6d1a2c', tan: 'b39670', rock: '5d3445', awning: '9e1f33', roof: '45434a', sign: 'ecdcb0' };
  const AX = [1.45, 4.2].map(s), WW = 1.35, F1 = [4.4, 6.5], F2 = [7.0, 8.25], PUI = 3.75, GOOT = 8.65;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R + 0.25, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.5, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08 });
    k.mat('natuursteen');
    for (const a of [F1[0], F2[0]]) k.block(x - WW / 2 - 0.06, a - 0.1, 0, x + WW / 2 + 0.06, a, WALL + 0.06, 'e6e1d4');
    k.mat('baksteen');
    for (const b of [F1[1], F2[1]]) k.arch(x, b, WW + 0.1, 0.0, 0.2, 0, WALL + 0.015, '5c2c22');
  }
  k.mat('pleister');
  k.block(L, GOOT, 0, R + 0.25, GOOT + 0.25, WALL + 0.05, C.trim);
  for (let x = L + 0.25; x < R + 0.1; x += 0.55) k.block(x - 0.06, GOOT - 0.12, 0, x + 0.06, GOOT + 0.25, WALL + 0.25, C.trim); // klossen
  k.ledge(L - 0.05, R + 0.3, GOOT + 0.25, prof([[0.12, 0.08], [0.3, 0.14], [0.36, 0.22]]), C.trim);
  roofBack(L, R + 0.25, GOOT + 0.5, 11.6, 3.5, C.roof, { uit: 0.3 });
  // cafépui
  k.mat('schrijnwerk');
  for (const [a, b] of [[L, s(0.3)], [s(5.4), R + 0.25]]) k.block(a, 0, 0, b, PUI, WALL + 0.12, C.maroon);
  k.mat('baksteen').block(s(0.3), 0, 0, s(1.8), 2.35, WALL + 0.08, C.tan);
  k.mat('natuursteen').block(s(0.3), 2.35, 0, s(1.8), 3.3, WALL + 0.12, C.rock);
  for (let i = 0; i < 5; i++) k.box(s(0.45 + i * 0.29), 2.82 + ((i % 3) - 1) * 0.12, WALL + 0.13, 0.26, 0.22, 0.06, '6b3d50', { roll: 0.3 * ((i % 2) - 0.5) });
  k.mat('schrijnwerk');
  k.block(s(1.8), 0, 0, s(1.98), 3.3, WALL + 0.1, C.frame);
  k.block(s(1.98), 2.55, 0, s(5.4), 3.3, WALL + 0.12, C.maroon); // bord
  merkBord(k, 'Bar Players', { x: (s(1.98) + s(5.4)) / 2, y: 2.62, z: WALL + 0.12, w: s(5.4) - s(1.98) - 0.3, h: 0.55, tekst: 'BAR PLAYERS', bord: false, fg: C.sign, font: 'bebas', depth: 0.025 });
  for (const c of [s(2.4), s(3.25)]) k.pane(c, 0.05, 2.5, 0.84, { z: 0.02, colour: C.maroon, glass: '8c8a84', frame: 0.1, panel: 0.5, panelColour: C.maroon });
  k.mat('schrijnwerk').block(s(1.98), 2.5, 0, s(5.4), 2.55, WALL + 0.04, C.frame);
  k.block(s(3.67), 0, 0, s(3.75), 2.5, WALL + 0.1, C.frame);
  k.pane(s(4.57), 0.5, 2.5, 1.64, { z: 0.02, colour: C.maroon, glass: '2e2a2c', cols: 2, frame: 0.1 }); // geschat (buiten beeld)
  k.block(s(3.75), 0, 0, s(5.4), 0.5, WALL + 0.06, C.maroon);
  // luifel (rood, schuin naar voren, witte rand)
  k.add([[L, 3.75, WALL + 0.1], [R + 0.25, 3.75, WALL + 0.1], [R + 0.25, 3.3, WALL + 0.95], [L, 3.3, WALL + 0.95]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.awning);
  k.block(L, 3.12, WALL + 0.92, R + 0.25, 3.32, WALL + 0.97, C.awning);
  k.block(L, 3.12, WALL + 0.97, R + 0.25, 3.15, WALL + 0.98, 'f4f2ec');
  plint(L, R + 0.25, '3a3634');
}

// ── Poelestraat 24 (BAG 0014100010920519, gemeentelijk monument): wit gepleisterd blok van drie assen; eerste
//    verdieping hoge vensters met glas-in-lood bovenlichten, tweede verdieping lage vensters, doorlopende
//    lekdorpellijst, geprofileerde kroonlijst, schilddak met rode pannen en schoorsteen. Pui (2013): zwart met witte
//    lijstvelden op de penanten en de puibalk, rolluik en glazen deur rechts. Maten: Commons 'LG-Groningen-
//    Poelestraat 24.JPG' (Effeietsanders 2013, frontaal van onder); pose uit de gevelhoeken met goot 11,1 m
//    (3D BAG). Links het BAG-gat tot 22 deels opgevuld met de puipenant en de muur. ──
const g24 = gevel('0014100010920519', [246.7, 114.0], [253.3, 111.0]);
{
  k.node('p24-voor');
  const W = g24.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'f2f1ec', trim: 'f8f7f3', frame: '2c3036', glass: '2b3236', lead: '5f6e6a', pui: '1b2130', bies: 'eef0f2', shutter: '16181c', roof: '7a4434' };
  const AX = [1.35, 3.48, 5.63].map(s), WW = 1.1, F1 = [5.6, 7.85], F2 = [8.5, 9.3], PUI = 3.85, CB = 10.35, GOOT = 11.1, XL = L - 0.3;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - 0.53, F2[0], x + 0.53, F2[1])]);
  k.mat('pleister').slab(rect(XL, PUI, R, CB), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], 7.0, WW, { colour: C.frame, glass: C.glass, frame: 0.07 });
    k.pane(x, 7.0, F1[1], WW, { colour: C.frame, glass: C.lead, cols: 3, rows: 2, frame: 0.07, bar: 0.02 });
    k.pane(x, F2[0], F2[1], 1.06, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
    k.mat('pleister');
    for (const [a, b, w] of [[F1[0], F1[1], WW], [F2[0], F2[1], 1.06]]) {
      k.block(x - w / 2 - 0.12, a - 0.08, 0, x + w / 2 + 0.12, a, WALL + 0.06, C.trim);
      k.block(x - w / 2 - 0.12, b, 0, x + w / 2 + 0.12, b + 0.1, WALL + 0.05, C.trim);
      for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + 0.06) - 0.06, a, WALL, x + sx * (w / 2 + 0.06) + 0.06, b, WALL + 0.04, C.trim);
    }
  }
  k.mat('pleister');
  k.ledge(XL, R + 0.02, 5.35, prof([[0.06, 0.06], [0.1, 0.1]]), C.trim); // doorlopende lekdorpellijst
  k.block(XL, 9.9, 0, R, 9.95, WALL + 0.03, C.trim);
  k.block(XL, CB, 0, R, CB + 0.3, WALL + 0.06, C.trim);
  k.ledge(XL - 0.05, R + 0.05, CB + 0.3, prof([[0.1, 0.08], [0.3, 0.16], [0.45, 0.3], [0.48, 0.45]]), C.trim);
  roofBack(XL, R, GOOT + 0.15, 14.3, 4.5, C.roof, { uit: 0.3, inset: 3.0 });
  k.mat('baksteen').block(-0.25, 13.6, -4.3, 0.25, 15.0, -3.8, '8a8580'); // schoorsteen
  k.mat('pleister').block(-0.3, 14.9, -4.35, 0.3, 15.05, -3.75, 'f2f1ec');
  // zwarte pui met witte lijstvelden
  const P0 = L - 0.65;
  k.mat('schrijnwerk');
  k.block(P0, 3.0, 0, R, PUI, WALL + 0.12, C.pui); // puibalk
  k.block(P0, 0, 0, s(0.75), 3.0, WALL + 0.14, C.pui); // linkerpenant
  k.block(s(6.4), 0, 0, R, 3.0, WALL + 0.14, C.pui); // rechterpenant
  frameRect(s(0.75), 3.25, s(3.05), 3.6, WALL + 0.12, C.bies);
  frameRect(s(3.55), 3.25, s(5.95), 3.6, WALL + 0.12, C.bies);
  frameRect(P0 + 0.1, 3.25, P0 + 0.45, 3.6, WALL + 0.12, C.bies);
  frameRect(s(6.5), 3.25, s(6.95), 3.6, WALL + 0.12, C.bies);
  for (const [a, b] of [[P0 + 0.1, P0 + 0.6], [P0 + 0.75, s(0.65)], [s(6.5), s(7.15)]]) {
    frameRect(a, 2.0, b, 2.75, WALL + 0.14, C.bies);
    frameRect(a, 0.75, b, 1.85, WALL + 0.14, C.bies);
    frameRect(a, 0.15, b, 0.6, WALL + 0.14, C.bies);
  }
  k.block(s(0.75), 0, 0, s(5.5), 3.0, WALL - 0.02, C.shutter);
  for (let y = 0.2; y < 2.95; y += 0.12) k.block(s(0.78), y, WALL - 0.02, s(5.47), y + 0.02, WALL - 0.01, '24272c');
  k.block(s(5.5), 0, 0, s(5.6), 3.0, WALL + 0.06, C.pui);
  k.pane(s(5.98), 0.05, 2.85, 0.75, { z: -0.05, colour: C.pui, glass: '262b30', frame: 0.06, transom: 2.3 });
  k.block(s(6.35), 0, 0, s(6.4), 3.0, WALL + 0.06, C.pui);
  plint(P0, R, '2a2c30');
}

save('poelestraat-3', k, [
  { knoop: 'p17-voor', bag: '0014100010923269', gevel: g17 },
  { knoop: 'p19-voor', bag: '0014100010930327', gevel: g19 },
  { knoop: 'p21-voor', bag: '0014100010956012', gevel: g21 },
  { knoop: 'p22-voor', bag: '0014100010930264', gevel: g22 },
  { knoop: 'p24-voor', bag: '0014100010920519', gevel: g24 },
], { bron: 'docs/panden/poelestraat-3.md', append: true });
for (const [n, g] of Object.entries({ g17, g19, g21, g22, g24 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
