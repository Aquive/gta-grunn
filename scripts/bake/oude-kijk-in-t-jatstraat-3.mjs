// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Kijk in 't Jatstraat, plak 3. Oostwand tussen 31 en de Broerstraat: 29 (donkere baksteen, poortje met
// natuurstenen spitsboog, witte winkelpui met groen zonnescherm), 27 (oranjerode baksteen 1911 met natuurstenen
// hoeklisenen, rondboogvensters, witte winkelpui met rood opschriftbord), 25 (baksteen 1938 met gestapelde erker,
// pannen luifel en terugliggende bovenste verdieping; kapperspui en oranjerode cafépui) en 23 (donkere pui met grijze
// pleisterband en bordeauxrood zonnescherm, baksteen bovenbouw met topgevel). Westwand tegenover de Broerstraat: 22
// (donkerbruine baksteen, vier assen, crème kroonlijst met consoles en fronton, witte houten pui met rode deuren).
// Projectregel: geen echte merknamen of logo's; opschriften generiek (KOFFIE THEE TAART LUNCH).
// Bakken: node scripts/bake/oude-kijk-in-t-jatstraat-3.mjs. Bronnen, maten en gezien/geschat: docs/panden/oude-kijk-in-t-jatstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordhoek; westwand: zuidhoek), y = hoogte.
// Maten: Mapillary 2020–2021 (CC BY-SA 4.0). 22 en 25 van (bijna) frontale beelden geschaald op de BAG-breedte;
// 29, 27 en 23 uit schuine beelden (verhoudingen, geschat binnen de 3D BAG-hoogtes).
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
const archivo = await loadBakeFont('archivo');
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
/** Schuin doek (zonnescherm/luifel) van (y0, z0) naar (y1, z1), dubbelzijdig. */
const doek = (x0, x1, y0, z0, y1, z1, col) => k.add([[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);

// ════════════════════════════ oostwand, van noord naar zuid ════════════════════════════

// ── Oude Kijk in 't Jatstraat 29, 29a, 29b (BAG 0014100010944409, 1915; 3D BAG voorgevel 10,7 m): donkere roodbruine
//    baksteen. Links (noord) een smalle travee met een poortje in een natuurstenen spitsboog (houten deur, bovenwoningen)
//    en twee smalle vensters per verdieping; rechts een witte winkelpui met een crème gepleisterde puilijst en een
//    donkergroen zonnescherm, erboven drie brede vensters per verdieping onder bakstenen segmentbogen met
//    hoefijzerlijst. Mapillary 2889005958014215 (2021-04-20, schuin) en 1173990123074339: indeling gezien, maten
//    teruggeprojecteerd (zie onder); bovenste verdieping geschat binnen de 3D BAG. ──
const g29 = gevel('0014100010944409', [-291.8, 22.5], [-287.6, 31.4]);
{
  k.node('ok29-voor');
  const W = g29.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '683a2c', brickD: '552f24', frame: 'f2f1ec', glass: '2a3035', stone: 'c9c3b4', cream: 'e6e0cc', pui: 'efede6', green: '1d4a3a', door: '5e4330' };
  // teruggeprojecteerd op 2889005958014215 (ontvertekend, pose uit 5 punten van 27, restfout 11 px): poort s 1,65–3,3,
  // vensters noordtravee s 2,0–4,0 (4,3–6,45), hoofdvensters s 5,0–6,0 / 6,55–7,55 / 8,0–9,2 (4,7–6,95), puilijst 4,5,
  // zonnescherm s 3,65–9,25 tot 3,6–3,75; s 0–1,6 een vlakke gepleisterde strook (geschat)
  const BAY = 3.85, PUI = 4.5, TOP = 10.3;
  const AXB = [2.5, 3.4].map(s), WB = 0.72, AX = [5.5, 7.05, 8.6].map(s), WW = 1.05;
  const F1 = [4.7, 6.95], F2 = [7.75, 9.55];
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick, {
    holes: [...AXB.flatMap((x) => [rect(x - WB / 2, 4.85, x + WB / 2, 6.45), rect(x - WB / 2, F2[0] + 0.1, x + WB / 2, F2[1] - 0.25)]),
      ...AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])])],
  });
  for (const x of AXB) for (const [y0, y1] of [[4.85, 6.45], [F2[0] + 0.1, F2[1] - 0.25]]) {
    k.pane(x, y0, y1, WB, { colour: C.frame, glass: C.glass, transom: y1 - 0.45, frame: 0.08 });
    k.mat('baksteen').arch(x, y1, WB + 0.1, 0.12, 0.14, WALL, WALL + 0.04, C.brickD, { n: 6 });
    k.mat('natuursteen').block(x - WB / 2 - 0.03, y0 - 0.06, 0, x + WB / 2 + 0.03, y0, WALL + 0.05, C.stone);
  }
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.55, top: { cols: 1 }, frame: 0.09 });
    // bakstenen segmentboog met hoefijzerlijst
    k.mat('baksteen').arch(x, y1, WW + 0.1, 0.16, 0.2, WALL, WALL + 0.05, C.brickD, { n: 8 });
    k.mat('natuursteen').block(x - WW / 2 - 0.03, y0 - 0.07, 0, x + WW / 2 + 0.03, y0, WALL + 0.05, C.stone);
  }
  // natuurstenen dekrand en dak
  k.mat('natuursteen').block(L, TOP - 0.15, 0, R, TOP, WALL + 0.06, C.stone);
  k.mat('baksteen').block(L, TOP, 0, R, 10.7, WALL, C.brick);
  k.mat('natuursteen').block(L - 0.02, 10.6, -0.2, R + 0.02, 10.72, WALL + 0.05, '8f8a80');
  roofBack(L, R, 10.7, 10.75, 3.0, '3a3a3c', { uit: 0 });
  // noordtravee: gepleisterde onderbouw met poortje in een natuurstenen spitsboog
  const door = [[s(1.75), 0.05], [s(3.15), 0.05], [s(3.15), 2.15], [s(2.45), 2.85], [s(1.75), 2.15]];
  k.mat('pleister').slab(rect(L, 0, s(BAY), PUI), 0, WALL + 0.02, C.cream, { holes: [door] });
  k.mat('natuursteen').slab([[s(1.57), 0], [s(3.33), 0], [s(3.33), 2.15], [s(2.45), 3.1], [s(1.57), 2.15]], WALL, WALL + 0.06, C.stone, { holes: [door] });
  k.mat('schrijnwerk').slab(door, WALL - 0.06, WALL - 0.03, C.door);
  for (const a of [2.1, 2.45, 2.8]) k.block(s(a) - 0.015, 0.1, WALL - 0.03, s(a) + 0.015, 2.3, WALL - 0.015, '4c3526');
  k.block(s(BAY - 0.05), 0, 0, s(BAY + 0.05), PUI, WALL + 0.05, '3a3a3a');
  // witte winkelpui met crème puilijst en groen zonnescherm
  k.mat('pleister').block(s(BAY), 3.75, 0, R, PUI, WALL + 0.1, C.cream);
  k.mat('schrijnwerk');
  for (const [a, b] of [[BAY, BAY + 0.2], [6.2, 6.35], [7.15, 7.3], [W - 0.2, W]]) k.block(s(a), 0, 0, s(b), 3.75, WALL + 0.06, C.pui);
  k.block(s(BAY), 0, 0, R, 0.55, WALL + 0.05, C.pui);
  k.pane(s((BAY + 0.2 + 6.2) / 2), 0.55, 3.75, 6.2 - BAY - 0.2, { z: WALL - 0.04, colour: C.pui, glass: '30363a', frame: 0.06, transom: 2.75 });
  k.pane(s((7.3 + W - 0.2) / 2), 0.55, 3.75, W - 0.2 - 7.3, { z: WALL - 0.04, colour: C.pui, glass: '30363a', frame: 0.06, transom: 2.75 });
  k.pane(s(6.75), 0.02, 3.75, 0.8, { z: WALL - 0.06, colour: C.pui, glass: '2b3034', frame: 0.08, transom: 2.75 });
  doek(s(BAY + 0.1), s(W - 0.15), 3.72, WALL + 0.1, 3.05, WALL + 1.0, C.green);
  k.block(s(BAY + 0.1), 2.8, WALL + 0.95, s(W - 0.15), 3.08, WALL + 1.02, C.green);
}

// ── Oude Kijk in 't Jatstraat 27, 27a–c (BAG 0014100010958693, 1911, gemeentelijk monument; 3D BAG voorgevel 11,6 aan de
//    randen, 13,9 in het midden): oranjerode baksteen tussen lichtgrijze natuurstenen hoeklisenen; eerste verdieping drie
//    vensters met een segmentboog en natuurstenen sluitsteen, tweede verdieping drie rondboogvensters; kroonlijst en
//    een middenopbouw (dakkapel) tot 13,9 m. Witte houten winkelpui: rood opschriftbord (hier generiek KOFFIE THEE
//    TAART LUNCH; de zaaknaam is weggelaten), kleine ruitjes in de bovenlichten, rechts een portiek met bruine
//    tegellambrisering. Mapillary 2592319034402623 en 270303784762070 (2021-04-20, bijna frontaal maar groothoek),
//    7516 en 3096395057246072 (2020): indeling gezien, maten geschat. ──
const g27 = gevel('0014100010958693', [-287.6, 31.4], [-284.7, 37.9]);
{
  k.node('ok27-voor');
  const W = g27.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8c4433', stone: 'cdc8bd', stoneD: 'b9b3a6', frame: 'f2f1ec', glass: '2a3035', pui: 'f0eee7', red: '9e2a26', tile: '6a4a2c', roof: '3a3a3c' };
  const PUI = 4.42, AX = [1.05, 3.38, 5.72].map(s), WW = 1.35, F1 = [5.07, 7.45], F2 = [8.15, 10.4], CB = 10.9, TOP = 11.6;
  k.mat('baksteen').slab(rect(L + 0.25, PUI, R - 0.45, CB), 0, WALL, C.brick, {
    holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), archHole(x, F2[0], F2[1], WW, WW / 2)]),
  });
  k.mat('natuursteen');
  for (const [a, b] of [[0, 0.25], [W - 0.45, W]]) {
    k.block(s(a), PUI, 0, s(b), CB, WALL + 0.08, C.stone);
    for (let y = PUI + 0.45; y < CB; y += 0.45) k.block(s(a), y, WALL + 0.08, s(b), y + 0.02, WALL + 0.085, C.stoneD);
  }
  for (const y of [PUI + 0.25, 7.85]) k.block(L, y - 0.12, 0, R, y, WALL + 0.06, C.stone);
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.55, top: { cols: 1 }, frame: 0.09 });
    k.mat('baksteen').arch(x, F1[1], WW + 0.06, 0.14, 0.22, WALL, WALL + 0.03, '8f4230', { n: 8 });
    k.mat('natuursteen').block(x - 0.12, F1[1] + 0.02, WALL, x + 0.12, F1[1] + 0.36, WALL + 0.07, C.stone);
    k.block(x - WW / 2 - 0.05, F1[0] - 0.08, 0, x + WW / 2 + 0.05, F1[0], WALL + 0.06, C.stone);
    k.pane(x, F2[0], F2[1] - WW / 2, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - WW / 2 - 0.05, frame: 0.09, arched: WW / 2 });
    k.mat('natuursteen').arch(x, F2[1] - WW / 2, WW, WW / 2, 0.14, WALL, WALL + 0.04, C.stone, { n: 8 });
    k.block(x - WW / 2 - 0.05, F2[0] - 0.08, 0, x + WW / 2 + 0.05, F2[0], WALL + 0.06, C.stone);
  }
  // kroonlijst, middenopbouw en dak
  k.mat('schrijnwerk');
  k.block(L, CB, 0, R, TOP - 0.2, WALL + 0.06, 'eceae3');
  k.ledge(L - 0.04, R + 0.04, TOP - 0.2, prof([[0.14, 0.06], [0.36, 0.14]]), 'eceae3');
  roofBack(L, R, TOP, 13.0, 3.0, C.roof, { uit: 0.35 });
  const d0 = s(1.6), d1 = s(5.5), dz = -0.5;
  k.mat('baksteen').block(d0, TOP - 0.1, dz - 1.2, d1, 13.6, dz, C.brick);
  k.mat('natuursteen').block(d0 - 0.06, 13.6, dz - 1.3, d1 + 0.06, 13.9, dz + 0.1, C.stone);
  for (const f of [0.27, 0.73]) {
    const x = d0 + (d1 - d0) * f;
    k.pane(x, 11.9, 13.3, 0.9, { z: dz + 0.02, colour: C.frame, glass: C.glass, cols: 2, frame: 0.08 });
  }
  // witte winkelpui met rood opschriftbord
  k.mat('schrijnwerk');
  k.block(L, 4.0, 0, R, PUI, WALL + 0.16, C.red);
  k.ledge(L - 0.02, R + 0.02, PUI, prof([[0.2, 0.05]]), C.pui);
  k.mat('neon').sign('KOFFIE  THEE  TAART  LUNCH', s(3.0), 4.07, WALL + 0.165, { font: archivo, size: 0.16, depth: 0.01, colour: 'f4efe6', fit: 4.0, curveSegments: 1 });
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.25, 0.55], [2.05, 2.2], [3.75, 3.9], [5.3, 5.48]]) k.block(s(a), 0.85, 0, s(b), 4.0, WALL + 0.05, C.pui);
  k.block(s(0.25), 2.7, 0, s(5.48), 2.83, WALL + 0.05, C.pui);
  k.mat('natuursteen').block(s(0.25), 0, 0, s(5.48), 0.85, WALL + 0.06, 'b4b0a7');
  for (const [a, b] of [[0.55, 2.05], [2.2, 3.75], [3.9, 5.3]]) {
    k.pane(s((a + b) / 2), 0.85, 2.7, b - a, { z: WALL - 0.04, colour: C.pui, glass: '30363a', frame: 0.06 });
    k.pane(s((a + b) / 2), 2.83, 3.9, b - a, { z: WALL - 0.04, colour: C.pui, glass: '3a4044', cols: 4, rows: 2, bar: 0.025, frame: 0.05 });
  }
  // portiek rechts (dieper dan ~8 cm kan niet: de BAG-schil dekt het af): donkere wand, tegellambrisering, witte deur
  k.block(s(5.48), 0.05, WALL - 0.08, s(W - 0.45), 4.0, WALL - 0.06, '4b4844');
  k.block(s(5.48), 0.05, WALL - 0.06, s(W - 0.45), 1.2, WALL - 0.05, C.tile);
  k.pane(s(6.15), 0.05, 2.6, 0.9, { z: WALL - 0.07, colour: C.pui, glass: '2b3034', frame: 0.08, panel: 1.2 });
  k.mat('natuursteen');
  for (const [a, b] of [[0, 0.25], [W - 0.45, W]]) k.block(s(a), 0, 0, s(b), PUI, WALL + 0.1, C.stone);
}

// ── Oude Kijk in 't Jatstraat 25, 25-1, 25a–e (BAG 0014100010909150, 1938; 3D BAG voorgevel 11,2, achter 15,1 m): rode
//    baksteen; eerste en tweede verdieping een breed vierdelig wit venster (met markieskast) links en rechts een
//    gestapelde bakstenen erker met witte ramen; erboven een pannen luifel en een terugliggende bovenste verdieping met
//    een lint van witte ramen; pannendak naar achteren. Pui: links een smalle oranje zijwang en een witte glazen
//    kapperspui onder een geel-wit zonnescherm, in het midden een donkere ingang, rechts een oranjerode houten cafépui
//    met witte roedenramen en een gestreepte valletjeslijst. Mapillary 2592319034402623 (2021-04-20, frontaal):
//    breedtes en hoogtes geschaald op de BAG-breedte (8,55 m); bovenste verdieping uit 512672876526762 (geschat). ──
const g25 = gevel('0014100010909150', [-284.7, 37.9], [-280.6, 45.4]);
{
  k.node('ok25-voor');
  const W = g25.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '864030', brickD: '723528', frame: 'f4f3ee', glass: '2a3035', orange: 'c8562f', orangeB: 'd9832f', pui: 'f1f0ea', dark: '2b2a29', tile: '3b3a3c', awnY: 'e9c34a' };
  const PUI = 3.55, EAVE = 9.2, G = [0.8, 3.83], E = [4.97, 7.8];
  const F1 = [3.93, 5.67], F2 = [6.86, 8.6];
  k.mat('baksteen').slab(rect(L, PUI, R, EAVE), 0, WALL, C.brick, { holes: [rect(s(G[0]), F1[0], s(G[1]), F1[1]), rect(s(G[0]), F2[0], s(G[1]), F2[1])] });
  for (const [y0, y1] of [F1, F2]) {
    k.pane(s((G[0] + G[1]) / 2), y0, y1, G[1] - G[0], { colour: C.frame, glass: C.glass, cols: 4, transom: y1 - 0.5, top: { cols: 4 }, frame: 0.08 });
    k.mat('natuursteen').block(s(G[0]) - 0.04, y0 - 0.07, 0, s(G[1]) + 0.04, y0, WALL + 0.06, 'd9d5cc');
  }
  // markieskast boven het venster op de eerste verdieping
  k.mat('schrijnwerk').block(s(G[0]) - 0.05, F1[1] + 0.02, WALL, s(G[1]) + 0.05, F1[1] + 0.33, WALL + 0.22, 'c9c5bc');
  // gestapelde erker (0,5 m uit de gevel)
  const EZ = WALL + 0.5, ex0 = s(E[0]), ex1 = s(E[1]);
  k.mat('baksteen');
  for (const [y0, y1] of [[3.55, 6.6], [6.6, 8.85]]) {
    k.block(ex0, y0, WALL, ex1, y0 + 0.15, EZ, C.brick);
    k.block(ex0, y1 - 0.25, WALL, ex1, y1, EZ, C.brick);
    k.block(ex0, y0, WALL, ex0 + 0.12, y1, EZ, C.brick);
    k.block(ex1 - 0.12, y0, WALL, ex1, y1, EZ, C.brick);
    k.pane((ex0 + ex1) / 2, y0 + 0.38, y1 - (y0 < 4 ? 1.1 : 0.25), E[1] - E[0] - 0.24, { z: EZ - 0.08, colour: C.frame, glass: C.glass, cols: 3, transom: y1 - 0.7, top: { cols: 3 }, frame: 0.08 });
    // zijramen van de erker (op de foto wit omlijst)
    for (const [xs, yw] of [[ex0, -Math.PI / 2], [ex1, Math.PI / 2]]) k.at({ x: xs, z: (WALL + EZ) / 2 + 0.03, yaw: yw }, () => k.pane(0, y0 + 0.38, y1 - (y0 < 4 ? 1.1 : 0.25), 0.3, { z: 0.02, colour: C.frame, glass: C.glass, frame: 0.06 }));
    k.mat('natuursteen').block(ex0 - 0.03, y0 + 0.1, WALL, ex1 + 0.03, y0 + 0.17, EZ + 0.05, 'e8e6df');
    k.mat('baksteen');
  }
  k.mat('schrijnwerk').block(ex0 - 0.05, 8.85, WALL, ex1 + 0.05, 9.0, EZ + 0.06, C.frame);
  // pannen luifel, terugliggende bovenste verdieping met raamlint, dak naar achteren
  k.mat('dak').add([[L, EAVE - 0.05, WALL + 0.55], [R, EAVE - 0.05, WALL + 0.55], [R, 9.85, -0.4], [L, 9.85, -0.4]], [[0, 1, 2, 3]], C.tile);
  k.mat('schrijnwerk').block(L, EAVE - 0.2, WALL, R, EAVE - 0.03, WALL + 0.58, C.frame);
  k.mat('baksteen').block(L, 9.8, -0.55, R, 11.2, -0.4, C.brick);
  for (let i = 0; i < 5; i++) {
    const w = (W - 0.8) / 5, x = s(0.4 + w * (i + 0.5));
    k.pane(x, 9.95, 10.95, w - 0.12, { z: -0.4, colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
  }
  roofBack(L, R, 11.2, 15.0, 4.0, C.tile, { uit: -0.2 });
  // pui links: oranje zijwang, witte glazen kapperspui, geel-wit zonnescherm (ingerold)
  k.mat('schrijnwerk');
  k.block(L, 0, 0, s(0.42), 2.3, WALL + 0.08, C.orangeB);
  k.block(s(0.42), 2.85, 0, s(3.9), PUI, WALL + 0.06, '864030');
  k.pane(s(2.16), 0.05, 2.85, 3.48, { z: WALL - 0.03, colour: C.pui, glass: '30363a', frame: 0.07, cols: 3, transom: 2.45 });
  for (let i = 0; i < 8; i++) k.block(s(0.42 + (i * 3.48) / 8), 3.0, WALL + 0.06, s(0.42 + ((i + 1) * 3.48) / 8), 3.25, WALL + 0.22, i % 2 ? C.pui : C.awnY);
  k.block(s(0.42), 3.25, WALL, s(3.9), 3.5, WALL + 0.12, C.pui);
  // donkere ingang in het midden
  k.block(s(3.9), 0, WALL - 0.06, s(5.0), PUI, WALL - 0.04, C.dark);
  // oranjerode cafépui met witte roedenramen en valletjeslijst
  k.block(s(5.0), 2.75, 0, R, 3.2, WALL + 0.18, C.orange);
  k.block(s(5.0), 3.2, 0, R, PUI, WALL + 0.24, 'ece6d2');
  for (let i = 0; i < 9; i++) k.block(s(5.0 + (i * (W - 5.0)) / 9), 3.2, WALL + 0.24, s(5.0 + ((i + 1) * (W - 5.0)) / 9), 3.3, WALL + 0.27, i % 2 ? C.pui : C.awnY);
  for (const [a, b] of [[5.0, 5.25], [W - 0.15, W]]) k.block(s(a), 0, 0, s(b), 2.75, WALL + 0.12, C.orange);
  k.block(s(5.25), 0, 0, s(W - 0.15), 0.35, WALL + 0.1, C.orange);
  const cw = (W - 0.15 - 5.25) / 4;
  for (let i = 0; i < 4; i++) {
    const x = s(5.25 + cw * (i + 0.5));
    if (i === 1 || i === 2) k.pane(x, 0.05, 2.7, cw, { z: WALL + 0.04, colour: C.orange, glass: '2e3236', frame: 0.08, panel: 0.9, panelColour: C.orange, cols: 2, rows: 3, bar: 0.03 });
    else k.pane(x, 0.35, 2.7, cw, { z: WALL + 0.04, colour: C.orange, glass: '2e3236', frame: 0.08, cols: 2, rows: 3, bar: 0.03 });
  }
  k.mat('natuursteen').block(L, 0, 0, R, 0.04, WALL + 0.1, '55524e');
}

// ── Oude Kijk in 't Jatstraat 23, 23a (BAG 0014100010955901, 1915, gemeentelijk monument; 3D BAG voorgevel 12,0 aan de
//    randen, 14,2 in het midden): donkere, bijna zwarte winkelpui onder een grijs gepleisterde puiband met een
//    bordeauxrood zonnescherm; daarboven roodbruine baksteen met drie hoge witte vensters per verdieping en een
//    topgevel. Mapillary 924273368353587, 275230367663702 (2020-05-24), 1482233782127485 (2018) en de rand van
//    2592319034402623: alleen schuin gezien; indeling gezien, maten en topgevel geschat binnen de 3D BAG. ──
const g23 = gevel('0014100010955901', [-280.6, 45.4], [-277.5, 51.1]);
{
  k.node('ok23-voor');
  const W = g23.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4a3330', frame: 'f2f1ec', glass: '2a3035', grey: '74777a', greyD: '5f6265', dark: '262829', awn: '7a1f2b', stone: 'd2cdc2', roof: '3a3a3c' };
  const PUI = 4.7, AX = [0.75, 2.4, 4.05, 5.7].map(s), WW = 1.0, F1 = [4.85, 7.2], F2 = [7.95, 10.05], CB = 11.4;
  k.mat('baksteen').slab([[L, PUI], [R, PUI], [R, CB], [0.9, CB], [0.9, 13.0], [0, 14.1], [-0.9, 13.0], [-0.9, CB], [L, CB]], 0, WALL, C.brick, {
    holes: [...AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]), rect(-0.35, 11.9, 0.35, 12.8)],
  });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.55, top: { cols: 1 }, frame: 0.09 });
    k.mat('natuursteen').block(x - WW / 2 - 0.04, y1, 0, x + WW / 2 + 0.04, y1 + 0.18, WALL + 0.05, C.stone);
    k.block(x - WW / 2 - 0.04, y0 - 0.07, 0, x + WW / 2 + 0.04, y0, WALL + 0.05, C.stone);
  }
  k.pane(0, 11.9, 12.8, 0.7, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
  // kroonlijst, topgevel met dekstenen, dak
  k.mat('natuursteen');
  k.block(L, CB - 0.25, 0, R, CB, WALL + 0.06, C.stone);
  k.ledge(L - 0.03, R + 0.03, CB, prof([[0.12, 0.05], [0.25, 0.12]]), C.stone);
  k.ledgeAlong(-0.95, 13.0, 0.05, 14.1, prof([[0.08, 0.12]]), C.stone);
  k.ledgeAlong(-0.05, 14.1, 0.95, 13.0, prof([[0.08, 0.12]]), C.stone);
  roofBack(L, R, CB + 0.12, 13.4, 3.0, C.roof, { uit: 0.2 });
  // grijs gepleisterde puiband met zonnescherm
  k.mat('pleister').block(L, 3.2, 0, R, PUI, WALL + 0.12, C.grey);
  k.block(L, 3.3, WALL + 0.12, R, 3.38, WALL + 0.16, C.greyD);
  k.mat('schrijnwerk');
  doek(s(0.15), s(W - 0.15), 3.3, WALL + 0.15, 2.55, WALL + 1.35, C.awn);
  for (const [a, b] of [[0, 0.3], [W - 0.3, W]]) k.block(s(a), 0, 0, s(b), 3.3, WALL + 0.08, C.dark);
  k.block(s(0.3), 0, 0, s(W - 0.3), 0.45, WALL + 0.06, C.dark);
  k.pane(s(2.0), 0.45, 3.25, 3.4, { z: WALL - 0.03, colour: C.dark, glass: '2e3236', frame: 0.07, cols: 2 });
  k.pane(s(4.6), 0.02, 3.25, 1.2, { z: WALL - 0.05, colour: C.dark, glass: '2a2e31', frame: 0.08, transom: 2.5 });
  k.pane(s(5.65), 0.45, 3.25, 0.8, { z: WALL - 0.03, colour: C.dark, glass: '2e3236', frame: 0.07 });
}

// ════════════════════════════ westwand ════════════════════════════

// ── Oude Kijk in 't Jatstraat 22, 22a–g (BAG 0014100010949420, kern 1500, gemeentelijk monument; 3D BAG voorgevel
//    10,5 m): donkerbruine baksteen met vier assen; eerste verdieping hoge vensters onder segmentbogen met crème
//    sluitstenen en aanzetblokken, tweede verdieping lagere vensters met smeedijzeren borstweringen; crème kroonlijst
//    met consoles en een middenfronton; pannen schilddak met zinken dakkapel. Witte houten pui: links en rechts een
//    rode deur, in het midden een brede etalage met rondboogbovenlichten. Mapillary 319949052875273 (2020-07-08,
//    frontaal vanuit de Broerstraat): geschaald op de BAG-breedte 6,84 m (165 px/m), alles gezien behalve de
//    dakdiepte. ──
const g22 = gevel('0014100010949420', [-285.6, 57.9], [-288.5, 51.7]);
{
  k.node('ok22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a4537', brickD: '57372c', cream: 'e9e0c6', creamD: 'd8cdb0', frame: '5a2a27', outer: 'e7e1cf', glass: '2a3035', pui: 'f2f0e9', red: '8e2b22', roof: '3b3c3f', zinc: '9a9c9c', iron: '2b2b2b' };
  const AX = [1.09, 2.67, 4.27, 5.82].map(s), WW = 1.1, PUI = 3.9, F1 = [4.45, 6.9], F2 = [7.6, 9.0], CB = 9.55, TOP = 10.3;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, {
    holes: AX.flatMap((x) => [archHole(x, F1[0], F1[1], WW, 0.18), archHole(x, F2[0], F2[1], WW, 0.12)]),
  });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1] - 0.18, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.15, top: { cols: 1 }, frame: 0.08, arched: 0.18 });
    k.pane(x, F2[0], F2[1] - 0.12, WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08, arched: 0.12 });
    // crème buitenkozijn, stenen dorpels
    k.mat('schrijnwerk');
    for (const sx of [-1, 1]) {
      k.block(x + sx * (WW / 2) - 0.04, F1[0], WALL - 0.02, x + sx * (WW / 2) + 0.04, F1[1] - 0.1, WALL + 0.01, C.outer);
      k.block(x + sx * (WW / 2) - 0.04, F2[0], WALL - 0.02, x + sx * (WW / 2) + 0.04, F2[1] - 0.08, WALL + 0.01, C.outer);
    }
    k.mat('natuursteen');
    k.block(x - WW / 2 - 0.08, F1[0] - 0.08, 0, x + WW / 2 + 0.08, F1[0], WALL + 0.07, '4a4645');
    k.block(x - WW / 2 - 0.08, F2[0] - 0.08, 0, x + WW / 2 + 0.08, F2[0], WALL + 0.07, '4a4645');
    // segmentboog met sluitsteen
    k.mat('baksteen').arch(x, F1[1] - 0.04, WW + 0.06, 0.2, 0.3, WALL, WALL + 0.02, C.brickD, { n: 8 });
    k.mat('pleister').slab([[x - 0.14, F1[1] + 0.05], [x + 0.14, F1[1] + 0.05], [x + 0.17, F1[1] + 0.5], [x - 0.17, F1[1] + 0.5]], WALL, WALL + 0.06, C.cream);
    // smeedijzeren borstwering
    k.mat('ijzer');
    k.block(x - WW / 2 + 0.06, 8.12, WALL - 0.02, x + WW / 2 - 0.06, 8.16, WALL + 0.02, C.iron);
    for (let i = 0; i <= 8; i++) { const xx = x - WW / 2 + 0.08 + ((WW - 0.16) * i) / 8; k.block(xx - 0.008, F2[0] + 0.02, WALL, xx + 0.008, 8.12, WALL + 0.015, C.iron); }
  }
  // crème aanzetblokken tussen de bogen
  k.mat('pleister');
  for (const a of [0.15, 1.88, 3.47, 5.05, 6.65]) k.slab([[s(a) - 0.22, 6.9], [s(a) + 0.22, 6.9], [s(a) + 0.18, 7.3], [s(a) - 0.18, 7.3]], WALL, WALL + 0.05, C.cream);
  // kroonlijst met consoles en middenfronton
  k.mat('schrijnwerk');
  k.block(L, CB, 0, R, 10.05, WALL + 0.08, C.cream);
  for (const a of [0.25, 1.95, 4.95, 6.6]) k.block(s(a) - 0.09, 9.3, WALL + 0.08, s(a) + 0.09, 10.0, WALL + 0.28, C.creamD);
  k.ledge(L - 0.12, R + 0.12, 10.05, prof([[0.2, 0.06], [0.42, 0.18], [0.46, 0.24]]), C.cream);
  const p0 = s(1.5), p1 = s(5.5);
  k.slab([[p0, 10.27], [p1, 10.27], [(p0 + p1) / 2, 10.95]], WALL, WALL + 0.12, C.cream);
  k.ledgeAlong(p0 - 0.12, 10.25, (p0 + p1) / 2, 11.0, prof([[0.18, 0.1]]), C.cream);
  k.ledgeAlong((p0 + p1) / 2, 11.0, p1 + 0.12, 10.25, prof([[0.18, 0.1]]), C.cream);
  // schilddak met zinken dakkapel
  roofBack(L, R, TOP, 12.6, 4.0, C.roof, { inset: 1.2, uit: 0.2 });
  const d0 = s(2.45), d1 = s(4.4), dz = -0.9;
  k.mat('ijzer').block(d0, 10.6, dz - 1.4, d1, 12.45, dz, C.zinc);
  k.block(d0 - 0.06, 12.45, dz - 1.5, d1 + 0.06, 12.55, dz + 0.08, '8a8c8c');
  k.pane((d0 + d1) / 2, 10.9, 12.3, 1.3, { z: dz + 0.02, colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
  // witte houten pui: rode deur links, etalage met rondboogbovenlichten, rode deur rechts
  k.mat('schrijnwerk');
  k.block(L, 3.55, 0, R, PUI, WALL + 0.14, C.pui);
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.2, 0.05], [0.26, 0.1]]), C.pui);
  for (const [a, b] of [[0, 0.58], [1.55, 1.76], [3.42, 3.55], [5.2, 5.47], [6.39, W]]) k.block(s(a), 0, 0, s(b), 3.55, WALL + 0.08, C.pui);
  k.block(s(1.76), 0, 0, s(5.2), 0.73, WALL + 0.06, C.pui);
  k.block(s(0.58), 2.33, 0, s(1.55), 3.55, WALL + 0.04, C.pui);
  k.block(s(5.47), 2.35, 0, s(6.39), 3.55, WALL + 0.04, C.pui);
  k.block(s(1.76), 2.4, 0, s(5.2), 2.55, WALL + 0.05, C.pui);
  k.pane(s(1.065), 0.02, 2.33, 0.97, { z: WALL - 0.04, colour: C.red, glass: '2c2a28', frame: 0.08, panel: 0.9, panelColour: C.red });
  k.pane(s(5.93), 0.02, 2.35, 0.92, { z: WALL - 0.04, colour: C.red, glass: '2c2a28', frame: 0.08, panel: 2.3, panelColour: C.red });
  k.mat('glas').slab(rect(s(0.64), 2.6, s(1.49), 3.3), WALL - 0.03, WALL - 0.02, '3a2a28', { sides: false });
  for (const [a, b] of [[1.76, 3.42], [3.55, 5.2]]) {
    k.pane(s((a + b) / 2), 0.73, 2.4, b - a, { z: WALL - 0.03, colour: C.pui, glass: '30363a', frame: 0.05 });
    k.mat('glas').slab(archHole(s((a + b) / 2), 2.55, 3.35, b - a - 0.1, 0.25), WALL - 0.03, WALL - 0.02, '30363a', { sides: false });
  }
  k.mat('glas').slab(archHole(s(5.93), 2.45, 3.35, 0.8, 0.25), WALL - 0.03, WALL - 0.02, '30363a', { sides: false });
}

// ── Strook in het BAG-gat tussen 22 en 24 (~1,0 m aan de straat): op 319949052875273 sluiten de gevels van 22 en 24
//    zonder steeg op elkaar aan; de baksteen en de pui van 22 lopen hier door (geschat). ──
const gP22 = gapGevel([-288.5, 51.7], [-288.9, 50.8], g22);
{
  k.node('ok22-strook');
  const W = gP22.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L, 3.9, -0.06, R, 9.55, WALL, '6a4537');
  k.mat('schrijnwerk').block(L, 9.55, -0.06, R, 10.05, WALL + 0.08, 'e9e0c6');
  k.block(L, 0, -0.06, R, 3.9, WALL + 0.08, 'f2f0e9');
  k.mat('dak').add([[L, 10.05, WALL], [R, 10.05, WALL], [R, 11.5, -3], [L, 11.5, -3]], [[0, 1, 2, 3]], '3b3c3f');
}

save('oude-kijk-in-t-jatstraat-3', k, [
  { knoop: 'ok29-voor', bag: '0014100010944409', gevel: g29 },
  { knoop: 'ok27-voor', bag: '0014100010958693', gevel: g27 },
  { knoop: 'ok25-voor', bag: '0014100010909150', gevel: g25 },
  { knoop: 'ok23-voor', bag: '0014100010955901', gevel: g23 },
  { knoop: 'ok22-voor', bag: '0014100010949420', gevel: g22 },
  { knoop: 'ok22-strook', bag: '0014100010949420', gevel: gP22 },
], { bron: 'docs/panden/oude-kijk-in-t-jatstraat-3.md', append: true });
for (const [n, g] of Object.entries({ g29, g27, g25, g23, g22, gP22 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
