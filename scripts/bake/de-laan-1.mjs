// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// De Laan, plak 1: nr. 9-11 (BAG 0014100010958867), zuidwestwand van de NO-zijde: gevel kijkt naar het zuidwesten; links = noordwest.
// Bakken: node scripts/bake/de-laan-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/de-laan-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links/noordwest), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// Gemeten op Mapillary 488755812268793 (2018-09-04, zon, grazend van 2 m afstand): plint vak 1700,820,300,240 --zon → #74655d; baksteen boven vak 1200,30,130,200 --zon → #a2867f (10 % overbelicht: GESCHAT, ondergrens);
// blauw paneel vak 1055,335,30,90 --zon → #8aa2cc (GESCHAT: smalle strook); geel kozijn vak 1795,150,60,450: 74 % overbelicht → GESCHAT (#ead98e). Witte kozijnen/band geschat (#efece4). Geen wb (pijpen te smal als wit anker).
const BRICK = 'a2867f', PLINT = '74655d', GEEL = 'ead98e', WIT = 'efece4', BLAUW = '8aa2cc', GLAS = '1d2328', LOOD = '2b3438';

// ── De Laan 9-11 (BAG 0014100010958867, 12,5 m, BAG h 12,27): vier lagen baksteen; begane grond met gele kozijnen (brede winkelruit, smal glas-in-lood-raam, nog een gele ruit),
//    witte luifelrand boven de winkelpui; erboven drie lagen hoge witte ramen met blauwe borstweringpanelen. Donkere plint.
//    Alleen het zuidoostelijke stuk (pui, plint) is van dichtbij gezien; de raamverdeling boven, de deur en de noordwestelijke helft zijn GESCHAT (grazend zicht, ±15°).
const g9 = gevel('0014100010958867', [-415.8, 118.1], [-405.6, 125.3]);
const levels = [3.55, 6.45, 9.35];
huis(k, {
  knoop: 'laan9-voor', W: g9.breedte, mat: 'baksteen', col: BRICK, eave: 12.1, winCol: WIT, glass: GLAS,
  rows: [
    // beganegrond (van links = noordwest): deur, glas-in-lood, winkelruit, gele ruit, daarna geschatte ramen
    { y0: 1.05, y1: 2.9, cols: [3.3], w: 0.75, rows: 4, paneO: { colour: GEEL, glass: LOOD, cols: 2 } },
    { y0: 1.0, y1: 3.0, cols: [5.5], w: 2.5, rows: 1, paneO: { colour: GEEL, cols: 1 } },
    { y0: 1.0, y1: 3.0, cols: [8.1], w: 1.0, rows: 3, paneO: { colour: GEEL } },
    { y0: 1.0, y1: 3.0, cols: [10.0, 11.6], w: 0.95, rows: 4, paneO: { colour: WIT } },
    // lagen 1..3: tall narrow windows, zes assen
    ...levels.map((y) => ({ y0: y + 0.95, y1: y + 2.5, cols: [1.1, 3.1, 5.1, 7.1, 9.1, 11.1], w: 0.95, rows: 4, paneO: { colour: WIT, cols: 1 } })),
  ],
  extra: (c) => {
    k.mat('baksteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.95, WALL + 0.05, PLINT);
    // deur (geschat) links
    k.mat('schrijnwerk').block(c.s(0.9) - 0.55, 0.95, WALL, c.s(0.9) + 0.55, 3.1, WALL + 0.06, WIT);
    k.block(c.s(0.9) - 0.42, 0.95, WALL + 0.06, c.s(0.9) + 0.42, 2.7, WALL + 0.1, '2c3234');
    // gele omlijsting rond de winkelruiten (brede onderdorpel en stijlen, foto)
    k.block(c.s(2.8), 0.9, WALL, c.s(8.7), 1.0, WALL + 0.1, GEEL);
    for (const x of [2.8, 4.15, 6.8, 8.65]) k.block(c.s(x) - 0.06, 0.95, WALL, c.s(x) + 0.06, 3.12, WALL + 0.08, GEEL);
    // witte luifelrand / balk boven de pui
    k.mat('pleister').block(c.s(2.7), 3.1, 0, c.R - 0.01, 3.5, WALL + 0.22, WIT);
    // blauwe borstweringpanelen onder de ramen van de bovenlagen
    k.mat('schrijnwerk');
    for (const y of levels) for (const x of [1.1, 3.1, 5.1, 7.1, 9.1, 11.1]) k.block(c.s(x) - 0.5, y + 0.12, WALL, c.s(x) + 0.5, y + 0.92, WALL + 0.05, BLAUW);
    // kopstuk platte dakrand
    k.mat('natuursteen').block(c.L - 0.03, 12.1, 0, c.R + 0.03, 12.35, WALL + 0.12, 'a8a49d');
  },
});

const delen = [{ knoop: 'laan9-voor', bag: '0014100010958867', gevel: g9 }];
save('de-laan-1', k, delen, { bron: 'docs/panden/de-laan-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
