// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// De Drie Gezusters, Grote Markt 36–39 (zuidwand). Bakken: node scripts/bake/drie-gezusters.mjs
// → public/models/drie-gezusters.glb + public/models/placements.json. Bronnen en maten: docs/panden/drie-gezusters.md.
// Per gevel één knoop; assen: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog vanaf de stoep,
// z naar buiten (0 = gevellijn). De BAG-schil blijft erachter staan (src/panden.js).
import { createKit, steppedProfile, rectProfile, gableOutline } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
const lobster = await loadBakeFont('lobster');
const archivo = await loadBakeFont('archivo');
const playfair = await loadBakeFont('playfair');
await loadMerkFonts();
const heinekenFont = await loadBakeFont('archivoBlack'); // Heineken-woordmerk: zware groene schreefloze letters (foto 2010)

// kleuren (overdag, zoals bedoeld; uit de Commons-foto's 2008/2010 en Mapillary 2020)
const C = {
  brick: '70392d', brickDark: '6a3326', arch: '8d4635', mortar: 'a48c7c',
  cream: 'efe7d2', creamShade: 'd9cfb6', frame: 'f1ebdb', stone: '8d8b86', stoneDark: '6f6d69',
  slate: '3e4146', lead: '55585c', green: '1f3b2e', iron: '1c1c1c', glass: '1d2326',
  plaster: 'e6e2d8', panel: 'd7d9d6', neonBlue: '58a6ff', heineken: '1f8a3c', star: 'd8212a', lampGlass: 'ffd27a', board: '161616', white: 'f4f4f0',
};

// ───────────────────────── Grote Markt 39: voorgevel ─────────────────────────
// BAG 0014100010923283; gevel 9,53 m (BAG). Hoogtes: kroonlijst 15,25 m, fronton 16,4 m (foto 2008 rechtgezet, 50 px/m;
// stoephoogte geschat uit 6 treden). Raamassen symmetrisch, h.o.h. 2,18 m.
const g39 = gevel('0014100010923283', [104.5, 123.3], [95.6, 126.7]);
const W39 = g39.breedte;
{
  k.node('gm39-voor');
  const X = (u) => u - W39 / 2; // u = meters vanaf de linkerhoek (Hoppe-kant)
  const bays = [0, 1, 2, 3].map((i) => W39 / 2 + (i - 1.5) * 2.18);
  const winW = 1.4;
  const WALL = 0.14; // metselwerk 14 cm voor de schil
  const PLINTH = 1.0; // hardstenen plint (kelder) tot 1,0 m
  const door = { u: bays[1], w: 1.62, y0: 1.05, y1: 4.55 };
  const ground = { y0: 1.25, y1: 5.35, transom: 4.3 };
  const first = { y0: 7.35, y1: 10.65, rail: 9.0 };
  const second = { y0: 11.3, y1: 13.3, rail: 12.3 };
  const FRIEZE = 13.85;

  // metselwerk met gaten voor ramen en deur
  const holes = [];
  for (const [i, u] of bays.entries()) {
    if (i !== 1) holes.push(rect(X(u - winW / 2), ground.y0, X(u + winW / 2), ground.y1));
    holes.push(rect(X(u - winW / 2), first.y0, X(u + winW / 2), first.y1));
    holes.push(rect(X(u - winW / 2), second.y0, X(u + winW / 2), second.y1));
  }
  holes.push(rect(X(door.u - door.w / 2), door.y0, X(door.u + door.w / 2), door.y1));
  k.mat('baksteen').slab(rect(X(0), PLINTH, X(W39), FRIEZE), 0, WALL, C.brick, { holes });
  // hardstenen plint met kelderraam (rechts, 't Vaatje) en keldertrap-opening
  const cellar = [rect(X(bays[3] - 0.65), 0.12, X(bays[3] + 0.65), 0.85)];
  k.mat('natuursteen').slab(rect(X(0), -0.4, X(W39), PLINTH), 0, WALL + 0.04, C.stone, { holes: cellar });
  k.block(X(0), PLINTH - 0.06, 0, X(W39), PLINTH + 0.04, WALL + 0.07, C.stoneDark); // afdeklijst plint
  k.pane(X(bays[3]), 0.12, 0.85, 1.3, { cols: 3, rows: 1, colour: 'e8d9a0', z: 0.06 });
  // segmentbogen (rollagen) boven de ramen, lichte natuurstenen dorpels
  for (const [i, u] of bays.entries()) {
    if (i !== 1) k.mat('baksteen').arch(X(u), ground.y1 + 0.02, winW + 0.1, 0.16, 0.24, WALL - 0.005, WALL + 0.012, C.arch);
    k.arch(X(u), first.y1 + 0.02, winW + 0.1, 0.16, 0.24, WALL - 0.005, WALL + 0.012, C.arch);
    k.arch(X(u), second.y1 + 0.02, winW + 0.1, 0.0, 0.2, WALL - 0.005, WALL + 0.012, C.arch);
    for (const y of [first.y0, second.y0]) k.mat('natuursteen').block(X(u - winW / 2 - 0.06), y - 0.1, 0, X(u + winW / 2 + 0.06), y, WALL + 0.08, C.cream);
  }
  // ramen: kozijn + schuiframen met roeden (3 breed), benedenramen met bovenlicht
  for (const [i, u] of bays.entries()) {
    if (i !== 1) k.pane(X(u), ground.y0, ground.y1, winW, { cols: 3, rows: 4, transom: ground.transom, top: { cols: 3, rows: 2 }, colour: C.frame, frame: 0.1 });
    k.pane(X(u), first.y0, first.y1, winW, { cols: 3, rows: 6, rail: first.rail, colour: C.frame, frame: 0.1 });
    k.pane(X(u), second.y0, second.y1, winW, { cols: 3, rows: 4, rail: second.rail, colour: C.frame, frame: 0.1 });
  }
  // voordeur: crème omlijsting met pilasters en hoofdgestel, groene paneeldeur, bovenlicht
  {
    const u0 = door.u - door.w / 2, u1 = door.u + door.w / 2, pw = 0.32;
    k.mat('natuursteen');
    for (const pu of [u0 - pw, u1]) {
      k.block(X(pu), door.y0, WALL, X(pu + pw), 4.6, WALL + 0.12, C.cream);
      k.block(X(pu - 0.03), door.y0, WALL, X(pu + pw + 0.03), door.y0 + 0.35, WALL + 0.15, C.creamShade); // basement
      k.block(X(pu - 0.03), 4.45, WALL, X(pu + pw + 0.03), 4.6, WALL + 0.16, C.creamShade); // kapiteel
    }
    k.block(X(u0 - pw - 0.05), 4.6, WALL, X(u1 + pw + 0.05), 4.85, WALL + 0.14, C.cream); // architraaf/fries
    k.ledge(X(u0 - pw - 0.15), X(u1 + pw + 0.15), 4.85, steppedProfile([[0.18, 0.06], [0.24, 0.06], [0.3, 0.1]]), C.cream);
    k.block(X(u0), door.y1 - 0.02, 0.02, X(u1), door.y1 + 0.05, WALL, C.cream); // latei in de dag
    k.pane(X(door.u), 3.45, door.y1, door.w, { cols: 3, rows: 2, colour: C.frame, frame: 0.09 });
    k.mat('schrijnwerk').block(X(u0), door.y0, 0.02, X(u1), 3.45, 0.06, C.frame); // kozijn
    const leaf = (a, b) => {
      k.block(X(a), door.y0 + 0.02, 0.05, X(b), 3.38, 0.09, C.green);
      for (const [y0, y1] of [[1.3, 2.1], [2.3, 3.2]]) k.block(X(a + 0.1), y0, 0.09, X(b - 0.1), y1, 0.11, '264a3a');
    };
    leaf(u0 + 0.08, door.u - 0.01); leaf(door.u + 0.01, u1 - 0.08);
    // stoep: 6 treden van 17,5 cm, hardsteen, met leuningen
    k.mat('natuursteen');
    for (let s = 0; s < 6; s++) {
      const y = door.y0 - (s + 1) * 0.175, d = WALL + 0.25 + s * 0.28;
      k.block(X(u0 - 0.15), -0.4, WALL, X(u1 + 0.15), y + 0.175, d, s % 2 ? C.stone : '94928c');
    }
    k.mat('ijzer');
    for (const uu of [u0 - 0.12, u1 + 0.12]) {
      k.rod([X(uu), door.y0 + 0.9, WALL + 0.1], [X(uu), 0.9, WALL + 1.75], 0.022, C.iron);
      for (const t of [0.15, 0.85]) { const zz = WALL + 0.1 + t * 1.65, yy = door.y0 - t * (door.y0); k.rod([X(uu), yy - 0.05, zz], [X(uu), yy + 0.9, zz], 0.018, C.iron); }
    }
    // lantaarns naast de deur
    for (const uu of [u0 - pw - 0.45, u1 + pw + 0.45]) lantern(X(uu), 3.55, WALL);
  }
  // keldertrap 't Vaatje onder het derde raam: leuning langs de gevel
  k.mat('ijzer');
  k.rod([X(bays[2] - 0.9), 1.0, WALL + 0.95], [X(bays[2] + 0.5), 0.25, WALL + 0.95], 0.02, C.iron);
  for (const uu of [bays[2] - 0.9, bays[2] - 0.2, bays[2] + 0.5]) k.rod([X(uu), 0, WALL + 0.95], [X(uu), 1.0 - ((uu - bays[2] + 0.9) / 1.4) * 0.75, WALL + 0.95], 0.018, C.iron);
  // bord "CAFÉ 'T VAATJE" boven het kelderraam
  k.mat('schrijnwerk').block(X(bays[2] - 0.4), 0.95, WALL + 0.04, X(W39 - 0.25), 1.27, WALL + 0.08, C.board);
  k.mat('natuursteen').sign("CAFÉ 'T VAATJE", X((bays[2] - 0.4 + W39 - 0.25) / 2), 1.03, WALL + 0.08, { font: archivo, fit: 2.6, depth: 0.01, colour: C.white });

  // gevelletters: blauwe neon-schrijfletters "Drie Gezusters" (5,4 m breed, basislijn 6,05 m) en groen "Heineken" met rode ster
  k.mat('neon').sign('Drie Gezusters', X(5.83), 6.05, WALL + 0.02, { font: lobster, fit: 5.4, depth: 0.07, colour: C.neonBlue });
  k.sign('Heineken', X(2.15), 6.12, WALL + 0.02, { font: heinekenFont, fit: 1.75, depth: 0.05, colour: C.heineken });
  star(X(1.05), 6.28, WALL + 0.03, 0.17, C.star);
  // kroonlijst: architraaf, fries met panelen, tandlijst, gootlijst (crème hout/stuc)
  k.mat('natuursteen');
  k.ledge(X(0), X(W39), FRIEZE, steppedProfile([[0.18, 0.08], [0.22, 0.07]]), C.cream);
  k.block(X(0), FRIEZE + 0.15, 0, X(W39), 14.62, 0.2, C.cream);
  for (let i = 0; i < 10; i++) {
    const pu = 0.35 + (i * (W39 - 0.7)) / 10 + 0.06;
    k.block(X(pu), 14.1, 0.2, X(pu + (W39 - 0.7) / 10 - 0.12), 14.5, 0.225, C.creamShade);
  }
  k.ledge(X(-0.05), X(W39 + 0.05), 14.62, rectProfile(0.3, 0.06), C.cream);
  for (let u = 0.1; u < W39; u += 0.16) k.block(X(u), 14.68, 0.2, X(u + 0.08), 14.78, 0.36, C.cream); // tandlijst
  k.ledge(X(-0.15), X(W39 + 0.15), 14.78, steppedProfile([[0.36, 0.06], [0.45, 0.06], [0.56, 0.1], [0.62, 0.1], [0.66, 0.06]]), C.cream);
  k.ledge(X(-0.15), X(W39 + 0.15), 15.16, steppedProfile([[0.66, 0.03], [0.6, 0.06]]), C.creamShade);
  // fronton boven de middelste twee assen
  {
    const a = 2.3, b = W39 - 2.3, top = 16.4, base = 15.25;
    k.slab([[X(a), base], [X(b), base], [X(W39 / 2), top]], 0.05, 0.22, C.cream);
    const prof = steppedProfile([[0.12, 0.06], [0.2, 0.08], [0.26, 0.08]]);
    k.ledgeAlong(X(a - 0.25), base - 0.02, X(W39 / 2), top + 0.06, prof, C.cream);
    k.ledgeAlong(X(W39 / 2), top + 0.06, X(b + 0.25), base - 0.02, prof, C.cream);
    k.slab(ellipse(X(W39 / 2), 15.72, 0.36, 0.24, 14), 0.22, 0.26, C.creamShade); // cartouche
  }
  // schoorstenen met kap (twee, links op het dak)
  for (const u of [1.0, 3.9]) chimney(X(u), -3.4);
}

// ───────────────────────── Grote Markt 39: zijgevel Gelkingestraat ─────────────────────────
// Voorste 6,76 m (zelfde hoogte als de voorgevel): wit gepleisterd met een groot lichtpaneel; achterste deel lager (schil).
const g39z = gevel('0014100010923283', [95.6, 126.7], [100, 140.1]);
{
  k.node('gm39-zij');
  const L = g39z.breedte, X = (u) => u - L / 2;
  const FRONT = 6.76;
  k.mat('natuursteen').slab(rect(X(0), 1.0, X(FRONT), 13.85), 0, 0.1, C.plaster);
  k.slab(rect(X(0), -0.4, X(FRONT), 1.0), 0, 0.14, C.stone);
  k.block(X(0), 0.94, 0, X(FRONT), 1.04, 0.17, C.stoneDark);
  // lichtpaneel in donkere lijst
  k.mat('ijzer').block(X(0.55), 2.1, 0.1, X(FRONT - 0.15), 13.0, 0.2, '3a3d40');
  k.mat('glas').block(X(0.65), 2.2, 0.2, X(FRONT - 0.25), 12.9, 0.215, C.panel);
  // kroonlijst loopt door om de hoek
  k.mat('natuursteen');
  k.ledge(X(0), X(FRONT), 13.85, steppedProfile([[0.18, 0.08], [0.22, 0.07]]), C.cream);
  k.block(X(0), 14.0, 0, X(FRONT), 14.62, 0.2, C.cream);
  k.ledge(X(0), X(FRONT), 14.62, rectProfile(0.3, 0.06), C.cream);
  k.ledge(X(-0.66), X(FRONT), 14.78, steppedProfile([[0.36, 0.06], [0.45, 0.06], [0.56, 0.1], [0.62, 0.1], [0.66, 0.06]]), C.cream);
  // camera op de hoek
  k.mat('ijzer').block(X(0.2), 8.6, 0.1, X(0.4), 8.9, 0.45, 'e8e8e8');
}

// ───────────────────────── Grote Markt 38: Hoppe ─────────────────────────
// BAG 0014100010913535, 4,81 m. Rood geschilderde halsgevel met witte klauwstukken, oculus met verguld kader,
// 19e-eeuwse witte houten pui (RCE 18471). Hoogtes uit Mapillary 133734702124660 (schaal 56,7 px/m via Groote Griet).
const g38 = gevel('0014100010913535', [104.6, 123.4], [109.4, 123.1]);
{
  k.node('gm38-voor');
  const W = g38.breedte, X = (u) => u - W / 2, c = W / 2;
  const red = '9a2a2a', white = 'f3efe6', gold = 'c9a24a', WALL = 0.12, SH = 9.75;
  const rows = [[5.25, 6.95], [7.35, 9.0]];
  const holes = [];
  for (const [y0, y1] of rows) for (const u of [c - 0.85, c + 0.85]) holes.push(rect(X(u - 0.55), y0, X(u + 0.55), y1));
  k.mat('natuursteen').slab(rect(X(0), 4.85, X(W), SH), 0, WALL, red, { holes });
  for (const [y0, y1] of rows) for (const u of [c - 0.85, c + 0.85]) {
    k.pane(X(u), y0, y1, 1.1, { cols: 2, rows: 4, rail: (y0 + y1) / 2, colour: white, frame: 0.09 });
    k.mat('natuursteen').block(X(u - 0.62), y0 - 0.08, 0, X(u + 0.62), y0, WALL + 0.07, white);
    k.block(X(u - 0.62), y1, WALL, X(u + 0.62), y1 + 0.12, WALL + 0.04, white); // latei
  }
  // schouderlijst en hals met kap; witte rand = iets grotere plaat erachter
  k.ledge(X(-0.02), X(W + 0.02), SH - 0.18, steppedProfile([[0.12, 0.08], [0.2, 0.1]]), white);
  const neck = 2.3;
  k.slab(gableOutline('hals', { x0: X(c - 1.4), x1: X(c + 1.4), y0: SH, top: 13.12, neck: neck + 0.24, cap: 0.62 }), 0, WALL, white);
  k.slab(gableOutline('hals', { x0: X(c - 1.4), x1: X(c + 1.4), y0: SH, top: 12.95, neck, cap: 0.5 }), WALL, WALL + 0.03, red,
    { holes: [rect(X(c - 0.5), SH + 0.2, X(c + 0.5), SH + 1.35)] });
  k.pane(X(c), SH + 0.2, SH + 1.35, 1.0, { cols: 2, rows: 3, colour: white, frame: 0.08, z: 0.05 });
  k.mat('ijzer');
  for (let i = 0; i <= 10; i++) k.rod([X(c - 0.48 + i * 0.096), SH + 0.2, WALL + 0.12], [X(c - 0.48 + i * 0.096), SH + 0.68, WALL + 0.12], 0.008, 'e8e4da');
  k.block(X(c - 0.52), SH + 0.66, WALL + 0.08, X(c + 0.52), SH + 0.7, WALL + 0.16, 'e8e4da');
  k.mat('natuursteen').slab(ellipse(X(c), 11.95, 0.36, 0.42, 16), WALL + 0.03, WALL + 0.07, gold);
  k.slab(ellipse(X(c), 11.95, 0.2, 0.26, 14), WALL + 0.07, WALL + 0.08, '2a2a2a');
  k.block(X(c - 0.5), SH + 1.35, WALL + 0.02, X(c + 0.5), SH + 1.5, WALL + 0.08, white);
  // klauwstukken: witte vullingen met voluut en verguld loofwerk
  for (const side of [-1, 1]) {
    const xn = c + side * (neck / 2 + 0.12), xe = c + side * (W / 2 - 0.05);
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([X(xe + (xn - xe) * (1 - Math.cos((t * Math.PI) / 2))), SH + 1.45 * Math.sin((t * Math.PI) / 2)]); }
    k.slab([[X(xn), SH], ...pts.reverse()], 0, WALL + 0.02, white);
    // voluut (slakkenhuis): spiraal van staafjes op de schouder, wit met vergulde kern (Commons 24300520)
    const vx = c + side * (W / 2 - 0.45), vy = SH + 0.45;
    k.rod([X(vx), vy, 0.05], [X(vx), vy, WALL + 0.1], 0.42, white, { n: 16 });
    let prev = null;
    for (let i = 0; i <= 24; i++) {
      const a = side * i * 0.45, r = 0.4 - i * 0.013, q = [X(vx) + r * Math.cos(a), vy + r * Math.sin(a), WALL + 0.14];
      if (prev) k.rod(prev, q, 0.025, 'c9c3b6', { n: 5 });
      prev = q;
    }
    k.rod([X(c + side * (W / 2 - 0.42)), SH + 0.38, WALL + 0.12], [X(c + side * (W / 2 - 0.42)), SH + 0.38, WALL + 0.15], 0.16, gold, { n: 10 });
    k.block(X(xn + side * 0.05) - 0.08, SH + 0.3, WALL + 0.02, X(xn + side * 0.05) + 0.08, SH + 1.7, WALL + 0.09, gold);
  }
  // witte houten pui: plint, pilasters, deur in het midden, twee vensters, fries met letters, kroonlijst
  k.mat('schrijnwerk');
  k.block(X(0), -0.4, 0, X(W), 0.35, 0.18, '2c2f2c');
  for (const [u0, u1] of [[0, 0.28], [1.42, 1.62], [3.19, 3.39], [W - 0.28, W]]) k.block(X(u0), 0.35, 0, X(u1), 3.75, 0.2, white);
  for (const [u0, u1] of [[0.28, 1.42], [3.39, W - 0.28]]) {
    k.block(X(u0), 0.35, 0, X(u1), 0.95, 0.1, white);
    k.pane(X((u0 + u1) / 2), 0.95, 3.75, u1 - u0, { cols: 2, rows: 3, transom: 3.05, top: { cols: 2, rows: 1 }, colour: white, frame: 0.07 });
  }
  k.pane(X(c), 0.35, 3.75, 1.57, { cols: 2, rows: 2, transom: 3.05, top: { cols: 2, rows: 1 }, panel: 1.6, panelColour: '22352b', colour: '22352b', frame: 0.08 });
  k.block(X(0), 3.75, 0, X(W), 4.4, 0.18, white);
  k.ledge(X(-0.05), X(W + 0.05), 4.4, steppedProfile([[0.24, 0.08], [0.32, 0.1], [0.36, 0.06]]), white);
  k.block(X(0), 4.64, 0, X(W), 4.85, 0.1, red);
  k.mat('neon').sign('Heineken', X(1.35), 3.93, 0.18, { font: heinekenFont, fit: 1.55, depth: 0.04, colour: C.heineken });
  star(X(0.4), 4.06, 0.2, 0.12, C.star);
  letters(k, 'Café Hoppe', X(3.55), 4.08, 0.18, 1.55, 0.32, { font: 'alfaslab', colour: 'e8262a', depth: 0.04 }); // foto 2010: rode neon 'Café Hoppe', vette slabletter
  for (const u of [1.52, 3.29]) lantern(X(u), 2.75, 0.2);
}

// ───────────────────────── Grote Markt 37: De Groote Griet ─────────────────────────
// BAG 0014100010906600, gevel 6,56 m. Later verhoogde 2e verdieping met rechte witte kroonlijst (RCE 18470).
const g37 = gevel('0014100010906600', [109.4, 123.1], [115.9, 122.2]);
{
  k.node('gm37-voor');
  const W = g37.breedte, X = (u) => u - W / 2;
  const brick = '6a3428', white = 'f2efe7', WALL = 0.13;
  const bays = [1.6, 3.4, 5.15], ww = 1.25;
  const rows = [[5.66, 8.04], [9.1, 11.34]];
  const holes = [];
  for (const [y0, y1] of rows) for (const u of bays) holes.push(rect(X(u - ww / 2), y0, X(u + ww / 2), y1));
  k.mat('baksteen').slab(rect(X(0), 5.1, X(W), 11.92), 0, WALL, brick, { holes });
  for (const [y0, y1] of rows) for (const u of bays) {
    k.pane(X(u), y0, y1, ww, { cols: 2, rows: 4, rail: (y0 + y1) / 2 + 0.1, colour: white, frame: 0.09 });
    k.mat('natuursteen').block(X(u - ww / 2 - 0.05), y0 - 0.08, 0, X(u + ww / 2 + 0.05), y0, WALL + 0.07, white);
    k.mat('baksteen').arch(X(u), y1 + 0.02, ww + 0.08, 0, 0.18, WALL - 0.005, WALL + 0.01, '7a3e30');
  }
  k.mat('natuursteen').block(X(3.05), 8.42, WALL, X(3.75), 8.78, WALL + 0.05, white); // gevelsteentje
  k.ledge(X(0), X(W), 11.92, steppedProfile([[0.12, 0.1], [0.16, 0.05]]), white);
  k.block(X(0), 12.07, 0, X(W), 12.38, 0.16, white);
  k.ledge(X(-0.1), X(W + 0.1), 12.38, steppedProfile([[0.25, 0.06], [0.38, 0.08], [0.46, 0.1], [0.42, 0.06]]), white);
  // pui: witte stijlen, groot glas, ingang in het midden, donkergroen fries met gouden letters
  k.mat('schrijnwerk');
  k.block(X(0), -0.4, 0, X(W), 0.5, 0.18, '1f2b25');
  for (const [u0, u1] of [[0, 0.25], [2.2, 2.45], [4.15, 4.4], [W - 0.25, W]]) k.block(X(u0), 0.5, 0, X(u1), 4.1, 0.22, white);
  for (const [u0, u1] of [[0.25, 2.2], [4.4, W - 0.25]]) k.pane(X((u0 + u1) / 2), 0.5, 4.1, u1 - u0, { cols: 3, rows: 2, transom: 3.2, top: { cols: 4, rows: 1 }, colour: white, frame: 0.07 });
  k.pane(X(3.3), 0.15, 4.1, 1.7, { cols: 1, rows: 1, transom: 3.2, top: { cols: 3, rows: 1 }, panel: 1.1, panelColour: '2b2018', colour: '2b2018', frame: 0.08, z: -0.05 });
  k.block(X(0), 4.1, 0, X(W), 4.35, 0.2, '1d4a34');
  k.block(X(0), 4.35, 0, X(W), 5.0, 0.2, '1c2420');
  k.ledge(X(-0.05), X(W + 0.05), 5.0, steppedProfile([[0.26, 0.06], [0.32, 0.08]]), white);
  // Foto Commons 2010: boven de witte lijst op de baksteen rode ster + groen 'Heineken' en gouden 'GROOTE GRIET';
  // op het groene fries eronder witte letters 'Heineken  café DE GROOTE GRIET  Heineken' met rode sterren.
  k.mat('neon').sign('GROOTE GRIET', X(4.45), 5.17, WALL + 0.02, { font: playfair, fit: 3.6, depth: 0.04, colour: 'e1b54a' });
  k.sign('Heineken', X(1.45), 5.19, WALL + 0.02, { font: heinekenFont, fit: 1.35, depth: 0.04, colour: C.heineken });
  star(X(0.55), 5.34, WALL + 0.03, 0.14, C.star);
  letters(k, 'café DE GROOTE GRIET', X(W / 2), 4.55, 0.2, 2.6, 0.18, { font: 'archivoBlack', colour: 'f4f4f0', depth: 0.015 });
  for (const u of [0.95, W - 0.95]) {
    letters(k, 'Heineken', X(u + 0.08), 4.55, 0.2, 0.85, 0.16, { font: 'archivoBlack', colour: 'f4f4f0', depth: 0.015 });
    star(X(u - 0.48), 4.56, 0.2, 0.07, C.star);
  }
  k.mat('natuursteen').slab(ellipse(X(3.3), 3.45, 0.42, 0.36, 18), 0.25, 0.3, 'b8893a'); // uithangschild
  k.slab(ellipse(X(3.3), 3.45, 0.33, 0.27, 16), 0.3, 0.31, '3a2a1c');
  for (const u of [2.32, 4.28]) lantern(X(u), 3.0, 0.22);
}

// ───────────────────────── Grote Markt 36: klokgevel 1730 ─────────────────────────
// BAG 0014100010913536 (westelijk deel), gevel 7,5 m, top 17,3 m (3D BAG). Donkere baksteen, okergele kozijnen,
// klokvormige bekroning met jaartal 1730 (RCE 18469). Stoep met trap links.
const g36 = gevel('0014100010913536', [116.7, 123.6], [123.9, 121.5]);
{
  k.node('gm36-klok');
  const W = g36.breedte, X = (u) => u - W / 2, c = W / 2;
  const brick = '4f2c24', ochre = 'd5ae4c', WALL = 0.14, SH = 13.2;
  const bays = [c - 2.3, c, c + 2.3], ww = 1.42;
  const rows = [[7.05, 9.9], [10.7, 12.4]], ground = [1.7, 5.4];
  const holes = [];
  for (const [y0, y1] of rows) for (const u of bays) holes.push(rect(X(u - ww / 2), y0, X(u + ww / 2), y1));
  for (const u of bays.slice(1)) holes.push(rect(X(u - ww / 2), ground[0], X(u + ww / 2), ground[1]));
  holes.push(rect(X(bays[0] - 0.65), 1.35, X(bays[0] + 0.65), 4.6)); // deur
  k.mat('baksteen').slab(rect(X(0), 1.0, X(W), SH), 0, WALL, brick, { holes });
  k.mat('natuursteen').slab(rect(X(0), -0.4, X(W), 1.0), 0, WALL + 0.03, '5b5550');
  for (const [y0, y1] of rows) for (const u of bays) {
    k.pane(X(u), y0, y1, ww, { cols: 2, rows: 4, rail: (y0 + y1) / 2, colour: ochre, frame: 0.1 });
    k.mat('natuursteen').block(X(u - ww / 2 - 0.05), y0 - 0.08, 0, X(u + ww / 2 + 0.05), y0, WALL + 0.07, 'b9b2a3');
  }
  for (const u of bays.slice(1)) k.pane(X(u), ground[0], ground[1], ww, { cols: 2, rows: 4, transom: 4.4, top: { cols: 2, rows: 1 }, colour: ochre, frame: 0.1 });
  k.pane(X(bays[0]), 1.35, 4.6, 1.3, { cols: 1, rows: 1, transom: 3.7, top: { cols: 3, rows: 1 }, panel: 3.6, panelColour: '213328', colour: ochre, frame: 0.09 });
  // stoep met trap naar links (gezien van de straat) en leuning
  k.mat('natuursteen');
  for (let st = 0; st < 7; st++) k.block(X(bays[0] - 0.8), -0.4, WALL, X(bays[0] + 0.8), 1.35 - st * 0.19, WALL + 0.3 + st * 0.27, st % 2 ? '6e6a64' : '7a766f');
  k.mat('ijzer').rod([X(bays[0] + 0.85), 2.25, WALL + 0.15], [X(bays[0] + 0.85), 1.0, WALL + 2.0], 0.022, C.iron);
  // klokvormige top met bovenvenster, jaartal en kuif
  const klok = gableOutline('klok', { x0: X(0), x1: X(W), y0: SH, top: 17.32, neck: 3.3, waist: 1.5 });
  k.mat('baksteen').slab(klok, 0, WALL, brick, { holes: [rect(X(c - 0.6), 13.45, X(c + 0.6), 14.75)] });
  k.pane(X(c), 13.45, 14.75, 1.2, { cols: 2, rows: 2, colour: ochre, frame: 0.09 });
  k.mat('ijzer');
  for (let i = 0; i <= 8; i++) k.rod([X(c - 0.5 + i * 0.125), 13.45, WALL + 0.06], [X(c - 0.5 + i * 0.125), 14.05, WALL + 0.06], 0.01, '202020');
  k.mat('natuursteen').sign('1730', X(c), 15.35, WALL, { font: playfair, fit: 0.95, depth: 0.03, colour: 'cfc6b2' });
  k.slab(ellipse(X(c), 17.25, 0.42, 0.36, 14), WALL - 0.02, WALL + 0.08, '8a8378'); // kuif/kartouche
  for (const side of [-1, 1]) k.rod([X(c + side * (W / 2 - 0.15)), SH + 0.15, WALL], [X(c + side * (W / 2 - 0.15)), SH + 0.15, WALL + 0.12], 0.17, '8a8378', { n: 10 });
  // afdekking van de klok: stenen rand langs de omtrek
  for (let i = 0; i < klok.length - 1; i++) {
    const [ax, ay] = klok[i], [bx, by] = klok[i + 1];
    if (ay < SH + 0.01 && by < SH + 0.01) continue;
    k.ledgeAlong(ax, ay - 0.06, bx, by - 0.06, [[0, 0], [0.2, 0], [0.2, 0.1], [0, 0.1]], '7c766b');
  }
  // gevelletters: "Drie Gezusters" in neon boven de begane grond, Heineken links
  k.mat('neon').sign('Drie Gezusters', X(c + 0.9), 5.95, WALL + 0.02, { font: lobster, fit: 4.6, depth: 0.07, colour: C.neonBlue });
  k.sign('Heineken', X(bays[0] - 0.1), 6.0, WALL + 0.02, { font: heinekenFont, fit: 1.3, depth: 0.04, colour: C.heineken });
  star(X(bays[0] - 0.95), 6.13, WALL + 0.03, 0.12, C.star);
  lantern(X(bays[0] + 0.95), 3.4, WALL);
}

// ───────────────────────── Grote Markt 36: Hotel de Doelen ─────────────────────────
// BAG 0014100010913536 (oostelijk deel), gevel 10,75 m, kroonlijst ~15,4 m (3D BAG). Indeling geschat uit
// Commons 11624605 (2010): 4 assen, ingang rechts met stoep, gele pui van het souterrain, HOTEL DE DOELEN.
const g36d = gevel('0014100010913536', [124.3, 122.8], [134.5, 119.4]);
{
  k.node('gm36-doelen');
  const W = g36d.breedte, X = (u) => u - W / 2;
  const brick = '5a3128', frame = 'efe9da', WALL = 0.14;
  const bays = [1.55, 4.0, 6.45, 8.95], ww = 1.4;
  const rows = [[6.4, 9.1], [9.85, 12.25], [12.95, 14.25]], ground = [3.0, 5.5];
  const holes = [];
  for (const [y0, y1] of rows) for (const u of bays) holes.push(rect(X(u - ww / 2), y0, X(u + ww / 2), y1));
  for (const u of bays.slice(0, 3)) holes.push(rect(X(u - ww / 2), ground[0], X(u + ww / 2), ground[1]));
  holes.push(rect(X(bays[3] - 0.7), 2.4, X(bays[3] + 0.7), 5.3));
  k.mat('baksteen').slab(rect(X(0), 2.6, X(W), 14.6), 0, WALL, brick, { holes });
  for (const [y0, y1] of rows) for (const u of bays) {
    k.pane(X(u), y0, y1, ww, { cols: 2, rows: 4, rail: (y0 + y1) / 2, colour: frame, frame: 0.1 });
    k.mat('baksteen').arch(X(u), y1 + 0.02, ww + 0.1, 0.14, 0.22, WALL - 0.005, WALL + 0.012, '6a3a2e');
  }
  for (const u of bays.slice(0, 3)) k.pane(X(u), ground[0], ground[1], ww, { cols: 2, rows: 3, transom: 4.7, top: { cols: 2, rows: 1 }, colour: frame, frame: 0.1 });
  // ingang: gele omlijsting, deur, stoep
  k.mat('natuursteen').block(X(bays[3] - 0.95), 2.4, 0, X(bays[3] + 0.95), 5.7, WALL + 0.1, 'd9b23c');
  k.pane(X(bays[3]), 2.4, 5.3, 1.4, { cols: 1, rows: 1, transom: 4.4, top: { cols: 3, rows: 1 }, panel: 4.3, panelColour: '2b1d16', colour: '2b1d16', frame: 0.08, z: WALL + 0.02 });
  for (let st = 0; st < 8; st++) k.block(X(bays[3] - 0.75), -0.4, WALL, X(bays[3] + 0.75), 2.4 - st * 0.3, WALL + 0.35 + st * 0.28, st % 2 ? '7a766f' : '8a2a2a');
  // gele pui van het souterrain onder de linker drie assen met rode letters
  k.mat('schrijnwerk').block(X(0.2), -0.4, 0, X(7.6), 2.6, 0.2, 'e3bd2e');
  for (const u of [1.0, 2.9, 4.8, 6.7]) k.pane(X(u), 0.15, 2.0, 1.5, { cols: 2, rows: 1, colour: 'e3bd2e', frame: 0.08, z: 0.1 });
  k.block(X(0.2), 2.05, 0.2, X(7.6), 2.5, 0.24, 'b8201f');
  k.mat('natuursteen').sign('STEAKHOUSE BRONCO  ·  ENTREE', X(3.9), 2.15, 0.24, { font: archivo, fit: 6.4, depth: 0.02, colour: 'f6f0e2' });
  k.mat('schrijnwerk').block(X(0.6), 5.65, WALL, X(7.3), 6.1, WALL + 0.05, '2a2522');
  k.mat('neon').sign('HOTEL DE DOELEN', X(3.95), 5.73, WALL + 0.05, { font: playfair, fit: 5.6, depth: 0.03, colour: 'f6f3ea' });
  k.mat('natuursteen');
  k.ledge(X(0), X(W), 14.6, steppedProfile([[0.14, 0.12], [0.2, 0.08]]), 'e8dfc6');
  k.block(X(0), 14.8, 0, X(W), 15.15, 0.18, 'e8dfc6');
  k.ledge(X(-0.1), X(W + 0.1), 15.15, steppedProfile([[0.3, 0.06], [0.45, 0.1], [0.5, 0.08]]), 'e8dfc6');
}

const delen = [
  { knoop: 'gm39-voor', bag: '0014100010923283', gevel: g39 },
  { knoop: 'gm39-zij', bag: '0014100010923283', gevel: g39z },
  { knoop: 'gm38-voor', bag: '0014100010913535', gevel: g38 },
  { knoop: 'gm37-voor', bag: '0014100010906600', gevel: g37 },
  { knoop: 'gm36-klok', bag: '0014100010913536', gevel: g36 },
  { knoop: 'gm36-doelen', bag: '0014100010913536', gevel: g36d },
];
save('drie-gezusters', k, delen, { bron: 'docs/panden/drie-gezusters.md' });

// ───────────────────────── hulpjes ─────────────────────────
/** Vijfpuntige ster (Heineken) als dunne plaat. */
function star(x, y, z, r, col) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; return [x + rr * Math.cos(a), y + rr * Math.sin(a)]; });
  k.slab(pts, z, z + 0.03, col);
}
function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
function ellipse(x, y, rx, ry, n) { return Array.from({ length: n }, (_, i) => [x + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]); }

/** Smeedijzeren wandlantaarn: arm, zeskantige kap, glas (gloeit 's nachts als neon). */
function lantern(x, y, z) {
  const prev = k.material;
  k.mat('ijzer');
  k.rod([x, y + 0.55, z], [x, y + 0.55, z + 0.42], 0.018, C.iron);
  k.rod([x, y + 0.15, z], [x, y + 0.5, z + 0.36], 0.014, C.iron);
  k.turned(x, y, z + 0.42, [[0, 0.03], [0.05, 0.1], [0.08, 0.13]], C.iron, { n: 6 });
  k.turned(x, y + 0.46, z + 0.42, [[0, 0.15], [0.1, 0.12], [0.2, 0.03], [0.3, 0.01]], C.iron, { n: 6 });
  k.mat('neon').turned(x, y + 0.08, z + 0.42, [[0, 0.11], [0.38, 0.15]], C.lampGlass, { n: 6 });
  k.mat(prev);
}

/** Schoorsteen: gemetselde schacht, lijst, kapje op stijltjes met piramide en makelaar. z = diepte achter de gevel. */
function chimney(x, z) {
  const prev = k.material;
  k.mat('baksteen').block(x - 0.38, 15.6, z - 0.3, x + 0.38, 18.05, z + 0.3, 'a04a37');
  k.mat('natuursteen').block(x - 0.45, 18.05, z - 0.37, x + 0.45, 18.15, z + 0.37, C.creamShade);
  k.mat('dak');
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.block(x + dx * 0.36 - 0.03, 18.15, z + dz * 0.29 - 0.03, x + dx * 0.36 + 0.03, 18.4, z + dz * 0.29 + 0.03, C.lead);
  k.block(x - 0.48, 18.4, z - 0.4, x + 0.48, 18.46, z + 0.4, C.lead);
  k.add([[x - 0.44, 18.46, z - 0.36], [x + 0.44, 18.46, z - 0.36], [x + 0.44, 18.46, z + 0.36], [x - 0.44, 18.46, z + 0.36], [x, 18.78, z]],
    [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]], C.lead);
  k.rod([x, 18.75, z], [x, 19.05, z], 0.02, C.lead);
  k.mat(prev);
}
