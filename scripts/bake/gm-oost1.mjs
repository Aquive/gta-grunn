// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt 40, 45 en 46a (zuidwand, oostkant bij De Drie Gezusters). Bakken: node scripts/bake/gm-oost1.mjs
// → public/models/gm-oost1.glb + regel in public/models/placements.json. Bronnen en maten: docs/panden/grote-markt-40.md,
// grote-markt-45.md en grote-markt-46a.md.
// Per gevel één knoop; assen: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog vanaf de stoep,
// z naar buiten (0 = gevellijn). De BAG-schil blijft erachter staan (src/panden.js).
import { createKit, steppedProfile, rectProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ellipse = (x, y, rx, ry, n) => Array.from({ length: n }, (_, i) => [x + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]);

// ───────────────────────── Grote Markt 40: voorgevel (markt) ─────────────────────────
// BAG 0014100010920588, gevel 7,4 m. Donkerrode baksteen met crème omlijste ramen, 19e-eeuwse donkerrode houten pui met
// rondboogvensters (RCE 18473), stoep met ijzeren hek en trap rechts. Maten uit Commons 11624482/11612921 (2010,
// 74 px/m horizontaal, ≈ 83 px/m verticaal; kroonlijst = BAG-goot 12,9 m) en Mapillary 4218113631574101.
const g40 = gevel('0014100010920588', [89.2, 129.2], [82.3, 132]);
{
  k.node('gm40-voor');
  const W = g40.breedte, X = (u) => u - W / 2;
  const C = { brick: '7f4130', arch: '96503d', cream: 'e9e0c9', creamShade: 'd2c7aa', wood: '86392b', woodDark: '5c241b', frame: 'e9e0c9', iron: '1d1e20', stone: '4a4f54', slab: '5d6368', poster: '8a2b1f', gold: 'c9962f', glass: '1d2326' };
  const WALL = 0.14, FLOOR = 1.4, PUI_TOP = 6.0;
  const win = [1.71, 3.78, 6.1].map((u) => u * (W / 7.4)); // as van de drie vensters, vanaf de linkerhoek (Commons 2010)
  const ww = 1.12;
  const row1 = { y0: 6.8, y1: 9.05 }, row2 = { y0: 9.5, y1: 10.95 };
  const HEAD = 11.45; // onderkant fries

  // baksteen boven de pui met gaten voor de zes vensters
  const holes = [];
  for (const u of win) for (const r of [row1, row2]) holes.push(rect(X(u - ww / 2), r.y0, X(u + ww / 2), r.y1));
  k.mat('baksteen').slab(rect(X(0.1), PUI_TOP + 0.4, X(W - 0.05), HEAD), 0, WALL, C.brick, { holes });
  for (const u of win) for (const r of [row1, row2]) {
    // omlijsting crème (sponningen), strekken van rollaag boven het raam, dorpel
    k.mat('natuursteen');
    k.block(X(u - ww / 2 - 0.16), r.y0 - 0.12, 0, X(u - ww / 2), r.y1 + 0.16, WALL + 0.05, C.cream);
    k.block(X(u + ww / 2), r.y0 - 0.12, 0, X(u + ww / 2 + 0.16), r.y1 + 0.16, WALL + 0.05, C.cream);
    k.block(X(u - ww / 2 - 0.16), r.y1, 0, X(u + ww / 2 + 0.16), r.y1 + 0.16, WALL + 0.05, C.cream);
    k.block(X(u - ww / 2 - 0.2), r.y0 - 0.16, 0, X(u + ww / 2 + 0.2), r.y0, WALL + 0.08, C.creamShade);
    k.mat('baksteen').arch(X(u), r.y1 + 0.17, ww + 0.45, 0, 0.26, WALL - 0.005, WALL + 0.012, C.arch);
  }
  // ramen: zwarte kozijnen met roeden; eerste verdieping met casino-affiches (roulette) erachter
  for (const u of win) {
    k.pane(X(u), row1.y0, row1.y1, ww, { cols: 2, rows: 4, rail: 8.0, colour: '2a2a2c', frame: 0.07, glass: '3a1a14' });
    k.pane(X(u), row2.y0, row2.y1, ww, { cols: 2, rows: 3, colour: '2a2a2c', frame: 0.07, glass: '56646c' });
    k.mat('natuursteen').block(X(u - ww / 2 + 0.07), row1.y0 + 0.07, 0.012, X(u + ww / 2 - 0.07), row1.y1 - 0.07, 0.022, C.poster);
    k.block(X(u - ww / 2 + 0.07), row1.y1 - 0.6, 0.022, X(u + ww / 2 - 0.07), row1.y1 - 0.07, 0.026, 'b3392b');
    k.slab(ellipse(X(u), 7.75, 0.4, 0.45, 18), 0.026, 0.032, C.gold);
    k.slab(ellipse(X(u), 7.75, 0.2, 0.23, 12), 0.032, 0.038, '7a1c14');
    if (u === win[0]) k.block(X(u - 0.4), row1.y0 + 0.12, 0.026, X(u + 0.4), row1.y0 + 0.42, 0.03, 'e6e2d8');
  }

  // fries + kroonlijst (crème): architraaf, tandlijst, gootlijst
  k.mat('natuursteen');
  k.block(X(0), HEAD, 0, X(W), 12.05, 0.14, C.cream);
  k.ledge(X(-0.05), X(W + 0.05), HEAD - 0.1, steppedProfile([[0.18, 0.1]]), C.cream);
  for (let u = 0.12; u < W - 0.1; u += 0.22) k.block(X(u), 12.05, 0.1, X(u + 0.11), 12.19, 0.26, C.creamShade); // tandlijst
  k.ledge(X(-0.12), X(W + 0.12), 12.19, steppedProfile([[0.32, 0.05], [0.42, 0.1], [0.5, 0.07], [0.56, 0.1], [0.5, 0.05]]), C.cream);

  // pui: houten wand met gaten voor bovenlichten (rondboog) en glaspartij
  const P = [0.15, 1.21, 3.43, 5.93, W - 0.15].map((u) => u * (W / 7.4)); // pilastermiddens
  const pw = 0.3;
  const bays = [];
  for (let i = 0; i < 4; i++) bays.push([P[i] + pw / 2 + 0.02, P[i + 1] - pw / 2 - 0.02]);
  const arcs = [[0, [0.5]], [1, [0.25, 0.75]], [2, [0.25, 0.75]], [3, [0.5]]]; // rondboogvensters per vak: positie binnen het vak
  const puiHoles = [];
  for (const [bi, [a, b]] of bays.entries()) {
    puiHoles.push(rect(X(a + 0.05), FLOOR + 0.95, X(b - 0.05), 4.1)); // glaspartij beneden (boven de borstwering)
    for (const f of arcs[bi][1]) {
      const cw = (b - a) / arcs[bi][1].length - 0.07, cx = a + f * (b - a);
      puiHoles.push([[X(cx - cw / 2), 4.3], [X(cx + cw / 2), 4.3], ...k.roundTop(X(cx), 5.1, cw, { rise: cw * 0.5 }).reverse()]);
    }
  }
  k.mat('schrijnwerk').slab(rect(X(0), FLOOR, X(W), PUI_TOP), 0, WALL, C.wood, { holes: puiHoles });
  for (const [bi, [a, b]] of bays.entries()) {
    const n = arcs[bi][1].length;
    // beneden: deuren/ramen met roedes, bovenlicht-regel
    k.pane(X((a + b) / 2), FLOOR + 0.95, 4.1, b - a - 0.1, { cols: n === 2 ? 4 : 2, rows: 2, transom: 3.5, top: { cols: n === 2 ? 4 : 2, rows: 1 }, colour: C.wood, frame: 0.06, glass: '4a585f' });
    for (const f of arcs[bi][1]) {
      const cw = (b - a) / n - 0.07, cx = a + f * (b - a);
      k.pane(X(cx), 4.3, 5.1, cw, { cols: 2, rows: 2, rail: 4.7, arched: cw * 0.5, colour: C.wood, frame: 0.05, glass: '5d6d76' });
    }
    // borstwering: paneel met lijst
    k.block(X(a + 0.05), FLOOR, WALL, X(b - 0.05), FLOOR + 0.95, WALL + 0.03, C.woodDark);
  }
  // pilasters met voet en kapiteel, kroonlijst van de pui, gesneden hoofden aan de uiteinden
  for (const [i, u] of P.entries()) {
    const edge = i === 0 || i === P.length - 1;
    k.block(X(u - pw / 2), FLOOR, 0, X(u + pw / 2), PUI_TOP, WALL + 0.1, C.wood);
    k.block(X(u - pw / 2 - 0.03), FLOOR, 0, X(u + pw / 2 + 0.03), FLOOR + 0.45, WALL + 0.14, C.woodDark);
    k.block(X(u - pw / 2 - 0.03), PUI_TOP - 0.3, 0, X(u + pw / 2 + 0.03), PUI_TOP, WALL + 0.14, C.woodDark);
    if (edge) k.block(X(u - pw / 2), PUI_TOP, 0, X(u + pw / 2), PUI_TOP + 0.95, WALL + 0.12, C.wood);
    k.block(X(u - 0.06), 3.0, WALL + 0.08, X(u + 0.06), 3.4, WALL + 0.15, C.woodDark); // krul
  }
  k.block(X(0), PUI_TOP, 0, X(W), PUI_TOP + 0.4, WALL + 0.12, C.wood);
  k.ledge(X(-0.05), X(W + 0.05), PUI_TOP + 0.4, steppedProfile([[0.24, 0.07], [0.3, 0.06]]), C.woodDark);
  k.ledge(X(-0.04), X(W + 0.04), 4.2, steppedProfile([[0.18, 0.06]]), C.woodDark); // tussenlijst onder de bogen
  // stoep: hardstenen podium met ijzeren hek, trap rechts
  const stepsFrom = P[3] + pw / 2 + 0.1;
  k.mat('natuursteen');
  k.block(X(0), -0.3, 0, X(stepsFrom), FLOOR, 1.5, C.slab);
  k.block(X(0), -0.3, 1.5, X(stepsFrom), FLOOR - 0.02, 1.56, C.stone);
  k.block(X(0), FLOOR - 0.05, 0, X(stepsFrom), FLOOR + 0.02, 1.58, C.stone); // afdeklijst
  for (let s = 0; s < 6; s++) k.block(X(stepsFrom), -0.3, 0, X(W - 0.02), FLOOR - s * 0.23, 0.35 + s * 0.28, s % 2 ? C.stone : '4a4d51');
  k.mat('ijzer');
  const rail = (u0, u1, z) => {
    k.rod([X(u0), FLOOR + 1.0, z], [X(u1), FLOOR + 1.0, z], 0.016, C.iron, { n: 5 });
    k.rod([X(u0), FLOOR + 0.12, z], [X(u1), FLOOR + 0.12, z], 0.012, C.iron, { n: 4 });
    for (let u = u0; u <= u1 + 0.01; u += 0.17) k.rod([X(u), FLOOR + 0.12, z], [X(u), FLOOR + 0.98, z], 0.008, C.iron, { n: 4, caps: false });
  };
  rail(0.12, stepsFrom - 0.05, 1.48);
  for (const u of [0.12, 1.4, 2.7, 4.0, stepsFrom - 0.05]) k.rod([X(u), FLOOR, 1.48], [X(u), FLOOR + 1.08, 1.48], 0.022, C.iron, { n: 5 });
  // hek langs de zijkant van het podium (aan de Gelkingestraat-kant)
  k.rod([X(0.12), FLOOR + 1.0, 0.05], [X(0.12), FLOOR + 1.0, 1.48], 0.016, C.iron, { n: 5 });
  // casinoborden en lampjes
  k.mat('schrijnwerk').block(X(1.5), FLOOR + 0.1, 1.4, X(2.05), FLOOR + 1.35, 1.44, 'd1b06a');
  k.mat('schrijnwerk');
  for (const u of [2.05, 4.6]) { k.rod([X(u), row1.y0 - 0.2, WALL + 0.05], [X(u), row1.y0 - 0.1, WALL + 0.5], 0.02, C.iron); k.block(X(u) - 0.13, row1.y0 - 0.3, WALL + 0.4, X(u) + 0.13, row1.y0 - 0.12, WALL + 0.62, '55585c'); }
}

// ───────────────────────── Grote Markt 40: zijgevel (Gelkingestraat) ─────────────────────────
// Crème gepleisterde zijgevel van 18,2 m (BAG-footprintzijde): zwarte hardstenen plint met keldervensters, hoge
// vensters in drie lagen, gootlijst. Commons 11612837 (2010), Mapillary 473849880366247 / 474753903632509 (2020).
const g40z = gevel('0014100010920588', [89.2, 129.2], [95, 146.5]);
{
  k.node('gm40-zij');
  const L = g40z.breedte, X = (u) => u - L / 2;
  // u wordt gemeten vanaf de markthoek; welke kant links is hangt af van de normaal → bepaal dat uit de gevel
  const corner = [89.2, 129.2];
  const cornerLeft = Math.hypot(g40z.links[0] - corner[0], g40z.links[1] - corner[1]) < 1.5;
  const U = (uc) => (cornerLeft ? X(uc) : X(L - uc));
  const dir = cornerLeft ? 1 : -1;
  const sx = (uc0, uc1) => (cornerLeft ? [X(uc0), X(uc1)] : [X(L - uc1), X(L - uc0)]);
  console.log(`gm40-zij: breedte ${L.toFixed(2)}, hoek ${cornerLeft ? 'links' : 'rechts'}`);
  const C = { plaster: 'e5dabe', shade: 'd3c8aa', plinth: '2b2d2f', frame: 'e5dabe', glass: '1d2326' };
  const WALL = 0.12, PL = 1.6, TOP = 12.3;
  const bays = [2.4, 5.4, 8.4, 11.4, 14.4, 17.2].filter((u) => u < L - 0.8);
  const ww = 1.15;
  const rows = [[1.95, 5.3], [6.75, 9.5], [10.2, 11.6]];
  const holes = [];
  for (const u of bays) for (const [y0, y1] of rows) { const [a, b] = sx(u - ww / 2, u + ww / 2); holes.push(rect(a, y0, b, y1)); }
  const [a0, a1] = sx(0, L);
  k.mat('pleister').slab(rect(a0, PL, a1, TOP), 0, WALL, C.plaster, { holes });
  k.mat('natuursteen').slab(rect(a0, -0.4, a1, PL), 0, WALL + 0.05, C.plinth);
  for (const u of bays) {
    const [a, b] = sx(u - ww / 2, u + ww / 2);
    for (const [ri, [y0, y1]] of rows.entries()) {
      k.pane((a + b) / 2, y0, y1, ww, { cols: 2, rows: ri === 0 ? 5 : ri === 1 ? 5 : 3, colour: '2a2a2c', frame: 0.07, glass: ri === 0 ? '1b1d1f' : '262b2e' });
      k.mat('pleister');
      k.block(a - 0.14, y0 - 0.1, 0, a, y1 + 0.14, WALL + 0.04, C.frame);
      k.block(b, y0 - 0.1, 0, b + 0.14, y1 + 0.14, WALL + 0.04, C.frame);
      k.block(a - 0.14, y1, 0, b + 0.14, y1 + 0.14, WALL + 0.05, C.frame);
      k.block(a - 0.18, y0 - 0.16, 0, b + 0.18, y0 - 0.06, WALL + 0.07, C.shade);
    }
    // klein keldervenster in de plint
    const [ka, kb] = sx(u - 0.35, u + 0.35);
    k.mat('ijzer').block(ka, 0.35, WALL + 0.04, kb, 1.0, WALL + 0.07, '131415');
  }
  k.mat('pleister');
  k.ledge(a0, a1, 6.1, steppedProfile([[0.12, 0.1], [0.18, 0.08]]), C.plaster); // waterlijst boven de pui-hoogte
  k.mat('natuursteen').ledge(a0, a1, PL - 0.06, steppedProfile([[0.18, 0.06]]), '3a3c3e'); // plintlijst
  k.mat('pleister');
  for (let uc = 0.1; uc < L - 0.1; uc += 0.22) { const [a, b] = sx(uc, uc + 0.11); k.block(a, TOP, 0.08, b, TOP + 0.13, 0.22, C.shade); } // tandlijst
  k.ledge(a0 - (cornerLeft ? 0 : 0), a1, TOP + 0.13, steppedProfile([[0.3, 0.05], [0.4, 0.1], [0.48, 0.07], [0.5, 0.08]]), C.plaster);
  // vlaggen van het casino aan de gevel
  for (const u of [3.9, 6.9, 9.9]) {
    const [a] = sx(u, u + 0.01);
    k.mat('ijzer').rod([a, 5.9, WALL], [a, 6.15, WALL + 0.85], 0.015, '222');
    k.mat('schrijnwerk').block(a - 0.01, 5.0, WALL + 0.35, a + 0.01, 5.95, WALL + 0.85, '1e1a16');
    k.mat('neon').slab(ellipse(a, 5.45, 0.2, 0.2, 12), WALL + 0.34, WALL + 0.345, 'c8a23a');
  }
  void U; void dir;
}

// ───────────────────────── Grote Markt 45 ─────────────────────────
// BAG 0014100010937334, gevel 5,4 m. Lichtrode baksteen, twee verdiepingen met drie ramen, grijs geschilderde pui met
// glazen puiboog, grijze gevelkap (kroonlijst) en dakkapel. Commons 56998061 (2017, CC BY-SA 4.0; frontaal, 78,7 px/m,
// gevel 165–592 px, straat op y=1030 px).
const g45 = gevel('0014100010937334', [49.4, 148.5], [54.1, 145.8]);
{
  k.node('gm45-voor');
  const W = g45.breedte, X = (u) => u - W / 2, c = W / 2;
  const C = { brick: '9d5b41', arch: 'b87455', grey: '7d818c', greyDark: '5f6267', greyLight: '9a9da2', frame: '868a91', glass: '2a3035', roof: '2f3236', white: 'f2f2ee' };
  const WALL = 0.14, PUI_TOP = 4.1, FASCIA = 9.85, TOP = 10.62;
  const bays = [c - 1.45, c, c + 1.45];
  const ww = 0.98;
  const row1 = [4.55, 6.45], row2 = [7.3, 9.0];
  const holes = [];
  for (const u of bays) for (const [y0, y1] of [row1, row2]) holes.push(rect(X(u - ww / 2), y0, X(u + ww / 2), y1));
  k.mat('baksteen').slab(rect(X(0.22), PUI_TOP, X(W - 0.22), FASCIA), 0, WALL, C.brick, { holes });
  for (const u of bays) for (const [ri, [y0, y1]] of [row1, row2].entries()) {
    k.pane(X(u), y0, y1, ww, { cols: 1, rows: 2, rail: (y0 + y1) / 2 + 0.2, colour: C.frame, frame: 0.07, glass: 'a5b1bb' });
    k.mat('natuursteen').block(X(u - ww / 2 - 0.07), y0 - 0.1, 0, X(u + ww / 2 + 0.07), y0, WALL + 0.06, C.greyLight); // dorpel
    k.mat('baksteen').arch(X(u), y1 + 0.02, ww + 0.3, 0, ri ? 0.3 : 0.26, WALL - 0.005, WALL + 0.012, C.arch);
  }
  // grijze pui: gevelvlak met glazen puiboog (spitse boog), consoles onder de eerste verdieping
  const porch = [[X(c - 1.85), 0.3], [X(c + 1.85), 0.3], [X(c + 1.85), 1.65], [X(c + 0.1), 2.75], [X(c - 0.1), 2.75], [X(c - 1.85), 1.65]];
  k.mat('natuursteen').slab(rect(X(0), -0.4, X(W), PUI_TOP), 0, WALL, C.grey, { holes: [porch] });
  k.mat('glas').slab(porch, 0.05, 0.06, '7d8a93', { sides: false });
  k.mat('schrijnwerk');
  const edge = (a, b) => k.rod([a[0], a[1], WALL + 0.05], [b[0], b[1], WALL + 0.05], 0.03, C.greyLight, { n: 5 });
  for (let i = 0; i < porch.length; i++) edge(porch[i], porch[(i + 1) % porch.length]);
  for (const u of [c - 1.2, c - 0.7, c + 0.7, c + 1.2]) k.block(X(u) - 0.02, 0.3, 0.05, X(u) + 0.02, u === c - 0.7 || u === c + 0.7 ? 2.4 : 2.1, 0.1, C.greyLight);
  k.block(X(c - 0.72), 0.3, 0.04, X(c + 0.72), 2.45, 0.12, '5a6670'); // deuren
  k.block(X(c - 0.02), 0.3, 0.12, X(c + 0.02), 2.45, 0.14, C.greyLight);
  k.block(X(c - 0.72), 2.05, 0.1, X(c + 0.72), 2.1, 0.13, C.greyLight);
  k.mat('ijzer');
  for (const s of [-1, 1]) k.rod([X(c + s * 0.12), 1.0, 0.15], [X(c + s * 0.12), 1.35, 0.15], 0.012, 'c9a24a', { n: 5 });
  for (const u of [0.42, 1.94, 3.46, 4.96]) { k.mat('natuursteen').block(X(u - 0.13), 3.4, 0, X(u + 0.13), 4.05, WALL + 0.09, C.greyLight); k.block(X(u - 0.16), 3.95, 0, X(u + 0.16), 4.1, WALL + 0.11, C.greyDark); }
  k.mat('natuursteen');
  k.block(X(0), 0.0, 0, X(W), 0.3, WALL + 0.03, C.greyDark); // plint
  k.ledge(X(-0.03), X(W + 0.03), PUI_TOP, steppedProfile([[0.14, 0.07], [0.2, 0.07]]), C.greyDark);
  k.mat('neon'); letters(k, 'Vic', X(c), 3.2, WALL + 0.02, 0.9, 0.42, { font: 'playfair', colour: C.white, depth: 0.025 }); // foto Commons 56998061: witte schreefletters 'Vic' (huisstijl), ook op de ramen
  // gevelkap: grijze kroonlijst met onderrand, zoals een luifel
  k.mat('natuursteen');
  k.block(X(0.15), FASCIA - 0.12, 0, X(W - 0.15), FASCIA, WALL + 0.14, C.greyDark);
  k.slab(rect(X(-0.1), FASCIA, X(W + 0.1), TOP), 0, 0.55, C.grey);
  k.ledge(X(-0.12), X(W + 0.12), TOP, rectProfile(0.58, 0.07), C.greyDark);
  // dakkapel boven de kap
  k.mat('dak');
  k.block(X(c - 0.62), TOP + 0.07, 0.0, X(c + 0.62), TOP + 1.45, 0.3, C.grey);
  k.block(X(c - 0.72), TOP + 1.45, -0.05, X(c + 0.72), TOP + 1.58, 0.38, C.roof);
  k.mat('glas').slab(rect(X(c - 0.44), TOP + 0.3, X(c + 0.44), TOP + 1.3), 0.3, 0.31, '3b4a55', { sides: false });
  k.pane(X(c), TOP + 0.28, TOP + 1.32, 0.9, { cols: 1, rows: 2, colour: C.white, frame: 0.05, z: 0.3 });
  slopeRoof(X(0.0), X(W), TOP + 0.05, 0.2, 13.0, -3.4, C.roof); // leien dakvlak achter de kap (dekt de generator-schil af)
}

// ───────────────────────── Grote Markt 46a ─────────────────────────
// BAG 0014100010930335, gevel 5,2 m. Wit gepleisterd met pilasters (hoekblokken), geprofileerde lijsten, twee assen,
// rolluik in de pui (2017). Commons 56998061 (alleen de linker 2 m zichtbaar); tweede as en rechterkant geschat (symmetrie).
const g46 = gevel('0014100010930335', [44.5, 151.9], [49.3, 150]);
{
  k.node('gm46a-voor');
  const W = g46.breedte, X = (u) => u - W / 2;
  const C = { plaster: 'ebe4d1', shade: 'd6cdb4', frame: '2d2f33', shutter: '7e3d35', shutterDark: '6a3029', sign: 'f3f1ea', glass: '262b2f' };
  const WALL = 0.13, TOP = 10.65;
  const bays = [1.15, W - 1.15];
  const ww = 0.95;
  const row1 = [5.0, 6.9], row2 = [7.75, 9.35];
  const holes = [];
  for (const u of bays) for (const [y0, y1] of [row1, row2]) holes.push(rect(X(u - ww / 2), y0, X(u + ww / 2), y1));
  k.mat('pleister').slab(rect(X(0), -0.4, X(W), 4.7), 0, WALL, C.plaster);
  k.slab(rect(X(0), 4.7, X(W), 9.85), 0, WALL, C.plaster, { holes });
  for (const u of bays) for (const [ri, [y0, y1]] of [row1, row2].entries()) {
    k.pane(X(u), y0, y1, ww, { cols: 1, rows: 2, rail: (y0 + y1) / 2 + 0.2, colour: C.frame, frame: 0.07, glass: '9aa3a8' });
    k.mat('pleister');
    k.block(X(u - ww / 2 - 0.1), y0 - 0.12, 0, X(u + ww / 2 + 0.1), y0, WALL + 0.06, C.shade);
    k.block(X(u - ww / 2 - 0.08), y1, 0, X(u + ww / 2 + 0.08), y1 + 0.16, WALL + 0.05, C.shade);
    if (ri === 0) k.ledge(X(u - ww / 2 - 0.2), X(u + ww / 2 + 0.2), y1 + 0.16, steppedProfile([[0.1, 0.07], [0.16, 0.06]]), C.shade);
  }
  // hoekblokken (bossage) links en rechts
  k.mat('pleister');
  for (let y = 4.7, i = 0; y < 9.8; y += 0.42, i++) for (const [u0, u1] of [[0, 0.3], [W - 0.3, W]]) k.block(X(u0), y, 0, X(u1), y + 0.36, WALL + (i % 2 ? 0.03 : 0.05), i % 2 ? C.shade : C.plaster);
  // gootlijst, waterlijst tussen de verdiepingen
  k.ledge(X(-0.03), X(W + 0.03), 7.45, steppedProfile([[0.12, 0.08], [0.18, 0.08]]), C.shade);
  k.block(X(0), 9.85, 0, X(W), 10.15, WALL + 0.02, C.plaster);
  k.ledge(X(-0.08), X(W + 0.08), 10.15, steppedProfile([[0.2, 0.06], [0.3, 0.08], [0.36, 0.07], [0.3, 0.06]]), C.plaster);
  // pui: rolluik met sleuven, witte reclamebalk erboven
  k.mat('schrijnwerk');
  for (let y = 0.0; y < 2.8; y += 0.14) k.block(X(0.25), y, 0.0, X(W - 0.25), y + 0.12, 0.1 + (Math.round(y / 0.14) % 2) * 0.012, Math.round(y / 0.14) % 2 ? C.shutter : C.shutterDark);
  k.block(X(0.15), -0.4, 0, X(0.25), 3.75, 0.14, C.frame);
  k.block(X(W - 0.25), -0.4, 0, X(W - 0.15), 3.75, 0.14, C.frame);
  k.block(X(0.15), 2.8, 0, X(W - 0.15), 3.8, 0.16, C.sign);
  k.ledge(X(0.1), X(W - 0.1), 3.8, steppedProfile([[0.2, 0.08]]), C.shade);
  // geen dakvlak boven de kroonlijst: de foto (Commons 56998061) toont daar niets; de BAG-schil wijkt onder de lijst (fitShells)
}

/** Hellend dakvlak over de gevelbreedte (dubbelzijdig): van (y0, z0) bij de lijst naar (y1, z1) erachter. */
function slopeRoof(xa, xb, y0, z0, y1, z1, col) {
  const prev = k.material;
  k.mat('dak');
  const pts = [[xa, y0, z0], [xb, y0, z0], [xb, y1, z1], [xa, y1, z1]];
  k.add(pts, [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.mat(prev);
}

const delen = [
  { knoop: 'gm40-voor', bag: '0014100010920588', gevel: g40 },
  { knoop: 'gm40-zij', bag: '0014100010920588', gevel: g40z },
  { knoop: 'gm45-voor', bag: '0014100010937334', gevel: g45 },
  { knoop: 'gm46a-voor', bag: '0014100010930335', gevel: g46 },
];
save('gm-oost1', k, delen, { bron: 'docs/panden/grote-markt-40.md' });
