// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Sint Walburgstraat, plak 1: de westwand van het kruispunt Sint Walburgstraat / Kruitgracht-zijde (Mapillary 2020-06-17):
//   - sw6-voor : BAG 0014100010905473 (1850, hoofdgevel naar het oosten): bakstenen lijstgevel met witte kroonlijst,
//                hoog stolpvenster met rondboog, tentdak met schoorsteen;
//   - sw8-voor : BAG 0014100010941674 (1968): beige baksteen, dakloze kolommen vensters, luifel boven de winkelpui;
//   - sw1-zuid : BAG 0014100010934611 (Sint Walburgstraat 1-3, 1650): blinde zuidoostgevel van baksteen met tuinmuur;
//   - sw2-noord, sw2-oost : BAG 0014100010903958 (Sint Walburgstraat 2, 1850): crème gepleisterde gevel met hoeksteen.
// Martinikerkhof 27 (0014100010923207, schuurtje 3,8 m) heeft geen foto: niet gebakken.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Maten geschat uit Mapillary
// (2020-06-17, schuin en laag) en de BAG-breedtes. Bakken: node scripts/bake/sint-walburgstraat-1.mjs.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Gat met rondboog: onderkant y0, aanzet `spring`, boog `rise` hoog. */
const archHole = (x, y0, w, spring, rise, n = 10) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, spring], ...k.roundTop(x, spring, w, { n, rise }).slice(1, -1).reverse(), [x - w / 2, spring]];
/** Dak als hoekige tent: voorvlak + twee zijvlakken van de goot (y0, uitstek `uit`) naar een kleine nok (y1, op diepte -diep). */
const hipRoof = (L, R, y0, y1, diep, nokHalf, col, uit = 0.3) => {
  const zf = WALL + uit, zb = -diep;
  k.mat('dak').add([[L - uit, y0, zf], [R + uit, y0, zf], [nokHalf, y1, zb], [-nokHalf, y1, zb]], [[0, 1, 2, 3]], col);
  k.mat('dak').add([[R + uit, y0, zf], [R + uit, y0, -diep * 1.4], [nokHalf, y1, zb]], [[0, 1, 2]], col);
  k.mat('dak').add([[L - uit, y0, zf], [-nokHalf, y1, zb], [L - uit, y0, -diep * 1.4]], [[0, 1, 2]], col);
};

// ── Sint Walburgstraat 6 / BAG 905473 (1850, 16,4 m): oostgevel 9,4 m, bakstenen lijstgevel (Mapillary 2044860308985023,
//    148792193887569, 2933778543512742, 332557044904208). Gezien: witte kroonlijst met hoekkopje, één hoog stolpvenster
//    met rondboog en roeden, twee muurankers, hardstenen plint, tentdak met schoorsteen. Geschat: hoogtes (±0,5 m). ──
const g6 = gevel('0014100010905473', [75.5, -132.9], [78.7, -142.1]);
{
  k.node('sw6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5a3329', cream: 'ebe6da', frame: 'e8e4d6', glass: '1e262b', roof: '34373d', plint: '8d8b84', iron: '1c1c1e', chim: '6a3328' };
  const TOP = 11.0, FRIES = 12.4, WX = s(3.55);
  const holes = [archHole(WX, 1.35, 1.9, 5.1, 1.0)];
  k.mat('baksteen').slab(rect(L, 0, R, TOP), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.95, WALL + 0.05, C.plint);
  // stolpvenster: roeden 3×6 onder, rondboog erboven
  k.pane(WX, 1.35, 5.1, 1.9, { z: WALL - 0.06, colour: '1d2a2c', glass: C.glass, cols: 3, rows: 3, frame: 0.07, transom: 3.0 });
  k.mat('glas').slab(archHole(WX, 5.1, 1.9, 5.1, 1.0).slice(2), WALL - 0.06, WALL - 0.055, C.glass, { sides: false });
  k.arch(WX, 5.1, 1.9, 1.0, 0.1, WALL - 0.08, WALL + 0.06, '1d2a2c');
  k.mat('natuursteen').block(WX - 1.1, 1.2, WALL - 0.02, WX + 1.1, 1.35, WALL + 0.12, C.plint); // dorpel
  k.mat('baksteen').arch(WX, 5.2, 2.3, 1.15, 0.16, WALL - 0.03, WALL + 0.03, '713830'); // rollaag boven de boog
  for (const x of [s(2.0), s(6.9)]) { k.mat('ijzer').block(x - 0.18, 7.6, WALL, x + 0.18, 8.0, WALL + 0.05, C.iron); } // muurankers (hartvormig)
  // kroonlijst en fries (wit stuc), keert om de hoek
  k.mat('pleister').block(L - 0.3, TOP, 0, R + 0.05, FRIES, WALL + 0.32, C.cream);
  k.mat('pleister').ledge(L - 0.3, R + 0.05, FRIES, [[WALL, 0], [WALL + 0.62, 0], [WALL + 0.62, 0.2], [WALL + 0.45, 0.32], [WALL + 0.2, 0.32], [WALL, 0.2]], C.cream);
  hipRoof(L - 0.1, R + 0.1, FRIES + 0.3, FRIES + 2.6, 2.8, 1.1, C.roof, 0.55);
  k.mat('baksteen').block(s(3.0), FRIES + 1.2, -3.2, s(4.1), FRIES + 3.6, -2.2, C.chim);
  k.mat('natuursteen').block(s(2.95), FRIES + 3.6, -3.25, s(4.15), FRIES + 3.75, -2.15, C.plint);
}

// ── Sint Walburgstraat 8 / BAG 941674 (1968, 15,9 m): oostgevel 7,9 m, beige baksteen met witte luifel boven de pui,
//    vier verdiepingen: links een brede baksteenpijler met smalle ramen, rechts een donkere bekleding met raamstroken
//    (Mapillary 2044860308985023, 332557044904208). Pui: winkelruiten + deur links, gele posters (geen leesbare naam). ──
const g8 = gevel('0014100010941674', [81.1, -150.3], [78.7, -142.8]);
{
  k.node('sw8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { tan: '8a7050', dark: '4b4540', white: 'e6e3da', frame: 'e8e5dc', glass: '27343a', shop: '202426' };
  const EAVE = 15.0, G = 4.1, FL = [4.4, 7.4, 10.4, 13.2]; // verdiepingsvloeren; ramen 1,5 m hoog
  const holes = [rect(s(0.15), 0.1, s(W - 0.15), 3.55)];
  for (const y of FL) { holes.push(rect(s(0.7), y + 0.2, s(1.2), y + 2.2)); holes.push(rect(s(2.1), y + 0.2, s(2.7), y + 2.2)); }
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.tan, { holes });
  // rechterdeel: donkere bekleding over de baksteen (vlak, iets voor de pijler)
  k.mat('schrijnwerk').block(s(3.3), G, WALL, R - 0.05, EAVE - 0.4, WALL + 0.06, C.dark);
  for (const y of FL) {
    k.pane(s(0.95), y + 0.2, y + 2.2, 0.5, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 1, frame: 0.05 });
    k.pane(s(2.4), y + 0.2, y + 2.2, 0.6, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 1, frame: 0.05 });
    k.mat('glas').add([[s(3.6), y + 0.4, WALL + 0.08], [R - 0.4, y + 0.4, WALL + 0.08], [R - 0.4, y + 2.0, WALL + 0.08], [s(3.6), y + 2.0, WALL + 0.08]], [[0, 1, 2, 3]], C.glass);
    k.mat('pleister').block(s(3.55), y + 0.35, WALL + 0.06, R - 0.35, y + 0.4, WALL + 0.12, C.white);
    k.mat('pleister').block(s(3.55), y + 2.0, WALL + 0.06, R - 0.35, y + 2.05, WALL + 0.12, C.white);
  }
  // winkelpui met luifel
  k.pane(s(2.6), 0.1, 3.5, 4.8, { z: WALL - 0.05, colour: C.shop, glass: C.glass, cols: 4, frame: 0.06, panel: 0.9, panelColour: C.shop });
  k.pane(s(0.75), 0.1, 3.45, 1.1, { z: WALL - 0.05, colour: C.shop, glass: '3a4044', cols: 1, frame: 0.07 });
  k.mat('pleister').block(L - 0.1, 3.6, 0, R + 0.1, 4.0, WALL + 1.3, C.white);
  k.mat('natuursteen').block(L, 0, 0, R, 0.2, WALL + 0.05, '6c6a64');
  k.mat('pleister').block(L - 0.05, EAVE, 0, R + 0.05, EAVE + 0.35, WALL + 0.2, C.white);
  k.mat('dak').add([[L, EAVE + 0.35, WALL + 0.2], [R, EAVE + 0.35, WALL + 0.2], [R, EAVE + 0.35, -3], [L, EAVE + 0.35, -3]], [[0, 1, 2, 3]], '3a3c40');
}

// ── Sint Walburgstraat 1-3 / BAG 934611 (1650, 11,3 m): blinde zuidoostzijde (Mapillary 509947700153525, 290813296009743,
//    1626204464436123): rode baksteen met muurankers, daarvoor een lagere tuinmuur van gelere baksteen met een venster in
//    crème omlijsting. De voorgevel (noord) is niet gefotografeerd: niet gemodelleerd. ──
const g1 = gevel('0014100010934611', [124.8, -131.7], [141.5, -140.8]);
{
  k.node('sw1-zuid');
  const W = g1.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7a3a2c', garden: '8a6a3c', cream: 'e6dcbc', iron: '1c1c1e', roof: '4a3a34' };
  const TOP = 8.2;
  k.mat('baksteen').slab(rect(L, 0, R, TOP), 0, WALL, C.brick, {});
  for (const x of [1.5, 4.5, 8.0, 11.5, 15.0]) for (const y of [2.8, 5.6]) k.mat('ijzer').block(s(x) - 0.12, y, WALL, s(x) + 0.12, y + 0.4, WALL + 0.05, C.iron);
  // tuinmuur (lager, iets vóór de gevel) met venster
  const GM = 3.1, Z0 = WALL, Z1 = WALL + 0.45;
  k.mat('baksteen').slab(rect(s(6.0), 0, s(17.6), GM), Z0, Z1, C.garden, { holes: [rect(s(15.4), 0.9, s(16.7), 2.4)] });
  k.mat('natuursteen').block(s(15.25), 0.8, Z1 - 0.1, s(16.85), 0.9, Z1 + 0.08, C.cream);
  k.mat('natuursteen').block(s(15.25), 2.4, Z1 - 0.1, s(16.85), 2.5, Z1 + 0.08, C.cream);
  for (const x of [15.25, 16.7]) k.mat('natuursteen').block(s(x), 0.8, Z1 - 0.1, s(x) + 0.15, 2.5, Z1 + 0.08, C.cream);
  k.mat('glas').add([[s(15.4), 0.9, Z1 - 0.05], [s(16.7), 0.9, Z1 - 0.05], [s(16.7), 2.4, Z1 - 0.05], [s(15.4), 2.4, Z1 - 0.05]], [[0, 1, 2, 3]], '30382c');
  k.mat('natuursteen').block(s(6.0), GM, Z0, s(17.6), GM + 0.12, Z1 + 0.06, '8a8780');
  k.mat('dak').add([[L, TOP, WALL], [R, TOP, WALL], [R, TOP + 3.0, -3.5], [L, TOP + 3.0, -3.5]], [[0, 1, 2, 3]], C.roof);
}

// ── Sint Walburgstraat 2 / BAG 903958 (1850, 15 m): crème gepleisterde gevel, vier lagen met hoge vensters in donkere
//    kozijnen, lijsten met maskers tussen de lagen, rustica-hoeksteen en hoge plint. Noordgevel 11,6 m en oostgevel 10,1 m
//    (Mapillary 509947700153525, 1626204464436123, 290813296009743). Geschat: aantal traveeën en hoogtes. ──
const cream = { wall: 'd2c79e', trim: 'ddd3ac', quoin: 'c9b988', frame: '1f2a2b', glass: '1c2428', plint: '2b2f31', roof: '3a3f46' };
function creamFront(naam, g, bays, opts = {}) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, C = cream;
  const TOP = 11.2, P = W / bays;
  const levels = [[1.05, 3.05], [4.15, 6.85], [7.7, 10.1]]; // ramen per laag: onderkant, bovenkant
  const holes = [];
  for (let i = 0; i < bays; i++) for (const [a, b] of levels) holes.push(rect(s(P * (i + 0.5)) - 0.55, a, s(P * (i + 0.5)) + 0.55, b));
  k.mat('pleister').slab(rect(L, 0, R, TOP), 0, WALL, C.wall, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.9, WALL + 0.05, C.plint);
  for (let i = 0; i < bays; i++) {
    const x = s(P * (i + 0.5));
    levels.forEach(([a, b], li) => {
      k.pane(x, a, b, 1.1, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 2, rows: li === 0 ? 2 : 3, frame: 0.07, transom: li === 0 ? null : b - 0.6 });
      k.mat('pleister').block(x - 0.7, a - 0.12, WALL - 0.02, x + 0.7, a, WALL + 0.12, C.trim); // dorpel
      if (li > 0) k.mat('pleister').block(x - 0.68, b, WALL - 0.02, x + 0.68, b + 0.2, WALL + 0.1, C.trim); // rechte kroonlijst boven het raam
    });
    for (const y of [3.45, 9.95 + 0.1]) k.mat('pleister').block(x - 0.18, y, WALL, x + 0.18, y + 0.34, WALL + 0.1, C.trim); // maskers/consoles
  }
  k.mat('pleister').block(L, 3.3, 0, R, 3.55, WALL + 0.14, C.trim); // waterlijst
  k.mat('pleister').block(L, 7.3, 0, R, 7.45, WALL + 0.1, C.trim);
  if (opts.quoin !== false) for (let y = 0.9, i = 0; y < TOP - 0.4; y += 0.55, i++) k.mat('pleister').block(R - (i % 2 ? 0.55 : 0.4), y, 0, R + 0.02, y + 0.5, WALL + 0.07, C.quoin); // rustica hoeksteen
  k.mat('pleister').block(L - 0.05, TOP, 0, R + 0.05, TOP + 0.5, WALL + 0.38, C.trim); // kroonlijst
  k.mat('dak').add([[L - 0.1, TOP + 0.5, WALL + 0.4], [R + 0.1, TOP + 0.5, WALL + 0.4], [R - 1.5, TOP + 3.0, -2.5], [L + 1.5, TOP + 3.0, -2.5]], [[0, 1, 2, 3]], C.roof);
}
const g2n = gevel('0014100010903958', [110.4, -125.3], [121.9, -126.8]);
creamFront('sw2-noord', g2n, 5);
const g2o = gevel('0014100010903958', [122.9, -116.7], [121.9, -126.8]);
creamFront('sw2-oost', g2o, 4, { quoin: true });

save('sint-walburgstraat-1', k, [
  { knoop: 'sw6-voor', bag: '0014100010905473', gevel: g6 },
  { knoop: 'sw8-voor', bag: '0014100010941674', gevel: g8 },
  { knoop: 'sw1-zuid', bag: '0014100010934611', gevel: g1 },
  { knoop: 'sw2-noord', bag: '0014100010903958', gevel: g2n },
  { knoop: 'sw2-oost', bag: '0014100010903958', gevel: g2o },
], { bron: 'docs/panden/sint-walburgstraat-1.md', append: true });
