// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt, wand met de wederopbouw (brief "zuidwand"; in spelcoördinaten z ≈ 10–30): ABN AMRO (BAG 913458) en het
// bakstenen pand met het ronde balkon (BAG 941669). Bakken: node scripts/bake/gm-zuid.mjs
// → public/models/gm-zuid.glb + placements.json. Bronnen en maten: docs/panden/gm-zuid.md.
// Assen: x rechts gezien vanaf het plein, y omhoog vanaf de stoep, z naar het plein (0 = BAG-gevellijn).
import { createKit, steppedProfile, rectProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, abnSchild } from './merk.mjs';

const k = createKit();
await loadMerkFonts();

const C = {
  trav: 'd6cbb0', travShade: 'bfb396', brickDark: '4a3228', mullion: '1f2326', glassBlue: '4d6b80', slab: 'cfc8b8',
  brick: '7b4a3c', brickLight: '86523f', iron: '262626', roof: '3a3d40', attic: 'e4e0d4', green: '00796b', yellow: 'ffd100',
};
function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
function circle(x, y, r, n = 12) { return Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]); }

// ───────────────────────── ABN AMRO (BAG 0014100010913458, gevel 21,2 m) ─────────────────────────
// Foto's: Mapillary 114206340733192 / 237172968176883 / 2611954995763947. Begane grond: travertijnen ronde pijlers voor
// donkere baksteen en glas; erboven drie vlakken glasgevel met zwarte stijlen en travertijnen borstweringen/balkons;
// uitkragend plat dak met dikke rand; teruggelegen attiek met letters ABN·AMRO en logo.
const gA = gevel('0014100010913458', [54, 28.8], [74.1, 22.2]);
{
  k.node('abn-voor');
  const W = gA.breedte, X = (u) => u - W / 2;
  const G0 = 4.9, FL = 3.6, ZU = 1.8; // onderkant bovenbouw, verdiepingshoogte, uitkraging bovenbouw
  const floors = [0, 1, 2].map((i) => G0 + i * FL); // onderkant borstwering per vlak
  const ROOF = G0 + 3 * FL; // 15,7
  // begane grond: donkere baksteen met glaspartijen tussen de pijlers
  const NP = Math.round(W / 3.0), step = W / NP; // pijlerafstand ~3 m
  const holes = [];
  for (let i = 0; i < NP; i++) holes.push(rect(X(i * step + 0.55), 0.35, X((i + 1) * step - 0.55), 3.7));
  k.mat('baksteen').slab(rect(X(0), 0, X(W), G0), 0, 0.12, C.brickDark, { holes });
  k.mat('natuursteen').block(X(0), 0, 0, X(W), 0.35, 0.2, C.travShade); // plint
  for (let i = 0; i < NP; i++) {
    const u0 = i * step + 0.55, u1 = (i + 1) * step - 0.55;
    k.pane(X((u0 + u1) / 2), 0.35, 3.7, u1 - u0, { cols: 3, rows: 1, colour: C.mullion, frame: 0.07, z: 0.04, glass: C.glassBlue });
    k.mat('natuursteen').block(X(u0 - 0.05), 3.7, 0, X(u1 + 0.05), 3.85, 0.18, C.travShade);
  }
  // ronde pijlers (travertijn) op de lijn van de bovenbouw; hoekpijlers aan de einden
  k.mat('natuursteen');
  for (let i = 0; i <= NP; i++) {
    const u = Math.min(Math.max(i * step, 0.4), W - 0.4);
    // ronde zuil met vloeiende normalen (platte zijvlakken gaven vlekkerige VSM-zelfschaduw); voet en kapiteel iets breder
    k.turned(X(u), 0, ZU - 0.4, [[0, 0], [0, 0.36], [0.25, 0.36], [0.25, 0.3], [G0 - 0.5, 0.3], [G0 - 0.5, 0.36], [G0 - 0.3, 0.36], [G0 - 0.3, 0]], C.trav, { n: 16 });
  }
  // fries/onderkant bovenbouw (travertijn, door alle verdiepingen)
  k.block(X(-0.1), G0 - 0.3, 0, X(W + 0.1), G0 + 0.55, ZU + 0.15, C.trav);
  k.block(X(-0.1), G0 - 0.3, ZU - 0.05, X(W + 0.1), G0 - 0.2, ZU + 0.2, C.travShade);
  // glasvlakken met zwarte stijlen en travertijnen borstwering
  const NB = 15, bw = W / NB;
  for (const [fi, y0] of floors.entries()) {
    const gy0 = y0 + 0.9, gy1 = y0 + FL - 0.1;
    k.mat('natuursteen').block(X(-0.1), y0 + 0.55, 0, X(W + 0.1), gy0, ZU + 0.15, C.trav); // borstwering
    if (fi > 0) k.block(X(-0.1), y0 - 0.02, ZU, X(W + 0.1), y0 + 0.55, ZU + 0.12, C.travShade);
    for (let b = 0; b < NB; b++) {
      k.mat('schrijnwerk');
      k.pane(X((b + 0.5) * bw), gy0, gy1, bw, { cols: 1, rows: 2, rail: (gy0 + gy1) / 2 + 0.3, colour: C.mullion, frame: 0.06, bar: 0.03, z: ZU + 0.02, glass: C.glassBlue });
    }
    // balkons (travertijn) met glasleuning, twee per verdieping
    if (fi < 2) for (const u of [W * 0.3, W * 0.62]) {
      k.mat('natuursteen').block(X(u - 1.3), y0 + FL - 0.1, ZU, X(u + 1.3), y0 + FL + 0.2, ZU + 1.0, C.trav);
      k.mat('ijzer').block(X(u - 1.3), y0 + FL + 0.2, ZU + 0.96, X(u + 1.3), y0 + FL + 0.28, ZU + 1.0, C.mullion);
      for (const du of [-1.3, 0, 1.3]) k.rod([X(u + du), y0 + FL + 0.2, ZU + 0.98], [X(u + du), y0 + FL + 1.1, ZU + 0.98], 0.015, C.mullion, { n: 5 });
      k.block(X(u - 1.3), y0 + FL + 1.08, ZU + 0.96, X(u + 1.3), y0 + FL + 1.12, ZU + 1.0, C.mullion);
    }
  }
  // uitkragend plat dak met dikke rand
  k.mat('natuursteen').block(X(-0.3), ROOF - 0.1, -0.1, X(W + 0.3), ROOF + 0.55, ZU + 1.3, C.trav);
  k.block(X(-0.3), ROOF + 0.55, ZU + 1.1, X(W + 0.3), ROOF + 0.7, ZU + 1.3, C.travShade);
  for (let u = 0.6; u < W; u += 1.8) k.block(X(u - 0.06), ROOF - 0.45, ZU + 0.3, X(u + 0.06), ROOF - 0.1, ZU + 1.1, C.travShade); // consoles
  k.mat('dak').block(X(-0.3), ROOF + 0.7, 0, X(W + 0.3), ROOF + 0.74, ZU + 1.3, C.roof);
  // attiek (teruggelegen), lichte stenen band met raamstrook
  const AT = ROOF + 3.3;
  k.mat('natuursteen').slab(rect(X(1.0), ROOF + 0.7, X(W - 1.0), AT), ZU + 0.6, ZU + 0.9, C.attic, { holes: [rect(X(1.6), ROOF + 1.3, X(W - 1.6), ROOF + 2.5)] });
  k.pane(X(W / 2), ROOF + 1.3, ROOF + 2.5, W - 3.2, { cols: 9, rows: 1, colour: C.mullion, frame: 0.05, z: ZU + 0.62, glass: C.glassBlue });
  k.block(X(0.9), AT, ZU + 0.5, X(W - 0.9), AT + 0.2, ZU + 1.2, C.travShade);
  // letters en logo boven de glasgevel (op de attiekband)
  // Mapillary 237172968176883 (2021): schild (groen met geel) links van het woordmerk ABN·AMRO in donkergroene letters
  k.mat('neon');
  letters(k, 'ABN·AMRO', X(W - 4.4), ROOF + 3.05, ZU + 0.9, 3.6, 0.42, { font: 'archivo', colour: '0f3b36', depth: 0.04 });
  abnSchild(k, X(W - 6.55), ROOF + 3.05, ZU + 0.9, 0.75, { groen: C.green, geel: C.yellow, t: 0.04 });
  // schoorsteen/installatie op het dak (BAG-hoogte 19,4 m)
  k.mat('dak').block(X(4), AT, ZU - 1.0, X(8), AT + 0.1, ZU + 0.5, C.roof);
}

// ───────────────────────── Bakstenen pand met rond balkon (BAG 0014100010941669, 12,2 m) ─────────────────────────
// Foto's: Mapillary 237172968176883 (rechts van ABN), 114206340733192. Bruinrode baksteen met vier rijen raamgroepen en
// patrijspoorten, ronde betonnen balkon rechtsboven, glazen/donkere strook rechts, winkelpui met natuursteen onder.
const gB = gevel('0014100010941669', [74.1, 22.2], [85.6, 18.4]);
{
  k.node('baksteen-voor');
  const W = gB.breedte, X = (u) => u - W / 2;
  const BW = Math.min(8.6, W - 3.4); // bakstenen veld
  const rows = [4.3, 7.4, 10.5, 13.6], WH = 1.5, TOP = 16.0, WALL = 0.14;
  const holes = [];
  rows.forEach((y0, i) => {
    holes.push(rect(X(0.55), y0, X(3.55), y0 + WH));
    holes.push(circle(X([6.1, 6.9, 6.4, 6.0][i]), y0 + WH * 0.55, 0.26, 12));
  });
  k.mat('baksteen').slab(rect(X(0), 3.6, X(BW), TOP), 0, WALL, C.brick, { holes });
  for (const y0 of rows) {
    k.pane(X(2.05), y0, y0 + WH, 3.0, { cols: 4, rows: 2, rail: y0 + 0.75, colour: '3b3b3b', frame: 0.06, bar: 0.03, z: 0.05, glass: C.glassBlue });
    k.mat('natuursteen').block(X(0.45), y0 - 0.07, 0, X(3.65), y0, WALL + 0.06, C.travShade);
    k.mat('ijzer').block(X(0.55), y0, WALL + 0.02, X(3.55), y0 + 0.05, WALL + 0.07, C.iron);
  }
  k.mat('natuursteen').block(X(0), TOP - 0.05, 0, X(BW), TOP + 0.2, WALL + 0.08, C.travShade); // dakrand
  // begane grond: natuurstenen plint en pui (donkere kozijnen), pijler rechts met beeldje-console
  k.mat('natuursteen').slab(rect(X(0), 0, X(W), 0.5), 0, WALL + 0.06, '8c8678');
  k.mat('schrijnwerk').block(X(0), 0.5, 0, X(W), 3.6, 0.1, '2a2a2a');
  k.pane(X(2.3), 0.5, 3.4, 3.6, { cols: 3, rows: 1, transom: 2.6, top: { cols: 3, rows: 1 }, colour: '2a2a2a', frame: 0.07, z: 0.05, glass: C.glassBlue });
  k.pane(X(6.4), 0.5, 3.4, 2.8, { cols: 2, rows: 1, transom: 2.6, top: { cols: 2, rows: 1 }, colour: '2a2a2a', frame: 0.07, z: 0.05, glass: C.glassBlue });
  k.mat('natuursteen').block(X(BW - 0.5), 0.5, 0, X(BW + 0.2), 3.6, WALL + 0.25, '8c8678');
  k.block(X(0), 3.5, 0, X(BW), 3.75, WALL + 0.12, C.travShade);
  // Mapillary 114206340733192: witte losse letters ABN·AMRO boven de ingang, klein groen schild ernaast
  k.mat('neon');
  letters(k, 'ABN·AMRO', X(6.2), 3.12, WALL + 0.12, 2.1, 0.26, { font: 'archivo', colour: 'f4f4f0', depth: 0.03 });
  abnSchild(k, X(4.85), 3.12, WALL + 0.12, 0.34, { groen: C.green, geel: C.yellow, t: 0.03 });
  // rechter strook (teruggelegen, donker): grijze betonbanden en donker glas
  const R0 = BW, R1 = W;
  k.mat('natuursteen').slab(rect(X(R0), 3.6, X(R1), TOP), -0.02, 0.06, '5d5a57');
  for (const y0 of rows) {
    k.pane(X((R0 + R1) / 2 + 0.2), y0, y0 + WH, R1 - R0 - 0.8, { cols: 2, rows: 2, rail: y0 + 0.75, colour: '8b8882', frame: 0.06, bar: 0.03, z: 0.08, glass: '1c2328' });
    k.mat('natuursteen').block(X(R0 + 0.2), y0 - 0.12, 0, X(R1), y0, 0.2, C.slab);
  }
  k.mat('schrijnwerk').block(X(R0), 0.5, 0, X(R1), 3.6, 0.1, '2a2a2a');
  // ronde balkon: schijf (halve cirkel steekt uit) met opstaande rand en leuning, rechtsboven op het bovenste vlak
  {
    const cx = BW + 0.5, cy = rows[3] + 0.4, r = 2.2;
    k.mat('natuursteen').turned(X(cx), cy - 0.35, 0.1, [[0, r], [1.45, r]], C.slab, { n: 24 }); // vloerplaat + borstwering
    k.turned(X(cx), cy + 1.1, 0.1, [[0, r + 0.06], [0.1, r + 0.06]], C.travShade, { n: 24 }); // afdeklijst
    k.mat('ijzer');
    for (let i = 0; i < 0; i++) { const a = (2 * Math.PI * i) / 20, zz = 0.1 + (r - 0.08) * Math.sin(a); if (zz < 0.2) continue; k.rod([X(cx) + (r - 0.08) * Math.cos(a), cy, zz], [X(cx) + (r - 0.08) * Math.cos(a), cy + 1.0, zz], 0.012, C.mullion, { n: 4 }); }
  }
}

const delen = [
  { knoop: 'abn-voor', bag: '0014100010913458', gevel: gA },
  { knoop: 'baksteen-voor', bag: '0014100010941669', gevel: gB },
];
save('gm-zuid', k, delen, { bron: 'docs/panden/gm-zuid.md' });
