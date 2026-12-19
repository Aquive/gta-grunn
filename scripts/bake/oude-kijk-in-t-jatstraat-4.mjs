// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Kijk in 't Jatstraat, plak 4. Westwand tegenover en ten zuiden van de Broerstraat: 22 (bruine baksteen, één
// verdieping, crème kroonlijst, pannendak met dakkapel), 20 (donkerbruine baksteen met fronton; uit plak 3 hierheen
// verplaatst), 18 (rijksmonument: rode baksteen met witte speklagen, Vlaamse trapgevel met klauwstukken en schelp,
// gele kozijnen en gele deuromlijsting), 16 (mauve pleister, steekt 2,95 m uit met een noordwang met rondboogdeur),
// 14 (hoek Kleine Kromme Elleboog: crème pilasterpui met houten roedenramen, bruine baksteen erboven) en 12 (wit
// pleister, gestreept zonnescherm). Oostwand: 19 (rijksmonument 1896, A.Th. van Elmpt, neogotische hoek met de
// Broerstraat: west-, hoek- en noordgevel).
// BAG-indeling (gecontroleerd met een opgeloste camerapose en de huisnummers op de RCE-foto): het bruine pand met
// fronton is 20 (0014100010935137), niet 22; de trapgevel is 18 (0014100010907059); het mauve pand met de noordwang is
// 16 (0014100010916331). Zie docs/panden/oude-kijk-in-t-jatstraat-4.md.
// Opschrift: echte naam zoals op de foto (BLUE MOUNTAIN in blauwe letters op de crème fries van 14), via
// scripts/bake/merk.mjs.
// Bakken: node scripts/bake/oude-kijk-in-t-jatstraat-4.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek; zijgevels: hoek aan de straat).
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
/** Rondboog-gat (dagmaat x ± w/2, y0..y1, boog met pijl `rise`). */
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1 - rise], ...k.roundTop(x, y1 - rise, w, { rise, n: 8 }).slice(1, -1).reverse(), [x - w / 2, y1 - rise]];
/** Gevel tussen twee losse punten (BAG-gat of zijwang): 12 cm uitschuiving zoals gevel(); normaal gelijkgericht met `ref`. */
const gapGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};
/** Schuin doek (zonnescherm) van (y0, z0) naar (y1, z1), dubbelzijdig. */
const doek = (x0, x1, y0, z0, y1, z1, col) => k.add([[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
/** Siermuuranker (zwart smeedijzer): staander met krul, midden (x, y). */
const anker = (x, y, h = 0.45) => {
  k.mat('ijzer');
  k.block(x - 0.025, y - h / 2, WALL, x + 0.025, y + h / 2, WALL + 0.04, '1e1d1c');
  k.block(x - 0.09, y - 0.03, WALL, x + 0.09, y + 0.03, WALL + 0.035, '1e1d1c');
  k.block(x - 0.06, y + h / 2 - 0.1, WALL, x + 0.06, y + h / 2 - 0.05, WALL + 0.035, '1e1d1c');
};
/** Knopen die na het bakken niet-uniform geschaald worden (x, y): zie `schaal` onder. */
const schaal = new Map();

// ════════════════════════════ westwand, van noord naar zuid ════════════════════════════

// ── Oude Kijk in 't Jatstraat 22, 22a–g (BAG 0014100010949420, kern 1500, gemeentelijk monument; 3D BAG 10,5 m):
//    bruine baksteen; één verdieping met drie hoge witte vensters onder segmentbogen met crème sluitstenen; crème
//    kroonlijst; rood pannendak met een witte dakkapel. Donkere pui. Mapillary 319949052875273 (2020-07-08, vanuit de
//    Broerstraat; de hoek van 21 dekt de noordkant af): maten teruggeprojecteerd met de opgeloste pose (zie doc);
//    noordelijke travee, pui en dak geschat. ──
const g22 = gevel('0014100010949420', [-285.6, 57.9], [-288.5, 51.7]);
{
  k.node('ok22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7a4a3a', brickD: '643b2f', cream: 'e7dec6', frame: 'f2f1ec', glass: '2a3035', pui: '2f2f2e', door: 'd8b24a', tile: '9c4f37', dk: 'eeece6' };
  // teruggeprojecteerd: vensters s 0,77–2,33 (dus breedte ~1,5), 4,2–7,1 m, sluitsteen tot 7,4; pui tot 3,66;
  // kroonlijst 7,7–8,45; dakkapel s 2,0–3,35 tot 9,9 m
  const AX = [1.55, 3.45, 5.35].map(s), WW = 1.45, F1 = [4.2, 7.08], PUI = 3.66, CB = 7.7, TOP = 8.45;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.map((x) => archHole(x, F1[0], F1[1], WW, 0.2)) });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1] - 0.2, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.75, top: { cols: 2 }, frame: 0.08, arched: 0.2 });
    k.mat('baksteen').arch(x, F1[1] - 0.04, WW + 0.06, 0.22, 0.22, WALL, WALL + 0.02, C.brickD, { n: 8 });
    k.mat('pleister').slab([[x - 0.12, F1[1] + 0.02], [x + 0.12, F1[1] + 0.02], [x + 0.15, F1[1] + 0.32], [x - 0.15, F1[1] + 0.32]], WALL, WALL + 0.06, C.cream);
    k.mat('natuursteen').block(x - WW / 2 - 0.06, F1[0] - 0.08, 0, x + WW / 2 + 0.06, F1[0], WALL + 0.06, 'cfc9bb');
  }
  k.mat('pleister');
  k.block(L, CB, 0, R, TOP - 0.15, WALL + 0.08, C.cream);
  k.ledge(L - 0.06, R + 0.06, TOP - 0.15, prof([[0.16, 0.05], [0.32, 0.12]]), C.cream);
  roofBack(L, R, TOP, 10.4, 4.0, C.tile, { uit: 0.3 });
  const d0 = s(2.0), d1 = s(3.4), dz = -0.7;
  k.mat('schrijnwerk').block(d0, 8.6, dz - 1.4, d1, 9.85, dz, C.dk);
  k.block(d0 - 0.08, 9.85, dz - 1.5, d1 + 0.08, 9.95, dz + 0.1, C.dk);
  k.pane((d0 + d1) / 2, 8.8, 9.7, 1.1, { z: dz + 0.02, colour: C.dk, glass: C.glass, cols: 2, frame: 0.07 });
  // donkere pui (geschat) met gele deuren
  k.mat('schrijnwerk');
  k.block(L, 3.2, 0, R, PUI, WALL + 0.1, C.pui);
  for (const [a, b] of [[0, 0.25], [W - 0.25, W]]) k.block(s(a), 0, 0, s(b), 3.2, WALL + 0.06, C.pui);
  k.pane(s(1.75), 0.45, 3.15, 3.0, { z: WALL - 0.03, colour: C.pui, glass: '30363a', frame: 0.07, cols: 2 });
  k.block(s(0.25), 0, 0, s(3.25), 0.45, WALL + 0.05, C.pui);
  k.pane(s(3.85), 0.02, 2.6, 1.0, { z: WALL - 0.04, colour: C.door, glass: '2c2a28', frame: 0.08, panel: 1.0, panelColour: C.door });
  k.pane(s(5.4), 0.45, 3.15, 2.1, { z: WALL - 0.03, colour: C.pui, glass: '30363a', frame: 0.07 });
  k.block(s(4.35), 0, 0, s(6.6), 0.45, WALL + 0.05, C.pui);
  k.block(s(4.35), 0, 0, s(4.45), 3.2, WALL + 0.05, C.pui);
}

// ── Strook in het BAG-gat tussen 22 en 24 (~1,0 m aan de straat): op 319949052875273 sluiten de gevels zonder steeg
//    op elkaar aan; baksteen, kroonlijst en pui van 22 lopen door (geschat). ──
const gP22 = gapGevel([-288.5, 51.7], [-288.9, 50.8], g22);
{
  k.node('ok22-strook');
  const W = gP22.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L, 3.66, -0.06, R, 7.7, WALL, '7a4a3a');
  k.mat('pleister').block(L, 7.7, -0.06, R, 8.3, WALL + 0.08, 'e7dec6');
  k.mat('schrijnwerk').block(L, 0, -0.06, R, 3.66, WALL + 0.08, '2f2f2e');
  k.mat('dak').add([[L, 8.3, WALL], [R, 8.3, WALL], [R, 10.4, -3.5], [L, 10.4, -3.5]], [[0, 1, 2, 3]], '9c4f37');
}

// ── Oude Kijk in 't Jatstraat 20, 20a, 20b (BAG 0014100010935137, 1650, gemeentelijk monument; 3D BAG 11,2 m):
//    donkerbruine baksteen met vier assen; eerste verdieping hoge vensters onder segmentbogen met crème sluitstenen,
//    tweede verdieping lagere vensters met smeedijzeren borstweringen; crème kroonlijst met consoles en middenfronton;
//    pannen schilddak met zinken dakkapel. Witte houten pui met twee rode deuren en etalage met rondboogbovenlichten.
//    Overgenomen uit plak 3 (daar op de BAG-gevel van 22 gezet; huisnummer 20 staat op de RCE-foto 20414722 naast de
//    deur van 18). Plak 3 schaalde op 6,845 m; de gevel van 20 is 8,0 m: de knoop wordt na het bakken in x met
//    8,0/6,845 en in y met 1,04 geschaald (pose uit 319949052875273: kroonlijst 9,95–10,8 m, pui 4,05 m). ──
const g20 = gevel('0014100010935137', [-281.9, 65.2], [-285.5, 58.1]);
{
  k.node('ok20-voor');
  schaal.set('ok20-voor', [g20.breedte / 6.845, 1.04]);
  const W = 6.845, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a4537', brickD: '57372c', cream: 'e9e0c6', creamD: 'd8cdb0', frame: '5a2a27', outer: 'e7e1cf', glass: '2a3035', pui: 'f2f0e9', red: '8e2b22', roof: '3b3c3f', zinc: '9a9c9c', iron: '2b2b2b' };
  const AX = [1.09, 2.67, 4.27, 5.82].map(s), WW = 1.1, PUI = 3.9, F1 = [4.45, 6.9], F2 = [7.6, 9.0], CB = 9.55, TOP = 10.3;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, {
    holes: AX.flatMap((x) => [archHole(x, F1[0], F1[1], WW, 0.18), archHole(x, F2[0], F2[1], WW, 0.12)]),
  });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1] - 0.18, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.15, top: { cols: 1 }, frame: 0.08, arched: 0.18 });
    k.pane(x, F2[0], F2[1] - 0.12, WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08, arched: 0.12 });
    k.mat('schrijnwerk');
    for (const sx of [-1, 1]) {
      k.block(x + sx * (WW / 2) - 0.04, F1[0], WALL - 0.02, x + sx * (WW / 2) + 0.04, F1[1] - 0.1, WALL + 0.01, C.outer);
      k.block(x + sx * (WW / 2) - 0.04, F2[0], WALL - 0.02, x + sx * (WW / 2) + 0.04, F2[1] - 0.08, WALL + 0.01, C.outer);
    }
    k.mat('natuursteen');
    k.block(x - WW / 2 - 0.08, F1[0] - 0.08, 0, x + WW / 2 + 0.08, F1[0], WALL + 0.07, '4a4645');
    k.block(x - WW / 2 - 0.08, F2[0] - 0.08, 0, x + WW / 2 + 0.08, F2[0], WALL + 0.07, '4a4645');
    k.mat('baksteen').arch(x, F1[1] - 0.04, WW + 0.06, 0.2, 0.3, WALL, WALL + 0.02, C.brickD, { n: 8 });
    k.mat('pleister').slab([[x - 0.14, F1[1] + 0.05], [x + 0.14, F1[1] + 0.05], [x + 0.17, F1[1] + 0.5], [x - 0.17, F1[1] + 0.5]], WALL, WALL + 0.06, C.cream);
    k.mat('ijzer');
    k.block(x - WW / 2 + 0.06, 8.12, WALL - 0.02, x + WW / 2 - 0.06, 8.16, WALL + 0.02, C.iron);
    for (let i = 0; i <= 8; i++) { const xx = x - WW / 2 + 0.08 + ((WW - 0.16) * i) / 8; k.block(xx - 0.008, F2[0] + 0.02, WALL, xx + 0.008, 8.12, WALL + 0.015, C.iron); }
  }
  k.mat('pleister');
  for (const a of [0.15, 1.88, 3.47, 5.05, 6.65]) k.slab([[s(a) - 0.22, 6.9], [s(a) + 0.22, 6.9], [s(a) + 0.18, 7.3], [s(a) - 0.18, 7.3]], WALL, WALL + 0.05, C.cream);
  k.mat('schrijnwerk');
  k.block(L, CB, 0, R, 10.05, WALL + 0.08, C.cream);
  for (const a of [0.25, 1.95, 4.95, 6.6]) k.block(s(a) - 0.09, 9.3, WALL + 0.08, s(a) + 0.09, 10.0, WALL + 0.28, C.creamD);
  k.ledge(L - 0.12, R + 0.12, 10.05, prof([[0.2, 0.06], [0.42, 0.18], [0.46, 0.24]]), C.cream);
  const p0 = s(1.5), p1 = s(5.5);
  k.slab([[p0, 10.27], [p1, 10.27], [(p0 + p1) / 2, 10.95]], WALL, WALL + 0.12, C.cream);
  k.ledgeAlong(p0 - 0.12, 10.25, (p0 + p1) / 2, 11.0, prof([[0.18, 0.1]]), C.cream);
  k.ledgeAlong((p0 + p1) / 2, 11.0, p1 + 0.12, 10.25, prof([[0.18, 0.1]]), C.cream);
  roofBack(L, R, TOP, 12.6, 4.0, C.roof, { inset: 1.2, uit: 0.2 });
  const d0 = s(2.45), d1 = s(4.4), dz = -0.9;
  k.mat('ijzer').block(d0, 10.6, dz - 1.4, d1, 12.45, dz, C.zinc);
  k.block(d0 - 0.06, 12.45, dz - 1.5, d1 + 0.06, 12.55, dz + 0.08, '8a8c8c');
  k.pane((d0 + d1) / 2, 10.9, 12.3, 1.3, { z: dz + 0.02, colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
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

// ── Oude Kijk in 't Jatstraat 18 (BAG 0014100010907059, kern 1570, rijksmonument 18650: "zeer brede, in de bekroning
//    gewijzigde, Vlaamse top met gebeeldhouwde klauwstukken; topvenster verlaagd; ontlastingsboog met blokken;
//    vijftien muurankers"). Rode baksteen met witte speklagen; vier assen met gele kozijnen; links twee gele
//    benedenvensters, rechts een gele houten deuromlijsting met pilasters, etalageraam, gesneden paneel en zwarte deur
//    onder een bovenlicht met reliëf. Maten: RCE-foto 20414722 (Chris Booms 2008, frontaal; breedte 7,6 m = 104 px/m)
//    en 20414724 (bekroning frontaal, 166 px/m), gecontroleerd met de pose van 319949052875273. ──
const g18 = gevel('0014100010907059', [-278.4, 71.9], [-281.9, 65.2]);
{
  k.node('ok18-voor');
  const W = g18.breedte, L = -W / 2, R = W / 2, f = W / 7.6, s = (v) => L + v * f;
  const C = { brick: '713b30', brickD: '5f3128', white: 'efece3', yellow: 'd8b04a', portal: 'e3c66f', portalD: 'c9ab55', inner: '27302c', glass: '262c2c', stone: '8b8f8d', tile: '3d4441', relief: 'd9d6cc' };
  const EAVE = 7.25, ST = [[1.23, 6.37, 9.0], [1.86, 5.59, 9.85], [2.46, 4.96, 10.6]]; // trappen: van, tot, bovenkant
  const G = [[0.43, 1.54], [1.91, 3.22]], GY = [0.75, 3.32];
  const F1 = [[0.40, 1.46, 4.1, 6.35], [1.97, 3.16, 4.1, 6.4], [3.67, 4.99, 4.25, 6.7], [5.56, 7.04, 4.25, 6.75]];
  const TW = [3.27, 4.30, 7.17, 8.55]; // topvenster
  const outline = [[L, 0], [R, 0], [R, EAVE], [s(ST[0][1]), EAVE], [s(ST[0][1]), ST[0][2]], [s(ST[1][1]), ST[0][2]], [s(ST[1][1]), ST[1][2]], [s(ST[2][1]), ST[1][2]], [s(ST[2][1]), ST[2][2]],
    [s(ST[2][0]), ST[2][2]], [s(ST[2][0]), ST[1][2]], [s(ST[1][0]), ST[1][2]], [s(ST[1][0]), ST[0][2]], [s(ST[0][0]), ST[0][2]], [s(ST[0][0]), EAVE], [L, EAVE]];
  const PO = [3.75, 7.1]; // opening in de muur achter de deuromlijsting
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, {
    holes: [...G.map(([a, b]) => rect(s(a + 0.07), GY[0] + 0.07, s(b - 0.07), GY[1] - 0.07)), rect(s(PO[0]), 0.02, s(PO[1]), 3.6),
      ...F1.map(([a, b, y0, y1]) => rect(s(a + 0.07), y0 + 0.07, s(b - 0.07), y1 - 0.07)), rect(s(TW[0] + 0.06), TW[2] + 0.06, s(TW[1] - 0.06), TW[3] - 0.06)],
  });
  // vensters: gele buitenkozijnen, donkere ramen met bovenlicht, grijze stenen dorpels
  for (const [a, b, y0, y1] of [...G.map(([a, b]) => [a, b, ...GY]), ...F1]) {
    const x = s((a + b) / 2), w = (b - a) * f;
    k.mat('schrijnwerk');
    k.block(s(a), y0, WALL - 0.02, s(b), y0 + 0.08, WALL + 0.04, C.yellow);
    k.block(s(a), y1 - 0.08, WALL - 0.02, s(b), y1, WALL + 0.04, C.yellow);
    k.block(s(a), y0, WALL - 0.02, s(a) + 0.08, y1, WALL + 0.04, C.yellow);
    k.block(s(b) - 0.08, y0, WALL - 0.02, s(b), y1, WALL + 0.04, C.yellow);
    k.pane(x, y0 + 0.08, y1 - 0.08, w - 0.16, { z: WALL - 0.05, colour: C.inner, glass: C.glass, cols: 2, transom: y1 - 0.62, top: { cols: 2 }, frame: 0.06 });
    k.mat('natuursteen').block(s(a) - 0.04, y0 - 0.07, 0, s(b) + 0.04, y0, WALL + 0.07, C.stone);
  }
  {
    const [a, b, y0, y1] = TW, x = s((a + b) / 2), w = (b - a) * f;
    k.mat('schrijnwerk');
    k.block(s(a), y0, WALL - 0.02, s(b), y0 + 0.07, WALL + 0.03, C.yellow);
    k.block(s(a), y1 - 0.07, WALL - 0.02, s(b), y1, WALL + 0.03, C.yellow);
    k.block(s(a), y0, WALL - 0.02, s(a) + 0.07, y1, WALL + 0.03, C.yellow);
    k.block(s(b) - 0.07, y0, WALL - 0.02, s(b), y1, WALL + 0.03, C.yellow);
    k.pane(x, y0 + 0.07, y1 - 0.07, w - 0.14, { z: WALL - 0.05, colour: C.inner, glass: C.glass, cols: 2, frame: 0.06 });
    k.mat('natuursteen').block(s(a) - 0.05, y0 - 0.07, 0, s(b) + 0.05, y0, WALL + 0.07, C.stone);
  }
  // witte speklagen en lijsten (op de foto's: dikke band 7,3–7,7, banden op 8,4 en 9,15, deklijsten op de trappen)
  k.mat('natuursteen');
  for (const [a, b] of [[ST[0][0], TW[0] - 0.05], [TW[1] + 0.05, ST[0][1]]]) {
    k.block(s(a), 7.3, 0, s(b), 7.68, WALL + 0.06, C.white);
    k.block(s(a), 8.36, 0, s(b), 8.46, WALL + 0.02, C.white);
  }
  k.block(L, EAVE - 0.05, 0, s(ST[0][0]), EAVE + 0.08, WALL + 0.1, C.yellow);
  k.block(s(ST[0][1]), EAVE - 0.05, 0, R, EAVE + 0.08, WALL + 0.1, C.yellow);
  k.block(s(ST[1][0]), 9.1, 0, s(ST[1][1]), 9.2, WALL + 0.02, C.white);
  for (const [a, b, top] of ST) k.block(s(a) - 0.06, top - 0.04, -0.05, s(b) + 0.06, top + 0.1, WALL + 0.07, C.white);
  // ontlastingsboog met witte blokken boven het topvenster
  for (let i = 0; i < 7; i++) {
    const t0 = -0.62 + (i * 1.24) / 7, t1 = t0 + 1.24 / 7, xc = s((TW[0] + TW[1]) / 2);
    const y = (t) => 9.42 - 0.22 * (t / 0.62) ** 2;
    k.mat(i % 2 ? 'baksteen' : 'natuursteen').slab([[xc + t0 * f, y(t0) - 0.2], [xc + t1 * f, y(t1) - 0.2], [xc + t1 * f, y(t1)], [xc + t0 * f, y(t0)]], WALL, WALL + 0.025, i % 2 ? C.brickD : C.white);
  }
  // klauwstukken (gebeeldhouwde krullen) in de hoeken van de trappen, pinakels op de tweede trap
  k.mat('natuursteen');
  const klauw = (xo, xi, yb, h) => {
    const pts = [[xo, yb], [xi, yb], [xi, yb + h]];
    for (let i = 1; i < 6; i++) { const a = (Math.PI / 2) * (i / 6); pts.push([xi + (xo - xi) * Math.sin(a), yb + h * Math.cos(a)]); }
    k.slab(pts, 0.0, WALL + 0.1, C.white);
    k.slab(k.roundTop((xo + xi) / 2, yb + h * 0.25, Math.abs(xi - xo) * 0.5, { n: 6 }), WALL + 0.1, WALL + 0.14, 'dcd8cc');
  };
  klauw(s(ST[0][0] - 0.05), s(ST[1][0]), ST[0][2] + 0.1, 0.6);
  klauw(s(ST[0][1] + 0.05), s(ST[1][1]), ST[0][2] + 0.1, 0.6);
  klauw(s(ST[1][0] - 0.05), s(ST[2][0]), ST[1][2] + 0.1, 0.62);
  klauw(s(ST[1][1] + 0.05), s(ST[2][1]), ST[1][2] + 0.1, 0.62);
  for (const a of [ST[1][0] + 0.05, ST[1][1] - 0.05]) k.turned(s(a), ST[1][2] + 0.1, WALL - 0.02, [[0, 0.07], [0.12, 0.07], [0.12, 0.05], [0.55, 0.012], [0.6, 0]], C.white, { n: 6 });
  // bekroning: witte schelp met krullen op de bovenste trap, windvaan
  const xc = s((ST[2][0] + ST[2][1]) / 2);
  const crest = [[-1.15, 10.6], [1.15, 10.6], [1.1, 10.72], [0.7, 10.82], [0.5, 10.95], [0.38, 11.12], [0.22, 11.25], [0, 11.3], [-0.22, 11.25], [-0.38, 11.12], [-0.5, 10.95], [-0.7, 10.82], [-1.1, 10.72]];
  k.slab(crest.map(([x, y]) => [xc + x * f, y + 0.1]), -0.05, WALL + 0.08, C.white);
  for (const sx of [-1, 1]) k.slab(k.roundTop(xc + sx * 0.75 * f, 10.82, 0.32, { n: 6 }), WALL + 0.08, WALL + 0.12, 'dcd8cc');
  k.mat('ijzer').rod([xc, 11.35, WALL - 0.02], [xc, 11.95, WALL - 0.02], 0.02, '2a2a2a', { n: 4 });
  k.block(xc, 11.68, WALL - 0.03, xc + 0.32, 11.8, WALL - 0.01, 'b8952e');
  // muurankers (vijftien volgens de RCE)
  for (const a of [0.25, 1.75, 3.45, 5.3, 7.3]) anker(s(a), 3.75);
  for (const a of [0.95, 2.55, 4.3, 6.3]) anker(s(a), 6.95);
  for (const a of [1.55, 5.9]) anker(s(a), 8.0);
  for (const a of [2.15, 5.3]) anker(s(a), 9.45);
  for (const a of [2.7, 4.75]) anker(s(a), 10.2, 0.35);
  // gele deuromlijsting: pilasters, hoofdgestel, etalageraam, gesneden donker paneel, deur met reliëf-bovenlicht
  k.mat('schrijnwerk');
  k.block(s(3.25), 3.8, 0, R, 4.22, WALL + 0.16, C.portal);
  k.ledge(s(3.2), R + 0.02, 4.22, prof([[0.22, 0.05], [0.28, 0.1]]), C.portal);
  for (const [a, b] of [[3.25, 3.75], [5.15, 5.34], [5.79, 6.06], [7.1, 7.6]]) {
    k.block(s(a), 0.35, 0, s(b), 3.8, WALL + 0.12, C.portal);
    k.block(s(a) - 0.03, 3.55, 0, s(b) + 0.03, 3.8, WALL + 0.15, C.portalD);
  }
  k.mat('natuursteen').block(s(3.2), 0, 0, R, 0.35, WALL + 0.14, '3a3d3b');
  k.pane(s(4.45), 0.5, 3.55, 1.4 * f, { z: WALL - 0.04, colour: C.inner, glass: C.glass, cols: 1, transom: 2.75, top: { cols: 2 }, frame: 0.06 });
  k.mat('schrijnwerk').block(s(3.75), 0.35, WALL - 0.06, s(5.15), 0.5, WALL + 0.02, C.portal);
  k.block(s(5.34), 0.35, WALL - 0.02, s(5.79), 3.55, WALL + 0.05, '1f2523');
  k.pane(s(6.58), 0.02, 2.55, 1.04 * f, { z: WALL - 0.05, colour: '1c2220', glass: '1c2220', frame: 0.08, panel: 2.5, panelColour: '1f2523' });
  k.block(s(6.06), 2.55, WALL - 0.04, s(7.1), 3.55, WALL - 0.01, C.relief);
  k.block(s(6.2), 2.68, WALL - 0.01, s(6.96), 3.42, WALL + 0.01, 'c4c1b7');
  // daken naast en achter de trapgevel (zadeldak; de pannen naast de schouders zijn op de foto's zichtbaar)
  k.mat('dak');
  k.add([[L, EAVE + 0.05, WALL + 0.2], [s(ST[0][0]), 8.9, WALL + 0.02], [s(ST[0][0]), 8.9, -6], [L, EAVE + 0.05, -6]], [[0, 1, 2, 3]], C.tile);
  k.add([[R, EAVE + 0.05, WALL + 0.2], [R, EAVE + 0.05, -6], [s(ST[0][1]), 8.9, -6], [s(ST[0][1]), 8.9, WALL + 0.02]], [[0, 1, 2, 3]], C.tile);
  k.add([[s(ST[0][0]), 8.9, -0.1], [xc, 10.4, -0.1], [xc, 10.4, -6], [s(ST[0][0]), 8.9, -6]], [[0, 1, 2, 3]], C.tile);
  k.add([[s(ST[0][1]), 8.9, -0.1], [s(ST[0][1]), 8.9, -6], [xc, 10.4, -6], [xc, 10.4, -0.1]], [[0, 1, 2, 3]], C.tile);
  // schoorstenen achter de schouders
  k.mat('baksteen');
  for (const a of [1.15, 6.25]) {
    k.block(s(a) - 0.3, 8.0, -1.0, s(a) + 0.3, 10.25, -0.45, C.brickD);
    k.block(s(a) - 0.38, 10.25, -1.08, s(a) + 0.38, 10.4, -0.37, '2c2c2c');
  }
}

// ── Oude Kijk in 't Jatstraat 16; Kleine Kromme Elleboog 3 (BAG 0014100010916331, 1915; 3D BAG 12,8 m): mauve
//    gepleisterd (2008 nog crème), steekt 2,95 m voor 18 uit. Voorgevel: drie assen met witte vensters op twee
//    verdiepingen, kroonlijst met grote consoles, pannen schilddak met dakkapel; donkergrijze stenen pui met brede
//    hoekpijler rechts. Mapillary 1238144183268999, 930349914428670 (2020) en RCE 20414721 (2008): indeling gezien,
//    verdeling over de BAG-breedte; hoogtes van de RCE-foto (73 px/m, gelijk aan 18). Op de foto's lijkt de
//    voorgevel smaller (~4,6 m) en de wang dieper dan in de BAG; hier aangehouden: de BAG. ──
const g16 = gevel('0014100010916331', [-272.8, 76.1], [-275.7, 70.7]);
const C16 = { wall: 'b7a5aa', wallD: 'a8969b', frame: 'f0eeea', glass: '2a3035', stone: '4a4d4c', stoneL: '5b5f5d', tile: '6b4335', cons: 'efece6' };
const PUI16 = 3.4, F16 = [[3.8, 5.8], [6.7, 9.0]], CB16 = 9.4;
{
  k.node('ok16-voor');
  const W = g16.breedte, L = -W / 2, R = W / 2, fr = (v) => L + v * W; // fracties van de breedte (RCE-foto)
  const AX = [0.21, 0.46, 0.72].map(fr), WW = 1.0;
  k.mat('pleister').slab(rect(L, PUI16, R, CB16), 0, WALL, C16.wall, { holes: AX.flatMap((x) => F16.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b))) });
  for (const x of AX) for (const [a, b] of F16) {
    k.pane(x, a, b, WW, { colour: C16.frame, glass: C16.glass, cols: 2, transom: b - 0.5, top: { cols: 2 }, frame: 0.08 });
    k.mat('pleister').block(x - WW / 2 - 0.05, a - 0.08, 0, x + WW / 2 + 0.05, a, WALL + 0.05, C16.wallD);
  }
  // kroonlijst met consoles, schilddak met dakkapel
  k.mat('schrijnwerk');
  k.block(L, CB16, 0, R, 9.6, WALL + 0.1, C16.cons);
  k.ledge(L - 0.25, R + 0.05, 9.6, prof([[0.3, 0.06], [0.55, 0.14]]), C16.cons);
  for (const v of [0.05, 0.335, 0.59, 0.85, 0.97]) k.block(fr(v) - 0.08, 8.5, WALL, fr(v) + 0.08, 9.4, WALL + 0.4, C16.cons);
  roofBack(L - 0.2, R, 9.75, 12.6, 3.0, C16.tile, { inset: 1.0, uit: 0.45 });
  const d0 = fr(0.36), d1 = fr(0.58), dz = -0.9;
  k.mat('schrijnwerk').block(d0, 10.2, dz - 1.2, d1, 11.6, dz, 'e8e6e0');
  k.block(d0 - 0.08, 11.6, dz - 1.3, d1 + 0.08, 11.7, dz + 0.1, '8e8f8f');
  k.pane((d0 + d1) / 2, 10.4, 11.45, (d1 - d0) - 0.3, { z: dz + 0.02, colour: C16.frame, glass: C16.glass, cols: 2, frame: 0.07 });
  // pui: donkergrijze stenen omlijsting, brede hoekpijler rechts, etalages en houten deur
  k.mat('natuursteen');
  k.block(L, 2.95, 0, R, PUI16, WALL + 0.12, C16.stone);
  k.block(fr(0.81), 0, 0, R, 2.95, WALL + 0.12, C16.stone);
  k.block(L, 0, 0, fr(0.04), 2.95, WALL + 0.1, C16.stone);
  k.block(fr(0.04), 0, 0, fr(0.8), 0.4, WALL + 0.06, C16.stoneL);
  k.pane(fr(0.22), 0.4, 2.95, 0.36 * W, { z: WALL - 0.04, colour: '3b3a36', glass: '30363a', frame: 0.07 });
  k.pane(fr(0.475), 0.02, 2.95, 0.15 * W, { z: WALL - 0.06, colour: '6b4a2c', glass: '2c2e2c', frame: 0.08, transom: 2.3 });
  k.pane(fr(0.68), 0.4, 2.95, 0.26 * W, { z: WALL - 0.04, colour: '3b3a36', glass: '30363a', frame: 0.07 });
}

// ── Noordwang van 16 (het stuk dat 2,95 m voor 18 uitsteekt; hoek aan de straat = links): mauve pleister, onder een
//    rondboogdeur, erboven per verdieping een hoog raam met een glazen balkonhek; de stenen hoekpijler van de pui
//    loopt om de hoek. Mapillary 1238144183268999 en 930349914428670: gezien; maten geschat. ──
const g16z = gapGevel([-275.7, 70.7], [-278.35, 72.0], { normaal: [-0.442, -0.897] });
{
  k.node('ok16-zij');
  const W = g16z.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const door = archHole(s(1.85), 0.02, 2.9, 1.0, 0.5), WX = s(1.55), WW = 0.85;
  k.mat('pleister').slab(rect(L, 0, R, CB16), 0, WALL, C16.wall, { holes: [door, ...F16.map(([a, b]) => rect(WX - WW / 2, a - 0.2, WX + WW / 2, b))] });
  k.mat('glas').slab(door, WALL - 0.08, WALL - 0.07, '2a2622', { sides: false });
  k.mat('pleister').arch(s(1.85), 2.4, 1.0, 0.5, 0.1, WALL, WALL + 0.04, C16.wallD, { n: 8 });
  for (const [a, b] of F16) {
    k.pane(WX, a - 0.2, b, WW, { colour: C16.frame, glass: C16.glass, cols: 2, transom: b - 0.5, frame: 0.08 });
    k.mat('ijzer');
    for (const xx of [WX - WW / 2 - 0.03, WX + WW / 2 + 0.03]) k.block(xx - 0.015, a - 0.2, WALL + 0.08, xx + 0.015, a + 0.79, WALL + 0.16, '6f7472');
    k.mat('ijzer').block(WX - WW / 2 - 0.05, a + 0.75, WALL + 0.08, WX + WW / 2 + 0.05, a + 0.79, WALL + 0.16, '6f7472');
  }
  k.mat('natuursteen');
  k.block(L, 0, 0, s(0.9), PUI16, WALL + 0.12, C16.stone);
  k.block(s(0.9), 0, 0, R, 0.4, WALL + 0.05, C16.stoneL);
  k.mat('schrijnwerk');
  k.block(L, CB16, 0, R, 9.6, WALL + 0.1, C16.cons);
  k.ledge(L, R + 0.05, 9.6, prof([[0.3, 0.06], [0.55, 0.14]]), C16.cons);
  for (const v of [0.7, 2.6]) k.block(s(v) - 0.08, 8.5, WALL, s(v) + 0.08, 9.4, WALL + 0.4, C16.cons);
  k.mat('dak').add([[L, 9.75, WALL + 0.45], [R, 9.75, WALL + 0.45], [R - 0.5, 12.4, -2.5], [L, 12.4, -2.5]], [[0, 1, 2, 3]], C16.tile);
}

// ── Oude Kijk in 't Jatstraat 14; Kleine Kromme Elleboog 2 (BAG 0014100010949399, 1913; 3D BAG 11,2 m): hoekpand aan
//    de Kleine Kromme Elleboog. Crème gepleisterde pilasterpui met donkergroene plint, houten (oranjebruine)
//    kozijnen: groot onderraam en een roedenbovenlicht; crème fries met opschrift (BLUE MOUNTAIN, blauw; Mapillary
//    1103541956806188). Erboven donkerbruine baksteen met twee vensters per verdieping in crème omlijstingen
//    en een crème kroonlijst. Mapillary 143611944416279, 1103541956806188 (2020) en 144232141018396 (2021): pui
//    gezien (schuin); maten en bovenbouw geschat. ──
const g14 = gevel('0014100010949399', [-269.6, 82.0], [-271.6, 78.2]);
const C14 = { cream: 'e2cd94', creamD: 'cdb77c', wood: '8a5a2c', plinth: '2a302d', glass: '30363a', brick: '5e3328', frame: 'efeee8', roof: '3f4144', sign: '1f3a6b' };
const pui14 = (L, R, s, W, corner) => {
  // corner: 'R' of 'L' = kant van de hoekpilaster aan de Kleine Kromme Elleboog
  k.mat('pleister');
  for (const [a, b] of [[0, 0.35], [W - 0.35, W]]) k.block(s(a), 0.55, 0, s(b), 3.75, WALL + 0.16, C14.cream);
  k.block(L, 3.75, 0, R, 4.4, WALL + 0.18, C14.cream);
  k.ledge(L - 0.04, R + 0.04, 4.4, prof([[0.24, 0.06], [0.32, 0.14]]), C14.creamD);
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.55, WALL + 0.18, C14.plinth);
  k.pane(s(W / 2), 0.55, 3.75, W - 0.7, { z: WALL + 0.02, colour: C14.wood, glass: C14.glass, frame: 0.1, transom: 2.65, top: { cols: Math.max(2, Math.round((W - 0.7) / 0.7)), rows: 2 } });
  void corner;
};
{
  k.node('ok14-voor');
  const W = g14.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AX = [1.15, 3.15].map(s), WW = 1.05, F = [[5.0, 7.0], [7.6, 9.3]], CB = 9.8;
  k.mat('baksteen').slab(rect(L, 4.4, R, CB), 0, WALL, C14.brick, { holes: AX.flatMap((x) => F.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b))) });
  for (const x of AX) for (const [a, b] of F) {
    k.pane(x, a, b, WW, { colour: C14.frame, glass: C14.glass, cols: 2, transom: b - 0.5, top: { cols: 2 }, frame: 0.08 });
    k.mat('pleister');
    k.block(x - WW / 2 - 0.12, a - 0.1, 0, x + WW / 2 + 0.12, a, WALL + 0.06, C14.cream);
    k.block(x - WW / 2 - 0.12, b, 0, x + WW / 2 + 0.12, b + 0.18, WALL + 0.06, C14.cream);
  }
  k.mat('pleister');
  for (const y of [6.95, 7.45]) k.block(L, y, 0, R, y + 0.08, WALL + 0.02, C14.creamD);
  k.block(L, CB, 0, R, 10.15, WALL + 0.08, C14.cream);
  k.ledge(L - 0.06, R + 0.06, 10.15, prof([[0.2, 0.06], [0.36, 0.14]]), C14.cream);
  roofBack(L, R, 10.3, 11.2, 3.0, C14.roof, { uit: 0.2 });
  pui14(L, R, s, W, 'R');
  merkBord(k, 'Blue Mountain', { x: s(W / 2), y: 3.82, z: WALL + 0.185, w: W - 1.0, h: 0.3, tekst: 'BLUE MOUNTAIN', bord: false, fg: '2f4f8a', font: 'archivo', depth: 0.012 });
}
// ── Zijgevel van 14 aan de Kleine Kromme Elleboog (eerste 3,5 m vanaf de hoek; hoek aan de straat = links): de pui
//    loopt om de hoek met één groot roedenraam; erboven baksteen met één venster per verdieping. Gezien op
//    143611944416279 (2020); maten geschat. ──
const g14z = gapGevel([-271.6, 78.2], [-274.77, 79.69], { normaal: [-0.425, -0.905] });
{
  k.node('ok14-zij');
  const W = g14z.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.mat('baksteen').slab(rect(L, 4.4, R, 9.8), 0, WALL, C14.brick, { holes: [[5.0, 7.0], [7.6, 9.3]].map(([a, b]) => rect(s(1.6) - 0.5, a, s(1.6) + 0.5, b)) });
  for (const [a, b] of [[5.0, 7.0], [7.6, 9.3]]) k.pane(s(1.6), a, b, 1.0, { colour: C14.frame, glass: C14.glass, cols: 2, transom: b - 0.5, top: { cols: 2 }, frame: 0.08 });
  k.mat('pleister').block(L, 9.8, 0, R, 10.15, WALL + 0.08, C14.cream);
  k.ledge(L, R, 10.15, prof([[0.2, 0.06], [0.36, 0.14]]), C14.cream);
  pui14(L, R, s, W, 'L');
}

// ── Oude Kijk in 't Jatstraat 12; Kleine Kromme Elleboog 2-1, 2-2 (BAG 0014100010958865, kern 1600; 3D BAG 9,1 m):
//    wit gepleisterd, twee verdiepingen met elk twee vensters, witte kroonlijst; witte houten winkelpui met een
//    rood-wit gestreept zonnescherm (2020; in 2021 wit). Alleen schuin gezien op 474368093677645 (2020) en
//    175012584522832 (2021): indeling gezien, maten geschat. ──
const g12 = gevel('0014100010958865', [-267.3, 86.1], [-269.6, 82.0]);
{
  k.node('ok12-voor');
  const W = g12.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eeece6', wallD: 'dedbd2', frame: 'f6f5f1', glass: '2a3035', pui: 'f3f2ee', red: 'b5322f', roof: '3e3f42' };
  const AX = [1.2, 3.5].map(s), WW = 1.0, F = [[4.2, 6.1], [6.8, 8.3]], CB = 8.55;
  k.mat('pleister').slab(rect(L, 3.4, R, CB), 0, WALL, C.wall, { holes: AX.flatMap((x) => F.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b))) });
  for (const x of AX) for (const [a, b] of F) {
    k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: b - 0.45, top: { cols: 2 }, frame: 0.08 });
    k.mat('pleister').block(x - WW / 2 - 0.05, a - 0.08, 0, x + WW / 2 + 0.05, a, WALL + 0.05, C.wallD);
  }
  k.mat('pleister').block(L, CB, 0, R, 8.85, WALL + 0.08, C.wall);
  k.ledge(L - 0.06, R + 0.06, 8.85, prof([[0.18, 0.06], [0.3, 0.12]]), C.wallD);
  roofBack(L, R, 9.0, 10.6, 3.5, C.roof, { uit: 0.2 });
  // witte winkelpui, deur rechts, gestreept zonnescherm
  k.mat('schrijnwerk');
  k.block(L, 3.05, 0, R, 3.4, WALL + 0.12, C.pui);
  for (const [a, b] of [[0, 0.25], [3.1, 3.3], [W - 0.2, W]]) k.block(s(a), 0, 0, s(b), 3.05, WALL + 0.08, C.pui);
  k.block(s(0.25), 0, 0, s(3.1), 0.55, WALL + 0.06, C.pui);
  k.pane(s(1.675), 0.55, 3.0, 2.85, { z: WALL - 0.03, colour: C.pui, glass: '30363a', frame: 0.06, cols: 2, transom: 2.4 });
  k.pane(s(3.95), 0.02, 2.75, 0.95, { z: WALL - 0.05, colour: C.pui, glass: '2c3034', frame: 0.08, panel: 1.0 });
  const n = 8;
  for (let i = 0; i < n; i++) doek(s(0.15 + (i * (W - 0.3)) / n), s(0.15 + ((i + 1) * (W - 0.3)) / n), 3.3, WALL + 0.12, 2.6, WALL + 1.05, i % 2 ? 'f2f0ea' : C.red);
}

// ════════════════════════════ oostwand: 19, hoek Broerstraat ════════════════════════════

// ── Oude Kijk in 't Jatstraat 19 (BAG 0014100010960308, rijksmonument 486108, 1896, A.Th. van Elmpt, neogotiek;
//    3D BAG 14,6 m). Roodbruine baksteen, drie bouwlagen onder een afgeknot leien schilddak. Begane grond geheel
//    glaspuien tussen bakstenen muurdammen met hardstenen voet en zwart geglazuurde banden, stalen latei.
//    Verdiepingen: vensters in nissen, lisenen die bij het fries samenkomen in segmentbogen, cordonlijst onder de
//    eerste verdieping, bakgoot. Westgevel vijf traveeën met een topgevel boven de twee zuidelijke; afgeschuinde
//    noordwesthoek met ingang, erker op consoles, balkon en een topgevel met halfrond venster; noordgevel twee
//    traveeën plus een smalle toegangstravee. Commons 11923568 (CWKramer 2010) en 105601343 (Jan Geerling 2015),
//    Mapillary 930349914428670 (2020): indeling gezien (RCE-omschrijving); maten geschat binnen de 3D BAG. ──
const C19 = { brick: '8c5243', brickD: '7a4537', stone: '7f8786', black: '1d1d1f', frame: '5c1e22', glass: '2a3035', lintel: '2d3633', slate: '4a4d56', cord: '6c3b30' };
const PUI19 = 4.3, F19a = [5.15, 7.4], F19b = [8.2, 10.1], GOOT = 11.2;
/** Gevel van 19: traveeën [van, tot] (s), met puien, lisenen, vensters en bakgoot. */
const gevel19 = (W, s, travees, { deur = null } = {}) => {
  const L = -W / 2, R = W / 2;
  const holes = [];
  for (const [a, b] of travees) {
    const x = s((a + b) / 2), w = Math.min(1.6, b - a - 0.9);
    holes.push(archHole(x, F19a[0], F19a[1], w, 0.25));
    holes.push(rect(x - w / 2, F19b[0], x + w / 2, F19b[1]));
  }
  k.mat('baksteen').slab(rect(L, PUI19, R, GOOT - 0.3), 0, WALL, C19.brick, { holes });
  for (const [a, b] of travees) {
    const x = s((a + b) / 2), w = Math.min(1.6, b - a - 0.9);
    k.pane(x, F19a[0], F19a[1] - 0.25, w, { colour: C19.frame, glass: C19.glass, cols: 2, transom: F19a[1] - 0.85, top: { cols: 4, rows: 2 }, frame: 0.08, arched: 0.25 });
    k.mat('baksteen').arch(x, F19a[1] - 0.05, w + 0.1, 0.27, 0.16, WALL, WALL + 0.04, C19.brickD, { n: 8 });
    // tweede verdieping: hoger middenraam, lagere zijramen
    const wm = w * 0.44, ws = (w - wm) / 2;
    k.pane(x, F19b[0], F19b[1], wm, { colour: C19.frame, glass: C19.glass, transom: F19b[1] - 0.5, top: { cols: 2, rows: 2 }, frame: 0.07 });
    for (const sx of [-1, 1]) {
      k.pane(x + sx * (wm / 2 + ws / 2), F19b[0], F19b[1] - 0.3, ws, { colour: C19.frame, glass: C19.glass, transom: F19b[1] - 0.75, top: { cols: 1, rows: 2 }, frame: 0.06 });
      k.mat('baksteen').block(x + sx * (wm / 2 + ws / 2) - ws / 2, F19b[1] - 0.3, WALL - 0.02, x + sx * (wm / 2 + ws / 2) + ws / 2, F19b[1], WALL, C19.brickD);
    }
    k.mat('natuursteen');
    k.block(x - w / 2 - 0.06, F19a[0] - 0.08, 0, x + w / 2 + 0.06, F19a[0], WALL + 0.07, C19.stone);
    k.block(x - w / 2 - 0.06, F19b[0] - 0.08, 0, x + w / 2 + 0.06, F19b[0], WALL + 0.07, C19.stone);
    // segmentboog tussen de lisenen bij het fries
    k.mat('baksteen').arch(s((a + b) / 2), 10.35, (b - a) * 0.86, 0.3, 0.18, WALL, WALL + 0.08, C19.brickD, { n: 8 });
    // pui: glas tussen de muurdammen
    k.pane(x, 0.55, PUI19 - 0.32, b - a - 0.5, { z: WALL - 0.04, colour: '2b302e', glass: '30363a', frame: 0.06, transom: 3.1, top: { cols: 3 } });
  }
  // muurdammen met hardstenen voet en zwarte banden, lisenen, latei, cordonlijst, bakgoot
  const dammen = [...new Set(travees.flatMap(([a, b]) => [a, b]))];
  for (const d of dammen) {
    const x0 = Math.max(L, s(d) - 0.25), x1 = Math.min(R, s(d) + 0.25);
    k.mat('baksteen').block(x0, 0.9, 0, x1, PUI19 - 0.3, WALL + 0.1, C19.brick);
    k.mat('natuursteen').block(x0 - 0.02, 0, 0, x1 + 0.02, 0.9, WALL + 0.13, C19.stone);
    k.block(x0 - 0.03, PUI19 - 0.55, 0, x1 + 0.03, PUI19 - 0.3, WALL + 0.14, C19.stone);
    for (const y of [1.6, 2.4, 3.2]) k.mat('baksteen').block(x0, y, WALL + 0.1, x1, y + 0.16, WALL + 0.11, C19.black);
    k.mat('baksteen').block(Math.max(L, s(d) - 0.18), PUI19, 0, Math.min(R, s(d) + 0.18), 10.35, WALL + 0.08, C19.brick);
  }
  for (const [a, b] of travees) k.mat('natuursteen').block(s(a) + 0.25, 0, 0, s(b) - 0.25, 0.55, WALL + 0.06, C19.stone);
  k.mat('ijzer').block(L, PUI19 - 0.3, 0, R, PUI19, WALL + 0.1, C19.lintel);
  k.mat('baksteen').block(L, 4.75, 0, R, 4.92, WALL + 0.05, C19.cord);
  k.block(L, 4.8, WALL + 0.05, R, 4.86, WALL + 0.06, C19.black);
  k.block(L, 10.35, 0, R, GOOT - 0.3, WALL + 0.06, C19.brick);
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, GOOT - 0.3, prof([[0.12, 0.08], [0.3, 0.2], [0.4, 0.3]]), '5a5d5f');
  if (deur) {
    const [a, b] = deur;
    k.pane(s((a + b) / 2), 0.02, 2.9, (b - a) - 0.2, { z: WALL - 0.05, colour: C19.frame, glass: '2c2a28', frame: 0.08, panel: 1.1, panelColour: C19.frame, transom: 2.4 });
  }
  void R;
};

const g19w = gevel('0014100010960308', [-267.9, 69.3], [-260.9, 81.7]);
{
  k.node('ok19-west');
  const W = g19w.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, t = W / 5;
  gevel19(W, s, [0, 1, 2, 3, 4].map((i) => [i * t, (i + 1) * t]));
  // afgeknot schilddak met kapellen
  roofBack(L, R, GOOT, 14.0, 3.2, C19.slate, { uit: 0.35, inset: 0.8 });
  for (const a of [1.5 * t, 2.5 * t]) {
    const x = s(a), dz = -0.9;
    k.mat('schrijnwerk').block(x - 0.45, GOOT + 0.3, dz - 1.0, x + 0.45, 12.6, dz, '3b3f44');
    k.pane(x, 11.65, 12.4, 0.55, { z: dz + 0.02, colour: 'e8e4da', glass: C19.glass, frame: 0.06 });
  }
  // topgevel boven de twee zuidelijke traveeën: venster en trijshuisje
  const g0 = s(3 * t + 0.15), g1 = s(W - 0.15), gm = (g0 + g1) / 2;
  k.mat('baksteen').slab([[g0, GOOT - 0.1], [g1, GOOT - 0.1], [g1, 12.2], [gm + 0.35, 14.15], [gm - 0.35, 14.15], [g0, 12.2]], -0.2, WALL, C19.brick, { holes: [archHole(gm, 11.7, 13.0, 1.0, 0.5)] });
  k.pane(gm, 11.7, 12.5, 1.0, { colour: C19.frame, glass: C19.glass, cols: 2, frame: 0.07, arched: 0.5 });
  k.mat('natuursteen');
  k.ledgeAlong(g0 - 0.1, 12.15, gm - 0.35, 14.2, prof([[0.06, 0.16]]), C19.stone);
  k.ledgeAlong(gm + 0.35, 14.2, g1 + 0.1, 12.15, prof([[0.06, 0.16]]), C19.stone);
  k.block(gm - 0.42, 14.15, -0.2, gm + 0.42, 14.3, WALL + 0.06, C19.stone);
  k.mat('schrijnwerk').block(gm - 0.3, 13.25, WALL, gm + 0.3, 13.95, WALL + 0.5, '3b3f44');
  for (const x of [g0, g1]) k.turned(x, GOOT - 0.2, WALL - 0.05, [[0, 0.16], [0.7, 0.16], [0.7, 0.1], [1.2, 0.02], [1.25, 0]], C19.stone, { n: 6 });
}

// ── Afgeschuinde noordwesthoek van 19 (2,3 m): ingang (dubbele deur onder een segmentboog met driedelig bovenlicht),
//    erker op consoles op de eerste verdieping, balkon met gemetselde balustrade op de tweede, topgevel met halfrond
//    venster en hardstenen afdekking tot de nok van de 3D BAG (14,6 m). ──
const g19h = gevel('0014100010960308', [-267.6, 67.0], [-268.2, 69.2]);
{
  k.node('ok19-hoek');
  const W = g19h.breedte, L = -W / 2, R = W / 2;
  const door = archHole(0, 0.02, 3.6, 1.45, 0.3);
  k.mat('baksteen').slab([[L, 0], [R, 0], [R, 12.0], [0.25, 14.55], [-0.25, 14.55], [L, 12.0]], -0.3, WALL, C19.brick, {
    holes: [door, rect(-0.45, 9.0, 0.45, 10.3), archHole(0, 11.7, 13.1, 0.8, 0.4)],
  });
  k.mat('schrijnwerk');
  k.pane(0, 0.02, 2.75, 1.35, { z: WALL - 0.06, colour: C19.frame, glass: '2c2a28', frame: 0.09, panel: 1.2, panelColour: C19.frame, cols: 2 });
  for (const i of [-1, 0, 1]) k.mat('glas').slab(archHole(i * 0.45, 2.85, 3.5, 0.38, 0.19), WALL - 0.06, WALL - 0.05, i ? '6d7a5a' : '7b5a4a', { sides: false });
  k.mat('baksteen').arch(0, 3.4, 1.6, 0.35, 0.25, WALL, WALL + 0.06, 'b06a4c', { n: 8 });
  for (const sx of [-1, 1]) {
    k.mat('natuursteen').block(sx * W / 2 - (sx > 0 ? 0.35 : 0), 0, 0, sx * W / 2 + (sx > 0 ? 0 : 0.35), 0.9, WALL + 0.13, C19.stone);
    for (const y of [1.6, 2.4, 3.2]) k.mat('baksteen').block(sx > 0 ? R - 0.35 : L, y, WALL, sx > 0 ? R : L + 0.35, y + 0.16, WALL + 0.02, C19.black);
  }
  // erker (0,55 m uit de gevel) op uitgemetselde consoles
  const EZ = WALL + 0.55, ex0 = L + 0.15, ex1 = R - 0.15;
  k.mat('natuursteen');
  for (const x of [ex0 + 0.15, ex1 - 0.15]) k.slab([[x - 0.15, 4.0], [x + 0.15, 4.0], [x + 0.15, 4.6], [x - 0.15, 4.6]], WALL, EZ, C19.stone);
  k.mat('baksteen').block(ex0, 4.6, WALL, ex1, 5.0, EZ, C19.brick);
  k.block(ex0, 4.75, EZ, ex1, 4.83, EZ + 0.01, C19.black);
  k.block(ex0, 5.0, WALL, ex0 + 0.12, 7.6, EZ, C19.brick);
  k.block(ex1 - 0.12, 5.0, WALL, ex1, 7.6, EZ, C19.brick);
  k.block(ex0, 7.6, WALL, ex1, 8.0, EZ, C19.brick);
  k.pane(0, 5.0, 7.6, ex1 - ex0 - 0.24, { z: EZ - 0.08, colour: C19.frame, glass: C19.glass, cols: 3, transom: 6.95, top: { cols: 6, rows: 2 }, frame: 0.08 });
  // balkon met gemetselde balustrade
  k.mat('natuursteen').block(ex0 - 0.03, 8.0, WALL, ex1 + 0.03, 8.12, EZ + 0.04, C19.stone);
  k.mat('baksteen').block(ex0, 8.12, EZ - 0.12, ex1, 8.75, EZ, C19.brick);
  for (const sx of [-1, 1]) k.block(sx > 0 ? ex1 - 0.12 : ex0, 8.12, WALL, sx > 0 ? ex1 : ex0 + 0.12, 8.75, EZ, C19.brick);
  k.mat('natuursteen').block(ex0 - 0.03, 8.75, WALL, ex1 + 0.03, 8.85, EZ + 0.03, C19.stone);
  k.pane(0, 8.2, 10.3, 0.9, { z: WALL - 0.05, colour: C19.frame, glass: C19.glass, cols: 2, transom: 9.7, top: { cols: 2 }, frame: 0.07 });
  k.pane(0, 11.7, 12.7, 0.8, { colour: C19.frame, glass: C19.glass, cols: 2, frame: 0.07, arched: 0.4 });
  k.mat('baksteen').arch(0, 12.65, 1.0, 0.5, 0.18, WALL, WALL + 0.05, 'b06a4c', { n: 8 });
  k.block(L, GOOT - 0.3, 0, R, GOOT, WALL + 0.25, C19.brickD);
  k.mat('natuursteen');
  k.ledgeAlong(L - 0.1, 11.95, -0.25, 14.6, prof([[0.06, 0.16]]), C19.stone);
  k.ledgeAlong(0.25, 14.6, R + 0.1, 11.95, prof([[0.06, 0.16]]), C19.stone);
  k.block(-0.32, 14.55, -0.3, 0.32, 14.7, WALL + 0.06, C19.stone);
  for (const x of [L, R]) k.turned(x, 11.2, WALL - 0.05, [[0, 0.16], [0.6, 0.16], [0.6, 0.1], [1.1, 0.02], [1.15, 0]], C19.stone, { n: 6 });
  k.turned(0, 14.7, WALL - 0.1, [[0, 0.1], [0.35, 0.08], [0.7, 0.01], [0.75, 0]], C19.stone, { n: 6 });
}

// ── Noordgevel van 19 aan de Broerstraat (6,8 m): smalle toegangstravee aan de oostkant (links gezien vanaf de
//    straat) en twee traveeën met glaspuien; verdiepingen als de westgevel. ──
const g19n = gevel('0014100010960308', [-261.6, 63.8], [-267.6, 67.0]);
{
  k.node('ok19-noord');
  const W = g19n.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, T0 = 1.4, t = (W - T0) / 2;
  gevel19(W, s, [[T0, T0 + t], [T0 + t, W]], {});
  // toegangstravee: deur, smalle vensters
  k.pane(s(T0 / 2), 0.02, 2.9, 0.95, { z: WALL - 0.05, colour: C19.frame, glass: '2c2a28', frame: 0.08, panel: 1.1, panelColour: C19.frame, transom: 2.4 });
  k.mat('baksteen').block(L, 0.9, 0, s(T0 - 0.25), PUI19 - 0.3, WALL - 0.04, C19.brick);
  k.mat('natuursteen').block(L, 0, 0, s(T0 - 0.25), 0.9, WALL + 0.06, C19.stone);
  roofBack(L, R, GOOT, 14.0, 3.2, C19.slate, { uit: 0.35, inset: 0.8 });
}

// Niet-uniform schalen (ok20-voor: plak-3-maten op de echte breedte van 20); normalen met de inverse transpose.
const kit = {
  stats: () => k.stats(),
  build: () => {
    const b = k.build();
    for (const n of b.nodes) {
      const sc = schaal.get(n.name);
      if (!sc) continue;
      const [fx, fy] = sc;
      for (const p of n.prims) {
        for (let i = 0; i < p.positions.length; i += 3) { p.positions[i] *= fx; p.positions[i + 1] *= fy; }
        for (let i = 0; i < p.normals.length; i += 3) {
          const nx = p.normals[i] / fx, ny = p.normals[i + 1] / fy, nz = p.normals[i + 2], l = Math.hypot(nx, ny, nz) || 1;
          p.normals[i] = nx / l; p.normals[i + 1] = ny / l; p.normals[i + 2] = nz / l;
        }
      }
    }
    return b;
  },
};

save('oude-kijk-in-t-jatstraat-4', kit, [
  { knoop: 'ok22-voor', bag: '0014100010949420', gevel: g22 },
  { knoop: 'ok22-strook', bag: '0014100010949420', gevel: gP22 },
  { knoop: 'ok20-voor', bag: '0014100010935137', gevel: g20 },
  { knoop: 'ok18-voor', bag: '0014100010907059', gevel: g18, schil: { hoogte: 7.2, helling: 0.3 } },
  { knoop: 'ok16-voor', bag: '0014100010916331', gevel: g16 },
  { knoop: 'ok16-zij', bag: '0014100010916331', gevel: g16z },
  { knoop: 'ok14-voor', bag: '0014100010949399', gevel: g14 },
  { knoop: 'ok14-zij', bag: '0014100010949399', gevel: g14z },
  { knoop: 'ok12-voor', bag: '0014100010958865', gevel: g12 },
  { knoop: 'ok19-west', bag: '0014100010960308', gevel: g19w },
  { knoop: 'ok19-hoek', bag: '0014100010960308', gevel: g19h },
  { knoop: 'ok19-noord', bag: '0014100010960308', gevel: g19n },
], { bron: 'docs/panden/oude-kijk-in-t-jatstraat-4.md', append: true });
for (const [n, g] of Object.entries({ g22, gP22, g20, g18, g16, g16z, g14, g14z, g12, g19w, g19h, g19n })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
