// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat, plak 6 (oostwand, nrs 61 t/m 53; kijkt naar WZW), docs/panden/oude-boteringestraat-6.md:
//  · 61 (BAG 0014100010941646): smal bakstenen huis met boogvensters,
//  · 59 (0014100010909151): art-nouveaugevel (1897) met houten erker en pinakel-topgevel,
//  · 57 (0014100010917770): drie traveeën bruine baksteen met okergele kozijnen en boogramen,
//  · 55 (0014100010948860): 1936, donkere baksteen met witte erker en etalage,
//  · 53 (0014100010923201): crème gestuct pand met salmon kozijnen en Metamorfose-pui.
// Niet gebakken: Oude Boteringestraat 52 / Havenstraat 1-2 (0014100010916147), 60 / Boteringeplaats 3-1 (0014100010923199):
// de westwand is alleen op extreem grazende foto's te zien (geen gevelbreedte afleesbaar).
// Bakken: node scripts/bake/oude-boteringestraat-6.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden),
// y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Gat met rondboog bovenin. */
const archHole = (xc, y0, w, yTop, rise = w * 0.5) => [[xc - w / 2, y0], [xc + w / 2, y0], ...k.roundTop(xc, yTop, w, { rise, n: 8 }).reverse()];
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Venster in een gat: kozijn + glas, met een dorpel eronder. */
const win = (x, y0, y1, w, o = {}) => k.pane(x, y0, y1, w, { z: WALL - 0.06, frame: 0.07, ...o });
const sill = (x, y, w, col) => k.mat('natuursteen').block(x - w / 2 - 0.06, y - 0.09, 0, x + w / 2 + 0.06, y, WALL + 0.07, col);

// ── Oude Boteringestraat 61 (BAG 0014100010941646, 3,6 m, 1915): smal huis tussen 63 en 59. Gezien schuin (Mapillary
//    842258376374443, 287307903058736, 2988697714683488): twee boogvensters op de eerste verdieping, twee
//    rechthoekige vensters erboven met witte strekken, witte kroonlijst. Begane grond (grotendeels achter een bus)
//    geschat. ──
const g61 = gevel('0014100010941646', [-198.0, -129.0], [-196.3, -125.8]);
{
  k.node('ob61-voor');
  const W = g61.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4c241c', trim: 'cfc6ad', glass: '2b3438', frame: 'e9e5d8', door: '2a1d18' };
  const EAVE = 8.5;
  const holes = [
    rect(s(0.25), 0.15, s(1.25), 2.6), // voordeur (geschat)
    rect(s(1.65), 0.9, s(3.2), 2.7), // raam begane grond (geschat)
    archHole(s(0.95), 3.9, 1.0, 5.3, 0.4), archHole(s(2.65), 3.9, 1.0, 5.3, 0.4),
    rect(s(0.45), 6.3, s(1.4), 8.0), rect(s(2.2), 6.3, s(3.15), 8.0),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('schrijnwerk').pane(s(0.75), 0.15, 2.6, 1.0, { z: WALL - 0.06, colour: '3a2a22', glass: '15171a', panel: 1.5, panelColour: '3a2a22', frame: 0.07 });
  win(s(2.425), 0.9, 2.7, 1.55, { colour: C.frame, glass: C.glass, cols: 2, rows: 2 });
  for (const c of [0.95, 2.65]) {
    win(s(c), 3.9, 5.7, 1.0, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, arched: 0.4 });
    k.mat('natuursteen').arch(s(c), 5.3, 1.0, 0.4, 0.12, 0, WALL + 0.04, C.trim);
  }
  for (const [a, b] of [[0.45, 1.4], [2.2, 3.15]]) {
    win(s((a + b) / 2), 6.3, 8.0, b - a, { colour: C.frame, glass: C.glass, cols: 2, rows: 3 });
    sill(s((a + b) / 2), 6.3, b - a, C.trim);
    k.mat('natuursteen').block(s(a) - 0.1, 8.0, 0, s(b) + 0.1, 8.2, WALL + 0.04, C.trim);
  }
  k.mat('natuursteen').block(L, 3.2, 0, R, 3.4, WALL + 0.05, C.trim); // waterlijst boven de begane grond
  k.ledge(L - 0.05, R + 0.05, EAVE - 0.1, prof([[0.08, 0.06], [0.2, 0.14], [0.3, 0.25]]), C.trim, { ends: true });
  roofBack(L + 0.1, R - 0.1, EAVE + 0.15, 10.3, 3.5, '3a3f45', { uit: 0.25 });
}

// ── Oude Boteringestraat 59 (BAG 0014100010909151, 5,8 m, 1897): art-nouveaugevel in rode baksteen met zandsteen: twee
//    deuren met fronton en bovenlicht-arcade, twee boogvensters, grote driezijdige houten erker (donkerrood met
//    crèmekleurige borstweringen) op een stenen console, hoge topgevel met trapjes en pinakel. Gezien (Mapillary
//    842258376374443, 2988697714683488, 825178834787794, 371635887602311; schuin): verhoudingen ± 0,3 m. ──
const g59 = gevel('0014100010909151', [-196.3, -125.8], [-193.6, -120.7]);
{
  k.node('ob59-voor');
  const W = g59.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '552219', stone: 'c3b48f', stoneD: '9a8c6c', wood: '5a1714', cream: 'd9c79c', glass: '2a3236', door: '5a1c16' };
  const GAB = 9.6;
  const outline = [[L, 0], [R, 0], [R, GAB], [R - 0.55, GAB], [R - 0.55, 10.5], [R - 1.1, 10.5], [R - 1.1, 11.3], [0.25, 12.5],
    [L + 1.1, 11.3], [L + 1.1, 10.5], [L + 0.55, 10.5], [L + 0.55, GAB], [L, GAB]];
  const holes = [
    rect(s(0.3), 0.2, s(1.2), 2.75), rect(s(4.6), 0.2, s(5.5), 2.75), // twee deuren
    archHole(s(2.1), 0.85, 1.05, 3.0, 0.5), archHole(s(3.75), 0.85, 1.05, 3.0, 0.5), // twee boogvensters
    archHole(s(0.75), 3.9, 0.7, 4.5, 0.3), archHole(s(5.05), 3.9, 0.7, 4.5, 0.3), // bovenlichten boven de deuren
    rect(s(0.35), 5.0, s(1.15), 7.4), rect(s(0.35), 8.0, s(1.15), 9.0), // vensters links
    rect(s(4.5), 5.0, s(5.4), 6.6), rect(s(4.5), 8.0, s(5.4), 9.0),
    rect(s(2.4), 10.0, s(3.4), 11.2), // topgevelvenster
  ];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  k.mat('natuursteen');
  k.block(L, 0, 0, R, 0.55, WALL + 0.05, C.stoneD); // hardstenen plint
  k.block(L, 3.3, 0, R, 3.5, WALL + 0.05, C.stone); // waterlijst
  k.block(L, 7.7, 0, R, 7.85, WALL + 0.04, C.stone); // band
  k.block(L, GAB - 0.05, 0, R, GAB + 0.1, WALL + 0.08, C.stone); // kroonband onder de top
  for (const [c, w] of [[0.75, 0.9], [5.05, 0.9]]) { // fronton boven de deuren
    k.slab([[s(c) - 0.7, 3.0], [s(c) + 0.7, 3.0], [s(c), 3.75]], 0, WALL + 0.12, C.stone);
  }
  for (const c of [0.75, 5.05]) {
    k.mat('schrijnwerk').pane(s(c), 0.2, 2.75, 0.9, { z: WALL - 0.06, colour: C.door, glass: '15171a', panel: 1.6, panelColour: C.door, frame: 0.07 });
    win(s(c), 3.9, 4.8, 0.7, { colour: C.wood, glass: C.glass, cols: 2, rows: 2, arched: 0.3 });
  }
  for (const c of [2.1, 3.75]) {
    win(s(c), 0.85, 3.5, 1.05, { colour: C.cream, glass: C.glass, cols: 2, rows: 4, transom: 2.5, top: { cols: 2, rows: 1 }, arched: 0.5 });
    k.mat('natuursteen').arch(s(c), 3.0, 1.05, 0.5, 0.14, 0, WALL + 0.05, C.stone);
    sill(s(c), 0.85, 1.05, C.stoneD);
  }
  k.mat('natuursteen'); // pilasters tussen de ramen
  k.block(s(2.85) - 0.1, 0.55, 0, s(2.85) + 0.1, 3.3, WALL + 0.1, C.stone);
  win(s(0.75), 5.0, 7.4, 0.8, { colour: C.wood, glass: C.glass, cols: 2, rows: 4 });
  win(s(0.75), 8.0, 9.0, 0.8, { colour: C.wood, glass: C.glass, cols: 2, rows: 2 });
  win(s(4.95), 5.0, 6.6, 0.9, { colour: C.wood, glass: C.glass, cols: 2, rows: 3 });
  win(s(4.95), 8.0, 9.0, 0.9, { colour: C.wood, glass: C.glass, cols: 2, rows: 2 });
  win(s(2.9), 10.0, 11.2, 1.0, { colour: C.wood, glass: C.glass, cols: 2, rows: 2 });
  // erker: console, houten kast (drie vlakken), glaspartijen, dakje (foto: ± 3 m hoog, onderkant op ± 4,4 m)
  const ex = s(2.95), EW = 2.5, EZ = 0.75, EB = 4.5, ET = 7.6;
  k.mat('natuursteen').slab([[ex - 0.55, EB], [ex + 0.55, EB], [ex + 0.2, EB - 0.8], [ex - 0.2, EB - 0.8]], 0, 0.14 + EZ * 0.8, C.stoneD);
  k.mat('schrijnwerk');
  k.block(ex - EW / 2, EB, WALL, ex + EW / 2, EB + 0.8, WALL + EZ, C.wood); // onderbouw met crème panelen
  for (let i = 0; i < 3; i++) k.block(ex - EW / 2 + 0.15 + i * 0.75, EB + 0.15, WALL + EZ, ex - EW / 2 + 0.75 + i * 0.75, EB + 0.65, WALL + EZ + 0.03, C.cream);
  k.block(ex - EW / 2, EB + 0.8, WALL, ex - EW / 2 + 0.12, ET, WALL + EZ, C.wood);
  k.block(ex + EW / 2 - 0.12, EB + 0.8, WALL, ex + EW / 2, ET, WALL + EZ, C.wood);
  k.block(ex - EW / 2, EB + 0.8, WALL + EZ - 0.12, ex + EW / 2, EB + 0.95, WALL + EZ + 0.04, C.wood);
  k.block(ex - EW / 2, ET - 0.2, WALL, ex + EW / 2, ET, WALL + EZ + 0.06, C.wood);
  k.pane(ex, EB + 0.95, ET - 0.2, EW - 0.24, { z: WALL + EZ - 0.06, colour: C.wood, glass: C.glass, cols: 3, rows: 3, transom: ET - 0.9, top: { cols: 3, rows: 2 }, frame: 0.06 });
  for (const sd of [-1, 1]) k.pane(ex + sd * (EW / 2 - 0.02), EB + 0.95, ET - 0.2, EZ - 0.2, { z: WALL, colour: C.wood, glass: C.glass, cols: 1, rows: 3, frame: 0.05, depth: 0.05 });
  k.mat('dak').block(ex - EW / 2 - 0.08, ET, WALL, ex + EW / 2 + 0.08, ET + 0.25, WALL + EZ + 0.12, '3a2e28');
  // pinakel op de top, windveren langs de trapjes
  k.mat('baksteen').block(0.1, 12.2, -0.1, 0.4, 13.0, WALL + 0.0, C.brick);
  k.mat('natuursteen').turned(0.25, 12.9, 0.02, [[0, 0.2], [0.15, 0.16], [0.9, 0.06], [1.3, 0.0]], C.stone, { n: 6 });
  k.mat('natuursteen').block(L + 0.15, 11.05, 0, R - 0.15, 11.15, WALL + 0.04, C.stone);
  // dak: twee vlakken schuin naar achteren vanaf de topgevel
  k.mat('dak').add([[L + 0.1, GAB, WALL + 0.02], [0.25, 12.35, WALL + 0.02], [0.25, 12.35, -6], [L + 0.1, GAB, -6]], [[0, 1, 2, 3]], '3a3f45');
  k.add([[R - 0.1, GAB, WALL + 0.02], [R - 0.1, GAB, -6], [0.25, 12.35, -6], [0.25, 12.35, WALL + 0.02]], [[0, 1, 2, 3]], '3a3f45');
}

// ── Oude Boteringestraat 57 (BAG 0014100010917770, 6,8 m): drie traveeën bruine baksteen met okergele kozijnen,
//    twee boogramen en een boogdeur op de begane grond (ook oker), twee verdiepingen hoge vensters en een okergele
//    kroonlijst. Gezien frontaal-schuin (Mapillary 842258376374443, 207795497878529 en 825178834787794). Streepmarkiezen
//    van de bovenramen en de bloemen voor de gevel zijn niet nagebouwd. ──
const g57 = gevel('0014100010917770', [-193.6, -120.7], [-190.5, -114.7]);
{
  k.node('ob57-voor');
  const W = g57.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a321f', ochre: 'a98a2c', glass: '262d31', white: 'e9e3d2', stone: 'a09a8a' };
  const EAVE = 11.6, PITCH = W / 3, cx = (i) => s((i + 0.5) * PITCH);
  const F1 = [4.75, 7.7], F2 = [8.35, 11.0], GW = 1.2, VW = 1.15;
  const holes = [];
  for (let i = 0; i < 3; i++) {
    holes.push(i < 2 ? archHole(cx(i), 0.75, GW, 3.2, 0.45) : archHole(cx(i), 0.15, 1.1, 3.1, 0.45));
    holes.push(rect(cx(i) - VW / 2, F1[0], cx(i) + VW / 2, F1[1]));
    holes.push(rect(cx(i) - VW / 2, F2[0], cx(i) + VW / 2, F2[1]));
  }
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.05, C.stone); // plint
  for (let i = 0; i < 3; i++) {
    const x = cx(i);
    // okergele omlijsting (strook rond het gat) en witte schuiframen
    if (i < 2) {
      win(x, 0.75, 3.65, GW, { colour: C.white, glass: C.glass, cols: 2, rows: 4, transom: 2.5, top: { cols: 2, rows: 1 }, arched: 0.45 });
      k.mat('schrijnwerk').arch(x, 3.2, GW + 0.1, 0.45, 0.14, 0, WALL + 0.04, C.ochre);
      k.block(x - GW / 2 - 0.14, 0.75, 0, x - GW / 2, 3.2, WALL + 0.04, C.ochre);
      k.block(x + GW / 2, 0.75, 0, x + GW / 2 + 0.14, 3.2, WALL + 0.04, C.ochre);
    } else {
      k.mat('schrijnwerk').pane(x, 0.15, 3.1, 1.1, { z: WALL - 0.06, colour: C.ochre, glass: '15171a', panel: 2.2, panelColour: '1d1a18', frame: 0.1, arched: 0.45 });
      k.arch(x, 3.1, 1.1, 0.45, 0.16, 0, WALL + 0.05, C.ochre);
      k.block(x - 0.69, 0.15, 0, x - 0.55, 3.1, WALL + 0.05, C.ochre);
      k.block(x + 0.55, 0.15, 0, x + 0.69, 3.1, WALL + 0.05, C.ochre);
    }
    for (const [y0, y1] of [F1, F2]) {
      win(x, y0, y1, VW, { colour: C.ochre, glass: C.glass, cols: 2, rows: 4, transom: y1 - 0.8, top: { cols: 2, rows: 1 }, frame: 0.1 });
      sill(x, y0, VW, C.stone);
      k.mat('baksteen').arch(x, y1 + 0.02, VW + 0.1, 0.12, 0.2, 0, WALL + 0.03, '7a4a35'); // strek
    }
  }
  k.mat('natuursteen').block(L, 3.95, 0, R, 4.1, WALL + 0.04, C.stone); // waterlijst
  k.mat('schrijnwerk').ledge(L - 0.1, R + 0.1, EAVE - 0.35, prof([[0.1, 0.08], [0.24, 0.18], [0.38, 0.3], [0.5, 0.45]]), C.ochre, { ends: true });
  k.block(L - 0.1, EAVE + 0.1, 0, R + 0.1, EAVE + 0.55, WALL + 0.1, C.ochre); // dakrand
  roofBack(L + 0.1, R - 0.1, EAVE + 0.45, 13.6, 4, '3a3f45', { uit: 0.35 });
}

// ── Oude Boteringestraat 55 (BAG 0014100010948860, 5,8 m, 1936): donkerbruine baksteen met witte kozijnen, rechts een
//    twee verdiepingen hoge erker, links een enkel venster per verdieping, beneden een etalage met tochtroosterpoort
//    links en een betonnen luifel. Gezien schuin (Mapillary 328258015304094, 805217043725053, 2597992683838290). ──
const g55 = gevel('0014100010948860', [-190.5, -114.7], [-188.3, -109.3]);
{
  k.node('ob55-voor');
  const W = g55.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '3d211b', white: 'ece6d6', glass: '2a3236', iron: '1e2022' };
  const EAVE = 11.0, F1 = [4.7, 6.5], F2 = [7.9, 9.7], WL = [1.2, 2.0];
  const holes = [
    rect(s(0.3), 0.45, s(1.2), 3.1), // poortje links (tochtrooster)
    rect(s(1.45), 0.45, s(5.65), 3.15), // etalage
    rect(s(WL[0] - 0.05), F1[0], s(WL[1] + 0.05), F1[1]), rect(s(WL[0] - 0.05), F2[0], s(WL[1] + 0.05), F2[1]),
    rect(s(3.0), 4.6, s(5.4), 6.6), rect(s(3.0), 7.8, s(5.4), 9.8), // erkervoorzijden
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('baksteen').block(L, 0, 0, R, 0.45, WALL + 0.04, '2d1a16');
  // poortje met spijlen
  k.mat('ijzer').block(s(0.3), 0.45, WALL - 0.05, s(1.2), 0.55, WALL + 0.02, C.iron);
  for (let x = 0.35; x <= 1.2; x += 0.14) k.block(s(x) - 0.015, 0.55, WALL - 0.05, s(x) + 0.015, 3.1, WALL - 0.02, C.iron);
  // etalage: wit kozijn met drie vakken
  k.mat('schrijnwerk').pane(s(3.55), 0.45, 3.15, 4.2, { z: WALL - 0.06, colour: C.white, glass: C.glass, cols: 3, rows: 1, transom: 2.55, top: { cols: 3, rows: 1 }, frame: 0.07, depth: 0.08 });
  // luifel en balk boven de begane grond
  k.mat('pleister').block(L, 3.25, 0, R, 3.55, WALL + 0.55, 'cfc9bb');
  // vensters links
  for (const [y0, y1] of [F1, F2]) {
    win(s(1.6), y0, y1, 0.9, { colour: C.white, glass: C.glass, cols: 2, rows: 3, transom: y1 - 0.5, top: { cols: 3, rows: 1 }, frame: 0.07 });
    k.mat('pleister').block(s(1.6) - 0.5, y0 - 0.08, 0, s(1.6) + 0.5, y0, WALL + 0.08, C.white);
  }
  // erker: bakstenen kast (twee verdiepingen, driezijdig) met witte kozijnen
  const ex = s(4.2), EW = 2.4, EZ = 0.55;
  k.mat('baksteen').block(ex - EW / 2, 4.2, WALL, ex + EW / 2, 10.2, WALL + EZ - 0.04, '3d211b');
  k.mat('pleister');
  for (const [y0, y1] of [[4.7, 6.5], [7.9, 9.7]]) {
    k.pane(ex, y0, y1, EW - 0.15, { z: WALL + EZ - 0.1, colour: C.white, glass: C.glass, cols: 4, rows: 2, transom: y1 - 0.55, top: { cols: 4, rows: 1 }, frame: 0.07, depth: 0.08 });
  }
  k.mat('pleister').block(ex - EW / 2 - 0.05, 6.5, WALL, ex + EW / 2 + 0.05, 6.65, WALL + EZ + 0.04, C.white); // banden
  k.block(ex - EW / 2 - 0.05, 9.7, WALL, ex + EW / 2 + 0.05, 10.3, WALL + EZ + 0.06, C.white);
  k.block(ex - EW / 2 - 0.05, 4.1, WALL, ex + EW / 2 + 0.05, 4.25, WALL + EZ + 0.04, C.white);
  k.ledge(L - 0.08, R + 0.08, EAVE - 0.25, prof([[0.08, 0.06], [0.2, 0.14], [0.32, 0.25]]), C.white, { ends: true });
  roofBack(L + 0.1, R - 0.1, EAVE + 0.1, 12.45, 3.5, '3a3f45', { uit: 0.25 });
}

// ── Oude Boteringestraat 53 (BAG 0014100010923201, 6,4 m; OSM Metamorphose): crème gestuct pand, drie traveeën met salmon
//    kozijnen, op de begane grond een houten pui (okergeel) met gele markies en een lichtblauwe beschilderde
//    reclameband, rechts de gele piramide-uithang. Gezien schuin (Mapillary 328258015304094, 805217043725053,
//    2597992683838290, 389957749116619). De BAG geeft maar 7 m (achterhuis); de gevel is op de foto drie lagen. ──
const g53 = gevel('0014100010923201', [-188.2, -109.0], [-185.7, -103.1]);
{
  k.node('ob53-voor');
  const W = g53.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { cream: 'c4b68f', salmon: 'b9603e', glass: '2a3236', ochre: 'a98230', board: '7e9fb4', orange: 'a8461f', awning: 'c9b56a' };
  const EAVE = 10.9, PITCH = W / 3, cx = (i) => s((i + 0.5) * PITCH);
  const F1 = [5.0, 7.3], F2 = [8.3, 10.1], VW = 0.95;
  const holes = [rect(s(0.25), 0.55, s(W - 0.25), 3.45)];
  for (let i = 0; i < 3; i++) { holes.push(rect(cx(i) - VW / 2, F1[0], cx(i) + VW / 2, F1[1])); holes.push(rect(cx(i) - 0.4, F2[0], cx(i) + 0.4, F2[1])); }
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.cream, { holes });
  for (let i = 0; i < 3; i++) {
    const x = cx(i);
    win(x, F1[0], F1[1], VW, { colour: C.salmon, glass: C.glass, cols: 2, rows: 4, frame: 0.1, transom: F1[1] - 0.7, top: { cols: 2, rows: 1 } });
    win(x, F2[0], F2[1], 0.8, { colour: C.salmon, glass: C.glass, cols: 2, rows: 3, frame: 0.1 });
  }
  // pui: oranje plint, okergele houten stijlen en etalageruiten, markies, reclameband
  k.mat('pleister').block(L, 0, 0, R, 0.55, WALL + 0.04, C.orange);
  k.mat('schrijnwerk');
  k.pane(s(W / 2), 0.55, 3.45, W - 0.5, { z: WALL - 0.06, colour: C.ochre, glass: '1a1f22', cols: 4, rows: 1, transom: 2.3, top: { cols: 4, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.block(L, 0, 0, s(0.25), 3.6, WALL + 0.06, C.ochre);
  k.block(s(W - 0.25), 0, 0, R, 3.6, WALL + 0.06, C.ochre);
  k.mat('schrijnwerk').add([[L, 3.9, WALL + 0.02], [R, 3.9, WALL + 0.02], [R, 3.2, WALL + 1.0], [L, 3.2, WALL + 1.0]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.awning); // markies
  k.block(L, 3.9, 0, R, 4.95, WALL + 0.05, C.board); // lichtblauwe reclameband (schilderwerk met donkere figuren)
  for (const [a, b, c, d] of [[0.5, 4.15, 0.9, 4.75], [1.5, 4.2, 1.7, 4.8], [2.4, 4.15, 3.0, 4.6], [4.2, 4.3, 4.5, 4.85], [5.0, 4.2, 5.6, 4.7]]) k.block(s(a), c, WALL + 0.05, s(b), d, WALL + 0.06, '1c2226');
  k.mat('pleister').ledge(L - 0.1, R + 0.1, EAVE - 0.3, prof([[0.1, 0.06], [0.22, 0.16], [0.36, 0.3]]), 'd6cba6', { ends: true });
  roofBack(L + 0.1, R - 0.1, EAVE + 0.15, 12.6, 3.5, '3a3f45', { uit: 0.3 });
  // gele piramide-uithang van Metamorfose: driehoekig bord loodrecht op de gevel, rechts naast de pui
  const sx = R + 0.05, sy = 4.25;
  k.mat('ijzer').block(sx - 0.02, sy - 0.02, WALL, sx + 0.02, sy + 0.02, WALL + 0.35, '2a2a2a');
  k.at({ x: sx, y: sy, z: WALL + 0.35, yaw: Math.PI / 2 }, () => {
    k.mat('schrijnwerk').slab([[-0.5, 0], [0.5, 0], [0, 0.75]], -0.03, 0.03, 'c9a21a');
    k.mat('neon');
    letters(k, 'METAMORFOSE', 0, 0.2, 0.03, 0.62, 0.1, { font: 'archivoBlack', colour: '4a3a0c', depth: 0.01 });
  });
}

save('oude-boteringestraat-6', k, [
  { knoop: 'ob61-voor', bag: '0014100010941646', gevel: g61 },
  { knoop: 'ob59-voor', bag: '0014100010909151', gevel: g59 },
  { knoop: 'ob57-voor', bag: '0014100010917770', gevel: g57 },
  { knoop: 'ob55-voor', bag: '0014100010948860', gevel: g55 },
  { knoop: 'ob53-voor', bag: '0014100010923201', gevel: g53 },
], { bron: 'docs/panden/oude-boteringestraat-6.md', append: true });
