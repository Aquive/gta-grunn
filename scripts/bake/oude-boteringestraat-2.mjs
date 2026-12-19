// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat, plak 2 (noordelijk deel, tussen de Poststraat en de Broerstraat).
// Oostwand van zuid naar noord: 17 (The Dog's Bollocks, voormalig bankgebouw 1892, voor- en zuidgevel), 19 (Van Swinderen
// Huys, neogotiek), 21 (kantoor 1939, trapgevel), 23 (Huis met de 13 tempels, rococo). 11 (oostwand, 1954) staat verder
// zuidelijk. Westwand: 14 (Semsom, wit onderstuk met bakstenen verdiepingen).
// Niet gebakken: Oude Boteringestraat 28 / Broerstraat 3a (geen foto), Noorderhaven 63 en Poststraat 7c-7k (achter- en
// zijkanten van BAG 955910, geen foto), 11a/11b (achterhuis).
// Bakken: node scripts/bake/oude-boteringestraat-2.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat.
// Maten: 17 uit een gerectificeerde Commons-foto (28215764, schuin, vier hoeken), 19 en 21 uit de frontale Commons-foto
// 56998867 (2021), 23 uit de frontale Commons-foto 28215771, 14 en 11 uit schuine Mapillary-/Commons-beelden (grotendeels
// geschat). Zie de doc.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters, schijf, ovaal } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Gat met een segmentboog bovenin (links → rechts onder, boog terug). */
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 8, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};
/** Spitsboogband (neogotische nis): buitenrand x0..x1 vanaf y0, spits op yTop, bandbreedte b. */
const pointedBand = (x0, x1, y0, yTop, b, z0, z1, col) => {
  const half = (x1 - x0) / 2, xc = (x0 + x1) / 2, rise = yTop - y0;
  const outer = [], inner = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, u = Math.abs(x - xc) / half; // 0 midden .. 1 rand
    const yo = y0 + rise * (1 - Math.pow(u, 1.55)), xi = x + (x < xc ? b : -b), ui = Math.abs(xi - xc) / half;
    outer.push([x, yo]); inner.push([xi, y0 + (rise - b * 1.2) * (1 - Math.pow(Math.min(ui * (half) / (half - b), 1), 1.55))]);
  }
  k.slab([[x0, y0], [x0 + b, y0], ...inner, [x1 - b, y0], [x1, y0], ...outer.reverse()], z0, z1, col);
};
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06, glass = '22282b', top = null } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: top ?? { cols } } : {}) });
/** Hek van spijlen langs x (z vast). */
const fence = (x0, x1, y0, y1, z, col, { gap = 0.2, w = 0.025 } = {}) => {
  k.mat('ijzer');
  k.block(x0, y1 - 0.05, z - 0.02, x1, y1, z + 0.02, col);
  k.block(x0, y0 + 0.1, z - 0.02, x1, y0 + 0.14, z + 0.02, col);
  const n = Math.max(1, Math.floor((x1 - x0) / gap));
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; k.block(x - w, y0, z - w, x + w, y1 - 0.05, z + w, col); }
};
/** Luik met zandlopermotief (zwart met wit), midden-onder (x, y). */
const luik = (x, y, w, h, z) => {
  k.mat('schrijnwerk').block(x - w / 2, y, z, x + w / 2, y + h, z + 0.05, '1d1d20');
  const m = y + h / 2, a = w * 0.34;
  k.mat('neon');
  k.slab([[x - a, y + h * 0.92], [x + a, y + h * 0.92], [x, m]], z + 0.05, z + 0.058, 'f3f1ea');
  k.slab([[x - a, y + h * 0.08], [x + a, y + h * 0.08], [x, m]], z + 0.05, z + 0.058, 'f3f1ea');
};

// ── Oude Boteringestraat 23 (BAG 0014100010938868; 'Huis met de 13 tempels', rijksmonument 18615, omstreeks 1710
//    herbouwd, na 1756 rococo-versieringen; kantoren): zeven traveeën bruinrode baksteen met zandkleurige kozijnen,
//    middenrisaliet met rococo-lijst om raam en boven de ingang (ovaal bovenlicht), dubbele stoep met hekken, kroonlijst
//    met acht consoles, schilddak met dakkapelband en twee schoorstenen. Gezien: Commons 28215771 (frontaal, 80 px/m
//    op de BAG-breedte 15,2 m; kroonlijst 9,4 m tegen BAG 9,6). Dakhoogte en schoorstenen uit Commons 51385873. ──
const g23 = gevel('0014100010938868', [-145.5, -27.0], [-137.7, -14.0]);
{
  k.node('ob23-voor');
  const W = g23.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const N = 7, P = W / N, cx = (i) => s((i + 0.5) * P);
  const C = { brick: '60392c', lint: '7a3a2a', tan: 'cdb98e', tanD: 'a99468', glass: '9aa6aa', door: '1e2023', slate: '3a3f45', iron: '1f2623', plinth: '7a4a3c' };
  const GF = [1.7, 5.0], F1 = [6.1, 8.5], CORN = 9.3, DW = 0.52;
  const holes = [];
  for (let i = 0; i < N; i++) {
    holes.push(rect(cx(i) - 0.75, F1[0], cx(i) + 0.75, F1[1]));
    if (i === 3) { holes.push(rect(cx(i) - DW, 1.06, cx(i) + DW, 3.55)); }
    else holes.push(rect(cx(i) - 0.75, GF[0], cx(i) + 0.75, GF[1]));
  }
  k.mat('baksteen').slab(rect(L, 0, R, CORN), 0, WALL, C.brick, { holes });
  k.mat('baksteen');
  // roodbakstenen plint en kelderramen met roosters
  k.block(L, 0, 0, R, 1.0, WALL + 0.05, C.plinth);
  k.mat('ijzer');
  for (let i = 0; i < N; i++) if (i !== 3) k.block(cx(i) - 0.45, 0.25, WALL + 0.05, cx(i) + 0.45, 0.8, WALL + 0.07, '2a2a2c');
  for (let i = 0; i < N; i++) {
    const x = cx(i);
    k.mat('schrijnwerk');
    k.pane(x, F1[0], F1[1], 1.5, { colour: C.tan, glass: C.glass, cols: 3, rows: 4, frame: 0.1 });
    k.block(x - 0.85, F1[0] - 0.1, 0, x + 0.85, F1[0], WALL + 0.07, C.tan);
    k.mat('baksteen').block(x - 0.9, F1[1] + 0.05, 0, x + 0.9, F1[1] + 0.5, WALL + 0.025, C.lint);
    if (i !== 3) {
      k.mat('schrijnwerk').pane(x, GF[0], GF[1], 1.5, { colour: C.tan, glass: C.glass, cols: 3, rows: 5, frame: 0.1 });
      k.block(x - 0.85, GF[0] - 0.1, 0, x + 0.85, GF[0], WALL + 0.07, C.tan);
      k.mat('baksteen').block(x - 0.9, GF[1] + 0.05, 0, x + 0.9, GF[1] + 0.5, WALL + 0.025, C.lint);
    }
  }
  // consoles onder de kroonlijst (acht, bij de scheiding van de traveeën en aan de randen)
  k.mat('natuursteen');
  for (let i = 0; i <= N; i++) {
    const x = s(i * P) + (i === 0 ? 0.25 : i === N ? -0.25 : 0);
    k.block(x - 0.14, 8.3, 0, x + 0.14, 9.3, WALL + 0.12, C.tan);
    k.block(x - 0.08, 8.0, 0, x + 0.08, 8.3, WALL + 0.08, C.tanD);
  }
  k.ledge(L - 0.1, R + 0.1, CORN, prof([[0.1, 0.08], [0.26, 0.14], [0.4, 0.2]]), C.tan, { ends: true });
  // middenas: rococo omlijsting om het raam erboven, ingang met ovaal bovenlicht
  const x3 = cx(3);
  k.block(x3 - 1.0, 5.2, 0, x3 - 0.78, 8.9, WALL + 0.1, C.tan);
  k.block(x3 + 0.78, 5.2, 0, x3 + 1.0, 8.9, WALL + 0.1, C.tan);
  k.block(x3 - 1.0, 8.5, 0, x3 + 1.0, 9.0, WALL + 0.1, C.tan);
  k.block(x3 - 0.6, 8.9, 0, x3 + 0.6, 9.3, WALL + 0.12, C.tanD); // sluitstuk
  k.block(x3 - 1.0, 3.55, 0, x3 + 1.0, 5.3, WALL + 0.1, C.tan); // kartouche boven de deur
  ovaal(k, x3, 4.35, WALL + 0.1, 0.55, 0.38, '1c2124', 0.03);
  k.block(x3 - 0.64, 3.55, 0, x3 + 0.64, 3.7, WALL + 0.12, C.tanD);
  k.block(x3 - DW - 0.12, 1.06, 0, x3 - DW, 3.65, WALL + 0.08, C.tan);
  k.block(x3 + DW, 1.06, 0, x3 + DW + 0.12, 3.65, WALL + 0.08, C.tan);
  k.mat('schrijnwerk').pane(x3, 1.06, 3.55, DW * 2, { z: WALL - 0.05, colour: C.door, glass: '15171a', panel: 3.55, panelColour: C.door, frame: 0.07 });
  // dubbele stoep met hekken: bordes met trap, hekwerk langs de gevel
  k.mat('natuursteen');
  k.block(x3 - 1.3, 0, WALL, x3 + 1.3, 1.06, WALL + 1.2, '8b8a86');
  for (let j = 0; j < 3; j++) k.block(x3 - 1.3, 0, WALL + 1.2 + j * 0.3, x3 + 1.3, 0.8 - j * 0.27, WALL + 1.5 + j * 0.3, '7f7e7a');
  for (const dx of [-1.3, 1.3]) k.mat('ijzer').block(x3 + dx - 0.03, 1.06, WALL, x3 + dx + 0.03, 1.95, WALL + 2.0, C.iron);
  fence(L + 0.2, x3 - 1.45, 0, 1.0, WALL + 0.6, C.iron);
  fence(x3 + 1.45, R - 0.2, 0, 1.0, WALL + 0.6, C.iron);
  // dak: schilddak met dakkapelband en twee schoorstenen
  roofBack(L + 0.2, R - 0.2, CORN + 0.2, 11.7, 3.6, C.slate, { uit: 0.3 });
  k.mat('schrijnwerk').block(x3 - 2.9, 9.55, WALL + 0.5, x3 + 2.9, 10.55, WALL + 1.0, C.tan);
  for (let i = 0; i < 6; i++) k.pane(x3 - 2.5 + i, 9.65, 10.4, 0.7, { z: WALL + 1.0, colour: 'f1ece0', glass: '2a3034', cols: 2, frame: 0.05, depth: 0.05 });
  k.mat('dak').add([[x3 - 3.0, 10.55, WALL + 0.45], [x3 + 3.0, 10.55, WALL + 0.45], [x3 + 3.0, 10.55, WALL + 1.1], [x3 - 3.0, 10.55, WALL + 1.1]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.slate);
  for (const cxm of [s(5.1), s(10.3)]) {
    k.mat('baksteen').block(cxm - 0.45, 9.9, -2.2, cxm + 0.45, 12.4, -1.3, '8a4a38');
    k.mat('natuursteen').block(cxm - 0.55, 12.4, -2.3, cxm + 0.55, 12.62, -1.2, '9a968e');
  }
}

// ── Oude Boteringestraat 21 (BAG 0014100010913443; kantoor, 1939): smalle trapgevel van oranjebruine baksteen met
//    gele-witte kozijnen: begane grond met groot etalageraam van vier lichten en rechts een boogdeur met bovenlicht;
//    balkonachtige bakstenen band met grijze lijst; verdieping met breed vijflichtsraam met boogkozijn in het midden;
//    daarboven drie kleinere vensters en een klein zolderraam; puntgevel met pannen op de hellende randen.
//    Gezien: Commons 56998867 (2021, frontaal; 100 px/m op de BAG-breedte 6,4 m, nok 13,25 m tegen wall-max 13,2). ──
const g21 = gevel('0014100010913443', [-137.7, -14.0], [-134.1, -8.7]);
{
  k.node('ob21-voor');
  const W = g21.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '98694a', frame: 'f4f1ea', glass: '3a4a46', slate: '6a6e72', door: '1c1e22', plinth: '56606a', tile: '7d5f55' };
  const holes = [rect(s(0.65), 0.95, s(4.53), 3.5), rect(s(5.33), 0.1, s(6.35), 2.3), rect(s(5.4), 2.45, s(6.28), 3.45),
    rect(s(1.45), 4.85, s(6.05), 6.95), rect(s(2.25), 8.15, s(3.07), 9.5), rect(s(3.32), 8.15, s(4.15), 10.1), rect(s(4.4), 8.15, s(5.22), 9.5), rect(s(3.5), 11.0, s(3.76), 11.5)];
  const outline = [[L, 0], [R, 0], [R, 9.55], [s(W - 0.05), 9.7], [s(4.2), 13.0], [s(4.2), 13.3], [s(3.2), 13.3], [s(3.2), 13.0], [s(0.95), 9.7], [s(0.95), 10.2], [L, 10.2]];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  k.block(L, 0, 0, R, 0.25, WALL + 0.03, C.plinth);
  k.mat('schrijnwerk');
  k.pane(s(2.59), 0.95, 3.5, 3.88, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 4, transom: 2.2, top: { cols: 4 }, frame: 0.07 });
  k.pane(s(5.84), 0.1, 2.3, 1.02, { z: WALL - 0.06, colour: C.door, glass: '15171a', panel: 1.2, panelColour: C.door, arched: 0.3, frame: 0.05 });
  k.pane(s(5.84), 2.45, 3.45, 0.88, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 3, rows: 4, frame: 0.05 });
  k.pane(s(3.75), 4.85, 6.95, 4.6, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 5, transom: 5.95, top: { cols: 5 }, frame: 0.07 });
  k.pane(s(2.66), 8.15, 9.5, 0.82, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
  k.pane(s(3.735), 8.15, 10.1, 0.83, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.07 });
  k.pane(s(4.81), 8.15, 9.5, 0.82, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
  k.pane(s(3.63), 11.0, 11.5, 0.26, { colour: C.frame, glass: C.glass, frame: 0.04 });
  k.mat('natuursteen');
  for (const [a, b, y] of [[0.65, 4.53, 0.95], [1.45, 6.05, 4.85], [2.25, 3.07, 8.15], [3.32, 4.15, 8.15], [4.4, 5.22, 8.15]]) k.block(s(a) - 0.06, y - 0.1, 0, s(b) + 0.06, y, WALL + 0.07, '8b8f93');
  // grijze luifel/lijst en bakstenen balkonband met donkere bovenrand
  k.ledge(L - 0.1, R + 0.1, 3.7, prof([[0.06, 0.06], [0.3, 0.12]]), C.slate, { ends: true });
  k.mat('baksteen').block(L - 0.05, 3.9, 0, R + 0.05, 4.75, WALL + 0.12, C.brick);
  k.mat('natuursteen').block(L - 0.05, 4.75, 0, R + 0.05, 4.85, WALL + 0.14, '3b3f44');
  // pannen langs de hellende kanten van de puntgevel (kantpan)
  k.mat('dak');
  k.ledgeAlong(s(0.95), 9.7, s(3.2), 13.0, prof([[0.1, 0.06], [0.2, 0.1]]), C.tile);
  k.ledgeAlong(s(W - 0.05), 9.7, s(4.2), 13.0, prof([[0.1, 0.06], [0.2, 0.1]]), C.tile);
  k.mat('natuursteen').block(s(3.15), 13.3, 0, s(4.25), 13.45, WALL + 0.15, '9a968e');
  roofBack(s(0.95), R - 0.05, 9.9, 12.2, 5.0, C.slate, { uit: 0.1 });
}

// ── Oude Boteringestraat 19 (BAG 0014100010941656; Van Swinderen Huys, gemeentelijk monument 1913, neogotiek): vier
//    traveeën donkere handvorm-baksteen met zandstenen details: links de dubbele houten voordeur op een bordes, daarboven
//    een klein glas-in-loodraam; drie gekoppelde vensters per verdieping met zwart-witte zandlopermotief-luiken en
//    kruisvormige muurankers, vier-/driebladige rozetten, boogfries met gebeeldhouwde consoles onder een open galerij
//    (balustrade) met hoekerkertjes; daarboven een trapgevel met spitsboognissen, drie traptreden aan weerszijden met
//    pinakels en een middentorentje. Gezien: Commons 56998867 (2021, frontaal, 61,5 px/m op de BAG-breedte 10,2 m;
//    tophoogte 21,6 m tegen wall-max 22,8 m BAG). ──
const g19 = gevel('0014100010941656', [-134.1, -8.7], [-128.4, -0.2]);
{
  k.node('ob19-voor');
  const W = g19.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '785038', brickD: '634330', stone: 'c0a278', stoneD: 'a2865f', frame: '8a5f3a', glass: '9fbab0', dark: '3a2a20', door: 'a1632f', doorD: '7d4a22', cur: '7a3a2c' };
  const AX = [1.7, 3.96, 6.2, 8.5];
  const WIN = [3.96, 6.2, 8.5];
  const outline = [[L, 0], [R, 0], [R, 13.9], [s(W - 1.9), 13.9], [s(W - 1.9), 16.5], [s(W - 3.1), 16.5], [s(W - 3.1), 19.2], [s(3.1), 19.2], [s(3.1), 16.5], [s(1.9), 16.5], [s(1.9), 13.9], [L, 13.9]];
  const holes = [rect(s(1.0), 0.5, s(2.45), 2.7), rect(s(1.77), 3.35, s(2.37), 4.7),
    ...WIN.map((c) => rect(s(c) - 0.7, 1.6, s(c) + 0.7, 4.7)),
    ...AX.map((c) => rect(s(c) - 0.7, 6.4, s(c) + 0.7, 9.15)),
    rect(s(3.35), 12.35, s(4.55), 13.7), rect(s(5.85), 12.35, s(7.05), 13.7)];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  // plint en kelderramen
  k.mat('natuursteen').block(L, 0, 0, R, 0.4, WALL + 0.06, C.stoneD);
  k.mat('ijzer');
  for (const c of WIN) k.block(s(c) - 0.65, 0.12, WALL + 0.06, s(c) + 0.65, 0.34, WALL + 0.08, '2a2220');
  // voordeur met bordes en trap
  k.mat('schrijnwerk').pane(s(1.725), 0.5, 2.7, 1.45, { z: WALL - 0.06, colour: C.door, glass: '2a1a10', panel: 2.7, panelColour: C.doorD, frame: 0.08 });
  k.mat('natuursteen');
  k.block(s(1.0) - 0.12, 2.7, 0, s(2.45) + 0.12, 3.1, WALL + 0.14, C.stone);
  for (let i = 0; i < 3; i++) k.block(s(0.9), 0, WALL + i * 0.28, s(2.55), 0.5 - i * 0.17, WALL + (i + 1) * 0.28, '8d8b86');
  k.mat('schrijnwerk').pane(s(2.07), 3.35, 4.7, 0.6, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  // begane grond: drie gekoppelde vensters met bovenlicht in glas-in-lood, luiken
  for (const c of WIN) {
    k.mat('schrijnwerk').pane(s(c), 1.6, 4.7, 1.4, { colour: C.frame, glass: C.glass, cols: 2, transom: 3.3, top: { cols: 2, rows: 3 }, frame: 0.07 });
    k.mat('natuursteen').block(s(c) - 0.78, 1.5, 0, s(c) + 0.78, 1.6, WALL + 0.08, C.stoneD);
  }
  // eerste verdieping: vier vensters met druiplijst-boogjes
  for (const c of AX) {
    k.mat('schrijnwerk').pane(s(c), 6.4, 9.15, 1.42, { colour: C.frame, glass: C.glass, cols: 2, transom: 7.8, top: { cols: 2, rows: 3 }, frame: 0.07 });
    k.mat('natuursteen').block(s(c) - 0.78, 6.3, 0, s(c) + 0.78, 6.4, WALL + 0.08, C.stoneD);
    k.arch(s(c), 9.15, 1.7, 0.28, 0.1, WALL, WALL + 0.06, 'b8845a');
  }
  // luiken (open, plat tegen de gevel): tussen en naast de vensters, beide verdiepingen
  for (const xx of [2.85, 5.1, 7.35, 9.55]) { luik(s(xx), 1.65, 0.52, 3.0, WALL + 0.02); luik(s(xx), 6.4, 0.52, 2.7, WALL + 0.02); }
  // rozetten en muurankers
  k.mat('natuursteen');
  for (const c of [1.8, ...WIN]) { schijf(k, s(c), 5.55, WALL + 0.02, 0.2, 'cdb89a', 0.025, 12); schijf(k, s(c), 5.55, WALL + 0.045, 0.09, '8a5a3a', 0.02, 8); }
  k.mat('ijzer');
  for (const xx of [0.35, 2.85, 5.1, 7.35, 9.85]) { k.block(s(xx) - 0.015, 5.05, WALL, s(xx) + 0.015, 5.65, WALL + 0.04, '2a2a2c'); k.block(s(xx) - 0.14, 5.45, WALL, s(xx) + 0.14, 5.48, WALL + 0.04, '2a2a2c'); }
  // boogfries met consoles en open galerij
  k.mat('natuursteen');
  k.ledge(L, R, 10.15, prof([[0.1, 0.08], [0.2, 0.12]]), C.stone, { ends: true });
  for (let i = 0; i < 12; i++) k.block(s(0.7 + i * 0.7) - 0.11, 10.4, 0, s(0.7 + i * 0.7) + 0.11, 10.85, WALL + 0.14, C.stone);
  k.block(L, 10.85, 0, R, 11.3, WALL + 0.1, C.stone);
  k.mat('baksteen').block(s(0.35), 11.3, 0, s(W - 0.35), 12.2, WALL + 0.02, '4a2e22');
  k.mat('natuursteen');
  k.block(L - 0.05, 11.3, 0, R + 0.05, 11.55, WALL + 0.2, C.stone);
  for (let i = 0; i < 40; i++) k.block(s(0.45 + i * 0.234) - 0.04, 11.55, WALL + 0.06, s(0.45 + i * 0.234) + 0.04, 12.15, WALL + 0.14, C.stone);
  k.block(L - 0.05, 12.15, 0, R + 0.05, 12.4, WALL + 0.2, C.stone);
  // hoekerkertjes en kraagstenen onder de galerij
  for (const [x0, x1] of [[-0.12, 0.88], [W - 0.88, W + 0.12]]) {
    k.mat('natuursteen').block(s(x0), 9.6, 0, s(x1), 10.3, WALL + 0.36, C.stoneD);
    k.mat('baksteen').block(s(x0), 10.3, 0, s(x1), 16.0, WALL + 0.34, C.brick);
    k.mat('natuursteen').block(s(x0) - 0.04, 12.1, 0, s(x1) + 0.04, 12.3, WALL + 0.38, C.stone);
    k.turned(s((x0 + x1) / 2), 16.0, WALL + 0.17, [[0, 0.5], [0.12, 0.54], [0.3, 0.54], [0.6, 0.22], [1.0, 0.0]], C.stone, { n: 6 });
  }
  // pinakels op de treden van de trapgevel
  for (const [c, top] of [[1.95, 18.5], [W - 1.95, 18.5], [3.45, 21.4], [W - 3.45, 21.4]]) {
    k.mat('baksteen').block(s(c) - 0.33, top - 3.6, 0, s(c) + 0.33, top - 0.9, WALL + 0.16, C.brick);
    k.mat('natuursteen').block(s(c) - 0.38, top - 1.0, 0, s(c) + 0.38, top - 0.85, WALL + 0.2, C.stone);
    k.turned(s(c), top - 0.85, WALL * 0.5, [[0, 0.3], [0.08, 0.3], [0.2, 0.2], [0.55, 0.14], [0.85, 0]], C.stone, { n: 6 });
  }
  // middentorentje met kap en spits
  k.mat('baksteen').block(s(4.55), 19.2, 0, s(W - 4.55), 21.45, WALL + 0.14, C.brick);
  k.mat('natuursteen').block(s(4.45), 21.45, -0.1, s(W - 4.45), 21.65, WALL + 0.24, C.stone);
  k.mat('ijzer').rod([s(W / 2), 21.65, WALL * 0.5], [s(W / 2), 23.2, WALL * 0.5], 0.025, '1f1f22', { n: 4 });
  // spitsboognissen met gekoppelde vensters, schildjes, rozet
  k.mat('natuursteen');
  for (const [a, b] of [[3.1, 4.8], [5.4, 7.1]]) {
    pointedBand(s(a), s(b), 12.2, 16.0, 0.14, WALL, WALL + 0.07, C.stoneD);
    k.block((s(a) + s(b)) / 2 - 0.16, 14.75, WALL, (s(a) + s(b)) / 2 + 0.16, 15.3, WALL + 0.06, C.stone); // schildje
  }
  k.mat('schrijnwerk');
  for (const c of [3.95, 6.25]) k.pane(s(c), 12.35, 13.7, 1.2, { colour: C.frame, glass: C.glass, cols: 2, transom: 13.1, top: { cols: 2 }, frame: 0.06 });
  k.mat('natuursteen'); schijf(k, s(W / 2), 16.05, WALL + 0.02, 0.14, 'b2946e', 0.025, 10);
  k.mat('ijzer');
  for (const c of [4.1, 6.1]) k.block(s(c) - 0.12, 16.9, WALL, s(c) + 0.12, 18.0, WALL + 0.03, '2a2018');
  // opschrift: geen (alleen gezien: geen naambord; OSM Van Swinderen Huys, conferentiecentrum)
  roofBack(L, R, 13.4, 19.0, 6.0, '44484d', { uit: 0.1 });
}

// ── Oude Boteringestraat 17 (BAG 0014100010934594; The Dog's Bollocks, voormalig agentschap Nederlandsche Bank 1892,
//    A. Salm, rijksmonument 486040, neo-barok): vier traveeën witgeschilderd natuursteen/stuc met rode en gele baksteen
//    vlakken; begane grond met bovenin gesloten boogramen en links een rondboog-ingang (trap en hardstenen balustrade
//    met bollen), eerste verdieping met gekoppelde vensters en pilasters, kroonlijst, daarboven twee Hollandse
//    renaissance-topgevels (rood met witte banden, ronde boogtop). Gezien: Commons 28215764 (schuin, met vier gevel-
//    hoeken gerectificeerd; breedte 11,0 m = BAG), Mapillary 2020-06-24 (close-up), 2018-09-04. ──
const g17 = gevel('0014100010934594', [-128.3, -0.1], [-122.3, 9.1]);
{
  k.node('ob17-voor');
  const W = g17.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'efeadf', whiteD: 'd9d4c6', red: 'a24630', yel: 'b88d4f', plinthR: '7a3a2d', stone: '8e8c86', glass: '1f2528', door: '3d1f1a', slate: '474c52', gold: 'e2c46a', iron: '1a1a1c' };
  const BASE = 1.7, WAIST = 6.1, CORN = 10.75;
  const DOOR = [0.85, 2.3], WGF = [4.1, 6.8, 9.5], WF1 = [1.7, 4.1, 6.8, 9.5];
  const holes = [archHole(s(DOOR[0]), 1.5, s(DOOR[1]), 4.2, 0.75), ...WGF.map((c) => archHole(s(c) - 0.83, 1.95, s(c) + 0.83, 4.3, 0.8)),
    ...WF1.map((c) => rect(s(c) - 0.8, 6.65, s(c) + 0.8, 9.65))];
  k.mat('pleister').slab(rect(L, BASE, R, CORN), 0, WALL, C.white, { holes });
  // plint: hardsteen onder, rode baksteen erboven
  k.mat('natuursteen').block(L - 0.05, 0, 0, R + 0.05, 0.95, WALL + 0.14, C.stone);
  k.mat('baksteen').block(L - 0.02, 0.95, 0, R + 0.02, BASE, WALL + 0.08, C.plinthR);
  // begane grond: rondboogramen met vensterpost, ingangsdeur
  k.mat('schrijnwerk');
  for (const c of WGF) {
    k.pane(s(c), 1.95, 4.3, 1.66, { colour: C.white, glass: C.glass, cols: 2, rows: 2, transom: 3.5, top: { cols: 2 }, frame: 0.08, arched: 0.8 });
    k.mat('pleister').arch(s(c), 4.3, 2.1, 0.85, 0.3, WALL, WALL + 0.08, C.white);
    k.block(s(c) - 1.05, 1.85, 0, s(c) + 1.05, 1.95, WALL + 0.1, C.whiteD);
    k.mat('schrijnwerk');
  }
  k.pane(s((DOOR[0] + DOOR[1]) / 2), 1.5, 4.2, DOOR[1] - DOOR[0], { z: WALL - 0.05, colour: C.door, glass: '241410', panel: 3.3, panelColour: C.door, transom: 3.6, top: { cols: 2 }, frame: 0.08, arched: 0.75 });
  k.mat('pleister').arch(s((DOOR[0] + DOOR[1]) / 2), 4.2, 1.9, 0.78, 0.3, WALL, WALL + 0.08, C.white);
  // pilasters (begane grond en eerste verdieping), waistlijst
  k.mat('pleister');
  for (const x of [0.15, 2.75, 5.45, 8.15, 10.85]) k.block(s(x) - 0.2, BASE, 0, s(x) + 0.2, WAIST, WALL + 0.12, C.white);
  for (const x of [0.5, 2.9, 5.45, 8.15, 10.6]) {
    k.block(s(x) - 0.22, 6.5, 0, s(x) + 0.22, 10.5, WALL + 0.16, C.white);
    k.block(s(x) - 0.28, 10.3, 0, s(x) + 0.28, 10.55, WALL + 0.2, C.whiteD);
    k.block(s(x) - 0.28, 8.5, 0, s(x) + 0.28, 8.68, WALL + 0.2, C.whiteD);
  }
  k.ledge(L - 0.05, R + 0.05, WAIST, prof([[0.08, 0.1], [0.2, 0.12], [0.3, 0.14]]), C.white, { ends: true });
  // eerste verdieping: raamomlijsting en vensters met glasbouwsteen-achtig bovenlicht
  for (const c of WF1) {
    k.mat('schrijnwerk').pane(s(c), 6.65, 9.65, 1.6, { colour: C.white, glass: '4f6a5a', cols: 2, transom: 8.5, top: { cols: 4, rows: 2 }, frame: 0.09 });
    k.mat('pleister').block(s(c) - 0.88, 6.52, 0, s(c) + 0.88, 6.65, WALL + 0.1, C.whiteD);
    k.block(s(c) - 0.88, 9.65, 0, s(c) + 0.88, 9.9, WALL + 0.1, C.whiteD);
  }
  // fries met bakstenen vlakken en witte cartouches
  for (const [a, b] of [[0.75, 2.65], [3.15, 5.2], [5.7, 7.9], [8.4, 10.35]]) {
    k.mat('baksteen').block(s(a), 9.95, 0, s(b), 10.35, WALL + 0.04, C.yel);
    k.mat('pleister').block((s(a) + s(b)) / 2 - 0.45, 10.0, 0, (s(a) + s(b)) / 2 + 0.45, 10.32, WALL + 0.07, C.white);
  }
  k.mat('baksteen');
  for (const [a, b] of [[0.75, 2.65], [3.15, 5.2], [5.7, 7.9], [8.4, 10.35]]) k.block(s(a), 5.4, 0, s(b), 5.95, WALL + 0.02, '7a3a2d');
  k.mat('pleister').ledge(L - 0.1, R + 0.1, CORN, prof([[0.12, 0.1], [0.28, 0.14], [0.42, 0.2]]), C.white, { ends: true });
  // twee topgevels (Hollandse renaissance): witte rand, rood veld met witte banden, ronde top met schelp
  for (const [x0, x1, top, wx, wy0, wy1] of [[0.9, 5.0, 14.0, 2.95, 11.7, 13.0], [5.95, 10.3, 14.9, 8.12, 11.8, 13.6]]) {
    const o = gableOutline('klok', { x0: s(x0), x1: s(x1), y0: CORN, top, neck: 2.2, waist: 1.3 });
    k.mat('pleister').slab(o, 0, WALL, C.white, { holes: [rect(s(wx) - 0.65, wy0, s(wx) + 0.65, wy1)] });
    const o2 = gableOutline('klok', { x0: s(x0) + 0.28, x1: s(x1) - 0.28, y0: CORN + 0.2, top: top - 0.4, neck: 1.6, waist: 1.1 });
    k.mat('baksteen').slab(o2, WALL, WALL + 0.03, C.red, { holes: [rect(s(wx) - 0.8, wy0 - 0.12, s(wx) + 0.8, wy1 + 0.12)] });
    k.mat('pleister');
    const cx2 = (s(x0) + s(x1)) / 2;
    k.block(cx2 - 1.3, 12.1, 0, cx2 + 1.3, 12.3, WALL + 0.07, C.white);
    k.block(cx2 - 1.0, top - 1.3, 0, cx2 + 1.0, top - 1.1, WALL + 0.07, C.white);
    schijf(k, cx2, top - 0.75, WALL + 0.04, 0.3, C.white, 0.03, 14);
    k.mat('schrijnwerk').pane(s(wx), wy0, wy1, 1.3, { colour: C.white, glass: '31404a', cols: 2, rows: 3, frame: 0.07 });
    k.mat('pleister').block(s(wx) - 0.95, wy0 - 0.12, 0, s(wx) + 0.95, wy0, WALL + 0.08, C.whiteD);
    k.block(s(wx) - 0.95, wy1, 0, s(wx) + 0.95, wy1 + 0.18, WALL + 0.08, C.whiteD);
    k.turned(cx2, top - 0.1, WALL * 0.5, [[0, 0.1], [0.15, 0.12], [0.3, 0.05], [0.5, 0.0]], C.white, { n: 6 });
  }
  roofBack(L + 0.3, R - 0.3, CORN + 0.3, 15.4, 6.0, C.slate, { uit: 0.1 });
  // hardstenen balustrade met bollen vóór de gevel en trap links naar de ingang
  k.mat('natuursteen');
  k.block(s(2.6), 0, WALL + 0.9, R + 0.1, 0.7, WALL + 1.3, C.stone);
  k.block(s(2.55), 0.7, WALL + 0.85, R + 0.15, 0.82, WALL + 1.35, '7c7a74');
  for (const x of [2.6, 5.0, 7.4, 9.8, 11.0]) {
    k.block(s(x) - 0.2, 0, WALL + 0.85, s(x) + 0.2, 1.05, WALL + 1.35, '8a8882');
    k.turned(s(x), 1.05, WALL + 1.1, [[0, 0.1], [0.05, 0.22], [0.26, 0.22], [0.3, 0.08]], '8a8882', { n: 8 });
  }
  for (let j = 0; j < 4; j++) k.block(s(0.4), 0, WALL + j * 0.22, s(2.5), 1.4 - j * 0.34, WALL + (j + 1) * 0.22, '858480');
  k.mat('ijzer');
  fence(s(2.7), R, 0.82, 1.4, WALL + 1.12, C.iron, { gap: 0.28, w: 0.02 });
  // uithangbord (rond, met de bul), Heineken-plaatje en bord met de naam; ramen met rond logo
  schijfUithangBul();
  k.mat('neon');
  merkBord(k, "The Dog's Bollocks", { x: s(6.8), y: 1.38, z: WALL + 0.0, w: 1.8, h: 0.3, bord: true, bg: '1d1d1f', fg: 'efe4c6', font: 'alfaslab', depth: 0.015, bordDiepte: 0.03 });
  merkBord(k, "The Dog's Bollocks", { x: s(9.5), y: 1.38, z: WALL + 0.0, w: 1.8, h: 0.3, bord: true, bg: '1d1d1f', fg: 'efe4c6', font: 'alfaslab', depth: 0.015, bordDiepte: 0.03 });
  function schijfUithangBul() {
    k.mat('schrijnwerk').block(s(0.78) - 0.03, 4.6, WALL, s(0.78) + 0.03, 4.66, WALL + 0.62, C.iron);
    k.block(s(0.78) - 0.03, 4.62, WALL + 0.55, s(0.78) + 0.03, 5.5, WALL + 0.58, C.iron);
    k.mat('neon');
    k.at({ x: s(0.78), y: 4.2, z: WALL + 0.62 }, () => {
      schijf(k, 0, 0, 0, 0.36, '2a1d14', 0.07, 18);
      schijf(k, 0, 0, 0.07, 0.31, 'efe0b8', 0.015, 18);
      ovaal(k, 0, 0.0, 0.085, 0.2, 0.15, 'c5702a', 0.015, 14);
      schijf(k, 0.14, 0.08, 0.1, 0.07, 'c5702a', 0.012, 8);
    });
    k.mat('neon');
    k.at({ x: s(0.78), y: 3.55, z: WALL + 0.62 }, () => { k.mat('schrijnwerk').block(-0.3, -0.12, 0, 0.3, 0.12, 0.05, '1f6b34'); k.mat('neon'); letters(k, 'Heineken', 0, 0, 0.055, 0.5, 0.12, { font: 'archivoBlack', colour: 'f2f0e8', depth: 0.01 }); });
  }
}

// ── Oude Boteringestraat 17, zuidgevel (5,3 m): baksteen met een driehoekige topgevel, erker met drie ramen op de begane
//    grond, afgerond hoekje; gezien op Commons 28215764 (rechts) en Mapillary 2020-06-24. De ramen op de verdieping en
//    de lage buurmuur ernaast zijn geschat. ──
const g17z = gevel('0014100010934594', [-122.3, 9.1], [-117.6, 6.7]);
{
  k.node('ob17z-voor');
  const W = g17z.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '62382b', brickD: '532f24', white: 'efeadf', glass: '1f2528', slate: '474c52', stone: '8e8c86', plinthR: '7a3a2d' };
  const holes = [rect(s(1.2), 7.0, s(2.2), 9.2), rect(s(3.2), 7.0, s(4.2), 9.2), rect(s(1.0), 1.95, s(4.3), 4.6)];
  const outline = [[L, 0], [R, 0], [R, 11.0], [s(W / 2), 15.2], [L, 11.0]];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L - 0.05, 0, 0, R + 0.05, 0.95, WALL + 0.14, C.stone);
  k.mat('baksteen').block(L - 0.02, 0.95, 0, R + 0.02, 1.7, WALL + 0.08, C.plinthR);
  k.mat('schrijnwerk');
  k.pane(s(2.65), 1.95, 4.6, 3.3, { z: WALL + 0.1, colour: C.white, glass: C.glass, cols: 3, rows: 2, transom: 3.6, top: { cols: 3 }, frame: 0.08 });
  k.mat('pleister').block(s(0.9), 4.6, 0, s(4.4), 4.85, WALL + 0.3, C.white);
  for (const c of [1.7, 3.7]) {
    k.mat('schrijnwerk').pane(s(c), 7.0, 9.2, 1.0, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
    k.mat('pleister').block(s(c) - 0.58, 6.9, 0, s(c) + 0.58, 7.0, WALL + 0.08, C.white);
  }
  k.mat('pleister').ledge(L - 0.08, R + 0.08, 11.0, prof([[0.1, 0.08], [0.25, 0.12]]), C.white, { ends: true });
  k.mat('dak');
  k.ledgeAlong(L, 11.0, s(W / 2), 15.2, prof([[0.1, 0.06], [0.2, 0.1]]), C.slate);
  k.ledgeAlong(R, 11.0, s(W / 2), 15.2, prof([[0.1, 0.06], [0.2, 0.1]]), C.slate);
  k.mat('baksteen').block(s(W / 2) - 0.3, 14.6, -0.2, s(W / 2) + 0.3, 16.0, WALL + 0.3, C.brickD);
  k.mat('ijzer').rod([s(0.3), 0.6, WALL + 0.12], [s(0.3), 11.0, WALL + 0.12], 0.05, '2f3236', { n: 6 });
}

// ── Oude Boteringestraat 14 (BAG 0014100010955910; OSM Semsom, restaurant; eerder een zaak met 'CHO' op de gevel):
//    wit geschilderde begane grond met donkere plint, linksvoor een deur met rondboogje en twee grote etalageramen;
//    daarboven drie verdiepingen donkere baksteen met witte vensteromlijstingen en een witte kroonlijst met blokjes.
//    Gezien: Mapillary 2020-05-23 en 2020-06-22 (schuin, vanaf de noord- en zuidkant), 2018-09-04; deurplaatsing en
//    raamindeling grotendeels geschat. Opschrift 'semsom' verticaal in teal (Mapillary 2020-06-08). ──
const g14 = gevel('0014100010955910', [-117.3, 44.9], [-120.3, 39.7]);
{
  k.node('ob14-voor');
  const W = g14.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'ece9e0', whiteD: 'd8d4c8', brick: '4c3028', brickD: '402822', glass: '8a8f95', plinth: '2c2e31', door: 'e8e5da', slate: '4a4e53', teal: '1c5b61' };
  const CORN = 14.3;
  const holes = [archHole(s(0.4), 0.45, s(1.35), 2.7, 0.4), rect(s(1.8), 0.6, s(3.35), 3.5), rect(s(3.8), 0.6, s(5.55), 3.5)];
  k.mat('pleister').slab(rect(L, 0, R, 4.5), 0, WALL, C.white, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.05, C.plinth);
  k.mat('schrijnwerk');
  k.pane(s(0.875), 0.45, 3.1, 0.95, { z: WALL - 0.05, colour: C.door, glass: '2a2c2f', panel: 2.2, panelColour: C.door, arched: 0.4, frame: 0.06 });
  k.pane(s(2.575), 0.6, 3.5, 1.55, { colour: C.white, glass: '5a5e66', cols: 2, transom: 2.6, top: { cols: 2 }, frame: 0.08 });
  k.pane(s(4.675), 0.6, 3.5, 1.75, { colour: C.white, glass: '5a5e66', cols: 3, transom: 2.6, top: { cols: 3 }, frame: 0.08 });
  k.mat('pleister');
  for (const [a, b] of [[0.0, 0.2], [1.5, 1.65], [3.45, 3.7], [5.6, 6.0]]) k.block(s(a), 0.45, 0, s(b), 4.3, WALL + 0.07, C.whiteD);
  k.ledge(L - 0.08, R + 0.08, 4.4, prof([[0.1, 0.08], [0.22, 0.14], [0.34, 0.12]]), C.white, { ends: true });
  // drie verdiepingen baksteen met twee vensters per laag
  const FL = [[5.4, 7.7], [8.6, 10.9], [11.8, 13.9]], AXC = [1.55, 4.45];
  const holes2 = FL.flatMap(([y0, y1]) => AXC.map((c) => rect(s(c) - 0.65, y0, s(c) + 0.65, y1)));
  k.mat('baksteen').slab(rect(L, 4.5, R, CORN), 0, WALL, C.brick, { holes: holes2 });
  for (const [y0, y1] of FL) for (const c of AXC) {
    k.mat('schrijnwerk').pane(s(c), y0, y1, 1.3, { colour: C.white, glass: '2f3a42', cols: 2, rows: 2, transom: (y0 + y1) / 2 + 0.5, top: { cols: 2 }, frame: 0.08 });
    k.mat('pleister').block(s(c) - 0.8, y0 - 0.12, 0, s(c) + 0.8, y0, WALL + 0.1, C.white);
    k.block(s(c) - 0.78, y0, 0, s(c) - 0.65, y1 + 0.12, WALL + 0.05, C.white);
    k.block(s(c) + 0.65, y0, 0, s(c) + 0.78, y1 + 0.12, WALL + 0.05, C.white);
    k.block(s(c) - 0.78, y1, 0, s(c) + 0.78, y1 + 0.14, WALL + 0.07, C.white);
  }
  // kroonlijst met modillions
  k.mat('pleister');
  k.block(L - 0.05, CORN - 0.15, 0, R + 0.05, CORN + 0.05, WALL + 0.14, C.white);
  for (let i = 0; i < 12; i++) k.block(s(0.2 + i * 0.5) - 0.1, CORN - 0.5, 0, s(0.2 + i * 0.5) + 0.1, CORN - 0.15, WALL + 0.2, C.whiteD);
  k.ledge(L - 0.12, R + 0.12, CORN + 0.05, prof([[0.1, 0.1], [0.28, 0.18], [0.44, 0.22]]), C.white, { ends: true });
  roofBack(L, R, CORN + 0.5, 17.8, 6.0, C.slate, { uit: 0.35 });
  // opschrift: 'semsom' verticaal rechts naast de etalage, met klein embleem erboven (teal)
  k.mat('neon');
  k.at({ x: s(5.78), y: 3.35, z: WALL + 0.08, roll: -Math.PI / 2 }, () => letters(k, 'semsom', 0, 0, 0, 1.5, 0.3, { font: 'archivo', colour: C.teal, depth: 0.015 }));
  schijf(k, s(5.78), 3.85, WALL + 0.08, 0.12, C.teal, 0.015, 12);
}

// ── Oude Boteringestraat 11 (BAG 0014100010906514; OSM Essenza Home, interieur; 2013 KLEUR KLEUR): vier lagen donker-
//    rode baksteen uit 1954 met twee boven elkaar uitkragende, wit omlijste erkers (glas) en een balkon met hekwerk op de
//    bovenste erker, winkelpui met brede grijze natuursteen-/betonband en zwart omlijste etalage. Gezien: Commons
//    51190604 (2016, schuin), Mapillary 2020-06-08/23 (schuin); erkerbreedte en positie geschat. ──
const g11 = gevel('0014100010906514', [-112.1, 26.5], [-108.3, 34.2]);
{
  k.node('ob11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5c342b', brickD: '4c2a22', white: 'f0eee8', glass: '6f8189', fascia: 'a2a09a', blk: '1c1c1e', iron: '1d1f22' };
  const BAY = [1.0, 4.4], TOP = 11.4;
  k.mat('baksteen').slab(rect(L, 4.3, R, TOP), 0, WALL, C.brick, { holes: [rect(s(BAY[0]), 5.0, s(BAY[1]), 7.2), rect(s(BAY[0]), 8.0, s(BAY[1]), 10.2)] });
  // winkelpui: zwarte kozijnen, grijze band met naam
  k.mat('natuursteen').block(L, 3.45, 0, R, 4.3, WALL + 0.1, C.fascia);
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.25, WALL + 0.06, C.blk);
  shopGlass(s(0.35), s(W - 0.35), 0.25, 3.45, C.blk, { cols: 3, transom: 2.7, frame: 0.09 });
  k.mat('natuursteen').block(L, 0, 0, s(0.35), 3.45, WALL + 0.1, '7a7872');
  k.block(s(W - 0.35), 0, 0, R, 3.45, WALL + 0.1, '7a7872');
  k.mat('neon');
  merkBord(k, 'Essenza Home', { x: s(4.3), y: 3.62, z: WALL + 0.1, w: 3.6, h: 0.46, bord: false, fg: '34312d', font: 'archivo', depth: 0.02 });
  // twee erkers boven elkaar met wit kader en balkonhek
  for (const [y0, y1] of [[5.0, 7.2], [8.0, 10.2]]) {
    const x0 = s(BAY[0]), x1 = s(BAY[1]), D = 0.55;
    k.mat('schrijnwerk');
    k.block(x0 - 0.1, y0 - 0.25, 0, x1 + 0.1, y0, WALL + D, C.white);
    k.block(x0 - 0.1, y1, 0, x1 + 0.1, y1 + 0.2, WALL + D, C.white);
    k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z: WALL + D - 0.05, colour: C.white, glass: C.glass, cols: 3, frame: 0.09 });
    for (const [xs, dir] of [[x0, 1], [x1, -1]]) {
      k.block(xs - 0.05, y0, WALL, xs + 0.05, y1, WALL + D, C.white);
      k.add([[xs, y0, WALL + D - 0.05], [xs, y1, WALL + D - 0.05], [xs, y1, WALL], [xs, y0, WALL]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.glass);
    }
  }
  k.mat('ijzer');
  fence(s(BAY[0]) - 0.1, s(BAY[1]) + 0.1, 10.4, 11.4, WALL + 0.5, C.iron, { gap: 0.2, w: 0.02 });
  k.mat('natuursteen').block(L - 0.04, TOP - 0.1, 0, R + 0.04, TOP + 0.1, WALL + 0.18, '8f8d86');
}

save('oude-boteringestraat-2', k, [
  { knoop: 'ob17-voor', bag: '0014100010934594', gevel: g17 },
  { knoop: 'ob17z-voor', bag: '0014100010934594', gevel: g17z },
  { knoop: 'ob19-voor', bag: '0014100010941656', gevel: g19 },
  { knoop: 'ob21-voor', bag: '0014100010913443', gevel: g21 },
  { knoop: 'ob23-voor', bag: '0014100010938868', gevel: g23 },
  { knoop: 'ob14-voor', bag: '0014100010955910', gevel: g14 },
  { knoop: 'ob11-voor', bag: '0014100010906514', gevel: g11 },
], { bron: 'docs/panden/oude-boteringestraat-2.md', append: true });
for (const [n, g] of Object.entries({ g17, g17z, g19, g21, g23, g14, g11 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
