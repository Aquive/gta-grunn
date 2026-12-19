// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poelestraat, plak 5 (oostelijk einde, richting Poelebrug): zuidwand 45 (oosthelft van het dubbele pand 43-45:
// paarsbruine baksteen met witte omlijstingen en kuiven, houten winkelpui met terugliggende ingang), 47 (rode baksteen,
// drie assen, tentdak, zwarte puilijst met rolluik) en 49/51 (baksteen met witte kroonlijst en een snackbarpui met rode
// luifel, plus een smalle donkere travee aan de oostkant); noordwand 48 (wit gepleisterd, zeven assen, mansardedak,
// donkere restaurantpui met blauwe fries), 50/52 (oranjerode baksteen, vijf assen, witte kroonlijst met klossen,
// schilddak) en 54 (rijksmonument 18667: paarsbruine baksteen, omlijste ingang met rondgesloten bovenlicht, kroonlijst
// met klossen, dakkapel met schoorsteen). Daarnaast drie strookknopen voor de BAG-gaten 45|47 (poort), 47|49 (grijze
// houten strook) en 48|50 (wit gepleisterde smalle travee).
// Opschriften: echte namen (CAPPADOCIE op de luifel en het uithangbord zoals op de foto; De Pizzabakkers en We Love Hair
// volgens OSM), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/poelestraat-5.mjs. Bronnen, maten en gezien/geschat: docs/panden/poelestraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (zuidwand: oosthoek; noordwand: westhoek), y = hoogte.
// Maten: camerapose per foto opgelost uit gevelhoeken (BAG-breedte, 3D BAG-hoogtes), kenmerken teruggeprojecteerd op
// het gevelvlak; 54 van een perspectiefgecorrigeerde frontale foto rechtstreeks geschaald (87,7 px/m op 600 px).
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const plint = (L, R, col = '5f5d5a', d = WALL + 0.1) => k.mat('natuursteen').block(L, 0, 0, R, 0.05, d, col);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Omlijsting rond een venster: dorpel, latei en twee neggen (materiaal van de aanroeper). */
const surround = (x, y0, y1, w, col, { t = 0.1, d = 0.04, sill = 0.06 } = {}) => {
  k.block(x - w / 2 - t, y0 - t, 0, x + w / 2 + t, y0, WALL + d + sill, col);
  k.block(x - w / 2 - t, y1, 0, x + w / 2 + t, y1 + t, WALL + d, col);
  for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + t / 2) - t / 2, y0, WALL, x + sx * (w / 2 + t / 2) + t / 2, y1, WALL + d, col);
};
/** Kroonlijst met klossen (wit hout): fries y0..y1, klossen eronder het overstek, lijst tot y2. */
const modillionCornice = (L, R, y0, y1, y2, col, { step = 0.22, over = 0.45 } = {}) => {
  k.block(L, y0, 0, R, y1, WALL + 0.05, col);
  k.ledge(L - 0.03, R + 0.03, y1, prof([[0.08, 0.05], [0.14, 0.1]]), col);
  k.block(L - 0.02, y1 + 0.1, 0, R + 0.02, y2 - 0.26, WALL + 0.2, col);
  for (let x = L + step / 2; x < R; x += step) k.block(x - 0.05, y2 - 0.26, WALL, x + 0.05, y2 - 0.15, WALL + over - 0.06, col);
  k.block(L - 0.05, y2 - 0.15, 0, R + 0.05, y2, WALL + over, col);
  k.ledge(L - 0.08, R + 0.08, y2, prof([[over + 0.02, 0.04], [over + 0.06, 0.08]]), col);
};
/** Rolluik: lamellen tussen x0..x1, y0..y1. */
const shutter = (x0, x1, y0, y1, col, line, z = WALL) => {
  k.mat('schrijnwerk').block(x0, y0, z - 0.03, x1, y1, z, col);
  for (let y = y0 + 0.12; y < y1 - 0.05; y += 0.12) k.block(x0, y, z, x1, y + 0.02, z + 0.008, line);
};
/** Gevel voor een BAG-gat tussen twee panden: a = linkerhoek, b = rechterhoek gezien vanaf de straat, `ref` = gevel
 *  van een buur (voor de normaal naar buiten). Zelfde 12 cm uitschuiving als `gevel()`. */
const gapGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};

// ════════════════════════════ zuidwand ════════════════════════════

// ── Poelestraat 45 (BAG 0014100010923270, gemeentelijk monument): oosthelft van het dubbele pand 43-45 (43 = plak 4):
//    dezelfde paarsbruine baksteen, drie assen met rondgesloten vensters op de eerste verdieping en lagere vensters op
//    de tweede, witte omlijstingen met kuiven, witte kroonlijst met tandlijst. Houten winkelpui (2013: tatoeagezaak) met
//    vier pilasters, een geprofileerde puilijst, een fries van verticale delen boven de etalage en een terugliggende
//    ingang met houten deur en bovenlicht aan de westkant. Maten: Commons 'LG-Groningen- Poelestraat 43-45.JPG'
//    (Effeietsanders 2013, frontaal); pose uit de gevelhoeken van 43 (plak 4), kenmerken teruggeprojecteerd op het
//    vlak van 45 (restfout 15 px). Bovenbouw gelijkgetrokken met 43 (zelfde kroonlijsthoogte en vensterhoogtes). ──
const g45 = gevel('0014100010923270', [357.2, 111.4], [351.0, 112.1]);
{
  k.node('p45-voor');
  const W = g45.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5b3c35', trim: 'f3f1ec', frame: 'f6f5f1', glass: '2b3236', roof: '333539', wood: 'a86f3c', woodD: '6e4024', woodL: 'b98048', board: '9a6233', door: '7a4a26', base: '3e3b39' };
  const AX = [0.92, 2.87, 4.87].map(s), WW = 1.4, F1 = [4.9, 7.75], F2 = [8.3, 9.4], PUI = 4.6, CB = 9.9, GOOT = 10.8;
  const top1 = (x) => [[x - WW / 2, F1[0]], [x + WW / 2, F1[0]], [x + WW / 2, F1[1] - 0.25], ...k.roundTop(x, F1[1] - 0.25, WW, { rise: 0.25, n: 8 }).slice(1, -1).reverse(), [x - WW / 2, F1[1] - 0.25]];
  const holes = AX.flatMap((x) => [top1(x), rect(x - 0.62, F2[0], x + 0.62, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1] - 0.25, WW, { colour: C.frame, glass: C.glass, transom: 6.95, cols: 1, frame: 0.1, arched: 0.25 });
    k.pane(x, F2[0], F2[1], 1.24, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.09 });
    k.mat('pleister');
    k.block(x - WW / 2 - 0.1, F1[0] - 0.1, 0, x + WW / 2 + 0.1, F1[0], WALL + 0.08, C.trim);
    for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.05) - 0.05, F1[0], WALL, x + sx * (WW / 2 + 0.05) + 0.05, F1[1] - 0.2, WALL + 0.04, C.trim);
    k.arch(x, F1[1] - 0.25, WW, 0.25, 0.1, WALL, WALL + 0.04, C.trim, { n: 8 });
    k.box(x, F1[1] + 0.12, WALL + 0.05, 0.22, 0.26, 0.06, C.trim, { roll: Math.PI / 4 });
    k.block(x - 0.67, F2[0] - 0.08, 0, x + 0.67, F2[0], WALL + 0.06, C.trim);
    for (const sx of [-1, 1]) k.block(x + sx * 0.67 - 0.05, F2[0], WALL, x + sx * 0.67 + 0.05, F2[1], WALL + 0.04, C.trim);
    k.arch(x, F2[1], 1.34, 0.12, 0.08, WALL, WALL + 0.04, C.trim, { n: 6 });
    k.box(x, F2[1] + 0.16, WALL + 0.05, 0.18, 0.2, 0.06, C.trim, { roll: Math.PI / 4 });
  }
  // kroonlijst met tandlijst (wit), loopt door uit 43
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.35, WALL + 0.06, C.trim);
  for (let x = L + 0.08; x < R - 0.05; x += 0.2) k.block(x, CB + 0.35, 0, x + 0.1, CB + 0.5, WALL + 0.18, C.trim);
  k.ledge(L - 0.02, R + 0.02, CB + 0.5, prof([[0.22, 0.06], [0.38, 0.16], [0.48, 0.3], [0.5, 0.4]]), C.trim);
  roofBack(L, R, GOOT, 12.3, 3.0, C.roof, { uit: 0.3 });
  // houten pui: puilijst 4,25–4,6 m, fries van verticale delen 2,7–4,25 m boven de etalage, pilasters
  k.mat('schrijnwerk');
  k.block(L, 4.25, 0, R, PUI, WALL + 0.22, C.wood);
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.26, 0.05], [0.32, 0.12]]), C.wood);
  k.block(L, 4.05, 0, R, 4.25, WALL + 0.16, C.woodD);
  const E0 = s(0.36), E1 = s(3.82);
  k.block(E0, 2.7, 0, E1, 4.05, WALL + 0.08, C.board);
  for (let x = E0 + 0.14; x < E1 - 0.05; x += 0.14) k.block(x - 0.01, 2.72, WALL + 0.08, x + 0.01, 4.03, WALL + 0.09, C.woodD);
  for (const [a, b] of [[0, 0.36], [3.82, 4.02], [6.0, W]]) {
    k.block(s(a), 0.25, 0, s(b), 4.05, WALL + 0.14, C.woodD);
    k.block(s(a) + 0.04, 0.6, WALL + 0.14, s(b) - 0.04, 3.9, WALL + 0.17, C.wood);
  }
  // etalage (2013 beplakt; in het spel donker glas), lage borstwering
  k.block(E0, 0.05, 0, E1, 0.32, WALL + 0.06, C.woodD);
  k.pane((E0 + E1) / 2, 0.32, 2.7, E1 - E0, { z: WALL - 0.02, colour: C.woodL, glass: '3b3431', frame: 0.07 });
  // terugliggende ingang (hooguit 8 cm achter het modelvlak): zijraam, houten deur met bovenlicht, plafond
  k.pane(s(4.45), 0.4, 3.85, 0.8, { z: -0.05, colour: C.woodL, glass: '302d2b', frame: 0.07, panel: 0.9, panelColour: C.woodD });
  k.pane(s(5.31), 0.05, 2.45, 0.8, { z: -0.06, colour: C.woodL, glass: '2a2826', frame: 0.08, panel: 2.45, panelColour: C.door });
  k.mat('glas').block(s(5.24), 0.9, 0.02, s(5.38), 2.15, 0.03, '2b2a29');
  k.pane(s(5.31), 2.5, 3.85, 0.8, { z: -0.06, colour: C.woodL, glass: '33302d', cols: 2, frame: 0.06 });
  k.mat('schrijnwerk');
  k.block(s(4.02), 3.85, -0.08, s(6.0), 4.05, WALL, C.woodD);
  k.block(s(5.75), 0, -0.08, s(6.0), 3.85, WALL - 0.04, C.wood);
  // natuurstenen dorpel onder de etalage
  k.mat('natuursteen').block(L, 0, 0, s(4.02), 0.05, WALL + 0.12, C.base);
  plint(s(4.02), R, '55575a', WALL + 0.02);
}

// ── Gat 45|47 (geen BAG-pand, 1,4 m): zwarte houten poort tot 2,5 m; erboven de donkere, iets terugliggende baksteen
//    van de zijmuur van 47 tot de goot. Commons 'LG-Groningen- Poelestraat 47.JPG': poort s 6,54–7,75, top 2,53 m. ──
const g47 = gevel('0014100010917974', [364.9, 110.1], [358.6, 111.3]);
const gP45 = gapGevel([358.6, 111.3], [357.2, 111.4], g47);
{
  k.node('p45-poort');
  const W = gP45.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L, 2.55, -0.06, R, 10.2, WALL - 0.06, '4a3029');
  k.mat('schrijnwerk').block(L, 0, -0.04, R, 2.55, WALL - 0.04, '3b3a39');
  for (let x = L + 0.1; x < R - 0.05; x += 0.1) k.block(x - 0.008, 0.05, WALL - 0.04, x + 0.008, 2.5, WALL - 0.03, '2e2d2c');
  k.block(L, 2.5, -0.04, R, 2.62, WALL + 0.02, '2e2d2c');
  k.mat('dak').add([[L, 10.2, WALL + 0.05], [R, 10.2, WALL + 0.05], [R, 11.8, -2.5], [L, 11.8, -2.5]], [[0, 1, 2, 3]], '2e2d2e');
}

// ── Poelestraat 47 (BAG 0014100010917974, gemeentelijk monument): rode baksteen, drie assen met schuiframen onder
//    getoogde strekken (twee verdiepingen), witte houten gootlijst, tentdak met donkere pannen. Begane grond: zwarte
//    puilijst met witte onderregel, rolluik over bijna de volle breedte (2013, gesloten). Maten: Commons
//    'LG-Groningen- Poelestraat 47.JPG' (Effeietsanders 2013, schuin van noordwest); pose opgelost uit de vier
//    gevelhoeken en de oosthoek van 45, goot vrij (uitkomst 10,2 m; 3D BAG 11–13 m), restfout 7 px. ──
{
  k.node('p47-voor');
  const W = g47.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7e4a3a', strek: '6c3e30', frame: 'f2f1ec', glass: '2b3236', trim: 'efeee8', roof: '2e2d2e', fascia: '3a3b39', rail: 'e6e6e2', shut: '3c3d3d', line: '2c2d2d', pier: '2f302f' };
  const AX = [1.43, 3.16, 4.95].map(s), WW = 1.05, F1 = [3.95, 6.2], F2 = [6.9, 9.05], G = 10.2;
  const rise = 0.12;
  const hole = (x, y0, y1) => [[x - WW / 2, y0], [x + WW / 2, y0], [x + WW / 2, y1 - rise], ...k.roundTop(x, y1 - rise, WW, { rise, n: 6 }).slice(1, -1).reverse(), [x - WW / 2, y1 - rise]];
  k.mat('baksteen').slab(rect(L, 3.9, R, G), 0, WALL, C.brick, { holes: AX.flatMap((x) => [hole(x, F1[0], F1[1]), hole(x, F2[0], F2[1])]) });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1 - rise, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, rail: (y0 + y1) / 2, frame: 0.08, arched: rise });
    k.mat('baksteen').arch(x, y1 - rise, WW, rise, 0.16, 0, WALL + 0.015, C.strek, { n: 6 });
    k.mat('natuursteen').block(x - WW / 2 - 0.04, y0 - 0.07, 0, x + WW / 2 + 0.04, y0, WALL + 0.07, 'c9c4bb');
  }
  // witte gootlijst en tentdak
  k.mat('schrijnwerk');
  k.block(L, G - 0.3, 0, R, G, WALL + 0.04, C.trim);
  k.ledge(L - 0.1, R + 0.1, G, prof([[0.12, 0.06], [0.3, 0.16], [0.4, 0.3]]), C.trim);
  k.mat('dak').add([[L - 0.1, G + 0.3, WALL + 0.4], [R + 0.1, G + 0.3, WALL + 0.4], [R, G + 0.3, -7.5], [L, G + 0.3, -7.5], [0, 14.3, -3.6]],
    [[0, 1, 4], [1, 2, 4], [3, 0, 4]], C.roof);
  // pui: zwarte puilijst 2,9–3,9 m, witte regel 2,6–2,9 m, rolluik s 0,32–5,93
  k.mat('schrijnwerk');
  k.block(L, 2.9, 0, R, 3.9, WALL + 0.16, C.fascia);
  k.block(L, 3.86, 0, R, 3.92, WALL + 0.2, '2a2b2a');
  k.block(s(0.2), 2.6, 0, s(6.1), 2.9, WALL + 0.1, C.rail);
  k.block(L, 0, 0, s(0.32), 2.9, WALL + 0.06, C.pier);
  k.block(s(5.93), 0, 0, R, 2.9, WALL + 0.06, C.pier);
  shutter(s(0.32), s(5.93), 0.03, 2.6, C.shut, C.line, WALL + 0.02);
  plint(L, R, '4d4e4f', WALL + 0.08);
}

// ── Gat 47|49 (geen BAG-pand, 1,4 m): smalle strook met grijze verticale houten delen tot ~9,3 m en een grijze deur
//    (Commons 'LG-Groningen- Poelestraat 47.JPG': deur s 7,87–8,9 op het vlak van 49, top 2,37 m). ──
const g49 = gevel('0014100010913564', [373.7, 110.2], [366.3, 110.2]);
const gP47 = gapGevel([366.3, 110.2], [364.9, 110.1], g47);
{
  k.node('p47-strook');
  const W = gP47.breedte, L = -W / 2, R = W / 2;
  k.mat('schrijnwerk').block(L, 0, -0.03, R, 9.3, WALL - 0.03, '7f7d80');
  for (let x = L + 0.11; x < R - 0.05; x += 0.11) k.block(x - 0.008, 2.5, WALL - 0.03, x + 0.008, 9.25, WALL - 0.02, '6a686b');
  k.block(L - 0.02, 9.2, -0.03, R + 0.02, 9.4, WALL + 0.06, '6a686b');
  k.pane(L + 0.55, 0.03, 2.37, 0.95, { z: WALL - 0.02, colour: '55575b', glass: '2f3134', frame: 0.06, panel: 2.37, panelColour: '4c4e52' });
  k.mat('dak').add([[L, 9.4, WALL], [R, 9.4, WALL], [R, 11.0, -2.0], [L, 11.0, -2.0]], [[0, 1, 2, 3]], '2e2d2e');
}

// ── Poelestraat 49, 49a, 51 (BAG 0014100010913564): op de foto alleen schuin gezien (rand van de foto van 47).
//    Westelijk deel (s 2,1–7,4, teruggeprojecteerd): baksteen met drie assen, witte vensters onder getoogde strekken,
//    witte gepleisterde fries en kroonlijst (~9,6 m); snackbarpui met witte pilasters, crèmegele hoekpilaster, rode luifel,
//    rode deur en een verticaal uithangbord CAPPADOCIE. Oostelijk deel (s 0–2,1): smalle donkere baksteentravee met
//    witte tweelichtsvensters en een houten pui (geschat: rand van dezelfde foto). Pose: die van 47 (restfout 7 px), maar
//    49 ligt op ~25 m onder een scherpe hoek: breedtes ±0,5 m. ──
{
  k.node('p49-voor');
  const W = g49.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7a4a3c', dark: '5a3a31', strek: '6a3e32', trim: 'ecebe6', frame: 'f2f1ec', glass: '2b3236', roof: '2e2d2e', pil: 'efece4', yel: 'd9c98f', red: '8d2a2c', door: '9c2b27', wood: 'a4683a', woodD: '6a4026', green: '1e3b35' };
  const SPLIT = 2.1, CB = 8.9, TOP = 9.65;
  // oostelijke travee (geschat)
  const ex = s(1.05);
  k.mat('baksteen').slab(rect(L, 3.6, s(SPLIT), 9.2), 0, WALL, C.dark, { holes: [rect(ex - 0.5, 4.1, ex + 0.5, 5.9), rect(ex - 0.5, 6.8, ex + 0.5, 8.4)] });
  k.pane(ex, 4.1, 5.9, 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.35, frame: 0.08 });
  k.pane(ex, 6.8, 8.4, 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: 7.9, frame: 0.08 });
  k.mat('schrijnwerk').block(L, 9.2, 0, s(SPLIT), 9.45, WALL + 0.25, C.trim);
  k.block(L, 0, 0, s(SPLIT), 3.6, WALL + 0.04, C.woodD);
  k.pane(s(0.6), 0.05, 2.5, 0.8, { z: WALL, colour: C.wood, glass: '2e2a27', frame: 0.08, arched: 0.25 });
  k.pane(s(1.55), 0.5, 2.5, 0.8, { z: WALL, colour: C.wood, glass: '33302c', frame: 0.08, arched: 0.25 });
  k.block(L, 2.75, 0, s(SPLIT), 3.55, WALL + 0.1, C.wood);
  roofBack(L, s(SPLIT), 9.45, 11.4, 3.0, C.roof, { uit: 0.25 });
  // westelijk deel: snackbar
  const AX = [3.4, 5.0, 6.62].map(s), WW = 1.05, F1 = [4.05, 6.05], F2 = [6.95, 8.4], rise = 0.12;
  const hole = (x, y0, y1) => [[x - WW / 2, y0], [x + WW / 2, y0], [x + WW / 2, y1 - rise], ...k.roundTop(x, y1 - rise, WW, { rise, n: 6 }).slice(1, -1).reverse(), [x - WW / 2, y1 - rise]];
  k.mat('baksteen').slab(rect(s(SPLIT), 3.75, R, CB), 0, WALL, C.brick, { holes: AX.flatMap((x) => [hole(x, F1[0], F1[1]), hole(x, F2[0], F2[1])]) });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1 - rise, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, rail: (y0 + y1) / 2 + 0.1, frame: 0.08, arched: rise });
    k.mat('baksteen').arch(x, y1 - rise, WW, rise, 0.15, 0, WALL + 0.015, C.strek, { n: 6 });
    k.mat('pleister').block(x - WW / 2 - 0.05, y0 - 0.07, 0, x + WW / 2 + 0.05, y0, WALL + 0.07, C.trim);
  }
  k.mat('pleister');
  k.block(s(SPLIT), CB, 0, R, TOP - 0.3, WALL + 0.05, C.trim);
  k.ledge(s(SPLIT) - 0.05, R + 0.05, CB + 0.08, prof([[0.06, 0.05], [0.1, 0.1]]), C.trim);
  k.ledge(s(SPLIT) - 0.08, R + 0.08, TOP - 0.3, prof([[0.12, 0.06], [0.3, 0.16], [0.38, 0.3]]), C.trim);
  roofBack(s(SPLIT), R, TOP, 11.7, 3.5, C.roof, { uit: 0.3 });
  // pui: witte fries 2,8–3,75 m, pilasters, crèmegele hoekpilaster (west), rode luifel 2,26–2,76 m
  k.mat('pleister');
  k.block(s(SPLIT), 2.8, 0, R, 3.75, WALL + 0.12, C.pil);
  k.ledge(s(SPLIT) - 0.03, R + 0.03, 3.75, prof([[0.16, 0.05], [0.2, 0.1]]), C.pil);
  for (const [a, b] of [[SPLIT, SPLIT + 0.3], [3.68, 3.9], [5.75, 5.97]]) k.block(s(a), 0, 0, s(b), 2.8, WALL + 0.1, C.pil);
  k.block(s(6.7), 0, 0, R, 3.75, WALL + 0.16, C.yel);
  k.mat('schrijnwerk');
  k.pane(s(3.04), 0.05, 2.25, 1.0, { z: WALL - 0.02, colour: C.door, glass: '2c2a29', frame: 0.08, panel: 0.9, panelColour: C.door });
  k.pane(s(4.82), 0.55, 2.7, 1.8, { z: WALL - 0.02, colour: C.pil, glass: '3a3633', frame: 0.07 });
  k.pane(s(6.33), 0.55, 2.7, 0.7, { z: WALL - 0.02, colour: C.pil, glass: '3a3633', frame: 0.06, cols: 1, transom: 1.6 });
  k.block(s(3.9), 0.05, 0, s(5.75), 0.55, WALL + 0.04, C.red);
  k.block(s(5.97), 0.05, 0, s(6.7), 0.55, WALL + 0.04, C.pil);
  k.add([[s(SPLIT) + 0.1, 2.76, WALL + 0.14], [s(6.65), 2.76, WALL + 0.14], [s(6.65), 2.26, WALL + 1.25], [s(SPLIT) + 0.1, 2.26, WALL + 1.25]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.red);
  k.block(s(SPLIT) + 0.1, 2.06, WALL + 1.2, s(6.65), 2.28, WALL + 1.27, C.red);
  merkBord(k, 'Cappadocie', { x: s(4.4), y: 2.08, z: WALL + 1.27, w: 1.0, h: 0.17, tekst: 'CAPPADOCIE', bord: false, fg: 'f2efe8', font: 'archivo', depth: 0.008 });
  // verticaal uithangbord haaks op de gevel (donkergroen, CAPPADOCIE van boven naar beneden), wit bordje eronder (Commons)
  k.mat('schrijnwerk');
  const bx = s(3.1);
  k.block(bx - 0.03, 4.2, WALL + 0.25, bx + 0.03, 6.75, WALL + 0.85, C.green);
  k.block(bx - 0.035, 3.85, WALL + 0.2, bx + 0.035, 4.2, WALL + 0.9, 'f2f0ea');
  k.mat('ijzer').block(bx - 0.015, 6.75, WALL, bx + 0.015, 6.8, WALL + 1.0, '2a2b2c');
  k.mat('neon');
  for (const side of [1, -1]) k.at({ x: bx + side * 0.03, z: WALL + 0.55, yaw: (side * Math.PI) / 2 }, () => k.at({ y: 5.47, roll: -Math.PI / 2 }, () => letters(k, 'CAPPADOCIE', 0, 0, 0, 2.3, 0.3, { font: 'archivo', colour: 'f2f0ea', depth: 0.008 })));
  for (const side of [1, -1]) k.at({ x: bx + side * 0.035, z: WALL + 0.55, yaw: (side * Math.PI) / 2 }, () => letters(k, 'kebab · shoarma · grill', 0, 4.02, 0, 0.6, 0.06, { font: 'archivo', colour: '2a2a2a', depth: 0.005 }));
  plint(s(SPLIT), R, '55575a');
}

// ════════════════════════════ noordwand ════════════════════════════

// ── Poelestraat 48 (BAG 0014100010934620, ook Gedempte Kattendiep 17b): wit gepleisterd, zeven assen, twee verdiepingen
//    met hoge schuiframen, witte kroonlijst, mansardedak met dakkapellen (1966) / donker pannendak (2021). Pui (2021,
//    restaurant): donkere stijlen, blauwe fries, bakstenen penanten aan de uiteinden en een pannen luifel aan de westkant
//    (foto 2012). Maten: hoogtes uit de rand van Commons '20120414 Poelestraat 44 Groningen NL.jpg' (Wutsje 2012,
//    perspectiefgecorrigeerd, 74 px/m): vensters 4,4–6,6 en 7,6–9,8 m, kroonlijst 10,9–11,9 m (3D BAG goot 11,8,
//    top 14,4). Asindeling uit RCE 20094245 (1966): zeven gelijke assen, gelijkmatig over 13,2 m (geschat). ──
const g48 = gevel('0014100010934620', [348.5, 100.9], [361.4, 97.9]);
{
  k.node('p48-voor');
  const W = g48.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e8e4d9', trim: 'f3f1ea', frame: 'f4f3ee', glass: '2b3236', roof: '2a2d32', pui: '2a2c2f', blue: '1f3f6c', brick: '7a3a2c', tile: '33353a' };
  const AX = Array.from({ length: 7 }, (_, i) => s(0.9 + i * ((W - 1.8) / 6))), WW = 1.0, F1 = [4.4, 6.6], F2 = [7.6, 9.8], CB = 10.9, GOOT = 11.9;
  const wins = AX.flatMap((x) => [[x - WW / 2, F1[0], x + WW / 2, F1[1]], [x - WW / 2, F2[0], x + WW / 2, F2[1]]]);
  k.mat('pleister').slab(rect(L, 3.7, R, CB), 0, WALL, C.wall, { holes: wins.map(([a, b, c, d]) => rect(a, b, c, d)) });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, rail: 5.55, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, rail: 8.75, frame: 0.08 });
    k.mat('pleister');
    surround(x, F1[0], F1[1], WW, C.trim, { t: 0.08, d: 0.03 });
    surround(x, F2[0], F2[1], WW, C.trim, { t: 0.08, d: 0.03 });
    k.block(x - WW / 2 - 0.15, F1[1] + 0.08, 0, x + WW / 2 + 0.15, F1[1] + 0.24, WALL + 0.08, C.trim); // kap
  }
  // waterlijst boven de pui en kroonlijst
  k.mat('pleister');
  k.ledge(L, R, 4.05, prof([[0.06, 0.05], [0.12, 0.12]]), C.trim);
  k.block(L, CB, 0, R, CB + 0.5, WALL + 0.06, C.trim);
  k.ledge(L - 0.05, R + 0.05, CB + 0.5, prof([[0.1, 0.06], [0.28, 0.18], [0.42, 0.34], [0.46, 0.5]]), C.trim);
  // mansardedak: steil onderschild tot 13,7 m, flauw bovenschild tot 14,4 m; drie dakkapellen
  k.mat('dak').add([[L, GOOT, WALL + 0.35], [R, GOOT, WALL + 0.35], [R - 0.6, 13.7, -1.2], [L + 0.6, 13.7, -1.2], [R - 1.2, 14.4, -4.0], [L + 1.2, 14.4, -4.0]],
    [[0, 1, 2, 3], [3, 2, 4, 5]], C.roof);
  for (const i of [1, 3, 5]) {
    const x = AX[i];
    k.mat('pleister').block(x - 0.55, GOOT + 0.2, -0.75, x + 0.55, 13.45, -0.4, C.trim);
    k.pane(x, GOOT + 0.35, 13.2, 0.75, { z: -0.38, colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('dak').add([[x - 0.65, 13.45, -0.3], [x + 0.65, 13.45, -0.3], [x + 0.65, 13.55, -1.4], [x - 0.65, 13.55, -1.4]], [[0, 1, 2, 3]], C.tile);
  }
  // pui: bakstenen penanten, donkere stijlen en glas, blauwe fries 3,0–3,6 m, pannen luifel 3,6–4,2 m
  k.mat('baksteen');
  k.block(L, 0, 0, s(0.45), 3.7, WALL + 0.06, C.brick);
  k.block(s(W - 0.45), 0, 0, R, 3.7, WALL + 0.06, C.brick);
  k.mat('schrijnwerk');
  k.block(s(0.45), 3.0, 0, s(W - 0.45), 3.6, WALL + 0.12, C.blue);
  k.block(s(0.45), 3.6, 0, s(W - 0.45), 3.7, WALL + 0.06, C.pui);
  merkBord(k, 'De Pizzabakkers', { x: s(W / 2), y: 3.08, z: WALL + 0.12, w: 3.0, h: 0.42, tekst: 'DE PIZZABAKKERS', bord: false, fg: 'f4f2ec', font: 'archivoBlack', depth: 0.015 });
  const bays = [[0.45, 3.2], [3.2, 5.95], [5.95, 7.25], [7.25, 10.0], [10.0, W - 0.45]];
  for (const [a, b] of bays) {
    const door = a === 5.95;
    k.pane((s(a) + s(b)) / 2, door ? 0.05 : 0.45, 2.95, s(b) - s(a), { z: WALL - 0.03, colour: C.pui, glass: door ? '262a2d' : '2c3135', frame: 0.08, cols: door ? 1 : 2, panel: door ? 0.3 : null, panelColour: C.pui });
    if (!door) k.mat('schrijnwerk').block(s(a), 0.05, 0, s(b), 0.45, WALL + 0.02, C.pui);
  }
  k.mat('dak').add([[s(0.2), 4.25, WALL + 0.05], [s(W - 0.2), 4.25, WALL + 0.05], [s(W - 0.2), 3.72, WALL + 0.85], [s(0.2), 3.72, WALL + 0.85]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.tile);
  plint(L, R, '4a4c4f');
}

// ── Gat 48|50 (geen BAG-pand, 2,3 m): smalle wit gepleisterde travee met één as (vensters 3,6–5,8 en 6,85–9,0 m) en
//    een kroonlijst op ~10,3 m, teruggeprojecteerd uit Commons 'Poelebrug naar Poelestraat.jpg' (Hardscarf 2021,
//    zeer schuin); de deur op de begane grond is geschat. ──
const g50 = gevel('0014100010944425', [363.6, 97.2], [374.7, 94.7]);
const gP48 = gapGevel([361.4, 97.9], [363.6, 97.2], g48);
{
  k.node('p48-poort');
  const W = gP48.breedte, L = -W / 2, R = W / 2, x = L + 1.15;
  const C = { wall: 'e6e2d7', trim: 'f2f0e9', frame: 'f4f3ee', glass: '2b3236' };
  k.mat('pleister').slab(rect(L, 0, R, 10.0), 0, WALL, C.wall, { holes: [rect(x - 0.5, 3.6, x + 0.5, 5.8), rect(x - 0.5, 6.85, x + 0.5, 9.0), rect(x - 0.55, 0.05, x + 0.55, 2.6)] });
  k.pane(x, 3.6, 5.8, 1.0, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, rail: 4.75, frame: 0.08 });
  k.pane(x, 6.85, 9.0, 1.0, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, rail: 7.95, frame: 0.08 });
  k.pane(x, 0.05, 2.6, 1.1, { z: -0.04, colour: '2e3033', glass: '2a2d30', frame: 0.08, panel: 2.6, panelColour: '33363a' });
  k.mat('pleister');
  k.block(L, 10.0, 0, R, 10.3, WALL + 0.06, C.trim);
  k.ledge(L - 0.03, R + 0.03, 10.3, prof([[0.12, 0.06], [0.28, 0.16]]), C.trim);
  k.ledge(L, R, 3.3, prof([[0.06, 0.05], [0.1, 0.1]]), C.trim);
  roofBack(L, R, 10.46, 11.4, 2.0, '2a2d32', { uit: 0.3 });
}

// ── Poelestraat 50, 50a, 52 (BAG 0014100010944425, gemeentelijk monument): oranjerode baksteen, vijf assen met witte
//    schuiframen, witte fries en kroonlijst met klossen (loopt door in die van 54), schilddak met donkere pannen en twee
//    kleine dakkapellen. Witte gepleisterde pui met fries en opschrift (We Love Hair, OSM). Maten: Commons 'Poelebrug naar
//    Poelestraat.jpg' (Hardscarf 2021, schuin van oost); pose opgelost uit zeven vensterhoeken van 54 (maten van de
//    frontale foto van 54) en de bovenkant van het metselwerk van 50/52 (uitkomst 7,05 m), restfout 3,4 px.
//    Indeling van de pui uit RCE 20094248 (1969, frontaal): pijlers aan de uiteinden en rond de middeningang.
//    Het gat 50/52|54 (0,8 m in de BAG) zit in deze knoop: op de foto van 54 loopt de baksteen van 52 tot de regenpijp. ──
{
  k.node('p50-voor');
  const W = g50.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const RX = R + 0.8; // tot de regenpijp van 54
  const C = { brick: '9a4a33', strek: '86402c', trim: 'f1efe8', frame: 'f4f3ee', glass: '2b3236', roof: '272a30', pui: 'ece9e2', text: 'b8232b' };
  const AX = [1.55, 3.82, 5.95, 8.24, 10.45].map(s), WW = 1.35, F1 = [4.2, 6.45], BT = 7.05;
  k.mat('baksteen').slab(rect(L, 3.7, RX, BT), 0, WALL, C.brick, { holes: AX.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1])) });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, rail: 5.4, frame: 0.09 });
    k.mat('baksteen').block(x - WW / 2 - 0.08, F1[1], 0, x + WW / 2 + 0.08, F1[1] + 0.22, WALL + 0.015, C.strek);
    k.mat('natuursteen').block(x - WW / 2 - 0.04, F1[0] - 0.07, 0, x + WW / 2 + 0.04, F1[0], WALL + 0.07, 'd2cdc3');
  }
  k.mat('schrijnwerk');
  modillionCornice(L, RX, BT, 7.35, 7.8, C.trim);
  roofBack(L, RX, 7.8, 12.2, 5.0, C.roof, { inset: 2.0, uit: 0.45 });
  for (const x of [AX[1], AX[3]]) {
    k.mat('pleister').block(x - 0.4, 8.5, -1.25, x + 0.4, 9.35, -0.95, C.trim);
    k.pane(x, 8.6, 9.25, 0.55, { z: -0.93, colour: C.frame, glass: C.glass, frame: 0.06 });
    k.mat('dak').add([[x - 0.5, 9.35, -0.85], [x + 0.5, 9.35, -0.85], [x + 0.5, 9.6, -2.0], [x - 0.5, 9.6, -2.0]], [[0, 1, 2, 3]], C.roof);
  }
  // witte pui: fries 2,6–3,7 m met opschrift, pijlers, etalages en middeningang
  k.mat('pleister');
  k.block(L, 2.6, 0, RX, 3.7, WALL + 0.12, C.pui);
  k.ledge(L - 0.03, RX + 0.03, 3.7, prof([[0.14, 0.05], [0.18, 0.1]]), C.pui);
  for (const [a, b] of [[0, 0.35], [4.95, 5.3], [6.35, 6.7], [W - 0.3, W + 0.8]]) k.block(s(a), 0, 0, s(b), 2.6, WALL + 0.1, C.pui);
  merkBord(k, 'We Love Hair', { x: s(3.0), y: 2.82, z: WALL + 0.12, w: 2.6, h: 0.42, tekst: 'WE LOVE HAIR', bord: false, fg: C.text, font: 'archivo', depth: 0.015 });
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.35, 4.95], [6.7, W - 0.3]]) {
    k.block(s(a), 0.05, 0, s(b), 0.45, WALL + 0.02, '9fa1a3');
    k.pane((s(a) + s(b)) / 2, 0.45, 2.55, s(b) - s(a), { z: WALL - 0.03, colour: '3a3c3f', glass: '30363a', frame: 0.06 });
  }
  k.pane(s(5.825), 0.05, 2.55, 1.05, { z: -0.04, colour: '3a3c3f', glass: '262a2d', frame: 0.07, panel: 0.3, panelColour: '3a3c3f' });
  plint(L, RX, '4a4c4f');
}

// ── Poelestraat 54 (BAG 0014100010934619, rijksmonument 18667): woonhuis met verdieping onder een zadeldak met
//    voorschild en een dakkapel met schoorsteen. Paarsbruine baksteen, omlijste ingang met rondgesloten bovenlicht en
//    kroonlijstje, drie T-vensters op de verdieping en twee op de begane grond onder getoogde strekken, witte fries en
//    kroonlijst met klossen, bruine regenpijpen aan beide kanten. Maten: Commons '20110529 Poelestraat 54 Groningen
//    NL.jpg' (Wutsje 2011, frontaal, perspectiefgecorrigeerd): 87,7 px/m (600 px breed), grond y = 925 px; controle met
//    'Groningen Poelestraat 54.jpg' (CWKramer 2010). ──
const g54 = gevel('0014100010934619', [375.5, 94.5], [381.2, 93.2]);
{
  k.node('p54-voor');
  const W = g54.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5c4038', plint: '45352f', strek: '503830', trim: 'eeede8', frame: 'f2f1ec', glass: '262c30', roof: '2e333b', door: '1c2420', pipe: '5a3a2c', stone: 'b8b4ab' };
  const DX = 1.335, DW = 0.93, DY = 2.5, ARC = 3.2; // deur s 0,87–1,80; bovenlicht tot 3,7 m
  const GF = [1.08, 3.7], F1 = [4.54, 6.75], BT = 7.24;
  const gw = [2.9, 4.52].map(s), uw = [1.27, 2.9, 4.52].map(s), WW = 1.36;
  const doorHole = [[s(DX) - DW / 2, 0.2], [s(DX) + DW / 2, 0.2], [s(DX) + DW / 2, ARC], ...k.roundTop(s(DX), ARC, DW, { n: 10 }).slice(1, -1).reverse(), [s(DX) - DW / 2, ARC]];
  const holes = [doorHole, ...gw.map((x) => rect(x - WW / 2, GF[0], x + WW / 2, GF[1])), ...uw.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1]))];
  k.mat('baksteen').slab(rect(L, 0, R, BT), 0, WALL, C.brick, { holes });
  k.block(L, 0, 0, s(0.57), 0.5, WALL + 0.02, C.plint);
  k.block(s(2.06), 0, 0, R, 0.5, WALL + 0.02, C.plint);
  for (const x of gw) {
    k.pane(x, GF[0], GF[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 2.7, top: { cols: 2, rows: 1 }, frame: 0.1, bar: 0.05 });
    k.mat('baksteen').arch(x, GF[1], WW + 0.1, 0.08, 0.2, 0, WALL + 0.015, C.strek, { n: 6 });
    k.mat('natuursteen').block(x - WW / 2 - 0.04, GF[0] - 0.08, 0, x + WW / 2 + 0.04, GF[0], WALL + 0.07, C.stone);
  }
  for (const x of uw) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.1, bar: 0.04 });
    k.mat('baksteen').arch(x, F1[1], WW + 0.1, 0.1, 0.24, 0, WALL + 0.015, C.strek, { n: 6 });
    k.mat('natuursteen').block(x - WW / 2 - 0.04, F1[0] - 0.08, 0, x + WW / 2 + 0.04, F1[0], WALL + 0.07, C.stone);
  }
  // ingang: deur met paneel, halfrond bovenlicht met roeden, gepleisterde omlijsting met kroonlijstje, stoep
  k.pane(s(DX), 0.2, DY, DW, { z: 0.02, colour: C.door, glass: C.door, frame: 0.07, panel: DY, panelColour: C.door });
  k.mat('schrijnwerk').block(s(DX) - DW / 2, DY, 0.0, s(DX) + DW / 2, DY + 0.12, WALL - 0.02, C.trim);
  k.mat('glas').slab([[s(DX) - DW / 2, DY + 0.12], [s(DX) + DW / 2, DY + 0.12], [s(DX) + DW / 2, ARC], ...k.roundTop(s(DX), ARC, DW, { n: 10 }).slice(1, -1).reverse(), [s(DX) - DW / 2, ARC]], 0.0, 0.01, '30363a', { sides: false });
  k.mat('ijzer');
  for (const a of [-0.25, 0, 0.25]) k.block(s(DX) + a - 0.012, DY + 0.12, 0.01, s(DX) + a + 0.012, ARC + 0.3, 0.03, '1c1d1e');
  k.mat('pleister');
  for (const [a, b] of [[0.57, 0.87], [1.8, 2.06]]) k.block(s(a), 0.2, 0, s(b), ARC, WALL + 0.08, C.trim);
  k.arch(s(DX), ARC, DW, DW / 2, 0.3, 0, WALL + 0.08, C.trim, { n: 10 });
  k.block(s(0.57), ARC + DW / 2 + 0.3 - 0.05, 0, s(2.06), 4.16, WALL + 0.08, C.trim);
  k.block(s(0.3), 4.16, 0, s(2.26), 4.33, WALL + 0.2, C.trim);
  k.ledge(s(0.3), s(2.26), 4.33, prof([[0.08, 0.04], [0.04, 0.06]]), C.trim);
  k.box(s(DX), ARC + DW / 2 + 0.12, WALL + 0.11, 0.2, 0.26, 0.05, C.trim);
  k.mat('natuursteen').block(s(0.3), 0, 0, s(2.06), 0.2, WALL + 0.35, '6f6d69');
  // fries en kroonlijst met klossen, regenpijpen
  k.mat('schrijnwerk');
  modillionCornice(L, R + 0.35, BT, 7.7, 8.44, C.trim);
  k.mat('schrijnwerk');
  k.block(L, 0, WALL, L + 0.15, BT, WALL + 0.08, C.pipe);
  k.block(R - 0.18, 0, WALL, R, BT, WALL + 0.08, C.pipe);
  // zadeldak met voorschild, dakkapel met schoorsteen (s 2,23–3,68)
  roofBack(L, R + 0.35, 8.44, 12.3, 4.0, C.roof, { inset: 1.6, uit: 0.45 });
  const dx0 = s(2.23), dx1 = s(3.68), dm = (dx0 + dx1) / 2;
  k.mat('schrijnwerk');
  k.block(dx0, 8.3, -0.6, dx1, 9.55, 0.3, C.trim);
  k.block(dx0 - 0.08, 9.55, -0.65, dx1 + 0.08, 9.7, 0.4, C.trim);
  k.pane(dm, 8.5, 9.3, 0.96, { z: 0.32, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
  k.mat('dak').add([[dx0 - 0.08, 9.7, 0.4], [dx1 + 0.08, 9.7, 0.4], [dx1 + 0.08, 9.75, -0.65], [dx0 - 0.08, 9.75, -0.65]], [[0, 1, 2, 3]], '2a2b2d');
  k.mat('baksteen').block(s(2.6), 9.75, -0.35, s(3.28), 10.45, 0.15, '6a4436');
  k.mat('dak').block(s(2.55), 10.45, -0.4, s(3.33), 10.52, 0.2, '2a2b2d');
}

save('poelestraat-5', k, [
  { knoop: 'p45-voor', bag: '0014100010923270', gevel: g45 },
  { knoop: 'p45-poort', bag: '0014100010917974', gevel: gP45 },
  { knoop: 'p47-voor', bag: '0014100010917974', gevel: g47 },
  { knoop: 'p47-strook', bag: '0014100010917974', gevel: gP47 },
  { knoop: 'p49-voor', bag: '0014100010913564', gevel: g49 },
  { knoop: 'p48-voor', bag: '0014100010934620', gevel: g48 },
  { knoop: 'p48-poort', bag: '0014100010934620', gevel: gP48 },
  { knoop: 'p50-voor', bag: '0014100010944425', gevel: g50 },
  { knoop: 'p54-voor', bag: '0014100010934619', gevel: g54 },
], { bron: 'docs/panden/poelestraat-5.md', append: true });
for (const [n, g] of Object.entries({ g45, gP45, g47, gP47, g49, g48, gP48, g50, g54 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
