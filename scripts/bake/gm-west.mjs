// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt 35 (Grand Theatre, 1929) en 34a (afgeronde hoek, "HOEK"-snackbar) aan de noordwand.
// Bakken: node scripts/bake/gm-west.mjs → public/models/gm-west.glb + public/models/placements.json.
// Bronnen en maten: docs/panden/gm-west.md. Assen per knoop: x rechts gezien vanaf de straat (0 = midden van de
// gevel), y omhoog vanaf de stoep, z naar buiten (0 = gevellijn).
import { createKit, steppedProfile, rectProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const lobster = await loadBakeFont('lobster');
const archivo = await loadBakeFont('archivo');

// kleuren uit Commons 18568953 (2012), 11780381 (2010), 57605394 (2017)
const C = {
  brick: '6a5a42', brickDark: '584a35', yellow: 'd9b040', yellowDark: 'b8922c', glass: '1d2326', steel: '3a3d40',
  plaster: 'e6d6b8', plasterShade: 'cdbd9d', surround: 'efe6cf', frameDark: '1d2430', black: '1b1c1e', granite: '4a3a32',
  neon: 'e6dec4', red: 'c9382b', cream: 'f1e6c8', silver: 'bdb9a8', lead: '55585c', white: 'f4f4f0',
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ───────────────────────── Grote Markt 35: Grand Theatre ─────────────────────────
// BAG 0014100010941759, gevel 18,58 m, hoogte 17,84 m (BAG). Maten uit Commons 18568953 (frontaal, ~78 px/m op de stoep;
// totale hoogte 17,8 m als schaal) en 11780381. u = m vanaf de linkerhoek (34a-kant, oost).
const g35 = gevel('0014100010941759', [153.3, 121.4], [134.8, 119.7]);
{
  k.node('gm35-voor');
  const W = g35.breedte, X = (u) => u - W / 2, WALL = 0.14;
  const Y = C.yellow;
  const TOP = [[X(0), 0], [X(W), 0], [X(W), 17.4], [X(14.4), 17.4], [X(14.4), 17.5], [X(6.3), 17.5], [X(6.3), 17.7], [X(0), 17.7]];
  // gaten
  const holes = [];
  const win = (u0, u1, y0, y1) => holes.push(rect(X(u0), y0, X(u1), y1));
  win(0.2, 1.1, 0.0, 2.75); // gele deur links
  for (const [u0, u1] of [[4.3, 6.4], [6.9, 10.5], [11.1, 13.2]]) win(u0, u1, 0.0, 4.0); // foyer (glaspui)
  for (const [u0, u1] of [[14.8, 15.6], [16.1, 16.9], [17.3, 18.2]]) { win(u0, u1, 0.0, 2.6); win(u0, u1, 2.75, 4.1); } // deuren + bovenlichten
  win(7.7, 10.3, 6.7, 11.1); // trappenhuisvenster
  for (const [u0, u1] of [[4.8, 6.4], [11.1, 12.9]]) win(u0, u1, 6.35, 7.65); // balkondeuren
  for (const [u0, u1] of [[0.4, 1.3], [1.9, 2.8]]) win(u0, u1, 5.8, 6.6); // kleine ramen links onder het balkon
  for (const [u0, u1] of [[14.7, 15.5], [16.0, 16.7], [17.3, 18.1]]) win(u0, u1, 8.0, 8.8); // rechts, onder de fries
  win(15.7, 16.3, 10.4, 12.6); win(15.7, 16.3, 14.6, 15.4); // smalle ramen rechts
  for (const [u0, u1] of [[5.1, 6.8], [7.7, 10.1], [11.1, 12.8]]) win(u0, u1, 14.5, 15.3); // bovenste ramenrij
  k.mat('baksteen').slab(TOP, 0, WALL, C.brick, { holes });
  // ramen en deuren
  k.mat('schrijnwerk');
  const frame = C.yellow;
  k.pane(X(0.65), 0.0, 2.75, 0.9, { cols: 1, rows: 1, panel: 2.75, panelColour: Y, colour: Y, frame: 0.05, z: 0.04 });
  k.pane(X(5.35), 0.0, 4.0, 2.1, { cols: 1, rows: 4, colour: Y, frame: 0.06, z: 0.2 });
  k.pane(X(8.7), 0.0, 4.0, 3.6, { cols: 4, rows: 4, transom: 2.5, top: { cols: 4, rows: 1 }, colour: Y, frame: 0.06, z: 0.2 });
  k.pane(X(12.15), 0.0, 4.0, 2.1, { cols: 1, rows: 4, colour: Y, frame: 0.06, z: 0.2 });
  for (const u of [15.2, 16.5, 17.75]) {
    k.pane(X(u), 0.0, 2.6, 0.8, { cols: 1, rows: 1, panel: 2.6, panelColour: Y, colour: Y, frame: 0.05, z: 0.04 });
    k.pane(X(u), 2.75, 4.1, 0.8, { cols: 1, rows: 3, colour: Y, frame: 0.05, z: 0.04 });
  }
  for (const [u0, u1] of [[0.4, 1.3], [1.9, 2.8]]) k.pane(X((u0 + u1) / 2), 5.8, 6.6, u1 - u0, { cols: 2, rows: 2, colour: frame, frame: 0.05, z: 0.04 });
  for (const [u0, u1] of [[4.8, 6.4], [11.1, 12.9]]) k.pane(X((u0 + u1) / 2), 6.35, 7.65, u1 - u0, { cols: 2, rows: 4, panel: 6.75, panelColour: Y, colour: Y, frame: 0.06, z: 0.04 });
  for (const [u0, u1] of [[14.7, 15.5], [16.0, 16.7], [17.3, 18.1]]) k.pane(X((u0 + u1) / 2), 8.0, 8.8, u1 - u0, { cols: 2, rows: 2, colour: frame, frame: 0.05, z: 0.04 });
  k.pane(X(16.0), 10.4, 12.6, 0.6, { cols: 1, rows: 6, colour: frame, frame: 0.05, z: 0.04 });
  k.pane(X(16.0), 14.6, 15.4, 0.6, { cols: 1, rows: 3, colour: frame, frame: 0.05, z: 0.04 });
  k.pane(X(5.95), 14.5, 15.3, 1.7, { cols: 2, rows: 2, colour: frame, frame: 0.05, z: 0.04 });
  k.pane(X(8.9), 14.5, 15.3, 2.4, { cols: 4, rows: 2, colour: frame, frame: 0.05, z: 0.04 });
  k.pane(X(11.95), 14.5, 15.3, 1.7, { cols: 3, rows: 2, colour: frame, frame: 0.05, z: 0.04 });
  // trappenhuisvenster: gele zigzag-roedes (visgraat) over 2,4 × 4,4 m
  {
    const x0 = X(7.7), x1 = X(10.3), y0 = 6.7, y1 = 11.1, xm = (x0 + x1) / 2;
    k.block(x0, y0, 0.02, x1, y0 + 0.07, 0.1, Y); k.block(x0, y1 - 0.07, 0.02, x1, y1, 0.1, Y);
    k.block(x0, y0, 0.02, x0 + 0.07, y1, 0.1, Y); k.block(x1 - 0.07, y0, 0.02, x1, y1, 0.1, Y);
    k.block(xm - 0.03, y0, 0.03, xm + 0.03, y1, 0.09, Y);
    for (let i = 0; i < 9; i++) {
      const ya = y0 + 0.2 + i * 0.47;
      k.rod([x0 + 0.05, ya, 0.06], [xm, ya + 0.62, 0.06], 0.018, Y, { n: 4, caps: false });
      k.rod([x1 - 0.05, ya, 0.06], [xm, ya + 0.62, 0.06], 0.018, Y, { n: 4, caps: false });
    }
    k.mat('glas').add([[x0, y0, 0.03], [x1, y0, 0.03], [x1, y1, 0.03], [x0, y1, 0.03]], [[0, 1, 2, 3]], '4b5a62');
    k.mat('schrijnwerk');
  }
  // gele goot/regenpijp en rand langs de zijkanten
  k.mat('natuursteen');
  k.block(X(0.0), 0, 0, X(0.14), 17.7, WALL + 0.08, Y);
  k.block(X(W - 0.14), 0, 0, X(W), 17.4, WALL + 0.08, Y);
  k.block(X(0), 17.64, 0, X(6.3), 17.74, WALL + 0.1, Y); k.block(X(6.3), 17.44, 0, X(14.4), 17.54, WALL + 0.1, Y); k.block(X(14.4), 17.34, 0, X(W), 17.44, WALL + 0.1, Y);
  // lisenen rechts (verspringend metselwerk)
  for (const u of [14.3, 15.55, 16.95, 18.25]) k.mat('baksteen').block(X(u), 0.0, 0, X(u + 0.22), 17.2, WALL + 0.07, C.brickDark);
  // balkon: bakstenen bak onder de balkondeuren op een gele luifelplaat, stalen hek
  {
    const u0 = 3.3, u1 = 13.5, d = 1.25;
    k.mat('natuursteen').block(X(u0), 4.05, 0, X(u1), 4.3, d, Y); // luifelplaat
    k.mat('baksteen').block(X(u0 + 0.03), 4.3, 0, X(u1 - 0.03), 6.2, d - 0.03, C.brick);
    k.mat('natuursteen').block(X(u0), 6.2, 0, X(u1), 6.3, d, Y);
    k.mat('ijzer');
    k.rod([X(u0 + 0.05), 7.2, d - 0.05], [X(u1 - 0.05), 7.2, d - 0.05], 0.025, C.steel);
    k.rod([X(u0 + 0.05), 6.75, d - 0.05], [X(u1 - 0.05), 6.75, d - 0.05], 0.018, C.steel);
    for (let u = u0 + 0.05; u <= u1; u += 1.1) k.rod([X(u), 6.3, d - 0.05], [X(u), 7.2, d - 0.05], 0.02, C.steel);
    for (const u of [u0 + 0.05, u1 - 0.05]) k.rod([X(u), 6.3, 0.1], [X(u), 7.2, d - 0.05], 0.02, C.steel);
  }
  // "Grand Theatre" in roomwitte neon-schrijfletters, basislijn ~12,0 m
  k.mat('neon').sign('Grand Theatre', X(5.7), 12.1, WALL + 0.04, { font: lobster, fit: 10.1, depth: 0.08, colour: C.neon, slant: 0.0 });
  // metselwerkbanden onder de vensters boven (speklaag)
  k.mat('baksteen');
  for (const [u0, u1] of [[5.1, 6.8], [7.7, 10.1], [11.1, 12.8]]) k.block(X(u0 - 0.08), 14.4, 0, X(u1 + 0.08), 14.5, WALL + 0.05, C.brickDark);
}

// ───────────────────────── Grote Markt 34a: afgeronde hoek ─────────────────────────
// BAG 0014100010916217; gevel = drie facetten van de afgeronde hoek (4,3 + 3,96 + 1,56 m). Hoogtes uit Commons 57605394
// (113 px/m; goot 13,9 m = BAG): zwarte pui tot 4,1 m, ramenrij 5,4–8,7, ramenrij 9,6–12,0, kroonlijst met consoles.
const ZWART_TOP = 4.1;
const facets = [
  { knoop: 'gm34a-c', a: [162.3, 124.8], b: [161.2, 123.7], wins: [0.78], w: 1.0 },
  { knoop: 'gm34a-b', a: [161.2, 123.7], b: [157.5, 122.3], wins: [0.9, 2.5], w: 1.2 },
  { knoop: 'gm34a-a', a: [157.5, 122.3], b: [153.3, 121.4], wins: [0.62, 2.15, 3.68], w: 0.95 },
];
const delen34 = [];
for (const [fi, f] of facets.entries()) {
  const g = gevel('0014100010916217', f.a, f.b);
  delen34.push({ knoop: f.knoop, bag: '0014100010916217', gevel: g });
  k.node(f.knoop);
  const W = g.breedte, X = (u) => u - W / 2, WALL = 0.12;
  const rows = [[5.4, 8.7], [9.6, 12.0]];
  const holes = [];
  for (const u of f.wins) for (const [y0, y1] of rows) holes.push(rect(X(u - f.w / 2), y0, X(u + f.w / 2), y1));
  k.mat('natuursteen').slab(rect(X(0), ZWART_TOP, X(W), 13.3), 0, WALL, C.plaster, { holes });
  for (const u of f.wins) for (const [y0, y1] of rows) {
    k.pane(X(u), y0, y1, f.w, { cols: 2, rows: y1 - y0 > 3 ? 6 : 4, rail: y1 - y0 > 3 ? y0 + (y1 - y0) * 0.55 : null, colour: C.frameDark, frame: 0.06, z: 0.03, glass: '3a2f2c' });
    k.mat('natuursteen');
    // omlijsting: crème stucrand rond het raam, doorlopende dorpel
    const s = 0.14;
    k.block(X(u - f.w / 2 - s), y0 - 0.12, 0, X(u + f.w / 2 + s), y0, WALL + 0.06, C.surround);
    k.block(X(u - f.w / 2 - s), y1, 0, X(u + f.w / 2 + s), y1 + s, WALL + 0.04, C.surround);
    k.block(X(u - f.w / 2 - s), y0, 0, X(u - f.w / 2), y1, WALL + 0.04, C.surround);
    k.block(X(u + f.w / 2), y0, 0, X(u + f.w / 2 + s), y1, WALL + 0.04, C.surround);
  }
  // zwarte tegelpui
  k.mat('natuursteen').block(X(0), 0, 0, X(W), ZWART_TOP, WALL + 0.04, C.black);
  k.block(X(0), 2.75, WALL + 0.04, X(W), 3.95, WALL + 0.06, C.cream); // witte panelen boven de automaten
  k.block(X(0), 3.95, WALL + 0.04, X(W), ZWART_TOP + 0.05, WALL + 0.07, C.black);
  // automaten (zilveren kluisjes) en ingang
  const auto = (u0, u1) => {
    k.mat('ijzer').block(X(u0), 0.95, WALL + 0.04, X(u1), 2.45, WALL + 0.1, C.silver);
    for (let u = u0 + 0.38; u < u1 - 0.1; u += 0.38) k.block(X(u) - 0.01, 0.95, WALL + 0.1, X(u) + 0.01, 2.45, WALL + 0.12, '6b685c');
    for (let y = 1.2; y < 2.4; y += 0.3) k.block(X(u0), y, WALL + 0.1, X(u1), y + 0.015, WALL + 0.12, '6b685c');
    k.mat('natuursteen').block(X(u0), 0, WALL + 0.04, X(u1), 0.95, WALL + 0.1, '2a211c'); // donker onderstuk
    k.block(X(u0), 2.45, WALL + 0.04, X(u1), 2.75, WALL + 0.1, '8c5a2a'); // reclamestrook
  };
  if (fi === 1) auto(0.35, W - 0.4);
  if (fi === 0) auto(0.25, W - 0.2);
  if (fi === 2) { auto(0.25, 1.6); auto(2.0, 2.9); k.mat('natuursteen').block(X(3.05), 0, WALL + 0.04, X(W - 0.15), 2.45, WALL + 0.1, C.granite); }
  // glazen luifel op stalen consoles (y 3,35)
  k.mat('glas').block(X(0), 3.3, WALL + 0.04, X(W), 3.34, 0.9, 'a9c0c4');
  k.mat('ijzer');
  for (let u = 0.3; u < W; u += 1.0) k.rod([X(u), 3.0, WALL + 0.05], [X(u), 3.32, 0.88], 0.02, C.steel);
  // kroonlijst: fries, lijst en consoles per pijler
  k.mat('natuursteen');
  k.block(X(0), 12.55, 0, X(W), 13.0, WALL + 0.05, C.plasterShade);
  k.ledge(X(-0.02), X(W + 0.02), 13.0, steppedProfile([[0.2, 0.1], [0.34, 0.1], [0.42, 0.14]]), C.plaster);
  for (const u of [0.0, ...f.wins.slice(0, -1).map((v, i) => (v + f.wins[i + 1]) / 2), W]) {
    if (u < 0.05 && fi !== 0) continue;
    k.mat('ijzer').block(X(Math.min(Math.max(u, 0.1), W - 0.1)) - 0.09, 12.1, 0.02, X(Math.min(Math.max(u, 0.1), W - 0.1)) + 0.09, 13.0, 0.3, C.steel);
  }
  // verticaal HOEK-bord (rood op crème, 1,0 × 5,3 m) aan de uiteinden van de bocht, haaks op de gevel
  const blade = (u, yaw) => k.at({ x: X(u), z: 0.55, yaw }, () => {
    k.mat('ijzer').block(-0.52, 4.55, -0.13, 0.52, 9.95, 0.13, C.steel);
    for (const side of [1, -1]) k.at({ yaw: side > 0 ? 0 : Math.PI }, () => {
      for (const [i, ch] of [...'HOEK'].entries()) {
        const y0 = 4.65 + (3 - i) * 1.3;
        k.mat('natuursteen').block(-0.45, y0, 0.12, 0.45, y0 + 1.22, 0.16, C.cream);
        k.mat('neon').sign(ch, 0, y0 + 0.2, 0.16, { font: archivo, size: 1.1, depth: 0.02, colour: C.red });
      }
    });
  });
  if (fi === 0) blade(0.12, Math.PI / 2);
  if (fi === 2) blade(W - 0.12, Math.PI / 2);
}

const delen = [{ knoop: 'gm35-voor', bag: '0014100010941759', gevel: g35 }, ...delen34];
save('gm-west', k, delen, { bron: 'docs/panden/gm-west.md' });
