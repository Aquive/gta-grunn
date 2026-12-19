// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Vismarkt 52 (MAAS), 54 (voormalige bank, Egyptisch-Assyrisch), 56 (Pronk, hoek Folkingestraat) en De Beurs (Akerkhof 4).
// Bakken: node scripts/bake/vismarkt-52-56.mjs → public/models/vismarkt-52-56.glb + public/models/placements.json.
// Bronnen en maten: docs/panden/vismarkt-52-56.md. Assen per knoop: x rechts gezien vanaf de straat (0 = midden van de
// gevel), y omhoog vanaf de stoep, z naar buiten (0 = gevellijn). u = meter vanaf de linkerhoek.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const archivoBlack = await loadBakeFont('archivoBlack'); // DE BEURS: vette blauwe schreefloze kapitalen (Mapillary 928730537860586)
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// kleuren: bank = Commons 11812339 (graniet), 56 = Mapillary 1187443601728193 / 473975390550956, De Beurs = Mapillary 928730537860586
const C = {
  stone: 'b3aa98', stoneDark: '9a9181', gold: 'b8901f', slate: '6c7078', stoneBase: '8d8576',
  brick56: 'a14a33', band56: 'c98c5e', cream: 'e8dfc9', plinth: '6b6865', black: '262c2b', iron: '25282a', shell: 'cf9566',
  brick52: '934c38', yellow: 'd9b43a', plaster: 'd7bf78', plasterShade: 'c4aa62', trim: 'ece2c4', orange: 'e89a2c', awnCream: 'efe2c0',
  blue: '2a3a5a', glassRed: '6a2c3a', white: 'f4f2ec',
};

/** Raamopeningen verzamelen en na de muurplaat als kozijn tekenen. */
function windows() {
  const holes = [], panes = [];
  return {
    holes,
    add(x, y0, y1, w, o = {}) { holes.push(rect(x - w / 2, y0, x + w / 2, y1)); panes.push([x, y0, y1, w, o]); },
    hole(x, y0, y1, w) { holes.push(rect(x - w / 2, y0, x + w / 2, y1)); },
    draw() { for (const [x, y0, y1, w, o] of panes) k.pane(x, y0, y1, w, { z: 0.04, ...o }); },
  };
}

/** Omlijsting (hardsteen/zandsteen) om een raam: stijlen, latei, dorpel. */
function surround(x, y0, y1, w, colour, { side = 0.12, lintel = 0.16, sill = 0.1, d = 0.1 } = {}) {
  k.mat('natuursteen');
  k.block(x - w / 2 - side, y0 - sill, 0, x - w / 2, y1 + lintel, WALL + d, colour);
  k.block(x + w / 2, y0 - sill, 0, x + w / 2 + side, y1 + lintel, WALL + d, colour);
  k.block(x - w / 2 - side, y1, 0, x + w / 2 + side, y1 + lintel, WALL + d + 0.03, colour);
  k.block(x - w / 2 - side - 0.03, y0 - sill, 0, x + w / 2 + side + 0.03, y0, WALL + d + 0.07, colour);
}

/** Schelpvulling (waaier) boven een raam: segmentvormig veld met ribben. */
function shell(x, y, w, colour, rib = 'a8744a') {
  k.mat('natuursteen');
  const rise = w * 0.38;
  k.slab(k.roundTop ? k.roundTop(x, y, w, { n: 10, rise }) : [], WALL - 0.01, WALL + 0.05, colour);
  for (let i = 1; i <= 4; i++) {
    const a = Math.PI * (i / 5);
    k.rod([x, y + 0.03, WALL + 0.055], [x + Math.cos(a) * w * 0.46, y + 0.03 + Math.sin(a) * rise * 0.92, WALL + 0.055], 0.012, rib, { n: 3, caps: false });
  }
}

/** Horizontale banden (speklagen) tussen openingen: segmenten x0..x1 op hoogte y, met uitsparingen `gaps` [[x0,x1],…]. */
function bands(x0, x1, ys, gaps, colour, h = 0.1, d = WALL + 0.025) {
  k.mat('baksteen');
  for (const y of ys) {
    let from = x0;
    for (const [g0, g1] of [...gaps, [x1 + 1, x1 + 2]].sort((a, b) => a[0] - b[0])) {
      if (g0 > from + 0.05) k.box((from + Math.min(g0, x1)) / 2, y + h / 2, d / 2, Math.min(g0, x1) - from, h, d, colour, { skip: ['back', 'bottom'] });
      from = Math.max(from, g1);
    }
  }
}

// ════════════════════════════ Vismarkt 54: bank (1923–24, Kuiler & Drewes) ════════════════════════════
// BAG 0014100010958786, gevel 14,31 m. Maten uit Commons 11812339 (frontaal): px→m met 53,6 px/m, linkerrand kroonlijst px 263,
// stoep op px y = 815. De BAG-goot (6,5 m) klopt niet met de 3 lagen op de foto: het model staat zelf tot de kroonlijst en heeft een eigen schilddak.
const g54 = gevel('0014100010958786', [-154.4, 295.1], [-141.5, 288.9]);
{
  k.node('vm54-voor');
  const W = g54.breedte, PX = 53.6;
  const X = (px) => (px - 263) / PX - W / 2, Y = (py) => (815 - py) / PX;
  const wallX = W / 2 - 0.25;
  const HW = 11.45; // muurplaat tot onder de lijst
  const w = windows();
  const win = (px0, px1, py0, py1, o = {}) => w.add(X((px0 + px1) / 2), Y(py1), Y(py0), (px1 - px0) / PX, { colour: C.gold, frame: 0.1, bar: 0.045, ...o });
  for (const [a, b] of [[348, 420], [475, 555], [610, 688], [745, 822], [878, 952]]) win(a, b, 280, 355, { cols: 2, rows: 3 }); // derde laag
  for (const [a, b] of [[475, 555], [610, 692], [747, 825], [883, 960]]) win(a, b, 410, 535, { cols: 2, rows: 3, transom: Y(442), top: { cols: 2, rows: 1 } }); // tweede laag
  for (const [a, b] of [[473, 558], [612, 698], [755, 838]]) win(a, b, 603, 733, { cols: 1, rows: 1, frame: 0.08 }); // wagamama-ramen
  win(355, 405, 702, 815, { cols: 1, rows: 2, panel: 1.0, panelColour: '6a3a22', colour: '6a3a22', glass: '3a2a20' }); // houten deur links
  win(892, 982, 695, 815, { cols: 2, rows: 2, colour: '2a2a28', glass: '14181a', frame: 0.1 }); // ingang rechts (donkere hal)
  win(895, 975, 598, 628, { cols: 4, rows: 1, colour: C.gold, frame: 0.05 });
  const outline = [[-W / 2, 0], [W / 2, 0], [W / 2, HW], [-W / 2, HW]];
  k.mat('natuursteen').slab(outline, 0, WALL, C.stone, { holes: w.holes });
  w.draw();
  // sokkel/rustica: banden en onderste lijst
  k.mat('natuursteen');
  k.block(-W / 2, 0, 0, W / 2, 0.35, WALL + 0.05, C.stoneBase);
  k.ledge(-W / 2, W / 2, Y(560), steppedProfile([[0.08, 0.06], [0.14, 0.14]]), C.stoneDark); // lijst tussen begane grond en eerste verdieping
  // pilasters (gegroefd, met ringen) op 6 plaatsen
  const pil = [315, 447, 583, 718, 852, 985].map(X);
  for (const px of pil) k.turned(px, 5.05, 0.1, [[0, 0.44], [0.1, 0.48], [0.2, 0.44], [4.2, 0.44], [4.25, 0.49], [4.38, 0.49], [4.43, 0.44], [5.0, 0.44], [5.1, 0.5], [5.25, 0.54]], 'a89f8c', { n: 8 });
  // groeven en schaduwlijnen langs de pilasters (de vlakke belichting toont de rondingen anders niet)
  k.mat('ijzer');
  for (const px of pil) for (const dx of [-0.3, -0.12, 0.12, 0.3]) k.rod([px + dx, 5.2, 0.1 + Math.sqrt(0.54 * 0.54 - dx * dx) - 0.02], [px + dx, 10.05, 0.1 + Math.sqrt(0.54 * 0.54 - dx * dx) - 0.02], 0.012, '7a7262', { n: 3, caps: false });
  k.mat('natuursteen');
  // gevelranden: hoekpijlers (stenen vlak, iets vooruit)
  k.block(-W / 2, 0, 0, -W / 2 + 0.3, HW + 0.4, WALL + 0.1, C.stoneDark);
  k.block(W / 2 - 0.3, 0, 0, W / 2, HW + 0.4, WALL + 0.1, C.stoneDark);
  // kroonlijst met consoles (blokjes elke 1,25 m) en hoge lijst
  for (let px = 310; px < 1030; px += 67) k.block(X(px) - 0.22, 11.05, 0, X(px) + 0.22, 11.45, 0.32, C.stone);
  k.ledge(-W / 2 - 0.02, W / 2 + 0.02, 11.4, steppedProfile([[0.2, 0.1], [0.34, 0.1], [0.4, 0.2]]), C.stone);
  // attiek: lage zijstukken en hogere middenpartij (balustrade), iets terug
  k.block(-W / 2 + 0.05, 11.78, 0.0, -2.2, 12.5, 0.55, C.stone);
  k.block(2.2, 11.78, 0.0, W / 2 - 0.05, 12.5, 0.55, C.stone);
  k.block(-2.2, 11.78, 0.0, 2.2, 13.05, 0.55, C.stoneDark);
  k.block(-2.2, 12.9, 0.0, 2.2, 13.12, 0.62, C.stone);
  // schilddak (leien, hoog): nok 14,7 m, dakvoet 11,55 m; 12 m breed, 4,2 m diep, nok 7,8 m
  k.mat('dak');
  const e = 6.0, r = 3.9, z0 = -0.75, z1 = -4.95, zm = (z0 + z1) / 2, ye = 11.55, yr = 15.3;
  k.add([[-e, ye, z0], [e, ye, z0], [r, yr, zm], [-r, yr, zm]], [[0, 1, 2, 3]], C.slate); // voorvlak
  k.add([[-e, ye, z1], [-r, yr, zm], [r, yr, zm], [e, ye, z1]], [[0, 1, 2, 3]], C.slate); // achtervlak
  k.add([[-e, ye, z0], [-r, yr, zm], [-e, ye, z1]], [[0, 1, 2]], C.slate);
  k.add([[e, ye, z0], [e, ye, z1], [r, yr, zm]], [[0, 1, 2]], C.slate);
  k.add([[-e, ye, z0], [e, ye, z0], [e, ye, z1], [-e, ye, z1]], [[3, 2, 1, 0]], C.slate); // onderkant (gesloten)
  // letters: YASUMI (rood) boven de middeningang, StudentenWerk (oranje) links. Echte namen 2026-12-19, ronde 2: de
  // Commons-foto (jaar onbekend) toont nog wagamama; Mapillary 1187443601728193 (2020-04-25) toont rode vette
  // schreefkapitalen YASUMI op dezelfde plek, en OSM (okt. 2026) heeft 'Yasumi Sushi & Grill'. Plek en maat van het
  // oude wagamama-opschrift aangehouden (gezien: naam, kleur, lettervorm; geschat: exacte breedte).
  k.mat('neon'); letters(k, 'YASUMI', X(654), Y(575), WALL + 0.02, (760 - 548) / PX, 0.42, { font: 'alfaslab', colour: 'e3191f', depth: 0.05 });
  k.sign('StudentenWerk', X(367), Y(695), WALL + 0.02, { font: archivo, fit: (445 - 290) / PX, depth: 0.04, colour: 'e07a2c', curveSegments: 1 });
}

// ════════════════════════════ Vismarkt 56: Pronk ════════════════════════════
// BAG 0014100010955971. Voorgevel 9,18 m (4 assen: deur + 3 ramen), zijgevel Folkingestraat 17,96 m. Lagen: souterrain 0–1,2 m,
// begane grond 1,4–3,9, eerste 4,75–7,25, zolder 8,45–9,75 (geschat uit Mapillary 1187443601728193, vensterverhouding 1,2 × 2,5 m).
const g56 = gevel('0014100010955971', [-163.6, 299.3], [-155.2, 295.6]);
const g56z = gevel('0014100010955971', [-163.6, 299.3], [-156.5, 315.8]);
function pronkWall(W, bays, { door = -1, stoep = false } = {}) {
  const X = (u) => u - W / 2, HW = 10.5;
  const w = windows();
  const gaps = [];
  const surroundCol = C.cream;
  for (const [i, u] of bays.entries()) {
    const x = X(u);
    if (i !== door) { w.add(x, 1.45, 3.95, 1.3, { colour: C.black, frame: 0.06, cols: 2, rows: 5, transom: 3.4, top: { cols: 2, rows: 1 } }); gaps.push([x - 0.8, x + 0.8]); }
    w.add(x, 4.75, 7.3, 1.3, { colour: C.black, frame: 0.06, cols: 2, rows: 5, transom: 6.75, top: { cols: 2, rows: 1 } });
    w.add(x, 8.45, 9.75, 1.05, { colour: C.black, frame: 0.06, cols: 2, rows: 3 });
  }
  if (door >= 0) w.add(X(bays[door]), 1.25, 3.9, 1.1, { colour: '1d3a2e', frame: 0.07, cols: 1, rows: 1, panel: 2.5, panelColour: '1d3a2e', transom: 3.2, top: { cols: 3, rows: 1 }, glass: '3a4a46' });
  k.mat('baksteen').slab([[-W / 2, 1.1], [W / 2, 1.1], [W / 2, HW], [-W / 2, HW]], 0, WALL, C.brick56, { holes: w.holes });
  // souterrain: onderbouw van natuursteen met kelderramen
  const sw = windows();
  for (const [i, u] of bays.entries()) if (i !== door || !stoep) sw.add(X(u), 0.25, 0.95, 0.85, { colour: C.black, frame: 0.04, cols: 2, rows: 2 });
  k.mat('natuursteen').slab(rect(-W / 2, 0, W / 2, 1.1), 0, WALL + 0.04, C.plinth, { holes: sw.holes });
  sw.draw();
  w.draw();
  // speklagen (oranje zandsteen) om de 0,6 m, niet langs de ramen
  const gp = [];
  for (const u of bays) { const x = X(u); gp.push([x - 0.7, x + 0.7]); }
  const ys = [];
  for (let y = 1.3; y < 10.3; y += 0.62) ys.push(y);
  bands(-W / 2, W / 2, ys, gp, C.band56, 0.1);
  for (const u of bays) {
    const x = X(u);
    surround(x, 1.45, 3.95, 1.3, surroundCol);
    surround(x, 4.75, 7.3, 1.3, surroundCol);
    k.mat('natuursteen').block(x - 0.6, 8.35, 0, x + 0.6, 8.45, WALL + 0.05, surroundCol);
    k.block(x - 0.58, 9.75, 0, x + 0.58, 9.85, WALL + 0.04, surroundCol);
  }
  // schelpvullingen boven de ramen van de twee onderste lagen
  for (const u of bays) { shell(X(u), 4.2, 1.35, C.shell); shell(X(u), 7.85, 1.35, C.shell); }
  // hoekkwaders
  k.mat('natuursteen');
  for (const s of [-1, 1]) k.block(s < 0 ? -W / 2 : W / 2 - 0.2, 1.1, 0, s < 0 ? -W / 2 + 0.2 : W / 2, HW, WALL + 0.05, C.cream);
  // kroonlijst
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, HW, steppedProfile([[0.2, 0.12], [0.34, 0.12], [0.42, 0.18]]), C.cream);
}
{
  k.node('vm56-voor');
  const W = g56.breedte;
  const bays = [1.1, 3.3, 5.5, 7.7].map((u) => u + (W - 8.8) / 2);
  pronkWall(W, bays, { door: 0, stoep: true });
  const X = (u) => u - W / 2;
  // stoep voor de deur (hardsteen) met smeedijzeren hek en trap naar rechts
  const xs = X(bays[0]);
  k.mat('natuursteen').block(xs - 1.25, 0, 0, xs + 1.25, 1.2, 1.1, C.plinth);
  k.block(xs + 1.25, 0, 0, xs + 2.0, 0.4, 1.1, C.plinth); k.block(xs + 1.25, 0.4, 0, xs + 1.65, 0.8, 1.1, C.plinth); k.block(xs + 1.25, 0.8, 0, xs + 1.45, 1.2, 1.1, C.plinth);
  k.mat('ijzer');
  k.rod([xs - 1.2, 2.2, 1.05], [xs + 1.2, 2.2, 1.05], 0.02, C.iron, { n: 4, caps: false });
  k.rod([xs - 1.2, 1.2, 1.05], [xs + 1.2, 1.2, 1.05], 0.02, C.iron, { n: 4, caps: false });
  for (let x = xs - 1.15; x <= xs + 1.16; x += 0.26) k.rod([x, 1.2, 1.05], [x, 2.2, 1.05], 0.012, C.iron, { n: 4, caps: false });
  // lage hekken voor de souterrainramen
  for (let i = 1; i < 4; i++) {
    const x0 = X(bays[i]) - 0.9, x1 = X(bays[i]) + 0.9;
    k.rod([x0, 1.0, 0.9], [x1, 1.0, 0.9], 0.015, C.iron, { n: 4, caps: false });
    for (let x = x0; x <= x1 + 0.01; x += 0.3) k.rod([x, 0, 0.9], [x, 1.0, 0.9], 0.01, C.iron, { n: 4, caps: false });
  }
  // PRONK op de fries
  k.mat('natuursteen').sign('PRONK STADS- & TERRASCAFE', X(W * 0.5), 10.05, WALL + 0.02, { font: archivo, fit: 4.2, depth: 0.03, colour: '5a5048', curveSegments: 1 });
}
{
  k.node('vm56-zij');
  const W = g56z.breedte;
  const bays = [];
  for (let u = 1.35; u < W - 1; u += 2.45) bays.push(u);
  pronkWall(W, bays);
}

// ════════════════════════════ Vismarkt 52 (MAAS): voorbouw en paviljoen ════════════════════════════
// BAG 0014100010930356: rechte lijn 13,95 m; voorbouw (u 0–7,07) ligt 1,3 m achter het driezijdige paviljoen (u 7,07–13,95).
const g52 = gevel('0014100010930356', [-141.6, 288.7], [-129.1, 282.5]);
{
  k.node('vm52-voor');
  const W = g52.breedte, X = (u) => u - W / 2;
  const ZF = -1.2; // voorbouw: iets vóór de BAG-schil (d = −1,32)
  const HW = 6.95;
  k.at({ z: ZF }, () => {
    const w = windows();
    const bays = [0.95, 2.65, 4.35, 6.05];
    for (const [i, u] of bays.entries()) {
      if (i > 0) w.add(X(u), 0.85, 3.05, 1.15, { colour: C.yellow, frame: 0.07, cols: 2, rows: 3 });
      w.add(X(u), 4.15, 6.15, 1.05, { colour: C.yellow, frame: 0.07, cols: 2, rows: 4, transom: 5.55, top: { cols: 2, rows: 1 } });
    }
    w.hole(X(bays[0]), 0, 2.7, 1.2); // ingang (rondboog niet nodig: kozijn met bovenlicht)
    k.mat('baksteen').slab([[X(0), 0], [X(7.07), 0], [X(7.07), HW], [X(0), HW]], 0, WALL, C.brick52, { holes: w.holes });
    w.draw();
    k.pane(X(bays[0]), 0, 2.7, 1.2, { z: 0.04, colour: '3a2a20', frame: 0.08, cols: 1, rows: 1, panel: 1.8, panelColour: '3a2a20', glass: '2a2e30' });
    for (const [i, u] of bays.entries()) {
      if (i > 0) surround(X(u), 0.85, 3.05, 1.15, C.yellow, { side: 0.1, lintel: 0.14, d: 0.08 });
      surround(X(u), 4.15, 6.15, 1.05, C.yellow, { side: 0.1, lintel: 0.14, d: 0.08 });
      shell(X(u), 6.45, 1.2, C.shell);
    }
    surround(X(bays[0]), 0, 2.7, 1.2, C.yellow, { side: 0.12, lintel: 0.16, sill: 0, d: 0.09 });
    const gp = bays.map((u) => [X(u) - 0.7, X(u) + 0.7]);
    bands(X(0), X(7.07), [1.0, 1.6, 2.2, 3.5, 3.9, 4.8, 5.6, 6.2], gp, C.band56, 0.09);
    k.mat('natuursteen').ledge(X(-0.02), X(7.09), HW, steppedProfile([[0.2, 0.1], [0.34, 0.1], [0.4, 0.15]]), C.cream);
    k.block(X(0), 0, 0, X(7.07), 0.5, WALL + 0.05, C.plinth);
  });
  // paviljoen: drie facetten (u,d) uit de BAG, 8 cm naar buiten; twee lagen en puntdak
  const P = [[7.07, -1.39], [9.44, -0.10], [11.63, -0.02], [13.95, -1.32]].map(([u, d]) => [X(u), d + 0.1]);
  const HP = 7.9;
  const facet = (a, b, i) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    k.at({ x: a[0], z: a[1], yaw: Math.atan2(-dz, dx) }, () => {
      const w = windows();
      const xm = L / 2;
      w.add(xm, 0.9, 3.4, 1.25, { colour: C.yellow, frame: 0.07, cols: 2, rows: 3 });
      w.add(xm, 4.4, 6.6, 1.15, { colour: C.yellow, frame: 0.07, cols: 2, rows: 4, transom: 5.95, top: { cols: 2, rows: 1 } });
      k.mat('baksteen').slab(rect(0, 0, L, HP - 0.35), 0, WALL, C.brick52, { holes: w.holes });
      w.draw();
      surround(xm, 0.9, 3.4, 1.25, C.yellow, { side: 0.1, lintel: 0.14, d: 0.08 });
      surround(xm, 4.4, 6.6, 1.15, C.yellow, { side: 0.1, lintel: 0.14, d: 0.08 });
      bands(0, L, [1.0, 3.8, 4.1, 7.0], [[xm - 0.8, xm + 0.8]], C.band56, 0.09);
      k.mat('natuursteen').ledge(-0.02, L + 0.02, HP - 0.35, steppedProfile([[0.2, 0.1], [0.34, 0.1], [0.4, 0.15]]), C.cream);
      k.block(0, 0, 0, L, 0.5, WALL + 0.05, C.plinth);
      if (i === 1) k.sign('MAAS', xm, 3.75, WALL + 0.02, { font: archivo, fit: 1.1, depth: 0.03, colour: C.cream, curveSegments: 1 });
    });
  };
  P.slice(0, -1).forEach((p, i) => facet(p, P[i + 1], i));
  // puntdak van het paviljoen (leien)
  k.mat('dak');
  const top = [(P[1][0] + P[2][0]) / 2, HP + 2.5, P[1][1] - 1.1];
  const eave = P.map(([x, z]) => [x, HP, z + 0.2]);
  const back = [[P[3][0], HP, -3.4], [P[0][0], HP, -3.4]];
  const ring = [...eave, ...back];
  for (let i = 0; i < ring.length; i++) k.add([ring[i], ring[(i + 1) % ring.length], top], [[0, 1, 2]], C.slate);
}

// ════════════════════════════ De Beurs (Akerkhof 4): noordgevel en Folkingestraat-gevel ════════════════════════════
// BAG 0014100010930357. Noord (24,44 m, met kleine nis bij u 6,1–7,9, genegeerd) kijkt op de Vismarkt; oost (18,93 m) op de Folkingestraat.
// Maten geschat uit Mapillary 928730537860586, 508165313564954, 495211351919538: verdiepingshoogte ~3,6 m, kroonlijst ~12,2 m.
const gBn = gevel('0014100010930357', [-194.1, 312.9], [-171.8, 302.9]);
const gBo = gevel('0014100010930357', [-169.9, 303.6], [-162, 320.8]);
function beursWall(W, pitch, { corner = 'l', sign = false } = {}) {
  const X = (u) => u - W / 2, HW = 12.0;
  const n = Math.floor(W / pitch), u0 = (W - n * pitch) / 2 + pitch / 2;
  const w = windows();
  const gaps = [];
  for (let i = 0; i < n; i++) {
    const x = X(u0 + i * pitch);
    const door = i === 1;
    if (door) w.add(x, 0, 2.9, 1.3, { colour: '4a3a2a', frame: 0.08, cols: 1, rows: 2, panel: 1.1, panelColour: '4a3a2a', glass: '2a2e30' });
    else w.add(x, 0.55, 3.1, 1.7, { colour: '3a3026', frame: 0.07, cols: 2, rows: 3, transom: 2.5, top: { cols: 2, rows: 1 }, glass: '3a3a34' });
    w.add(x, 4.4, 7.0, 1.3, { colour: C.white, frame: 0.06, cols: 2, rows: 4, transom: 6.2, top: { cols: 2, rows: 1 }, glass: C.glassRed });
    w.add(x, 8.0, 10.4, 1.2, { colour: C.white, frame: 0.06, cols: 2, rows: 4, transom: 9.6, top: { cols: 2, rows: 1 }, glass: '3c4650' });
    gaps.push(x);
  }
  k.mat('pleister').slab(rect(-W / 2, 0, W / 2, HW), 0, WALL, C.plaster, { holes: w.holes });
  w.draw();
  k.mat('natuursteen');
  // omlijstingen, lijsten en sokkel
  for (const x of gaps) {
    surround(x, 4.4, 7.0, 1.3, C.trim, { side: 0.1, lintel: 0.18, sill: 0.1, d: 0.07 });
    surround(x, 8.0, 10.4, 1.2, C.trim, { side: 0.09, lintel: 0.14, sill: 0.08, d: 0.06 });
  }
  k.ledge(-W / 2 - 0.02, W / 2 + 0.02, 3.55, steppedProfile([[0.1, 0.1], [0.2, 0.18]]), C.trim);
  k.ledge(-W / 2 - 0.02, W / 2 + 0.02, 7.55, steppedProfile([[0.08, 0.1], [0.16, 0.1]]), C.trim);
  k.mat('pleister').block(-W / 2, 0, 0, W / 2, 0.45, WALL + 0.06, C.plasterShade);
  k.mat('natuursteen');
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, HW, steppedProfile([[0.25, 0.12], [0.4, 0.12], [0.5, 0.2], [0.55, 0.24]]), C.trim);
  for (const s of [-1, 1]) k.block(s < 0 ? -W / 2 : W / 2 - 0.3, 0, 0, s < 0 ? -W / 2 + 0.3 : W / 2, HW, WALL + 0.06, C.trim);
  // balkonhekjes (smeedijzer) voor de ramen van de eerste verdieping
  k.mat('ijzer');
  for (const x of gaps) {
    k.rod([x - 0.75, 5.4, 0.42], [x + 0.75, 5.4, 0.42], 0.016, C.iron, { n: 4, caps: false });
    for (const sx of [-0.75, -0.4, 0, 0.4, 0.75]) k.rod([x + sx, 4.45, 0.42], [x + sx, 5.4, 0.42], 0.01, C.iron, { n: 4, caps: false });
    k.rod([x - 0.75, 4.45, 0.42], [x + 0.75, 4.45, 0.42], 0.016, C.iron, { n: 4, caps: false });
  }
  // gestreepte zonneschermen (oranje/crème) boven de begane grond: doek, geen steen
  k.mat('schrijnwerk');
  for (let i = 0; i < n; i++) {
    if (i === 1) continue;
    const x = X(u0 + i * pitch), hw = pitch / 2 - 0.02;
    for (let s = 0; s < 8; s++) {
      const a = x - hw + (2 * hw * s) / 8, b = x - hw + (2 * hw * (s + 1)) / 8;
      k.add([[a, 3.5, 0.12], [b, 3.5, 0.12], [b, 2.95, 1.1], [a, 2.95, 1.1]], [[0, 1, 2, 3]], s % 2 ? C.awnCream : C.orange);
      k.add([[a, 2.95, 1.1], [b, 2.95, 1.1], [b, 2.8, 1.1], [a, 2.8, 1.1]], [[0, 1, 2, 3]], s % 2 ? C.awnCream : C.orange);
    }
  }
  k.mat('natuursteen');
  if (sign) {
    k.sign('RESTAURANT', X(W * 0.62), 7.75, WALL + 0.04, { font: archivo, fit: 2.9, depth: 0.03, colour: C.blue, curveSegments: 1 });
    k.sign('DE', X(2.3), 7.05, WALL + 0.02, { font: archivoBlack, size: 0.5, depth: 0.03, colour: C.blue, curveSegments: 1 });
    k.sign('BEURS', X(2.3), 6.7, WALL + 0.02, { font: archivoBlack, size: 0.5, depth: 0.03, colour: C.blue, curveSegments: 1 });
  }
}
{
  k.node('vmbeurs-noord');
  beursWall(gBn.breedte, 2.45, { sign: true });
}
{
  k.node('vmbeurs-oost');
  beursWall(gBo.breedte, 2.4);
}

save('vismarkt-52-56', k, [
  { knoop: 'vm52-voor', bag: '0014100010930356', gevel: g52 },
  { knoop: 'vm54-voor', bag: '0014100010958786', gevel: g54 },
  { knoop: 'vm56-voor', bag: '0014100010955971', gevel: g56 },
  { knoop: 'vm56-zij', bag: '0014100010955971', gevel: g56z },
  { knoop: 'vmbeurs-noord', bag: '0014100010930357', gevel: gBn },
  { knoop: 'vmbeurs-oost', bag: '0014100010930357', gevel: gBo },
], { bron: 'docs/panden/vismarkt-52-56.md', append: true });
