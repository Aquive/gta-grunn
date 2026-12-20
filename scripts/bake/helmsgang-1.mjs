// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Helmsgang, plak 1 (docs/panden/helmsgang-1.md): Oosterstraat 7 (King Döner 050, crème stuc met overstek), 9 (baksteen met
// drie hoge segmentboogvensters en houten pui; Multea Choice) en 11/11a (witte stucgevel RCE 18600 + smal donkergrijs pand,
// Kuro by Konbu / Konbu Jiro). Tussen 7 en 9 ligt het gangetje de Helmsgang (2,6 m).
// Bakken: node scripts/bake/helmsgang-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// s = afstand vanaf de linkerhoek gezien vanaf de straat. Maten uit Mapillary 759835874691973, 4219941271396856 (nr. 7),
// 792928648032168, 135760938598251 (nr. 9, 11) op de BAG-breedte geschaald; zie de doc voor gezien vs geschat.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Gat met segmentboogkop: onderkant y0, aanzet y1, rise = boogpijl. */
const boog = (x0, x1, y0, y1, rise) => [[x0, y0], [x1, y0], ...k.roundTop((x0 + x1) / 2, y1, x1 - x0, { rise }).reverse()];

/** Dakvlak achter de kroonlijst, ≥ 2 m diep zodat de schil de dakhelling volgt (fitShells). */
function dak(L, R, y0, top, col = '3a3a3d', diep = 3.2) {
  k.mat('dak').add([[L, y0, WALL + 0.25], [R, y0, WALL + 0.25], [R, top, WALL - diep + 0.6], [L, top, WALL - diep + 0.6], [L, y0, -diep], [R, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
}

// ═══ Oosterstraat 7 (BAG 0014100010904126, 5,76 m, BAG-hoogte 12,2 m): King Döner 050 ═══
// Foto 2020: witte reclamebalk met donkerblauwe letters boven een grijs rolluik, de eerste verdieping steekt als blinde
// crème doos over de zaak, daarboven drie smalle ramen met donkerblauwe kozijnen, witte kroonlijst, donker dak.
const g7 = gevel('0014100010904126', [170.7, 146.6], [168.7, 141.2]);
{
  k.node('o7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { cream: 'd6c59a', wit: 'ece9e0', witSchaduw: 'cfccc2', blauw: '25306e', grijs: '8a8d92', rolluik: '7d8084', glas: '2d3a46', roede: '1d2b6a' };
  const FASCIA = [3.05, 3.95], BAY = [3.95, 6.75], BAYZ = 0.5, RAMEN = [7.35, 9.35], CORN = 10.75;
  // tweede en derde verdieping: crème stuc met drie smalle ramen
  const ax = [0.95, 2.88, 4.8], ww = 0.95;
  k.mat('pleister').slab(rect(L, BAY[1], R, CORN), 0, WALL, C.cream, { holes: ax.map((x) => rect(s(x - ww / 2), RAMEN[0], s(x + ww / 2), RAMEN[1])) });
  for (const x of ax) {
    k.pane(s(x), RAMEN[0], RAMEN[1], ww, { z: WALL - 0.1, colour: C.blauw, glass: C.glas, cols: 2, rows: 1, transom: RAMEN[1] - 0.55, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.mat('natuursteen').block(s(x - ww / 2) - 0.07, RAMEN[0] - 0.1, WALL - 0.01, s(x + ww / 2) + 0.07, RAMEN[0], WALL + 0.07, C.wit);
  }
  // eerste verdieping: blinde doos die 0,5 m over de zaak steekt (foto: onderkant schuin zichtbaar)
  k.mat('pleister').block(L, BAY[0], WALL - 0.02, R, BAY[1], WALL + BAYZ, C.cream);
  k.block(L - 0.02, BAY[1], WALL - 0.02, R + 0.02, BAY[1] + 0.12, WALL + BAYZ + 0.08, C.wit); // afdeklijst
  // begane grond: witte pilasters, grijs rolluik en de reclamebalk
  k.block(L, 0, 0, R, FASCIA[0], WALL, '4a4d52');
  k.block(L, 0, WALL - 0.02, L + 0.42, FASCIA[0], WALL + 0.14, C.wit);
  k.block(R - 0.42, 0, WALL - 0.02, R, FASCIA[0], WALL + 0.14, C.wit);
  k.mat('ijzer').block(L + 0.42, 0.12, WALL + 0.02, R - 0.42, FASCIA[0], WALL + 0.07, C.rolluik);
  for (let y = 0.35; y < FASCIA[0]; y += 0.32) k.block(L + 0.42, y, WALL + 0.07, R - 0.42, y + 0.025, WALL + 0.085, '6a6d71'); // lamellen
  k.mat('natuursteen').block(L, 0, WALL - 0.02, R, 0.12, WALL + 0.14, '8c8a84'); // drempel
  k.mat('pleister').block(L - 0.03, FASCIA[0], WALL - 0.02, R + 0.03, FASCIA[1], WALL + 0.34, C.wit); // balk
  k.block(L - 0.06, FASCIA[1], WALL - 0.02, R + 0.06, FASCIA[1] + 0.07, WALL + 0.42, C.wit);
  k.mat('neon');
  letters(k, 'King Döner 050', 0, (FASCIA[0] + FASCIA[1]) / 2 + 0.07, WALL + 0.34, W - 0.9, 0.5, { font: 'archivoBlack', colour: C.blauw, depth: 0.025, slant: 0.12 });
  k.mat('schrijnwerk').block(-1.95, FASCIA[0] + 0.12, WALL + 0.34, 1.95, FASCIA[0] + 0.145, WALL + 0.36, C.blauw); // streep onder de tekst
  // kroonlijst en dak
  k.mat('pleister').ledge(L - 0.08, R + 0.08, CORN, prof([[0.12, 0.08], [0.3, 0.12], [0.42, 0.14]]), C.wit);
  dak(L, R, CORN + 0.34, 12.25, '3b3c40');
  // uithangbord King Döner (wit, blauwe tekst, gouden kroon), loodrecht op de gevel bij de linkerhoek
  merkUithang(k, 'King Döner', { x: s(0.3), y: 5.0, z: WALL + BAYZ, w: 0.95, h: 0.95, d: 0.08, uit: 0.02, tekst: 'King\nDöner\n050', fg: C.blauw, bg: 'f2efe6', font: 'archivoBlack', frac: 0.32 });
  const kroon = (side) => k.at({ x: s(0.3) + side * 0.045, y: 5.95, z: WALL + BAYZ + 0.5, yaw: (side * Math.PI) / 2 }, () => {
    k.mat('neon').slab([[-0.2, 0], [0.2, 0], [0.24, 0.17], [0.1, 0.09], [0, 0.22], [-0.1, 0.09], [-0.24, 0.17]], 0, side * 0.012 + 0.012, 'e0a526', { sides: false });
  });
  kroon(1); kroon(-1);
}

// ═══ Oosterstraat 9 (BAG 0014100010951641, 6,32 m, 9,9 m): baksteen, drie segmentboogvensters, houten pui ═══
// Foto 2020: leegstaande zaak (TE HUUR); OSM 2024: Multea Choice (bubbletea) → naam geschat op de fascia.
const g9 = gevel('0014100010951641', [174.1, 154.9], [171.6, 149.1]);
{
  k.node('o9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6e3425', brickDark: '4d2219', wit: 'e4e1d6', hout: '3a2419', houtLicht: '4d3224', glas: '2c3640', tegel: 'e6e8e2', steen: '8e8b84', dak: '34363a' };
  const PUI = 3.95, CORN = 8.55;
  const pier = 0.55, mid = 0.5, ww = (W - 2 * pier - 2 * mid) / 3;
  const wx = [0, 1, 2].map((i) => [pier + i * (ww + mid), pier + i * (ww + mid) + ww]);
  const SILL = 4.2, SPR = 6.4, RISE = 0.5;
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes: wx.map(([a, b]) => boog(s(a), s(b), SILL, SPR, RISE)) });
  for (const [a, b] of wx) {
    const xc = s((a + b) / 2);
    k.pane(xc, SILL, SPR, b - a, { z: WALL - 0.1, colour: C.wit, glass: C.glas, cols: 1, rows: 2, transom: SPR - 0.4, frame: 0.08, arched: RISE });
    k.mat('natuursteen').block(s(a) - 0.1, SILL - 0.14, WALL - 0.01, s(b) + 0.1, SILL, WALL + 0.09, C.wit); // dorpel
    k.arch(xc, SPR, b - a + 0.1, RISE, 0.12, WALL - 0.01, WALL + 0.05, C.wit); // gepleisterde strek rond de boog
  }
  k.mat('baksteen').block(L, PUI, WALL - 0.02, R, PUI + 0.18, WALL + 0.05, C.brickDark); // band boven de pui
  // kroonlijst (wit, met klossen) en dak
  k.mat('natuursteen').ledge(L - 0.08, R + 0.08, CORN, prof([[0.1, 0.08], [0.24, 0.1], [0.38, 0.1], [0.46, 0.16]]), C.wit);
  for (let x = L + 0.15; x < R; x += 0.42) k.block(x, CORN - 0.2, WALL, x + 0.14, CORN, WALL + 0.17, C.wit);
  dak(L, R, CORN + 0.36, 9.95, C.dak);
  // pui: gladde witte tegelpilasters op een steensokkel, donkerbruin houtwerk, fascia
  k.mat('baksteen').block(L, 0, 0, R, PUI, WALL, C.brickDark);
  k.mat('natuursteen');
  k.block(L, 0, WALL - 0.02, L + 0.6, 0.55, WALL + 0.14, C.steen); k.block(R - 0.6, 0, WALL - 0.02, R, 0.55, WALL + 0.14, C.steen);
  k.mat('schrijnwerk');
  for (let y = 0.55; y < 3.1; y += 0.14) { k.block(L + 0.04, y, WALL - 0.02, L + 0.5, y + 0.12, WALL + 0.11, C.tegel); k.block(R - 0.5, y, WALL - 0.02, R - 0.04, y + 0.12, WALL + 0.11, C.tegel); }
  const FAS = [3.15, 3.85];
  k.mat('schrijnwerk').block(L, FAS[0], WALL - 0.02, R, FAS[1], WALL + 0.22, '33201a');
  k.mat('natuursteen').block(L - 0.04, FAS[1], WALL - 0.02, R + 0.04, FAS[1] + 0.1, WALL + 0.3, C.wit);
  // deur links (paneel + glas), etalage met roeden, smalle zijruit rechts
  k.pane(s(1.15), 0.5, 3.1, 0.95, { z: WALL, colour: C.hout, glass: '262e36', cols: 1, rows: 2, transom: 2.25, top: { cols: 2, rows: 1 }, frame: 0.1, panel: 1.3, panelColour: C.houtLicht });
  k.pane(s(3.4), 0.9, 3.1, 3.0, { z: WALL, colour: C.hout, glass: C.glas, cols: 3, rows: 1, transom: 2.35, top: { cols: 6, rows: 1 }, frame: 0.1 });
  k.block(s(1.9), 0.5, WALL - 0.02, s(4.9), 0.9, WALL + 0.14, C.houtLicht); // onderpaneel etalage
  k.pane(s(5.4), 0.5, 3.1, 0.55, { z: WALL, colour: C.hout, glass: C.glas, cols: 1, rows: 1, transom: 2.35, frame: 0.08 });
  k.mat('natuursteen').block(s(0.45), 0, WALL + 0.0, s(1.9), 0.25, WALL + 0.55, C.steen); // stoep vóór de deur
  k.block(s(0.45), 0.25, WALL, s(1.9), 0.5, WALL + 0.3, C.steen);
  // naam op de fascia (geschat, OSM 2024)
  k.mat('neon');
  letters(k, 'MULTEA CHOICE', s(W / 2 + 0.3), (FAS[0] + FAS[1]) / 2, WALL + 0.22, 3.8, 0.4, { font: 'archivo', colour: 'e8dcb4', depth: 0.02 });
}

// ═══ Oosterstraat 11 / 11a (BAG 0014100010944565, 9,39 m, 11,1 m): witte stucgevel (RCE 18600) + smal donkergrijs pand ═══
// links (zuid) het witte pand 11 (6,2 m), rechts (noord) het donkergrijze 11a (3,2 m) naast het gangetje/nr. 9.
// Foto 2020: Te huur; OSM 2025: Kuro by Konbu (nr. 11), Konbu Jiro (nr. 11a) → namen geschat.
const g11 = gevel('0014100010944565', [177.7, 163.6], [173.7, 155.1]);
{
  k.node('o11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wit: 'e9e6dc', witLijst: 'f2efe6', witSchaduw: 'cdc9bd', grijs: '484c50', grijsLicht: '62666a', kozijn: 'ece8dc', glas: '2c3640', steen: '8e8b84', deur: 'ebe8de', dak: '3a3b3f' };
  const WB = 6.2; // breedte wit deel
  const G0 = 3.65, F1 = [4.35, 6.85], F2 = [7.75, 10.05], CORN = 10.25;
  // — wit pand: twee traveeën —
  const dX = [0.4, 1.7], wX = [2.9, 5.6]; // deurtravee, winkeltravee
  const gaten = [rect(s(dX[0]), 0.7, s(dX[1]), 3.05), rect(s(wX[0]), 0.65, s(wX[1]), 3.15),
    rect(s(0.85), F1[0], s(2.25), F1[1]), rect(s(3.45), F1[0], s(5.05), F1[1]), rect(s(0.85), F2[0], s(2.25), F2[1]), rect(s(3.45), F2[0], s(5.05), F2[1])];
  k.mat('pleister').slab(rect(L, 0, s(WB), CORN), 0, WALL, C.wit, { holes: gaten });
  // ramen: schuifraam-indeling, witte omlijsting; eerste verdieping met rijke lateien
  for (const [x0, x1] of [[0.85, 2.25], [3.45, 5.05]]) {
    for (const [fl, y0, y1] of [['1', F1[0], F1[1]], ['2', F2[0], F2[1]]]) {
      k.pane(s((x0 + x1) / 2), y0, y1, x1 - x0, { z: WALL - 0.1, colour: C.kozijn, glass: C.glas, cols: 2, rows: 2, transom: y1 - 0.65, top: { cols: 2, rows: 1 }, frame: 0.08 });
      k.mat('pleister').block(s(x0) - 0.12, y0 - 0.12, WALL - 0.01, s(x1) + 0.12, y0, WALL + 0.1, C.witLijst);
      k.block(s(x0) - 0.14, y1, WALL - 0.01, s(x1) + 0.14, y1 + (fl === '1' ? 0.34 : 0.2), WALL + (fl === '1' ? 0.14 : 0.08), C.witLijst);
      for (const sx of [s(x0) - 0.12, s(x1)]) k.block(sx, y0, WALL - 0.01, sx + 0.12, y1, WALL + 0.05, C.witLijst);
    }
  }
  // deurtravee: pilasters met hoofdgestel op bladconsoles (RCE), deur met bovenlicht, stoep van drie treden
  k.mat('pleister');
  for (const sx of [dX[0] - 0.22, dX[1]]) k.block(s(sx), 0.5, WALL - 0.01, s(sx + 0.22), 3.1, WALL + 0.12, C.witLijst);
  k.block(s(dX[0] - 0.35), 3.05, WALL - 0.01, s(dX[1] + 0.35), 3.45, WALL + 0.2, C.witLijst); // hoofdgestel
  for (const sx of [dX[0] - 0.2, dX[1] - 0.02]) k.block(s(sx), 2.55, WALL - 0.01, s(sx + 0.22), 3.05, WALL + 0.17, C.witSchaduw); // consoles
  k.pane(s((dX[0] + dX[1]) / 2), 0.7, 3.05, dX[1] - dX[0], { z: WALL - 0.04, colour: C.deur, glass: '1d252c', cols: 1, rows: 1, transom: 2.3, frame: 0.08, panel: 1.3, panelColour: C.deur });
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(s(dX[0] - 0.35), 0.0 + i * 0.23, WALL - 0.01, s(dX[1] + 0.35), 0.23 + i * 0.23, WALL + 0.95 - i * 0.3, C.steen);
  // winkeltravee: witte etalagelijst met bruine roeden (te huur)
  k.pane(s((wX[0] + wX[1]) / 2), 0.65, 3.15, wX[1] - wX[0], { z: WALL - 0.04, colour: C.kozijn, glass: '3a4650', cols: 3, rows: 1, transom: 2.35, top: { cols: 6, rows: 1 }, frame: 0.09 });
  k.mat('pleister').block(s(wX[0]) - 0.12, 0.45, WALL - 0.01, s(wX[1]) + 0.12, 0.65, WALL + 0.1, C.witLijst);
  // waterlijst en kroonlijst met consoles
  k.ledge(L - 0.04, s(WB), G0 + 0.35, prof([[0.1, 0.06], [0.16, 0.08]]), C.witLijst);
  k.ledge(L - 0.1, s(WB) + 0.04, CORN, prof([[0.14, 0.1], [0.3, 0.14], [0.46, 0.18]]), C.witLijst);
  for (let x = L + 0.2; x < s(WB) - 0.1; x += 0.55) k.block(x, CORN - 0.28, WALL, x + 0.16, CORN, WALL + 0.26, C.witSchaduw);
  dak(L, s(WB) + 0.04, CORN + 0.42, 11.1, C.dak);
  // naam Kuro by Konbu (geschat, OSM 2025): donkere letters op de lijst boven de etalage
  k.mat('neon');
  letters(k, 'KURO by Konbu', s((wX[0] + wX[1]) / 2), 3.4, WALL + 0.02, 2.6, 0.26, { font: 'archivo', colour: '2b2b2d', depth: 0.02 });

  // — donkergrijs pand 11a (rechts): witte dubbele deur, donkere lijst, groot venster, fronton —
  const x0 = WB + 0.0, GW = W - WB;
  const gs = (v) => s(x0 + v);
  k.mat('pleister').slab([[gs(0), 0], [gs(GW), 0], [gs(GW), 6.1], [gs(GW / 2), 6.95], [gs(0), 6.1]], 0, WALL, C.grijs,
    { holes: [rect(gs(0.35), 0.45, gs(2.3), 2.75), rect(gs(0.5), 3.95, gs(2.7), 5.9)] });
  k.pane(gs(1.32), 0.45, 2.75, 1.95, { z: WALL - 0.05, colour: C.deur, glass: '20262c', cols: 2, rows: 1, transom: 1.95, top: { cols: 2, rows: 1 }, frame: 0.1, panel: 1.0, panelColour: C.deur });
  k.pane(gs(1.6), 3.95, 5.9, 2.2, { z: WALL - 0.1, colour: C.grijsLicht, glass: C.glas, cols: 2, rows: 2, transom: 5.2, top: { cols: 2, rows: 1 }, frame: 0.09 });
  k.mat('pleister');
  k.block(gs(0), 2.85, WALL - 0.02, gs(GW), 3.55, WALL + 0.16, C.grijsLicht); // fascia
  k.block(gs(0) - 0.02, 3.55, WALL - 0.02, gs(GW) + 0.02, 3.65, WALL + 0.22, C.witLijst);
  k.block(gs(0), 0, WALL - 0.02, gs(0.3), 2.85, WALL + 0.1, C.grijsLicht); k.block(gs(2.3), 0, WALL - 0.02, gs(GW), 2.85, WALL + 0.1, C.grijsLicht); // pilasters
  k.ledge(gs(0) - 0.05, gs(GW) + 0.05, 6.1, prof([[0.1, 0.08], [0.2, 0.1]]), C.witLijst);
  k.ledgeAlong(gs(0), 6.2, gs(GW / 2), 7.05, prof([[0.08, 0.06], [0.14, 0.08]]), C.witLijst);
  k.ledgeAlong(gs(GW / 2), 7.05, gs(GW), 6.2, prof([[0.08, 0.06], [0.14, 0.08]]), C.witLijst);
  dak(gs(0), gs(GW), 6.2, 8.4, C.dak, 2.6);
  // naam Konbu Jiro (geschat, OSM 2025)
  k.mat('neon');
  letters(k, 'KONBU JIRO', gs(GW / 2), 3.2, WALL + 0.16, 2.6, 0.3, { font: 'archivo', colour: 'ece8dc', depth: 0.02 });
}

const delen = [
  { knoop: 'o7-voor', bag: '0014100010904126', gevel: g7 },
  { knoop: 'o9-voor', bag: '0014100010951641', gevel: g9 },
  { knoop: 'o11-voor', bag: '0014100010944565', gevel: g11 },
];
save('helmsgang-1', k, delen, { bron: 'docs/panden/helmsgang-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
