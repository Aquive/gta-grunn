// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turftorenstraat, plak 1: nr. 3 (noordwand, trapgevel met speklagen) en 8 (zuidwand, gestucte trapgevel). Gevels kijken naar de straat.
// Bakken: node scripts/bake/turftorenstraat-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/turftorenstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Turftorenstraat 3 (BAG 0014100010949401, 4,70 m, BAG h 9,84): rode baksteen, drie hoge ramen met roeden en gele kozijnen op de eerste verdieping,
//    witte boogstenen erboven, kroonlijst, driehoekige topgevel met rond oog en raam; begane grond twee ramen en deur met sierbovenlicht.
//    Kleur: Commons 'Turftorenstraat Groningen 1510-115.jpg' (2015-10-23, CC BY-SA 4.0, bewolkt, HDR met uitgebeten voegen): baksteen pijler vak 850,1170,30,300 --wb 628,1216,52,12 (wit verkeersbord) → #836c65 (GESCHAT: 7 % overbelicht);
//    gele kozijnen vak 1105,900,8,150 → #e9d7ab; deur vak 1130,1330,90,200 → #585655. Frontaal gezien (143 px/m: gevel 674 px = 4,70 m); hoogtes uit de foto (BAG 9,84 klopt met nok 9,7). ──
const g3 = gevel('0014100010949401', [-312.2, 122.3], [-316.8, 123.4]);
const BR3 = '836c65', GEEL3 = 'e9d7ab', STEEN3 = 'dcd6c8', DAK3 = '5a5654';
const h3 = huis(k, {
  knoop: 't3-voor', W: g3.breedte, mat: 'baksteen', col: BR3, eave: 6.0, winCol: GEEL3, glass: '1d2328',
  rows: [
    { y0: 0.7, y1: 2.8, cols: [0.82, 2.21], w: 0.98, rows: 6, paneO: { colour: '1f2326', cols: 2 } },
    { y0: 3.4, y1: 5.1, cols: [0.92, 2.33, 3.78], w: 0.95, rows: 5, paneO: { colour: '1f2326', cols: 2 } },
  ],
  extra: (c) => {
    // gele omlijstingen (foto: breed geel kozijn om de ramen en de deur)
    k.mat('schrijnwerk');
    for (const x of [0.92, 2.33, 3.78]) {
      k.block(c.s(x) - 0.6, 3.28, WALL, c.s(x) - 0.48, 5.27, WALL + 0.06, GEEL3); k.block(c.s(x) + 0.48, 3.28, WALL, c.s(x) + 0.6, 5.27, WALL + 0.06, GEEL3);
      k.block(c.s(x) - 0.48, 5.15, WALL, c.s(x) + 0.48, 5.27, WALL + 0.06, GEEL3);
    }
    for (const x of [0.82, 2.21]) {
      k.block(c.s(x) - 0.6, 0.55, WALL, c.s(x) - 0.48, 2.95, WALL + 0.06, GEEL3); k.block(c.s(x) + 0.48, 0.55, WALL, c.s(x) + 0.6, 2.95, WALL + 0.06, GEEL3);
      k.block(c.s(x) - 0.48, 2.82, WALL, c.s(x) + 0.48, 2.95, WALL + 0.06, GEEL3);
    }
    // deur rechts met sierbovenlicht (gele omlijsting, zwarte deur)
    k.block(c.s(3.7) - 0.62, 0, WALL, c.s(3.7) + 0.62, 2.8, WALL + 0.06, GEEL3);
    k.block(c.s(3.7) - 0.45, 0, WALL + 0.06, c.s(3.7) + 0.45, 1.85, WALL + 0.1, '585655');
    k.pane(c.s(3.7), 1.95, 2.7, 0.9, { z: WALL + 0.07, colour: GEEL3, glass: '2b3438', cols: 1, rows: 1, frame: 0.05, depth: 0.04 });
    // witte boogstenen boven de drie ramen
    k.mat('natuursteen');
    for (const x of [0.92, 2.33, 3.78]) for (let i = 0; i < 7; i++) {
      const a = Math.PI * (i + 0.5) / 7, rr = 0.6;
      k.block(c.s(x) - Math.cos(a) * rr - 0.07, 5.3 + Math.sin(a) * 0.4 - 0.05, WALL, c.s(x) - Math.cos(a) * rr + 0.07, 5.3 + Math.sin(a) * 0.4 + 0.1, WALL + 0.05, STEEN3);
    }
    // kroonlijst (witte band onder de topgevel)
    k.mat('natuursteen').block(c.L - 0.05, 5.85, 0, c.R + 0.05, 6.1, WALL + 0.14, STEEN3);
    // driehoekige topgevel met rond oog en raam
    const cx = c.s(2.37);
    k.mat('baksteen').slab([[c.L, 6.1], [c.R, 6.1], [cx, 9.7]], 0, WALL, BR3, { holes: [
      [[cx - 0.45, 6.5], [cx + 0.45, 6.5], [cx + 0.45, 7.6], [cx - 0.45, 7.6]],
    ] });
    k.pane(cx, 6.5, 7.6, 0.9, { z: WALL - 0.06, colour: '1f2326', glass: '1d2328', cols: 2, rows: 3, frame: 0.05, depth: 0.06 });
    k.mat('natuursteen').block(cx - 0.55, 6.4, 0, cx + 0.55, 6.5, WALL + 0.06, GEEL3);
    // rond oog (witte ring) onder de top
    const ring = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push([cx + Math.cos(a) * 0.3, 8.3 + Math.sin(a) * 0.3]); }
    k.mat('glas').add(ring.map(([x, y]) => [x, y, WALL + 0.03]), [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]], '1d2328');
    // dak: twee vlakken vanaf de topgevel naar achter
    k.mat('dak');
    k.add([[c.L - 0.1, 6.0, WALL + 0.2], [cx, 9.7, WALL + 0.12], [cx, 9.7, -10], [c.L - 0.1, 6.0, -10]], [[0, 1, 2, 3]], DAK3);
    k.add([[cx, 9.7, WALL + 0.12], [c.R + 0.1, 6.0, WALL + 0.2], [c.R + 0.1, 6.0, -10], [cx, 9.7, -10]], [[0, 1, 2, 3]], DAK3);
  },
});

// ── Turftorenstraat 8 (BAG 0014100010913997, 6,50 m, BAG h 10,23): gestucte gevel met natuurstenen blokindeling in grijs-beige, trapgevel met blauw fronton,
//    gele (okerkleurige) kozijnen, begane grond twee hoge ramen met glas-in-lood en deur, daarboven een groot raam met luiken en twee kleine, in de top een raam met luiken en een windas-kap.
//    Kleur: Commons 'Groningen Turftorenstraat 8.JPG' (2010-10-28, CC BY-SA 3.0 nl, bewolkt): stucwand vak 440,580,160,350 --wb 1783,1330,18,300 (wit kozijn buurpand) → #c3c8c5 (bewolkte foto = GESCHAT, fotogemiddelde);
//    kozijn geel vak 1690,1800,18,500 --wb idem → #78724c; luiken vak 1010,700,50,200 → #808a96 (weerspiegeling: gebruikt #33372f geschat).
//    Schuin van onder gezien: verticale maten met factor 0,78 op de horizontale schaal (186 px/m onderaan = 6,5 m); hoogtes geschat (BAG 10,23 ≈ top van de pier). ──
const g8 = gevel('0014100010913997', [-327.4, 134.7], [-321.1, 133.0]);
const STUC8 = 'c3c8c5', OKER8 = '78724c', LUIK8 = '33372f';
huis(k, {
  knoop: 't8-voor', W: g8.breedte, mat: 'pleister', col: STUC8, eave: 7.3, winCol: OKER8, glass: '1d2328',
  top: { kind: 'trap', top: 10.5, neck: 2.6, steps: 2, col: STUC8 },
  rows: [
    { y0: 0.55, y1: 3.25, cols: [1.9, 3.87], w: 1.3, rows: 8, paneO: { colour: OKER8, cols: 3 } },
    { y0: 4.4, y1: 5.9, cols: [3.86], w: 0.9, rows: 4, paneO: { colour: OKER8, cols: 2 } },
    { y0: 5.0, y1: 6.3, cols: [2.3], w: 0.5, rows: 4, paneO: { colour: OKER8, cols: 1 } },
    { y0: 4.9, y1: 6.1, cols: [5.2], w: 0.42, rows: 4, paneO: { colour: OKER8, cols: 1 } },
    { y0: 6.8, y1: 8.0, cols: [3.85], w: 0.8, rows: 3, paneO: { colour: OKER8, cols: 2 } },
  ],
  extra: (c) => {
    k.mat('schrijnwerk');
    // brede okergele omlijsting om de begane-grondramen en de deur
    for (const x of [1.9, 3.87]) {
      k.block(c.s(x) - 0.8, 0.45, WALL, c.s(x) - 0.65, 3.4, WALL + 0.06, OKER8); k.block(c.s(x) + 0.65, 0.45, WALL, c.s(x) + 0.8, 3.4, WALL + 0.06, OKER8);
      k.block(c.s(x) - 0.65, 3.25, WALL, c.s(x) + 0.65, 3.4, WALL + 0.06, OKER8);
    }
    k.block(c.s(5.5) - 0.62, 0, WALL, c.s(5.5) + 0.62, 3.45, WALL + 0.06, OKER8);
    k.block(c.s(5.5) - 0.45, 0, WALL + 0.06, c.s(5.5) + 0.45, 2.4, WALL + 0.1, '1f2a22'); // deur (donkergroen)
    k.pane(c.s(5.5), 2.5, 3.3, 0.9, { z: WALL + 0.07, colour: OKER8, glass: '1d2328', cols: 4, rows: 3, frame: 0.04, depth: 0.04 });
    // gele omlijsting rond het grote raam en het topraam, luiken open
    for (const [x, y0, y1, w] of [[3.86, 4.3, 6.1, 0.9], [3.85, 6.7, 8.1, 0.8]]) {
      k.block(c.s(x) - w / 2 - 0.15, y0, WALL, c.s(x) - w / 2, y1, WALL + 0.06, OKER8); k.block(c.s(x) + w / 2, y0, WALL, c.s(x) + w / 2 + 0.15, y1, WALL + 0.06, OKER8);
      k.block(c.s(x) - w / 2, y1 - 0.12, WALL, c.s(x) + w / 2, y1, WALL + 0.06, OKER8);
      k.block(c.s(x) - w / 2 - 0.75, y0 + 0.1, WALL, c.s(x) - w / 2 - 0.18, y1 - 0.1, WALL + 0.05, LUIK8);
      k.block(c.s(x) + w / 2 + 0.18, y0 + 0.1, WALL, c.s(x) + w / 2 + 0.75, y1 - 0.1, WALL + 0.05, LUIK8);
    }
    // gele kappen op de trapjes
    k.mat('natuursteen');
    const dy = (10.5 - 7.3) / 3, xc = c.W / 2, hn = 1.3, dx = (xc - hn) / 2;
    for (let i = 0; i < 2; i++) { const y = 7.3 + (i + 1) * dy; k.block(c.L + i * dx - 0.05, y, 0, c.L + (i + 1) * dx + 0.05, y + 0.12, WALL + 0.14, OKER8); k.block(c.R - (i + 1) * dx - 0.05, y, 0, c.R - i * dx + 0.05, y + 0.12, WALL + 0.14, OKER8); }
    // blauw fronton met gele lijst boven de pier
    k.mat('pleister').add([[-1.3, 10.5, WALL + 0.02], [1.3, 10.5, WALL + 0.02], [0, 11.4, WALL + 0.02]], [[0, 1, 2]], '27408b');
    // windas-kap (donkere luifel) boven het topraam
    k.mat('dak').block(c.s(3.85) - 0.6, 8.5, -0.2, c.s(3.85) + 0.6, 9.9, WALL + 0.75, '3a3e46');
    // dak: twee vlakken
    k.mat('dak');
    k.add([[c.L - 0.1, 7.3, WALL + 0.2], [c.s(xc), 10.5, WALL + 0.12], [c.s(xc), 10.5, -10], [c.L - 0.1, 7.3, -10]], [[0, 1, 2, 3]], '5a5654');
    k.add([[c.s(xc), 10.5, WALL + 0.12], [c.R + 0.1, 7.3, WALL + 0.2], [c.R + 0.1, 7.3, -10], [c.s(xc), 10.5, -10]], [[0, 1, 2, 3]], '5a5654');
  },
});

const delen = [
  { knoop: 't3-voor', bag: '0014100010949401', gevel: g3 },
  { knoop: 't8-voor', bag: '0014100010913997', gevel: g8 },
];
save('turftorenstraat-1', k, delen, { bron: 'docs/panden/turftorenstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
