// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poelestraat, westelijk deel (plak 1): zuidwand Poelestraat 3 (neorenaissance 1898, rode baksteen met erker en
// trapvormige middentop), 5 (wit gepleisterd, pui met twee gebogen etalages), 7 (baksteen, vijf assen, rode pui);
// noordwand Poelestraat 8 (grijze plaatpui, baksteen met schelpbogen, zandstenen top 17e-eeuwse trant), 10/10a (wit,
// kwartronde luifel, erker en balkon) en 14 (blokvormig hoekpand, donkere baksteen, kroonlijst met consoles, hoog
// schilddak met twee schoorstenen; twee gevels).
// Opschriften: echte namen in huisstijl (Domino's Pizza met het dominosteentje, StadsGarderobe), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/poelestraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/poelestraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { loadMerkFonts, merkBord, schijf, measure } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const MERK = await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const plint = (L, R, col = '5f5d5a', d = WALL + 0.1) => k.mat('natuursteen').block(L, 0, 0, R, 0.05, d, col);
/** Zadeldak/schilddak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

// ── Poelestraat 3 (BAG 0014100010934707, 1898): rode baksteen met witte banden; links (oost) de neorenaissance-
//    gevel van 6,2 m met erker op consoles, rondboogvensters, blinde arcade, fries met ruitjes, kroonlijst en een
//    smalle middentop met pinakels; rechts (west) een smalle strook van 2,4 m met de bovendeur (3a). Zwarte pui met
//    reclameband. Maten: Commons 'Poelestraat 3-3a.jpg' (Hardscarf 2017, frontaal; 79,5 px/m op halve resolutie). ──
const g3 = gevel('0014100010934707', [191.0, 124.1], [182.4, 124.1]);
{
  k.node('p3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '763529', brick2: '6c3026', white: 'efebe1', stone: 'ddd6c4', frame: 'f2efe6', glass: '2b3236', pui: '1b1c1e', tile: 'f1f0ea', door: 'b8652e', roof: '3b3d42' };
  const SL = R - 2.4; // grens hoofdgevel | strook 3a
  const cx = (L + SL) / 2, AX = [cx - 1.85, cx + 1.85], WW = 1.2, EW = 2.7;
  const PUI = 2.2, FAS = 3.02, TEG = 4.97, TOP = 12.9;
  // baksteen hoofdgevel (vanaf de tegelzone) met gaten
  const holes = [];
  for (const x of AX) {
    holes.push(rect(x - WW / 2, 5.03, x + WW / 2, 7.42));
    holes.push(rect(x - WW / 2, 8.68, x + WW / 2, 10.88));
  }
  holes.push(rect(cx - WW / 2, 8.68, cx + WW / 2, 10.88));
  k.mat('baksteen').slab(rect(L, TEG, SL, 12.0), 0, WALL, C.brick, { holes });
  // witte tegelzone boven de pui (geglazuurde tegels)
  k.mat('pleister').block(L, FAS, 0, SL, TEG, WALL + 0.02, C.tile);
  // ramen: onder rondboog (bovenlicht), boven met tussendorpel
  for (const x of AX) {
    k.pane(x, 5.03, 7.42, WW, { colour: C.frame, glass: C.glass, transom: 6.75, cols: 2, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.pane(x, 8.68, 10.88, WW, { colour: C.frame, glass: C.glass, transom: 10.25, cols: 2, top: { cols: 3, rows: 1 }, frame: 0.07 });
  }
  k.pane(cx, 8.68, 10.88, WW, { colour: C.frame, glass: C.glass, transom: 10.25, cols: 2, top: { cols: 3, rows: 1 }, frame: 0.07 });
  k.mat('pleister');
  for (const x of AX) {
    k.slab([[x - WW / 2 - 0.08, 7.42], [x + WW / 2 + 0.08, 7.42], ...k.roundTop(x, 7.42, WW + 0.16, { n: 8, rise: 0.57 }).slice(1, -1).reverse()], 0, WALL + 0.03, C.white); // wit boogveld
    k.arch(x, 7.42, WW + 0.16, 0.57, 0.1, 0, WALL + 0.06, 'd9d3c3', { n: 8 });
    k.block(x - WW / 2 - 0.12, 4.93, 0, x + WW / 2 + 0.12, 5.05, WALL + 0.06, C.white); // dorpel
    k.block(x - 0.75, 7.99, 0, x + 0.75, 8.62, WALL + 0.04, C.white); // blinde arcade
    for (let j = 0; j < 4; j++) k.block(x - 0.62 + j * 0.36, 8.05, WALL + 0.04, x - 0.5 + j * 0.36, 8.5, WALL + 0.06, 'd9d3c3');
    k.block(x - WW / 2 - 0.1, 8.58, 0, x + WW / 2 + 0.1, 8.68, WALL + 0.06, C.white); // dorpel boven
    k.arch(x, 10.88, WW + 0.1, 0.35, 0.16, 0, WALL + 0.03, C.white, { n: 6 }); // segmentboog met sluitsteen
    k.block(x - 0.1, 10.95, 0, x + 0.1, 11.45, WALL + 0.06, C.white);
  }
  // witte banden over de baksteen
  for (const y of [6.2, 9.7]) k.block(L, y, 0, SL, y + 0.12, WALL + 0.03, C.white);
  k.block(L, 4.97, 0, SL, 5.05, WALL + 0.05, C.white);
  // erker op consoles, met balkon erboven
  {
    const z1 = WALL + 0.55;
    k.mat('pleister');
    k.block(cx - EW / 2, 5.28, 0, cx + EW / 2, 5.41, z1, C.white); // vloer
    k.block(cx - EW / 2 + 0.2, 4.4, 0, cx + EW / 2 - 0.2, 5.28, z1 - 0.15, C.white); // borstwering/console
    for (const s of [-1, 1]) k.block(cx + s * (EW / 2 - 0.3) - 0.12, 4.09, 0, cx + s * (EW / 2 - 0.3) + 0.12, 4.4, z1 - 0.1, C.stone);
    k.block(cx - EW / 2, 7.99, 0, cx + EW / 2, 8.74, z1 + 0.05, C.white); // erkerlijst
    k.ledge(cx - EW / 2 - 0.05, cx + EW / 2 + 0.05, 8.6, [[z1, 0], [z1 + 0.12, 0], [z1 + 0.12, 0.14], [z1, 0.14]], C.white);
    for (const s of [-1, 1]) k.block(cx + s * EW / 2 - (s > 0 ? 0.12 : 0), 5.41, 0, cx + s * EW / 2 + (s < 0 ? 0.12 : 0), 7.99, z1, C.white); // zijstijlen
    k.pane(cx, 5.41, 7.99, EW - 0.24, { z: z1 - 0.06, colour: C.frame, glass: C.glass, cols: 3, transom: 7.45, top: { cols: 3, rows: 1 }, frame: 0.07 });
    // balustrade op de erker
    k.block(cx - EW / 2, 9.25, 0, cx + EW / 2, 9.33, z1 + 0.02, C.white);
    for (let x = cx - EW / 2 + 0.1; x < cx + EW / 2 - 0.05; x += 0.18) k.block(x - 0.035, 8.74, z1 - 0.08, x + 0.035, 9.25, z1 - 0.01, C.white);
  }
  // fries met witte ruitjes en kroonlijst op consoles (zijvakken), middentop
  k.mat('baksteen').block(L, 12.0, 0, SL, 12.5, WALL, C.brick);
  k.mat('pleister');
  for (const x of [L + 0.75, L + 1.6, SL - 1.6, SL - 0.75]) k.box(x, 12.25, WALL + 0.02, 0.22, 0.22, 0.04, C.white, { roll: Math.PI / 4 });
  for (const x of [L + 0.15, L + 1.2, cx - 1.05, cx + 1.05, SL - 1.2, SL - 0.15]) k.block(x - 0.08, 11.95, 0, x + 0.08, 12.55, WALL + 0.18, C.white); // consoles
  k.ledge(L - 0.05, cx - 1.0, 12.5, prof([[0.12, 0.1], [0.26, 0.15], [0.36, 0.15]]), C.white);
  k.ledge(cx + 1.0, SL, 12.5, prof([[0.12, 0.1], [0.26, 0.15], [0.36, 0.15]]), C.white);
  // middentop (2 m breed): venster, rondboogjes, lijst, pinakels, getrapte top met makelaar
  {
    const g0 = cx - 1.0, g1 = cx + 1.0;
    k.mat('baksteen').slab([[g0, 12.0], [g1, 12.0], [g1, 14.3], [cx + 0.55, 14.3], [cx + 0.55, 15.0], [cx + 0.25, 15.0], [cx + 0.25, 15.7], [cx - 0.25, 15.7], [cx - 0.25, 15.0], [cx - 0.55, 15.0], [cx - 0.55, 14.3], [g0, 14.3]], -0.6, WALL, C.brick,
      { holes: [rect(cx - 0.45, 12.05, cx + 0.45, 13.0)] });
    k.pane(cx, 12.05, 13.0, 0.9, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
    k.mat('pleister');
    k.block(g0 - 0.05, 13.0, 0, g1 + 0.05, 13.1, WALL + 0.05, C.white);
    for (const s of [-0.45, 0.45]) k.arch(cx + s, 13.4, 0.8, 0.4, 0.1, 0, WALL + 0.04, C.white, { n: 6 });
    k.ledge(g0 - 0.1, g1 + 0.1, 14.3, prof([[0.08, 0.08], [0.16, 0.12]]), C.white);
    for (const x of [g0 + 0.1, g1 - 0.1]) k.turned(x, 14.5, WALL - 0.1, [[0, 0.12], [0.35, 0.12], [0.35, 0.08], [0.6, 0.02], [0.62, 0]], C.white, { n: 6 });
    k.block(cx - 0.6, 14.95, 0, cx + 0.6, 15.05, WALL + 0.05, C.white);
    k.turned(cx, 15.7, WALL - 0.15, [[0, 0.15], [0.3, 0.12], [0.5, 0.05], [0.7, 0.0]], C.white, { n: 6 }); // makelaar
  }
  // schilddak achter de zijvakken (leien) en dak achter de top
  roofBack(L, cx - 1.0, 12.9, 14.4, 2.6, C.roof, { inset: 0.9, uit: 0.2 });
  roofBack(cx + 1.0, SL, 12.9, 14.4, 2.6, C.roof, { inset: 0.9, uit: 0.2 });
  // strook 3a (rechts): smalle bakstenen travee met boogdeur, drie vensters met witte banden, getrapte top met
  //    rondboogvenster en pinakel (tot ~15,5 m)
  {
    const x0 = SL, x1 = R, xm = (x0 + x1) / 2;
    const sh = [[4.6, 7.4, 1.0], [8.7, 10.8, 0.9]];
    const top = [[x0, 13.4], [x1, 13.4], [x1, 14.2], [xm + 0.6, 14.2], [xm + 0.6, 14.9], [xm + 0.3, 14.9], [xm + 0.3, 15.4], [xm - 0.3, 15.4], [xm - 0.3, 14.9], [xm - 0.6, 14.9], [xm - 0.6, 14.2], [x0, 14.2]];
    k.mat('baksteen').slab([[x0, 0], [x1, 0], ...top.slice(1, -1), [x0, 14.2]], 0, WALL, C.brick2, { holes: [[...rect(xm - 0.55, 0.15, xm + 0.55, 2.4).slice(0, 2), ...k.roundTop(xm, 2.4, 1.1, { n: 6 }).reverse()], ...sh.map(([a, b, w]) => rect(xm - w / 2, a, xm + w / 2, b)), [...rect(xm - 0.4, 11.9, xm + 0.4, 12.9).slice(0, 2), ...k.roundTop(xm, 12.9, 0.8, { n: 6 }).reverse()]] });
    k.pane(xm, 0.15, 2.4 + 0.53, 1.1, { colour: C.door, glass: '3a2c24', panel: 1.9, arched: 0.48, frame: 0.09 });
    for (const [a, b, w] of sh) k.pane(xm, a, b, w, { colour: C.frame, glass: C.glass, transom: b - 0.55, top: { cols: 2, rows: 1 }, frame: 0.06 });
    k.pane(xm, 11.9, 12.9 + 0.38, 0.8, { colour: C.frame, glass: C.glass, arched: 0.34, frame: 0.06 });
    k.mat('pleister');
    for (const y of [2.95, 4.45, 7.4, 8.55, 10.8, 11.75]) k.block(x0, y, 0, x1, y + 0.13, WALL + 0.03, C.white);
    for (const [a, b, w] of sh) k.arch(xm, b, w + 0.2, 0.15, 0.14, 0, WALL + 0.02, C.white, { n: 4 });
    k.ledge(x0 - 0.02, x1 + 0.02, 14.2, prof([[0.06, 0.1]]), C.white);
    k.turned(xm, 15.4, WALL - 0.12, [[0, 0.12], [0.3, 0.1], [0.55, 0.03], [0.7, 0]], C.white, { n: 6 });
  }
  // pui: zwarte reclameband met Domino's Pizza en het dominosteentje (Commons, frontaal), donkere kozijnen
  k.mat('schrijnwerk').block(L + 0.15, PUI, 0, SL - 0.15, FAS, WALL + 0.18, C.pui);
  merkBord(k, "Domino's Pizza", { x: cx + 0.2, y: PUI + 0.18, z: WALL + 0.18, w: 2.3, h: 0.42, bord: false, fg: 'f4f4f2', font: 'archivoBlack', depth: 0.03 });
  // dominosteentje: blauw en rood vak met witte stippen (een op rood, twee op blauw)
  k.mat('neon');
  k.block(cx - 1.38, PUI + 0.25, WALL + 0.18, cx - 1.16, PUI + 0.53, WALL + 0.21, '1f5ea8');
  k.block(cx - 1.16, PUI + 0.25, WALL + 0.18, cx - 0.94, PUI + 0.53, WALL + 0.21, 'd2262f');
  schijf(k, cx - 1.05, PUI + 0.39, WALL + 0.21, 0.035, 'ffffff', 0.01, 8);
  for (const d of [-0.06, 0.06]) schijf(k, cx - 1.27 + d, PUI + 0.39 + d, WALL + 0.21, 0.035, 'ffffff', 0.01, 8);
  k.pane(cx - 1.3, 0.02, PUI, 2.0, { z: -0.05, colour: '2c2e31', glass: '30363a', cols: 2, frame: 0.08, panel: 0.5, panelColour: '2c2e31' });
  k.pane(cx + 0.45, 0.02, PUI, 1.7, { z: -0.05, colour: '2c2e31', glass: '30363a', cols: 2, frame: 0.08 });
  k.pane(SL - 0.6, 0.02, PUI, 0.85, { z: -0.05, colour: 'e8e6e0', glass: '3a3e40', panel: 1.0, frame: 0.07 });
  k.mat('pleister').block(L, 0, 0, L + 0.25, FAS, WALL + 0.06, C.tile);
  plint(L, R);
}

// ── Poelestraat 5 (BAG 0014100010934708, 1903): wit gepleisterd, drie assen, twee vensterrijen, kroonlijst met
//    consoles, pannendak met brede dakkapel; pui met fries en twee gebogen etalages naast een deur met bovenlicht
//    (2013 oker/bruin, 2018 donkerrood met crème fries). Maten: Commons 'LG-Groningen- Poelestraat 5.JPG'
//    (Effeietsanders 2013, frontaal; 76 px/m op halve resolutie). ──
const g5 = gevel('0014100010934708', [199.4, 124.1], [191.0, 124.1]);
{
  k.node('p5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2;
  const C = { wall: 'eeede7', trim: 'f6f5f0', frame: 'f4f2ec', glass: '2b3236', bay: '6e2a22', frieze: 'd8c88f', plinth: '2e2a28', roof: '4a3f3a' };
  const AX = [-2.64, -0.18, 2.13], WW = 1.38, F1 = [6.58, 8.88], F2 = [9.74, 11.18], PUI = 6.38, TOP = 12.57;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, 12.17), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.62, top: { cols: 3, rows: 1 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - 0.5, top: { cols: 3, rows: 1 }, frame: 0.08 });
    k.mat('pleister');
    k.block(x - WW / 2 - 0.08, F1[0] - 0.1, 0, x + WW / 2 + 0.08, F1[0], WALL + 0.06, C.trim);
    k.block(x - WW / 2 - 0.08, F2[0] - 0.1, 0, x + WW / 2 + 0.08, F2[0], WALL + 0.06, C.trim);
    k.block(x - WW / 2 - 0.1, F1[1], 0, x + WW / 2 + 0.1, F1[1] + 0.14, WALL + 0.05, C.trim);
    k.block(x - WW / 2 - 0.1, F2[1], 0, x + WW / 2 + 0.1, F2[1] + 0.14, WALL + 0.05, C.trim);
  }
  k.mat('pleister');
  k.block(L, 12.17, 0, R, 12.37, WALL + 0.06, C.trim); // fries
  for (const x of [L + 0.3, R - 0.3]) k.block(x - 0.15, 11.6, 0, x + 0.15, 12.4, WALL + 0.25, C.trim); // consoles
  k.ledge(L - 0.05, R + 0.05, 12.37, prof([[0.12, 0.06], [0.3, 0.14]]), C.trim);
  // pannendak met brede dakkapel (wit) en schoorsteen
  {
    const d0 = -0.65 - 2.05, d1 = -0.65 + 2.05;
    roofBack(L, R, TOP, 15.4, 3.2, C.roof, { uit: 0.35 });
    k.mat('pleister').slab(rect(d0, TOP, d1, 13.75), -0.9, -0.1, C.trim, { holes: [-1.35, 0, 1.35].map((s) => rect(-0.65 + s - 0.5, 12.75, -0.65 + s + 0.5, 13.55)) });
    for (const s of [-1.35, 0, 1.35]) k.pane(-0.65 + s, 12.75, 13.55, 1.0, { z: -0.6, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
    k.mat('dak').block(d0 - 0.1, 13.75, -2.2, d1 + 0.1, 13.85, 0.0, '3c3836');
    k.mat('baksteen').block(2.1, 13.3, -1.6, 2.6, 14.6, -1.1, '7a4636');
  }
  // pui: oker/crème fries, gebogen etalages (drie vlakken) onder een bolle kap, deur met bovenlicht
  k.mat('pleister').block(L, 5.72, 0, R, PUI, WALL + 0.12, C.frieze);
  k.ledge(L, R, PUI - 0.08, prof([[0.16, 0.08], [0.22, 0.08]]), C.frieze);
  for (let x = L + 0.5; x < R - 0.3; x += 0.9) k.block(x - 0.2, 5.85, WALL + 0.12, x + 0.2, 6.15, WALL + 0.15, 'c7b57b'); // ornament
  k.mat('pleister');
  k.block(L, 0, 0, L + 0.3, 5.72, WALL + 0.1, C.frieze);
  k.block(R - 0.3, 0, 0, R, 5.72, WALL + 0.1, C.frieze);
  const bay = (x0, x1) => {
    const xm = (x0 + x1) / 2, w = x1 - x0, d = 0.45, side = 0.5;
    k.mat('natuursteen').block(x0, 0, 0, x1, 0.92, d + 0.05, C.plinth);
    k.pane(xm, 0.92, 5.26, w - 2 * side, { z: d, colour: C.bay, glass: '2a2c2e', cols: 2, transom: 4.2, frame: 0.09, bar: 0.06 });
    for (const s of [-1, 1]) k.at({ x: xm + s * (w / 2 - side / 2), z: d / 2, yaw: s * 0.73 }, () => k.pane(0, 0.92, 5.26, Math.hypot(side, d), { z: 0, colour: C.bay, glass: '2a2c2e', transom: 4.2, frame: 0.08 }));
    k.mat('schrijnwerk').block(x0 - 0.05, 5.26, 0, x1 + 0.05, 5.42, d + 0.12, C.bay); // kap
    k.ledge(x0 - 0.05, x1 + 0.05, 5.42, [[0, 0], [d + 0.12, 0], [d - 0.05, 0.22], [0, 0.32]], C.bay);
  };
  bay(-3.82, -0.72);
  bay(1.18, 4.0);
  // deur (oker, dubbel, glas in het bovenste deel) met rond bovenlicht
  k.mat('pleister').slab([[-0.72, 0.05], [1.18, 0.05], [1.18, 5.1], [-0.72, 5.1]], -0.3, 0, C.frieze, { holes: [[...rect(-0.55, 0.1, 1.0, 3.75).slice(0, 2), ...k.roundTop(0.225, 3.75, 1.55, { n: 8, rise: 0.75 }).reverse()]] });
  k.pane(0.225, 0.1, 3.75, 1.55, { z: -0.25, colour: 'cdb76a', glass: '2c2a2a', cols: 2, panel: 2.7, panelColour: 'c7b064', frame: 0.1, bar: 0.1 });
  k.mat('schrijnwerk').slab([[-0.55, 3.75], ...k.roundTop(0.225, 3.75, 1.55, { n: 8, rise: 0.75 }).slice(1, -1).reverse(), [1.0, 3.75]].reverse(), -0.26, -0.22, 'cdb76a', { holes: [[...k.roundTop(0.225, 3.82, 1.35, { n: 8, rise: 0.62 })]] });
  k.mat('glas').slab([[-0.55, 3.75], [1.0, 3.75], ...k.roundTop(0.225, 3.75, 1.55, { n: 8, rise: 0.75 }).slice(1, -1).reverse()], -0.28, -0.27, '2c2a2a', { sides: false });
  k.mat('pleister').block(-0.72, 5.1, 0, 1.18, 5.72, WALL + 0.06, C.frieze);
  plint(L, R, '3a3634');
}

// ── Poelestraat 7 (BAG 0014100010932094): rode baksteen, vijf assen met witte schuiframen in drie lagen, witte
//    kroonlijst met consoles, pannendak; rode pui (2013). Maten: linkerrand van 'LG-Groningen- Poelestraat 5.JPG'
//    (76 px/m) en rechterrand van 'LG-Groningen- Poelestraat 9.JPG' (2013); het aantal assen is geschat. ──
const g7 = gevel('0014100010932094', [206.2, 124.0], [199.4, 124.1]);
{
  k.node('p7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '8f4232', trim: 'f2f0ea', frame: 'f4f2ec', glass: '2b3236', pui: 'a8201c', roof: '3d3a38' };
  const AX = [-2.54, -1.27, 0, 1.27, 2.54], WW = 1.0, ROWS = [[5.0, 7.43], [8.2, 10.4], [11.2, 12.4]], PUI = 4.87, TOP = 13.7;
  const holes = AX.flatMap((x) => ROWS.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b)));
  k.mat('baksteen').slab(rect(L, PUI, R, 12.6), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [a, b] of ROWS) {
    k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 1, rail: (a + b) / 2, frame: 0.07 });
    k.mat('natuursteen').block(x - WW / 2 - 0.05, a - 0.08, 0, x + WW / 2 + 0.05, a, WALL + 0.05, 'dcd8cc');
    k.mat('baksteen').arch(x, b, WW + 0.1, 0.08, 0.2, 0, WALL + 0.01, '7e3a2c', { n: 4 });
  }
  k.mat('pleister');
  k.block(L, 12.6, 0, R, 13.25, WALL + 0.04, C.trim); // fries
  for (const x of [L + 0.2, -1.9, -0.63, 0.63, 1.9, R - 0.2]) k.block(x - 0.08, 12.75, 0, x + 0.08, 13.3, WALL + 0.2, C.trim);
  k.ledge(L - 0.05, R + 0.05, 13.25, prof([[0.12, 0.1], [0.3, 0.15], [0.38, 0.2]]), C.trim);
  roofBack(L, R, TOP, 16.0, 3.5, C.roof, { uit: 0.4 });
  // rode pui: luifel, etalage links, deur rechts
  k.mat('schrijnwerk');
  k.block(L, PUI - 1.0, 0, R, PUI, WALL + 0.12, C.pui);
  k.block(L, PUI - 1.6, WALL, R, PUI - 1.45, WALL + 0.6, '8c1a17'); // luifel
  k.pane(-1.2, 0.3, PUI - 1.6, 3.6, { z: 0.0, colour: C.pui, glass: '2c2a2a', cols: 3, transom: 2.6, frame: 0.1, panel: 0.6 });
  k.pane(1.75, 0.1, PUI - 1.6, 1.2, { z: 0.0, colour: C.pui, glass: '2c2a2a', transom: 2.4, panel: 1.6, frame: 0.1 });
  k.block(L, 0, 0, L + 0.3, PUI - 1.0, WALL + 0.08, C.pui);
  k.block(R - 0.5, 0, 0, R, PUI - 1.0, WALL + 0.08, C.pui);
  plint(L, R);
}

// ── Poelestraat 8 (BAG 0014100010958687): grijze natuurstenen plaatpui met zwarte streepjes; verdieping in donkere
//    baksteen met drie vensters onder schelpvormige boogvelden; zandstenen topgevel in vroeg-17e-eeuwse trant
//    (voluten, venster, lijst, opzetstuk met fronton) (RCE 18665). Maten: Commons 'Overzicht voorgevel - Groningen -
//    20414069 - RCE.jpg' (2008, frontaal; 77 px/m op halve resolutie). ──
const g8 = gevel('0014100010958687', [179.6, 111.1], [184.9, 110.7]);
{
  k.node('p8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '4f2721', plate: '6f7476', plate2: '5f6466', stripe: '1e1f20', alu: 'a3a8aa', frame: 'f2f0ea', glass: '2b3236', sand: 'e4ddcb', sand2: 'd2c9b2', roof: '3f3b39' };
  const AX = [-1.58, -0.06, 1.51], WW = 1.17, PUI = 4.74;
  // plaatpui (natuursteen) met opening, zwarte streepjes
  k.mat('natuursteen');
  k.block(L, 0, 0, L + 0.55, PUI, WALL + 0.06, C.plate);
  k.block(R - 0.55, 0, 0, R, PUI, WALL + 0.06, C.plate);
  k.block(L + 0.55, 3.5, 0, R - 0.55, PUI, WALL + 0.06, C.plate2);
  for (const [a, b] of [[L, L + 0.55], [R - 0.55, R]]) for (const y of [1.55, 2.95]) k.block(a, y, WALL + 0.06, b, y + 0.06, WALL + 0.07, C.stripe);
  for (const x of [-0.95, 0.68]) for (let y = 3.62; y < 4.6; y += 0.2) k.block(x - 0.16, y, WALL + 0.06, x + 0.16, y + 0.09, WALL + 0.075, C.stripe);
  k.pane(0, 0.02, 3.5, W - 1.1, { z: -0.1, colour: C.alu, glass: '2e3438', cols: 3, transom: 2.45, top: { cols: 3, rows: 1 }, frame: 0.07, bar: 0.06 });
  // Mapillary 683767382323876 (2018-09-04, naam gezien): 'Stads' wit en 'Garderobe' oranje, vette schreefloze letters
  // (hoofdletter + kleine letters) in het bovenlicht boven de deuren
  {
    const fb = MERK.archivoBlack, m1 = measure(fb, 'Stads'), m2 = measure(fb, 'Garderobe');
    const em = Math.min(2.6 / (m1.adv + m2.adv), 0.3 / 0.75), x0 = (-(m1.adv + m2.adv) * em) / 2;
    k.mat('neon');
    k.sign('Stads', x0, 2.52, -0.02, { font: fb, size: em, depth: 0.03, colour: 'f4f4f2', align: 'left', curveSegments: 1 });
    k.sign('Garderobe', x0 + m1.adv * em, 2.52, -0.02, { font: fb, size: em, depth: 0.03, colour: 'e8742a', align: 'left', curveSegments: 1 });
  }
  // verdieping: baksteen met drie vensters en schelpen
  const holes = AX.map((x) => rect(x - WW / 2, 4.77, x + WW / 2, 7.11));
  k.mat('baksteen').slab(rect(L, PUI, R, 8.0), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, 4.77, 7.11, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.17, top: { cols: 4, rows: 2 }, frame: 0.07 });
    k.mat('natuursteen');
    k.block(x - WW / 2 - 0.1, 7.11, 0, x + WW / 2 + 0.1, 7.2, WALL + 0.05, C.sand);
    k.slab([...k.roundTop(x, 7.2, WW + 0.2, { n: 8, rise: 0.7 })], 0, WALL + 0.06, C.sand); // schelpveld
    for (let j = -3; j <= 3; j++) k.box(x + j * 0.13, 7.45, WALL + 0.07, 0.04, 0.4, 0.03, C.sand2, { roll: -j * 0.22 });
  }
  k.mat('ijzer');
  for (const x of [(AX[0] + AX[1]) / 2, (AX[1] + AX[2]) / 2, L + 0.2, R - 0.2]) k.block(x - 0.05, 6.9, WALL, x + 0.05, 7.6, WALL + 0.05, '2a2a2a'); // muurankers
  // zandstenen topgevel
  k.mat('natuursteen');
  k.ledge(L - 0.05, R + 0.05, 7.99, prof([[0.08, 0.1], [0.16, 0.16]]), C.sand);
  const gx = 1.7;
  k.slab([[L, 8.25], [R, 8.25], [R - 0.15, 8.8], [gx + 0.2, 9.6], [gx, 10.26], [-gx, 10.26], [-gx - 0.2, 9.6], [L + 0.15, 8.8]], -0.3, WALL, C.sand, { holes: [rect(-0.58, 8.35, 0.46, 10.0)] });
  k.pane(-0.06, 8.35, 10.0, 1.04, { colour: C.frame, glass: C.glass, cols: 2, transom: 9.5, top: { cols: 2, rows: 1 }, frame: 0.06 });
  for (const s of [-1, 1]) {
    k.rod([s * (R - 0.25), 8.6, WALL + 0.05], [s * (gx + 0.1), 9.9, WALL + 0.05], 0.12, C.sand2, { n: 6 }); // voluut
    k.turned(s * (R - 0.25), 8.25, WALL - 0.05, [[0, 0.1], [0.35, 0.1], [0.55, 0]], C.sand2, { n: 6 });
    k.block(s * 0.95 - 0.18, 8.4, WALL, s * 0.95 + 0.18, 9.9, WALL + 0.08, C.sand2); // pilastertjes
  }
  k.ledge(-gx - 0.1, gx + 0.1, 10.26, prof([[0.1, 0.12], [0.2, 0.2]]), C.sand);
  k.slab([[-1.15, 10.58], [1.15, 10.58], [1.15, 11.6], [0, 12.35], [-1.15, 11.6]], -0.3, WALL, C.sand);
  k.block(-0.4, 10.75, WALL, 0.4, 11.4, WALL + 0.05, C.sand2); // cartouche
  k.ledgeAlong(-1.25, 11.55, 0, 12.4, prof([[0.06, 0.12]]), C.sand);
  k.ledgeAlong(0, 12.4, 1.25, 11.55, prof([[0.06, 0.12]]), C.sand);
  for (const x of [-1.3, 1.3]) k.turned(x, 10.58, WALL - 0.1, [[0, 0.12], [0.5, 0.06], [0.75, 0]], C.sand2, { n: 6 });
  k.turned(0, 12.35, WALL - 0.2, [[0, 0.1], [0.35, 0.08], [0.55, 0]], C.sand2, { n: 6 });
  // zadeldak achter de top
  k.mat('dak').add([[L, 8.25, -0.3], [-0.1, 12.1, -0.3], [-0.1, 12.1, -8], [L, 8.25, -8]], [[0, 1, 2, 3]], C.roof);
  k.add([[0.1, 12.1, -0.3], [R, 8.25, -0.3], [R, 8.25, -8], [0.1, 12.1, -8]], [[0, 1, 2, 3]], C.roof);
  plint(L, R, '3c3e40');
  // eerste deel van de crème strook 10a (tot de BAG-hoek van nr. 10, rest in p10-voor; daar 0,3 m terug in de
  // scheve rooilijn, hier op dezelfde diepte)
  k.mat('pleister').slab(rect(R, 0, R + 0.78, 13.1), -0.05, WALL - 0.05, 'e6dfc8');
  k.ledge(R, R + 0.78, 13.1, [[-0.05, 0], [WALL + 0.05, 0], [WALL + 0.05, 0.12], [-0.05, 0.12]], 'f6f4ee');
}

// ── Poelestraat 10/10a (BAG 0014100010927634): wit gepleisterd; pui onder een witte kwartronde luifel, rechts een
//    pilaster met rooster; erker op de eerste verdieping, balkon op de tweede, fries met tandlijst en paneelattiek;
//    links de smalle crème strook met de deur 10a (tot de BAG-hoek van nr. 8). Maten: Commons
//    'LG-Groningen- Poelestraat 10.JPG' (Effeietsanders 2013, frontaal; 63 px/m op halve resolutie), kleur luifel
//    en pui uit Mapillary 1215882922539970 / 683767382323876 (2018: wit). ──
const g10 = gevel('0014100010927634', [186.6, 111.0], [192.4, 110.5]);
{
  k.node('p10-voor');
  const W = g10.breedte, L = -W / 2, R = W / 2;
  const C = { wall: 'eeebe2', trim: 'f6f4ee', cream: 'e6dfc8', frame: 'f4f2ec', glass: '2b3236', hood: 'f1efe8', grille: '7c7f80', rail: '2a2b2d', roof: '9a5a40' };
  const M0 = L, XS = L - 0.95, ZS = -0.3; // begin witte gevel; strook 10a (de rest tot de BAG-hoek van nr. 8 zit in p8-voor), 0,3 m terug (BAG-inham)
  const ex = M0 + 2.22, EW = 2.4, TOP = 13.1;
  const holes = [rect(M0 + 0.84, 6.8, M0 + 1.54, 8.97), rect(R - 1.33, 7.14, R - 0.23, 9.84), rect(M0 + 0.9, 9.84, M0 + 1.55, 10.8), rect(R - 1.38, 10.3, R - 0.18, 11.9), rect(ex - 0.5, 9.9, ex + 0.5, 11.95)];
  k.mat('pleister').slab(rect(M0, 6.4, R, 11.6), 0, WALL, C.wall, { holes });
  k.pane(M0 + 1.19, 6.8, 8.97, 0.7, { colour: C.frame, glass: C.glass, transom: 8.4, frame: 0.06 });
  k.pane(R - 0.78, 7.14, 9.84, 1.1, { colour: C.frame, glass: C.glass, cols: 2, transom: 9.2, frame: 0.07 });
  k.pane(M0 + 1.22, 9.84, 10.8, 0.65, { colour: C.frame, glass: C.glass, frame: 0.06 });
  k.pane(R - 0.78, 10.3, 11.9, 1.2, { colour: C.frame, glass: C.glass, cols: 2, transom: 11.4, frame: 0.07 });
  k.pane(ex, 9.9, 11.95, 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: 11.5, panel: 10.5, frame: 0.07 });
  // erker
  {
    const z1 = WALL + 0.6;
    k.mat('pleister');
    k.block(ex - EW / 2, 6.0, 0, ex + EW / 2, 7.3, z1, C.trim);
    k.block(ex - EW / 2, 9.5, 0, ex + EW / 2, 9.8, z1 + 0.04, C.trim);
    for (const s of [-1, 1]) k.block(ex + s * EW / 2 - (s > 0 ? 0.1 : 0), 7.3, 0, ex + s * EW / 2 + (s < 0 ? 0.1 : 0), 9.5, z1, C.trim);
    k.pane(ex, 7.3, 9.5, EW - 0.2, { z: z1 - 0.06, colour: C.frame, glass: '3c4144', cols: 3, transom: 9.0, top: { cols: 3, rows: 1 }, frame: 0.07 });
  }
  // balkon met zwart hek
  k.mat('pleister').block(ex - 1.3, 9.8, 0, ex + 1.3, 9.92, WALL + 0.7, C.trim);
  k.mat('ijzer');
  k.block(ex - 1.3, 10.95, WALL + 0.62, ex + 1.3, 11.0, WALL + 0.68, C.rail);
  for (let x = ex - 1.25; x <= ex + 1.26; x += 0.13) k.block(x - 0.012, 9.92, WALL + 0.63, x + 0.012, 10.95, WALL + 0.66, C.rail);
  for (const s of [-1, 1]) k.block(ex + s * 1.3 - 0.02, 9.92, 0, ex + s * 1.3 + 0.02, 11.0, WALL + 0.68, C.rail);
  // fries, tandlijst, attiek met panelen
  k.mat('pleister');
  k.ledge(M0, R + 0.05, 11.6, prof([[0.08, 0.1], [0.2, 0.12]]), C.trim);
  k.block(M0, 11.82, 0, R, 13.1, WALL + 0.04, C.wall);
  for (let x = M0 + 0.1; x < R - 0.05; x += 0.22) k.block(x, 11.85, WALL + 0.04, x + 0.1, 11.97, WALL + 0.1, C.trim); // tandlijst
  for (let x = M0 + 0.15; x < R - 0.3; x += 0.55) k.block(x, 12.15, WALL + 0.04, x + 0.42, 12.9, WALL + 0.06, 'e2ded3'); // panelen
  k.ledge(M0 - 0.02, R + 0.05, TOP, prof([[0.06, 0.08], [0.14, 0.1]]), C.trim);
  k.mat('dak').add([[M0, TOP + 0.18, -0.2], [R, TOP + 0.18, -0.2], [R, 14.2, -4], [M0, 14.2, -4]], [[0, 1, 2, 3]], C.roof);
  // pui en kwartronde luifel
  const P0 = M0, P1 = R - 0.8;
  k.mat('pleister');
  k.block(P1, 0, 0, R, 6.4, WALL + 0.05, C.wall); // pilaster
  k.block(P0 - 0.05, 5.55, 0, P1, 6.4, WALL + 0.05, C.wall);
  k.ledge(M0 - 0.05, R + 0.05, 6.3, prof([[0.1, 0.08], [0.16, 0.1]]), C.trim);
  k.mat('ijzer').block(P1 + 0.12, 5.3, WALL + 0.05, R - 0.12, 5.9, WALL + 0.07, C.grille);
  k.pane((P0 + P1) / 2, 0.02, 5.5, P1 - P0, { z: -0.05, colour: C.frame, glass: '343a3e', cols: 4, transom: 3.0, top: { cols: 4, rows: 1 }, panel: 0.9, frame: 0.08, bar: 0.07 });
  {
    // halve koepel als luifel: vooraanzicht een halve cirkel (aanzet 3,0 m, top 5,5 m), zijaanzicht een kwartellips
    // die 1,8 m uitsteekt (Mapillary 323720205932605 / 1215882922539970)
    const xc = (P0 + P1) / 2, RX = (P1 - P0) / 2, YB = 3.0, RY = 2.5, RZ = 1.8, nt = 12, np = 5;
    const pts = [], faces = [];
    for (let j = 0; j <= np; j++) for (let i = 0; i <= nt; i++) {
      const t = Math.PI * (i / nt), f = (Math.PI / 2) * (j / np);
      pts.push([xc + RX * Math.cos(t) * Math.cos(f), YB + RY * Math.sin(t) * Math.cos(f), WALL + RZ * Math.sin(f)]);
    }
    for (let j = 0; j < np; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i; faces.push([a, a + nt + 1, a + nt + 2, a + 1]); }
    k.mat('schrijnwerk').add(pts, faces, C.hood);
    k.add(pts, faces.map((f) => [...f].reverse()), 'd8d5cc'); // binnenkant
  }
  // strook 10a: crème, deur
  k.mat('pleister').slab(rect(XS, 0, M0, 13.1), ZS, ZS + WALL, C.cream, { holes: [rect(XS + 0.08, 0.1, XS + 0.88, 2.4)] });
  k.block(M0 - 0.05, 0, ZS, M0, 13.1, 0, C.cream); // zijkant van de inham
  k.pane(XS + 0.48, 0.1, 2.4, 0.8, { z: ZS + 0.03, colour: 'efeee8', glass: '3b3f41', panel: 1.4, panelColour: 'efeee8', frame: 0.07 });
  k.mat('pleister').ledge(XS, M0, 13.1, [[ZS, 0], [ZS + WALL + 0.1, 0], [ZS + WALL + 0.1, 0.12], [ZS, 0.12]], C.trim);
  k.mat('pleister').block(M0 - 0.1, 0, 0, M0 + 0.05, 13.1, WALL + 0.08, C.trim);
  plint(M0, R, '6a6a66');
}

// ── Poelestraat 14 (BAG 0014100010920518): blokvormig hoekpand met verdieping (RCE 18666), donkere paarsbruine
//    baksteen, witte kozijnen (verdieping 12-ruits), kelderlichten, witte kroonlijst met gesneden consoles, hoog
//    schilddak (geglazuurde pannen) met twee schoorstenen. Twee gevels: Poelestraat (zuid) en de versmalling bij de
//    Engelenpoort (west). Maten: Commons 'Groningen Poelestraat 14.jpg' (CWKramer 2010, schuin van linksonder);
//    hoogtes geschat (kroonlijst 8,3 m, nok 13,8 m). ──
const g14z = gevel('0014100010920518', [204.3, 117.0], [212.6, 116.9]);
const g14w = gevel('0014100010920518', [204.0, 111.0], [204.3, 117.0]);
const C14 = { brick: '3e3540', trim: 'eeeae0', frame: 'f2f0ea', glass: '262c30', roof: '45464b', chim: '9a4a38', cap: '2e2e30' };
const GOOT = 8.3;
function gevel14(W, axesUp, axesDown, door) {
  const L = -W / 2, R = W / 2, WW = 1.05;
  const holes = [...axesUp.map((x) => rect(x - WW / 2, 4.75, x + WW / 2, 7.2)), ...axesDown.map((x) => rect(x - WW / 2, 0.85, x + WW / 2, 3.85)),
    ...axesDown.map((x) => rect(x - 0.4, 0.15, x + 0.4, 0.6))];
  if (door != null) holes.push(rect(door - 0.55, 0.35, door + 0.55, 3.0));
  k.mat('baksteen').slab(rect(L, 0, R, 7.75), 0, WALL, C14.brick, { holes });
  for (const x of axesUp) k.pane(x, 4.75, 7.2, WW, { colour: C14.frame, glass: C14.glass, cols: 3, rows: 4, frame: 0.07, bar: 0.035 });
  for (const x of axesDown) {
    k.pane(x, 0.85, 3.85, WW, { colour: C14.frame, glass: C14.glass, cols: 2, rows: 2, transom: 3.05, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.pane(x, 0.15, 0.6, 0.8, { colour: '2a2a2a', glass: '1c1e20', cols: 3, frame: 0.05 }); // kelderlicht
  }
  if (door != null) {
    k.pane(door, 0.35, 3.0, 1.1, { colour: C14.frame, glass: C14.glass, transom: 2.5, panel: 1.8, panelColour: '3a3236', frame: 0.08 });
    k.mat('natuursteen');
    for (let i = 0; i < 2; i++) k.block(door - 0.7, 0.17 * i, WALL, door + 0.7, 0.17 * (i + 1), WALL + 0.6 - i * 0.28, '8a8880');
  }
  k.mat('natuursteen');
  for (const x of axesUp) k.block(x - WW / 2 - 0.05, 4.67, 0, x + WW / 2 + 0.05, 4.75, WALL + 0.05, C14.trim);
  for (const x of axesDown) k.block(x - WW / 2 - 0.05, 0.77, 0, x + WW / 2 + 0.05, 0.85, WALL + 0.05, C14.trim);
  // kroonlijst met gesneden consoles
  k.mat('pleister');
  k.block(L, 7.75, 0, R, 7.95, WALL + 0.06, C14.trim);
  for (let x = L + 0.35; x < R - 0.2; x += (W - 0.7) / Math.max(1, Math.round((W - 0.7) / 1.7))) k.block(x - 0.12, 7.4, 0, x + 0.12, 8.1, WALL + 0.3, C14.trim);
  k.ledge(L - 0.35, R + 0.35, 7.95, prof([[0.12, 0.08], [0.34, 0.12], [0.45, 0.15]]), C14.trim);
  plint(L, R, '4a4648');
}
{
  k.node('p14-zuid');
  const W = g14z.breedte, L = -W / 2, R = W / 2;
  gevel14(W, [-3.0, -1.0, 1.0, 3.0], [-3.0, -1.0, 1.0], 3.0);
  // schilddak (tentdak) over het hele blok, top boven het midden (3D BAG: top bij 208,4/113,5); twee schoorstenen
  // op de graten met piramidekap (RCE: 'hoekschoorstenen pyramidevormig bekroond op de borden')
  const D = g14w.breedte, ov = 0.45, top = 15.0, y0 = GOOT + 0.3;
  const x0 = L - ov - 0.12, x1 = R + 0.12, z0 = WALL + ov, z1 = -D - 0.2, A = [(x0 + x1) / 2, top, (z0 + z1) / 2];
  k.mat('dak').add([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], A], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], C14.roof);
  for (const [cx0, cz0, t] of [[x0, z0, 0.5], [x0, z1, 0.62]]) {
    const x = cx0 + t * (A[0] - cx0), z = cz0 + t * (A[2] - cz0), y = y0 + t * (top - y0);
    k.mat('baksteen').block(x - 0.35, y - 0.6, z - 0.35, x + 0.35, y + 1.9, z + 0.35, C14.chim);
    k.mat('pleister').block(x - 0.42, y + 1.9, z - 0.42, x + 0.42, y + 2.05, z + 0.42, C14.trim);
    k.mat('dak').add([[x - 0.42, y + 2.05, z - 0.42], [x + 0.42, y + 2.05, z - 0.42], [x + 0.42, y + 2.05, z + 0.42], [x - 0.42, y + 2.05, z + 0.42], [x, y + 2.55, z]], [[4, 1, 0], [4, 2, 1], [4, 3, 2], [4, 0, 3]], C14.cap);
  }
}
{
  k.node('p14-west');
  const W = g14w.breedte;
  gevel14(W, [-2.32, -0.77, 0.77, 2.32], [-2.32, -0.77, 0.77, 2.32], null);
}

save('poelestraat-1', k, [
  { knoop: 'p3-voor', bag: '0014100010934707', gevel: g3, schil: { hoogte: 13.6 } }, // schil onder de leien, niet tot de makelaar (16,4 m)
  { knoop: 'p5-voor', bag: '0014100010934708', gevel: g5 },
  { knoop: 'p7-voor', bag: '0014100010932094', gevel: g7 },
  { knoop: 'p8-voor', bag: '0014100010958687', gevel: g8 },
  { knoop: 'p10-voor', bag: '0014100010927634', gevel: g10 },
  { knoop: 'p14-zuid', bag: '0014100010920518', gevel: g14z },
  { knoop: 'p14-west', bag: '0014100010920518', gevel: g14w },
], { bron: 'docs/panden/poelestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g3, g5, g7, g8, g10, g14z, g14w })) console.log(n, g.breedte, 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','), 'rechts', g.rechts.map((v) => v.toFixed(3)).join(','));
