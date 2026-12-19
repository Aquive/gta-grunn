// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oosterstraat, plak 1 (zuidelijk stuk, tussen Kleine Peperstraat/Carolieweg en de Burchtstraat). Westwand (oneven):
// 57 (roodbruine baksteen met stuclijsten, risaliet, syenieten pui 1937), 59 (witte Art Nouveau-stucgevel 1909, brede
// etalagepui), 61 (baksteen met bordeaux zonneschermen), 65 (crèmewitte pleistergevel, Pacific Aussie Pub). Oostwand
// (wederopbouw 1956–59): 56 (grijs-beige blok, Happy Italy) en 58-110 (Jumbo, balkons met lichtgroene platen).
// Projectregel (2026-12): echte zaaknamen zoals op de foto (of OSM als die recenter is), in huiskleur; logo's als eenvoudige vorm.
// Bakken: node scripts/bake/oosterstraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/oosterstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat, y = hoogte.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, merkVerticaal, letters } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

// ════════════════════════════ westwand (oneven nummers) ════════════════════════════

// ── Oosterstraat 57 (BAG 0014100010941758, rijksmonument 486014): winkelwoonhuis c. 1885, eclectisch; vier traveeën in
//    roodbruine baksteen met witte stuclijsten, de twee middentraveeën risaleren en hebben stuc pilasters op consoles, een
//    cordonlijst scheidt de verdiepingen, kroonlijst met acanthusfries. Pui 1937: gepolijst syeniet (zwart) met bronzen
//    omlijstingen. Maten: Mapillary 174874261250238 / 3950543568354569 (2020, pose bijgesteld), traveeën en hoogtes uit de
//    beelden geschat (rooilijn 9,6 m; BAG-nok 11,1 m). Op de beelden: Broodje Bewust (2020); OSM 2026: Brownies&downieS. ──
const g57 = gevel('0014100010941758', [258.3, 321.2], [263.9, 329.0]);
{
  k.node('o57-voor');
  const W = g57.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '7a4034', stuc: 'cfcabf', frame: 'b8933a', glass: '2b3237', roof: '3b3c3e', syen: '24282a', syenL: '33383a', timber: '6a5238', tim2: '4a3a28' };
  const PUI = 5.3, F1 = [5.8, 8.6], F2 = [9.6, 11.9], CB = 12.3, TOP = 13.9; // gemeten op Mapillary (ronde 3)
  const AX = [1.25, 3.55, 6.05, 8.4], WW = [1.25, 1.05, 1.05, 1.0];
  const rs0 = 2.4, rs1 = 7.2; // risaliet: bay 2 en 3
  const hole = (i, F) => rect(s(AX[i]) - WW[i] / 2, F[0], s(AX[i]) + WW[i] / 2, F[1]);
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.flatMap((_, i) => [hole(i, F1), hole(i, F2)]) });
  k.mat('baksteen').slab(rect(s(rs0), PUI, s(rs1), CB), WALL, WALL + 0.1, C.brick, { holes: [1, 2].flatMap((i) => [hole(i, F1), hole(i, F2)]) });
  AX.forEach((x, i) => {
    const zf = i === 1 || i === 2 ? WALL + 0.1 : WALL;
    k.pane(s(x), F1[0], F1[1], WW[i], { z: 0.02, colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.55, frame: 0.08 });
    k.pane(s(x), F2[0], F2[1], WW[i] - 0.05, { z: 0.02, colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - 0.4, frame: 0.08 });
    // stuc omlijsting: stijlen, hoofdlijst met kuif (op twee middelste assen) en waterlijst
    k.mat('pleister');
    for (const [F, w] of [[F1, WW[i]], [F2, WW[i] - 0.05]]) {
      for (const sx of [-1, 1]) k.block(s(x) + sx * (w / 2 + 0.14) - 0.13, F[0] - 0.05, 0, s(x) + sx * (w / 2 + 0.14) + 0.13, F[1] + 0.14, zf + 0.07, C.stuc);
      k.block(s(x) - w / 2 - 0.3, F[1], 0, s(x) + w / 2 + 0.3, F[1] + 0.26, zf + 0.09, C.stuc);
      k.block(s(x) - w / 2 - 0.26, F[0] - 0.14, 0, s(x) + w / 2 + 0.26, F[0], zf + 0.08, C.stuc);
      if (i === 1 || i === 2) k.add([[s(x) - w / 2 - 0.12, F[1] + 0.2, zf + 0.06], [s(x) + w / 2 + 0.12, F[1] + 0.2, zf + 0.06], [s(x), F[1] + 0.52, zf + 0.08]], [[0, 1, 2]], C.stuc);
    }
  });
  // cordonlijst boven de eerste verdieping, waterlijst boven de pui, stuc pilasters op consoles in het risaliet
  k.mat('pleister');
  k.block(L, 7.38, 0, R, 7.58, WALL + 0.07, C.stuc);
  k.block(s(rs0), 7.38, WALL, s(rs1), 7.58, WALL + 0.17, C.stuc);
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.1, 0.07], [0.2, 0.1]]), C.stuc);
  for (const x of [rs0 + 0.12, (rs0 + rs1) / 2, rs1 - 0.12]) {
    k.block(s(x) - 0.14, 7.6, WALL + 0.02, s(x) + 0.14, 9.75, WALL + 0.2, C.stuc);
    k.block(s(x) - 0.19, 7.38, WALL, s(x) + 0.19, 7.62, WALL + 0.24, C.stuc);
  }
  // kroonlijst: fries met acanthus (reliëfblokjes) boven het risaliet, tandlijst, geprofileerde bakgoot
  k.block(L, CB - 0.3, 0, R, CB, WALL + 0.06, C.stuc);
  for (let x = rs0 + 0.12; x < rs1 - 0.1; x += 0.3) k.block(s(x) - 0.06, CB - 0.26, WALL + 0.1, s(x) + 0.06, CB - 0.06, WALL + 0.17, 'c4bdae');
  k.ledge(L - 0.05, R + 0.05, CB, prof([[0.12, 0.08], [0.26, 0.1], [0.4, 0.12], [0.48, 0.14]]), C.stuc);
  // afgeknot schilddak (Lucas IJsbrandpan, donker): steil onderschild, plat boven
  k.mat('dak').add([[L, CB + 0.44, WALL + 0.48], [R, CB + 0.44, WALL + 0.48], [R - 0.3, TOP, WALL - 0.9], [L + 0.3, TOP, WALL - 0.9], [L, CB + 0.44, -3.5], [R, CB + 0.44, -3.5]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2], [3, 2, 5, 4]], C.roof);
  // pui 1937: syenieten (zwarte) frieslijst, penanten, houten pui met glas; plint
  k.mat('natuursteen');
  k.block(L, 3.9, 0, R, PUI, WALL + 0.17, C.syen);
  k.block(L, 0, 0, s(0.5), 3.9, WALL + 0.12, C.syen);
  k.block(R - 0.5, 0, 0, R, 3.9, WALL + 0.12, C.syen);
  k.block(L + 0.5, 0, 0, R - 0.5, 0.45, WALL + 0.06, C.syenL);
  k.mat('schrijnwerk');
  k.pane(s(1.55), 0.45, 3.85, 1.7, { z: WALL - 0.02, colour: C.tim2, glass: '3c3a36', frame: 0.07, cols: 1, transom: 3.1 });
  k.pane(s(5.2), 0.45, 3.85, 5.2, { z: WALL - 0.02, colour: C.timber, glass: '4a423a', frame: 0.08, cols: 4, transom: 3.3 });
  k.block(s(2.45), 0.45, 0, s(2.6), 3.85, WALL + 0.1, C.timber); // houten stijl
  // bord links (wit): in 2020 Broodje Bewust, OSM 2026 Brownies&downieS (huisstijl geschat: donkerbruin, crème letters)
  merkBord(k, 'Brownies&downieS', { x: s(1.35), y: 4.4, z: WALL + 0.17, w: 2.0, h: 0.5, tekst: 'Brownies & downieS', bord: true, bg: '3b2418', fg: 'f3e6cf', font: 'varela', depth: 0.02 });
}

// ── Oosterstraat 59, 59a (BAG 0014100010951591, rijksmonument 486023): hoedenwinkel 1909 (Van Elmpt), Art Nouveau, gestuct
//    en wit, drie traveeën onder een plat dak met bolvormige hoekpenanten, rechtgesloten vensters met kleurig loodglas in
//    de bovenlichten. Pui: houten pui over de volle breedte met rechts een diepe portiek (blauwe tegels, ingang
//    bovenwoning), hardstenen plint en penanten. Maten: Mapillary 3950543568354569 (2020: TE HUUR, leeg), 7 m rooilijn.
//    OSM 2026: Slijterij Groningen (huisstijl geschat). ──
const g59 = gevel('0014100010951591', [263.7, 329.1], [267.6, 334.9]);
{
  k.node('o59-voor');
  const W = g59.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'ebe8df', stuc: 'f4f2eb', frame: 'f2f0ea', glass: '2f363a', lead: '7d9a5c', stone: '9d9a93', tile: '1f3f7c', tile2: '3d7fa0', fascia: 'f0eee8' };
  const PUI = 4.1, F1 = [4.75, 7.35], F2 = [8.25, 10.5], CB = 11.55, AX = [1.3, 3.5, 5.7], WW = 1.3;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.flatMap((x) => [rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]), rect(s(x) - WW / 2, F2[0], s(x) + WW / 2, F2[1])]) });
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 1, transom: F1[1] - 0.7, frame: 0.08, top: { cols: 4, rows: 1 } });
    k.pane(s(x), F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 1, transom: F2[1] - 0.6, frame: 0.08, top: { cols: 4, rows: 1 } });
    k.mat('pleister');
    for (const F of [F1, F2]) {
      k.block(s(x) - WW / 2 - 0.12, F[0] - 0.1, 0, s(x) + WW / 2 + 0.12, F[0], WALL + 0.07, C.stuc);
      k.block(s(x) - WW / 2 - 0.1, F[1], 0, s(x) + WW / 2 + 0.1, F[1] + 0.14, WALL + 0.06, C.stuc);
    }
  }
  // geometrisch stucwerk: penanten aan de uiteinden en rond de (iets verhoogde) middentravee, cordonlijst
  k.mat('pleister');
  for (const [a, b] of [[0, 0.4], [W - 0.4, W], [2.35, 2.5], [4.5, 4.65]]) k.block(s(a), PUI, 0, s(b), CB, WALL + 0.07, C.stuc);
  k.block(L, 7.6, 0, R, 7.82, WALL + 0.06, C.stuc);
  k.ledge(L - 0.03, R + 0.03, CB, prof([[0.1, 0.1], [0.2, 0.14], [0.3, 0.1]]), C.stuc);
  for (const x of [0.2, W - 0.2]) k.turned(s(x), CB + 0.24, WALL * 0.5, [[0, 0.17], [0.16, 0.24], [0.32, 0.2], [0.52, 0.0]], C.stuc, { n: 10 });
  // pui: lichtgrijze entablementbalk, houten pui met glas, rechts een portiek met blauw betegelde lambrizering
  k.mat('schrijnwerk').block(L, 3.55, 0, R, PUI, WALL + 0.22, C.fascia);
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.1, 0.06], [0.28, 0.12]]), C.stuc);
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.1, C.stone);
  k.block(s(5.05), 0.45, 0, R, 3.55, WALL + 0.14, C.stone); // penant van de portiek
  k.mat('schrijnwerk');
  k.pane(s(2.5), 0.45, 3.5, 4.6, { z: WALL - 0.02, colour: 'f4f2ec', glass: '525a5c', frame: 0.09, cols: 2, transom: 2.8 });
  k.pane(s(5.95), 0.05, 3.5, 1.1, { z: WALL - 0.05, colour: 'e9e6dc', glass: '444c4e', frame: 0.07, panel: 1.0, panelColour: 'e9e6dc', transom: 2.8 });
  k.mat('pleister').block(s(5.2), 0.45, WALL - 0.04, R - 0.1, 1.55, WALL + 0.03, C.tile); // tegels
  k.block(s(5.2), 1.45, WALL - 0.04, R - 0.1, 1.55, WALL + 0.045, C.tile2);
  // TE HUUR-bord (2020) laten we weg; winkelbord: Slijterij Groningen (OSM 2026)
  merkBord(k, 'Slijterij Groningen', { x: s(2.5), y: 3.62, z: WALL + 0.22, w: 4.2, h: 0.4, tekst: 'Slijterij Groningen', bord: false, fg: '2a2d30', font: 'playfair', depth: 0.02 });
}

// ── Oosterstraat 61 (BAG 0014100010934692, gemeentelijk monument): smal pand van rode baksteen, twee bouwlagen onder een
//    lijst, witte vensteromlijstingen en donkergroene kozijnen. Pui: Kaashandel van der Leij (2020) met bordeauxrode
//    zonneschermen, houten pui; verticaal bord KAAS en bord "leij" op de rooilijn (2020). De 2,2 m ernaast (BAG-versprong) is
//    een bakstenen strook met deur. Maten: Mapillary 240990064461870 / 321864619296279 (2020) en 3950543568354569. ──
const g61 = gevel('0014100010934692', [267.6, 334.9], [270.5, 339.1]);
const g61s = gevel('0014100010934692', [270.9, 338.9], [272.2, 340.7]);
{
  k.node('o61-voor');
  const W = g61.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '8f5340', trim: 'ece8dc', frame: '2f4a3a', glass: '2b3236', awn: '7c1f31', timber: '5a4430', roof: '4a3b36' };
  const PUI = 3.55, F1 = [4.2, 6.5], CB = 7.2, AX = [1.3, 3.75], WW = 1.0;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.map((x) => rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1])) });
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.5, frame: 0.07 });
    k.mat('natuursteen');
    k.block(s(x) - WW / 2 - 0.1, F1[0] - 0.1, 0, s(x) + WW / 2 + 0.1, F1[0], WALL + 0.07, C.trim);
    k.block(s(x) - WW / 2 - 0.1, F1[1], 0, s(x) + WW / 2 + 0.1, F1[1] + 0.16, WALL + 0.06, C.trim);
    for (const sx of [-1, 1]) k.block(s(x) + sx * (WW / 2 + 0.07) - 0.07, F1[0], 0, s(x) + sx * (WW / 2 + 0.07) + 0.07, F1[1], WALL + 0.06, C.trim);
  }
  k.mat('natuursteen').ledge(L - 0.03, R + 0.03, CB, prof([[0.1, 0.08], [0.24, 0.12], [0.34, 0.12]]), C.trim);
  k.ledge(L - 0.02, R + 0.02, PUI - 0.02, prof([[0.1, 0.07], [0.18, 0.14]]), C.trim);
  k.mat('dak').add([[L, CB + 0.32, WALL + 0.34], [R, CB + 0.32, WALL + 0.34], [R, 8.0, WALL - 1.0], [L, 8.0, WALL - 1.0], [L, CB + 0.32, -3.0], [R, CB + 0.32, -3.0]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.roof);
  // pui: houten, glas, deur rechts; bordeaux zonnescherm met opschrift
  k.mat('schrijnwerk');
  k.block(L, 0, 0, R, 0.4, WALL + 0.06, C.timber);
  k.pane(s(1.7), 0.4, 3.2, 2.9, { z: WALL - 0.02, colour: C.timber, glass: '4c463e', frame: 0.07, cols: 2, transom: 2.6 });
  k.pane(s(4.0), 0.05, 3.2, 1.0, { z: WALL - 0.04, colour: C.timber, glass: '3c372f', frame: 0.07, panel: 0.9, panelColour: C.timber });
  const A = [[L - 0.05, 3.5, WALL + 0.12], [R + 0.05, 3.5, WALL + 0.12], [R + 0.05, 2.75, WALL + 1.35], [L - 0.05, 2.75, WALL + 1.35]];
  k.add(A, [[0, 1, 2, 3], [3, 2, 1, 0]], C.awn);
  k.block(L - 0.05, 2.5, WALL + 1.3, R + 0.05, 2.76, WALL + 1.38, C.awn);
  merkBord(k, 'Kaashandel van der Leij', { x: 0, y: 2.55, z: WALL + 1.38, w: 3.6, h: 0.2, tekst: 'Kaashandel van der Leij', bord: false, fg: 'f1e6d8', font: 'archivo', depth: 0.008 });
  // verticaal bord KAAS (wit, rode letters) en bord leij op de rooilijn, links van de pui (2020)
  merkVerticaal(k, 'KAAS', { x: s(-0.15), y: 3.65, z: WALL + 0.1, w: 0.4, h: 1.7, tekst: 'KAAS', fg: 'c4262e', bg: 'f1efe8', font: 'archivoBlack' });
  merkBord(k, 'leij', { x: s(-0.15), y: 3.2, z: WALL + 0.1, w: 0.5, h: 0.22, tekst: 'leij', bord: true, bg: 'f1efe8', fg: 'c4262e', font: 'varela', depth: 0.01 });
  // schermen en bord: de strook ernaast
  k.node('o61-strook');
  const W2 = g61s.breedte, L2 = -W2 / 2, R2 = W2 / 2;
  k.mat('baksteen').slab(rect(L2, 0, R2, CB), 0, WALL, C.brick, { holes: [rect(-0.45, 0.05, 0.45, 2.3)] });
  k.mat('schrijnwerk').pane(0, 0.05, 2.3, 0.9, { z: WALL - 0.04, colour: '3a332c', glass: '2b2a28', frame: 0.07, panel: 1.0, panelColour: '3a332c' });
  k.mat('natuursteen').ledge(L2 - 0.03, R2 + 0.03, CB, prof([[0.1, 0.08], [0.24, 0.12], [0.34, 0.12]]), C.trim);
  k.mat('dak').add([[L2, CB + 0.32, WALL + 0.34], [R2, CB + 0.32, WALL + 0.34], [R2, 8.0, WALL - 1.0], [L2, 8.0, WALL - 1.0], [L2, CB + 0.32, -3.0], [R2, CB + 0.32, -3.0]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.roof);
}

// ── Oosterstraat 65, 65a-c (BAG 0014100010927710, gemeentelijk monument): crèmewitte pleistergevel, drie traveeën, drie
//    bouwlagen; eerste verdieping met segmentbogen, tweede lager en kleiner. Pui: crème-okergeel houten pui met pilasters,
//    zwarte plint met bordes en trap links, donkergroene deur; fries "Pacific Aussie Pub & BBQ Restaurant" (donkergroen) en
//    Grolsch-uithangbord (2020; OSM 2026: Bar Pacific). Maten: Mapillary 321864619296279 (2020, schuin), 240990064461870;
//    BAG-rooilijn 7,4 m. ──
const g65 = gevel('0014100010927710', [272.1, 341.4], [276.4, 347.4]);
{
  k.node('o65-voor');
  const W = g65.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'ece6d3', trim: 'f4f0e3', frame: '23342b', glass: '2b3236', pui: 'e3d7a6', pil: 'efe6c3', plint: '2a2b2c', door: '233b2e', fascia: 'ebe3c4', txt: '24442f' };
  const PUI = 3.9, F1 = [4.6, 7.1], F2 = [7.95, 9.9], CB = 10.9, AX = [1.3, 3.7, 6.1], WW = 1.15;
  const arcRise = 0.3;
  const top1 = F1[1] - arcRise;
  const h1 = (x) => [...k.roundTop(s(x), top1, WW, { n: 8, rise: arcRise }), [s(x) + WW / 2, F1[0]], [s(x) - WW / 2, F1[0]]];
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.flatMap((x) => [h1(x), rect(s(x) - WW / 2 + 0.05, F2[0], s(x) + WW / 2 - 0.05, F2[1])]) });
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.8, frame: 0.07, arched: arcRise });
    k.pane(s(x), F2[0], F2[1], WW - 0.1, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - 0.5, frame: 0.07 });
    k.mat('pleister');
    k.arch(s(x), top1, WW + 0.1, arcRise, 0.14, 0, WALL + 0.06, C.trim);
    for (const sx of [-1, 1]) k.block(s(x) + sx * (WW / 2 + 0.06) - 0.07, F1[0], 0, s(x) + sx * (WW / 2 + 0.06) + 0.07, top1, WALL + 0.06, C.trim);
    k.block(s(x) - WW / 2 - 0.12, F1[0] - 0.1, 0, s(x) + WW / 2 + 0.12, F1[0], WALL + 0.07, C.trim);
    k.block(s(x) - WW / 2 - 0.05, F2[0] - 0.09, 0, s(x) + WW / 2 + 0.05, F2[0], WALL + 0.06, C.trim);
    k.block(s(x) - WW / 2 - 0.02, F2[1], 0, s(x) + WW / 2 + 0.02, F2[1] + 0.12, WALL + 0.05, C.trim);
  }
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.08], [0.22, 0.12], [0.34, 0.14]]), C.trim);
  // pui: crème pilasters en fries, zwarte plint, deur links, drie etalageruiten
  k.mat('pleister');
  k.block(L, 3.2, 0, R, PUI, WALL + 0.16, C.fascia);
  for (const x of [0.0, 2.15, 4.65, W - 0.4]) k.block(s(x), 0.9, 0, s(x + 0.4), 3.2, WALL + 0.12, C.pil);
  k.mat('natuursteen').block(L, 0, 0, R, 0.9, WALL + 0.12, C.plint);
  k.mat('schrijnwerk');
  k.pane(s(1.2), 0.95, 3.15, 0.8, { z: WALL - 0.04, colour: C.door, glass: '27332c', frame: 0.07, panel: 1.1, panelColour: C.door, transom: 2.55 });
  k.pane(s(3.4), 0.95, 3.15, 1.8, { z: WALL - 0.02, colour: C.frame, glass: '27332c', frame: 0.07, cols: 2, transom: 2.55 });
  k.pane(s(5.55), 0.95, 3.15, 1.6, { z: WALL - 0.02, colour: C.frame, glass: '27332c', frame: 0.07, cols: 2, transom: 2.55 });
  k.pane(s(6.95), 0.95, 3.15, 0.7, { z: WALL - 0.02, colour: C.frame, glass: '1c2220', frame: 0.07, cols: 1 });
  // trap met bordes links (zwart, drie treden) en ijzeren hekje
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(s(0.5), i * 0.3, WALL, s(2.0), (i + 1) * 0.3, WALL + 0.9 - i * 0.28, '2f3032');
  k.mat('ijzer').block(s(0.45), 0.3, WALL + 0.62, s(0.49), 1.25, WALL + 0.66, '1e1f20');
  merkBord(k, 'Pacific Aussie Pub', { x: s(3.75), y: 3.3, z: WALL + 0.16, w: 4.3, h: 0.34, tekst: 'Pacific Aussie Pub & BBQ Restaurant', bord: false, fg: C.txt, font: 'playfair', depth: 0.015 });
  // Grolsch-uithangbord (groen, wit): rond schild aan de muur
  merkUithang(k, 'Grolsch', { x: s(2.05), y: 2.55, z: WALL + 0.16, w: 0.55, h: 0.42, tekst: 'Grolsch', bg: '1f6a37', fg: 'f2efe2', font: 'archivoBlack', frac: 0.45 });
}

// ════════════════════════════ oostwand (wederopbouw) ════════════════════════════

/** Ribbongevel van de wederopbouwblokken: lichte pleistervlakken met pilasters en vensterbanden. `floors` = onderkanten. */
function blok(W, { base, floors, fh, bayW, wall, pil, spand, frame, glass, cornice, top, endBrick = 0.9, brick = 'a45c43', balcony = null }) {
  const L = -W / 2, R = W / 2, s = (v) => L + v;
  const n = Math.max(1, Math.round((W - 2 * endBrick) / bayW)), bw = (W - 2 * endBrick) / n;
  const holes = [];
  for (const y0 of floors) for (let i = 0; i < n; i++) holes.push(rect(s(endBrick + i * bw + 0.3), y0 + 0.85, s(endBrick + (i + 1) * bw - 0.3), y0 + fh - 0.5));
  k.mat('pleister').slab(rect(L, base, R, top), 0, WALL, wall, { holes });
  for (const y0 of floors) for (let i = 0; i < n; i++) {
    const x0 = endBrick + i * bw, cx = s(x0 + bw / 2), w = bw - 0.6;
    k.pane(cx, y0 + 0.85, y0 + fh - 0.5, w, { colour: frame, glass, cols: Math.max(2, Math.round(w / 1.15)), transom: y0 + fh - 1.15, frame: 0.06 });
    k.mat('pleister');
    k.block(cx - w / 2 - 0.05, y0 + 0.8, 0, cx + w / 2 + 0.05, y0 + 0.85, WALL + 0.08, 'f0eee6');
    k.block(s(x0 + 0.3), y0, WALL, s(x0 + bw - 0.3), y0 + 0.78, WALL + 0.03, spand);
  }
  k.mat('pleister');
  for (let i = 0; i <= n; i++) {
    const x = endBrick + i * bw;
    k.block(s(x) - 0.14, base, 0, s(x) + 0.14, top, WALL + 0.1, pil);
  }
  k.block(L, top - 0.5, 0, R, top, WALL + 0.12, cornice);
  k.ledge(L - 0.03, R + 0.03, top, prof([[0.12, 0.07], [0.3, 0.1]]), cornice);
  // bakstenen kopgevels (rode baksteen)
  k.mat('baksteen');
  k.block(L, base, 0, s(endBrick), top, WALL + 0.08, brick);
  k.block(R - endBrick, base, 0, R, top, WALL + 0.08, brick);
  return { L, R, s, n, bw, endBrick };
}

/** Balkon: vloerplaat, wit hek (ijzer) rondom en een lichtgroen paneel met ronde gaten (lage plaat) voor het midden. */
function balkon(cx, y0, w, d, green, wit) {
  k.mat('natuursteen').block(cx - w / 2, y0 - 0.14, WALL, cx + w / 2, y0, WALL + d, 'e6e4dc');
  k.mat('ijzer');
  k.block(cx - w / 2, y0 + 0.9, WALL + d - 0.04, cx + w / 2, y0 + 0.96, WALL + d, wit);
  for (const sx of [-1, 1]) k.block(cx + sx * (w / 2 - 0.02) - 0.02, y0 + 0.9, WALL, cx + sx * (w / 2 - 0.02) + 0.02, y0 + 0.96, WALL + d, wit);
  for (let x = -w / 2 + 0.2; x < w / 2; x += 0.3) k.block(cx + x - 0.012, y0, WALL + d - 0.03, cx + x + 0.012, y0 + 0.9, WALL + d - 0.01, wit);
  k.mat('schrijnwerk').block(cx - 0.55, y0 + 0.15, WALL + d - 0.06, cx + 0.55, y0 + 0.8, WALL + d - 0.02, green);
}

// ── Oosterstraat 56, 56a (BAG 0014100010923335): wederopbouwblok 1956, grijs-beige pleister met pilasters en verticale
//    vensters met witte kozijnen, vier verdiepingen, olijfgele daklijst, bakstenen kopgevels (links rood). Begane grond:
//    zwarte fries met Happy Italy (rode neonletters) / The Fast Italian, donkere pui; rechts een baksteen portaal.
//    Maten: Mapillary 908634866371895 / 3992158834212820 (2020, schuin), BAG 15,1 m; verdieping 2,65 m (BAG 14,8 m). ──
const g56 = gevel('0014100010923335', [268.6, 305.1], [278.1, 316.8]);
{
  k.node('o56-voor');
  const W = g56.breedte;
  const FH = 2.65, BASE = 4.1;
  const { L, R, s } = blok(W, { base: BASE, floors: [0, 1, 2, 3].map((i) => BASE + i * FH), fh: FH, bayW: 2.45, wall: 'cdc9b8', pil: 'a9a79d', spand: 'bcbaa8', frame: 'f1efe8', glass: '7f939c', cornice: 'cdc58c', top: 14.55, endBrick: 0.9 });
  // begane grond: zwarte fries, donkere pui met glas en bakstenen penanten; portaal rechts
  k.mat('schrijnwerk');
  k.block(L, 3.1, 0, R - 3.1, BASE, WALL + 0.18, '1c1d1f');
  k.block(L, 0, 0, R - 3.1, 0.4, WALL + 0.06, '2a2b2d');
  k.pane(s(3.3), 0.4, 3.05, 5.2, { z: WALL - 0.02, colour: '2a2b2d', glass: '3a3c3f', frame: 0.07, cols: 4, transom: 2.5 });
  k.pane(s(8.2), 0.4, 3.05, 4.2, { z: WALL - 0.02, colour: '2a2b2d', glass: '3a3c3f', frame: 0.07, cols: 3, transom: 2.5 });
  k.mat('baksteen');
  for (const [a, b] of [[0, 0.9], [W - 3.1, W - 3.0], [5.95, 6.15]]) k.block(s(a), 0, 0, s(b), 3.1, WALL + 0.1, 'a45c43');
  k.block(s(W - 3.1), 0, 0, R, BASE, WALL + 0.1, 'a1795f');
  k.mat('schrijnwerk').pane(s(W - 1.55), 0.05, 2.7, 1.1, { z: WALL + 0.02, colour: '2a2b2d', glass: '3a3c3f', frame: 0.07, panel: 1.0, panelColour: '2a2b2d' });
  merkBord(k, 'Happy Italy', { x: s(2.3), y: 3.2, z: WALL + 0.18, w: 3.0, h: 0.5, tekst: 'HAPPY ITALY', bord: false, fg: 'e0302f', font: 'archivoBlack', depth: 0.03 });
  merkBord(k, 'The Fast Italian', { x: s(7.5), y: 3.25, z: WALL + 0.18, w: 5.2, h: 0.45, tekst: 'THE FAST ITALIAN', bord: false, fg: 'f2f0ea', font: 'archivo', depth: 0.02 });
  k.mat('neon').block(L, 3.08, WALL + 0.18, R - 3.1, 3.13, WALL + 0.2, 'e0302f'); // rode neonlijn onder de fries
}

// ── Oosterstraat 58-110 (BAG 0014100010923274): Jumbo-blok 1959 (hoofdgevel 32,4 m + 8,9 m zuidoostelijk deel); drie
//    verdiepingen boven een betonnen fries met gele band, lichtgrijs pleister, vensterbanden en balkons met witte hekken en
//    lichtgroene (geel-groene) platen; begane grond met glas tussen grijze penanten, JUMBO-letters op gele band, links een
//    baksteen kopgevel met het gele Jumbo-uithangbord. Maten: Mapillary 908634866371895 / 3992158834212820 /
//    240990064461870 (2020, schuin), BAG 32,4 + 8,9 m; verdieping 3,2 m (BAG 14,9 m). ──
const g58 = gevel('0014100010923274', [280.2, 318.9], [300.4, 344.2]);
const g58e = gevel('0014100010923274', [302.5, 346.8], [308.3, 353.6]);
{
  const FH = 3.15, BASE = 4.7;
  const GREEN = 'd5dc86', WIT = 'f1efe8';
  const jumboVoet = (L, R, s, W, { logo = true } = {}) => {
    k.mat('schrijnwerk');
    k.block(L, 3.55, 0, R, BASE, WALL + 0.32, '8a8c8e'); // betonnen fries
    k.mat('neon').block(L + 1.8, 3.0, WALL + 0.02, R - 0.1, 3.5, WALL + 0.05, 'ffc20e');
    k.mat('schrijnwerk');
    k.block(L, 0, 0, R, 0.4, WALL + 0.06, '3a3b3c');
    const n = Math.max(1, Math.round((W - 1.8) / 4.4)), bw = (W - 1.8) / n;
    for (let i = 0; i < n; i++) {
      const x0 = 1.8 + i * bw;
      k.pane(s(x0 + bw / 2 - 0.1), 0.4, 3.5, bw - 0.5, { z: WALL - 0.02, colour: '4a4c4e', glass: '8f8a78', frame: 0.07, cols: 3, transom: 2.55 });
      k.mat('natuursteen').block(s(x0 + bw - 0.4), 0, 0, s(x0 + bw + 0.1), 3.35, WALL + 0.28, 'a0a2a3');
    }
    k.mat('natuursteen').block(L, 0, 0, s(1.8), 3.35, WALL + 0.12, 'a0a2a3');
    k.mat('baksteen').block(L, 0, 0, s(1.7), BASE, WALL + 0.14, 'a89a8c');
    if (logo) {
      merkBord(k, 'Jumbo', { x: s(W * 0.5), y: 3.02, z: WALL + 0.05, w: 3.4, h: 0.46, tekst: 'JUMBO', bord: false, fg: '1a1a1a', font: 'archivoBlack', depth: 0.02 });
      merkBord(k, 'Jumbo', { x: s(W * 0.2), y: 3.02, z: WALL + 0.05, w: 2.8, h: 0.46, tekst: 'JUMBO', bord: false, fg: '1a1a1a', font: 'archivoBlack', depth: 0.02 });
      merkUithang(k, 'Jumbo', { x: s(1.15), y: 2.6, z: WALL + 0.14, w: 0.9, h: 0.6, d: 0.1, uit: 0.1, tekst: 'JUMBO', bg: 'f9c500', fg: '1a1a1a', font: 'archivoBlack', frac: 0.5 });
    }
  };
  {
    k.node('o58-voor');
    const W = g58.breedte;
    const { L, R, s, n, bw, endBrick } = blok(W, { base: BASE, floors: [0, 1, 2].map((i) => BASE + i * FH), fh: FH, bayW: 3.95, wall: 'd2cfc3', pil: 'b9b8b0', spand: 'c8c6b8', frame: 'f1efe8', glass: '879aa3', cornice: 'cfc9a6', top: 14.55, endBrick: 1.8 });
    jumboVoet(L, R, s, W);
    // balkons: om en om op de verdiepingen (verspringend), op de bays met even/oneven volgorde
    [0, 1, 2].forEach((f) => { for (let i = (f + 1) % 2; i < n; i += 2) balkon(s(endBrick + i * bw + bw / 2), BASE + f * FH + 0.1, 2.0, 0.8, GREEN, WIT); });
  }
  {
    k.node('o58-eind');
    const W = g58e.breedte;
    const { L, R, s, n, bw, endBrick } = blok(W, { base: BASE, floors: [0, 1, 2].map((i) => BASE + i * FH), fh: FH, bayW: 3.0, wall: 'd2cfc3', pil: 'b9b8b0', spand: 'c8c6b8', frame: 'f1efe8', glass: '879aa3', cornice: 'cfc9a6', top: 14.55, endBrick: 0.9 });
    jumboVoet(L, R, s, W, { logo: false });
    [0, 1, 2].forEach((f) => { if (f % 2) balkon(s(endBrick + bw * 0.5), BASE + f * FH + 0.1, 2.0, 0.8, GREEN, WIT); });
  }
}

save('oosterstraat-1', k, [
  { knoop: 'o57-voor', bag: '0014100010941758', gevel: g57 },
  { knoop: 'o59-voor', bag: '0014100010951591', gevel: g59 },
  { knoop: 'o61-voor', bag: '0014100010934692', gevel: g61 },
  { knoop: 'o61-strook', bag: '0014100010934692', gevel: g61s },
  { knoop: 'o65-voor', bag: '0014100010927710', gevel: g65 },
  { knoop: 'o56-voor', bag: '0014100010923335', gevel: g56 },
  { knoop: 'o58-voor', bag: '0014100010923274', gevel: g58 },
  { knoop: 'o58-eind', bag: '0014100010923274', gevel: g58e },
], { bron: 'docs/panden/oosterstraat-1.md', append: true });
for (const [n, g] of Object.entries({ g57, g59, g61, g61s, g65, g56, g58, g58e })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
