// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Lutkenieuwstraat, plak 3: Turftorenstraat 28 (BAG 0014100010935126, gevel op de Turftorenstraat).
// Bakken: node scripts/bake/lutkenieuwstraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/lutkenieuwstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, cornice, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Turftorenstraat 28 (BAG 0014100010935126, korte noordgevel 6,1 m, BAG h 10,27; 1680, gemeentelijk monument RCE 18712): rode baksteen met
//    ankers, kruiskozijnen met zwarte roeden in gelig-crème omlijsting, drie segmentbogen met witte sluitstenen boven de eerste verdieping, crème
//    kroonlijst, kleine topgevel met schuin crème lijstwerk, zolderraam in omlijsting en ronde oculus; begane grond: twee ramen en rechts de
//    zwarte deur met rijk bovenlicht (gelig-crème omlijsting), grijsroze plint.
//    Kleur gemeten (Commons 'Groningen Turftorenstraat 28.JPG', CWKramer, 2010-10-14, CC BY-SA 3.0 nl, bewolkt = geschat): baksteen vak 812,1610,64,500 → #896155;
//    topgevel vak 680,600,180,160 → #a18b88 (7 % overbelicht, voeg uitgebleekt: niet gebruikt; topgevel = baksteenhex van de voorgevel); omlijsting vak 783,1580,16,300 → #c9c199; deur vak 1320,1830,200,400 → #313332;
//    kroonlijst vak 640,820,240,34 → #bab9b8; plint vak 820,2215,400,40 → #847976. Geen wb (geen wit anker; bewolkte foto).
//    Frontaal gezien (94 px/m op de 960-px-versie: gevel 575 px = 6,1 m). Hoogtes uit de foto; de topgevel (11,8 m) steekt boven de BAG-hoogte (10,27, nokmidden) uit. ──
const g28 = gevel('0014100010935126', [-394.2, 156.9], [-388.5, 154.7]);
const BR = '896155', BRT = '896155', LIJST = 'c9c199', ZWART = '2a2b2c', DEUR = '313332', KROON = 'bab9b8', PLINT = '847976', STEEN = 'd9d4c8';
huis(k, {
  knoop: 'tt28-voor', W: g28.breedte, mat: 'baksteen', col: BR, eave: 7.85, winCol: LIJST, glass: '1d2328', sillCol: '5d6168',
  rows: [
    { y0: 0.67, y1: 3.86, cols: [1.23, 3.12], w: 1.4, rows: 5, paneO: { colour: LIJST, cols: 2, bar: 0.05 } },
    { y0: 4.45, y1: 6.8, cols: [1.22, 3.1, 4.98], w: 1.45, rows: 4, paneO: { colour: LIJST, cols: 2, bar: 0.05 } },
  ],
  extra: (c) => {
    const { L, R } = c;
    // plint
    k.mat('natuursteen').block(L + 0.01, 0, 0, R - 0.01, 0.4, WALL + 0.05, PLINT);
    // deur rechts met bovenlicht (gelig-crème omlijsting, zwarte deur)
    k.mat('schrijnwerk').block(c.s(5.1) - 0.8, 0, WALL, c.s(5.1) + 0.8, 4.0, WALL + 0.06, LIJST);
    k.block(c.s(5.1) - 0.62, 0, WALL + 0.06, c.s(5.1) + 0.62, 2.85, WALL + 0.1, DEUR);
    k.pane(c.s(5.1), 2.95, 3.9, 1.24, { z: WALL + 0.07, colour: LIJST, glass: '2a3034', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    // segmentbogen met witte sluitstenen boven de eerste verdieping
    k.mat('natuursteen');
    for (const x of [1.22, 3.1, 4.98]) {
      k.block(c.s(x) - 0.85, 6.95, 0, c.s(x) + 0.85, 7.1, WALL + 0.07, STEEN);
      k.block(c.s(x) - 0.12, 7.1, 0, c.s(x) + 0.12, 7.4, WALL + 0.09, STEEN);
      for (const d of [-0.6, -0.35, 0.35, 0.6]) k.block(c.s(x + d) - 0.09, 7.1, 0, c.s(x + d) + 0.09, 7.3 - Math.abs(d) * 0.1, WALL + 0.08, STEEN);
    }
    // kroonlijst (crème) en topgevel met schuin lijstwerk
    cornice(k, L, R, 7.62, KROON, 1.1, 'natuursteen');
    const ap = [c.s(3.0), 11.75];
    k.mat('baksteen').slab([[L + 0.2, 7.85], [R - 0.2, 7.85], [ap[0], ap[1]]], 0, WALL, BRT);
    // schuine deklijsten
    for (const [x0, y0, x1, y1] of [[L + 0.2, 7.85, ap[0], ap[1]], [R - 0.2, 7.85, ap[0], ap[1]]]) {
      const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy), nx = -dy / n * 0.12, ny = dx / n * 0.12;
      const sg = x0 < ap[0] ? 1 : -1;
      k.mat('natuursteen').add([[x0, y0, 0], [x1, y1, 0], [x1 + nx * sg, y1 + ny * sg, 0], [x0 + nx * sg, y0 + ny * sg, 0]].map(([x, y]) => [x, y, WALL + 0.06]), [[0, 1, 2, 3]], KROON);
    }
    // zolderraam met omlijsting en ronde oculus
    k.mat('schrijnwerk').block(c.s(3.03) - 0.72, 8.0, WALL, c.s(3.03) + 0.72, 9.55, WALL + 0.05, LIJST);
    k.pane(c.s(3.03), 8.1, 9.45, 1.3, { z: WALL + 0.05, colour: ZWART, glass: '1d2328', cols: 2, rows: 3, frame: 0.06, depth: 0.05 });
    const ring = (r, n = 16) => Array.from({ length: n }, (_, i) => [c.s(3.0) + r * Math.cos((2 * Math.PI * i) / n), 10.14 + r * Math.sin((2 * Math.PI * i) / n)]);
    k.mat('natuursteen').slab(ring(0.38), WALL, WALL + 0.05, STEEN);
    k.mat('glas').slab(ring(0.26), WALL + 0.05, WALL + 0.06, '1d2328');
  },
});

save('lutkenieuwstraat-3', k, [
  { knoop: 'tt28-voor', bag: '0014100010935126', gevel: g28 },
], { bron: 'docs/panden/lutkenieuwstraat-3.md', append: true });
