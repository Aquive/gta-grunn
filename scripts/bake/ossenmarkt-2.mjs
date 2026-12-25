// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Ossenmarkt, plak 2: westwand/zuidwestwand 1 (kantoor 1953) en 3 (koetshuis-huis), oostwand 9, 10, 11 en Spilsluizen 17 (hoek).
// Bakken: node scripts/bake/ossenmarkt-2.mjs. Bronnen, maten, gezien/geschat: docs/panden/ossenmarkt-2.md.
// Assen per knoop: x rechts gezien vanaf het plein (0 = midden), y omhoog (0 = drempel), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts } from './merk.mjs';
import { huis, zuinigePane, rect, WALL, roofBack } from './huisKit.mjs';

const k = createKit();
await loadMerkFonts();
zuinigePane(k);
const WIT = 'e6dfcf', SCHRIJN = 'e9e4d6', GLAS = '1f282c', SLAG = '33383e';

/** Witte lijst (speklaag) over de volle breedte. */
const band = (c, y, h = 0.12, col = WIT, uit = 0.05) => k.mat('natuursteen').block(c.L, y, 0, c.R, y + h, WALL + uit, col);
/** Dakkapel met witte gevelrand en raam, midden op x. */
const dakkapel = (c, x, y0, h, w = 1.5, col = WIT) => {
  k.mat('pleister').slab([[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y0 + h], [x, y0 + h + w * 0.45], [x - w / 2, y0 + h]], WALL, WALL + 0.25, col, { holes: [rect(x - w / 2 + 0.2, y0 + 0.2, x + w / 2 - 0.2, y0 + h - 0.1)] });
  k.pane(x, y0 + 0.2, y0 + h - 0.1, w - 0.4, { z: WALL + 0.1, colour: SCHRIJN, glass: GLAS, cols: 2, rows: 2 });
};
/** Deur met bovenlicht en trapje (op x). */
const deur = (c, x, w, h, col, glas = GLAS) => k.pane(x, 0, h, w, { z: WALL - 0.06, colour: col, glass: glas, cols: 1, rows: 1, panel: 1.0, panelColour: col, transom: h - 0.6, top: { cols: 1, rows: 1 }, frame: 0.08, depth: 0.1 });
const trap = (x0, x1, uit = 0.9) => { k.mat('natuursteen'); for (let i = 0; i < 4; i++) k.block(x0, -0.2 - i * 0.0, -0.0, x1, 0, WALL + 0.0, '8a8478'); };

// ── Ossenmarkt 9 en 10 (BAG 0014100010935167 en 0014100010956521): één ontwerp van twee helften, donkerbruine baksteen met
//    witte speklagen, boogjes boven de vensters op de eerste verdieping, twee dakkapellen op een zwart mansardedak, een deur
//    per helft (rood en bruin) bij het midden. Maten: Commons 'Ossenmarkt' panorama 2011 (Wutsje), 29 px/m op de gezamenlijke
//    breedte (15,9 m). Kleur gemeten (zonfoto, twee muurvlakken tussen vensters): #9c7d63 en #8c715f, gemiddeld #947761. ──
const g9 = gevel('0014100010935167', [-216.9, -296.8], [-212.7, -289.8]);
const g10 = gevel('0014100010956521', [-212.7, -289.9], [-208.7, -283.3]);
const half = (knoop, g, doorCol, doorAt, winCols) => huis(k, {
  knoop, W: g.breedte, mat: 'baksteen', col: '947761', eave: 11.5, puiH: 0,
  rows: [
    { y0: 0.5, y1: 2.9, cols: winCols, w: 1.0, rows: 3 },
    { y0: 4.7, y1: 7.2, cols: [g.breedte * 0.17, g.breedte * 0.5, g.breedte * 0.83], w: 1.05, rows: 4 },
    { y0: 9.1, y1: 10.7, cols: [g.breedte * 0.17, g.breedte * 0.5, g.breedte * 0.83], w: 0.95, rows: 3, sill: false },
  ],
  cornice: { y: 11.05, col: WIT, big: 1.4 },
  roof: { y0: 11.5, y1: 15.0, diep: 6, col: SLAG, uit: 0.3 },
  extra: (c) => {
    for (const y of [3.35, 7.75, 8.75]) band(c, y);
    for (const x of [c.s(g.breedte * 0.17), c.s(g.breedte * 0.5), c.s(g.breedte * 0.83)]) { // witte boogjes boven de verdieping
      k.mat('natuursteen').block(x - 0.6, 7.2, 0, x + 0.6, 7.4, WALL + 0.07, WIT);
      k.block(x - 0.6, 2.9, 0, x + 0.6, 3.05, WALL + 0.07, WIT);
    }
    deur(c, c.s(doorAt), 1.05, 2.5, doorCol, GLAS);
    dakkapel(c, 0, 11.5, 1.7, 2.0);
    k.mat('natuursteen').block(c.s(doorAt) - 0.9, -0.5, WALL, c.s(doorAt) + 0.9, 0, WALL + 1.0, '8a8478');
  },
});
half('o9-voor', g9, '8a2a1f', g9.breedte * 0.83, [g9.breedte * 0.17, g9.breedte * 0.5]);
half('o10-voor', g10, '6a3a20', g10.breedte * 0.17, [g10.breedte * 0.5, g10.breedte * 0.83]);

// ── Ossenmarkt 11 (BAG 0014100010930491, 9,4 m): oranjerode baksteen, links een topgevel met witte windveren en een raam,
//    rechts een dakkapel; witte kozijnen, een balkonnetje op de eerste verdieping, donkere deur. Kleur gemeten (zonfoto): #9a4c27. ──
const g11 = gevel('0014100010930491', [-208.4, -282.6], [-203.4, -274.6]);
huis(k, {
  knoop: 'o11-voor', W: g11.breedte, mat: 'baksteen', col: '9a4c27', eave: 10.3,
  rows: [
    { y0: 0.85, y1: 3.3, cols: [1.3, 3.5, 7.7], w: 1.1, rows: 3 },
    { y0: 4.8, y1: 7.3, cols: [2.3, 7.7], w: 1.3, rows: 3 },
    { y0: 4.8, y1: 7.3, cols: [5.4], w: 0.9, rows: 3, sill: false },
  ],
  extra: (c) => {
    deur(c, c.s(5.4), 1.0, 2.5, '3a2418');
    k.mat('natuursteen'); for (const x of [2.3, 7.7]) k.block(c.s(x) - 0.75, 7.3, 0, c.s(x) + 0.75, 7.45, WALL + 0.07, WIT);
    k.mat('ijzer').block(c.s(5.4) - 0.5, 4.8, WALL, c.s(5.4) + 0.5, 5.8, WALL + 0.3, '1b1b1d'); // balkonhekje
    // topgevel links met witte windveren
    k.mat('baksteen').slab([[c.L, 10.3], [c.s(4.8), 10.3], [c.s(2.4), 12.9]], 0, WALL, '9a4c27', { holes: [rect(c.s(1.85), 10.6, c.s(2.95), 11.8)] });
    k.pane(c.s(2.4), 10.6, 11.8, 1.1, { z: WALL - 0.06, colour: SCHRIJN, glass: GLAS, cols: 2, rows: 2 });
    k.mat('pleister');
    k.slab([[c.L - 0.1, 10.2], [c.L + 0.1, 10.2], [c.s(2.4) + 0.1, 13.05], [c.s(2.4) - 0.1, 12.9]], WALL, WALL + 0.08, WIT);
    k.slab([[c.s(4.8) - 0.1, 10.2], [c.s(4.8) + 0.1, 10.2], [c.s(2.4) + 0.1, 12.9], [c.s(2.4) - 0.1, 13.05]], WALL, WALL + 0.08, WIT);
    cornice0(c, 4.8, c.R, 10.1);
    roofBack(k, c.s(4.8), c.R - 0.05, 10.3, 12.5, 6, SLAG, { uit: 0.25 });
    dakkapel(c, c.s(7.7), 10.4, 1.1, 1.5);
  },
});
function cornice0(c, a, b, y) { k.mat('pleister').block(c.s(a), y, 0, b, y + 0.2, WALL + 0.18, WIT); }

// ── Spilsluizen 17 (BAG 0014100010937482, 11 m, hoek Ossenmarkt): oranjerode baksteen, links een trapgevel met drie treden,
//    rechts een hogere vierkante torenvleugel met een erker; witte kozijnen. Kleur gemeten (zonfoto): #974d23. ──
const g17 = gevel('0014100010937482', [-203.3, -274.2], [-197.5, -264.8]);
huis(k, {
  knoop: 's17-voor', W: g17.breedte, mat: 'baksteen', col: '974d23', eave: 12.4,
  rows: [
    { y0: 0.85, y1: 3.3, cols: [1.4, 3.9, 6.3], w: 1.1, rows: 3 },
    { y0: 4.8, y1: 7.3, cols: [1.4, 3.9, 6.3], w: 1.1, rows: 3 },
    { y0: 8.7, y1: 11.2, cols: [1.4, 3.9], w: 1.1, rows: 3 },
    { y0: 8.4, y1: 11.4, cols: [9.4], w: 0.8, rows: 4 },
  ],
  extra: (c) => {
    deur(c, c.s(8.6), 1.0, 2.5, '3a2418');
    // trapgevel links (drie treden) boven de gootlijn van het linkerdeel
    k.mat('baksteen').slab([[c.L, 12.4], [c.s(5.4), 12.4], [c.s(5.4), 13.0], [c.s(4.5), 13.0], [c.s(4.5), 13.6], [c.s(3.6), 13.6], [c.s(3.6), 14.1], [c.s(2.0), 14.1], [c.s(2.0), 13.6], [c.s(1.1), 13.6], [c.s(1.1), 13.0], [c.L, 13.0]], 0, WALL, '974d23');
    // torenvleugel rechts: hoger, plat dak met lijst
    k.mat('baksteen').block(c.s(7.4), 12.4, 0, c.R, 14.9, WALL, '974d23');
    cornice0(c, 7.4, c.R, 14.8);
    k.mat('natuursteen').block(c.s(7.4) - 0.05, 12.25, 0, c.R + 0.05, 12.45, WALL + 0.14, WIT);
    // erker op de eerste verdieping (rechts)
    k.mat('baksteen').block(c.s(8.0), 3.7, WALL, c.R, 4.6, WALL + 0.45, '974d23');
    k.pane(c.s(9.0), 4.7, 7.2, 1.5, { z: WALL + 0.3, colour: SCHRIJN, glass: GLAS, cols: 2, rows: 4 });
    k.mat('natuursteen').block(c.s(8.0), 7.2, WALL, c.R, 7.4, WALL + 0.5, WIT);
    roofBack(k, c.L + 0.05, c.s(7.4), 12.4, 13.3, 6, SLAG, { uit: 0.25 });
    k.mat('natuursteen'); for (const y of [3.55, 8.0, 11.9]) k.block(c.L, y, 0, c.R, y + 0.1, WALL + 0.04, WIT);
  },
});

// ── Ossenmarkt 3 (BAG 0014100010925164, 4,8 m; rijksmonument 18609): smal herenhuis in donkere baksteen met een witte
//    rococokroonlijst met sierstuk, grote winkelruit met waaier in smeedijzer en zijlichten, grijsblauwe pui. Maten uit
//    Commons 'Ossenmarkt 3 - 18609' (ZanderZ 2010, #57453c gemeten, bewolkt) en het panorama 2011. ──
const g3 = gevel('0014100010925164', [-288.6, -299.6], [-284.6, -302.2]);
huis(k, {
  knoop: 'o3-voor', W: g3.breedte, mat: 'baksteen', col: '57453c', eave: 8.9, puiH: 3.6,
  rows: [
    { y0: 4.3, y1: 6.5, cols: [2.4], w: 1.15, rows: 3 },
    { y0: 7.0, y1: 8.4, cols: [2.4], w: 1.15, rows: 2, sill: false },
  ],
  cornice: { y: 8.7, col: WIT, big: 1.5 },
  roof: { y1: 10.0, diep: 5, col: SLAG, uit: 0.25 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L, 0, 0, c.R, 0.5, WALL + 0.06, '4a5560');
    k.pane(c.s(2.4), 0.5, 3.4, 2.0, { z: WALL - 0.06, colour: '4a5560', glass: '161c20', cols: 2, rows: 1, frame: 0.1, depth: 0.12 });
    k.pane(c.s(0.55), 0.5, 3.2, 0.5, { z: WALL - 0.06, colour: '4a5560', glass: '161c20', cols: 1, rows: 3, frame: 0.07, depth: 0.1 });
    k.pane(c.s(4.25), 0.5, 3.2, 0.5, { z: WALL - 0.06, colour: '4a5560', glass: '161c20', cols: 1, rows: 3, frame: 0.07, depth: 0.1 });
    k.mat('natuursteen').block(c.L, 3.4, 0, c.R, 3.75, WALL + 0.12, WIT); // lijst boven de pui
    k.mat('pleister').block(c.s(1.4), 8.9, 0, c.s(3.4), 9.5, WALL + 0.2, WIT); // sierstuk boven de kroonlijst
  },
});

// ── Ossenmarkt 1 (BAG 0014100010904063, 13,6 m; kantoor 1953): vijf lagen met een raster van crèmekleurige banden om donkerbruine
//    velden en witte vierkante vensters, balkonhekjes bovenin, middenpartij met balkons. Kleur gemeten (zonfoto, strook): #302c27. ──
const g1 = gevel('0014100010904063', [-300.8, -291.9], [-289.3, -299.1]);
huis(k, {
  knoop: 'o1-voor', W: g1.breedte, mat: 'baksteen', col: '302c27', eave: 14.5, puiH: 0,
  rows: [0, 1, 2, 3, 4].map((i) => ({ y0: 0.7 + i * 2.8, y1: 2.3 + i * 2.8, cols: [1.5, 4.0, 6.8, 9.5, 12.0], w: 1.3, rows: 2, colour: WIT })),
  extra: (c) => {
    k.mat('natuursteen');
    for (let i = 0; i <= 5; i++) k.block(c.L, 0.05 + i * 2.8 - 0.1, 0, c.R, 0.05 + i * 2.8 + 0.1, WALL + 0.06, 'a89d82');
    for (const x of [0.15, 2.75, 5.4, 8.1, 10.8, 13.45]) k.block(c.s(x) - 0.1, 0, 0, c.s(x) + 0.1, 14.3, WALL + 0.06, 'a89d82');
    k.mat('ijzer');
    for (const i of [1, 2, 3]) k.block(c.s(5.9), 0.7 + i * 2.8, WALL, c.s(7.7), 1.5 + i * 2.8, WALL + 0.05, '2a2a2c');
    k.block(c.L, 13.9, WALL, c.R, 14.5, WALL + 0.04, '2a2a2c');
    k.mat('schrijnwerk').block(c.s(5.9), 0, 0, c.s(7.7), 2.6, WALL + 0.06, '3a2a20'); // ingangspartij
  },
});

const delen = [
  { knoop: 'o9-voor', bag: '0014100010935167', gevel: g9 },
  { knoop: 'o10-voor', bag: '0014100010956521', gevel: g10 },
  { knoop: 'o11-voor', bag: '0014100010930491', gevel: g11 },
  { knoop: 's17-voor', bag: '0014100010937482', gevel: g17 },
  { knoop: 'o3-voor', bag: '0014100010925164', gevel: g3 },
  { knoop: 'o1-voor', bag: '0014100010904063', gevel: g1 },
];
save('ossenmarkt-2', k, delen, { bron: 'docs/panden/ossenmarkt-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
