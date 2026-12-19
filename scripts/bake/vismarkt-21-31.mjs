// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westkant noordwand Vismarkt: Vismarkt 21 (glazen vliesgevel, Nelson), 27 (wit plaatblok, Bershka/Basic-Fit),
// 29 (donkerrode baksteen met erkers en boogloggia, ONLY) en 31 (wit gepleisterd, Guts & Gusto).
// Bakken: node scripts/bake/vismarkt-21-31.mjs. Bronnen, maten en gezien/geschat: docs/panden/vismarkt-21-31.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Maten (m) afgelezen op
// Mapillary 5842629755762062 (2020, bijna frontaal over de markt, ~0,028 m/px; pose opnieuw bepaald uit de
// gevelhoeken) en de schuine beelden 835222964014938 / 1240611527156255 / 167943718587571 / 836597546934300.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, schijf } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const playfair = await loadBakeFont('playfair');
const archivoBlack = await loadBakeFont('archivoBlack');
await loadMerkFonts(); // huisstijl ONLY en Basic-Fit: zware schreefloze kapitalen (brandStyles grotesk)
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

// ── Vismarkt 21 (BAG 0014100010925049): glazen vliesgevel tussen het witte Bershka-blok en Vero Moda, vijf vakken
//    tussen ronde stalen stijlen die boven de dakrand uitsteken; links een grijze penant; donkere dakrand; glazen
//    winkelpui met donkere band en witte letters NELSON. De BAG-voorgevel loopt schuin terug (tot 1,9 m achter de
//    rooilijn); op de foto's staat het glas in één vlak met de buren, dus de gevel ligt op de rooilijn van hoek tot
//    hoek (-100.0,207.3 → -86.7,200.5). De spec noemde een 'getrapte topgevel': dat is de spiegeling van Vismarkt 32. ──
const g21 = gevel('0014100010925049', [-100.0, 207.3], [-86.7, 200.5]);
{
  k.node('vm21-voor');
  const W = g21.breedte, L = -W / 2, R = W / 2;
  const C = { pier: '6e7173', dark: '34383b', steel: '9ea4a8', glass: '7d95a3', pui: '2c3033', white: 'f2f2f0' };
  const TOP = 13.4, FASCIA = 12.7, PUI = 3.2, BAND = 4.1; // foto 5842629755762062: dakrand 12,7–13,4, pui-band 3,2–4,1
  const PL = L + 0.8; // grijze penant links (0,8 m)
  k.mat('pleister').block(L, 0, 0, PL, TOP, 0.3, C.pier);
  k.mat('ijzer').block(PL, FASCIA, 0, R, TOP, 0.3, C.dark); // dakrand
  k.mat('ijzer').block(PL, PUI, 0, R, BAND, 0.28, C.dark); // band boven de pui
  k.mat('neon').sign('NELSON', L + 0.68 * W, PUI + 0.22, 0.28, { font: archivo, size: 0.5, depth: 0.03, colour: C.white, fit: 2.2, curveSegments: 1 });
  // vliesgevel: 5 vakken, per vak glas met regels om de ~1,45 m
  const N = 5, bw = (R - PL) / N;
  for (let i = 0; i < N; i++) {
    const x0 = PL + i * bw, xc = x0 + bw / 2;
    k.pane(xc, BAND, FASCIA, bw, { z: 0.05, colour: C.steel, glass: C.glass, cols: 2, rows: 4, frame: 0.05, bar: 0.035, depth: 0.06 });
  }
  // ronde stalen stijlen vóór het glas, met kopjes boven de dakrand (836597546934300)
  for (let i = 0; i <= N; i++) {
    const x = PL + i * bw;
    k.mat('ijzer').rod([x, BAND, 0.3], [x, TOP + 0.45, 0.3], 0.07, C.steel, { n: 6 });
    k.mat('ijzer').block(x - 0.03, TOP + 0.2, 0.0, x + 0.03, TOP + 0.3, 0.3, C.steel);
  }
  // winkelpui: donkere stijlen, glas
  k.pane(0.4, 0.02, PUI, W - 1.6, { z: 0.0, colour: C.pui, glass: '2e3236', cols: 6, rows: 1, frame: 0.08, bar: 0.07 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, 0.3, '5f5d5a');
}

// ── Vismarkt 27 (BAG 0014100010918329): wit plaatblok (1970-er stijl) zonder ramen, met links een hoge glazen strook
//    (oranje boog erin) en een grijs paneel met verticale letters Bershka; pui links Basic-Fit (oranje bord, rood
//    INGANG), rechts de Bershka-etalage met witte band. Hoogte 16,8 m (foto), BAG 17,0 m. ──
const g27 = gevel('0014100010918329', [-113.4, 214.3], [-100.0, 207.4]);
{
  k.node('vm27-voor');
  const W = g27.breedte, L = -W / 2, R = W / 2, X = (u) => L + u;
  const C = { panel: 'e8e8e4', seam: 'c9cbc9', glass: '6d8592', grey: '8f9599', orange: 'ee7623', red: 'c8102e', white: 'f5f5f3', dark: '2f3235' };
  const TOP = 16.8, PUI = 5.6;
  const GL0 = 0.5, GL1 = 2.9; // glazen strook (u, m)
  k.mat('pleister').slab(rect(L, PUI, R, TOP), 0, WALL, C.panel, { holes: [rect(X(GL0), PUI + 0.4, X(GL1), TOP - 0.6)] });
  // naden tussen de platen (verticaal elke ~1,25 m, horizontaal per 2,2 m)
  k.mat('ijzer');
  for (let u = GL1 + 1.25; u < W - 0.3; u += 1.25) k.block(X(u) - 0.015, PUI, WALL, X(u) + 0.015, TOP, WALL + 0.01, C.seam);
  for (let y = PUI + 2.2; y < TOP - 0.5; y += 2.2) k.block(X(GL1), y - 0.015, WALL, R, y + 0.015, WALL + 0.01, C.seam);
  k.block(L, TOP - 0.15, 0, R, TOP, WALL + 0.06, 'd9dad7'); // dakrandprofiel
  k.pane(X((GL0 + GL1) / 2), PUI + 0.4, TOP - 0.6, GL1 - GL0, { z: 0.02, colour: 'b9bec0', glass: C.glass, cols: 2, rows: 7, frame: 0.06, bar: 0.04 });
  // oranje boog achter het glas (dunne band, geschat)
  k.mat('schrijnwerk').arch(X(GL1) + 0.2, PUI + 3.0, 4.2, 1.5, 0.1, -0.06, -0.03, C.orange, { n: 8 });
  // grijs paneel met verticale letters Bershka
  const pu = 3.7;
  k.mat('ijzer').block(X(pu) - 0.4, PUI + 0.6, 0, X(pu) + 0.4, PUI + 4.6, WALL + 0.05, C.grey);
  k.at({ x: X(pu) + 0.12, y: PUI + 2.6, z: WALL + 0.05, roll: Math.PI / 2 }, () => {
    k.mat('neon').sign('Bershka', 0, 0, 0, { font: archivo, size: 0.42, depth: 0.03, colour: C.white, fit: 2.9, curveSegments: 1 });
  });
  // pui: band, Basic-Fit links, Bershka-etalage rechts
  k.mat('pleister').block(L, PUI - 0.9, 0, R, PUI, WALL + 0.12, C.white);
  k.mat('neon').sign('Bershka', X(9.5), PUI - 0.68, WALL + 0.12, { font: archivo, size: 0.5, depth: 0.03, colour: '3a3a3a', fit: 2.0, curveSegments: 1 });
  k.mat('schrijnwerk').block(X(0.9), PUI - 1.5, WALL + 0.12, X(2.0), PUI - 0.9, WALL + 0.2, C.orange); // Basic-Fit-bord
  k.mat('neon').sign('BASIC-FIT', X(1.45), PUI - 1.28, WALL + 0.2, { font: archivoBlack, size: 0.2, depth: 0.02, colour: C.white, fit: 0.95, curveSegments: 1 });
  k.mat('schrijnwerk').block(X(2.4), 0.3, 0.05, X(2.8), PUI - 1.0, 0.2, C.red); // INGANG (verticaal rood)
  k.pane(X(1.2), 0.02, PUI - 0.9, 2.0, { z: -0.05, colour: C.dark, glass: '30353a', cols: 1, rows: 1, transom: 2.6, frame: 0.08 });
  k.pane(X(3.0) + (W - 3.2) / 2, 0.02, PUI - 0.9, W - 3.4, { z: -0.05, colour: 'c9cdd0', glass: '4b5a63', cols: 5, rows: 1, transom: 3.4, frame: 0.08, bar: 0.06 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.1, '5f5d5a');
}

// ── Vismarkt 29 (BAG 0014100010927633): donkerrode baksteen; twee verdiepingen met een witte rechthoekige erker
//    (drie ramen), bovenin een loggia met vier rondboogvensters achter een witte borstwering; donkere winkelpui ONLY
//    (2020; in 2024 Blue Tomato). Foto 5842629755762062: pui 0–5,5, erkers 6,5–8,9 en 9,8–12,0, boogvensters 12,4–14,7,
//    borstwering tot 13,6, gevelrand 15,8. ──
const g29 = gevel('0014100010927633', [-119.1, 217.6], [-113.4, 214.3]);
{
  k.node('vm29-voor');
  const W = g29.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '55291f', white: 'f0efe9', frame: 'f4f3ee', glass: '2c3236', dark: '2a2d30' };
  const TOP = 15.8, PUI = 5.5, BX = 0.1, BW = 3.0; // erker: midden x 0,1, breedte 3,0
  const ARCH = [12.4, 14.7], AX = [-1.3, -0.45, 0.45, 1.3], AW = 0.68;
  const holes = [rect(BX - BW / 2, 6.5, BX + BW / 2, 8.9), rect(BX - BW / 2, 9.8, BX + BW / 2, 12.0)];
  for (const x of AX) holes.push([...rect(x - AW / 2, ARCH[0], x + AW / 2, ARCH[1] - AW / 2).slice(0, 2), ...k.roundTop(x, ARCH[1] - AW / 2, AW, { n: 6 }).reverse()]);
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick, { holes });
  // erkers: witte kast 0,4 m uit de gevel met drie ramen, kroonlijstje en onderplaat
  for (const [y0, y1] of [[6.5, 8.9], [9.8, 12.0]]) {
    const z = WALL + 0.55;
    k.mat('pleister');
    k.block(BX - BW / 2, y0 - 0.25, 0, BX + BW / 2, y0, z, C.white);
    k.block(BX - BW / 2 - 0.08, y1, 0, BX + BW / 2 + 0.08, y1 + 0.22, z + 0.08, C.white);
    k.block(BX - BW / 2, y0, 0, BX - BW / 2 + 0.06, y1, z, C.white);
    k.block(BX + BW / 2 - 0.06, y0, 0, BX + BW / 2, y1, z, C.white);
    k.pane(BX - 1.05, y0, y1, 0.9, { z: z - 0.06, colour: C.frame, glass: C.glass, transom: y1 - 0.55, frame: 0.07 });
    k.pane(BX, y0, y1, 1.2, { z: z - 0.06, colour: C.frame, glass: C.glass, transom: y1 - 0.55, frame: 0.07 });
    k.pane(BX + 1.05, y0, y1, 0.9, { z: z - 0.06, colour: C.frame, glass: C.glass, transom: y1 - 0.55, frame: 0.07 });
  }
  // loggia: rondboogvensters, witte borstwering met afdeklijst
  for (const x of AX) k.pane(x, ARCH[0], ARCH[1] - AW / 2, AW, { z: 0.0, colour: C.frame, glass: C.glass, arched: AW / 2, frame: 0.06 });
  k.mat('pleister');
  k.block(AX[0] - AW / 2 - 0.3, 12.5, 0, AX[3] + AW / 2 + 0.3, 13.5, WALL + 0.2, C.white);
  k.ledge(AX[0] - AW / 2 - 0.4, AX[3] + AW / 2 + 0.4, 13.5, prof([[0.24, 0.06], [0.3, 0.1]]), C.white);
  // gevelrand: wit afgedekt
  k.ledge(L, R, TOP - 0.2, prof([[0.06, 0.2]]), 'e7e3da');
  // pui: donker kozijn, ONLY op het glas, band erboven
  k.mat('schrijnwerk').block(L, PUI - 0.45, 0, R, PUI, WALL + 0.1, C.dark);
  k.block(L, 0, 0, L + 0.3, PUI, WALL + 0.06, C.dark);
  k.block(R - 0.3, 0, 0, R, PUI, WALL + 0.06, C.dark);
  k.pane(0, 0.02, PUI - 0.45, W - 0.6, { z: 0.0, colour: C.dark, glass: '23282c', cols: 3, rows: 1, transom: 3.0, frame: 0.08, bar: 0.07 });
  // Echte namen ronde 2: in 2020 ONLY (Mapillary 835222964014938); Mapillary 1636161533894216 (2024-07-07) en OSM
  // (mei 2026) tonen Blue Tomato: witte kleine letters 'blue-tomato' met de blauwe tomaat (schijf) ervoor.
  k.mat('neon');
  letters(k, 'blue-tomato', 0.35, 3.55, 0.1, 2.4, 0.4, { font: 'archivoBlack', colour: C.white, depth: 0.04 });
  schijf(k, -1.25, 3.58, 0.1, 0.2, '1f63c6', 0.04, 20);
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.1, '5f5d5a');
}

// ── Vismarkt 31 (BAG 0014100010930248): wit gepleisterde gevel, drie assen hoge vensters met segmentboog
//    (twee lagen), zolderband met vijf kleine vensters met horizontale witte regels (art-deco-motief), kroonlijst;
//    pui met witte band, letters GUTS & GUSTO en zwarte vierkante logoborden. ──
const g31 = gevel('0014100010930248', [-124.8, 220.7], [-119.1, 217.6]);
{
  k.node('vm31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2;
  const C = { wall: 'eeece6', trim: 'f7f6f2', frame: 'f4f3ef', glass: '2b3135', dark: '1d1f21', letters: '6b6459' };
  const TOP = 16.0, PUI = 5.0;
  const AX = [-2.0, 0, 2.0], WW = 1.3, ROWS = [[6.0, 9.0], [9.8, 12.4]];
  const ATT = [13.2, 14.6], SX = [-2.4, -1.2, 0, 1.2, 2.4], SW = 0.7;
  const holes = [];
  for (const x of AX) for (const [a, b] of ROWS) holes.push(rect(x - WW / 2, a, x + WW / 2, b));
  for (const x of SX) holes.push(rect(x - SW / 2, ATT[0], x + SW / 2, ATT[1]));
  k.mat('pleister').slab(rect(L, PUI, R, TOP), 0, WALL, C.wall, { holes });
  for (const x of AX) for (const [a, b] of ROWS) {
    k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 1, transom: b - 0.75, top: { cols: 3, rows: 2 }, frame: 0.08 });
    k.mat('pleister').arch(x, b, WW + 0.1, 0.15, 0.14, 0, WALL + 0.05, C.trim, { n: 6 }); // segmentboog
    k.mat('pleister').block(x - WW / 2 - 0.06, a - 0.1, 0, x + WW / 2 + 0.06, a, WALL + 0.07, C.trim); // dorpel
  }
  for (const x of SX) {
    k.mat('glas').add([[x - SW / 2, ATT[0], 0.04], [x + SW / 2, ATT[0], 0.04], [x + SW / 2, ATT[1], 0.04], [x - SW / 2, ATT[1], 0.04]], [[0, 1, 2, 3]], '22282c');
    for (const y of [ATT[0] + 0.35, ATT[0] + 0.7, ATT[0] + 1.05]) k.mat('pleister').block(x - SW / 2 - 0.25, y - 0.05, 0, x + SW / 2, y + 0.05, WALL + 0.04, C.trim);
  }
  k.mat('pleister');
  k.ledge(L, R, 12.85, prof([[0.06, 0.12]]), C.trim);
  k.ledge(L - 0.05, R + 0.05, TOP - 0.4, prof([[0.06, 0.1], [0.16, 0.12], [0.24, 0.18]]), C.trim);
  // pui: witte band met letters, logoborden, glas
  k.block(L, PUI - 0.15, 0, R, PUI + 0.1, WALL + 0.2, C.trim);
  k.block(L, 3.6, 0, R, PUI - 0.15, WALL + 0.12, C.trim);
  k.mat('neon').sign('GUTS & GUSTO', 0.2, 4.05, WALL + 0.12, { font: archivo, size: 0.55, depth: 0.03, colour: C.letters, fit: 4.4, curveSegments: 1 });
  for (const x of [L + 0.55, R - 0.35]) {
    k.mat('schrijnwerk').block(x - 0.25, 3.95, WALL + 0.12, x + 0.25, 4.45, WALL + 0.2, C.dark);
  }
  k.mat('pleister').block(L, 0, 0, L + 0.35, 3.6, WALL + 0.08, C.trim);
  k.block(R - 0.35, 0, 0, R, 3.6, WALL + 0.08, C.trim);
  k.pane(0, 0.02, 3.6, W - 0.7, { z: -0.1, colour: '3b3f42', glass: '2a3034', cols: 3, rows: 1, transom: 2.8, frame: 0.08, bar: 0.07 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.1, '5f5d5a');
}

save('vismarkt-21-31', k, [
  { knoop: 'vm21-voor', bag: '0014100010925049', gevel: g21 },
  { knoop: 'vm27-voor', bag: '0014100010918329', gevel: g27 },
  { knoop: 'vm29-voor', bag: '0014100010927633', gevel: g29 },
  { knoop: 'vm31-voor', bag: '0014100010930248', gevel: g31 },
], { bron: 'docs/panden/vismarkt-21-31.md', append: true });
