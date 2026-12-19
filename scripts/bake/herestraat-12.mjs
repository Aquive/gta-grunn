// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 12 (laatste plak; noordelijk eind bij de Grote Markt en Tussen beide Markten).
// Westwand van noord naar zuid: 1 (rijksmonument 485759, classicistisch fourniturenmagazijn 1865, wit stucwerk, hoekpand
// met een Herestraat- en een noordgevel), 3 (donkere baksteen met een rondboogloggia), 5 (smalle witte gevel met een
// houten bovenbouw) en 7 (niet in de plaklijst, wel meegenomen: de mahoniehouten winkelpui uit 1912, rijksmonument
// 485767, loopt van de onderdoorgang Koude Gat over 7 tot in 5). Oostwand van noord naar zuid: 6 (wit pleister),
// 8 en 10 (één modern blok met verticale beplating boven een doorlopende zwarte luifelbalk).
// Zie docs/panden/herestraat-12.md.
// Opschriften: echte namen in huisstijl (de naambalk van 7 met FIRMA K.T. MEIER zoals op de foto van 2010; Swarovski en
// Levi's zoals in 2023; Pandora, Richie Sneakers en La Bamba 2.0 volgens OSM), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-12.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. u = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek; noordgevel van 1: de hoek).
// Maten: camerapose per foto opgelost uit BAG-hoeken (solver, rms 5–12 px), kenmerken teruggeprojecteerd op het
// gevelvlak. Zie de doc voor wat gezien en wat geschat is.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadBakeFont } from './ttf.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters, batwing, zwaan } from './merk.mjs';

const archivo = await loadBakeFont('archivo');
await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`); hooguit ~8 cm achter het muurvlak (anders dekt de BAG-schil hem af). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.06, transom = null, frame = 0.06, glass = '22282b', topCols = cols } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: { cols: topCols } } : {}) });
/** Gietijzeren hekwerk: regels boven en onder, spijlen en om de zoveel spijlen een krul (als ruitje). */
const railing = (x0, x1, y0, y1, z, col, { step = 0.16, depth = 0.04 } = {}) => {
  k.mat('ijzer');
  k.block(x0, y1 - 0.05, z - depth / 2, x1, y1, z + depth / 2 + 0.02, col);
  k.block(x0, y0, z - depth / 2, x1, y0 + 0.05, z + depth / 2, col);
  k.block(x0, y0 + (y1 - y0) * 0.72, z - 0.01, x1, y0 + (y1 - y0) * 0.72 + 0.025, z + 0.01, col);
  const n = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    k.block(x - 0.012, y0 + 0.05, z - 0.01, x + 0.012, y1 - 0.05, z + 0.01, col);
    if (i % 2) k.box(x + (x1 - x0) / n / 2, y0 + (y1 - y0) * 0.42, z, 0.09, 0.09, 0.02, col, { roll: Math.PI / 4 });
  }
};
/** Gebosseerde hoekblokken (stuc met schijnvoegen) tussen u0..u1 en y0..y1. */
const quoins = (x0, x1, y0, y1, col, joint, { course = 0.36, z = WALL } = {}) => {
  k.mat('pleister');
  k.block(x0, y0, 0, x1, y1, z + 0.04, col);
  for (let y = y0 + course; y < y1 - 0.05; y += course) k.block(x0 - 0.002, y - 0.018, z + 0.03, x1 + 0.002, y + 0.018, z + 0.046, joint);
};
/** Venster met stucomlijsting (architraaf) en een kroonlijstje erboven; `fronton` = driehoekig fronton. */
const stucWindow = (x, y0, y1, w, C, { cols = 2, rows = 4, fronton = false, sill = true, z = 0.03 } = {}) => {
  k.pane(x, y0, y1, w, { colour: C.frame, glass: C.glass, cols, rows, frame: 0.07, z });
  k.mat('pleister');
  const b = 0.14;
  k.block(x - w / 2 - b, y0, WALL - 0.01, x - w / 2, y1 + b, WALL + 0.05, C.trim);
  k.block(x + w / 2, y0, WALL - 0.01, x + w / 2 + b, y1 + b, WALL + 0.05, C.trim);
  k.block(x - w / 2 - b, y1, WALL - 0.01, x + w / 2 + b, y1 + b, WALL + 0.05, C.trim);
  k.block(x - w / 2 - b - 0.04, y1 + b + 0.2, WALL, x + w / 2 + b + 0.04, y1 + b + 0.24, WALL + 0.06, C.trim); // fries
  k.ledge(x - w / 2 - b - 0.1, x + w / 2 + b + 0.1, y1 + b + 0.24, prof([[0.08, 0.05], [0.14, 0.08]]), C.trim, { ends: true });
  if (fronton) {
    const yb = y1 + b + 0.37, hw = w / 2 + b + 0.12;
    k.slab([[x - hw, yb], [x + hw, yb], [x, yb + 0.5]], WALL, WALL + 0.1, C.trim);
  }
  if (sill) k.block(x - w / 2 - b - 0.04, y0 - 0.08, 0, x + w / 2 + b + 0.04, y0, WALL + 0.08, C.trim);
};

// ── Herestraat 1 (BAG 0014100010916228, ook Tussen beide Markten 2b/2c; rijksmonument 485759): fourniturenmagazijn
//    1865, rijk wit stucwerk, drie bouwlagen onder een plat dak. Herestraatgevel vijf traveeën, noordgevel drie.
//    Hoge houten winkelpui (1891) met penanten met zware stucconsoles en een portiek in het midden; omlopende
//    cordonlijst met tandlijst en een gietijzeren hekwerk; rechthoekige erker voor de middentravee; vensters met
//    stucomlijsting; gebosseerde hoeken; fors uitkragende bakgoot op consoles; houten balustrade.
//    Gezien: Commons 2010 (hoek, beide gevels; pose rms 11 px) en 2023 (pui). ──
const C1 = { wall: 'ece8de', trim: 'f3f0e7', quoin: 'e6e1d5', joint: 'c9c3b5', frame: 'f2efe6', glass: '2a3034', wood: '3b2519', granite: '1c1d1f', iron: '1d1e1f', console: 'e9e5da' };
// hoogtes (terugprojectie op de Herestraatgevel; T = bovenkant muur 14,25 uit de solver, 3D BAG 16,1 m tot de balustrade)
const H1 = { PLINT: 1.2, GLAS: 3.3, BOVENL: 4.9, BALK: 5.3, CORD: 5.85, CORDTOP: 6.45, HEK: 7.25, F1: [7.2, 9.1], ERK: [7.0, 10.15], F2: [10.45, 13.05], KROON: 14.0, GOOT: 15.15, BAL: 16.05 };
/** Gemeenschappelijke delen van beide gevels van 1: muur, vensters, pui, lijsten, bakgoot, balustrade. */
function h1Gevel(W, axes, piers, bays, { portiek = null, erker = null, rustL = [0, 1.0], rustR = [W - 1.0, W], extL = 0, extR = 0 }) {
  const L = -W / 2, R = W / 2, s = (v) => L + v, C = C1, Y = H1;
  // muur boven de pui met vensteropeningen
  const holes = [];
  for (const [i, u] of axes.entries()) {
    const w = 1.0;
    if (!(erker && i === erker.as)) holes.push(rect(s(u) - w / 2, Y.F1[0], s(u) + w / 2, Y.F1[1]));
    holes.push(rect(s(u) - w / 2, Y.F2[0], s(u) + w / 2, Y.F2[1]));
  }
  k.mat('pleister').slab(rect(L, Y.CORDTOP, R, Y.KROON), 0, WALL, C.wall, { holes });
  quoins(s(rustL[0]), s(rustL[1]), Y.CORDTOP, Y.KROON, C.quoin, C.joint);
  quoins(s(rustR[0]), s(rustR[1]), Y.CORDTOP, Y.KROON, C.quoin, C.joint);
  // vensters: verdieping (achtruits, onderkant achter het hek) en tweede verdieping
  for (const [i, u] of axes.entries()) {
    if (!(erker && i === erker.as)) stucWindow(s(u), Y.F1[0], Y.F1[1], 1.0, C, { sill: false });
    stucWindow(s(u), Y.F2[0], Y.F2[1], 1.0, C, { fronton: erker && i === erker.as, rows: 4 });
  }
  // tussenlijst onder de tweede verdieping
  k.mat('pleister').ledge(L + 0.02, R - 0.02, Y.F2[0] - 0.42, prof([[0.04, 0.08], [0.09, 0.07]]), C.trim, { ends: true });
  // erker voor de middentravee (rechthoekig, met balustrade erop)
  if (erker) {
    const [u0, u1] = erker.u, d = 0.75, z1 = WALL + d;
    k.mat('pleister');
    k.block(s(u0), Y.ERK[0] - 0.3, 0, s(u1), Y.ERK[0], z1 + 0.06, C.trim);
    k.block(s(u0) - 0.05, Y.ERK[1], 0, s(u1) + 0.05, Y.ERK[1] + 0.22, z1 + 0.1, C.trim);
    for (const uu of [u0, u0 + 0.12, u1 - 0.12]) k.block(s(uu), Y.ERK[0], WALL, s(uu) + 0.12, Y.ERK[1], z1, C.trim);
    for (const uu of [(2 * u0 + u1) / 3, (u0 + 2 * u1) / 3]) k.block(s(uu) - 0.05, Y.ERK[0], z1 - 0.08, s(uu) + 0.05, Y.ERK[1], z1, C.trim);
    k.block(s(u0), Y.ERK[0], z1 - 0.08, s(u0) + 0.12, Y.ERK[1], z1, C.trim);
    k.block(s(u1) - 0.12, Y.ERK[0], z1 - 0.08, s(u1), Y.ERK[1], z1, C.trim);
    k.block(s(u0), Y.ERK[0], z1 - 0.08, s(u1), Y.ERK[0] + 0.45, z1, C.trim); // borstwering
    const wx = (u1 - u0 - 0.24) / 3;
    for (let i = 0; i < 3; i++) {
      const a = u0 + 0.12 + i * wx;
      k.pane(s(a + wx / 2), Y.ERK[0] + 0.45, Y.ERK[1] - 0.05, wx - 0.1, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: Y.ERK[1] - 0.75, top: { cols: 2 }, frame: 0.05, z: z1 - 0.04 });
    }
    // zijwangen (glas) en vloer van het balkon
    k.mat('glas');
    for (const xx of [s(u0) + 0.01, s(u1) - 0.01]) k.add([[xx, Y.ERK[0] + 0.45, WALL], [xx, Y.ERK[0] + 0.45, z1 - 0.08], [xx, Y.ERK[1] - 0.05, z1 - 0.08], [xx, Y.ERK[1] - 0.05, WALL]], [[0, 1, 2, 3]], C.glass);
    railing(s(u0) + 0.05, s(u1) - 0.05, Y.ERK[1] + 0.22, Y.ERK[1] + 0.95, z1 + 0.02, C.iron);
    for (const xx of [s(u0) + 0.02, s(u1) - 0.02]) k.mat('ijzer').block(xx - 0.02, Y.ERK[1] + 0.22, WALL, xx + 0.02, Y.ERK[1] + 0.95, z1 + 0.04, C.iron);
  }
  // kroonlijst: architraaf, fries, consoles (modillons) en de fors uitkragende bakgoot
  k.mat('pleister');
  k.block(L - extL, Y.KROON, 0, R + extR, Y.KROON + 0.3, WALL + 0.08, C.trim);
  k.ledge(L - extL, R + extR, Y.KROON + 0.3, prof([[0.12, 0.06]]), C.trim, { ends: true });
  const n = Math.round(W / 0.55);
  for (let i = 0; i <= n; i++) {
    const x = L + 0.15 + ((W - 0.3) * i) / n;
    k.block(x - 0.08, Y.KROON + 0.36, WALL, x + 0.08, Y.GOOT - 0.32, WALL + 0.62, C.console);
    k.block(x - 0.06, Y.KROON + 0.3, WALL, x + 0.06, Y.KROON + 0.5, WALL + 0.3, C.console);
  }
  k.ledge(L - extL, R + extR, Y.GOOT - 0.32, prof([[0.7, 0.1], [0.82, 0.12], [0.88, 0.1]]), C.trim, { ends: true });
  // houten balustrade op de goot (wit): plint, balusters, leuning
  k.mat('schrijnwerk');
  const bz = WALL + 0.5;
  k.block(L - extL, Y.GOOT, bz - 0.06, R + extR, Y.GOOT + 0.12, bz + 0.06, C.trim);
  k.block(L - extL, Y.BAL - 0.1, bz - 0.07, R + extR, Y.BAL, bz + 0.07, C.trim);
  const nb = Math.round(W / 0.26);
  for (let i = 0; i <= nb; i++) { const x = L + 0.06 + ((W - 0.12) * i) / nb; k.block(x - 0.035, Y.GOOT + 0.12, bz - 0.035, x + 0.035, Y.BAL - 0.1, bz + 0.035, C.trim); }
  for (const x of [L + 0.1, R - 0.1, ...axes.slice(0, -1).map((u, i) => s((u + axes[i + 1]) / 2))]) k.block(x - 0.1, Y.GOOT, bz - 0.1, x + 0.1, Y.BAL + 0.05, bz + 0.1, C.trim);
  // dak achter de balustrade (plat, donker)
  k.mat('dak').add([[L, Y.GOOT - 0.05, WALL], [R, Y.GOOT - 0.05, WALL], [R, Y.GOOT - 0.05, -5], [L, Y.GOOT - 0.05, -5]], [[0, 3, 2, 1]], '55585a');
  // pui: penanten (stuc met zwart granieten voet en zware consoles), houten etalages met bovenlichten
  for (const [u0, u1] of piers) {
    k.mat('pleister').block(s(u0), Y.PLINT, 0, s(u1), Y.CORD, WALL + 0.16, C.trim);
    for (let x = s(u0) + 0.18; x < s(u1) - 0.1; x += 0.22) k.block(x - 0.01, Y.PLINT + 0.1, WALL + 0.16, x + 0.01, Y.BALK - 0.6, WALL + 0.17, C.joint);
    k.mat('steenplaat').block(s(u0) - 0.02, 0, 0, s(u1) + 0.02, Y.PLINT, WALL + 0.2, C.granite);
    // console: blok met een krul (twee trappen) onder de cordonlijst
    const xc = s((u0 + u1) / 2), cw = Math.min(0.55, (u1 - u0) * 0.7);
    k.mat('pleister');
    k.block(xc - cw / 2, Y.BALK - 1.3, WALL + 0.16, xc + cw / 2, Y.CORD, WALL + 0.34, C.console);
    k.block(xc - cw / 2 + 0.04, Y.BALK - 0.6, WALL + 0.34, xc + cw / 2 - 0.04, Y.CORD, WALL + 0.48, C.console);
    k.block(xc - cw / 2 - 0.04, Y.CORD - 0.25, WALL + 0.16, xc + cw / 2 + 0.04, Y.CORD, WALL + 0.55, C.console);
  }
  for (const [u0, u1] of bays) {
    k.mat('steenplaat').block(s(u0), 0, 0, s(u1), 0.55, WALL + 0.02, C.granite);
    shopGlass(s(u0), s(u1), 0.55, Y.BOVENL, C.wood, { cols: Math.max(1, Math.round((u1 - u0) / 2.3)), transom: Y.GLAS, topCols: Math.round((u1 - u0) / 0.6), frame: 0.09 });
    k.mat('schrijnwerk').block(s(u0), Y.BOVENL, 0, s(u1), Y.BALK, WALL + 0.06, C.wood);
  }
  if (portiek) {
    const [u0, u1] = portiek;
    k.mat('schrijnwerk').block(s(u0), Y.BOVENL, 0, s(u1), Y.BALK, WALL + 0.06, C.wood);
    k.pane(s((u0 + u1) / 2), 0.1, Y.BOVENL, u1 - u0, { colour: C.wood, glass: C.glass, cols: 2, transom: Y.GLAS, top: { cols: 4, rows: 2 }, panel: 1.0, panelColour: C.wood, frame: 0.1, z: WALL - 0.08 });
    k.mat('steenplaat').block(s(u0), 0, 0, s(u1), 0.1, WALL, '4a4b4d');
  }
  // fries met tandlijst en de cordonlijst; gietijzeren hek met penantjes erop
  k.mat('pleister');
  k.block(L - extL, Y.BALK, 0, R + extR, Y.CORD, WALL + 0.12, C.trim);
  for (let x = L - extL + 0.05; x < R + extR - 0.05; x += 0.16) k.block(x, Y.CORD - 0.16, WALL + 0.12, x + 0.08, Y.CORD - 0.04, WALL + 0.2, C.console);
  k.ledge(L - extL, R + extR, Y.CORD, prof([[0.3, 0.12], [0.45, 0.18], [0.5, 0.3]]), C.trim, { ends: true });
  railing(L - extL + 0.1, R + extR - 0.1, Y.CORDTOP, Y.HEK, WALL + 0.38, C.iron);
  for (const x of [L + 0.3, R - 0.3, ...piers.map(([a, b]) => s((a + b) / 2))]) k.mat('pleister').block(x - 0.16, Y.CORDTOP, WALL + 0.22, x + 0.16, Y.HEK + 0.05, WALL + 0.52, C.trim);
}

// Herestraatgevel (14,7 m, vijf traveeën; links = zuidhoek). Assen uit de terugprojectie (1,94/4,57/7,29/10,3/12,3 m
// vanaf de hoek), symmetrisch gezet (afstand 2,55 m). Pui: twee brede etalages, penanten met consoles, portiek midden.
const g1 = gevel('0014100010916228', [11.5, 173.1], [5.1, 159.8]);
{
  k.node('h1-voor');
  const W = g1.breedte;
  h1Gevel(W, [2.25, 4.8, 7.35, 9.9, 12.45], [[0, 1.0], [5.25, 6.25], [8.45, 9.45], [W - 1.0, W]], [[1.0, 5.25], [9.45, W - 1.0]],
    { portiek: [6.25, 8.45], erker: { as: 2, u: [6.2, 8.5] }, extR: 0.5 });
}
// Noordgevel (6,0 m, drie traveeën; links = de hoek). Assen 1,13/2,69/4,26 vanaf de hoek (terugprojectie), hier
// 1,35/2,9/4,45; één brede etalage met bovenlichten tussen de hoekpenant en een penant aan de westkant.
const g1n = gevel('0014100010916228', [5.1, 159.8], [-0.3, 162.4]);
{
  k.node('h1-noord');
  const W = g1n.breedte;
  h1Gevel(W, [1.4, 2.95, 4.5], [[0, 0.75], [W - 0.7, W]], [[0.75, W - 0.7]], { rustL: [0, 0.8], rustR: [W - 0.7, W], extL: 0.5 });
}

// ── Herestraat 3 (BAG 0014100010916230; OSM: sieraden): donkere grijsbruine baksteen; pui met zwarte fascia, één
//    breed driedelig venster (wit kozijn), daarboven een hoge rondboogloggia met balkonhek; getrapte
//    baksteenfries en een vlakke borstwering. Gezien: rand van de hoekfoto van 1 (2010, schuin) en 2012
//    (straatbeeld). Hoogtes uit de terugprojectie (3D BAG 10,7 m). ──
const g3 = gevel('0014100010916230', [13.7, 177.3], [11.5, 173.0]);
{
  k.node('h3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4b3f38', dark: '2d2622', frame: 'efede6', glass: '2a3034', black: '1b1c1e', iron: '1d1e1f', stone: '8d8a84' };
  const PUI = 3.6, W1 = [4.25, 6.34], WX = [0.9, 3.4], AR = [1.15, 3.75], ARY = 7.1, SPR = 8.1, TOP = 10.95;
  const arc = (() => { const pts = []; const cx = s((AR[0] + AR[1]) / 2), hw = (AR[1] - AR[0]) / 2; for (let i = 0; i <= 10; i++) { const a = Math.PI - (Math.PI * i) / 10; pts.push([cx + Math.cos(a) * hw, SPR + Math.sin(a) * hw]); } return pts; })();
  const archHole = [[s(AR[0]), ARY], [s(AR[1]), ARY], ...arc.slice().reverse()];
  k.mat('baksteen').slab(rect(L, PUI, R, TOP - 0.6), 0, WALL, C.brick, { holes: [rect(s(WX[0]), W1[0], s(WX[1]), W1[1]), archHole] });
  // loggia: achterwand, boogrand (rollaag), hek
  k.mat('baksteen').block(s(AR[0]), ARY, -0.6, s(AR[1]), SPR + 1.4, -0.5, C.dark);
  k.add([[s(AR[0]), ARY, -0.5], [s(AR[1]), ARY, -0.5], [s(AR[1]), ARY, WALL], [s(AR[0]), ARY, WALL]], [[0, 1, 2, 3]], '3a332e');
  k.arch(s((AR[0] + AR[1]) / 2), SPR, AR[1] - AR[0] + 0.02, (AR[1] - AR[0]) / 2, 0.12, WALL, WALL + 0.03, '574a42', { n: 12 });
  railing(s(AR[0]) + 0.05, s(AR[1]) - 0.05, ARY, ARY + 0.85, WALL + 0.04, C.iron, { step: 0.12 });
  k.pane(s((AR[0] + AR[1]) / 2), ARY + 0.05, SPR + 0.4, 1.4, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07, z: -0.5 });
  // venster op de verdieping: driedelig met bovenlicht, natuurstenen lekdorpel
  k.pane(s((WX[0] + WX[1]) / 2), W1[0], W1[1], WX[1] - WX[0], { colour: C.frame, glass: C.glass, cols: 3, transom: 5.75, top: { cols: 3 }, frame: 0.08 });
  k.mat('natuursteen').block(s(WX[0]) - 0.08, W1[0] - 0.1, 0, s(WX[1]) + 0.08, W1[0], WALL + 0.06, C.stone);
  k.mat('baksteen').arch(s((WX[0] + WX[1]) / 2), W1[1], WX[1] - WX[0] + 0.1, 0.05, 0.22, WALL, WALL + 0.02, '43372f');
  // getrapte fries (uitkragende lagen met tandjes) en borstwering
  k.mat('baksteen');
  for (let x = L + 0.1; x < R - 0.1; x += 0.24) k.block(x, TOP - 1.0, WALL, x + 0.12, TOP - 0.8, WALL + 0.08, C.dark);
  k.ledge(L, R, TOP - 0.8, prof([[0.06, 0.1], [0.12, 0.1]]), C.brick, { ends: true });
  k.block(L, TOP - 0.6, 0, R, TOP, WALL + 0.04, C.brick);
  k.mat('natuursteen').block(L - 0.02, TOP - 0.06, 0, R + 0.02, TOP + 0.04, WALL + 0.1, C.stone);
  // pui: zwarte fascia met witte letters PANDORA (OSM), zwarte penanten, glas
  k.mat('steenplaat');
  k.block(L, 2.45, 0, R, PUI, WALL + 0.12, C.black);
  k.block(L, 0, 0, s(0.3), 2.45, WALL + 0.1, C.black);
  k.block(s(W - 0.3), 0, 0, R, 2.45, WALL + 0.1, C.black);
  merkBord(k, 'Pandora', { x: 0, y: 2.7, z: WALL + 0.12, w: 2.6, h: 0.42, tekst: 'PANDORA', bord: false, fg: 'f2f2ee', depth: 0.03 });
  shopGlass(s(0.3), s(1.4), 0, 2.45, C.black, { cols: 1, frame: 0.05 });
  shopGlass(s(1.4), s(W - 0.3), 0, 2.45, C.black, { cols: 2, frame: 0.05 });
}

// ── Herestraat 7 (BAG 0014100010944511; niet in de plaklijst, wel meegenomen om de winkelpui): rijksmonument 485767,
//    mahoniehouten winkelpui 1912 (J.L. van Wissen) met een gebogen etalage op een zwart basement, messing roeden en
//    een naambalk in zwart glas met gouden letters over de onderdoorgang Koude Gat, de etalage en de deur (in 5).
//    Boven: wit pleister met paren draairamen. Gezien: Commons 2010 frontaal (pose rms 12 px, fov vast 42,5°). ──
const C7 = { wall: 'eeece6', trim: 'f4f2ec', frame: 'f5f4f0', glass: '2a3034', mahog: '5a2e1e', mahogD: '3f1f14', black: '1a1a1b', base: '4a4c4f', gold: 'c9a64a', soffit: '3a2a20' };
const P7 = { BASE: 0.9, GLAS: 3.85, NB: [3.85, 4.45], LIJST: 4.65, F1: [4.7, 6.3], GOOT: 7.9, TOP: 9.7 }; // ronde 2: naambalk lager/smaller (foto: zwart glas 4,0–4,45)
const g7 = gevel('0014100010944511', [18.4, 186.3], [15.2, 180.1]);
{
  k.node('h7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, C = C7, Y = P7;
  const PASS = [0, 3.6];
  // muur boven de pui met vier paren draairamen (u uit de terugprojectie: 0,55–1,78, 2,75–3,89, 4,8–5,8)
  const WIN = [[0.55, 1.78], [2.75, 3.89], [4.8, 5.85]];
  k.mat('pleister').slab(rect(L, Y.LIJST, R, Y.GOOT), 0, WALL, C.wall, { holes: WIN.map(([a, b]) => rect(s(a), Y.F1[0], s(b), Y.F1[1])) });
  for (const [a, b] of WIN) {
    k.pane(s((a + b) / 2), Y.F1[0], Y.F1[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.95, top: { cols: 2 }, frame: 0.07 });
    k.mat('pleister').block(s(a) - 0.06, Y.F1[0] - 0.07, 0, s(b) + 0.06, Y.F1[0], WALL + 0.06, C.trim);
  }
  // tweede laag (geschat): kleinere vensters, kroonlijst en pannendak
  for (const [a, b] of WIN) k.pane(s((a + b) / 2), 6.95, 7.6, b - a - 0.2, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
  k.mat('pleister').ledge(L, R, Y.GOOT - 0.1, prof([[0.08, 0.1], [0.2, 0.12], [0.3, 0.1]]), C.trim, { ends: true });
  roofBack(L, R, Y.GOOT + 0.22, Y.TOP, 3.5, '6c4a3c', { uit: 0.3 });
  // onderdoorgang Koude Gat: open, met een donkere houten zoldering en de zijwand van de etalage
  k.mat('schrijnwerk').block(s(PASS[0]), Y.NB[0] - 0.15, -3.0, s(PASS[1]), Y.NB[0], WALL, C.soffit);
  k.mat('pleister').block(s(PASS[0]) - 0.05, 0, -3.0, s(PASS[0]) + 0.05, Y.NB[0], WALL + 0.02, C.wall);
  k.mat('pleister').block(s(PASS[1]) - 0.1, 0, -3.0, s(PASS[1]), Y.NB[0], WALL - 0.4, 'd8d3c8');
  // gebogen etalage: basement (zwart, ronde hoek naar de doorgang), mahonie stijlen, messing roeden, glas
  const E0 = PASS[1], E1 = W, ZF = WALL + 0.05, RC = 0.55; // hoek met straal RC aan de doorgangskant
  const curve = []; for (let i = 0; i <= 4; i++) { const a = (Math.PI / 2) * (i / 4); curve.push([s(E0) + RC - RC * Math.cos(a), ZF - RC + RC * Math.sin(a)]); }
  const front = [[s(E0), ZF - RC - 0.6], ...curve, [s(E1), ZF]];
  const seg = (y0, y1, mat, col, dz = 0) => {
    for (let i = 0; i < front.length - 1; i++) {
      const [xa, za] = front[i], [xb, zb] = front[i + 1];
      k.mat(mat).add([[xa, y0, za + dz], [xb, y0, zb + dz], [xb, y1, zb + dz], [xa, y1, za + dz]], [[0, 1, 2, 3]], col);
    }
  };
  seg(0, Y.BASE - 0.05, 'steenplaat', C.base, 0.04);
  seg(Y.BASE - 0.05, Y.BASE + 0.08, 'schrijnwerk', C.mahog, 0.05);
  seg(Y.BASE + 0.08, Y.GLAS, 'glas', '26302f', -0.02);
  seg(Y.GLAS, Y.NB[0], 'schrijnwerk', C.mahogD, 0.03);
  // basement-vensters (klein, met ronding) en stijlen/roeden
  for (const [a, b] of [[E0 + 0.8, E0 + 1.6], [E0 + 1.9, W - 0.4]]) k.mat('glas').add([[s(a), 0.25, ZF + 0.05], [s(b), 0.25, ZF + 0.05], [s(b), Y.BASE - 0.2, ZF + 0.05], [s(a), Y.BASE - 0.2, ZF + 0.05]], [[0, 1, 2, 3]], '2b2f30');
  for (const [x, z] of [front[0], front[2], front[4], front[5], [s((E0 + RC + E1) / 2), ZF], [s(E1) - 0.06, ZF]]) k.mat('schrijnwerk').block(x - 0.04, Y.BASE, z - 0.04, x + 0.04, Y.GLAS, z + 0.06, C.mahog);
  for (const [x, z] of [front[1], front[3]]) k.mat('ijzer').block(x - 0.012, Y.BASE, z - 0.01, x + 0.012, Y.GLAS, z + 0.06, 'b48a3c');
  // zijwand van de etalage in de doorgang
  k.mat('schrijnwerk').block(s(E0) - 0.04, 0, ZF - RC - 0.6, s(E0) + 0.04, Y.GLAS, ZF - RC + 0.02, C.mahog);
  // naambalk: zwart glas met gouden letters, mahonie lijsten; boven de etalage een uitbuiging
  k.mat('schrijnwerk');
  k.block(L, Y.NB[0], 0, R, Y.NB[1] + 0.2, WALL + 0.1, C.mahog);
  k.block(s(E0) + 0.4, Y.NB[0] - 0.05, WALL + 0.1, R, Y.NB[1] + 0.05, WALL + 0.3, C.mahog);
  k.ledge(L, R, Y.NB[1] + 0.2, prof([[0.18, 0.06], [0.24, 0.06]]), C.mahogD, { ends: true });
  k.mat('steenplaat').block(s(0.15), 3.97, WALL + 0.1, s(PASS[1] - 0.1), 4.32, WALL + 0.12, C.black);
  k.mat('steenplaat').block(s(E0 + 0.5), 3.97, WALL + 0.3, R - 0.05, 4.32, WALL + 0.32, C.black);
  // gouden letters in de naambalk (Commons 2010): SCHOENENMAGAZIJN boven de doorgang, FIRMA K.T. MEIER boven de etalage
  k.mat('neon');
  letters(k, 'SCHOENENMAGAZIJN', s(PASS[1] / 2), 4.145, WALL + 0.12, 2.6, 0.2, { font: 'alfaslab', colour: C.gold, depth: 0.015 });
  letters(k, 'FIRMA K.T. MEIER', (s(E0 + 0.5) + R - 0.05) / 2, 4.145, WALL + 0.32, Math.min(2.2, R - 0.05 - s(E0 + 0.5) - 0.2), 0.2, { font: 'alfaslab', colour: C.gold, depth: 0.015 });
  // de doorgang zelf: de BAG-schil sluit hem af, dus een donkere tunnelwand met de lichte boog naar de Vismarkt
  k.mat('pleister').slab(rect(s(PASS[0]) + 0.05, 0, s(PASS[1]) - 0.1, Y.NB[0] - 0.15), 0.0, 0.02, '2f2c29', { holes: [[[s(0.7), 0.05], [s(2.4), 0.05], ...k.roundTop(s(1.55), 1.8, 1.7, { rise: 0.7 }).reverse()]] });
  k.mat('pleister').slab([[s(0.7), 0.05], [s(2.4), 0.05], ...k.roundTop(s(1.55), 1.8, 1.7, { rise: 0.7 }).reverse()], -0.02, 0.0, '8e9294', { sides: false });
}

// ── Herestraat 5 (BAG 0014100010958780, adressen 5 en 7): smalle witte gevel (3,2 m). Pui: de mahoniehouten deur
//    en het laatste stuk naambalk ("TELEPH. No 1733") van de pui van 7, rechts een donkere winkelpui. Verdieping:
//    één venster; daarboven een houten bovenbouw met drie raampjes onder een overstek op klossen; daarachter een
//    hogere witte muur. Gezien: rand van de foto's van 7 (2010) en van de hoekfoto van 1 (2010, ver weg). ──
const g5 = gevel('0014100010958780', [15.2, 180.1], [13.7, 177.3]);
{
  k.node('h5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, C = C7, Y = P7;
  const BAND = [6.8, 8.7], BW = [7.1, 7.85];
  k.mat('pleister').slab(rect(L, Y.LIJST, R, BAND[0]), 0, WALL, C.wall, { holes: [rect(s(0.35), Y.F1[0], s(1.45), Y.F1[1])] });
  k.pane(s(0.9), Y.F1[0], Y.F1[1], 1.1, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.95, top: { cols: 2 }, frame: 0.07 });
  k.pane(s(2.3), Y.F1[0], Y.F1[1], 0.9, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07, z: WALL + 0.005 });
  // houten bovenbouw: borstwering, raamband, overstek op klossen
  k.mat('schrijnwerk');
  k.block(L, BAND[0], 0, R, BW[0], WALL + 0.25, 'e9e5d9');
  k.block(L, BW[1], 0, R, BAND[1] - 0.35, WALL + 0.25, 'e9e5d9');
  for (let i = 0; i < 3; i++) { const a = 0.2 + i * 0.95; k.pane(s(a + 0.4), BW[0], BW[1], 0.8, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, z: WALL + 0.2 }); }
  for (const u of [0.15, 1.1, 2.1, W - 0.15]) k.block(s(u) - 0.05, BAND[0] - 0.35, WALL, s(u) + 0.05, BAND[0], WALL + 0.3, 'e9e5d9');
  k.block(L - 0.05, BAND[1] - 0.35, 0, R + 0.05, BAND[1] - 0.2, WALL + 0.6, 'e9e5d9');
  roofBack(L - 0.05, R + 0.05, BAND[1] - 0.2, BAND[1] + 0.9, 1.6, '5a5650', { uit: 0.45 });
  k.mat('pleister').block(L, BAND[1] + 0.3, -1.8, R, 10.0, -1.6, C.wall);
  roofBack(L, R, 10.0, 11.0, 4.0, '5a5650', { uit: -1.75 });
  // pui: deur van de pui van 7 (mahonie), witte tegels, donkere winkelpui
  k.mat('schrijnwerk');
  k.block(L, Y.NB[0], 0, s(1.35), Y.NB[1] + 0.2, WALL + 0.1, C.mahog);
  k.ledge(L, s(1.35), Y.NB[1] + 0.2, prof([[0.18, 0.06], [0.24, 0.06]]), C.mahogD, { ends: true });
  k.mat('steenplaat').block(L + 0.05, Y.NB[0] + 0.12, WALL + 0.1, s(1.3), Y.NB[1] - 0.1, WALL + 0.12, C.black);
  k.mat('neon');
  letters(k, 'TELEPH. No 1733', s(0.67), Y.NB[0] + 0.42, WALL + 0.12, 1.15, 0.2, { font: 'alfaslab', colour: C.gold, depth: 0.015 });
  k.pane(s(0.5), 0.12, Y.NB[0], 0.95, { colour: C.mahog, glass: C.glass, cols: 1, transom: 2.75, top: { cols: 1 }, panel: 1.0, panelColour: C.mahogD, frame: 0.09, z: WALL - 0.06 });
  k.mat('pleister').block(s(0.98), 0, 0, s(1.35), Y.NB[0], WALL, 'f0efea');
  k.mat('steenplaat');
  k.block(s(1.35), 3.3, 0, R, Y.LIJST, WALL + 0.12, '2a2b2d');
  k.block(s(W - 0.2), 0, 0, R, 3.3, WALL + 0.1, '2a2b2d');
  merkBord(k, 'Richie Sneakers', { x: s(2.27), y: 3.82, z: WALL + 0.12, w: 1.5, h: 0.36, tekst: 'RICHIE SNEAKERS', bord: false, fg: 'eeeeea', font: 'bebas', depth: 0.03 });
  shopGlass(s(1.35), s(W - 0.2), 0, 3.3, '1e1f21', { cols: 1, frame: 0.05 });
}

// ── Oostwand. Herestraat 6 (BAG 0014100010927651; OSM: snackbar): glad wit pleister, twee assen, drie lagen boven
//    een donkere, iets terugliggende pui. Gezien: rand van de foto's van 4 (2014, 2023) en van 8/10 (2023),
//    straatbeeld 2012; vensterhoogtes van de 1e/2e laag teruggeprojecteerd (± 0,4 m), rest geschat. ──
const g6 = gevel('0014100010927651', [23.0, 175.3], [24.8, 179.0]);
{
  k.node('h6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eceae4', trim: 'f4f3ee', frame: 'f2f1ec', glass: '2a3034', dark: '1d1e20' };
  const PUI = 4.2, AX = [1.15, 2.95], FL = [[4.75, 6.3], [7.4, 9.0], [10.0, 11.4]], CORN = 12.6, TOP = 13.86;
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.wall, { holes: FL.flatMap(([a, b]) => AX.map((u) => rect(s(u) - 0.5, a, s(u) + 0.5, b))) });
  for (const [a, b] of FL) for (const u of AX) {
    k.pane(s(u), a, b, 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: b - 0.45, top: { cols: 2 }, frame: 0.07 });
    k.mat('pleister');
    k.block(s(u) - 0.62, a - 0.08, 0, s(u) + 0.62, a, WALL + 0.07, C.trim);
    k.block(s(u) - 0.62, b, WALL, s(u) + 0.62, b + 0.18, WALL + 0.05, C.trim);
  }
  k.mat('pleister');
  k.ledge(L, R, CORN, prof([[0.05, 0.1], [0.14, 0.12], [0.26, 0.14]]), C.trim, { ends: true });
  k.block(L, CORN + 0.36, 0, R, TOP, WALL + 0.04, C.wall);
  k.block(L - 0.02, TOP - 0.08, 0, R + 0.02, TOP, WALL + 0.1, C.trim);
  // pui: witte fascia, donkere iets terugliggende etalage met deur
  k.block(L, 3.4, 0, R, PUI, WALL + 0.04, C.trim);
  k.mat('steenplaat').block(L, 0, 0, s(0.25), 3.4, WALL + 0.02, C.dark);
  merkBord(k, 'La Bamba 2.0', { x: 0, y: 3.45, z: WALL + 0.04, w: 1.9, h: 0.4, tekst: 'LA BAMBA 2.0', bord: false, fg: '2a2c2f', font: 'archivoBlack', depth: 0.03 });
  shopGlass(s(0.25), s(1.4), 0, 3.4, C.dark, { cols: 1, frame: 0.06, z: WALL - 0.08 });
  shopGlass(s(1.4), R, 0, 3.4, C.dark, { cols: 2, frame: 0.06, z: WALL - 0.08 });
}

// ── Herestraat 8 (BAG 0014100010913493; OSM: sieraden) en 10 (BAG 0014100010948908; OSM: kleding): één modern blok
//    met lichte verticale beplating boven een doorlopende zwarte luifelbalk; een band vierkante ramen. 8: lichte
//    etalage; 10: zwarte kozijnen, hogere zwarte fascia, zwarte penant met het huisnummer. Gezien: Commons 2023
//    (pose rms 11 px, fov aangenomen 46°): pui, fascia en het onderste deel van de beplating; de ramenband en de
//    bovenkant zijn geschat (3D BAG 14,1–14,2 m). ──
const CL = { clad: 'dfe1e0', batten: 'd2d5d5', frame: 'f2f2ef', glass: '2a3034', black: '161718', white: 'f1f0ec', grey: '9b9fa2' };
const cladding = (L, R, y0, y1, winRows, winXs) => {
  k.mat('pleister').slab(rect(L, y0, R, y1), 0, WALL, CL.clad, { holes: winRows.flatMap(([a, b]) => winXs.map(([p, q]) => rect(p, a, q, b))) });
  for (let x = L + 0.15; x < R - 0.05; x += 0.3) {
    let segs = [[y0, y1]];
    for (const [a, b] of winRows) if (winXs.some(([p, q]) => x > p - 0.03 && x < q + 0.03)) segs = segs.flatMap(([c, d]) => [[c, Math.min(d, a)], [Math.max(c, b), d]]);
    for (const [c, d] of segs) if (d - c > 0.05) k.block(x - 0.012, c, WALL, x + 0.012, d, WALL + 0.008, CL.batten);
  }
  for (const [a, b] of winRows) for (const [p, q] of winXs) k.pane((p + q) / 2, a, b, q - p, { colour: CL.frame, glass: CL.glass, cols: 1, frame: 0.06, z: WALL - 0.04 });
  k.mat('ijzer').block(L - 0.01, y1, 0, R + 0.01, y1 + 0.1, WALL + 0.06, CL.grey);
};
const ROWS = [[7.0, 8.2], [10.0, 11.2]], CTOP = 13.9;
const g8 = gevel('0014100010913493', [24.8, 179.0], [26.7, 182.7]);
{
  k.node('h8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  cladding(L, R, 3.82, CTOP, ROWS, [[s(0.7), s(1.8)], [s(2.4), s(3.5)]]);
  k.mat('steenplaat').block(L, 3.26, 0, R, 3.82, WALL + 0.25, CL.black);
  // SWAROVSKI: witte letters met de zwaan op de zwarte luifelbalk (Commons 2023)
  merkBord(k, 'Swarovski', { x: 0.25, y: 3.38, z: WALL + 0.25, w: 2.2, h: 0.36, tekst: 'SWAROVSKI', bord: false, fg: 'f4f4f0', depth: 0.03 });
  k.mat('neon');
  zwaan(k, -1.1, 3.52, WALL + 0.25, 0.36, 'f4f4f0', 0.03);
  k.mat('pleister').block(L, 0, 0, s(0.3), 3.26, WALL + 0.04, CL.white);
  k.mat('steenplaat').block(s(W - 0.12), 0, 0, R, 3.26, WALL + 0.06, CL.black);
  shopGlass(s(0.3), s(W - 0.12), 0, 3.26, 'e8e8e4', { cols: 2, frame: 0.05, glass: '30383b' });
}
const g10 = gevel('0014100010948908', [26.7, 182.7], [29.6, 188.5]);
{
  k.node('h10-voor');
  const W = g10.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  cladding(L, R, 4.15, CTOP, ROWS, [[s(0.6), s(1.7)], [s(2.4), s(3.5)], [s(4.2), s(5.3)]]);
  k.mat('steenplaat');
  k.block(L, 3.26, 0, R, 4.15, WALL + 0.25, CL.black); // ronde 4: fascia-bovenkant 4,15 (terugprojectie 2023)
  k.block(s(W - 0.45), 0, 0, R, 3.26, WALL + 0.1, CL.black);
  // Levi's: rode 'batwing' met witte letters op de fascia en als uithangbord boven Swarovski (Commons 2023)
  k.mat('neon');
  batwing(k, s(2.0), 3.7, WALL + 0.25, 1.15, 0.62, 'c8202a', 0.05);
  letters(k, "Levi's", s(2.0), 3.76, WALL + 0.3, 0.85, 0.3, { font: 'archivoBlack', colour: 'f4f4f0', depth: 0.02 });
  merkUithang(k, "Levi's", { x: L + 0.3, y: 5.0, z: WALL, w: 0.9, h: 0.45, d: 0.06, uit: 0.15, bg: 'c8202a', fg: 'f4f4f0', font: 'archivoBlack', frac: 0.55 });
  k.mat('neon').sign('10', s(W - 0.22), 2.3, WALL + 0.1, { font: archivo, size: 0.14, depth: 0.01, colour: 'f4f4f0', fit: 0.25, curveSegments: 1 });
  shopGlass(L, s(1.6), 0, 3.26, CL.black, { cols: 1, frame: 0.06 });
  shopGlass(s(1.6), s(3.2), 0, 3.26, CL.black, { cols: 1, frame: 0.06 });
  shopGlass(s(3.2), s(W - 0.45), 0, 3.26, CL.black, { cols: 2, frame: 0.06 });
}

save('herestraat-12', k, [
  { knoop: 'h1-voor', bag: '0014100010916228', gevel: g1 },
  { knoop: 'h1-noord', bag: '0014100010916228', gevel: g1n },
  { knoop: 'h3-voor', bag: '0014100010916230', gevel: g3 },
  { knoop: 'h5-voor', bag: '0014100010958780', gevel: g5 },
  { knoop: 'h7-voor', bag: '0014100010944511', gevel: g7 },
  { knoop: 'h6-voor', bag: '0014100010927651', gevel: g6 },
  { knoop: 'h8-voor', bag: '0014100010913493', gevel: g8 },
  { knoop: 'h10-voor', bag: '0014100010948908', gevel: g10 },
], { bron: 'docs/panden/herestraat-12.md', append: true });
for (const [n, g] of Object.entries({ g1, g1n, g3, g5, g7, g6, g8, g10 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
