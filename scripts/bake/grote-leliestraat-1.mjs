// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Leliestraat, plak 1: Nieuwe Kijk in 't Jatstraat 32 (hoek, gevel aan de Grote Leliestraat), Grote Leliestraat 4, 6, 3 en 1-1.
// Bakken: node scripts/bake/grote-leliestraat-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/grote-leliestraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
// Alle gevels zijn schuin gezien (smalle straat, Mapillary 2018-09-04 vooruitkijkend): indeling uit het aantal assen en de
// verhouding tot de gevelbreedte (BAG), maten uit deurhoogte 2,1 m. Camerahoogte ≈ 1,1 m (uit de autohoogte in beeld).
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, cornice } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328', WIT = 'e8e6dd';

// ── Nieuwe Kijk in 't Jatstraat 32 (BAG 0014100010956535, 1915, 8,6 m): gele gestucte gevel met hoekquoins, donkergrijze deur met bovenlicht,
//    twee schuiframen met wit kozijn, zwarte plint; links (NE) een witte geribbelde zijmuur (geschat: 3,5 m van de 9,6 m, hoogte onbekend).
//    Kleur: Mapillary 177893484244229 (2018-09-04, gevel van de zon af), geel vak 225,440,140,370 --schaduw --wit 710,722,110,14 (dorpel, #909b93) → #c3a97d
//    (andere witankers 692,380,10,300 → #e0cfa6, 1000,280,12,60 → #ac9772: spreiding ±15 %, dorpel = horizontaal vlak in dezelfde schaduw, gekozen).
const gN = gevel('0014100010956535', [-446.6, -280.2], [-454.7, -275.0]);
const YEL = 'c3a97d', RIB = 'dfe0dc', PL_N = '2b2d2f', ROOF_N = '5c5753';
huis(k, {
  knoop: 'gl1-nk32-voor', W: gN.breedte, mat: 'pleister', col: YEL, eave: 6.0, winCol: WIT, glass: GLAS,
  zones: [{ x0: 0, x1: 3.5, col: RIB, eave: 6.2 }, { x0: 3.5, x1: gN.breedte, col: YEL, eave: 6.0 }],
  rows: [
    { y0: 0, y1: 2.9, cols: [5.3], w: 1.0, sill: false, paneO: { colour: WIT, cols: 1, rows: 1, panel: 2.05, panelColour: '2f3436', transom: 2.15, frame: 0.07 } }, // voordeur (nr. 32)
    { y0: 0.85, y1: 2.3, cols: [7.15], w: 1.2, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 0.95, y1: 2.25, cols: [8.8], w: 0.9, rows: 3, paneO: { colour: WIT, cols: 1 } }, // smal raam met klepraam
    { y0: 3.3, y1: 4.9, cols: [5.9, 8.4], w: 1.15, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 6.0, col: 'd6cdb4', big: 0.8 },
  roof: { y0: 6.1, y1: 8.6, diep: 4.6, col: ROOF_N, uit: 0.3 },
  extra: (c) => {
    const W = gN.breedte;
    k.mat('natuursteen').block(c.L + 3.5 + 0.01, 0, 0, c.R - 0.01, 0.55, WALL + 0.04, PL_N); // zwarte plint
    // witte geribbelde zijmuur (verticale ribben)
    k.mat('schrijnwerk');
    for (let u = 0.2; u < 3.4; u += 0.45) k.block(c.L + u, 0, WALL, c.L + u + 0.07, 6.1, WALL + 0.045, 'cfd1cc');
    // hoekquoins van het gele stuc (gezien: lijnen/blokken links van de deur en rechts van het raam)
    k.mat('pleister');
    for (const y of [0.8, 1.7, 2.6, 3.5, 4.4, 5.3]) k.block(c.L + 3.5 + 0.02, y, WALL, c.L + 3.5 + 0.5, y + 0.014 + 0.04, WALL + 0.03, 'b79e72');
  },
});

// ── Grote Leliestraat 4 (BAG 0014100010914041, 1914, 10,7 m): drie lagen donkerbruine baksteen, houten voordeur links (nr. 4), raam met grijs paneel eronder, witte kozijnen op de verdiepingen.
//    Kleur: Mapillary 256820769568117, vak 470,380,180,450 --schaduw --wit 468,300,20,45 (wit huisnummerbordje; L 0,77) → #686059. Deurhout: geschat.
const g4 = gevel('0014100010914041', [-458.4, -272.7], [-464.4, -268.9]);
const BR4 = '686059', WOOD = '8a5a2e';
huis(k, {
  knoop: 'gl1-4-voor', W: g4.breedte, mat: 'baksteen', col: BR4, eave: 9.0, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0, y1: 3.0, cols: [1.0], w: 1.1, sill: false, paneO: { colour: '3a3532', cols: 1, rows: 1, panel: 2.2, panelColour: WOOD, transom: 2.3, frame: 0.1 } }, // houten deur met bovenlicht
    { y0: 1.05, y1: 2.8, cols: [3.7], w: 1.8, rows: 3, paneO: { colour: '2c2f32', cols: 2 } }, // groot raam, zwart kozijn
    { y0: 0, y1: 2.6, cols: [6.1], w: 0.9, sill: false, paneO: { colour: '3a3532', cols: 1, rows: 1, panel: 2.6, panelColour: '2a2521' } }, // tweede, donkere deur
    { y0: 3.4, y1: 5.1, cols: [1.0, 3.55, 6.1], w: 1.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.35, y1: 8.05, cols: [1.0, 3.55, 6.1], w: 1.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.0, col: '4b4846', big: 0.7, mat: 'natuursteen' },
  roof: { y0: 9.1, y1: 10.7, diep: 4.5, col: '5a4a44', uit: 0.3 },
  extra: () => {
    k.mat('pleister').block(-g4.breedte / 2 + 2.85, 0, WALL, -g4.breedte / 2 + 4.6, 1.05, WALL + 0.05, '6f747a'); // grijs paneel onder het raam (geschat)
  },
});

// ── Grote Leliestraat 6 (BAG 0014100010921082, 1870, 9,8 m): crème gestucte gevel met sierlijke deuromlijsting (twee zwarte deuren), groot zwart raam links, zwarte kozijnen.
//    Kleur: Mapillary 180449487184474, vak 400,500,120,350 --schaduw --wit 785,200,14,500 (witte regenpijp, #8f8c85) → #d2cec6.
const g6 = gevel('0014100010921082', [-464.4, -268.9], [-469.7, -265.5]);
const CR6 = 'd2cec6', BLK = '1d2023';
huis(k, {
  knoop: 'gl1-6-voor', W: g6.breedte, mat: 'pleister', col: CR6, eave: 8.6, winCol: BLK, glass: GLAS,
  rows: [
    { y0: 0.85, y1: 3.0, cols: [1.45], w: 2.2, rows: 3, paneO: { colour: BLK, cols: 1, frame: 0.1 } }, // groot raam
    { y0: 0, y1: 3.0, cols: [3.9, 5.4], w: 0.95, sill: false, paneO: { colour: '2a2d30', cols: 1, rows: 1, panel: 2.05, panelColour: '14171a', transom: 2.15, frame: 0.08 } }, // twee zwarte deuren met bovenlicht
    { y0: 3.55, y1: 5.4, cols: [1.45, 4.65], w: 1.4, rows: 3, paneO: { colour: BLK, cols: 2 } },
    { y0: 6.35, y1: 8.0, cols: [1.45, 4.65], w: 1.3, rows: 3, paneO: { colour: BLK, cols: 2 } },
  ],
  cornice: { y: 8.6, col: 'dcd8ce', big: 1.1 },
  roof: { y0: 8.7, y1: 9.8, diep: 4.5, col: '5b524d', uit: 0.3 },
  extra: (c) => {
    const W = g6.breedte, X = (u) => c.s(u);
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.5, WALL + 0.05, '4a4d50'); // plint
    k.mat('pleister');
    // sierlijke omlijsting om de twee deuren: pilasters en gezamenlijke kroon
    k.block(X(3.3), 0, WALL, X(3.45), 3.2, WALL + 0.07, 'dcd8ce'); k.block(X(4.35), 0, WALL, X(4.5), 3.2, WALL + 0.07, 'dcd8ce'); k.block(X(5.85), 0, WALL, X(6.0), 3.2, WALL + 0.07, 'dcd8ce');
    k.block(X(3.3), 3.2, WALL, X(6.0), 3.38, WALL + 0.09, 'dcd8ce');
    // lijsten om de ramen
    for (const x of [1.45, 4.65]) { k.block(X(x) - 0.85, 5.4, WALL, X(x) + 0.85, 5.55, WALL + 0.07, 'dcd8ce'); k.block(X(x) - 0.85, 8.0, WALL, X(x) + 0.85, 8.15, WALL + 0.07, 'dcd8ce'); }
  },
});

// ── Grote Leliestraat 3 (BAG 0014100010921084, 1915, 6,95 m) en 1-1 (BAG 0014100040022471, 1915, 8,4 m): één bakstenen gevel van twee huizen met doorlopende dakgoot,
//    segmentbogen boven de witte ramen, grijze deur met bovenlicht, bogen toegang (3), donker mansardedak.
//    Kleur: Mapillary 487586259248184 (zonbeschenen), vakken 1350,580,76,24 en 1434,574,56,14 --zon --wb 1424,440,5,100 (wit raamkozijn in de zon, raw L ~0,9) → #856c5d / #82695a, gemiddeld #846a5d.
const BR3 = '846a5d', GUT = '2c3033', SLATE = '3a3d42';
const g3 = gevel('0014100010921084', [-471.4, -278.3], [-467.9, -280.5]);
huis(k, {
  knoop: 'gl1-3-voor', W: g3.breedte, mat: 'baksteen', col: BR3, eave: 5.5, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0, y1: 2.6, cols: [0.8], w: 1.0, sill: false, paneO: { colour: '2a2d30', cols: 1, rows: 1, panel: 2.0, panelColour: '1f2326', transom: 2.1, frame: 0.07 } }, // gebogen toegang
    { y0: 0.95, y1: 2.45, cols: [2.75], w: 0.95, rows: 3, paneO: { colour: WIT, cols: 1 } },
    { y0: 3.3, y1: 4.9, cols: [0.85, 2.7], w: 0.95, rows: 3, paneO: { colour: WIT, cols: 1 } },
  ],
  cornice: { y: 5.5, col: GUT, big: 0.8, mat: 'natuursteen' },
  roof: { y0: 5.6, y1: 6.95, diep: 4.5, col: SLATE, uit: 0.3 },
});
const g11 = gevel('0014100040022471', [-467.9, -280.5], [-464.1, -283.0]);
huis(k, {
  knoop: 'gl1-11-voor', W: g11.breedte, mat: 'baksteen', col: BR3, eave: 5.6, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.9, y1: 2.45, cols: [1.3], w: 1.05, rows: 3, paneO: { colour: WIT, cols: 1 } },
    { y0: 0, y1: 3.0, cols: [3.45], w: 1.0, sill: false, paneO: { colour: WIT, cols: 1, rows: 1, panel: 2.05, panelColour: '2e3234', transom: 2.15, frame: 0.08 } }, // grijze deur met bovenlicht
    { y0: 3.3, y1: 4.95, cols: [1.3, 3.45], w: 1.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 5.6, col: GUT, big: 0.8, mat: 'natuursteen' },
  roof: { y0: 5.7, y1: 8.4, diep: 4.5, col: SLATE, uit: 0.3 },
});

const delen = [
  { knoop: 'gl1-nk32-voor', bag: '0014100010956535', gevel: gN },
  { knoop: 'gl1-4-voor', bag: '0014100010914041', gevel: g4 },
  { knoop: 'gl1-6-voor', bag: '0014100010921082', gevel: g6 },
  { knoop: 'gl1-3-voor', bag: '0014100010921084', gevel: g3 },
  { knoop: 'gl1-11-voor', bag: '0014100040022471', gevel: g11 },
];
save('grote-leliestraat-1', k, delen, { bron: 'docs/panden/grote-leliestraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
