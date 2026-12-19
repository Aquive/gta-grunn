// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfsingel, plak 1: noordwand (Nieuwe Ebbingestraat 1 Riemer, Turfsingel 8 met Grolsch, Turfsingel 10 met De 3 Gebroeders)
// en zuidwand (Oude Ebbingestraat 91 met Lagro, Turfsingel 3 het Art Nouveau-bankgebouw, Turfsingel 5).
// Bakken: node scripts/bake/turfsingel-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/turfsingel-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog (0 = drempel), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkUithang } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep); inL/inR = hoeveel de nok korter is (schildak). */
const roofBack = (x0, x1, y0, y1, diep, col, { inL = 0, inR = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inR, y1, -diep], [x0 + inL, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Zadeldak met de nok loodrecht op de gevel (voor een topgevel): twee vlakken van de goot naar de nok op x = 0. */
const gabledRoof = (L, R, y0, y1, diep, col, uit = 0.2) => {
  k.mat('dak');
  for (const [a, b] of [[L, 0], [R, 0]]) {
    const q = [[a, y0, WALL + uit], [b, y1, WALL + uit], [b, y1, -diep], [a, y0, -diep]];
    k.add(q, [[0, 1, 2, 3]], col);
    k.add([...q].reverse(), [[0, 1, 2, 3]], col);
  }
};
/** Quad (beide kanten zichtbaar), bv. zonnescherm. */
const quad2 = (q, col) => { k.add(q, [[0, 1, 2, 3]], col); k.add([...q].reverse(), [[0, 1, 2, 3]], col); };
/** Contour met rondboog erop (rechthoek + boog): y1 = aanzet, rise = pijl. */
const archContour = (x, y0, y1, w, rise, n = 10) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], ...k.roundTop(x, y1, w, { n, rise }).slice(1, -1).reverse(), [x - w / 2, y1]];
/** Vlak veld met een kleine opstaande rand rond een gat (omlijsting). */
const surround = (x, y0, y1, w, bw, col, z1 = WALL + 0.05, mat = 'natuursteen') =>
  k.mat(mat).slab(rect(x - w / 2 - bw, y0 - bw, x + w / 2 + bw, y1 + bw), WALL, z1, col, { holes: [rect(x - w / 2, y0, x + w / 2, y1)] });
const chimney = (x, y0, y1, col, cap = '8a8680') => {
  k.mat('baksteen').block(x - 0.38, y0, -0.4, x + 0.38, y1, 0.3, col);
  k.mat('natuursteen').block(x - 0.5, y1, -0.52, x + 0.5, y1 + 0.18, 0.42, cap);
};
/** BAG-uitsteekjes die niet bij de gevel horen (stoep, erker) buiten beschouwing: terug naar de standaard 12 cm. */
const gevelUit = (g, uit = 0.12) => {
  const d = g.uit - uit;
  return { ...g, uit, anker: [g.anker[0] - g.normaal[0] * d, g.anker[1] - g.normaal[1] * d] };
};

// ── Nieuwe Ebbingestraat 1 (BAG 0014100010910518, Riemer Boekhandel; gemeentelijk monument): neorenaissance-hoekpand met
//    trapgevel naar de Turfsingel (rode baksteen, crème speklagen en banden, boogvensters), zadeldak met de nok loodrecht
//    op de gevel. Maten: BAG (10,39 × 7,0 m), Mapillary 893945727850125 en 827974144514095 (2020/2017). ──
const g1 = gevel('0014100010910518', [-81.2, -328.6], [-90.2, -323.4]);
const g1z = gevel('0014100010910518', [-90.2, -323.4], [-93.9, -329.3]);
{
  const C = { brick: '561f16', band: 'c9bb97', cream: 'd2c5a0', roof: '6a3226', glass: '56606a', frame: 'e6dfcb', door: '3a2f28', iron: '1b1b1d', stone: 'b9ae92' };
  const W = g1.breedte, L = -W / 2, R = W / 2;
  const WX = [-3.75, -1.25, 1.25, 3.75], F1 = [4.15, 6.45], F2 = [7.2, 9.0];
  k.node('ne1-voor');
  const gat = [
    ...[-3.7, -1.2, 1.3].map((x) => archContour(x, 0.85, 2.85, 1.5, 0.45)),
    rect(3.1, 0, 4.3, 2.65),
    ...WX.map((x) => rect(x - 0.6, F1[0], x + 0.6, F1[1])),
    ...WX.map((x) => rect(x - 0.6, F2[0], x + 0.6, F2[1])),
  ];
  k.mat('baksteen').slab(rect(L, -0.4, R, 9.55), 0, WALL, C.brick, { holes: gat });
  // crème banden: onder de verdiepingsvensters, lijst op de eerste verdieping en kroonlijst
  k.mat('natuursteen');
  k.block(L, 3.45, 0, R, 3.7, WALL + 0.06, C.band);
  k.block(L, 6.7, 0, R, 6.9, WALL + 0.05, C.band);
  k.block(L, 9.3, 0, R, 9.58, WALL + 0.1, C.band);
  k.ledge(L - 0.12, R + 0.12, 9.58, prof([[0.08, 0.1], [0.3, 0.14]]), C.cream);
  for (let y = 4.0; y < 9.1; y += 0.6) k.block(L, y, 0, L + 0.5, y + 0.1, WALL + 0.04, C.band), k.block(R - 0.5, y, 0, R, y + 0.1, WALL + 0.04, C.band); // hoekkettingen
  for (const x of [-3.7, -1.2, 1.3]) {
    surround(x, 0.85, 2.85, 1.5, 0.16, C.cream, WALL + 0.06, 'natuursteen');
    k.mat('schrijnwerk').pane(x, 0.85, 2.85, 1.5, { colour: C.frame, glass: C.glass, cols: 3, rows: 4, frame: 0.065, z: 0.02, arched: 0.45 });
  }
  k.mat('schrijnwerk').pane(3.7, 0, 2.65, 1.2, { colour: C.door, glass: C.glass, cols: 1, rows: 3, frame: 0.08, z: 0.02, panel: 1.0, panelColour: C.door });
  for (const [rows, row] of [[F1, 1], [F2, 2]]) {
    for (const x of WX) {
      surround(x, rows[0], rows[1], 1.2, 0.13, C.cream, WALL + 0.05, 'natuursteen');
      k.mat('natuursteen').block(x - 0.78, rows[0] - 0.1, 0, x + 0.78, rows[0], WALL + 0.1, C.stone);
      k.mat('natuursteen').arch(x, rows[1] + 0.13, 1.6, 0.18, 0.22, WALL, WALL + 0.03, C.cream);
      k.mat('schrijnwerk').pane(x, rows[0], rows[1], 1.2, { colour: C.frame, glass: C.glass, cols: 3, rows: row === 1 ? 4 : 3, frame: 0.065, z: 0.02 });
    }
  }
  // trapgevel met vier treden, kuif met beeld; twee vensters en een ovaal in de top
  const top = [[L, 9.5], [L, 10.25], [-4.15, 10.25], [-4.15, 10.95], [-3.0, 10.95], [-3.0, 11.65], [-1.7, 11.65], [-1.7, 12.25], [1.7, 12.25], [1.7, 11.65],
    [3.0, 11.65], [3.0, 10.95], [4.15, 10.95], [4.15, 10.25], [R, 10.25], [R, 9.5]];
  k.mat('baksteen').slab(top, 0, WALL, C.brick, { holes: [rect(-2.3, 9.85, -1.3, 10.95), rect(1.3, 9.85, 2.3, 10.95), rect(-0.5, 10.7, 0.5, 11.55)] });
  for (const [x, y0, y1, w] of [[-1.8, 9.85, 10.95, 1.0], [1.8, 9.85, 10.95, 1.0], [0, 10.7, 11.55, 1.0]]) {
    k.mat('schrijnwerk').pane(x, y0, y1, w, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.06, z: 0.02 });
    surround(x, y0, y1, w, 0.12, C.cream, WALL + 0.05, 'natuursteen');
  }
  k.mat('natuursteen');
  for (const [x0, x1, y] of [[-5.3, -4.0, 10.25], [-4.25, -2.85, 10.95], [-3.1, -1.55, 11.65], [-1.8, 1.8, 12.25]]) {
    k.block(x0, y, 0, x1, y + 0.12, WALL + 0.08, C.cream);
    k.block(-x1, y, 0, -x0, y + 0.12, WALL + 0.08, C.cream);
  }
  k.rod([0, 12.37, WALL * 0.5], [0, 13.0, WALL * 0.5], 0.09, C.cream, { n: 6 });
  k.turned(0, 13.0, WALL * 0.5, [[0, 0.17], [0.2, 0.12], [0.45, 0.06], [0.6, 0.0]], C.cream);
  gabledRoof(L + 0.1, R - 0.1, 9.55, 11.6, 7.0, C.roof);
  chimney(3.2, 10.8, 13.2, '6f3022');
  k.mat('natuursteen').block(L, -0.4, 0, R, 0.0, WALL + 0.06, '8e8878');
  // uithangbord Riemer Boekhandel (bruin met crème letters, rechts op de hoek)
  merkUithang(k, 'Riemer', { x: R - 0.25, y: 3.0, z: WALL, w: 0.95, h: 1.45, d: 0.1, uit: 0.08, tekst: 'RIEMER\nBOEKHANDEL', fg: 'efe3cc', bg: '4e3326', font: 'archivo', frac: 0.42 });
}
{
  // zijgevel (zuidwest, 7,0 m): baksteen met drie vensterassen, kroonlijst, kleine dakkapel
  const C = { brick: '561f16', band: 'c9bb97', cream: 'd2c5a0', roof: '6a3226', glass: '56606a', frame: 'e6dfcb' };
  k.node('ne1-zij');
  const W = g1z.breedte, L = -W / 2, R = W / 2, AX = [-2.2, 0, 2.2];
  const gat = [...AX.map((x) => rect(x - 0.6, 0.9, x + 0.6, 3.0)), ...AX.map((x) => rect(x - 0.6, 4.15, x + 0.6, 6.45)), ...AX.map((x) => rect(x - 0.6, 7.2, x + 0.6, 9.0))];
  k.mat('baksteen').slab(rect(L, -0.4, R, 9.55), 0, WALL, C.brick, { holes: gat });
  k.mat('natuursteen');
  k.block(L, 3.45, 0, R, 3.7, WALL + 0.06, C.band);
  k.block(L, 9.3, 0, R, 9.58, WALL + 0.1, C.band);
  k.ledge(L - 0.12, R + 0.12, 9.58, prof([[0.08, 0.1], [0.3, 0.14]]), C.cream);
  for (const [a, b] of [[0.9, 3.0], [4.15, 6.45], [7.2, 9.0]]) for (const x of AX) {
    surround(x, a, b, 1.2, 0.12, C.cream, WALL + 0.05, 'natuursteen');
    k.mat('schrijnwerk').pane(x, a, b, 1.2, { colour: C.frame, glass: C.glass, cols: 3, rows: 4, frame: 0.065, z: 0.02 });
  }
  roofBack(L - 0.1, R + 0.1, 9.55, 11.6, 5.2, C.roof, { uit: 0.35 });
}

// ── Oude Ebbingestraat 91 / Turfsingel 1 (BAG 0014100010910765, makelaardij Lagro | Eburg): hoekpand, rijksnummer 18643.
//    Westgevel (Oude Ebbingestraat, 8,25 m) rode baksteen met vier assen, crème lijsten, schilddak met voorschild; noordgevel (Turfsingel)
//    lichtgrijs geschilderd met stoep en rondboogdeur; rode, 1,5 m vooruitstekende hoekpartij. Maten: Commons 'Oude Ebbingestraat 91.JPG'
//    (2008, frontaal), Mapillary 175991034321621 en 300894501645445 (2020-03-19). ──
const g2w = gevel('0014100010910765', [-56.3, -265], [-59.5, -272.6]);
const g2n = gevelUit(gevel('0014100010910765', [-53.2, -275.2], [-40.9, -280.2]));
const g2c = gevelUit(gevel('0014100010910765', [-58.2, -274.8], [-53.7, -276.6]));
{
  const C = { brick: '531d14', cream: 'e0d8bf', roof: '3a3d45', glass: '4c5660', frame: 'ece8da', door: '2c3a35', iron: '1b1b1d', stone: '8d8a84', awn: 'bf6d12' };
  k.node('oe91-west');
  const W = g2w.breedte, L = -W / 2, R = W / 2, AX = [-3.0, -1.0, 1.0, 3.0];
  const F1 = [4.35, 7.2], F2 = [7.85, 9.3];
  const gat = [
    ...[-3.0, -1.0, 1.0].map((x) => rect(x - 0.7, 0.9, x + 0.7, 2.95)),
    archContour(3.0, 0, 2.55, 1.1, 0.4),
    ...AX.map((x) => rect(x - 0.6, F1[0], x + 0.6, F1[1])),
    ...AX.map((x) => rect(x - 0.55, F2[0], x + 0.55, F2[1])),
  ];
  k.mat('baksteen').slab(rect(L, -0.4, R, 10.0), 0, WALL, C.brick, { holes: gat });
  k.mat('natuursteen');
  k.block(L, 3.55, 0, R, 3.75, WALL + 0.05, C.cream); k.block(L, 7.45, 0, R, 7.6, WALL + 0.04, C.cream);
  k.block(L, 9.55, 0, R, 10.05, WALL + 0.1, C.cream);
  k.ledge(L - 0.2, R + 0.2, 10.05, prof([[0.1, 0.1], [0.35, 0.16], [0.5, 0.12]]), C.cream);
  for (const x of [-3.0, -1.0, 1.0]) {
    surround(x, 0.9, 2.95, 1.4, 0.1, C.cream, WALL + 0.05, 'pleister');
    k.mat('natuursteen').block(x - 0.82, 0.78, 0, x + 0.82, 0.9, WALL + 0.1, C.stone);
    k.mat('schrijnwerk').pane(x, 0.9, 2.95, 1.4, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07, z: 0.02 });
  }
  k.mat('schrijnwerk').pane(3.0, 0, 2.55, 1.1, { colour: C.door, glass: C.glass, cols: 1, rows: 2, frame: 0.08, z: 0.02, panel: 1.1, panelColour: C.door, arched: 0.4 });
  k.mat('pleister');
  for (const x of AX) {
    surround(x, F1[0], F1[1], 1.2, 0.1, C.cream, WALL + 0.05, 'pleister');
    k.mat('natuursteen').arch(x, F1[1] + 0.1, 1.5, 0.0, 0.2, WALL, WALL + 0.03, C.cream);
    k.mat('schrijnwerk').pane(x, F1[0], F1[1], 1.2, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.065, z: 0.02 });
    surround(x, F2[0], F2[1], 1.1, 0.1, C.cream, WALL + 0.05, 'pleister');
    k.mat('schrijnwerk').pane(x, F2[0], F2[1], 1.1, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.065, z: 0.02 });
  }
  // oranje zonneschermen boven de etalageramen en het opschrift (Commons 2008)
  for (const x of [-3.0, -1.0]) quad2([[x - 0.78, 3.5, WALL + 0.05], [x + 0.78, 3.5, WALL + 0.05], [x + 0.78, 2.95, WALL + 0.85], [x - 0.78, 2.95, WALL + 0.85]], C.awn);
  k.mat('neon');
  letters(k, 'MAKELAARDIJ    HYPOTHEKEN    VERZEKERINGEN', 0.05, 3.88, WALL + 0.02, 7.6, 0.2, { font: 'archivo', colour: 'f2ead2', depth: 0.012 });
  // stoep met drie treden voor de deur
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(2.2, -0.4, 0, 3.8, 0.2 * (3 - i), WALL + 0.3 * (i + 1) + 0.3, C.stone);
  roofBack(L - 0.1, R + 0.1, 10.0, 12.2, 5.8, C.roof, { uit: 0.45 });
  chimney(-2.4, 11.0, 14.0, '531d14');

  // noordgevel (Turfsingel): geschilderde baksteen, vier assen, stoep met rondboogdeur
  k.node('oe91-noord');
  {
    const Cn = { wall: 'a2a5a8', cream: 'ebe7da', frame: 'f0ece0', glass: '3f4a54', stone: '5a5d5a', iron: '1b1b1d', door: '23302c' };
    const Wn = g2n.breedte, Ln = -Wn / 2, Rn = Wn / 2;
    // u loopt van de oostkant (links) naar het westen (rechts): de stoep zit aan de westkant (rechts)
    const AXn = [-5.2, -2.7, -0.2, 5.4], DOOR = 3.0;
    const Fa = [2.0, 4.3], Fb = [4.9, 7.6], Fc = [8.2, 10.2];
    const gat = [
      ...AXn.map((x) => rect(x - 0.7, Fa[0], x + 0.7, Fa[1])),
      ...AXn.map((x) => rect(x - 0.62, Fb[0], x + 0.62, Fb[1])), rect(DOOR - 0.62, Fb[0], DOOR + 0.62, Fb[1]),
      ...AXn.map((x) => rect(x - 0.55, Fc[0], x + 0.55, Fc[1])), rect(DOOR - 0.55, Fc[0], DOOR + 0.55, Fc[1]),
      archContour(DOOR, 0.9, 3.05, 1.25, 0.6),
    ];
    k.mat('pleister').slab(rect(Ln, -0.4, Rn, 10.7), 0, WALL, Cn.wall, { holes: gat });
    k.mat('baksteen').block(Ln, -0.4, 0, Rn, 1.6, WALL + 0.05, '6a2e24'); // plint van baksteen
    k.mat('pleister').block(Ln, 10.3, 0, Rn, 10.8, WALL + 0.1, Cn.cream);
    k.ledge(Ln - 0.1, Rn + 0.1, 10.8, prof([[0.1, 0.1], [0.35, 0.16]]), Cn.cream);
    for (const x of AXn) {
      surround(x, Fa[0], Fa[1], 1.4, 0.1, Cn.cream, WALL + 0.04, 'pleister');
      k.mat('schrijnwerk').pane(x, Fa[0], Fa[1], 1.4, { colour: Cn.frame, glass: Cn.glass, cols: 2, rows: 3, frame: 0.07, z: 0.02 });
    }
    for (const x of [...AXn, DOOR]) {
      surround(x, Fb[0], Fb[1], 1.24, 0.1, Cn.cream, WALL + 0.04, 'pleister');
      k.mat('schrijnwerk').pane(x, Fb[0], Fb[1], 1.24, { colour: Cn.frame, glass: Cn.glass, cols: 2, rows: 5, frame: 0.07, z: 0.02 });
      surround(x, Fc[0], Fc[1], 1.1, 0.1, Cn.cream, WALL + 0.04, 'pleister');
      k.mat('schrijnwerk').pane(x, Fc[0], Fc[1], 1.1, { colour: Cn.frame, glass: Cn.glass, cols: 2, rows: 3, frame: 0.065, z: 0.02 });
    }
    // rondboogdeur op de stoep met bordes, zwarte hekwerk en lantaarn
    k.mat('natuursteen').arch(DOOR, 3.05, 1.45, 0.6, 0.2, WALL, WALL + 0.06, Cn.cream);
    k.mat('schrijnwerk').pane(DOOR, 0.9, 3.05, 1.25, { colour: Cn.door, glass: Cn.glass, cols: 1, rows: 3, frame: 0.08, z: 0.02, panel: 1.6, panelColour: Cn.door, arched: 0.6 });
    k.mat('natuursteen');
    for (let i = 0; i < 4; i++) k.block(DOOR - 1.1, 0, 0, DOOR + 1.1, 0.9 - i * 0.2, WALL + 0.35 + (3 - i) * 0.3 + 0.05, '6f6f68');
    k.mat('ijzer').block(DOOR + 1.1, 0, 0.35, DOOR + 1.16, 1.4, 1.7, Cn.iron);
    k.mat('ijzer').block(DOOR - 1.16, 0, 0.35, DOOR - 1.1, 1.4, 1.7, Cn.iron);
    k.mat('ijzer').rod([DOOR + 0.9, 3.4, WALL + 0.02], [DOOR + 1.6, 3.5, WALL + 0.5], 0.02, Cn.iron, { n: 4 });
    k.mat('neon').block(DOOR + 1.45, 3.35, WALL + 0.35, DOOR + 1.75, 3.7, WALL + 0.6, 'e8d9a4');
    // kelderdeur onder de stoep, links
    k.mat('schrijnwerk').block(DOOR - 3.4, 0, WALL, DOOR - 2.5, 1.65, WALL + 0.04, '1b1f1f');
    // opschrift makelaardij op de gevel boven de stoep (Mapillary 2020)
    k.mat('neon');
    letters(k, 'Lagro | Eburg', 5.6, 9.1, WALL + 0.012, 1.7, 0.36, { font: 'archivo', colour: 'f2f2ee', depth: 0.01, align: 'center' });
    letters(k, 'makelaars & taxateurs', 5.6, 8.7, WALL + 0.012, 1.7, 0.13, { font: 'archivo', colour: 'f2f2ee', depth: 0.01 });
    roofBack(Ln - 0.1, Rn + 0.1, 10.8, 12.25, 5.2, '3a3d45', { uit: 0.4, inL: 3.0, inR: 0 });
  }
  // rode hoekpartij (1,5 m vooruit): baksteen, twee grote vensters met witte kozijnen
  k.node('oe91-hoek');
  {
    const Cc = { brick: '531d14', cream: 'e0d8bf', frame: 'f0ece0', glass: '3f4a54', stone: '6a6a64' };
    const Wc = g2c.breedte, Lc = -Wc / 2, Rc = Wc / 2, AXc = [-1.2, 1.2];
    const gat = [...AXc.map((x) => rect(x - 0.7, 2.0, x + 0.7, 4.1)), ...AXc.map((x) => rect(x - 0.7, 4.85, x + 0.7, 7.3))];
    k.mat('baksteen').slab(rect(Lc, -0.4, Rc, 8.1), 0, WALL, Cc.brick, { holes: gat });
    k.mat('natuursteen').block(Lc, 8.1, 0, Rc, 8.4, WALL + 0.1, Cc.cream);
    for (const x of AXc) {
      surround(x, 2.0, 4.1, 1.4, 0.1, Cc.cream, WALL + 0.04, 'pleister');
      k.mat('schrijnwerk').pane(x, 2.0, 4.1, 1.4, { colour: Cc.frame, glass: Cc.glass, cols: 3, rows: 3, frame: 0.07, z: 0.02 });
      surround(x, 4.85, 7.3, 1.4, 0.1, Cc.cream, WALL + 0.04, 'pleister');
      k.mat('schrijnwerk').pane(x, 4.85, 7.3, 1.4, { colour: Cc.frame, glass: Cc.glass, cols: 3, rows: 4, frame: 0.07, z: 0.02 });
    }
    k.mat('natuursteen').block(Lc, -0.4, 0, Rc, 1.0, WALL + 0.06, Cc.stone);
    roofBack(Lc - 0.1, Rc + 0.1, 8.4, 9.6, 2.4, '3a3d45', { uit: 0.3 });
  }
}

// ── Turfsingel 3 (BAG 0014100010913435, rijksmonument: bankgebouw Groninger Crediet- en Handelsbank 1905, A.Th. van Elmpt, Art Nouveau):
//    vijf traveeën, de middelste drie springen terug (1,3 m); lichtgele verblendsteen met grijze natuursteenplint, torens links
//    (kantelen) en rechts (spits met pinakels), rondboogramen met gebrandschilderd bovenlicht, kroonlijst met overstek, doorgang rechts.
//    Maten: Commons 'Groningen Turfsingel 3.JPG' (2009, frontaal), Mapillary 265447631932401 (2020-04-26). ──
const g3 = gevel('0014100010913435', [-39.6, -280.7], [-28.3, -285.3]);
{
  const C = { brick: '8f8a72', brickD: '75705c', stone: '8e8a82', roof: '4a4e5a', frame: '5e2a1e', glass: '4a5a54', glassTop: '4e6a50', red: '9a3c26', door: '7a3c1c', iron: '1b1b1d' };
  k.node('t3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2;
  // u-coördinaten van de BAG-hoeken: linker toren 0–2,8 (u 0 = links), middenstuk 2,8–9,5 (1,3 m terug), rechter toren 9,5–12,2
  const xa = L + 2.8, xb = L + 9.5, REC = -1.25;
  k.mat('baksteen');
  // linker toren (voor) met twee smalle vensters per verdieping
  const tw = (x0, x1, top, holes) => k.mat('baksteen').slab(rect(x0, -0.4, x1, top), 0, WALL, C.brick, { holes });
  tw(L, xa, 12.9, [rect(L + 0.45, 1.7, L + 1.0, 3.7), rect(L + 1.4, 1.7, L + 1.95, 3.7), rect(L + 0.45, 5.0, L + 1.0, 7.3), rect(L + 1.4, 5.0, L + 1.95, 7.3), rect(L + 0.45, 8.3, L + 1.0, 10.4), rect(L + 1.4, 8.3, L + 1.95, 10.4)]);
  tw(xb, R, 13.4, [rect(xb + 0.55, 5.0, xb + 1.0, 7.3), rect(xb + 1.55, 5.0, xb + 2.0, 7.3), rect(xb + 0.55, 8.3, xb + 1.0, 10.4), rect(xb + 1.55, 8.3, xb + 2.0, 10.4), rect(xb + 0.6, 11.2, xb + 1.0, 12.4), rect(xb + 1.55, 11.2, xb + 1.95, 12.4)]);
  for (const x of [L + 0.725, L + 1.675]) for (const [a, b] of [[1.7, 3.7], [5.0, 7.3], [8.3, 10.4]]) k.mat('schrijnwerk').pane(x, a, b, 0.55, { colour: C.frame, glass: C.glass, cols: 1, rows: 4, frame: 0.05, z: 0.02 });
  for (const x of [xb + 0.775, xb + 1.775]) {
    for (const [a, b] of [[5.0, 7.3], [8.3, 10.4]]) k.mat('schrijnwerk').pane(x, a, b, 0.45, { colour: C.frame, glass: C.glass, cols: 1, rows: 4, frame: 0.05, z: 0.02 });
    k.mat('schrijnwerk').pane(x, 11.2, 12.4, 0.4, { colour: C.frame, glass: C.glassTop, cols: 1, rows: 3, frame: 0.045, z: 0.02 });
  }
  // grijze natuursteen plint/lijsten van de torens
  k.mat('natuursteen');
  k.block(L, -0.4, 0, xa, 1.5, WALL + 0.1, C.stone); k.block(xb, -0.4, 0, R, 1.5, WALL + 0.1, C.stone);
  for (const [x0, x1] of [[L, xa], [xb, R]]) for (const y of [4.25, 7.65, 10.9]) k.block(x0 - 0.05, y, 0, x1 + 0.05, y + 0.22, WALL + 0.1, C.stone);
  k.block(L - 0.1, 12.9, 0, xa + 0.1, 13.1, WALL + 0.14, C.stone);
  // kantelen op de linker toren
  for (let i = 0; i < 4; i++) k.mat('baksteen').block(L + 0.05 + i * 0.7, 13.1, -0.3, L + 0.4 + i * 0.7, 14.15, WALL + 0.05, C.brickD);
  // rechter toren: kroonlijst, spits dak met pinakels
  k.mat('natuursteen').block(xb - 0.12, 13.4, 0, R + 0.12, 13.6, WALL + 0.18, C.stone);
  k.mat('dak').add([[xb, 13.6, WALL + 0.12], [R, 13.6, WALL + 0.12], [(xb + R) / 2, 15.9, -1.0]], [[0, 1, 2]], C.roof);
  k.mat('dak').add([[xb, 13.6, -2.0], [xb, 13.6, WALL + 0.12], [(xb + R) / 2, 15.9, -1.0]], [[0, 1, 2]], C.roof);
  k.mat('dak').add([[R, 13.6, WALL + 0.12], [R, 13.6, -2.0], [(xb + R) / 2, 15.9, -1.0]], [[0, 1, 2]], C.roof);
  for (const x of [xb + 0.1, R - 0.1]) k.mat('baksteen').block(x - 0.18, 13.6, -0.1, x + 0.18, 14.4, 0.25, C.brickD);
  // terugliggend middenstuk (1,25 m achter de torens): souterrain met natuursteen, hoge boogramen, drie vensters erboven, kroonlijst met overstek
  const Mx0 = xa, Mx1 = xb, mid = (Mx0 + Mx1) / 2, mw = Mx1 - Mx0, bx = [mid - 2.2, mid, mid + 2.2];
  const gatM = [...bx.map((x) => archContour(x, 3.15, 4.5, 1.45, 0.62)), ...bx.map((x) => rect(x - 0.62, 5.1, x + 0.62, 7.3)), ...bx.map((x) => rect(x - 0.62, 8.3, x + 0.62, 10.6))];
  k.mat('baksteen').slab(rect(Mx0, -0.4, Mx1, 11.2), REC - WALL, REC, C.brick, { holes: gatM });
  for (const x of bx) {
    k.mat('schrijnwerk').pane(x, 3.15, 4.5, 1.45, { colour: C.frame, glass: C.glass, cols: 2, rows: 6, frame: 0.07, z: REC - WALL + 0.02, arched: 0.62 });
    k.mat('schrijnwerk').pane(x, 5.1, 7.3, 1.24, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.07, z: REC - WALL + 0.02, transom: 6.6, top: { cols: 4, rows: 3 } });
    k.mat('schrijnwerk').pane(x, 8.3, 10.6, 1.24, { colour: C.frame, glass: C.glassTop, cols: 2, rows: 3, frame: 0.07, z: REC - WALL + 0.02, transom: 9.8, top: { cols: 4, rows: 2 } });
    k.mat('natuursteen').block(x - 0.82, 4.95, REC - WALL, x + 0.82, 5.1, REC + 0.1, C.stone);
  }
  k.mat('natuursteen');
  k.block(Mx0, -0.4, REC - WALL, Mx1, 1.2, REC + 0.12, C.stone);  // hoge lambrizering van natuursteenplaten
  k.block(Mx0, 1.2, REC - WALL, Mx1, 2.9, REC + 0.04, C.stone);
  k.block(Mx0, 2.9, REC - WALL, Mx1, 3.1, REC + 0.1, C.stone);
  k.block(Mx0, 7.55, REC - WALL, Mx1, 8.05, REC + 0.08, C.stone);
  k.ledge(Mx0 - 0.1, Mx1 + 0.1, 11.2, steppedProfile([[0.3, 0.12], [0.9, 0.12]], WALL), 'e9e4d6');  // daklijst met fors overstek
  k.mat('dak').block(Mx0, 11.2, -3.0, Mx1, 11.5, REC + 0.4, C.roof);
  // souterrain met smeedijzeren hek langs de gevellijn voor het middenstuk
  k.mat('ijzer');
  for (let x = Mx0 + 0.1; x < Mx1; x += 0.2) k.block(x, -0.4, 0.1, x + 0.025, 1.0, 0.125, C.iron);
  k.block(Mx0, 0.95, 0.08, Mx1, 1.0, 0.13, C.iron);
  // doorgang in de rechter toren: donkere nis; de deur links in de linker toren
  k.mat('schrijnwerk').block(L + 0.3, 0, WALL, L + 1.5, 2.5, WALL + 0.08, C.door);
  k.mat('dak').block(xb + 0.4, 0, -0.1, R - 0.3, 3.2, WALL * 0.3, '27231f');
  k.mat('natuursteen').block(xb + 0.2, 3.2, 0, R - 0.1, 3.6, WALL + 0.14, C.stone);
  // uithangborden Atelier voor glastoepassing (grijs) en Ballast & Bonekamp (oranje), Mapillary 2020
  k.mat('neon');
  merkUithang(k, 'Atelier', { x: mid - 0.6, y: 3.9, z: REC, w: 0.5, h: 2.3, d: 0.06, uit: 0.05, tekst: 'ATELIER VOOR GLASTOEPASSING', fg: 'd8d8d4', bg: '555a5a', frac: 0.4 });
  merkUithang(k, 'Ballast', { x: mid + 0.9, y: 3.9, z: REC, w: 0.55, h: 2.4, d: 0.06, uit: 0.05, tekst: 'ballast & bonekamp', fg: '1c1c1c', bg: 'c4482a', frac: 0.4 });
  roofBack(Mx0, Mx1, 11.5, 12.6, 6, C.roof, { uit: 0.0 });
}

// ── Turfsingel 5 (BAG 0014100010955892, bouwjaar 1930): Amsterdamse-Schoolachtig woonhuis, donkerbruine baksteen met witte
//    kozijnen, erker op de eerste verdieping, ronde hoekerker, garagedeur. Maten: Mapillary 566575820986704 (2020-06-11) en
//    265447631932401 (2020-04-26). Alleen schuin gezien: indeling geschat. ──
const g5 = gevel('0014100010955892', [-28.3, -285.2], [-21.6, -286.9]);
{
  const C = { brick: '3e211b', brickL: '4c2b22', white: 'eeeadd', roof: '3a3d45', glass: '46535c', garage: '3c4048', green: '2d3d3a', iron: '1b1b1d', stone: '7d7a74' };
  k.node('t5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2;
  const gat = [rect(L + 0.4, 0, L + 1.5, 2.5), rect(L + 1.8, 0, L + 2.45, 2.5), rect(L + 2.7, 0, L + 4.7, 2.7), rect(L + 5.1, 0.0, L + 6.4, 2.6), rect(L + 0.5, 6.4, L + 1.3, 8.1), rect(L + 5.0, 6.4, L + 6.3, 8.4)];
  k.mat('baksteen').slab(rect(L, -0.4, R, 9.6), 0, WALL, C.brick, { holes: gat });
  k.mat('schrijnwerk');
  k.block(L + 0.4, 0, WALL - 0.04, L + 1.5, 2.5, WALL + 0.05, C.green);
  k.block(L + 1.8, 0, WALL - 0.04, L + 2.45, 2.5, WALL + 0.05, C.green);
  k.block(L + 2.7, 0, WALL - 0.04, L + 4.7, 2.7, WALL + 0.05, C.garage);
  k.pane(L + 5.75, 0, 2.6, 1.3, { colour: C.green, glass: C.glass, cols: 1, rows: 3, frame: 0.08, z: 0.02, panel: 1.2, panelColour: C.green });
  // erker eerste verdieping (breed, hoek afgerond met kleine vensters) en vensters bovenin
  k.mat('baksteen').block(L + 2.5, 3.3, 0, R - 0.3, 5.9, 0.7, C.brickL);
  k.mat('schrijnwerk');
  for (let i = 0; i < 3; i++) k.pane(L + 3.1 + i * 1.1, 3.8, 5.3, 1.0, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06, z: 0.72, depth: 0.05 });
  k.mat('natuursteen').block(L + 2.4, 5.9, -0.05, R - 0.2, 6.05, 0.8, C.white);
  k.pane(L + 0.9, 6.4, 8.1, 0.8, { colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.06, z: 0.02 });
  k.pane(L + 5.65, 6.4, 8.4, 1.3, { colour: C.white, glass: C.glass, cols: 2, rows: 5, frame: 0.065, z: 0.02 });
  k.mat('natuursteen').block(L + 0.0, 9.3, 0, R, 9.6, WALL + 0.12, C.white);
  k.mat('natuursteen').block(L, -0.4, 0, R, 0.3, WALL + 0.05, C.stone);
  roofBack(L - 0.05, R + 0.05, 9.6, 11.2, 6.0, C.roof, { uit: 0.3 });
}

// ── Turfsingel 8 (BAG 0014100010924525, bouwjaar 1937): wit gepleisterd hoekpand van vier lagen met café op de begane grond
//    (zwarte luifels, groene Grolsch-letters op het dak, Grolsch-uithangbord, vlag 'Tuitman'). Maten: Mapillary 5471969256178376
//    (2020-06-17, schuin, 10,2 m); de naam van het café is op de foto niet leesbaar (groene schrijfletters) en niet overgenomen. ──
const g8 = gevel('0014100010924525', [-59.4, -340.7], [-51.2, -345.1]);
{
  const C = { wall: 'dad8d0', frame: '262a2e', glass: '3d464e', black: '1f2022', green: '2f7a46', grey: '9a9c9a', iron: '1b1b1d' };
  k.node('t8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2, AX = [-2.9, 0, 2.9];
  const Fl = [[4.0, 6.35], [7.05, 9.4], [10.1, 12.2]];
  const gat = [...Fl.flatMap(([a, b]) => AX.map((x) => rect(x - 0.62, a, x + 0.62, b))), rect(L + 0.25, 0.4, L + 2.1, 3.2), rect(L + 2.5, 0, L + 5.2, 3.2), rect(L + 5.6, 0.0, L + 8.9, 3.2)];
  k.mat('pleister').slab(rect(L, -0.4, R, 12.5), 0, WALL, C.wall, { holes: gat });
  for (const [a, b] of Fl) for (const x of AX) {
    k.mat('schrijnwerk').pane(x, a, b, 1.24, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.065, z: 0.02 });
    k.mat('natuursteen').block(x - 0.74, a - 0.1, 0, x + 0.74, a, WALL + 0.08, 'c4c2ba');
  }
  k.mat('pleister');
  for (const y of [3.5, 6.75, 9.8]) k.block(L, y, 0, R, y + 0.14, WALL + 0.05, 'cfcdc4');
  k.ledge(L - 0.08, R + 0.08, 12.5, prof([[0.1, 0.1], [0.3, 0.16]]), 'e4e1d8');
  // begane grond: café met zwarte luifel en donkere pui
  k.mat('schrijnwerk');
  k.pane(L + 1.175, 0.4, 3.2, 1.85, { colour: C.black, glass: C.glass, cols: 2, rows: 4, frame: 0.07, z: 0.03 });
  k.pane(L + 3.85, 0, 3.2, 2.7, { colour: C.black, glass: '2a3036', cols: 3, rows: 4, frame: 0.07, z: 0.03, panel: 0.9, panelColour: C.black });
  k.pane(L + 7.25, 0, 3.2, 3.3, { colour: C.black, glass: '2a3036', cols: 3, rows: 4, frame: 0.07, z: 0.03, panel: 0.9, panelColour: C.black });
  quad2([[L, 3.7, WALL + 0.02], [R, 3.7, WALL + 0.02], [R, 3.1, WALL + 0.95], [L, 3.1, WALL + 0.95]], C.black);
  // Grolsch: rond uithangbord en groene letters op de dakrand
  k.mat('neon');
  letters(k, 'Grolsch', 0.1, 13.15, 0.02, 4.6, 1.0, { font: 'pacifico', colour: C.green, depth: 0.05 });
  merkUithang(k, 'Grolsch', { x: L + 6.3, y: 3.6, z: WALL, w: 0.85, h: 0.8, d: 0.05, uit: 0.1, tekst: 'Grolsch', fg: 'f0f0e8', bg: '2b6a3a', font: 'pacifico', frac: 0.55 });
  // vlag Tuitman (wit, hangt schuin aan de gevel)
  k.mat('schrijnwerk');
  quad2([[R - 0.9, 3.4, WALL + 0.05], [R - 0.9, 5.6, WALL + 0.05], [R - 0.9, 5.6, WALL + 0.9], [R - 0.9, 3.4, WALL + 0.9]], 'f2f0ea');
  roofBack(L - 0.05, R + 0.05, 12.65, 14.0, 5.5, '4a4d56', { uit: 0.3 });
}

// ── Turfsingel 10 (BAG 0014100010944916, RCE 18706): hoekpand van rode baksteen met erkers van witte kozijnen, zadeldak met
//    dakkapel; begane grond bekleed met grijze panelen (De 3 Gebroeders). Maten: Mapillary 294949265609697 (2020-06-08, schuin, 9,9 m)
//    en 5471969256178376. Schuin gezien: indeling en hoogte geschat (BAG 7,5 m is de goothoogte van het achterhuis). ──
const g10 = gevel('0014100010944916', [-47.3, -346.6], [-41.5, -350]);
{
  const C = { brick: '562018', brickD: '441812', white: 'eeeadd', grey: '575a60', greyD: '3e4046', glass: '3d484f', roof: '3a3d45', sign: '42454b' };
  k.node('t10-voor');
  const W = g10.breedte, L = -W / 2, R = W / 2;
  const gat = [rect(L + 0.3, 0.9, L + 3.6, 3.0), rect(L + 4.0, 0.0, L + 4.9, 2.6)];
  k.mat('baksteen').slab(rect(L, -0.4, R, 9.4), 0, WALL, C.brick, { holes: gat });
  // grijze beplating en donkere plint op de begane grond
  k.mat('schrijnwerk');
  k.block(L, -0.4, WALL * 0.2, R, 0.9, WALL + 0.06, C.grey);
  k.pane(L + 1.95, 0.9, 3.0, 3.3, { colour: C.black, glass: '2a3036', cols: 3, rows: 2, frame: 0.06, z: 0.03 });
  k.pane(L + 4.45, 0.0, 2.6, 0.9, { colour: C.greyD, glass: C.glass, cols: 1, rows: 3, frame: 0.07, z: 0.03, panel: 1.2, panelColour: C.greyD });
  // erker 1e verdieping (breed, driehoekige zijkanten, witte kozijnen) en erker 2e verdieping aan de linkerkant
  k.mat('baksteen').block(L + 0.3, 3.3, 0, R - 0.2, 5.9, 0.55, C.brickD);
  k.mat('schrijnwerk');
  for (let i = 0; i < 4; i++) k.pane(L + 0.85 + i * 1.3, 3.75, 5.45, 1.15, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.055, z: 0.57, depth: 0.05 });
  k.mat('natuursteen').block(L + 0.2, 5.9, -0.05, R - 0.1, 6.05, 0.62, C.white);
  k.mat('baksteen').block(L + 0.3, 6.05, 0, R - 0.2, 8.6, 0.5, C.brickD);
  k.mat('schrijnwerk');
  for (let i = 0; i < 3; i++) k.pane(L + 1.1 + i * 1.6, 6.5, 8.1, 1.35, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.055, z: 0.52, depth: 0.05 });
  k.mat('natuursteen').block(L + 0.2, 8.6, -0.05, R - 0.1, 8.75, 0.58, C.white);
  roofBack(L - 0.05, R + 0.05, 9.4, 11.2, 5.0, C.roof, { uit: 0.3 });
  // bord DE 3 Gebroeders (witte schrijfletters op een grijs paneel)
  k.mat('schrijnwerk').block(L + 4.05, 1.0, WALL + 0.02, L + 6.5, 2.9, WALL + 0.06, C.sign);
  k.mat('neon');
  letters(k, 'DE 3', L + 5.0, 2.45, WALL + 0.07, 0.8, 0.4, { font: 'pacifico', colour: 'f2f2ee', depth: 0.012 });
  letters(k, 'Gebroeders', L + 5.27, 1.75, WALL + 0.07, 1.7, 0.45, { font: 'pacifico', colour: 'f2f2ee', depth: 0.012 });
}

save('turfsingel-1', k, [
  { knoop: 'ne1-voor', bag: '0014100010910518', gevel: g1 },
  { knoop: 'ne1-zij', bag: '0014100010910518', gevel: g1z },
  { knoop: 'oe91-west', bag: '0014100010910765', gevel: g2w },
  { knoop: 'oe91-noord', bag: '0014100010910765', gevel: g2n },
  { knoop: 'oe91-hoek', bag: '0014100010910765', gevel: g2c },
  { knoop: 't3-voor', bag: '0014100010913435', gevel: g3 },
  { knoop: 't5-voor', bag: '0014100010955892', gevel: g5 },
  { knoop: 't8-voor', bag: '0014100010924525', gevel: g8 },
  { knoop: 't10-voor', bag: '0014100010944916', gevel: g10 },
], { bron: 'docs/panden/turfsingel-1.md', append: true });
for (const [n, g] of Object.entries({ g1, g1z, g2w, g2n, g2c, g3, g5, g8, g10 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
