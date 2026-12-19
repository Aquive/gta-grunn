// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Kijk in 't Jatstraat, plak 2. Oostwand bij de Visserstraat: 0014100010913482 (laag pand zonder adres: granieten
// boogpui die doorloopt van 57 (plak 1), gepleisterde bovenbouw met een lintraam) en 53 (rode baksteen, donkergroene pui
// met glas-in-loodbovenlichten en okergele houten deuren). Middendeel: 37 (lange witte pleistergevel met acht traveeën
// van rondboogvensters, bordeauxrode plint en kozijnen, een deur met kuif), 35 (witte winkelpui met zonnescherm,
// baksteen verdieping, witte overstekende gootlijst met dakkapel) en 33 (baksteen met crème pleisterwerk, drie
// verdiepingen, crème winkelpui met leeuwenkopconsoles en rolluiken). Westwand: 32 (zwarte natuurstenen pui met
// glas-in-loodstrook, baksteen bovenbouw met crème kozijnen en schelpvormige boogvelden).
// Opschriften: echte namen zoals op de foto's (ONGERING en LIJSTENMAKERIJ op 37, BLACK & BLOOM op 32), via
// scripts/bake/merk.mjs.
// Bakken: node scripts/bake/oude-kijk-in-t-jatstraat-2.mjs. Bronnen, maten en gezien/geschat: docs/panden/oude-kijk-in-t-jatstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordhoek; westwand: zuidhoek), y = hoogte.
// Maten: Mapillary 2020 (CC BY-SA 4.0). Poses opgelost uit gevelhoeken (solve.mjs, scratchpad), kenmerken
// teruggeprojecteerd op het BAG-gevelvlak; waar dat niet kon, verhoudingen en aantallen uit schuine beelden (geschat).
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Rondboogvenster-gat (dagmaat x ± w/2, y0..y1, boog met pijl `rise`). */
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1 - rise], ...k.roundTop(x, y1 - rise, w, { rise, n: 8 }).slice(1, -1).reverse(), [x - w / 2, y1 - rise]];
/** Gevel tussen twee losse punten (BAG-gat): zelfde 12 cm uitschuiving als gevel(); normaal gelijkgericht met `ref`. */
const gapGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};

// ════════════════════════════ oostwand bij de Visserstraat ════════════════════════════

// ── 0014100010913482 (geen adres, 3D BAG 6,9–7,0 m): de granieten boogpui en de zwarte band (3,9–4,05 m) van 57
//    (plak 1) lopen hier door met drie rondbogen: een etalage, een glazen deur en weer een etalage (witte afgeronde
//    vitrinelijsten). Erboven dezelfde crème pleisterlaag als 57 met een lintraam van drie groepen (smal draairaam +
//    breed vast raam, bovenlichten), rechts een gladde pleisterstrook, grijze dekrand. Mapillary 557648478730902
//    (2020-05-29), pose uit 7 hoekpunten van 57/913482 (restfout 9,5 px), teruggeprojecteerd: bogen s 0,31–1,88,
//    2,01–3,47 en 3,71–5,21 (top 3,13), lintraam s 0,2–4,7, borstwering 4,65, glas tot 6,2, kop 6,4 m. ──
const g482 = gevel('0014100010913482', [-327.9, -58.7], [-325.8, -53.4]);
{
  k.node('ok482-voor');
  const W = g482.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { plaster: 'e5e0d3', plasterD: 'd6d0c1', frame: 'f2f1ec', glass: '2a3035', granite: '8d8b87', graniteD: '7b7975', band: '2a2c2e', arch: '33383b', vit: 'dfe2df', coping: 'a9a7a2' };
  const BAND = 3.9, TOP = 6.95;
  // bovenbouw: pleister met lintraam
  const LW = [0.22, 4.68], LY = [4.65, 6.38];
  k.mat('pleister').slab(rect(L, 4.05, R, TOP - 0.12), 0, WALL, C.plaster, { holes: [rect(s(LW[0]), LY[0], s(LW[1]), LY[1])] });
  // drie groepen: smal draairaam + breed vast raam, bovenlichten op 5,9 m
  const grp = (LW[1] - LW[0]) / 3;
  for (let i = 0; i < 3; i++) {
    const a = LW[0] + i * grp;
    k.pane(s(a + 0.24), LY[0], LY[1], 0.48, { colour: C.frame, glass: C.glass, transom: 5.9, frame: 0.07 });
    k.pane(s(a + 0.48 + (grp - 0.48) / 2), LY[0], LY[1], grp - 0.48, { colour: C.frame, glass: C.glass, transom: 5.9, top: { cols: 2 }, frame: 0.07 });
  }
  k.mat('pleister');
  k.block(s(LW[0]) - 0.04, LY[0] - 0.07, 0, s(LW[1]) + 0.04, LY[0], WALL + 0.06, C.plasterD);
  // rechter pleisterstrook (licht vooruit) en horizontale voegen zoals bij 57
  k.block(s(LW[1] + 0.06), 4.05, WALL, R, TOP - 0.12, WALL + 0.03, C.plaster);
  for (const y of [4.6, 6.55]) k.block(L, y, WALL, R, y + 0.02, WALL + 0.035, C.plasterD);
  k.mat('natuursteen').block(L - 0.02, TOP - 0.12, -0.3, R + 0.02, TOP, WALL + 0.05, C.coping);
  // zwarte band en granieten pui met drie bogen
  k.mat('schrijnwerk').block(L, BAND, 0, R, 4.05, WALL + 0.1, C.band);
  const A = [[0.31, 1.88], [2.01, 3.47], [3.71, 5.21]], SPR = 2.35;
  const hole = ([a, b]) => archHole((s(a) + s(b)) / 2, 0.08, SPR + (b - a) / 2, b - a, (b - a) / 2);
  k.mat('natuursteen').slab(rect(L, 0, R, BAND), 0, WALL + 0.06, C.granite, { holes: A.map(hole) });
  for (let y = 0.6; y < BAND; y += 0.6) k.block(L, y, WALL + 0.06, R, y + 0.012, WALL + 0.063, C.graniteD);
  A.forEach(([a, b], i) => {
    const x = (s(a) + s(b)) / 2, w = b - a;
    k.mat('glas').slab(hole([a, b]), WALL - 0.06, WALL - 0.05, '262b2e', { sides: false });
    k.mat('schrijnwerk');
    k.block(x - w / 2, 0.08, WALL - 0.06, x - w / 2 + 0.07, SPR, WALL - 0.02, C.arch);
    k.block(x + w / 2 - 0.07, 0.08, WALL - 0.06, x + w / 2, SPR, WALL - 0.02, C.arch);
    k.block(x - w / 2, 2.15, WALL - 0.06, x + w / 2, 2.22, WALL - 0.03, C.arch);
    if (i === 1) {
      // glazen deur met grijze duwbalk
      k.pane(x, 0.08, 2.15, 1.0, { z: WALL - 0.05, colour: '3a3f42', glass: '1f2427', frame: 0.07 });
      k.block(x - 0.45, 1.0, WALL - 0.02, x + 0.45, 1.12, WALL + 0.01, 'a8aaa9');
    } else {
      k.block(x - w / 2, 0.08, WALL - 0.06, x + w / 2, 0.45, WALL - 0.03, C.arch);
      const v0 = 0.75, v1 = 1.95, vw = 0.9;
      k.block(x - vw / 2, v0, WALL - 0.05, x + vw / 2, v0 + 0.12, WALL - 0.02, C.vit);
      k.block(x - vw / 2, v1 - 0.12, WALL - 0.05, x + vw / 2, v1, WALL - 0.02, C.vit);
      k.block(x - vw / 2, v0, WALL - 0.05, x - vw / 2 + 0.12, v1, WALL - 0.02, C.vit);
      k.block(x + vw / 2 - 0.12, v0, WALL - 0.05, x + vw / 2, v1, WALL - 0.02, C.vit);
    }
  });
  roofBack(L, R, TOP, TOP + 0.05, 3.0, '3a3a3c', { uit: 0 });
}

// ── Oude Kijk in 't Jatstraat 53, 53a (BAG 0014100010934634, 3D BAG voorgevel 9,0–10,0 m): rode baksteen, twee
//    verdiepingen met elk drie brede witte vensters (bovenlicht, twee draairamen) met smalle penanten; donkergroene pui:
//    gesloten fries tot 4,05 m, een strook van vijf glas-in-loodbovenlichten (2,8–3,4), een smalle luifel en okergele
//    houten deuren (een enkele links, een vierdelige rechts). Mapillary 557648478730902 en 161502642595005: hoogtes
//    teruggeprojecteerd (fries 3,4–4,05, glas-in-lood 2,8–3,4, deuren tot 2,45, vensters 4,3–6,35); de breedte van de
//    gevel tot de regenpijp kwam uit op 3,9–4,6 m (BAG 5,2 m): de indeling is over de BAG-breedte verdeeld (geschat).
//    Tweede verdieping en kroonlijst grotendeels geschat (buiten beeld). ──
const g53 = gevel('0014100010934634', [-325.8, -53.4], [-323.8, -48.6]);
{
  k.node('ok53-voor');
  const W = g53.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8a4131', frame: 'f2f1ec', glass: '2a3035', green: '1d2a25', greenL: '26362f', door: 'a8692a', doorD: '8a5826', lead: '7c7660', trim: 'eeede8', blind: 'd9d6cc' };
  const PUI = 4.05, G = 9.2, WW = (W - 0.3 - 2 * 0.14) / 3, AX = [0, 1, 2].map((i) => s(0.15 + WW / 2 + i * (WW + 0.14)));
  const F1 = [4.35, 6.35], F2 = [6.95, 8.55];
  k.mat('baksteen').slab(rect(L, PUI, R, G), 0, WALL, C.brick, { holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]) });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.5, top: { cols: 1 }, frame: 0.1 });
    k.mat('schrijnwerk').block(x - WW / 2 + 0.1, y1 - 0.5 - 0.6, WALL - 0.03, x + WW / 2 - 0.1, y1 - 0.55, WALL - 0.02, C.blind);
    k.mat('natuursteen').block(x - WW / 2 - 0.03, y0 - 0.06, 0, x + WW / 2 + 0.03, y0, WALL + 0.05, 'd8d5ce');
  }
  // eenvoudige daklijst
  k.mat('schrijnwerk');
  k.block(L, G - 0.25, 0, R, G, WALL + 0.06, C.trim);
  k.ledge(L - 0.03, R + 0.03, G, prof([[0.1, 0.06], [0.24, 0.14]]), C.trim);
  roofBack(L, R, G + 0.14, 10.0, 3.0, '3b3a3c', { uit: 0.3 });
  // donkergroene pui
  k.mat('schrijnwerk');
  k.block(L, 3.4, 0, R, PUI, WALL + 0.22, C.green);
  k.ledge(L - 0.02, R + 0.02, PUI - 0.06, prof([[0.26, 0.06]]), C.greenL);
  k.block(L, 2.8, 0, R, 3.4, WALL + 0.02, C.green);
  for (let i = 0; i < 5; i++) {
    const x0 = s(0.12 + (i * (W - 0.24)) / 5), x1 = s(0.12 + ((i + 1) * (W - 0.24)) / 5);
    k.pane((x0 + x1) / 2, 2.86, 3.34, x1 - x0 - 0.06, { z: WALL + 0.02, colour: C.green, glass: C.lead, cols: 4, rows: 3, bar: 0.012, frame: 0.05 });
  }
  k.block(L - 0.02, 2.5, 0, R + 0.02, 2.8, WALL + 0.32, C.green);
  for (const [a, b] of [[0, 0.12], [1.12, 1.22], [W - 0.12, W]]) k.block(s(a), 0, 0, s(b), 2.5, WALL + 0.06, C.green);
  // okergele houten deuren met ruitjes in het bovendeel
  const door = (x, w, n) => {
    const lw = w / n;
    for (let i = 0; i < n; i++) {
      const xl = x - w / 2 + lw * (i + 0.5);
      k.pane(xl, 0.05, 2.45, lw, { z: WALL - 0.03, colour: C.door, glass: '2c2a26', frame: 0.08, panel: 1.35, panelColour: C.doorD, cols: 2, rows: 2, arched: 0.12 });
    }
  };
  door(s(0.62), 0.95, 1);
  door(s((1.22 + W - 0.12) / 2), W - 0.12 - 1.22, 4);
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '4a4a4a');
  // regenpijp op de grens met 51a
  k.mat('ijzer').block(R - 0.09, 0, WALL + 0.04, R - 0.02, G - 0.2, WALL + 0.11, '232426');
}

// ════════════════════════════ middendeel, oostwand ════════════════════════════

// ── Oude Kijk in 't Jatstraat 37 (BAG 0014100010955900, 1896; 3D BAG voorgevel 8,2 m): lange wit gepleisterde gevel
//    met acht traveeën. Begane grond: zeven rondboogvensters (de twee noordelijke breder) en een deur met kuif op de
//    zesde travee, bordeauxrode kozijnen en een bordeauxrode plint; verdieping: acht hoge vensters onder een
//    segmentboog; opschriften tussen de verdiepingen (ONGERING links en LIJSTENMAKERIJ bij de deur, zoals op
//    751604); kroonlijst en schilddak. Mapillary 491104022310226, 751604052184198, 1140206459832679 (2020):
//    aantal en volgorde gezien; posities in de lengte via de vluchtlijnen van 491104 (geschat ± 0,3 m), hoogtes uit
//    751604 bij de deur (plint 0,75, vensters 0,8–3,0, deur tot 3,3 met kuif tot 3,75, verdieping 4,1–6,75). ──
const g37 = gevel('0014100010955900', [-306.9, -9.0], [-301.0, 4.2]);
{
  k.node('ok37-voor');
  const W = g37.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { plaster: 'ebe8df', plasterD: 'dcd8cc', red: '6b1d21', redD: '581619', glass: '2a2f33', trim: 'f1eee6', letter: '6e2226' };
  const P = 1.76, X0 = 1.25, AX = Array.from({ length: 8 }, (_, i) => s(X0 + i * P)), DOOR = 5;
  const GW = (i) => (i < 2 ? 1.3 : 1.05), G0 = 0.8, G1 = 3.0, U = [4.1, 6.75], UW = 1.0, CB = 7.3, TOP = 8.2;
  const holesG = AX.map((x, i) => (i === DOOR ? archHole(x, 0.05, 3.3, 1.0, 0.25) : archHole(x, G0, G1, GW(i), GW(i) / 2)));
  const holesU = AX.map((x) => archHole(x, U[0], U[1], UW, 0.2));
  k.mat('pleister').slab(rect(L, 0.75, R, CB), 0, WALL, C.plaster, { holes: [...holesG, ...holesU] });
  // pleistervoegen (blokverdeling)
  for (let y = 1.3; y < CB - 0.2; y += 0.55) k.block(L, y, WALL, R, y + 0.015, WALL + 0.004, C.plasterD);
  // bordeauxrode plint
  k.mat('pleister').slab(rect(L, 0, R, 0.75), 0, WALL + 0.04, C.red, { holes: [rect(AX[DOOR] - 0.5, 0.05, AX[DOOR] + 0.5, 0.75)] });
  AX.forEach((x, i) => {
    if (i === DOOR) {
      // deur met omlijsting en kuif
      k.pane(x, 0.05, 3.3 - 0.25, 1.0, { z: WALL - 0.06, colour: C.red, glass: '3a2a1e', frame: 0.09, panel: 2.0, panelColour: '7a4a2a', transom: 2.55 });
      k.mat('glas').slab([[x - 0.41, 3.05], [x + 0.41, 3.05], ...k.roundTop(x, 3.05, 0.82, { rise: 0.22, n: 8 }).reverse()], WALL - 0.06, WALL - 0.05, C.glass, { sides: false });
      k.mat('pleister');
      for (const sx of [-1, 1]) k.block(x + sx * 0.58 - 0.09, 0, 0, x + sx * 0.58 + 0.09, 3.3, WALL + 0.07, C.red);
      k.arch(x, 3.05, 1.0, 0.25, 0.16, WALL, WALL + 0.07, C.red, { n: 8 });
      k.arch(x, 3.35, 1.5, 0.32, 0.14, WALL, WALL + 0.25, C.redD, { n: 8 });
      k.block(x - 0.78, 3.3, 0, x + 0.78, 3.4, WALL + 0.25, C.redD);
      return;
    }
    const w = GW(i);
    k.pane(x, G0, G1 - w / 2, w, { z: WALL - 0.05, colour: C.red, glass: C.glass, transom: 2.2, frame: 0.08, arched: w / 2 });
    k.mat('pleister').arch(x, G1 - w / 2, w, w / 2, 0.06, WALL, WALL + 0.02, C.red, { n: 8 });
    k.mat('natuursteen').block(x - w / 2 - 0.05, G0 - 0.06, 0, x + w / 2 + 0.05, G0, WALL + 0.06, C.red);
  });
  for (const x of AX) {
    k.pane(x, U[0], U[1] - 0.2, UW, { z: WALL - 0.05, colour: C.red, glass: C.glass, cols: 2, transom: U[1] - 0.75, top: { cols: 1 }, frame: 0.08, arched: 0.2 });
    k.mat('pleister').block(x - UW / 2 - 0.06, U[0] - 0.08, 0, x + UW / 2 + 0.06, U[0], WALL + 0.07, C.red);
  }
  // opschriften (bordeauxrood)
  k.mat('neon');
  merkBord(k, 'Kunsthandel Ongering', { x: (AX[0] + AX[2]) / 2, y: 3.3, z: WALL + 0.005, w: 3.0, h: 0.42, tekst: 'ONGERING', bord: false, fg: C.letter, font: 'playfair', depth: 0.012, mat: 'neon' });
  merkBord(k, 'Kunsthandel Ongering', { x: (AX[6] + AX[7]) / 2 + 0.2, y: 3.32, z: WALL + 0.005, w: 3.0, h: 0.3, tekst: 'LIJSTENMAKERIJ', bord: false, fg: C.letter, font: 'playfair', depth: 0.012, mat: 'neon' });
  // kroonlijst en dak
  k.mat('pleister');
  k.block(L, CB, 0, R, TOP - 0.25, WALL + 0.05, C.trim);
  k.ledge(L - 0.03, R + 0.03, TOP - 0.25, prof([[0.12, 0.06], [0.3, 0.14], [0.36, 0.25]]), C.trim);
  roofBack(L, R, TOP, 10.6, 4.0, '3a3b3e', { uit: 0.4 });
}

// ── Strook in het BAG-gat tussen 39 en 37 (2,5 m aan de straat): op de beelden sluit hier een donker winkelpand aan
//    (alleen de rand gezien, 1140206459832679); grijs gepleisterd met een donkere etalage (geschat). ──
const gP37 = gapGevel([-307.9, -11.3], [-306.9, -9.0], g37);
{
  k.node('ok37-strook');
  const W = gP37.breedte, L = -W / 2, R = W / 2;
  k.mat('pleister').block(L, 3.2, -0.06, R, 8.2, WALL - 0.04, 'c9c6bf');
  k.mat('schrijnwerk').block(L, 0, -0.06, R, 3.2, WALL - 0.04, '2b2d2f');
  k.pane(0, 0.4, 3.0, W - 0.3, { z: WALL - 0.03, colour: '2b2d2f', glass: '30363a', frame: 0.08 });
  k.mat('dak').add([[L, 8.2, WALL], [R, 8.2, WALL], [R, 9.8, -3], [L, 9.8, -3]], [[0, 1, 2, 3]], '3a3b3e');
}

// ── Oude Kijk in 't Jatstraat 35, 35a, 35b (BAG 0014100010944408; 3D BAG voorgevel 8,0 m): witte houten winkelpui met
//    een geel-wit gestreept zonnescherm, links een witte deur; baksteen verdieping met drie hoge witte vensters; witte
//    overstekende houten gootlijst; erboven een witte dakkapel met twee ramen op een donker pannendak. Mapillary
//    778915116324629, 491104022310226 en 483094489587094 (2020, schuin): indeling gezien, maten geschat binnen de
//    3D BAG (pui 3,7, vensters 4,2–6,6, goot 7,2). ──
const g35 = gevel('0014100010944408', [-301.0, 4.2], [-298.0, 10.4]);
{
  k.node('ok35-voor');
  const W = g35.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7d3b2d', white: 'efede6', frame: 'f3f2ee', glass: '2a3035', awn: 'eadfa6', awnS: 'f5f1e2', roof: '34363a' };
  const PUI = 3.7, G = 7.2, AX = [1.15, 3.45, 5.75].map(s), WW = 1.15, F = [4.2, 6.6];
  k.mat('baksteen').slab(rect(L, PUI, R, G), 0, WALL, C.brick, { holes: AX.map((x) => rect(x - WW / 2, F[0], x + WW / 2, F[1])) });
  for (const x of AX) {
    k.pane(x, F[0], F[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F[1] - 0.6, top: { cols: 1 }, frame: 0.1 });
    k.mat('natuursteen').block(x - WW / 2 - 0.03, F[0] - 0.06, 0, x + WW / 2 + 0.03, F[0], WALL + 0.05, 'dedbd3');
  }
  // witte overstekende gootlijst
  k.mat('schrijnwerk');
  k.block(L, G - 0.3, 0, R, G, WALL + 0.08, C.white);
  k.ledge(L - 0.05, R + 0.05, G, prof([[0.2, 0.08], [0.55, 0.22]]), C.white);
  roofBack(L, R, G + 0.3, 10.4, 4.0, C.roof, { uit: 0.6 });
  // dakkapel met twee ramen (s 1,6–4,6), 0,8 m achter de goot
  const d0 = s(1.6), d1 = s(4.6), dz = -0.8;
  k.mat('schrijnwerk');
  k.block(d0, 7.5, dz - 1.4, d1, 9.3, dz, C.white);
  k.block(d0 - 0.12, 9.3, dz - 1.5, d1 + 0.12, 9.5, dz + 0.18, C.white);
  for (const f of [0.3, 0.7]) k.pane(d0 + (d1 - d0) * f, 7.75, 9.1, 0.9, { z: dz + 0.02, colour: C.frame, glass: C.glass, cols: 1, transom: 8.7, frame: 0.07 });
  // witte winkelpui: puilijst, deur links, etalage
  k.block(L, PUI - 0.4, 0, R, PUI, WALL + 0.18, C.white);
  k.ledge(L - 0.02, R + 0.02, PUI, prof([[0.22, 0.05], [0.28, 0.12]]), C.white);
  for (const [a, b] of [[0, 0.25], [1.25, 1.4], [W - 0.25, W]]) k.block(s(a), 0, 0, s(b), PUI - 0.4, WALL + 0.1, C.white);
  k.pane(s(0.75), 0.05, PUI - 0.4, 0.95, { z: WALL - 0.04, colour: C.white, glass: '2b3034', frame: 0.09, panel: 2.1, panelColour: 'e8e6df', transom: 2.75 });
  k.pane(s((1.4 + W - 0.25) / 2), 0.4, PUI - 0.4, W - 0.25 - 1.4, { z: WALL - 0.02, colour: C.white, glass: '30363a', cols: 3, frame: 0.07 });
  k.block(s(1.4), 0.05, 0, s(W - 0.25), 0.4, WALL + 0.06, C.white);
  // gestreept zonnescherm (uitgerold), schuin naar voren
  const aw = (y0, z0, y1, z1, col, x0, x1) => k.add([[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  for (let i = 0; i < 10; i++) {
    const x0 = s(1.4 + (i * (W - 1.65)) / 10), x1 = s(1.4 + ((i + 1) * (W - 1.65)) / 10);
    aw(PUI - 0.45, WALL + 0.12, 2.75, WALL + 1.3, i % 2 ? C.awnS : C.awn, x0, x1);
  }
  k.block(s(1.4), 2.6, WALL + 1.25, s(W - 0.25), 2.78, WALL + 1.32, C.awn);
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '6b6a67');
}

// ── Oude Kijk in 't Jatstraat 33, 33a–c (BAG 0014100010927598, gemeentelijk monument; 3D BAG 13,5 m): hoge gevel van
//    rode baksteen met crème pleisterwerk (hoeklisenen, vensteromlijstingen met kuiven, banden) en drie assen op drie
//    verdiepingen; crème winkelpui met pilasters en leeuwenkopconsoles, hoofdgestel met tandlijst; links een groene
//    deur (nr. 33), rechts drie winkelvakken met witte rolluiken (dicht op alle beelden) en donkerblauwe zonneschermen;
//    donkere plint. Mapillary 320658902762667 en 483094489587094 (2020): indeling gezien; hoogtes van de verdiepingen
//    geschat binnen de 3D BAG (pui 4,1, vensters 4,9–7,2, 7,9–9,9 en 10,6–12,1, kroonlijst 12,8–13,5). ──
const g33 = gevel('0014100010927598', [-298.0, 10.4], [-295.0, 16.3]);
{
  k.node('ok33-voor');
  const W = g33.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8b3d2c', cream: 'e4d49e', creamD: 'd2c088', pui: 'ece3c4', frame: 'f2f1ec', glass: '2a3035', door: '1d3a2e', shut: 'eeeeea', shutD: 'd9d9d4', navy: '1e2442', base: '2c3532' };
  const PUI = 4.1, AX = [1.2, 3.3, 5.4].map(s), WW = 1.05, FL = [[4.9, 7.2], [7.9, 9.9], [10.6, 12.1]], CB = 12.8, TOP = 13.5;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.flatMap((x) => FL.map(([y0, y1]) => rect(x - WW / 2, y0, x + WW / 2, y1))) });
  k.mat('pleister');
  // hoeklisenen en banden
  for (const [a, b] of [[0, 0.35], [W - 0.35, W]]) k.block(s(a), PUI, 0, s(b), CB, WALL + 0.06, C.cream);
  for (const y of [4.75, 7.75, 10.45]) k.block(L, y - 0.15, 0, R, y, WALL + 0.06, C.cream);
  AX.forEach((x) => FL.forEach(([y0, y1], f) => {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.5, top: { cols: 1 }, frame: 0.09 });
    k.mat('pleister');
    for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.07) - 0.07, y0, WALL, x + sx * (WW / 2 + 0.07) + 0.07, y1, WALL + 0.05, C.cream);
    k.block(x - WW / 2 - 0.16, y1, WALL, x + WW / 2 + 0.16, y1 + 0.18, WALL + 0.07, C.cream);
    if (f < 2) k.slab([[x - WW / 2 - 0.2, y1 + 0.18], [x + WW / 2 + 0.2, y1 + 0.18], [x, y1 + 0.45]], WALL, WALL + 0.09, C.creamD);
  }));
  // kroonlijst
  k.block(L, CB, 0, R, TOP - 0.2, WALL + 0.06, C.cream);
  for (let i = 0; i <= 8; i++) { const x = s(0.2 + ((W - 0.4) * i) / 8); k.block(x - 0.07, CB + 0.05, WALL + 0.06, x + 0.07, TOP - 0.25, WALL + 0.22, C.creamD); }
  k.ledge(L - 0.05, R + 0.05, TOP - 0.2, prof([[0.2, 0.06], [0.42, 0.14]]), C.cream);
  roofBack(L, R, TOP, TOP + 0.05, 3.0, '3a3a3c', { uit: 0 });
  // crème winkelpui: hoofdgestel met tandlijst, pilasters met consoles
  k.block(L, PUI - 0.55, 0, R, PUI, WALL + 0.2, C.pui);
  for (let x = L + 0.1; x < R - 0.05; x += 0.16) k.block(x, PUI - 0.5, WALL + 0.2, x + 0.08, PUI - 0.38, WALL + 0.25, C.creamD);
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.28, 0.06], [0.34, 0.12]]), C.pui);
  const PIL = [0, 1.25, 3.05, 4.85, W - 0.2];
  for (const a of PIL) {
    k.block(s(a), 0.5, 0, s(a + 0.2), PUI - 0.55, WALL + 0.12, C.pui);
    k.block(s(a) - 0.02, PUI - 1.05, WALL + 0.12, s(a + 0.2) + 0.02, PUI - 0.55, WALL + 0.24, C.creamD);
  }
  // groene deur met bovenlicht (nr. 33)
  k.pane(s(0.72), 0.5, PUI - 0.55, 0.95, { z: WALL - 0.04, colour: C.door, glass: '2c3432', frame: 0.08, panel: 2.6, panelColour: C.door, transom: 2.75 });
  // drie winkelvakken met witte rolluiken (dicht)
  for (let i = 0; i < 3; i++) {
    const a = PIL[i + 1] + 0.2, b = (PIL[i + 2] ?? W - 0.2), x0 = s(a), x1 = s(b);
    k.mat('schrijnwerk').block(x0, 0.55, WALL - 0.06, x1, PUI - 0.6, WALL - 0.04, C.shut);
    for (let y = 0.7; y < PUI - 0.65; y += 0.12) k.block(x0, y, WALL - 0.04, x1, y + 0.02, WALL - 0.035, C.shutD);
    // donkerblauw zonnescherm
    k.add([[x0 + 0.05, PUI - 0.6, WALL + 0.1], [x1 - 0.05, PUI - 0.6, WALL + 0.1], [x1 - 0.05, PUI - 1.3, WALL + 0.7], [x0 + 0.05, PUI - 1.3, WALL + 0.7]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.navy);
  }
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.12, C.base);
}

// ════════════════════════════ westwand ════════════════════════════

// ── Oude Kijk in 't Jatstraat 32 (BAG 0014100010956499, 1915; 3D BAG voorgevel 7,3 aan de randen, 10,2 in het
//    midden): zwarte natuurstenen winkelpui met een strook glas-in-lood boven de etalage en rechts een koperkleurige
//    deur; baksteen bovenbouw met drie hoge vensters in crème kozijnen onder witte strekken met schelpvormige
//    boogvelden; daarboven lagere vensters en een middenopbouw tot de nok. Mapillary 466337077786865 (2020-05-24,
//    schuin): indeling van pui en eerste verdieping gezien; tweede verdieping en opbouw geschat. Opschrift BLACK &
//    BLOOM (gezien op 466337). ──
const g32 = gevel('0014100010956499', [-313.2, -1.2], [-315.4, -6.1]);
{
  k.node('ok32-voor');
  const W = g32.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8c4433', cream: 'e6d7a6', frame: 'f0ece0', glass: '2a3035', stone: 'eeebe3', black: '1b1c1d', lead: '8a826e', copper: '8a4b2a', roof: '3a3a3c' };
  const PUI = 3.7, G = 8.6, AX = [1.0, 2.68, 4.36].map(s), WW = 1.05, F1 = [4.3, 6.6], F2 = [7.0, 8.3];
  k.mat('baksteen').slab(rect(L, PUI, R, G), 0, WALL, C.brick, { holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]) });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.cream, glass: C.glass, cols: 2, transom: F1[1] - 0.6, top: { cols: 1 }, frame: 0.1 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.cream, glass: C.glass, cols: 2, frame: 0.1 });
    k.mat('natuursteen');
    k.block(x - WW / 2 - 0.03, F1[0] - 0.07, 0, x + WW / 2 + 0.03, F1[0], WALL + 0.05, C.stone);
    k.block(x - WW / 2 - 0.03, F2[0] - 0.07, 0, x + WW / 2 + 0.03, F2[0], WALL + 0.05, C.stone);
    // witte strek met schelpvormig boogveld
    k.arch(x, F1[1] + 0.02, WW + 0.1, 0.35, 0.12, WALL, WALL + 0.05, C.stone, { n: 8 });
    k.slab([[x - WW / 2 - 0.05, F1[1] + 0.02], [x + WW / 2 + 0.05, F1[1] + 0.02], ...k.roundTop(x, F1[1] + 0.02, WW + 0.1, { rise: 0.35, n: 8 }).reverse()], WALL, WALL + 0.02, C.cream);
    for (const a of [-0.6, -0.2, 0.2, 0.6]) k.block(x + a * 0.4 - 0.012, F1[1] + 0.03, WALL + 0.02, x + a * 0.4 + 0.012, F1[1] + 0.3 - Math.abs(a) * 0.1, WALL + 0.035, C.stone);
  }
  // gootlijst en middenopbouw tot de nok
  k.mat('pleister');
  k.block(L, G, 0, R, G + 0.2, WALL + 0.06, C.stone);
  k.ledge(L - 0.04, R + 0.04, G + 0.2, prof([[0.12, 0.06], [0.3, 0.14]]), C.stone);
  roofBack(L, R, G + 0.34, 10.2, 3.0, C.roof, { uit: 0.35 });
  // zwarte natuurstenen pui met glas-in-loodstrook
  k.mat('natuursteen');
  k.block(L, 2.95, 0, R, PUI, WALL + 0.1, C.black);
  for (const [a, b] of [[0, 0.3], [W - 0.95, W - 0.85], [W - 0.12, W]]) k.block(s(a), 0, 0, s(b), 2.95, WALL + 0.1, C.black);
  k.block(s(0.3), 0, 0, s(W - 0.95), 0.4, WALL + 0.08, C.black);
  k.pane(s((0.3 + W - 0.95) / 2), 2.25, 2.95, W - 1.25, { z: WALL - 0.02, colour: '2a201c', glass: C.lead, cols: 8, rows: 2, bar: 0.012, frame: 0.05 });
  k.pane(s((0.3 + W - 0.95) / 2), 0.4, 2.25, W - 1.25, { z: WALL - 0.03, colour: '2a201c', glass: '30363a', frame: 0.06 });
  k.pane(s(W - 0.48), 0.05, 2.95, 0.74, { z: WALL - 0.05, colour: C.copper, glass: '2b2e30', frame: 0.08, transom: 2.4 });
  merkBord(k, 'Black & Bloom', { x: s((0.3 + W - 0.95) / 2), y: 3.12, z: WALL + 0.1, w: 2.4, h: 0.32, tekst: 'BLACK & BLOOM', bord: false, fg: 'efe8d6', font: 'playfair', depth: 0.012 });
}

save('oude-kijk-in-t-jatstraat-2', k, [
  { knoop: 'ok482-voor', bag: '0014100010913482', gevel: g482 },
  { knoop: 'ok53-voor', bag: '0014100010934634', gevel: g53 },
  { knoop: 'ok37-voor', bag: '0014100010955900', gevel: g37 },
  { knoop: 'ok37-strook', bag: '0014100010955900', gevel: gP37 },
  { knoop: 'ok35-voor', bag: '0014100010944408', gevel: g35 },
  { knoop: 'ok33-voor', bag: '0014100010927598', gevel: g33 },
  { knoop: 'ok32-voor', bag: '0014100010956499', gevel: g32 },
], { bron: 'docs/panden/oude-kijk-in-t-jatstraat-2.md', append: true });
for (const [n, g] of Object.entries({ g482, g53, g37, gP37, g35, g33, g32 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
