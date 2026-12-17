// De Drie Gezusters, Grote Markt 36–39 (zuidwand). Bakken: node scripts/bake/drie-gezusters.mjs
// → public/models/drie-gezusters.glb + public/models/placements.json. Bronnen en maten: docs/panden/drie-gezusters.md.
// Per gevel één knoop; assen: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog vanaf de stoep,
// z naar buiten (0 = gevellijn). De BAG-schil blijft erachter staan (src/panden.js).
import { createKit, steppedProfile, rectProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const lobster = await loadBakeFont('lobster');
const archivo = await loadBakeFont('archivo');

// kleuren (overdag, zoals bedoeld; uit de Commons-foto's 2008/2010 en Mapillary 2020)
const C = {
  brick: '7e3f2f', brickDark: '6a3326', arch: '8d4635', mortar: 'a48c7c',
  cream: 'efe7d2', creamShade: 'd9cfb6', frame: 'f1ebdb', stone: '8d8b86', stoneDark: '6f6d69',
  slate: '3e4146', lead: '55585c', green: '1f3b2e', iron: '1c1c1c', glass: '2a3236',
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

const delen = [
  { knoop: 'gm39-voor', bag: '0014100010923283', gevel: g39 },
  { knoop: 'gm39-zij', bag: '0014100010923283', gevel: g39z },
];
save('drie-gezusters', k, delen, { bron: 'docs/panden/drie-gezusters.md' });

// ───────────────────────── hulpjes ─────────────────────────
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
