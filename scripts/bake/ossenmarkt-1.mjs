// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Ossenmarkt, plak 1: de noordwand (Ossenmarkt 4-4a het Sichtermanhuis, 5 Pro Facto met renaissancegevel, 6 met fronton)
// en de oostwand (7 en 8). Bakken: node scripts/bake/ossenmarkt-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/ossenmarkt-1.md.
// Assen per knoop: x rechts gezien vanaf het plein (0 = midden van de BAG-gevel), y omhoog (0 = drempel), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep); inL/inR = hoeveel de nok korter is (schildak). */
const roofBack = (x0, x1, y0, y1, diep, col, { inL = 0, inR = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inR, y1, -diep], [x0 + inL, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Contour met rondboog erop (rechthoek + boog): y1 = aanzet, rise = pijl. */
const archContour = (x, y0, y1, w, rise, n = 10) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], ...k.roundTop(x, y1, w, { n, rise }).slice(1, -1).reverse(), [x - w / 2, y1]];
/** Vlak veld met een kleine opstaande rand rond een gat (omlijsting): buiten = rechthoek, gat = contour. */
const surround = (x, y0, y1, w, bw, col, z1 = WALL + 0.05, mat = 'natuursteen') =>
  k.mat(mat).slab(rect(x - w / 2 - bw, y0 - bw, x + w / 2 + bw, y1 + bw), WALL, z1, col, { holes: [rect(x - w / 2, y0, x + w / 2, y1)] });
/** Schoorsteen met kap. */
const chimney = (x, y0, y1, col, cap = '8a8680') => {
  k.mat('baksteen').block(x - 0.38, y0, -0.4, x + 0.38, y1, 0.3, col);
  k.mat('natuursteen').block(x - 0.5, y1, -0.52, x + 0.5, y1 + 0.18, 0.42, cap);
};

// ── Ossenmarkt 5 (BAG 0014100010953479, Pro Facto, rijksmonument 18611, 1624): renaissancegevel van 15,2 m, zeven assen in
//    rode baksteen met crème speklagen, crème omlijstingen met schelpvelden, portaal (1723) met waaier, kroonlijst met
//    fries en een trapgevel met voluten, leeuw en zwarte muurankers. Maten: Commons 'Groningen - Ossenmarkt 5.jpg' (Hardscarf
//    2018, frontaal, 87,8 px/m op de BAG-breedte, drempel op de onderkant van de deur). Dak/schoorstenen geschat. ──
const g5 = gevel('0014100010953479', [-265.6, -314], [-252.8, -322.1]);
{
  k.node('o5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '7a3829', band: 'cbbd98', cream: 'd6caa8', shell: 'cbbf9c', roof: '3b3d47', glass: '5f6772', frame: '33261f', door: '3c424b', iron: '1b1b1d', stone: 'c9bea2' };
  const AX = [-6.15, -4.1, -2.05, 0, 2.05, 4.1, 6.15];
  const LOW = [0.95, 3.9], UP = [5.1, 7.85], WW = 1.16, PORT = 0.94;
  const lowAx = [AX[0], AX[1], AX[2], AX[5], AX[6]];
  const holes = [
    ...lowAx.map((x) => rect(x - WW / 2, LOW[0], x + WW / 2, LOW[1])),
    ...AX.map((x) => rect(x - WW / 2, UP[0], x + WW / 2, UP[1])),
    archContour(PORT, 0, 2.6, 1.66, 0.95),
    rect(-0.62, 1.0, -0.38, 3.7), rect(2.38, 1.0, 2.62, 3.7),
  ];
  k.mat('baksteen').slab(rect(L, -0.4, R, 8.75), 0, WALL, C.brick, { holes });
  // crème speklagen in de penanten (tussen de omlijstingen) en brede banden onder de kroonlijst
  const piers = [L, ...AX.map((x, i) => (i < AX.length - 1 ? (x + AX[i + 1]) / 2 : null)).filter((v) => v != null), R];
  k.mat('natuursteen');
  for (let i = 0; i < piers.length - 1; i++) {
    const a = i === 0 ? L : AX[i - 1] + 0.78, b = i === piers.length - 2 ? R : AX[i] - 0.78;
    if (b - a < 0.12) continue;
    for (let y = 0.35; y < 8.4; y += 0.62) k.block(a, y, 0, b, y + 0.08, WALL + 0.025, C.band);
  }
  // omlijstingen (crème pilasters), dorpels en schelpvelden
  for (const [rows, ax] of [[LOW, lowAx], [UP, AX]]) {
    for (const x of ax) {
      surround(x, rows[0], rows[1], WW, 0.2, C.cream, WALL + 0.06);
      k.mat('natuursteen').block(x - WW / 2 - 0.24, rows[0] - 0.1, 0, x + WW / 2 + 0.24, rows[0], WALL + 0.12, C.stone);
      k.slab([...k.roundTop(x, rows[1] + 0.2, WW + 0.4, { n: 10, rise: 0.62 })], WALL, WALL + 0.08, C.cream);
      k.slab([...k.roundTop(x, rows[1] + 0.26, WW - 0.1, { n: 8, rise: 0.46 })], WALL + 0.08, WALL + 0.11, C.shell);
      k.mat('schrijnwerk');
      k.pane(x, rows[0], rows[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: rows[1] - 0.75, top: { cols: 2, rows: 1 }, frame: 0.07, z: 0.02 });
      k.mat('ijzer').block(x - 0.07, rows[1] + 0.82, WALL, x + 0.07, rows[1] + 1.02, WALL + 0.07, C.iron);
    }
  }
  // portaal: pilasters, hoofdgestel met beeldhouwwerk, deur met waaier
  k.mat('natuursteen');
  k.block(-0.85, 0, 0, -0.1, 4.15, WALL + 0.2, C.cream);
  k.block(1.95, 0, 0, 2.75, 4.15, WALL + 0.2, C.cream);
  k.block(-0.95, 4.15, 0, 2.85, 5.15, WALL + 0.34, C.cream);
  k.block(-0.7, 5.15, 0, 2.6, 5.4, WALL + 0.2, C.shell);
  k.turned(PORT, 5.4, WALL + 0.1, [[0, 0.22], [0.25, 0.16], [0.5, 0.12], [0.7, 0.1], [0.9, 0.0]], C.cream);
  k.mat('schrijnwerk');
  k.block(PORT - 0.76, 0, WALL - 0.04, PORT + 0.76, 2.6, WALL + 0.05, C.door);
  for (const [a, b] of [[-0.74, -0.1], [0.1, 0.74]]) k.block(PORT + a, 0.25, WALL + 0.05, PORT + b, 1.2, WALL + 0.08, '2f343c');
  for (const [a, b] of [[-0.74, -0.1], [0.1, 0.74]]) k.block(PORT + a, 1.4, WALL + 0.05, PORT + b, 2.45, WALL + 0.08, '2f343c');
  k.mat('glas').slab(k.roundTop(PORT, 2.6, 1.56, { n: 10, rise: 0.86 }), WALL - 0.03, WALL - 0.02, '55606b');
  k.mat('natuursteen');
  for (let i = 0; i < 6; i++) { const a = Math.PI * (0.1 + 0.16 * i); k.rod([PORT, 2.62, WALL + 0.03], [PORT + Math.cos(a) * 0.78, 2.62 + Math.sin(a) * 0.86, WALL + 0.03], 0.018, C.cream, { n: 4, caps: false }); }
  // kroonlijst: fries met tandlijst, sterk uitkragende lijst
  k.mat('natuursteen');
  k.block(L, 8.7, 0, R, 9.82, WALL + 0.12, C.cream);
  k.block(L + 0.1, 8.55, 0, R - 0.1, 8.7, WALL + 0.2, C.shell);
  k.ledge(L - 0.25, R + 0.25, 9.8, prof([[0.1, 0.1], [0.4, 0.14], [0.55, 0.12]]), C.cream);
  // trapgevel met voluten, kuif, beeld en pinakels
  const gx = 3.05;
  k.mat('baksteen').slab([[-gx, 9.8], [gx, 9.8], [gx, 10.7], [2.45, 11.3], [1.75, 11.65], [1.75, 12.05], [-1.75, 12.05], [-1.75, 11.65], [-2.45, 11.3], [-gx, 10.7]], 0, WALL,
    C.brick, { holes: [rect(-1.98, 9.9, -1.36, 11.2), rect(-0.55, 9.9, 0.55, 11.3), rect(1.36, 9.9, 1.98, 11.2)] });
  for (const x of [-1.67, 0, 1.67]) {
    const w = x === 0 ? 1.1 : 0.62, h = x === 0 ? 1.4 : 1.3;
    k.mat('schrijnwerk').pane(x, 9.9, 9.9 + h, w, { colour: C.frame, glass: C.glass, cols: x === 0 ? 2 : 1, rows: 3, frame: 0.06, z: 0.02 });
    surround(x, 9.9, 9.9 + h, w, 0.14, C.cream, WALL + 0.05);
  }
  k.mat('natuursteen');
  k.mirror(0, () => {
    k.slab([[3.25, 9.8], [2.45, 9.8], [2.45, 11.1], [1.85, 11.55], [1.85, 12.3], [2.3, 12.2], [3.0, 11.5], [3.25, 10.6]], 0, WALL + 0.1, C.cream);
    k.rod([2.1, 12.0, WALL + 0.1], [2.1, 13.5, WALL + 0.1], 0.07, C.cream, { n: 6 });
    k.rod([2.1, 13.5, WALL + 0.1], [2.1, 13.75, WALL + 0.1], 0.02, C.cream, { n: 4 });
  });
  k.slab([[-2.15, 12.0], [2.15, 12.0], [2.1, 12.3], [1.55, 12.6], [1.35, 13.15], [0.55, 13.4], [0.4, 13.9], [-0.4, 13.9], [-0.55, 13.4], [-1.35, 13.15], [-1.55, 12.6], [-2.1, 12.3]], 0, WALL + 0.14, C.cream);
  k.slab([[-0.65, 12.4], [0.65, 12.4], [0.7, 13.0], [0, 13.25], [-0.7, 13.0]], WALL + 0.14, WALL + 0.17, C.shell);
  k.rod([0, 13.9, WALL + 0.07], [0, 15.4, WALL + 0.07], 0.16, C.stone, { n: 8 });
  k.turned(0, 15.4, WALL + 0.07, [[0, 0.2], [0.25, 0.17], [0.4, 0.0]], C.stone);
  // dak (kap evenwijdig aan de straat) en schoorstenen
  roofBack(L + 0.15, R - 0.15, 9.8, 13.7, 5.5, C.roof, { uit: 0.5 });
  chimney(-6.6, 9.6, 15.0, '7c382a');
  chimney(6.8, 9.6, 15.0, '7c382a');
  // zwarte muurankers tussen de omlijstingen, naamplaatje Pro Facto
  k.mat('ijzer');
  for (const row of [[7.9, 8.4], [3.97, 4.5]]) for (const x of [-7.1, -5.1, -3.05, -1.0, 1.05, 3.1, 5.1, 7.1]) k.block(x - 0.1, row[0] + 0.05, WALL, x + 0.1, row[0] + 0.45, WALL + 0.07, C.iron);
  k.mat('schrijnwerk').block(3.1, 1.95, WALL, 3.85, 2.55, WALL + 0.04, '6a4a32');
  k.mat('neon');
  letters(k, 'Pro Facto', 3.48, 2.25, WALL + 0.04, 0.62, 0.14, { font: 'archivo', colour: 'e8dcc0', depth: 0.01 });
  k.mat('natuursteen').block(L, -0.4, 0, R, 0.0, WALL + 0.08, '8e8878');
}

// ── Ossenmarkt 6, 6a (BAG 0014100010930490, rijksmonument 18613, 1613 verbouwd): classicistische gevel van 5 assen in
//    donkerrode baksteen met crème omlijstingen, strekken boven de ramen, portaal met rondboog en waaier, kroonlijst met
//    tandlijst en driehoekig fronton (halfrond zoldervenster). Maten: Commons 'Ossenmarkt 6 - 18613.jpg' (ZanderZ 2010, frontaal,
//    84,9 px/m op de BAG-breedte, drempel op de onderkant van de deur; assen gelijkmatig herverdeeld). Zijgevels en dak geschat. ──
const g6 = gevel('0014100010930490', [-251.9, -322.7], [-239.1, -330.9]);
{
  k.node('o6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '632d27', brickL: '823c30', cream: 'e8dfb4', white: 'f0eee6', slate: 'c8c9c2', roof: '45464e', glass: '8f969c', frame: '1d2327', door: '1b2422', iron: '1b1b1d' };
  const AX = [-5.3, -2.65, 0, 2.65, 5.3], LOWAX = [-5.3, -2.65, 2.65, 5.3], WW = 1.22;
  const LOW = [0.78, 3.45], UP = [4.75, 7.5];
  const holes = [...LOWAX.map((x) => rect(x - WW / 2, LOW[0], x + WW / 2, LOW[1])), ...AX.map((x) => rect(x - WW / 2, UP[0], x + WW / 2, UP[1])), archContour(0, 0, 2.95, 1.1, 0.56)];
  k.mat('baksteen').slab(rect(L, -0.4, R, 7.2), 0, WALL, C.brick, { holes });
  for (const [rows, ax] of [[LOW, LOWAX], [UP, AX]]) {
    for (const x of ax) {
      surround(x, rows[0], rows[1], WW, 0.1, C.cream, WALL + 0.05, 'pleister');
      k.mat('natuursteen').block(x - WW / 2 - 0.16, rows[0] - 0.1, 0, x + WW / 2 + 0.16, rows[0], WALL + 0.1, C.slate);
      k.mat('baksteen').arch(x, rows[1] + 0.1, WW + 0.5, 0.14, 0.26, WALL, WALL + 0.025, C.brickL);
      k.mat('schrijnwerk').pane(x, rows[0], rows[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.065, z: 0.02 });
    }
  }
  // portaal: wit omlijste rondboogdeur met waaier, hoofdgestel
  k.mat('pleister');
  k.block(-0.95, 0, 0, -0.55, 3.5, WALL + 0.13, C.white);
  k.block(0.55, 0, 0, 0.95, 3.5, WALL + 0.13, C.white);
  k.slab([...k.roundTop(0, 2.95, 2.1, { n: 10, rise: 1.0 })], WALL, WALL + 0.07, C.cream);
  k.block(-1.2, 3.65, 0, 1.2, 4.05, WALL + 0.3, C.white);
  k.mat('schrijnwerk').block(-0.52, 0, WALL - 0.05, 0.52, 2.7, WALL + 0.04, C.door);
  k.block(-0.4, 0.3, WALL + 0.04, -0.06, 2.35, WALL + 0.07, '131b1a');
  k.block(0.06, 0.3, WALL + 0.04, 0.4, 2.35, WALL + 0.07, '131b1a');
  k.mat('glas').slab(k.roundTop(0, 2.7, 1.0, { n: 10, rise: 0.5 }), WALL - 0.04, WALL - 0.03, '3a444c');
  // kroonlijst: wit hoofdgestel, crème fries, tandlijst en fronton
  k.mat('pleister');
  k.block(L - 0.1, 7.2, 0, R + 0.1, 7.78, WALL + 0.14, C.white);
  k.block(L, 7.78, 0, R, 8.38, WALL + 0.06, C.cream);
  k.ledge(L - 0.2, R + 0.2, 8.38, prof([[0.14, 0.1], [0.2, 0.09], [0.5, 0.14], [0.58, 0.14]]), C.white);
  const fx = 3.7;
  k.slab([[-fx, 8.9], [fx, 8.9], [0, 10.85]], 0, WALL + 0.04, C.cream);
  k.ledgeAlong(-fx - 0.15, 8.9, 0, 10.95, prof([[0.12, 0.1], [0.28, 0.1]]), C.white);
  k.ledgeAlong(0, 10.95, fx + 0.15, 8.9, prof([[0.12, 0.1], [0.28, 0.1]]), C.white);
  k.mat('schrijnwerk').slab(k.roundTop(0, 9.1, 1.1, { n: 8, rise: 0.55 }), WALL + 0.04, WALL + 0.06, '33383e');
  roofBack(L + 0.1, R - 0.1, 8.9, 12.3, 5.2, C.roof, { uit: 0.55 });
  chimney(-6.1, 11.0, 12.8, '713328');
  chimney(-4.95, 11.4, 12.9, '713328');
  chimney(6.05, 9.5, 14.0, '713328');
  // ijzeren hekwerk en plint
  k.mat('natuursteen').block(L, -0.4, 0, R, 0.0, WALL + 0.08, '8a8478');
}

// ── Ossenmarkt 7 (BAG 0014100010928166, Bout Advocaten, 1865): hoekhuis op de Marktstraat, drie lagen onder een schildDak, zes
//    assen. Begane grond gepleisterd (okergeel), dan een blauwgrijze waterlijst, twee verdiepingen baksteen met okergele
//    omlijstingen met "oren", kroonlijst en leien schilddak. Maten: Commons 1900-1910 (Kramer, GN GRA 3399, zichtbare lagen en
//    assen) en Commons-panorama Wutsje 2011-11-20 (kleuren, hoogte); hoogtes geschat (± 0,3 m). ──
const g7 = gevel('0014100010928166', [-231.8, -321], [-223.9, -308]);
{
  k.node('o7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2;
  const C = { stucco: 'd8bc8a', ochre: 'dcc28f', brick: '773729', band: '58656f', roof: '4e515a', glass: '3b4148', frame: 'e9e1c8', door: '7a2d24', iron: '1b1b1d' };
  const AX = [-5.6, -3.36, -1.12, 1.12, 3.36, 5.6], WW = 1.2;
  const G0 = [0.75, 3.35], F1 = [4.85, 7.55], F2 = [8.55, 10.5];
  const holes = [...AX.filter((x) => x !== -1.12).map((x) => rect(x - WW / 2, G0[0], x + WW / 2, G0[1])), archContour(-1.12, 0, 2.5, 1.3, 0.8),
    ...AX.map((x) => rect(x - 0.56, F1[0], x + 0.56, F1[1])), ...AX.map((x) => rect(x - 0.52, F2[0], x + 0.52, F2[1]))];
  k.mat('baksteen').slab(rect(L, 3.85, R, 10.7), 0, WALL, C.brick, { holes: holes.slice(6) });
  k.mat('pleister').slab(rect(L, -0.4, R, 3.9), 0, WALL + 0.02, C.stucco, { holes: holes.slice(0, 6) });
  k.mat('pleister');
  for (let y = 0.9; y < 3.8; y += 0.7) k.block(L, y, 0, R, y + 0.025, WALL + 0.035, 'bfa273'); // rustieke voegen
  // waterlijst (blauwgrijs) boven de begane grond
  k.block(L - 0.06, 3.8, 0, R + 0.06, 4.35, WALL + 0.12, C.band);
  for (const x of AX) {
    for (const [rows, w] of [[G0, WW], [F1, 1.12], [F2, 1.04]]) {
      if (rows === G0 && x === -1.12) continue;
      surround(x, rows[0], rows[1], w, 0.13, C.ochre, WALL + 0.05, 'pleister');
      if (rows !== G0) k.mat('pleister').block(x - w / 2 - 0.2, rows[0] - 0.09, 0, x + w / 2 + 0.2, rows[0], WALL + 0.1, C.ochre);
      k.mat('schrijnwerk').pane(x, rows[0], rows[1], w, { colour: C.frame, glass: C.glass, cols: 2, rows: rows === G0 ? 3 : 3, frame: 0.06, z: 0.02 });
    }
  }
  // deur met boog
  k.mat('pleister').slab([...k.roundTop(-1.12, 2.5, 1.9, { n: 10, rise: 1.15 })], WALL, WALL + 0.06, C.ochre);
  k.block(-1.12 - 1.1, 0, 0, -1.12 - 0.72, 3.3, WALL + 0.1, C.ochre);
  k.block(-1.12 + 0.72, 0, 0, -1.12 + 1.1, 3.3, WALL + 0.1, C.ochre);
  k.mat('schrijnwerk').block(-1.12 - 0.64, 0, WALL - 0.05, -1.12 + 0.64, 2.5, WALL + 0.04, C.door);
  k.mat('glas').slab(k.roundTop(-1.12, 2.5, 1.2, { n: 10, rise: 0.74 }), WALL - 0.04, WALL - 0.03, '2c3036');
  // kroonlijst en schilddak
  k.mat('pleister');
  k.block(L - 0.2, 10.7, 0, R + 0.2, 11.2, WALL + 0.2, C.ochre);
  k.ledge(L - 0.35, R + 0.35, 11.2, prof([[0.2, 0.12], [0.5, 0.2], [0.78, 0.32]]), C.ochre);
  roofBack(L, R, 11.9, 13.9, 5.0, C.roof, { inL: 5.2, inR: 3.0, uit: 0.78 });
  chimney(-5.0, 12.2, 14.9, '7c382a');
  chimney(1.0, 12.8, 15.2, '7c382a');
  k.mat('natuursteen').block(L, -0.4, 0, R, 0.0, WALL + 0.08, '7d7a72');
}

// ── Ossenmarkt 8 (BAG 0014100010914040, rijksmonument 18614, 1625): laag herenhuis van 11,7 m, twee lagen, vijf assen in rode
//    baksteen met strekken, witte luiken (boven dicht, beneden open), rode paneeldeur en een witte kroonlijst onder een
//    schilddak met twee schoorstenen. Maten: Commons '20110217 Ossenmarkt 8 Groningen NL.jpg' (Wutsje, frontaal,
//    91 px/m op de BAG-breedte, drempel op de onderkant van de deur). Dak geschat. ──
const g8 = gevel('0014100010914040', [-223.2, -306.9], [-217.1, -296.9]);
{
  k.node('o8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '70302a', brickL: '8e4234', white: 'f2f2ee', shutter: 'e4e2d8', roof: '2f3138', glass: '363f48', door: '8c3318', frame: '1f2a35', stone: 'c6c3ba' };
  const AX = [-4.2, -2.13, 0, 2.13, 4.2], WW = 1.18;
  const LOW = [0.72, 3.06], UP = [4.0, 6.45];
  const lowAx = [-4.2, -2.13, 2.13, 4.2];
  const holes = [...lowAx.map((x) => rect(x - WW / 2, LOW[0], x + WW / 2, LOW[1])), ...AX.map((x) => rect(x - 0.7, UP[0], x + 0.7, UP[1])), rect(-0.6, 0, 0.6, 3.12)];
  k.mat('baksteen').slab(rect(L, -0.4, R, 6.9), 0, WALL, C.brick, { holes });
  for (const x of lowAx) {
    k.mat('natuursteen').block(x - 0.75, LOW[0] - 0.1, 0, x + 0.75, LOW[0], WALL + 0.09, '8a8a86');
    k.mat('baksteen').arch(x, LOW[1] + 0.05, 1.5, 0.12, 0.26, WALL, WALL + 0.025, C.brickL);
    k.mat('schrijnwerk').pane(x, LOW[0], LOW[1], WW, { colour: C.white, glass: 'd9d6c8', cols: 2, rows: 1, transom: LOW[1] - 0.6, top: { cols: 2, rows: 1 }, frame: 0.07, z: 0.02 });
    // open luiken tegen de gevel
    for (const sx of [-1, 1]) k.block(x + sx * 0.97 - 0.27, 0.66, WALL + 0.0, x + sx * 0.97 + 0.27, 3.15, WALL + 0.06, C.shutter);
  }
  for (const x of AX) {
    k.mat('natuursteen').block(x - 0.82, UP[0] - 0.1, 0, x + 0.82, UP[0], WALL + 0.09, '8a8a86');
    k.mat('baksteen').arch(x, UP[1] + 0.05, 1.5, 0.12, 0.26, WALL, WALL + 0.025, C.brickL);
    k.mat('schrijnwerk').pane(x, UP[0], UP[1], 1.4, { colour: C.white, glass: 'cfccbd', cols: 2, rows: 1, frame: 0.08, z: 0.02 }); // dichte luiken
    k.block(x - 0.69, UP[0], WALL + 0.0, x - 0.02, UP[1], WALL + 0.045, C.shutter);
    k.block(x + 0.02, UP[0], WALL + 0.0, x + 0.69, UP[1], WALL + 0.045, C.shutter);
    for (let y = UP[0] + 0.14; y < UP[1] - 0.05; y += 0.13) k.block(x - 0.67, y, WALL + 0.045, x + 0.67, y + 0.03, WALL + 0.06, 'c9c6b8');
  }
  // paneeldeur met bovenlicht
  k.mat('schrijnwerk').block(-0.52, 0, WALL - 0.05, 0.52, 2.35, WALL + 0.05, C.door);
  k.block(-0.4, 0.25, WALL + 0.05, -0.04, 1.2, WALL + 0.08, '6e2412');
  k.block(0.04, 0.25, WALL + 0.05, 0.4, 1.2, WALL + 0.08, '6e2412');
  k.block(-0.4, 1.35, WALL + 0.05, -0.04, 2.2, WALL + 0.08, '2d1c14');
  k.block(0.04, 1.35, WALL + 0.05, 0.4, 2.2, WALL + 0.08, '2d1c14');
  k.pane(0, 2.4, 3.12, 1.12, { colour: C.white, glass: '4b5a63', cols: 3, rows: 2, frame: 0.06, z: 0.02 });
  surround(0, 0, 3.12, 1.2, 0.07, C.white, WALL + 0.05, 'pleister');
  // plint (lichtgrijs) en kroonlijst (wit, breed)
  k.mat('pleister').block(L, -0.4, 0, R, 0.55, WALL + 0.07, C.stone);
  k.block(L - 0.1, 6.9, 0, R + 0.1, 7.95, WALL + 0.12, C.white);
  k.ledge(L - 0.45, R + 0.45, 7.9, prof([[0.12, 0.08], [0.3, 0.12], [0.55, 0.2]]), C.white);
  roofBack(L - 0.1, R + 0.1, 8.5, 9.55, 5.0, C.roof, { inL: 3.1, inR: 3.1, uit: 0.55 });
  chimney(-2.15, 8.9, 10.7, '7a3528');
  chimney(2.6, 8.9, 10.7, '7a3528');
}

// ── Ossenmarkt 4 en 4a (BAG 0014100010946480 en 0014100010939210, Sichtermanhuis, rijksmonument 18610, 1750): één gevel van 21,5 m
//    (acht assen met een middenrisaliet) door de BAG in twee knopen gedeeld op X = 10,6 m. Donkerrode baksteen, witte
//    hoeklisenen met baksteenblokjes, witte rococo-sierstukken boven en onder de ramen, een witte kroonlijst met
//    sierstukken en een schilddak met twee witte schoorsteenkappen. Portaal met dubbele deur, waaierrooster en bordes.
//    Maten: Commons-panorama Wutsje 2011-11-20 (X-schaal 39 px/m op de BAG-breedte; geen frontale foto) en Commons 1913 (Kramer,
//    GN GRA 3383) voor de verdeling; hoogtes geschat (± 0,4 m). X = afstand vanaf de linkerhoek van de linkerknoop. ──
const g4 = gevel('0014100010946480', [-284.3, -302.3], [-275.3, -307.9]);
const g4a = gevel('0014100010939210', [-275.3, -307.9], [-266.1, -313.7]);
const XB = g4.breedte; // 10,60: grens tussen de knopen
{
  const C = { brick: '703127', white: 'f0ebdd', ornament: 'ece6d4', roof: '34363c', glass: '444b54', glassL: '8d949c', shutter: 'e6e2d6', stone: 'a59b88', door: '2a2623', iron: '1b1b1d' };
  const AXL = [2.17, 4.35, 6.52, 8.7], AXR = [13.43, 15.47, 17.5, 19.6];
  const ROWS = [[1.3, 4.35], [5.9, 8.5], [10.15, 11.35]]; // [dorpel, bovenkant dagmaat]
  const WW = 1.14, EAVE = 12.75, ROOFY = 14.8, WTOP = 11.55;
  const NX0 = 9.95, NX1 = 12.85, NTOP = 4.45, NBOT = 1.2; // portaalkerf (loopt door de BAG-grens)
  const half = (name, x0, x1, g, axes, isLeft) => {
    k.node(name);
    const W = g.breedte, ox = (x0 + x1) / 2, lx = (X) => X - ox, L = -W / 2, R = W / 2;
    const holes = axes.flatMap((X) => ROWS.map(([a, b]) => rect(lx(X) - WW / 2, a, lx(X) + WW / 2, b)));
    const outline = isLeft
      ? [[L, -0.4], [R, -0.4], [R, NBOT], [lx(NX0), NBOT], [lx(NX0), NTOP], [R, NTOP], [R, WTOP], [L, WTOP]]
      : [[L, -0.4], [R, -0.4], [R, WTOP], [L, WTOP], [L, NTOP], [lx(NX1), NTOP], [lx(NX1), NBOT], [L, NBOT]];
    k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
    for (const X of axes) {
      const x = lx(X);
      for (const [a, top] of ROWS) {
        k.mat('schrijnwerk').pane(x, a, top, WW, { colour: C.white, glass: X < XB ? C.glassL : C.glass, cols: 2, rows: 3, transom: top - a > 2 ? top - 0.8 : null, top: top - a > 2 ? { cols: 2, rows: 1 } : null, frame: 0.07, z: 0.02 });
        k.mat('natuursteen').block(x - WW / 2 - 0.12, a - 0.1, 0, x + WW / 2 + 0.12, a, WALL + 0.09, C.white);
        // sierstuk boven het raam (wit relief) en een schort eronder
        k.mat('pleister').block(x - 0.5, top + 0.1, WALL, x + 0.5, top + 0.34, WALL + 0.07, C.ornament);
        k.block(x - 0.3, top + 0.34, WALL, x + 0.3, top + 0.46, WALL + 0.06, C.ornament);
        if (a > 3) k.block(x - 0.55, a - 0.4, WALL, x + 0.55, a - 0.12, WALL + 0.05, C.ornament);
        if (X < XB) for (const sx of [-1, 1]) k.mat('schrijnwerk').block(x + sx * (WW / 2 + 0.28) - 0.26, a, WALL, x + sx * (WW / 2 + 0.28) + 0.26, top, WALL + 0.045, C.shutter); // luiken open
      }
    }
    // witte hoeklisenen met baksteenblokken (alleen aan de buitenkant van het geheel)
    const ex = isLeft ? L : R - 0.5, dir = isLeft ? 1 : -1;
    k.mat('pleister').block(ex, 1.2, 0, ex + 0.5, 12.0, WALL + 0.07, C.white);
    for (let y = 1.6; y < 11.6; y += 1.15) k.mat('baksteen').block(ex + (isLeft ? 0 : 0.1), y, WALL + 0.07, ex + (isLeft ? 0.4 : 0.5), y + 0.55, WALL + 0.1, C.brick);
    // plint van natuursteen, kroonlijst met fries en sierstukken
    k.mat('natuursteen').block(L, -0.4, 0, R, 1.2, WALL + 0.06, C.stone);
    k.mat('pleister');
    k.block(L - (isLeft ? 0.05 : 0), WTOP - 0.05, 0, R + (isLeft ? 0 : 0.05), 12.62, WALL + 0.08, C.white);
    k.ledge(L - (isLeft ? 0.35 : 0), R + (isLeft ? 0 : 0.35), 12.6, prof([[0.1, 0.1], [0.35, 0.16], [0.5, 0.12]]), C.white);
    for (const X of axes) {
      const x = lx(X);
      k.block(x - 0.55, 11.7, WALL + 0.08, x + 0.55, 12.5, WALL + 0.18, C.ornament);
      k.block(x - 0.3, 12.0, WALL + 0.18, x + 0.3, 12.5, WALL + 0.22, C.white);
    }
    // schilddak: kort aan de buitenkant, doorlopend aan de gedeelde zijde
    roofBack(L - (isLeft ? 0.3 : 0), R + (isLeft ? 0 : 0.3), EAVE, ROOFY, 6.5, C.roof, { uit: 0.55, ...(isLeft ? { inL: 4.4, inR: 0 } : { inL: 0, inR: 2.9 }) });
    // witte schoorsteenkappen
    k.mat('pleister');
    for (const X of [2.5, 18.8]) if (X > x0 && X < x1) { k.block(lx(X) - 0.35, 13.0, -0.3, lx(X) + 0.35, 16.3, 0.4, C.white); k.mat('dak').block(lx(X) - 0.45, 16.3, -0.4, lx(X) + 0.45, 16.5, 0.5, '2c2d31'); k.mat('pleister'); }
    // portaal (in beide knopen het deel dat er binnen valt) en bordes
    const clip = (a, b) => [Math.max(a, x0), Math.min(b, x1)];
    const box = (a, b, y0, y1, z0, z1, col, m = 'natuursteen') => { const [c, d] = clip(a, b); if (d - c > 0.01) k.mat(m).block(lx(c), y0, z0, lx(d), y1, z1, col); };
    if (!(isLeft ? false : false)) {
      box(10.0, 10.3, NBOT, NTOP, 0, WALL + 0.12, C.white);
      box(12.55, 12.85, NBOT, NTOP, 0, WALL + 0.12, C.white);
      box(9.95, 12.85, NTOP - 0.25, NTOP + 0.1, 0, WALL + 0.2, C.white);
      box(10.7, 10.98, NTOP, 11.5, 0, WALL + 0.06, C.white, 'pleister');
      box(11.3, 11.58, NTOP, 11.5, 0, WALL + 0.06, C.white, 'pleister');
      box(10.3, 12.55, NBOT + 0.05, 3.45, WALL - 0.04, WALL + 0.04, C.door, 'schrijnwerk');
      box(10.3, 12.55, 3.55, NTOP - 0.25, WALL - 0.02, WALL + 0.02, 'd8d3c4', 'neon');
      box(9.6, 12.95, -0.4, NBOT, 0, 1.35, C.stone);
      box(9.55, 13.0, NBOT, NBOT + 0.08, 0.1, 1.42, 'b0a691');
      box(9.6, 12.95, 2.05, 2.1, 1.29, 1.36, C.iron, 'ijzer');
      for (let X = 9.65; X < 12.95; X += 0.28) box(X, X + 0.025, 1.28, 2.1, 1.3, 1.34, C.iron, 'ijzer');
      for (let X = 10.42; X < 12.5; X += 0.2) box(X, X + 0.024, 3.55, NTOP - 0.25, WALL + 0.02, WALL + 0.04, C.iron, 'ijzer');
    }
    // bordestrap links (vijf treden), alleen in de linkerknoop
    if (isLeft) for (let i = 0; i < 5; i++) box(8.1 + i * 0.3, 9.6, -0.4, 0.15 + i * 0.21, 0.4, 1.35, i % 2 ? 'a59b88' : 'aea491');
  };
  half('o4-voor', 0, XB, g4, AXL, true);
  half('o4a-voor', XB, XB + g4a.breedte, g4a, AXR, false);
}

save('ossenmarkt-1', k, [
  { knoop: 'o4-voor', bag: '0014100010946480', gevel: g4 },
  { knoop: 'o4a-voor', bag: '0014100010939210', gevel: g4a },
  { knoop: 'o5-voor', bag: '0014100010953479', gevel: g5 },
  { knoop: 'o6-voor', bag: '0014100010930490', gevel: g6 },
  { knoop: 'o7-voor', bag: '0014100010928166', gevel: g7 },
  { knoop: 'o8-voor', bag: '0014100010914040', gevel: g8 },
], { bron: 'docs/panden/ossenmarkt-1.md', append: true });
for (const [n, g] of Object.entries({ g4, g4a, g5, g6, g7, g8 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
