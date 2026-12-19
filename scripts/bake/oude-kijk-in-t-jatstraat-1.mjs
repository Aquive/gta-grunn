// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Kijk in 't Jatstraat, plak 1 (noordelijk deel, tussen Noorderhaven en Visserstraat).
// Westwand: 64 (donkere baksteen, winkelpui met luifel, erker en brede dakkapel), 62 (donkere baksteen, blauwe pui,
// één groot kruisvenster, pannendak), 56 (eclectisch: rode baksteen met zandsteen speklagen en blokpilasters, twee hoge
// vensters met een siervaas ertussen, fries met consoles, zwarte pui met crème panelen) en 54 (roodbruine baksteen, vier
// assen op twee verdiepingen, grijs gepleisterde winkelpui, witte daklijst). Oostwand: 59 (donkere baksteen, groen
// geschilderde houten pui) en 57 (wit gepleisterde bovenbouw met drie assen en muurankers, granieten pui met rondbogen
// die doorloopt over het buurpand 0014100010913482 (plak 2)).
// Opschrift: Cosman (Kitchen) in het verlichte naamvak van 59 (OSM 2026; de foto van 2020 toont nog Rå), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/oude-kijk-in-t-jatstraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/oude-kijk-in-t-jatstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek), y = hoogte.
// Maten: Mapillary 2020-05-24 (CC BY-SA 4.0). Oostwand van een vrijwel frontale foto rechtstreeks geschaald op de
// BAG-breedte (59: 62,6 px/m, 57: 58,7 px/m op 1024 px); westwand: pose bijgesteld op hoek-correspondenties
// (fit.mjs, restfout 18 px) en kenmerken teruggeprojecteerd op het gevelvlak; 62/64 uit schuine beelden (geschat).
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Muuranker (smeedijzeren S/staaf) op de gevel. */
const anchor = (x, y, col = '1e1f20', h = 0.5) => k.mat('ijzer').block(x - 0.02, y - h / 2, WALL, x + 0.02, y + h / 2, WALL + 0.03, col);

// ════════════════════════════ westwand ════════════════════════════

// ── Oude Kijk in 't Jatstraat 54 (BAG 0014100010914009, ook Hoekstraat 2a): roodbruine baksteen, twee verdiepingen met
//    elk vier brede vensters (wit kozijn, bovenlicht en twee draairamen) met smalle penanten en muurankers; grijs
//    gepleisterde winkelpui (dekband 3,0–3,9 m, zijposten) om één grote etalage met limoengroene stijlen; witte daklijst
//    met verweerd opschrift (onleesbaar, niet overgenomen). Mapillary 328649718633957 (2020-05-24), pose bijgesteld
//    (dx −4,5 dz −1,8), teruggeprojecteerd: vensters 3,9–6,1 en 6,7–8,7 m, breedte ~1,2 m, penant ~0,2 m; etalage
//    0,2–3,0 m. 3D BAG: goot 10,5, nok 12,0. ──
const g54 = gevel('0014100010914009', [-345.7, -76.3], [-348.8, -82.9]);
{
  k.node('ok54-voor');
  const W = g54.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7c3a2e', frame: 'f3f2ee', glass: '2a3035', plaster: 'c9c6c0', green: '8fb23c', trim: 'eeede8', roof: '3a3a3c' };
  const WW = 1.2, PIER = 0.24, M = (W - 4 * WW - 3 * PIER) / 2;
  const AX = [0, 1, 2, 3].map((i) => s(M + WW / 2 + i * (WW + PIER)));
  const F1 = [3.95, 6.1], F2 = [6.7, 8.75], TOP = 10.5;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('baksteen').slab(rect(L, 3.9, R, 9.6), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.55, top: { cols: 1 }, frame: 0.1 });
    k.mat('natuursteen').block(x - WW / 2 - 0.03, y0 - 0.06, 0, x + WW / 2 + 0.03, y0, WALL + 0.05, 'd8d5ce');
  }
  for (let i = 0; i <= 4; i++) { const x = s(M - PIER / 2 + i * (WW + PIER)); anchor(x, 6.4); anchor(x, 9.1); }
  // witte daklijst (fries 9,6–10,25, lijst tot 10,5)
  k.mat('pleister');
  k.block(L, 9.6, 0, R, 10.25, WALL + 0.06, C.trim);
  k.ledge(L - 0.03, R + 0.03, 10.25, prof([[0.1, 0.06], [0.22, 0.15], [0.26, 0.25]]), C.trim);
  // pui: grijze pleisterband en zijposten, etalage met groene stijlen
  const P0 = 0.38, P1 = W - 0.3;
  k.mat('pleister');
  k.block(L, 3.0, 0, R, 3.9, WALL + 0.12, C.plaster);
  k.block(L, 0, 0, s(P0), 3.0, WALL + 0.12, C.plaster);
  k.block(s(P1), 0, 0, R, 3.0, WALL + 0.12, C.plaster);
  k.pane(s((P0 + P1) / 2), 0.12, 3.0, P1 - P0, { z: WALL - 0.02, colour: '3a3d3f', glass: '30363a', frame: 0.04 });
  k.mat('schrijnwerk');
  for (const f of [0.34, 0.68]) { const x = s(P0 + (P1 - P0) * f); k.block(x - 0.06, 0.12, WALL - 0.03, x + 0.06, 3.0, WALL + 0.03, C.green); }
  k.mat('natuursteen').block(L, 0, 0, R, 0.12, WALL + 0.14, '6b6a67');
}

// ── Oude Kijk in 't Jatstraat 56, 56a (BAG 0014100010907030): eclectische winkelwoning: rode baksteen met crème
//    zandstenen speklagen, blokpilasters langs de randen, twee hoge vensters met omlijsting en bovenlicht, ertussen een
//    aedicula met fronton en siervaas; fries met crème consoles en rode velden; overstekende kroonlijst. Zwarte pui met
//    crème borstweringen en twee crème bovenpanelen, deur links van het midden. Mapillary 328649718633957 en
//    143699287743424 (2020-05-24); teruggeprojecteerd: pui 0–3,7, vensters 4,0–6,3, fries tot 7,0, lijst 7,7–8,3 m
//    (3D BAG goot 8,4, nok 9,7). Vensters symmetrisch op de BAG-breedte gezet (schuin gezien: ±0,3 m). ──
const g56 = gevel('0014100010907030', [-348.8, -83.1], [-351.4, -88.5]);
{
  k.node('ok56-voor');
  const W = g56.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '84392f', sand: 'd8c48c', sandD: 'c4ae74', frame: 'f2efe6', glass: '262c30', black: '1d1f1f', panel: 'e6dcc0', corn: 'd2c9b0' };
  const AX = [1.5, W - 1.5].map(s), WW = 1.1, F = [4.05, 6.35], PUI = 3.7, FR = 6.95, CB = 7.7, TOP = 8.3;
  const top = (x) => [[x - WW / 2, F[0]], [x + WW / 2, F[0]], [x + WW / 2, F[1] - 0.2], ...k.roundTop(x, F[1] - 0.2, WW, { rise: 0.2, n: 6 }).slice(1, -1).reverse(), [x - WW / 2, F[1] - 0.2]];
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.map(top) });
  for (const x of AX) {
    k.pane(x, F[0], F[1] - 0.2, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.65, top: { cols: 1 }, frame: 0.09, arched: 0.2 });
    // zandstenen omlijsting met sluitsteen en dorpel
    k.mat('natuursteen');
    for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.07) - 0.07, F[0], WALL, x + sx * (WW / 2 + 0.07) + 0.07, F[1] - 0.2, WALL + 0.04, C.sand);
    k.arch(x, F[1] - 0.2, WW, 0.2, 0.15, WALL, WALL + 0.04, C.sand, { n: 6 });
    k.block(x - 0.1, F[1] - 0.05, WALL, x + 0.1, F[1] + 0.2, WALL + 0.07, C.sandD);
    k.block(x - WW / 2 - 0.15, F[0] - 0.1, 0, x + WW / 2 + 0.15, F[0], WALL + 0.08, C.sand);
  }
  // speklagen en blokpilasters (afwisselend lang/kort)
  k.mat('natuursteen');
  for (const y of [4.75, 5.45, 6.15]) {
    k.block(s(0.4), y, WALL, AX[0] - WW / 2 - 0.14, y + 0.16, WALL + 0.02, C.sand);
    k.block(AX[0] + WW / 2 + 0.14, y, WALL, AX[1] - WW / 2 - 0.14, y + 0.16, WALL + 0.02, C.sand);
    k.block(AX[1] + WW / 2 + 0.14, y, WALL, s(W - 0.4), y + 0.16, WALL + 0.02, C.sand);
  }
  for (const [a, b] of [[0, 0.42], [W - 0.42, W]]) for (let y = PUI, i = 0; y < FR - 0.1; y += 0.4, i++) {
    const inset = i % 2 ? 0.12 : 0;
    k.block(s(a) + (a === 0 ? 0 : inset), y + 0.03, 0, s(b) - (a === 0 ? inset : 0), y + 0.37, WALL + 0.05, C.sand);
  }
  // aedicula met fronton en vaas tussen de vensters
  const xm = (AX[0] + AX[1]) / 2;
  k.block(xm - 0.32, 4.3, WALL, xm + 0.32, 5.8, WALL + 0.06, C.sand);
  k.block(xm - 0.2, 4.5, WALL + 0.06, xm + 0.2, 5.55, WALL + 0.08, C.sandD);
  k.slab([[xm - 0.42, 5.8], [xm + 0.42, 5.8], [xm, 6.2]], WALL, WALL + 0.1, C.sand);
  k.turned(xm, 6.2, WALL + 0.12, [[0, 0.06], [0.1, 0.12], [0.3, 0.14], [0.42, 0.06], [0.5, 0.08], [0.55, 0]], C.sand, { n: 8 });
  k.block(xm - 0.36, 4.1, WALL, xm + 0.36, 4.3, WALL + 0.1, C.sand);
  // fries met consoles en rode velden, kroonlijst
  k.block(L, FR, 0, R, FR + 0.1, WALL + 0.06, C.sand);
  for (let i = 0; i <= 6; i++) { const x = s(0.25 + ((W - 0.5) * i) / 6); k.block(x - 0.08, FR + 0.1, 0, x + 0.08, CB, WALL + 0.12, C.sand); }
  k.block(L, CB, 0, R, CB + 0.12, WALL + 0.2, C.sand);
  k.mat('schrijnwerk');
  k.block(L - 0.05, CB + 0.12, 0, R + 0.05, TOP - 0.1, WALL + 0.45, C.corn);
  k.ledge(L - 0.1, R + 0.1, TOP - 0.1, prof([[0.5, 0.04], [0.55, 0.1]]), C.corn);
  roofBack(L, R, TOP, 9.7, 3.0, '3c3b3d', { uit: 0.5 });
  // pui: zwarte stijlen, crème bovenpanelen en borstweringen, etalages en deur
  k.mat('schrijnwerk');
  k.block(L, PUI - 0.15, 0, R, PUI, WALL + 0.3, C.black);
  k.block(L, 2.75, 0, R, PUI - 0.15, WALL + 0.05, C.black);
  for (const [a, b] of [[0.15, 2.9], [3.0, W - 0.15]]) k.block(s(a), 2.85, WALL + 0.05, s(b), PUI - 0.22, WALL + 0.07, C.panel);
  for (const [a, b] of [[0, 0.15], [1.95, 2.05], [2.9, 3.0], [W - 0.55, W]]) k.block(s(a), 0, 0, s(b), 2.75, WALL + 0.08, C.black);
  k.block(s(W - 0.5), 0.3, WALL + 0.08, s(W - 0.05), 2.6, WALL + 0.1, C.panel);
  k.pane(s(1.05), 0.55, 2.75, 1.8, { z: WALL - 0.02, colour: C.black, glass: '2d3134', frame: 0.06 });
  k.pane(s(2.47), 0.05, 2.75, 0.85, { z: WALL - 0.04, colour: C.black, glass: '2b2f31', frame: 0.07, transom: 2.3 });
  k.pane(s((3.0 + W - 0.55) / 2), 0.55, 2.75, W - 0.55 - 3.0, { z: WALL - 0.02, colour: C.black, glass: '2d3134', frame: 0.06 });
  for (const [a, b] of [[0.15, 1.95], [3.0, W - 0.55]]) k.block(s(a), 0.05, 0, s(b), 0.55, WALL + 0.06, C.panel);
  k.mat('natuursteen').block(L, 0, 0, R, 0.06, WALL + 0.12, '4b4c4c');
}

// ── Oude Kijk in 't Jatstraat 62 (BAG 0014100010942192): smal pand van donkere paarsbruine baksteen; blauw
//    geschilderde pui met rode kozijnen (etalage en deur); op de verdieping één groot wit kruisvenster (drie rijen,
//    twee kolommen); muurankers langs beide randen; witte gootlijst en pannendak. Alleen schuin gezien: Mapillary
//    2908180442759742 en 518590432472670 (2020-05-24); hoogtes geschat binnen de 3D BAG (goot 7,4). ──
const g62 = gevel('0014100010942192', [-359.6, -103.9], [-361.7, -108.2]);
{
  k.node('ok62-voor');
  const W = g62.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4a312d', frame: 'f2f1ec', glass: '2a3034', blue: '3447a6', red: 'a32a3a', trim: 'eceae4' };
  const PUI = 3.55, G = 7.25, x = s(W / 2 - 0.2), WW = 1.5, F = [4.1, 6.55];
  k.mat('baksteen').slab(rect(L, PUI, R, G), 0, WALL, C.brick, { holes: [rect(x - WW / 2, F[0], x + WW / 2, F[1])] });
  k.pane(x, F[0], F[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: 5.95, top: { cols: 2 }, frame: 0.1 });
  k.mat('natuursteen').block(x - WW / 2 - 0.04, F[0] - 0.07, 0, x + WW / 2 + 0.04, F[0], WALL + 0.06, 'd6d3cc');
  for (const sx of [0.3, W - 0.3]) for (const y of [4.4, 5.3, 6.2]) anchor(s(sx), y, 'c9c6be', 0.3);
  k.mat('schrijnwerk');
  k.block(L, G - 0.25, 0, R, G, WALL + 0.05, C.trim);
  k.ledge(L - 0.05, R + 0.05, G, prof([[0.1, 0.06], [0.28, 0.16], [0.32, 0.24]]), C.trim);
  roofBack(L, R, G + 0.24, 10.2, 3.6, '3b302c', { uit: 0.4 });
  // blauwe pui: dikke omlijsting, rode etalage en deur
  k.mat('pleister');
  k.block(L, 2.85, 0, R, PUI, WALL + 0.14, C.blue);
  k.block(L, 0, 0, s(0.4), 2.85, WALL + 0.14, C.blue);
  k.block(s(W - 0.3), 0, 0, R, 2.85, WALL + 0.14, C.blue);
  k.pane(s(1.55), 0.45, 2.85, 2.3, { z: WALL - 0.04, colour: C.red, glass: '2c2f36', frame: 0.1 });
  k.block(s(0.4), 0.05, 0, s(2.7), 0.45, WALL + 0.04, C.blue);
  k.pane(s(3.55), 0.05, 2.85, 1.0, { z: WALL - 0.05, colour: C.red, glass: '2a2c31', frame: 0.1, panel: 0.9, panelColour: C.red });
  k.pane(s(4.3), 0.45, 2.85, 0.4, { z: WALL - 0.04, colour: C.red, glass: '2c2f36', frame: 0.08 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.16, '4a4a4a');
}

// ── Oude Kijk in 't Jatstraat 64, 64a (BAG 0014100010944630, ook Noorderhaven 4b/c): donkere baksteen; winkelpui met
//    witte roedenkozijnen en een smalle grijze luifel; op de verdieping links een smal draairaam en rechts een witte
//    driezijdige erker; witte gootlijst; brede witte dakkapel met vier ramen op het pannendak. Het BAG-gat 64|62 (0,36 m)
//    valt in deze knoop. Alleen schuin gezien (Mapillary 2908180442759742, 518590432472670); maten geschat binnen de
//    3D BAG (goot 7,8, dak tot 11,8). ──
const g64 = gevel('0014100010944630', [-361.7, -108.2], [-365.0, -114.4]);
{
  k.node('ok64-voor');
  const W = g64.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4b3530', frame: 'f2f1ec', glass: '2a3034', trim: 'eeede8', grey: '9a9c9c', roof: '3a312d', pui: 'e9e8e3' };
  const PUI = 3.35, G = 7.7, LG = L - 0.36; // LG: BAG-gat 64|62 mee dichtzetten
  const sw = s(1.1), EX = s(4.4), EW = 2.3;
  k.mat('baksteen').slab(rect(LG, PUI, R, G), 0, WALL, C.brick, { holes: [rect(sw - 0.4, 4.2, sw + 0.4, 6.3), rect(EX - EW / 2, 4.15, EX + EW / 2, 6.35)] });
  k.pane(sw, 4.2, 6.3, 0.8, { colour: C.frame, glass: C.glass, cols: 1, transom: 5.8, frame: 0.08 });
  // erker: voorvlak en twee schuine zijvlakken op een witte voet
  const ed = 0.55, ew = EW - 2 * 0.45;
  k.mat('schrijnwerk');
  k.block(EX - EW / 2, 3.9, 0, EX + EW / 2, 4.15, WALL + ed, C.trim);
  k.block(EX - EW / 2, 6.35, 0, EX + EW / 2, 6.55, WALL + ed + 0.05, C.trim);
  k.pane(EX, 4.15, 6.35, ew, { z: WALL + ed, colour: C.frame, glass: C.glass, cols: 2, transom: 5.85, top: { cols: 2 }, frame: 0.08 });
  for (const sx of [-1, 1]) k.at({ x: EX + sx * (ew / 2 + 0.22), z: WALL + ed / 2, yaw: sx * 0.89 }, () => k.pane(0, 4.15, 6.35, 0.68, { z: 0, colour: C.frame, glass: C.glass, cols: 1, transom: 5.85, frame: 0.07 }));
  k.block(LG, G - 0.25, 0, R, G, WALL + 0.05, C.trim);
  k.ledge(LG - 0.05, R + 0.05, G, prof([[0.1, 0.06], [0.3, 0.16], [0.34, 0.24]]), C.trim);
  roofBack(LG, R, G + 0.24, 11.4, 4.0, C.roof, { uit: 0.4 });
  // brede dakkapel (s 0,9–5,0), 0,7 m achter de goot
  const d0 = s(0.9), d1 = s(5.0), dz = -0.7;
  k.mat('schrijnwerk');
  k.block(d0, 8.0, dz - 1.4, d1, 9.75, dz, C.trim);
  k.block(d0 - 0.1, 9.75, dz - 1.5, d1 + 0.1, 9.95, dz + 0.15, C.trim);
  for (let i = 0; i < 4; i++) k.pane(d0 + 0.5 + i * ((d1 - d0 - 1.0) / 3), 8.25, 9.55, 0.8, { z: dz + 0.02, colour: C.frame, glass: C.glass, cols: 1, frame: 0.07 });
  k.mat('dak').add([[d0 - 0.1, 9.95, dz + 0.15], [d1 + 0.1, 9.95, dz + 0.15], [d1 + 0.1, 10.05, dz - 1.5], [d0 - 0.1, 10.05, dz - 1.5]], [[0, 1, 2, 3]], '2b2b2d');
  // pui: witte kozijnen met roeden, deur links, grijze luifel
  k.mat('schrijnwerk');
  k.block(LG, 2.8, 0, R, PUI, WALL + 0.08, C.pui);
  k.block(LG, 0, 0, s(0.25), 2.8, WALL + 0.06, C.brick);
  k.block(s(W - 0.25), 0, 0, R, 2.8, WALL + 0.06, C.brick);
  k.pane(s(0.75), 0.05, 2.8, 0.95, { z: WALL - 0.04, colour: C.pui, glass: '2b3034', frame: 0.08, panel: 0.9, transom: 2.3 });
  k.pane(s(3.85), 0.6, 2.8, W - 0.25 - 1.3, { z: WALL - 0.02, colour: C.pui, glass: '30363a', cols: 5, transom: 2.25, top: { cols: 5 }, frame: 0.08 });
  k.block(s(1.3), 0.05, 0, s(W - 0.25), 0.6, WALL + 0.04, '5a5b5b');
  k.add([[L + 0.1, 3.3, WALL + 0.1], [R - 0.1, 3.3, WALL + 0.1], [R - 0.1, 3.1, WALL + 0.75], [L + 0.1, 3.1, WALL + 0.75]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.grey);
  k.mat('natuursteen').block(LG, 0, 0, R, 0.05, WALL + 0.14, '4a4a4a');
}

// ════════════════════════════ oostwand ════════════════════════════

// ── Oude Kijk in 't Jatstraat 59, 59a (BAG 0014100010920522, gemeentelijk monument): donkere roodbruine baksteen,
//    twee verdiepingen met drie witte vensters (bovenlicht, twee draairamen, getoogd); donkergroen geschilderde houten
//    pui (4,45 m) met een etalage, een glazen deur met een verlicht opschriftvak erboven, een smal zijlicht en een witte
//    deur rechts. Mapillary 534466427937897 (2020-05-24, frontaal, 62,6 px/m): pui 0–4,45, groene fries 3,1–4,45,
//    vensters 4,5–6,5 en 7,2–9,2 (bovenste geschat: buiten beeld), goot ~9,9 (3D BAG 9,8–10,0). ──
const g59 = gevel('0014100010920522', [-331.8, -69.3], [-330.1, -64.6]);
{
  k.node('ok59-voor');
  const W = g59.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5a3127', frame: 'f2f1ec', glass: '2a3034', green: '183c34', greenL: '1f4a40', white: 'eceae6', trim: 'efeee9' };
  const PUI = 4.45, G = 9.9, AX = [0.93, 2.57, 4.2].map(s), WW = 1.1, F1 = [4.55, 6.5], F2 = [7.2, 9.15], rise = 0.1;
  const hole = (x, y0, y1) => [[x - WW / 2, y0], [x + WW / 2, y0], [x + WW / 2, y1 - rise], ...k.roundTop(x, y1 - rise, WW, { rise, n: 6 }).slice(1, -1).reverse(), [x - WW / 2, y1 - rise]];
  k.mat('baksteen').slab(rect(L, PUI, R, G), 0, WALL, C.brick, { holes: AX.flatMap((x) => [hole(x, F1[0], F1[1]), hole(x, F2[0], F2[1])]) });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1 - rise, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.55, top: { cols: 1 }, frame: 0.09, arched: rise });
    k.mat('baksteen').arch(x, y1 - rise, WW, rise, 0.14, 0, WALL + 0.012, '4c2a22', { n: 6 });
    k.mat('natuursteen').block(x - WW / 2 - 0.03, y0 - 0.06, 0, x + WW / 2 + 0.03, y0, WALL + 0.05, 'd9d6cf');
  }
  anchor(s(1.75), 7.0); anchor(s(3.4), 7.0);
  k.mat('schrijnwerk');
  k.block(L, G - 0.2, 0, R, G, WALL + 0.05, C.trim);
  k.ledge(L - 0.03, R + 0.03, G, prof([[0.12, 0.06], [0.3, 0.16], [0.34, 0.22]]), C.trim);
  // groene houten pui
  k.block(L, 3.1, 0, R, PUI, WALL + 0.1, C.green);
  k.ledge(L - 0.02, R + 0.02, PUI - 0.05, prof([[0.14, 0.05]]), C.greenL);
  for (const [a, b] of [[0, 0.53], [1.88, 1.98], [3.42, 3.56], [4.52, W]]) k.block(s(a), 0, 0, s(b), 3.1, WALL + 0.08, C.green);
  k.pane(s(1.2), 0.08, 3.1, 1.35, { z: WALL - 0.03, colour: C.white, glass: '2d3236', frame: 0.07 });
  k.pane(s(2.42), 0.05, 3.1, 0.88, { z: WALL - 0.04, colour: C.white, glass: '262a2d', frame: 0.08, transom: 2.38 });
  k.pane(s(3.17), 0.08, 3.1, 0.5, { z: WALL - 0.03, colour: C.white, glass: '2d3236', frame: 0.06 });
  k.pane(s(4.04), 0.05, 3.1, 0.96, { z: WALL - 0.04, colour: C.white, glass: '2f3437', frame: 0.08, panel: 2.3, panelColour: C.white });
  // verlicht naamvak boven de deur. Echte namen ronde 2: Mapillary 534466427937897 (2020) toont 'Rå'; OSM (mei 2026)
  // heeft op nr. 59 Cosman Kitchen. Geen foto van Cosman: het naamvak van de foto blijft, de naam wordt Cosman (letter
  // en kleur geschat, licht op donker zoals het vak op de foto).
  merkBord(k, 'Cosman Kitchen', { x: s(2.42), y: 2.42, z: WALL - 0.02, w: 0.62, h: 0.3, tekst: 'COSMAN', bg: '2a2d2e', fg: 'f4f2ec', font: 'archivo', bordDiepte: 0.02, frac: 0.5, depth: 0.008 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.08, WALL + 0.12, '3f4140');
}

// ── Oude Kijk in 't Jatstraat 57, 57a (BAG 0014100010923198, gemeentelijk monument): wit gepleisterde bovenbouw met
//    drie assen (bovenlicht en twee draairamen) en smeedijzeren muurankers; zwarte band op 3,9–4,05 m; granieten pui
//    (grijs gespikkeld) met rechts een ingang (rode deur, waaiervormig bovenlicht, crème omlijsting) en twee rondbogen
//    met donker glas en een witte afgeronde vitrinelijst. De granieten pui en de zwarte band lopen door over het lage
//    buurpand 0014100010913482 (plak 2). Mapillary 534466427937897 (2020-05-24, frontaal, 58,7 px/m): vensters
//    5,1–7,6 m, ankers op 8,4 m, bogen tot 3,1 m (aanzet 2,3), deur s 0,73–1,62. Tweede verdieping en kroonlijst
//    geschat (buiten beeld): vensters 8,9–10,4, goot 11,0 (3D BAG 11,0, nok 13,2). ──
const g57 = gevel('0014100010923198', [-330.1, -64.6], [-327.9, -58.7]);
{
  k.node('ok57-voor');
  const W = g57.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { plaster: 'e5e0d3', plasterD: 'd6d0c1', frame: 'f2f1ec', glass: '2a3034', granite: '8d8b87', graniteD: '7b7975', band: '2a2c2e', door: '5a161a', trim: 'e8e2d0', arch: '33383b', vit: 'dfe2df' };
  const AX = [0.94, 3.03, 5.28].map(s), WW = 1.2, F1 = [5.1, 7.6], F2 = [8.9, 10.4], BAND = 3.9, G = 11.0;
  k.mat('pleister').slab(rect(L, 4.05, R, G - 0.35), 0, WALL, C.plaster, { holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]) });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.55, top: { cols: 1 }, frame: 0.09 });
    k.mat('pleister').block(x - WW / 2 - 0.06, y0 - 0.08, 0, x + WW / 2 + 0.06, y0, WALL + 0.06, C.plasterD);
  }
  for (const x of [1.98, 4.15]) { anchor(s(x), 8.35, '1c1c1d', 0.45); k.mat('ijzer').block(s(x) - 0.12, 8.12, WALL, s(x) + 0.12, 8.16, WALL + 0.03, '1c1c1d'); }
  anchor(s(5.95), 8.35, '1c1c1d', 0.45);
  // horizontale voegen in het pleisterwerk
  k.mat('pleister');
  for (let y = 4.6; y < G - 0.4; y += 0.55) k.block(L, y, WALL, R, y + 0.02, WALL + 0.006, C.plasterD);
  k.block(L, G - 0.35, 0, R, G - 0.1, WALL + 0.12, C.trim);
  k.ledge(L - 0.03, R + 0.03, G - 0.1, prof([[0.16, 0.04], [0.34, 0.1]]), C.trim);
  roofBack(L, R, G, 13.0, 3.5, '3a3a3c', { uit: 0.4 });
  // zwarte band en granieten pui
  k.mat('schrijnwerk').block(L, BAND, 0, R, 4.05, WALL + 0.1, C.band);
  const DX = 1.17, DW = 0.9, A = [3.28, 5.24], AW = 1.62, SPR = 2.3;
  const archHole = (x) => [[x - AW / 2, 0.08], [x + AW / 2, 0.08], [x + AW / 2, SPR], ...k.roundTop(x, SPR, AW, { rise: AW / 2, n: 10 }).slice(1, -1).reverse(), [x - AW / 2, SPR]];
  k.mat('natuursteen').slab(rect(L, 0, R, BAND), 0, WALL + 0.06, C.granite, { holes: [rect(s(DX) - DW / 2 - 0.12, 0.08, s(DX) + DW / 2 + 0.12, 3.25), ...A.map((a) => archHole(s(a)))] });
  for (let y = 0.6; y < BAND; y += 0.6) k.block(L, y, WALL + 0.06, R, y + 0.012, WALL + 0.063, C.graniteD);
  k.block(s(1.88), 0, WALL + 0.06, s(1.91), BAND, WALL + 0.063, '3c3d3e');
  // ingang: crème omlijsting, rode deur, waaierbovenlicht
  k.mat('schrijnwerk');
  k.block(s(DX) - DW / 2 - 0.12, 0.08, -0.04, s(DX) + DW / 2 + 0.12, 3.25, WALL - 0.04, C.trim);
  k.pane(s(DX), 0.08, 2.55, DW, { z: WALL - 0.03, colour: C.trim, glass: C.door, frame: 0.06, panel: 2.55, panelColour: C.door });
  k.mat('glas').slab([[s(DX) - DW / 2, 2.6], [s(DX) + DW / 2, 2.6], ...k.roundTop(s(DX), 2.6, DW, { rise: 0.42, n: 8 }).reverse()], WALL - 0.04, WALL - 0.03, '30363a', { sides: false });
  k.mat('schrijnwerk');
  for (const a of [-0.25, 0, 0.25]) k.block(s(DX) + a - 0.015, 2.6, WALL - 0.03, s(DX) + a + 0.015, 2.6 + 0.42 * Math.cos(a * 1.8), WALL - 0.01, C.trim);
  // rondbogen: donker glas, donkere kozijnen, witte afgeronde vitrinelijst
  for (const a of A) {
    const x = s(a);
    k.mat('glas').slab(archHole(x), WALL - 0.06, WALL - 0.05, '262b2e', { sides: false });
    k.mat('schrijnwerk');
    k.block(x - AW / 2, 0.08, WALL - 0.06, x - AW / 2 + 0.07, SPR, WALL - 0.02, C.arch);
    k.block(x + AW / 2 - 0.07, 0.08, WALL - 0.06, x + AW / 2, SPR, WALL - 0.02, C.arch);
    k.block(x - AW / 2, 0.08, WALL - 0.06, x + AW / 2, 0.45, WALL - 0.03, C.arch);
    k.block(x - AW / 2, 2.15, WALL - 0.06, x + AW / 2, 2.22, WALL - 0.03, C.arch);
    const v0 = 0.75, v1 = 1.95, vw = 0.9;
    k.block(x - vw / 2, v0, WALL - 0.05, x + vw / 2, v0 + 0.12, WALL - 0.02, C.vit);
    k.block(x - vw / 2, v1 - 0.12, WALL - 0.05, x + vw / 2, v1, WALL - 0.02, C.vit);
    k.block(x - vw / 2, v0, WALL - 0.05, x - vw / 2 + 0.12, v1, WALL - 0.02, C.vit);
    k.block(x + vw / 2 - 0.12, v0, WALL - 0.05, x + vw / 2, v1, WALL - 0.02, C.vit);
  }
}

save('oude-kijk-in-t-jatstraat-1', k, [
  { knoop: 'ok54-voor', bag: '0014100010914009', gevel: g54 },
  { knoop: 'ok56-voor', bag: '0014100010907030', gevel: g56 },
  { knoop: 'ok62-voor', bag: '0014100010942192', gevel: g62 },
  { knoop: 'ok64-voor', bag: '0014100010944630', gevel: g64 },
  { knoop: 'ok59-voor', bag: '0014100010920522', gevel: g59 },
  { knoop: 'ok57-voor', bag: '0014100010923198', gevel: g57 },
], { bron: 'docs/panden/oude-kijk-in-t-jatstraat-1.md', append: true });
for (const [n, g] of Object.entries({ g54, g56, g62, g64, g59, g57 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'links', g.links.map((v) => v.toFixed(1)).join(','));
