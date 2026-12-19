// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poelestraat, middendeel (plak 2): zuidwand Poelestraat 9 (crème blokpleister, drie assen, kroonlijst), 11 (1890,
// eclectisch: roodbruine baksteen met pilasters van kunstzandsteen, mezzanine met zuiltjes, kroonlijst op consoles;
// plus de metalen deurstrook 9-1), 13 (rode baksteen, witte schuiframen, zwarte luifel) en 15 (rode baksteen,
// tuitgevel met witte erker, donkergroene cafépui); noordwand Poelestraat 16/18 (BAG 18, 22a: wit gepleisterd blok met
// beige plaatpui, en geel geglazuurd baksteenblok met penanten) en 20 (baksteen met witte kozijnen, witte pui met
// groen-bruine tegelvelden en blauwe luifel).
// Opschriften: echte namen in huisstijl (MULTI-VLAAI met de vlaaitjes, Jack's Casino, 't Golden Fust met de
// bierschijven, Klein Amsterdam), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/poelestraat-2.mjs. Bronnen, maten en gezien/geschat: docs/panden/poelestraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord, schijf, ster, letters } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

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

// ── Poelestraat 9 (BAG 0014100010906615): crème blokpleister met schijnvoegen, drie assen; eerste verdieping hoge
//    zesruitsramen, tweede verdieping lage vierruitsramen; witte kroonlijst. Pui: links een betegelde doorgang
//    (zwart-witte banden), rechts een etalage onder een wit bord met rode rand (MULTI-VLAAI). Maten: Commons
//    'LG-Groningen- Poelestraat 9.JPG' (Effeietsanders 2013, frontaal van onder; ~166 px/m op raamhoogte);
//    hoogtes uit de 3D BAG (goot ~10,8 m). ──
const g9 = gevel('0014100010906615', [212.0, 124.5], [206.2, 124.0]);
{
  k.node('p9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2;
  const C = { wall: 'efe6cc', joint: 'ddd2b4', trim: 'f7f5ee', frame: 'f7f6f1', glass: '2b3236', red: 'a5221d', sign: 'f6f4ee', tile: 'f2f2ee', black: '1d1d1f', roof: '4a4744' };
  const AX = [-1.85, 0.0, 1.85], WW = 1.12, F1 = [4.75, 7.15], F2 = [7.85, 8.95], PUI = 3.75, GOOT = 9.75;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, GOOT), 0, WALL, C.wall, { holes });
  // schijnvoegen (blokpleister): horizontale groefjes elke ~0,55 m
  for (let y = PUI + 0.55; y < GOOT - 0.2; y += 0.55) {
    const segs = [[L, R]];
    for (const x of AX) for (const [a, b] of [F1, F2]) if (y > a - 0.02 && y < b + 0.02) segs.push([x - WW / 2 - 0.1, x + WW / 2 + 0.1]);
    // tussen de ramen: korte stukken
    const cuts = segs.slice(1).sort((p, q) => p[0] - q[0]);
    let x0 = L;
    for (const [a, b] of cuts) { if (a > x0 + 0.05) k.block(x0, y - 0.012, WALL, a, y + 0.012, WALL + 0.004, C.joint); x0 = Math.max(x0, b); }
    if (R > x0 + 0.05) k.block(x0, y - 0.012, WALL, R, y + 0.012, WALL + 0.004, C.joint);
  }
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.09, bar: 0.04 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 1, rail: (F2[0] + F2[1]) / 2, frame: 0.09 });
    k.mat('pleister');
    k.block(x - WW / 2 - 0.08, F1[0] - 0.08, 0, x + WW / 2 + 0.08, F1[0], WALL + 0.05, C.trim);
    k.block(x - WW / 2 - 0.08, F2[0] - 0.08, 0, x + WW / 2 + 0.08, F2[0], WALL + 0.05, C.trim);
  }
  // kroonlijst (wit, geprofileerd, met architraaf)
  k.mat('pleister');
  k.block(L, GOOT - 0.35, 0, R, GOOT - 0.2, WALL + 0.05, C.trim);
  k.block(L, GOOT - 0.2, 0, R, GOOT, WALL + 0.08, C.trim);
  k.ledge(L - 0.05, R + 0.05, GOOT, prof([[0.12, 0.12], [0.3, 0.18], [0.42, 0.2], [0.42, 0.12]]), C.trim);
  roofBack(L, R, GOOT + 0.62, 13.2, 4.0, C.roof, { uit: 0.3 });
  // pui: doorgang links (betegeld), etalage rechts, wit bord met rode rand, rode zijstijl links
  const D0 = L + 0.2, D1 = L + 1.2;
  k.mat('pleister').block(L, 2.85, 0, R, PUI, WALL + 0.06, C.trim);
  k.mat('schrijnwerk').block(L, 0, 0, L + 0.2, PUI, WALL + 0.12, C.red);
  k.block(D1 + 0.1, 2.0, WALL + 0.06, R - 0.05, 2.95, WALL + 0.1, C.sign);
  for (const y of [2.06, 2.87]) k.block(D1 + 0.2, y, WALL + 0.1, R - 0.15, y + 0.03, WALL + 0.11, C.red);
  // MULTI-VLAAI: donkerrode letters tussen twee vlaaitjes (bruine schijf met rode punt) (Commons, frontaal)
  merkBord(k, 'Multivlaai', { x: (D1 + R) / 2, y: 2.25, z: WALL + 0.1, w: (R - D1) * 0.62, h: 0.45, tekst: 'MULTI-VLAAI', bord: false, fg: '7a1f1f', font: 'alfaslab', depth: 0.03 });
  k.mat('neon');
  for (const sx of [-1, 1]) { const vx = (D1 + R) / 2 + sx * (R - D1) * 0.38; schijf(k, vx, 2.47, WALL + 0.1, 0.13, '8a4a26', 0.02, 12); schijf(k, vx + sx * 0.05, 2.49, WALL + 0.12, 0.05, 'c8262f', 0.01, 8); }
  k.pane((D1 + 0.1 + R - 0.05) / 2, 0.35, 2.0, R - D1 - 0.15, { z: 0.02, colour: 'f0e2b0', glass: '30363a', frame: 0.06 });
  k.mat('schrijnwerk').block(D1 + 0.1, 0, 0, R - 0.05, 0.35, WALL + 0.06, C.red);
  // doorgang: tegelwand (wit met twee zwarte banden) iets terug, glazen deur achterin
  k.mat('pleister').block(D0, 0, -0.9, D1, 2.85, -0.8, C.tile);
  for (const [a, b] of [[0.9, 1.4], [1.9, 2.4]]) k.block(D0, a, -0.8, D1, b, -0.79, C.black);
  for (const x of [D0, D1]) k.block(x - 0.05, 0, -0.8, x + 0.05, 2.85, WALL, C.tile);
  k.mat('schrijnwerk').block(D1, 0, 0, D1 + 0.1, 2.85, WALL + 0.12, C.red);
  plint(L, R, '3a3634');
}

// ── Poelestraat 9-1/11 (BAG 0014100010941760, 1890, RCE 486150): eclectisch, neo-maniëristisch. Roodbruine baksteen;
//    eerste verdieping drie rechte T-vensters onder segmentbogen (dubbele rollaag, boogtrommels met gekleurde
//    baksteen, sluitstenen met mannenkop); tussen de vensters rijk versierde pilasters van kunstzandsteen met
//    composietkapitelen; doorlopende lijst en sierarchitraaf boven de pui; mezzanine met liggende vensters tussen
//    driekwart zuiltjes, smeedijzeren muurankers; kroonlijst met consoles en bakgoot. Moderne pui (2018 donkerbruin
//    met crème omlijsting). Oost (links gezien vanaf de straat) de metalen deurstrook 9-1 (1,1 m). Maten: Commons
//    'Groningen Poelestraat 11.JPG' (CWKramer 2010, licht schuin van onder); goot uit de 3D BAG (~12,3 m). ──
const g11 = gevel('0014100010941760', [218.1, 125.1], [212.0, 124.4]);
{
  k.node('p11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '7a3a2a', brick2: '8e4a33', stone: 'e3d7b8', stone2: 'cfc0a0', frame: '2a2b2c', glass: '252b2f', pui: '4a2a1e', cream: 'efe7d2', metal: '8d8b86', metal2: '77756f', roof: '3b3b3d' };
  const S1 = L + 1.1; // grens metalen strook 9-1 | gevel 11
  const cx = (S1 + R) / 2, AX = [cx - 1.6, cx, cx + 1.6], WW = 1.05;
  const PUI = 3.9, A0 = 4.45, A1 = 5.05, T0 = 5.15, T1 = 7.65, MZ = [8.75, 9.95], GOOT = 11.45, TOP = 12.25;
  // metalen deurstrook 9-1: twee grijze platen, onderste met deur
  k.mat('ijzer');
  k.block(L, 0, 0, S1, 3.15, WALL + 0.02, C.metal);
  k.block(L + 0.05, 3.25, 0, S1 - 0.05, 7.0, WALL + 0.03, C.metal2);
  for (let y = 3.4; y < 6.9; y += 0.12) k.block(L + 0.1, y, WALL + 0.03, S1 - 0.1, y + 0.04, WALL + 0.045, C.metal);
  k.mat('baksteen').block(L, 3.15, 0, S1, 3.25, WALL, C.brick);
  k.block(L, 7.0, 0, S1, GOOT, WALL, C.brick);
  // baksteen gevel 11 met gaten voor T-vensters en mezzanine
  const holes = [...AX.map((x) => rect(x - WW / 2, T0, x + WW / 2, T1)), ...AX.map((x) => rect(x - 0.5, MZ[0], x + 0.5, MZ[1]))];
  k.mat('baksteen').slab(rect(S1, PUI, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, T0, T1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: T1 - 0.65, top: { cols: 1, rows: 1 }, frame: 0.07 }); // T-venster
    k.pane(x, MZ[0], MZ[1], 1.0, { colour: 'ece6d6', glass: C.glass, cols: 2, frame: 0.07 });
    // segmentboog met trommel (gekleurde baksteen) en sluitsteen
    k.mat('baksteen').slab([[x - WW / 2 - 0.05, T1], [x + WW / 2 + 0.05, T1], ...k.roundTop(x, T1, WW + 0.1, { n: 6, rise: 0.32 }).slice(1, -1).reverse()], 0, WALL + 0.02, C.brick2);
    k.arch(x, T1, WW + 0.3, 0.42, 0.22, 0, WALL + 0.05, '6b2f22', { n: 6 });
    k.mat('natuursteen').block(x - 0.15, T1 + 0.25, 0, x + 0.15, T1 + 0.75, WALL + 0.14, C.stone); // mannenkop
    // mezzanine: lijstwerk, borstwering, sluitsteen
    k.block(x - 0.62, MZ[0] - 0.3, 0, x + 0.62, MZ[0], WALL + 0.05, C.stone);
    k.block(x - 0.6, MZ[1], 0, x + 0.6, MZ[1] + 0.12, WALL + 0.06, C.stone);
    for (const s of [-1, 1]) k.block(x + s * 0.55 - 0.06, MZ[0], 0, x + s * 0.55 + 0.06, MZ[1], WALL + 0.04, C.stone);
    k.block(x - 0.1, MZ[1] - 0.15, 0, x + 0.1, MZ[1] + 0.12, WALL + 0.09, C.stone2);
  }
  // pilasters met gefrijnde spiegel en composietkapiteel (tussen en naast de vensters)
  k.mat('natuursteen');
  const PX = [cx - 2.4, cx - 0.8, cx + 0.8, cx + 2.4];
  for (const x of PX) {
    const pw = x === PX[0] || x === PX[3] ? 0.22 : 0.4;
    k.block(x - pw / 2, A1, 0, x + pw / 2, T1 + 0.1, WALL + 0.1, C.stone);
    k.block(x - pw / 2 + 0.06, A1 + 0.3, WALL + 0.1, x + pw / 2 - 0.06, T1 - 0.4, WALL + 0.13, C.stone2); // spiegel met rankwerk
    k.block(x - pw / 2 - 0.06, T1 + 0.1, 0, x + pw / 2 + 0.06, T1 + 0.45, WALL + 0.16, C.stone); // kapiteel
    for (let y = A1 + 0.45; y < T1 - 0.5; y += 0.42) k.box(x, y, WALL + 0.14, pw * 0.45, 0.16, 0.04, C.stone, { roll: Math.PI / 4 });
  }
  // driekwart zuiltjes in de mezzanine (op forse basementen) met muurankers eronder
  for (const x of PX) {
    k.block(x - 0.18, MZ[0] - 0.4, 0, x + 0.18, MZ[0] - 0.05, WALL + 0.14, C.stone);
    k.turned(x, MZ[0] - 0.05, WALL, [[0, 0.11], [MZ[1] - MZ[0] + 0.3, 0.09], [MZ[1] - MZ[0] + 0.32, 0]], C.stone, { n: 8 });
    k.block(x - 0.16, MZ[1] + 0.25, 0, x + 0.16, MZ[1] + 0.45, WALL + 0.16, C.stone); // kapiteel
    k.mat('ijzer').block(x - 0.04, MZ[0] - 1.05, WALL, x + 0.04, MZ[0] - 0.5, WALL + 0.04, '2a2a2a');
    k.box(x, MZ[0] - 0.78, WALL + 0.04, 0.26, 0.26, 0.03, '2a2a2a', { roll: Math.PI / 4 });
    k.mat('natuursteen');
  }
  // doorlopende lijst onder de vensters en sierarchitraaf boven de pui
  k.ledge(S1, R + 0.03, A1, prof([[0.08, 0.06], [0.16, 0.08]]), C.stone);
  k.block(S1, A0, 0, R, A1, WALL + 0.08, C.stone);
  for (let x = S1 + 0.25; x < R - 0.15; x += 0.42) k.block(x - 0.12, A0 + 0.12, WALL + 0.08, x + 0.12, A1 - 0.12, WALL + 0.12, C.stone2); // ornament
  k.mat('baksteen').block(S1, PUI, 0, R, A0, WALL, C.brick);
  // kroonlijst met consoles en verdiepte velden, bakgoot
  k.mat('natuursteen');
  k.block(S1, GOOT - 0.4, 0, R, GOOT, WALL + 0.06, C.stone);
  for (let x = S1 + 0.15; x <= R - 0.1; x += (R - S1 - 0.3) / 8) k.block(x - 0.08, GOOT - 0.45, 0, x + 0.08, GOOT + 0.25, WALL + 0.4, C.stone);
  k.mat('pleister').block(S1 - 0.05, GOOT + 0.25, 0, R + 0.05, GOOT + 0.38, WALL + 0.5, C.cream);
  k.ledge(S1 - 0.08, R + 0.08, GOOT + 0.38, prof([[0.45, 0.1], [0.55, 0.2], [0.55, 0.42]]), 'f1ede2');
  roofBack(L, R, TOP, 14.0, 3.4, C.roof, { uit: 0.3, inset: 0.6 });
  // pui 2018: donkerbruin met crème omlijsting, dubbele deuren met roedes in het midden, ramen ernaast
  k.mat('schrijnwerk');
  k.block(S1, PUI - 0.6, 0, R, PUI, WALL + 0.14, C.cream);
  for (const x of [S1, R - 0.2]) k.block(x, 0, 0, x + 0.2, PUI, WALL + 0.14, C.cream);
  k.block(S1 + 0.2, PUI - 1.0, 0, R - 0.2, PUI - 0.6, WALL + 0.08, C.pui);
  k.pane(cx, 0.25, PUI - 1.0, 1.5, { z: 0.02, colour: C.pui, glass: '2a2523', cols: 2, rows: 4, frame: 0.08, panel: 0.75, panelColour: C.pui });
  for (const s of [-1, 1]) k.pane(cx + s * 1.5, 0.25, PUI - 1.0, 1.3, { z: 0.02, colour: C.pui, glass: '2a2523', cols: 2, rows: 4, frame: 0.08, panel: 0.7, panelColour: C.pui });
  k.mat('natuursteen').block(S1, 0, 0, R, 0.25, WALL + 0.16, '4a4644');
  plint(L, R, '4a4644');
}

// ── Poelestraat 13 (BAG 0014100010941761): rode baksteen, drie assen hoge witte schuiframen op twee verdiepingen,
//    witte kroonlijst; pui terugliggend onder een zwarte luifel met een rood bordje (Jack's Casino), daarboven een witte
//    kraagbak. Maten: rand van 'Groningen Poelestraat 11.JPG' (2010) en Mapillary 218163613117825 (2018, schuin);
//    assen en hoogtes geschat (3D BAG-goot ~12,4 m). ──
const g13 = gevel('0014100010941761', [226.4, 124.8], [219.0, 124.8]);
{
  k.node('p13-voor');
  const W = g13.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '9a4536', trim: 'f4f2ec', frame: 'f6f5f0', glass: '2b3236', black: '1c1c1e', red: 'b51f27', roof: '403c3a' };
  const AX = [-2.4, 0, 2.4], WW = 1.3, ROWS = [[5.05, 7.75], [8.55, 10.75]], PUI = 4.3, GOOT = 11.85;
  const holes = AX.flatMap((x) => ROWS.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b)));
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [a, b] of ROWS) {
    k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, rail: a + (b - a) * 0.52, frame: 0.1, bar: 0.035 });
    k.mat('natuursteen').block(x - WW / 2 - 0.06, a - 0.1, 0, x + WW / 2 + 0.06, a, WALL + 0.06, 'e2ddd0');
    k.mat('baksteen').arch(x, b, WW + 0.12, 0.06, 0.24, 0, WALL + 0.01, '86392c', { n: 4 });
  }
  k.mat('pleister');
  k.block(L, GOOT, 0, R, GOOT + 0.3, WALL + 0.06, C.trim);
  k.ledge(L - 0.05, R + 0.05, GOOT + 0.3, prof([[0.1, 0.08], [0.26, 0.14], [0.34, 0.18]]), C.trim);
  roofBack(L, R, GOOT + 0.7, 14.2, 4.0, C.roof, { uit: 0.3 });
  // witte kraagbak boven de pui
  k.block(L, PUI - 0.15, 0, R, PUI + 0.25, WALL + 0.55, C.trim);
  // pui: zwarte wand, terugliggende ingang met zwarte luifel en rood bordje
  k.mat('schrijnwerk');
  k.block(L, 0, 0, R, PUI - 0.15, WALL + 0.02, C.black);
  k.pane(-1.6, 0.3, 3.0, 2.6, { z: WALL + 0.02, colour: '2a2a2c', glass: '2e2a2c', cols: 3, frame: 0.08 });
  k.block(0.4, 0.0, -0.9, 2.9, 3.4, -0.85, '3a2a2a'); // terugliggende ingang
  for (const x of [0.4, 2.9]) k.block(x - 0.04, 0, -0.9, x + 0.04, 3.4, WALL + 0.02, '2a2a2c');
  k.block(0.3, 3.4, -0.9, 3.0, 3.55, WALL + 0.02, '2a2a2c');
  k.block(0.2, 3.25, WALL, 3.1, 3.45, WALL + 1.1, C.black); // luifel
  k.block(1.1, 2.5, WALL + 0.02, 2.2, 3.2, WALL + 0.08, C.red); // bordje
  merkBord(k, "Jack's Casino", { x: 1.65, y: 2.55, z: WALL + 0.08, w: 1.0, h: 0.6, tekst: "JACK'S", bord: false, fg: 'f4f2ec', font: 'archivoBlack', frac: 0.4, depth: 0.02 });
  k.mat('neon');
  letters(k, 'CASINO', 1.65, 2.66, WALL + 0.08, 0.7, 0.12, { font: 'archivo', colour: 'f2c200', depth: 0.02 });
  plint(L, R, '2a2a2c');
}

// ── Poelestraat 15 (BAG 0014100010923268): rode baksteen, tuitgevel (top ~11 m; 3D BAG: zijkanten 7,5–8,5 m),
//    witte erker op de eerste verdieping, één venster rechts ernaast, één venster in de top. Donkergroene cafépui met
//    gouden letters op een donkere band en vaatjes erop, wijnrode luifelstrook ('T GOLDEN FUST). Maten: rand van
//    'Groningen Poelestraat 17.JPG' (CWKramer 2010, schuin) en Mapillary 218163613117825 / 479832816672189 (2018);
//    geschat: breedte erker, hoogtes. ──
const g15 = gevel('0014100010923268', [232.8, 126.3], [226.4, 124.8]);
{
  k.node('p15-voor');
  const W = g15.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '9b3f2e', trim: 'f4f2ec', frame: 'f6f5f0', glass: '2b3236', green: '1b2722', green2: '23332b', gold: 'c9a548', wine: '7a1f2b', barrel: '8a5a32', roof: '5a3f36' };
  const PUI = 3.6, E = [-0.55, 3.9, 6.3], ZE = WALL + 0.65, SIDE = 7.6, TOP = 11.2;
  const winR = [2.2, 4.4, 6.4], winT = [0, 8.0, 9.4];
  const gable = [[L, PUI], [R, PUI], [R, SIDE], [R - 0.25, SIDE], [0.25, TOP], [-0.25, TOP], [L + 0.25, SIDE], [L, SIDE]];
  k.mat('baksteen').slab(gable, 0, WALL, C.brick, { holes: [rect(winR[0] - 0.55, winR[1], winR[0] + 0.55, winR[2]), rect(-0.45, winT[1], 0.45, winT[2])] });
  k.pane(winR[0], winR[1], winR[2], 1.1, { colour: C.frame, glass: C.glass, cols: 2, transom: winR[2] - 0.5, frame: 0.08 });
  k.pane(0, winT[1], winT[2], 0.9, { colour: C.frame, glass: C.glass, cols: 2, transom: winT[2] - 0.4, frame: 0.07 });
  // witte gemetselde vlechtingen langs de tuit (afdekking)
  k.mat('pleister');
  for (const s of [-1, 1]) k.ledgeAlong(s * (R - 0.1), SIDE, s * 0.15, TOP + 0.05, [[0, -0.12], [WALL + 0.06, -0.12], [WALL + 0.06, 0.05], [0, 0.05]], 'a24834');
  k.block(-0.3, TOP - 0.1, 0, 0.3, TOP + 0.12, WALL + 0.08, 'a24834');
  for (const s of [-1, 1]) k.block(s * R - (s > 0 ? 0.35 : 0), SIDE - 0.15, 0, s * R + (s < 0 ? 0.35 : 0), SIDE + 0.1, WALL + 0.12, C.trim); // schouderstukken
  // erker
  {
    const [ex, y0, y1] = E, EW = 2.4;
    k.block(ex - EW / 2, y0 - 0.35, 0, ex + EW / 2, y0, ZE, C.trim);
    k.block(ex - EW / 2 + 0.3, y0 - 0.6, 0, ex + EW / 2 - 0.3, y0 - 0.35, ZE - 0.25, C.trim);
    k.block(ex - EW / 2 - 0.05, y1, 0, ex + EW / 2 + 0.05, y1 + 0.25, ZE + 0.08, C.trim);
    k.mat('dak').add([[ex - EW / 2 - 0.05, y1 + 0.25, ZE + 0.08], [ex + EW / 2 + 0.05, y1 + 0.25, ZE + 0.08], [ex + EW / 2 - 0.1, y1 + 0.75, 0], [ex - EW / 2 + 0.1, y1 + 0.75, 0]], [[0, 1, 2, 3]], '55585c');
    k.pane(ex, y0, y1, EW - 0.2, { z: ZE - 0.07, colour: C.frame, glass: C.glass, cols: 3, transom: y1 - 0.55, top: { cols: 3, rows: 1 }, frame: 0.09 });
    k.mat('pleister');
    for (const s of [-1, 1]) k.block(ex + s * EW / 2 - (s > 0 ? 0.1 : 0), y0, 0, ex + s * EW / 2 + (s < 0 ? 0.1 : 0), y1, ZE, C.trim);
    for (const s of [-1, 1]) k.at({ x: ex + s * (EW / 2 - 0.05), z: ZE / 2 }, () => k.pane(0, y0, y1, 0.01, { z: 0, colour: C.trim, glass: C.glass, frame: 0.005 }));
  }
  roofBack(L, R, SIDE + 0.1, TOP - 0.3, 4.5, C.roof, { uit: -0.05, inset: 3.0 });
  // pui: donkergroen, band met gouden letters en vaatjes, wijnrode strook, ramen met roedes
  k.mat('schrijnwerk');
  k.block(L, 2.55, 0, R, PUI, WALL + 0.35, C.green);
  // 'T GOLDEN FUST in gouden letters, Heineken- en Brand-schijven op de band (Commons)
  merkBord(k, "'t Golden Fust", { x: -0.9, y: 2.62, z: WALL + 0.35, w: 2.0, h: 0.5, tekst: "'T GOLDEN FUST", bord: false, fg: C.gold, font: 'playfair', depth: 0.03 });
  k.mat('neon');
  schijf(k, L + 0.3, 3.05, WALL + 0.4, 0.22, 'f4f2ec', 0.02, 16);
  schijf(k, L + 0.3, 3.05, WALL + 0.42, 0.19, '1f6b35', 0.01, 16);
  ster(k, L + 0.3, 3.13, WALL + 0.43, 0.05, 'd8262f', 0.01);
  k.mat('schrijnwerk');
  for (let i = 0; i < 4; i++) k.turned(0.9 + i * 0.52, 2.85, WALL + 0.35, [[0, 0.2], [0.04, 0.24], [0.2, 0.25], [0.36, 0.24], [0.4, 0.2]], C.barrel, { n: 8 });
  k.block(L, 2.3, 0, R, 2.55, WALL + 0.45, C.wine);
  k.block(L, 0, 0, L + 0.25, 2.3, WALL + 0.1, C.green);
  k.block(R - 0.25, 0, 0, R, 2.3, WALL + 0.1, C.green);
  k.pane(-1.5, 0.15, 2.3, 2.4, { z: 0.03, colour: C.green2, glass: '22282a', cols: 4, rows: 4, frame: 0.08, panel: 0.6, panelColour: C.green });
  k.pane(1.3, 0.15, 2.3, 1.4, { z: 0.03, colour: C.green2, glass: '22282a', cols: 2, rows: 4, frame: 0.08, panel: 0.5, panelColour: C.green });
  k.pane(2.65, 0.15, 2.3, 0.9, { z: 0.03, colour: C.green2, glass: '22282a', cols: 1, rows: 4, frame: 0.08, panel: 0.6, panelColour: C.green });
  plint(L, R, '2c2c2a');
}

// ── Poelestraat 16 (BAG 0014100010948888 'Poelestraat 18, 22a', westdeel 212,8–222,1): wit gepleisterd blok van vier
//    lagen (3D BAG ~15 m), vier assen hoge ramen; begane grond met beige natuursteenplaten (diagonale voegen) en twee
//    grote ramen met taupe kozijnen, ingang rechts. Maten: Mapillary 1126819687782619 / 1433145853693173 (2018,
//    schuin, dichtbij); verdiepingen en assen geschat. ──
const g18w = gevel('0014100010948888', [212.8, 116.9], [222.1, 116.5]);
{
  k.node('p18-west');
  const W = g18w.breedte, L = -W / 2, R = W / 2;
  const C = { wall: 'f2efe6', trim: 'faf8f2', plate: 'd9ccaa', plate2: 'c9bc9a', frame: '8f8578', frameUp: 'f4f2ec', glass: '2b3236', roof: '4a4a4c' };
  const AX = [-3.3, -1.1, 1.1, 3.3], WW = 1.15, PUI = 4.6, ROWS = [[5.3, 7.6], [8.3, 10.5], [11.2, 13.1]], GOOT = 14.4;
  const holes = AX.flatMap((x) => ROWS.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b)));
  k.mat('pleister').slab(rect(L, PUI, R, GOOT), 0, WALL, C.wall, { holes });
  for (const x of AX) for (const [a, b] of ROWS) {
    k.pane(x, a, b, WW, { colour: C.frameUp, glass: C.glass, cols: 2, transom: b - 0.5, frame: 0.08 });
    k.mat('pleister').block(x - WW / 2 - 0.06, a - 0.1, 0, x + WW / 2 + 0.06, a, WALL + 0.06, C.trim);
  }
  k.mat('pleister');
  k.ledge(L - 0.03, R + 0.03, PUI + 0.05, prof([[0.06, 0.1], [0.12, 0.12]]), C.trim);
  k.block(L, GOOT - 0.3, 0, R, GOOT, WALL + 0.06, C.trim);
  k.ledge(L - 0.05, R + 0.05, GOOT, prof([[0.12, 0.1], [0.3, 0.16], [0.36, 0.18]]), C.trim);
  roofBack(L, R, GOOT + 0.5, 16.0, 3.0, C.roof, { uit: 0.3 });
  // plaatpui: beige platen met diagonale voegen, twee grote ramen (taupe), ingang rechts
  k.mat('steenplaat').slab(rect(L, 0, R, PUI), 0, WALL + 0.05, C.plate, { holes: [rect(-3.9, 0.45, -1.4, 4.1), rect(-0.6, 0.45, 2.4, 4.1), rect(3.0, 0.05, 4.1, 2.6)] });
  for (const [a, b] of [[-3.9, -1.4], [-0.6, 2.4]]) k.pane((a + b) / 2, 0.45, 4.1, b - a, { colour: C.frame, glass: '343a3e', transom: 2.9, frame: 0.1 });
  k.pane(3.55, 0.05, 2.6, 1.1, { colour: C.frame, glass: '343a3e', frame: 0.09, panel: 0.2 });
  // westelijke helft van de inham (BAG 222,1–223,0): gele baksteen, 0,8 m achter deze gevel (zijwang crème)
  k.mat('baksteen').slab(rect(R, 0, R + 0.9, 11.6), -0.92, -0.92 + WALL, 'e3d8a8');
  k.mat('pleister').block(R - 0.02, 0, -0.92, R, GOOT, 0, C.wall);
  k.mat('natuursteen');
  for (const [x0, x1] of [[L, -3.9], [-1.4, -0.6], [2.4, 3.0], [4.1, R]]) for (let y = 0.6; y < PUI; y += 1.1) k.block(x0, y, WALL + 0.05, x1, y + 0.02, WALL + 0.055, C.plate2);
  plint(L, R, '6a6a66');
}

// ── Poelestraat 18 (BAG 0014100010948888, oostdeel 222,0–233,2): geel geglazuurde baksteen, modern (jaren '80/'90):
//    penanten met diep liggende raamstroken over twee lagen, doorlopende witte dorpels; onderin verspringende
//    horizontale baksteenbanden boven de grote ramen, grijze natuursteenvelden in de borstwering, glazen deur links
//    (ingang restaurant). 3D BAG: 10,3 m (west) en 12,2 m (oost). Maten: Mapillary 479832816672189 en 218163613117825
//    (2018, schuin); traveeën geschat. ──
const g18o = gevel('0014100010948888', [223.8, 115.4], [233.2, 115.4]); // de inham 222,0–223,8 (0,3 m vóór deze lijn) zit half in p18-west, half hier
{
  k.node('p18-oost');
  const W = g18o.breedte, L = -W / 2, R = W / 2;
  const C = { brick: 'e3d8a8', brick2: 'd0c287', sill: 'f2efe6', frame: '2c3034', glass: '2a3034', grey: 'b9b6ae', roof: '5a5a5c' };
  const N = 5, BAY = W / N, GOOT = 11.6, R0 = 4.6, R1 = 10.6;
  const holes = [];
  const centers = Array.from({ length: N }, (_, i) => L + BAY * (i + 0.5));
  for (const x of centers) {
    holes.push(rect(x - BAY * 0.25, R0, x + BAY * 0.25, R1)); // raamstrook verdiepingen (penanten breder dan de ramen)
    holes.push(rect(x - BAY * 0.32, 0.55, x + BAY * 0.32, 3.4)); // groot raam begane grond
  }
  k.mat('baksteen').slab(rect(L, 0, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of centers) {
    const w = BAY * 0.64, wu = BAY * 0.5;
    k.pane(x, R0, R1, wu, { z: -0.28, colour: C.frame, glass: C.glass, rail: 7.6, frame: 0.06 });
    k.mat('baksteen').block(x - wu / 2, R0, -0.3, x - wu / 2 + 0.02, R1, WALL, C.brick2); // dagkanten
    k.block(x + wu / 2 - 0.02, R0, -0.3, x + wu / 2, R1, WALL, C.brick2);
    k.mat('pleister').block(x - wu / 2 - 0.05, R0 - 0.1, -0.3, x + wu / 2 + 0.05, R0, WALL + 0.08, C.sill);
    k.block(x - wu / 2, 7.5, -0.3, x + wu / 2, 7.62, WALL + 0.04, C.sill);
    k.pane(x, 0.55, 3.4, w, { z: -0.1, colour: C.frame, glass: '343a3e', frame: 0.06 });
    k.mat('natuursteen').block(x - w / 2 + 0.05, 0.05, 0, x + w / 2 - 0.05, 0.55, WALL + 0.02, C.sill);
    // verspringende banden boven het raam
    k.mat('baksteen');
    for (let j = 0; j < 3; j++) k.block(x - w / 2 - 0.2 + j * 0.08, 3.5 + j * 0.32, 0, x + w / 2 + 0.2 - j * 0.08, 3.7 + j * 0.32, WALL + 0.1 - j * 0.03, C.brick2);
  }
  k.mat('natuursteen');
  for (let i = 0; i <= N; i++) { const x = L + BAY * i; k.block(Math.max(L, x - 0.3), 0.6, WALL, Math.min(R, x + 0.3), 1.6, WALL + 0.02, C.grey); }
  k.mat('pleister').block(L, GOOT - 0.12, 0, R, GOOT, WALL + 0.06, C.sill);
  k.mat('dak').add([[L, GOOT, WALL], [R, GOOT, WALL], [R, GOOT, -6], [L, GOOT, -6]], [[0, 1, 2, 3]], C.roof);
  plint(L, R, '8c8a84');
  // oostelijke helft van de inham (BAG 222,0–223,8, hier 0,9 m): gele baksteen met de glazen ingangsdeur
  {
    const X0 = L - 0.9, Z = 0.18;
    k.mat('baksteen').slab(rect(X0, 0, L, GOOT), Z, Z + WALL, C.brick, { holes: [rect(X0 + 0.05, 0.02, L - 0.05, 2.6)] });
    k.pane(X0 + 0.45, 0.02, 2.6, 0.8, { z: Z + 0.02, colour: C.frame, glass: '343a3e', frame: 0.06, transom: 2.2 });
    k.block(L - 0.02, 0, 0, L, GOOT, Z, C.brick2);
  }
}

// ── Poelestraat 20 (BAG 0014100010948883): roodbruine baksteen met witte kozijnen op de verdiepingen, witte kroonlijst;
//    witte pui met pilasters, drie hoge ramen en een deur, groen-bruine tegelvelden in de bovenlichten, blauwe
//    luifelstrook met rood opschrift (Klein Amsterdam, OSM), grijze stenen plint met kelderrooster. Maten: Mapillary
//    218163613117825 / 335882401224404 (2018, schuin dichtbij); verdiepingen geschat (3D BAG-goot ~12,8 m). ──
const g20 = gevel('0014100010948883', [233.2, 115.4], [239.9, 114.8]);
{
  k.node('p20-voor');
  const W = g20.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '8a4535', trim: 'f4f1e6', frame: 'f6f4ee', glass: '2b3236', pui: 'efe9d6', tile: '6d8656', tile2: '8a7650', blue: '1f4f9a', stone: '6e6e6a', roof: '45434a' };
  const AX = [-2.2, 0, 2.2], WW = 1.25, PUI = 5.0, ROWS = [[5.7, 8.0], [8.8, 10.9]], GOOT = 12.0;
  const holes = AX.flatMap((x) => ROWS.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b)));
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [a, b] of ROWS) {
    k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, rail: a + (b - a) * 0.55, frame: 0.09 });
    k.mat('natuursteen').block(x - WW / 2 - 0.06, a - 0.1, 0, x + WW / 2 + 0.06, a, WALL + 0.06, 'e6e1d4');
    k.mat('baksteen').arch(x, b, WW + 0.14, 0.12, 0.22, 0, WALL + 0.02, '7a3a2c', { n: 4 });
  }
  k.mat('pleister');
  k.block(L, GOOT, 0, R, GOOT + 0.35, WALL + 0.06, C.trim);
  k.ledge(L - 0.05, R + 0.05, GOOT + 0.35, prof([[0.12, 0.1], [0.3, 0.16], [0.36, 0.2]]), C.trim);
  roofBack(L, R, GOOT + 0.8, 14.0, 3.5, C.roof, { uit: 0.3 });
  // witte pui: pilasters, kroonlijstje, tegelvelden in de bovenlichten, blauwe luifelstrook
  k.mat('pleister');
  k.block(L, PUI - 0.45, 0, R, PUI, WALL + 0.25, C.pui);
  k.ledge(L - 0.02, R + 0.02, PUI, prof([[0.28, 0.08], [0.36, 0.1]]), C.pui);
  const PX = [L + 0.15, -1.15, 1.0, R - 0.15];
  for (const x of PX) k.block(x - 0.15, 0.7, 0, x + 0.15, PUI - 0.45, WALL + 0.2, C.pui);
  const bays = [[L + 0.3, -1.3], [-1.0, 0.85], [1.15, R - 0.3]];
  for (const [a, b] of bays) {
    const xm = (a + b) / 2, w = b - a, T0 = 3.75, T1 = PUI - 0.5;
    // bovenlicht met tegelveld (kleine groene en bruine tegeltjes in een raster, gedempt)
    k.mat('pleister').block(a, T0, 0, b, T1, WALL + 0.05, C.tile);
    const nx = Math.max(2, Math.round(w / 0.16)), ny = 4;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i * 7 + j * 3) % 3 === 0) k.block(a + (i * w) / nx + 0.01, T0 + (j * (T1 - T0)) / ny + 0.01, WALL + 0.05, a + ((i + 1) * w) / nx - 0.01, T0 + ((j + 1) * (T1 - T0)) / ny - 0.01, WALL + 0.06, C.tile2);
    k.block(a, T0 - 0.1, 0, b, T0, WALL + 0.1, C.frame); // tussendorpel
    k.block(a, T0, WALL, a + 0.08, T1, WALL + 0.1, C.frame);
    k.block(b - 0.08, T0, WALL, b, T1, WALL + 0.1, C.frame);
    if (xm > 0 && xm < 1) k.pane(xm, 0.7, T0 - 0.1, w, { colour: C.frame, glass: '2e2a2c', frame: 0.1, panel: 1.0, panelColour: C.pui }); // deur
    else k.pane(xm, 0.7, T0 - 0.1, w, { colour: C.frame, glass: '2e2a2c', cols: xm < 0 ? 2 : 1, frame: 0.11 });
  }
  k.mat('schrijnwerk').block(L, PUI - 0.4, WALL + 0.25, R, PUI - 0.1, WALL + 0.35, C.blue);
  merkBord(k, 'Klein Amsterdam', { x: 0, y: PUI - 0.4, z: WALL + 0.35, w: 2.4, h: 0.3, tekst: 'KLEIN AMSTERDAM', bord: false, fg: 'd23a2e', font: 'playfair', depth: 0.02 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.7, WALL + 0.25, C.stone);
  k.mat('ijzer').block(-2.6, 0.15, WALL + 0.25, -1.4, 0.55, WALL + 0.27, '2a2a2a');
  plint(L, R, '5a5a56');
}

save('poelestraat-2', k, [
  { knoop: 'p9-voor', bag: '0014100010906615', gevel: g9 },
  { knoop: 'p11-voor', bag: '0014100010941760', gevel: g11 },
  { knoop: 'p13-voor', bag: '0014100010941761', gevel: g13 },
  { knoop: 'p15-voor', bag: '0014100010923268', gevel: g15 },
  { knoop: 'p18-west', bag: '0014100010948888', gevel: g18w },
  { knoop: 'p18-oost', bag: '0014100010948888', gevel: g18o },
  { knoop: 'p20-voor', bag: '0014100010948883', gevel: g20 },
], { bron: 'docs/panden/poelestraat-2.md', append: true });
for (const [n, g] of Object.entries({ g9, g11, g13, g15, g18w, g18o, g20 })) console.log(n, g.breedte, 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
