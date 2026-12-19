// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt 48, 49 en 50a (oostelijk deel van de noordwand). Bakken: node scripts/bake/grote-markt-48-50.mjs
// → public/models/grote-markt-48-50.glb + public/models/placements.json. Bronnen en maten: docs/panden/grote-markt-48-50.md.
// Per gevel één knoop; assen: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog vanaf de stoep,
// z naar buiten (0 = gevellijn). De BAG-schil blijft erachter staan (src/panden.js).
import { createKit, steppedProfile, rectProfile, gableOutline } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();

const WALL = 0.14;
// glas weerspiegelt overdag de lucht: lichter blauw dan het pilootgrijs (foto's)
const GL = '7388a8';
const _pane = k.pane;
k.pane = (x, y0, y1, w, o = {}) => _pane(x, y0, y1, w, { glass: GL, ...o });
const C = {
  white: 'f1eee8', plaster: 'e9e6df', plasterShade: 'd6d1c4', cream: 'e6dfd0', stone: '8d8b86', stoneDark: '5d5b58',
  iron: '1c1c1c', black: '1d1d1f', glass: '1d2326', tile: '6e3a2c', tileDark: '5a2f24',
  brick48: '48312d', brick48Light: '5c4039', mortarNote: 'a48c7c',
  yellow: 'c9a85a', yellowBand: '8a5240', yellowArch: 'b08f4a', pui50: '2a2d31',
  purple: '6b2be0',
};

// ───────────────────────── Grote Markt 48 ─────────────────────────
// BAG 0014100010934654, gevel 6,9 m. Donkerbruine baksteen met witte aanzetblokken boven de ramen, 2 verdiepingen
// (3 assen) onder een consolelijst en een mansardekap met dakkapel-geveltje. Maten uit Commons 63502891 (2016,
// 70 px/m op de gevelbreedte; hoogtes met stoep als nul). Hoge donkere pui (6,0 m). Het RCE-"1669-halsgevel" uit
// de straatref is de rode buur (GM47), niet dit pand.
const g48 = gevel('0014100010934654', [40.8, 153.7], [34.6, 156.8]);
{
  k.node('gm48-voor');
  const W = g48.breedte, X = (u) => u - W / 2, c = W / 2;
  const bays = [1.5, 3.45, 5.4], ww = 1.35;
  const rows = [[6.5, 9.3], [10.7, 13.3]];
  const CORN = 14.1;
  // baksteen boven de pui, met raamgaten
  const holes = [];
  for (const [y0, y1] of rows) for (const u of bays) holes.push(rect(X(u - ww / 2), y0, X(u + ww / 2), y1));
  k.mat('baksteen').slab(rect(X(0), 6.0, X(W), CORN), 0, WALL, C.brick48, { holes });
  // lichtere rollaag/zaagtand-band boven elk raam en witte aanzetblokken
  for (const [y0, y1] of rows) for (const u of bays) {
    k.mat('baksteen').arch(X(u), y1 + 0.03, ww + 0.1, 0, 0.3, WALL - 0.005, WALL + 0.012, C.brick48Light);
    k.mat('natuursteen');
    for (const du of [-ww / 2 - 0.12, 0, ww / 2 - 0.08]) k.block(X(u + du), y1 + 0.03, 0, X(u + du + 0.2), y1 + 0.33, WALL + 0.03, C.white);
    k.block(X(u - ww / 2 - 0.05), y0 - 0.1, 0, X(u + ww / 2 + 0.05), y0, WALL + 0.07, '6b6863'); // dorpel
    // raam: twee schuiframen met kleine ruitjes in het bovenlicht
    k.pane(X(u), y0, y1, ww, { cols: 2, rows: 2, transom: y1 - 0.6, top: { cols: 1, rows: 1 }, colour: C.white, frame: 0.09, glass: '2f3a3a' });
  }
  // donkere pui: stijlen, tegelband, etalage, zwarte deur rechts, fries
  const puiHoles = [rect(X(0.55), 0.45, X(5.3), 3.9), rect(X(5.55), 0.2, X(6.55), 3.9)];
  k.mat('schrijnwerk').slab(rect(X(0), -0.3, X(W), 6.0), 0, WALL + 0.06, C.black, { holes: puiHoles });
  k.block(X(0), 3.9, 0, X(W), 4.45, WALL + 0.1, '5a4636'); // geglazuurde tegelband
  for (let i = 0; i < 14; i++) k.block(X(0.15 + i * 0.47), 4.0, WALL + 0.1, X(0.15 + i * 0.47 + 0.3), 4.35, WALL + 0.13, i % 2 ? '8a6a46' : '3d3126');
  k.block(X(0), 4.45, 0, X(W), 4.55, WALL + 0.14, C.black);
  k.block(X(-0.05), 5.7, 0, X(W + 0.05), 6.0, WALL + 0.2, C.black); // fries/kroonlijst van de pui
  k.mat('natuursteen'); letters(k, 'SCOTCH & SODA', X(3.2), 4.95, WALL + 0.1, 2.6, 0.3, { font: 'playfair', colour: 'c9b27a', depth: 0.015 }); // huisstijl: schreefkapitalen, ruim gespatieerd (brandStyles serif); goud op zwart zoals op Commons 63502891
  k.pane(X(2.9), 0.45, 3.9, 4.75, { cols: 3, rows: 1, colour: C.black, frame: 0.1, z: 0.05, glass: '2a2623' });
  k.pane(X(6.05), 0.2, 3.9, 1.0, { cols: 1, rows: 1, panel: 1.6, panelColour: C.black, colour: C.black, frame: 0.08, z: 0.05 });
  // consolelijst
  k.mat('natuursteen');
  k.ledge(X(-0.05), X(W + 0.05), CORN, steppedProfile([[0.3, 0.1], [0.46, 0.12], [0.56, 0.08]]), C.cream);
  for (let u = 0.2; u < W - 0.1; u += 0.55) k.block(X(u), CORN - 0.45, 0, X(u + 0.16), CORN, 0.3, C.cream);
  k.block(X(0), CORN - 0.45, 0, X(W), CORN - 0.38, WALL + 0.05, C.cream);
  // mansardekap: voorvlak met pannen en dakkapel-gevel
  {
    const y0 = CORN + 0.3, ym = 15.9, y1 = 16.5, z0 = 0.5, zm = -0.25, z1 = -1.8, xl = X(-0.05), xr = X(W + 0.05);
    k.mat('dak');
    // steile onderhelling (mansarde) en flauwe bovenhelling; de zijkanten zijn gesloten
    k.add([[xl, y0, z0], [xr, y0, z0], [xr, ym, zm], [xl, ym, zm]], [[0, 1, 2, 3]], C.tile);
    k.add([[xl, ym, zm], [xr, ym, zm], [xr, y1, z1], [xl, y1, z1]], [[0, 1, 2, 3]], C.tile);
    k.add([[xl, y0, z0], [xl, ym, zm], [xl, y1, z1], [xl, y0, z1]], [[0, 1, 2, 3]], C.tileDark);
    k.add([[xr, y0, z0], [xr, y0, z1], [xr, y1, z1], [xr, ym, zm]], [[0, 1, 2, 3]], C.tileDark);
    // dakkapel-geveltje: baksteen met witte rand en rondboogvenster
    const dw = 2.0, top = 16.9;
    k.mat('natuursteen').slab(gableOutline('hals', { x0: X(c - dw / 2 - 0.1), x1: X(c + dw / 2 + 0.1), y0: CORN + 0.3, top: top + 0.1, neck: dw + 0.2, cap: 0.7 }), 0.36, 0.5, C.white);
    const win = [[X(c - 0.5), 14.95], [X(c + 0.5), 14.95], ...k.roundTop(X(c), 16.0, 1.0, { rise: 0.5 }).reverse()];
    k.mat('baksteen').slab(gableOutline('hals', { x0: X(c - dw / 2), x1: X(c + dw / 2), y0: CORN + 0.3, top, neck: dw - 0.1, cap: 0.6 }), 0.4, 0.54, C.brick48, { holes: [win] });
    k.pane(X(c), 14.95, 16.0, 1.0, { cols: 2, rows: 2, colour: C.white, frame: 0.08, z: 0.42, arched: 0.5 });
    for (const s of [-1, 1]) k.mat('natuursteen').block(X(c + s * 1.05) - 0.12, CORN + 0.2, 0.1, X(c + s * 1.05) + 0.12, CORN + 0.9, WALL + 0.1, C.white);
  }
  // regenpijp links
  k.mat('ijzer').rod([X(0.1), 0.2, WALL + 0.12], [X(0.1), CORN - 0.1, WALL + 0.12], 0.04, '9a9a9a');
}

// ───────────────────────── Grote Markt 49 ─────────────────────────
// BAG 0014100010913494, gevel 7,7 m. Wit gepleisterd, neogotische spitsboogvensters met kruisbloem, groot
// glas-in-loodvenster (achthoeken) op de eerste verdieping, bladfries, kroonlijst. Maten: Commons 56998346
// (2017, frontaal, 138 px/m op de BAG-breedte; stoep = 0). Pui = Telfort-winkel (nu), met witte reclameplaat.
const g49 = gevel('0014100010913494', [34.6, 156.8], [27.7, 160.3]);
{
  k.node('gm49-voor');
  const W = g49.breedte, X = (u) => u - W / 2, c = W / 2;
  const pw = 0.6; // pilasters (begane grond en eerste verdieping)
  const winU = [1.74, 3.95, 6.16].map((u) => u * (W / 7.7)); // spitsboogassen
  const pwin = { yb: 10.0, ys: 11.1, w: 1.4 };
  const holes = [];
  holes.push(rect(X(0.69), 0.25, X(1.5), 2.8)); // deur links
  holes.push(rect(X(2.0), 0.3, X(7.2), 2.9)); // etalage
  holes.push(rect(X(1.0), 5.6, X(7.0), 8.75)); // glas-in-loodvenster
  for (const u of winU) holes.push(pointed(X(u), pwin.yb, pwin.ys, pwin.w));
  k.mat('pleister').slab(rect(X(0), -0.3, X(W), 13.65), 0, WALL, C.plaster, { holes });
  // pui: deur (matglas), etalage, reclameplaat, pilasters, plint
  k.mat('natuursteen').block(X(0), -0.4, 0, X(W), 0.25, WALL + 0.05, C.stoneDark);
  k.pane(X(1.1), 0.25, 2.8, 0.81, { cols: 1, rows: 1, colour: C.white, frame: 0.07, z: 0.05, glass: '8a929a' });
  k.pane(X(4.6), 0.3, 2.9, 5.2, { cols: 4, rows: 1, colour: 'e6e6e2', frame: 0.08, z: 0.05, glass: '56452f' });
  k.mat('schrijnwerk').block(X(pw), 2.9, 0, X(W - 0.35), 5.25, WALL + 0.07, 'e4e4ec'); // witte reclameplaat
  k.mat('pleister');
  for (const [u0, u1] of [[0, pw], [W - 0.35, W]]) {
    k.block(X(u0), -0.1, 0, X(u1), 5.5, WALL + 0.12, C.plaster);
    k.block(X(u0 - 0.03), -0.1, 0, X(u1 + 0.03), 0.3, WALL + 0.15, C.plasterShade);
  }
  k.ledge(X(-0.05), X(W + 0.05), 5.25, steppedProfile([[0.14, 0.07], [0.22, 0.08]]), C.plaster);
  // Telfort: paarse schijf met witte letters
  k.mat('neon').slab(ellipse(X(4.55), 4.15, 0.75, 0.46, 20), WALL + 0.07, WALL + 0.1, C.purple);
  k.slab(ellipse(X(5.35), 3.95, 0.09, 0.09, 8), WALL + 0.07, WALL + 0.1, C.purple);
  k.mat('natuursteen'); letters(k, 'Telfort', X(4.5), 4.15, WALL + 0.1, 1.15, 0.38, { font: 'varela', colour: 'f6f4ff', depth: 0.015 }); // Commons 56998346: ronde witte letters op de paarse schijf
  k.mat('neon').block(X(0.05), 3.3, WALL + 0.12, X(0.4), 4.35, WALL + 0.4, C.purple); // uithangbord
  // eerste verdieping: pilasters, groot venster met lijst en achthoekige roeden
  k.mat('pleister');
  for (const [u0, u1] of [[0.0, pw], [W - pw, W]]) k.block(X(u0), 5.5, 0, X(u1), 9.7, WALL + 0.12, C.plaster);
  k.ledge(X(0.85), X(W - 0.85), 8.95, steppedProfile([[0.12, 0.06], [0.2, 0.1]]), C.plaster); // lijst boven het venster
  k.block(X(0.85), 5.3, 0, X(1.0), 8.95, WALL + 0.1, C.plaster); k.block(X(W - 1.0), 5.3, 0, X(W - 0.85), 8.95, WALL + 0.1, C.plaster);
  k.block(X(0.85), 5.3, 0, X(W - 0.85), 5.5, WALL + 0.12, C.plaster);
  {
    const wc = W / 2, ww6 = 6.0 * (W / 7.7);
    k.pane(X(wc), 5.6, 8.75, ww6, { cols: 4, rows: 2, rail: 6.9, transom: 7.65, top: { cols: 6, rows: 1 }, colour: C.white, frame: 0.1, glass: '3b4658' });
    for (let i = 0; i < 6; i++) {
      const cx = X(wc - ww6 / 2 + 0.1 + (i + 0.5) * ((ww6 - 0.2) / 6)), cy = 8.2, r = 0.36;
      k.mat('schrijnwerk').slab(oct(cx, cy, r), 0.07, 0.1, C.white, { holes: [oct(cx, cy, r - 0.05)] });
    }
  }
  // tussenlijst en tweede verdieping: spitsboogvensters met kruisbloem
  k.mat('pleister');
  k.ledge(X(-0.02), X(W + 0.02), 9.7, steppedProfile([[0.12, 0.06], [0.24, 0.09]]), C.plaster);
  for (const u of winU) {
    const x = X(u);
    k.mat('schrijnwerk').slab(pointed(x, pwin.yb, pwin.ys, pwin.w + 0.2), 0.0, 0.1, C.white, { holes: [pointed(x, pwin.yb + 0.1, pwin.ys, pwin.w)] });
    k.mat('glas').slab(pointed(x, pwin.yb + 0.1, pwin.ys, pwin.w), 0.02, 0.03, '3b4658', { sides: false });
    k.mat('schrijnwerk');
    k.block(x - 0.025, pwin.yb + 0.1, 0.03, x + 0.025, 12.1, 0.08, C.white); // middenstijl
    k.block(x - pwin.w / 2, 11.0, 0.03, x + pwin.w / 2, 11.07, 0.08, C.white); // kalf
    // sierlijst (waterlijst) langs de spitsboog en kruisbloem op de top
    k.mat('pleister').slab(pointed(x, pwin.yb - 0.05, pwin.ys, pwin.w + 0.55), WALL - 0.01, WALL + 0.1, 'f6f3ec', { holes: [pointed(x, pwin.yb - 0.05, pwin.ys, pwin.w + 0.22)] });
    k.mat('pleister').slab(ellipse(x, 12.85, 0.22, 0.19, 8), WALL - 0.01, WALL + 0.07, C.plasterShade);
    k.block(x - 0.03, 12.55, WALL - 0.01, x + 0.03, 13.05, WALL + 0.07, C.plasterShade);
    k.block(x - 0.2, 12.8, WALL - 0.01, x + 0.2, 12.86, WALL + 0.07, C.plasterShade);
    k.block(X(u - 0.85), 9.8, 0, X(u + 0.85), 9.95, WALL + 0.06, C.plaster); // dorpel
  }
  // bladfries (geschat): drie sierstukken, rechthoekig kader aan weerszijden
  k.mat('pleister').ledge(X(0.1), X(W - 0.1), 13.0, steppedProfile([[0.06, 0.05], [0.1, 0.05]]), C.plaster);
  for (const u of [winU[0], winU[1], winU[2]]) k.slab(ellipse(X(u), 13.35, 0.45, 0.13, 12), WALL, WALL + 0.04, C.plasterShade);
  for (const u of [(winU[0] + winU[1]) / 2, (winU[1] + winU[2]) / 2]) k.slab(ellipse(X(u), 13.35, 0.3, 0.1, 10), WALL, WALL + 0.04, C.plasterShade);
  // kroonlijst
  k.ledge(X(-0.25), X(W + 0.25), 13.65, steppedProfile([[0.2, 0.08], [0.34, 0.08], [0.52, 0.1], [0.62, 0.1], [0.66, 0.1]]), C.plaster);
  k.ledge(X(-0.25), X(W + 0.25), 14.11, steppedProfile([[0.66, 0.05], [0.58, 0.05]]), C.plasterShade);
  // dakvlak (pannen) met dakraam
  k.mat('dak').add([[X(-0.2), 14.3, 0.5], [X(W + 0.2), 14.3, 0.5], [X(W + 0.2), 15.1, -1.0], [X(-0.2), 15.1, -1.0]], [[0, 1, 2, 3]], C.tile);
  k.add([[X(-0.2), 14.3, 0.5], [X(-0.2), 15.1, -1.0], [X(-0.2), 14.3, -1.0]], [[0, 1, 2]], C.tileDark);
  k.add([[X(W + 0.2), 14.3, 0.5], [X(W + 0.2), 14.3, -1.0], [X(W + 0.2), 15.1, -1.0]], [[0, 1, 2]], C.tileDark);
  k.mat('glas').add([[X(c - 0.4), 14.55, 0.07], [X(c + 0.4), 14.55, 0.07], [X(c + 0.4), 14.9, -0.59], [X(c - 0.4), 14.9, -0.59]], [[0, 1, 2, 3]], '5a6a78');
  k.mat('ijzer').rod([X(0.12), 0.2, WALL + 0.14], [X(0.12), 13.5, WALL + 0.14], 0.04, '9a9a9a');
}

// ───────────────────────── Grote Markt 50a ─────────────────────────
// BAG 0014100010955938, gevel 4,83 m. Gele baksteen met roodbruine speklagen, segmentboog-reliëfs, rondboogvenster
// bovenin (1903). Zichtbaar op Commons 56998346 alleen links (~1,3 m): vensterbreedte en -positie, en de pui
// rechts daarvan zijn GESCHAT (één breed venster, symmetrisch). Hoge donkere stenen pui met deur links.
const g50 = gevel('0014100010955938', [27.7, 160.3], [23.4, 162.5]);
{
  k.node('gm50a-voor');
  const W = g50.breedte, X = (u) => u - W / 2, c = W / 2;
  const ww = 2.3, rows = [[6.1, 8.6], [9.9, 12.3]], TOP = 15.4;
  const arcH = 13.3; // aanzet rondboog
  const archHole = [[X(c - ww / 2), arcH], [X(c + ww / 2), arcH], ...k.roundTop(X(c), arcH + 0.55, ww, { rise: 1.15 }).reverse()];
  const holes = [archHole];
  for (const [y0, y1] of rows) holes.push(rect(X(c - ww / 2), y0, X(c + ww / 2), y1));
  k.mat('baksteen').slab(rect(X(0), 5.0, X(W), TOP), 0, WALL, C.yellow, { holes });
  for (const [y0, y1] of rows) {
    k.pane(X(c), y0, y1, ww, { cols: 2, rows: 4, rail: (y0 + y1) / 2 + 0.2, colour: C.white, frame: 0.1, glass: '3a4048' });
    k.mat('natuursteen').block(X(c - ww / 2 - 0.06), y0 - 0.12, 0, X(c + ww / 2 + 0.06), y0, WALL + 0.07, '7d7a73');
    k.mat('baksteen').arch(X(c), y1 + 0.02, ww + 0.1, 0, 0.18, WALL - 0.005, WALL + 0.012, C.yellowBand);
  }
  k.pane(X(c), arcH, arcH + 1.7, ww, { cols: 2, rows: 3, transom: arcH + 0.55, colour: C.white, frame: 0.1, glass: '3a4048', arched: 1.15, z: 0.04 });
  k.mat('natuursteen').block(X(c - ww / 2 - 0.06), arcH - 0.12, 0, X(c + ww / 2 + 0.06), arcH, WALL + 0.07, '7d7a73');
  // rondboog-band om het bovenvenster (lichte bakstenen kringen)
  k.mat('baksteen').slab([...k.roundTop(X(c), arcH + 0.55, ww + 0.5, { rise: 1.4 }), ...k.roundTop(X(c), arcH + 0.55, ww + 0.15, { rise: 1.2 }).reverse()], WALL - 0.005, WALL + 0.015, C.yellowBand);
  // segmentbogen (reliëf) over de volle gevelbreedte en speklagen naast de vensters
  k.mat('baksteen');
  k.arch(X(c), 12.3, W - 0.35, 0.85, 0.16, WALL - 0.005, WALL + 0.015, C.yellowArch);
  k.arch(X(c), 8.6, W - 0.35, 0.7, 0.16, WALL - 0.005, WALL + 0.015, C.yellowArch);
  for (const y of [7.85, 11.5]) {
    k.block(X(0), y, WALL - 0.005, X(c - ww / 2 - 0.02), y + 0.14, WALL + 0.015, C.yellowBand);
    k.block(X(c + ww / 2 + 0.02), y, WALL - 0.005, X(W), y + 0.14, WALL + 0.015, C.yellowBand);
  }
  k.block(X(0), 5.0, WALL - 0.005, X(W), 5.14, WALL + 0.015, C.yellowBand);
  // top: natuurstenen deklijst met koepeltje links
  k.mat('natuursteen').ledge(X(-0.05), X(W + 0.05), TOP, steppedProfile([[0.18, 0.1], [0.28, 0.12]]), '8d8a82');
  k.mat('dak').turned(X(0.1), TOP + 0.22, -0.4, [[0, 0.3], [0.12, 0.28], [0.26, 0.14], [0.34, 0.0]], '6d6f72', { n: 10 });
  // pui: donkere natuursteen, deur links met bovenlicht, etalage (geschat), airco-unit
  const puiHoles = [rect(X(0.75), 0.25, X(1.65), 3.0), rect(X(2.0), 0.35, X(4.6), 3.6)];
  k.mat('natuursteen').slab(rect(X(0), -0.4, X(W), 5.0), 0, WALL + 0.04, C.pui50, { holes: puiHoles });
  k.block(X(0), 3.8, 0, X(W), 4.05, WALL + 0.08, '1d2023');
  k.pane(X(1.2), 0.25, 3.0, 0.9, { cols: 1, rows: 1, transom: 2.3, top: { cols: 2, rows: 1 }, panel: 2.2, panelColour: 'e5d8b8', colour: 'e5d8b8', frame: 0.07, z: 0.05 });
  k.pane(X(3.3), 0.35, 3.6, 2.6, { cols: 2, rows: 1, colour: '2a2d31', frame: 0.08, z: 0.05, glass: '2e2a24' });
  k.mat('ijzer').block(X(0.7), 3.2, WALL + 0.04, X(1.8), 4.4, WALL + 0.38, 'cfd2d4'); // airco-buitenunit
  k.mat('ijzer').rod([X(W - 0.1), 0.2, WALL + 0.1], [X(W - 0.1), 15.0, WALL + 0.1], 0.04, '9a9a9a');
}

const delen = [
  { knoop: 'gm48-voor', bag: '0014100010934654', gevel: g48 },
  // BAG-dak is steil (nok 16,3 m); in de foto (Commons 56998346) is het een laag schilddak: schil net boven het modeldak (15,1 m)
  { knoop: 'gm49-voor', bag: '0014100010913494', gevel: g49, schil: { hoogte: 15.0, helling: 0.04 } },
  { knoop: 'gm50a-voor', bag: '0014100010955938', gevel: g50 },
];
save('grote-markt-48-50', k, delen, { bron: 'docs/panden/grote-markt-48-50.md' });

// ───────────────────────── hulpjes ─────────────────────────
function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
function ellipse(x, y, rx, ry, n) { return Array.from({ length: n }, (_, i) => [x + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]); }
/** Regelmatige achthoek (vlakke zijde onder). */
function oct(x, y, r) { return Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(Math.PI / 8 + (i * Math.PI) / 4), y + r * Math.sin(Math.PI / 8 + (i * Math.PI) / 4)]); }
/** Gelijkzijdige spitsboog: onderkant yb, aanzet ys, breedte w, middenas x. */
function pointed(x, yb, ys, w, n = 6) {
  const hw = w / 2, pts = [[x - hw, yb], [x + hw, yb]];
  for (let i = 0; i <= n; i++) { const a = (Math.PI / 3) * (i / n); pts.push([x - hw + w * Math.cos(a), ys + w * Math.sin(a)]); }
  for (let i = 1; i <= n; i++) { const a = Math.PI * (2 / 3) + (Math.PI / 3) * (i / n); pts.push([x + hw + w * Math.cos(a), ys + w * Math.sin(a)]); }
  return pts;
}
