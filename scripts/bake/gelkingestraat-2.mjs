// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gelkingestraat, plak 2: westwand (gevels kijken naar het oosten; links = zuid): nr. 3a-7 (BAG 0014100010960216, 1983),
// 9 (Café de Doos, 0014100010909221), 13 (Tram 13, 0014100010934693); oostwand (gevels kijken naar het westen; links = noord):
// 14 (…41763), 16 (…27714), 18 (…41764). Bakken: node scripts/bake/gelkingestraat-2.mjs.
// Bronnen, gemeten kleuren en gezien/geschat: docs/panden/gelkingestraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, rect, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

/** Luifel (schuin vlak + voorrand) over x0..x1 tussen yTop (aan de muur) en yLow (voorrand) op diepte `uit`. */
const luifel = (x0, x1, yTop, yLow, uit, col, vh = 0.32) => {
  k.mat('schrijnwerk').add([[x0, yTop, WALL], [x1, yTop, WALL], [x1, yLow, WALL + uit], [x0, yLow, WALL + uit]], [[0, 1, 2, 3]], col);
  k.add([[x0, yLow, WALL + uit], [x1, yLow, WALL + uit], [x1, yLow - vh, WALL + uit], [x0, yLow - vh, WALL + uit]], [[0, 1, 2, 3]], col);
  k.add([[x0, yTop, WALL], [x0, yLow, WALL + uit], [x0, yLow - vh, WALL + uit]], [[0, 1, 2]], col);
  k.add([[x1, yTop, WALL], [x1, yLow - vh, WALL + uit], [x1, yLow, WALL + uit]], [[0, 1, 2]], col);
};

// ── Gelkingestraat 3a-7 (BAG 0014100010960216, 18,1 m, BAG h 12,27; 1983): vier lagen donkerbruine baksteen met lichte
//    (beige) baksteenvelden, witte kozijnen met rode paneelstroken en rode kistjes; begane grond: Döner Kebab (geel/wit
//    fries), Thais restaurant Cho Fah eathai (zwart zonnescherm, houten stijlen) en een oranje gekozijnde winkel.
//    Kleur: Mapillary 1482632878750499 (2020-06-14, bewolkt) donker vak 1720,80,70,150 → #7f7671; beige: Mapillary
//    252933036626845 (2020-06-24, zon) vak 1440,110,60,170 --zon → #eccba6 (7 % overbelicht: geschat). Sprongen in de
//    gevellijn (BAG-footprint getrapt) niet gemodelleerd: één vlak op de gevellijn. Maten/assen geschat uit schuine foto's. ──
const g3a = gevel('0014100010960216', [106, 191.5], [101.7, 173.9]);
const DB = '7f7671', BG = 'eccba6', ROOD = 'a5303a', WIT = 'e8e6dd';
huis(k, {
  knoop: 'g3a-voor', W: g3a.breedte, mat: 'baksteen', col: DB, eave: 12.2, puiH: 3.9, winCol: WIT, glass: '1f282c',
  rows: [], // ramen komen in extra (per veld)
  roof: { y0: 12.3, y1: 12.9, diep: 7, col: '4a4a4f', uit: 0.12 },
  extra: (c) => {
    const { s } = c;
    // beige velden met paren ramen en rode stroken (3 lagen)
    const velden = [1.3, 6.7];
    const gaten = [];
    for (const a of velden) for (const [y0, y1] of [[4.6, 6.3], [7.4, 9.1], [10.2, 11.9]]) {
      for (const dx of [0.45, 2.35]) gaten.push(rect(s(a + dx), y0, s(a + dx + 0.95), y1));
    }
    // donkere wand rechts: grote ramen
    const grote = [[12.0], [15.9]];
    for (const [x] of grote) for (const [y0, y1] of [[4.7, 6.7], [8.0, 10.0]]) gaten.push(rect(s(x), y0, s(x + 1.5), y1));
    // schone muurplaat: beige velden als plaat vóór de donkere wand, met dezelfde gaten
    for (const a of velden) {
      const mine = gaten.filter((g) => g[0][0] >= s(a) - 0.01 && g[1][0] <= s(a + 3.6) + 0.01);
      k.mat('baksteen').slab(rect(s(a), 3.9, s(a + 3.6), 12.2), WALL, WALL + 0.03, BG, { holes: mine });
    }
    // ramen: wit kozijn + rode paneelstrook ertussen
    for (const a of velden) for (const [y0, y1] of [[4.6, 6.3], [7.4, 9.1], [10.2, 11.9]]) {
      for (const dx of [0.45, 2.35]) k.pane(s(a + dx + 0.475), y0, y1, 0.95, { z: WALL - 0.06, colour: WIT, glass: '1f282c', cols: 1, rows: 2, frame: 0.06, depth: 0.07 });
      k.mat('schrijnwerk').block(s(a + 1.5), y0 - 0.05, WALL + 0.03, s(a + 2.2), y1 + 0.05, WALL + 0.07, ROOD);
    }
    for (const [x] of grote) for (const [y0, y1] of [[4.7, 6.7], [8.0, 10.0]]) k.pane(s(x + 0.75), y0, y1, 1.5, { z: WALL - 0.06, colour: WIT, glass: '1f282c', cols: 2, rows: 2, frame: 0.07, depth: 0.07 });
    // rood kistje op de donkere wand (uitkragend)
    k.mat('schrijnwerk').block(s(14.0), 8.0, WALL, s(14.9), 9.5, WALL + 0.28, 'b32630');
    // beige band + donkere geveltop
    k.mat('natuursteen').block(c.L - 0.03, 3.9, 0, c.R + 0.03, 4.15, WALL + 0.05, 'a39b8a');
    // begane grond: Döner Kebab (geel/wit fries), Cho Fah (zwarte luifel), oranje winkel
    k.mat('schrijnwerk').block(s(0.0), 0, 0, c.R, 0.4, WALL + 0.02, '2b2a2c'); // plint
    k.pane(s(2.2), 0.4, 3.15, 4.0, { z: WALL - 0.04, colour: 'efe9d6', glass: '2a3236', cols: 4, rows: 1, frame: 0.07 });
    k.mat('schrijnwerk').block(s(0.1), 3.2, WALL, s(4.4), 3.85, WALL + 0.1, 'e9d98a'); // fries
    k.mat('neon'); letters(k, 'Döner Kebab', s(2.25), 3.52, WALL + 0.12, 3.9, 0.42, { font: 'archivoBlack', colour: 'b3262d', depth: 0.02 });
    k.mat('schrijnwerk').block(s(4.5), 0.4, 0, s(13.9), 3.2, WALL - 0.03, '15161a'); // donkere pui van het restaurant
    for (const x of [4.9, 9.2, 13.6]) k.block(s(x) - 0.12, 0.3, WALL - 0.02, s(x) + 0.12, 3.5, WALL + 0.12, '6a3f22'); // houten stijlen
    k.pane(s(7.0), 0.4, 3.0, 3.6, { z: WALL - 0.05, colour: '3a2a20', glass: '1f272b', cols: 3, rows: 1, frame: 0.06 });
    k.pane(s(11.4), 0.4, 3.0, 3.6, { z: WALL - 0.05, colour: '3a2a20', glass: '1f272b', cols: 3, rows: 1, frame: 0.06 });
    luifel(s(4.4), s(14.0), 3.55, 3.05, 1.6, '15161a', 0.4);
    k.mat('neon'); letters(k, 'Cho Fah eathai', s(9.2), 3.0 - 0.2, WALL + 1.62, 6.2, 0.3, { font: 'pacifico', colour: 'd9a03d', depth: 0.02 });
    k.mat('schrijnwerk').block(s(14.0), 0.4, 0, c.R, 3.8, WALL - 0.03, '2a2a2c');
    k.pane(s(16.1), 0.4, 3.2, 3.6, { z: WALL - 0.05, colour: 'c9672a', glass: '1f272b', cols: 3, rows: 1, frame: 0.08 });
  },
});

// ── Gelkingestraat 9 (BAG 0014100010909221, 6,8 m, BAG h 12,53; 1908; Café de Doos): hoge begane grond met paneeldeuren
//    (crème kozijnen, roestrode panelen, affiches), erboven twee lagen hoge erker (crème houtwerk, roestrode borstweringen)
//    op een uitkragende onderkant met ijzeren consoles, daarboven baksteen; uithangbord Jupiler + 'café de doos'.
//    Kleur: Mapillary 893114441247004 (2020-06-08, zon) crème houtwerk vak 1960,640,14,250 --zon → #867c68 (smal vak:
//    geschat), roestrode panelen vak 1812,908,32,30 --zon → #543930; baksteenwand geschat (gelijk aan de panelen).
//    Schuin gezien (±75°); breedte uit de BAG. ──
const g9 = gevel('0014100010909221', [108.5, 198.5], [107.1, 191.8]);
{
  const CR = '867c68', RD = '543930', GL = '1f282c';
  huis(k, {
    knoop: 'g9-voor', W: g9.breedte, mat: 'baksteen', col: RD, eave: 12.2, puiH: 4.3, winCol: CR, glass: GL,
    rows: [],
    roof: { y0: 12.3, y1: 13.2, diep: 8, col: '4a4a4f', uit: 0.15 },
    extra: (c) => {
      const { s } = c, W = c.W;
      // begane grond: twee dubbele paneeldeuren met affiches + glas, crème stijlen
      k.mat('schrijnwerk').block(c.L, 0, 0.02, c.R, 0.6, WALL + 0.04, CR);
      for (const [a, b] of [[0.25, 3.35], [3.5, W - 0.2]]) {
        k.pane((s(a) + s(b)) / 2, 0.6, 4.0, b - a, { z: WALL - 0.02, colour: CR, glass: RD, cols: 2, rows: 4, frame: 0.1, depth: 0.1, panel: 1.1, panelColour: RD });
      }
      k.block(c.L, 4.0, 0.02, c.R, 4.3, WALL + 0.1, CR); // dwarsbalk boven de deuren
      for (const x of [0.12, 3.43, W - 0.1]) k.block(s(x) - 0.12, 0, 0.02, s(x) + 0.12, 4.3, WALL + 0.1, CR);
      // erker (twee lagen): onderkant, crème houtwerk, grote ruiten
      const U = 0.8; // uitkraging
      k.mat('schrijnwerk').block(c.L + 0.1, 4.4, 0.02, c.R - 0.1, 5.0, WALL + U, CR); // onderkant/borstwering
      k.block(c.L + 0.35, 4.75, WALL + U, c.R - 0.35, 5.15, WALL + U + 0.03, RD);
      k.block(c.L + 0.1, 5.0, 0.02, c.R - 0.1, 10.3, WALL - 0.02, CR);
      for (const [y0, y1] of [[5.35, 7.6], [8.0, 10.0]]) {
        k.pane(0, y0, y1, W - 0.5, { z: WALL + U - 0.05, colour: CR, glass: GL, cols: 3, rows: 2, frame: 0.1, depth: 0.12 });
      }
      k.block(c.L + 0.1, 7.7, WALL + U - 0.1, c.R - 0.1, 8.0, WALL + U + 0.08, CR); // tussenregel
      k.block(c.L + 0.05, 10.0, 0.02, c.R - 0.05, 10.5, WALL + U + 0.1, CR); // erkerdak/kroonlijst
      // ijzeren consoles onder de erker
      k.mat('ijzer'); for (const x of [0.5, 3.4, W - 0.5]) k.block(s(x) - 0.04, 3.8, WALL + 0.05, s(x) + 0.04, 4.5, WALL + 0.7, '1b1b1e');
      // bovenste verdieping + dakrand
      k.pane(0, 10.9, 12.0, 1.6, { z: WALL - 0.06, colour: CR, glass: GL, cols: 2, rows: 1, frame: 0.08, depth: 0.08 });
      k.mat('natuursteen').block(c.L - 0.05, 12.0, 0.02, c.R + 0.05, 12.3, WALL + 0.2, CR);
      // Jupiler-uithangbord met ‘café de doos’
      k.mat('neon'); k.mat('schrijnwerk').block(s(W - 0.9), 6.2, WALL + U + 0.1, s(W - 0.82), 7.3, WALL + U + 1.0, 'c9242b'); // schijf als dunne plaat
      letters(k, 'Jupiler', s(W - 0.86), 6.75, WALL + U + 1.02, 0.5, 0.18, { font: 'archivoBlack', colour: 'f2eee2', depth: 0.01 });
      merkBord(k, 'café de doos', { x: s(W - 0.86), y: 5.9, z: WALL + U + 0.1, w: 0.85, h: 0.22, tekst: 'café de doos', bord: true, bg: '1c1c1e', fg: 'e8e4d8', font: 'archivoBlack', bordDiepte: 0.05, pad: 0.05, depth: 0.01 });
    },
  });
}

// ── Gelkingestraat 13 (BAG 0014100010934693, 4,7 m, BAG h 9,48; 1870; Café Tram 13): crème gepleisterde gevel met
//    witte kozijnen (eerste verdieping: hoog boograam; tweede: smaller raam), kroonlijst, donkere pui met groen zonnescherm,
//    geel bord TRAM 13 met rond schildlogo. Kleur: Mapillary 893114441247004 (2020-06-08, zon) vak 1498,380,20,130
//    --zon → #d0bdad (smal vak, geschat). Schuin gezien. ──
const g13 = gevel('0014100010934693', [112.7, 207.9], [110.7, 203.6]);
huis(k, {
  knoop: 'g13-voor', W: g13.breedte, mat: 'pleister', col: 'd0bdad', eave: 8.6, puiH: 3.7, winCol: 'ece8dc', glass: '1f282c',
  rows: [
    { y0: 4.5, y1: 6.7, cols: [1.5], w: 1.2, arch: 0.35, rows: 3, paneO: { colour: 'ece8dc', arched: 0.35 } },
    { y0: 7.1, y1: 8.3, cols: [1.5], w: 1.05, rows: 2, paneO: { colour: 'ece8dc' } },
  ],
  cornice: { y: 8.6, col: 'e6e1d3', big: 1.1 },
  roof: { y0: 8.9, y1: 10.0, diep: 7, col: '4a4a4f', uit: 0.15 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L, 0, 0.02, c.R, 0.5, WALL + 0.03, '2b2b2e');
    k.pane(c.s(2.0), 0.5, 3.1, 3.2, { z: WALL - 0.05, colour: '1f2a22', glass: '1b2023', cols: 3, rows: 1, frame: 0.07 });
    k.block(c.L, 3.1, 0.02, c.R, 3.7, WALL + 0.06, '1f2a22'); // fries
    luifel(c.L + 0.05, c.R - 0.05, 3.5, 3.05, 0.9, '2f5a3f', 0.28);
    merkBord(k, 'TRAM 13', { x: c.s(1.5), y: 3.2, z: WALL + 0.06, w: 2.1, h: 0.4, tekst: 'TRAM 13', bord: true, bg: 'e3b52a', fg: '2a2318', font: 'archivoBlack', bordDiepte: 0.04, pad: 0.04 });
  },
});

// ── Gelkingestraat 14 (BAG 0014100010941763, 5,2 m, BAG h 8,63; gemeentelijk monument, 1450): crème gestuct, twee
//    lagen: hoge pui (Bar Restaurant SIDE: groen-wit bord, rode neonletters, raam en deur met pilasters) en op de eerste
//    verdieping twee ramen met gebrandschilderd bovenlicht; geprofileerde kroonlijst. Commons 'Gelkingestraat 14-16.jpg'
//    (2014-03-02, bewolkt, CC BY-SA 3.0 nl), frontaal. Kleur: vak 230,900,230,250 --bewolkt --wb 745,850,20,330 → #bdb2aa
//    (wb op wit kozijn in de schaduw: geschat). ──
const g14 = gevel('0014100010941763', [113.9, 181.5], [115.8, 186.3]);
huis(k, {
  knoop: 'g14-voor', W: g14.breedte, mat: 'pleister', col: 'bdb2aa', eave: 8.5, puiH: 4.6, winCol: 'cfd0cc', glass: '262b2f',
  rows: [
    { y0: 5.4, y1: 7.85, cols: [2.3, 4.2], w: 1.15, rows: 2, paneO: { colour: 'cfd0cc', top: { cols: 2, rows: 1 }, transom: 7.0 } },
  ],
  cornice: { y: 8.5, col: 'cfcabd', big: 1.2 },
  roof: { y0: 8.7, y1: 10.2, diep: 7, col: '4d4a48', uit: 0.15 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 0, 0.02, c.R, 0.4, WALL + 0.03, 'a8a29a');
    for (const x of [0.12, c.W - 0.12]) k.block(c.s(x) - 0.12, 0.4, 0, c.s(x) + 0.12, 4.6, WALL + 0.08, 'cfcabd'); // pilasters
    k.pane(c.s(1.95), 0.9, 3.4, 1.9, { z: WALL - 0.04, colour: 'cfcabd', glass: '23272a', cols: 1, rows: 1, frame: 0.08 }); // etalage
    k.pane(c.s(4.15), 0.4, 3.3, 0.95, { z: WALL - 0.02, colour: 'c9c1ae', glass: 'a19577', cols: 1, rows: 1, frame: 0.1, panel: 2.0, panelColour: 'c9c1ae' }); // deur
    merkBord(k, 'Bar Restaurant', { x: c.s(1.9), y: 3.55, z: WALL + 0.04, w: 2.4, h: 0.5, tekst: 'Bar Restaurant', bord: true, bg: 'e8e8e2', fg: '1f4a33', font: 'playfair', bordDiepte: 0.07, pad: 0.05 });
    merkBord(k, 'SIDE', { x: c.s(4.0), y: 3.55, z: WALL + 0.04, w: 1.2, h: 0.5, tekst: 'SIDE', bord: true, bg: 'e8e8e2', fg: 'b0282e', font: 'alfaslab', bordDiepte: 0.07, pad: 0.04 });
    k.mat('natuursteen').block(c.L - 0.02, 4.55, 0.02, c.R + 0.02, 4.75, WALL + 0.1, 'cfcabd'); // lijst boven de pui
  },
});

// ── Gelkingestraat 16 (BAG 0014100010927714, 5,2 m, BAG h 8,89; gemeentelijk monument, 1700): lichtgrijs gestuct, twee
//    hoge ramen met roestoranje kozijn op de verdieping, zwarte fries met rode neonletters CAFE DE BARRAGE en een glazen
//    pui met oranje kozijnen. Zelfde foto als 14. Kleur: vak 1405,1100,70,280 --bewolkt --wb 745,850,20,330 → #b6b2b0
//    (geschat); kozijnkleur geschat (vak te smal). ──
const g16 = gevel('0014100010927714', [115.8, 186.3], [117.7, 191.1]);
huis(k, {
  knoop: 'g16-voor', W: g16.breedte, mat: 'pleister', col: 'b6b2b0', eave: 7.6, puiH: 4.3, winCol: 'b0552d', glass: '262b2f',
  rows: [
    { y0: 4.8, y1: 7.0, cols: [1.1, 3.35], w: 1.1, rows: 3, paneO: { colour: 'b0552d', cols: 1 } },
  ],
  cornice: { y: 7.6, col: 'c7c3bd', big: 1.0 },
  roof: { y0: 7.8, y1: 9.0, diep: 7, col: '4d4a48', uit: 0.15 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L, 3.55, 0.02, c.R, 4.4, WALL + 0.05, '1d1d20'); // zwarte fries
    k.mat('natuursteen').block(c.L, 0, 0.02, c.R, 0.45, WALL + 0.04, 'a39f9a');
    k.pane(c.s(2.45), 0.45, 3.5, 4.6, { z: WALL - 0.04, colour: 'b0552d', glass: '22282b', cols: 4, rows: 1, frame: 0.09, panel: 0.4, panelColour: 'b0552d' });
    luifel(c.L + 0.2, c.R - 0.2, 3.5, 3.4, 0.5, 'd8d6d0', 0.1);
    merkBord(k, 'CAFE DE BARRAGE', { x: c.s(2.55), y: 3.75, z: WALL + 0.05, w: 4.0, h: 0.5, tekst: 'CAFE DE BARRAGE', bord: false, fg: 'd02a31', font: 'alfaslab' });
  },
});

// ── Gelkingestraat 18 (BAG 0014100010941764, 7,2 m, BAG h 13,1; gemeentelijk monument, 1650, Art Nouveau-bovengevel; nu
//    Imono): oranje-rode baksteen, drie lagen: rechts een witte houten erker voor de eerste verdieping, links een hoog
//    trapgevelstuk met uitkragend luikvenster; roodbruine kozijnen met witte lijsten, zwarte pui met donker zonnescherm.
//    Commons 'Gelkingestraat 18-18c.jpg' (2017-03-22 17:49, CC BY-SA 4.0, zon; ProPhoto → sRGB), frontaal (174 px/m).
//    Kleur: vak 320,1100,70,700 --zon --wit 720,755,600,25 (witte kroonlijst in dezelfde zon) → #ad655d; kozijn
//    (vak 412,1010,12,300) → #8a4e5b gemengd met glas: kozijnkleur geschat. ──
const g18 = gevel('0014100010941764', [117.8, 191.4], [120.4, 198.1]);
{
  const KZ = '7b3d40', WTH = 'e8e4d8';
  huis(k, {
    knoop: 'g18-voor', W: g18.breedte, mat: 'baksteen', col: 'ad655d', eave: 10.7, puiH: 3.5, winCol: KZ, glass: '1f282c',
    rows: [
      // tweede verdieping: twee brede ramen, smalle ramen en de dubbele deur-achtige middenpartij
      { y0: 7.55, y1: 9.65, cols: [1.05, 2.9], w: 0.95, rows: 3, paneO: { colour: KZ, cols: 1 } },
      { y0: 7.55, y1: 9.65, cols: [4.55, 6.75], w: 0.3, rows: 4, sill: false, paneO: { colour: KZ, cols: 1 } },
      { y0: 7.0, y1: 9.65, cols: [5.65], w: 0.95, rows: 5, sill: false, paneO: { colour: KZ, cols: 2 } },
      // eerste verdieping: twee ramen met gebrandschilderd bovenlicht
      { y0: 4.1, y1: 6.45, cols: [1.05, 2.9], w: 0.95, rows: 3, paneO: { colour: KZ, cols: 2, transom: 5.8, top: { cols: 2, rows: 1 } } },
    ],
    top: { kind: 'trap', x0: 0, x1: 3.1, top: 13.4, neck: 1.2, steps: 2, col: 'ad655d' },
    roof: { y0: 11.0, y1: 11.9, diep: 7, col: '4d4a48', uit: 0.3 },
    extra: (c) => {
      const { s } = c;
      // brede witte kroonlijst op het rechterdeel + witte band/lijsten tussen de lagen
      k.mat('pleister').block(s(3.1), 10.35, 0.02, c.R + 0.05, 10.9, WALL + 0.3, WTH);
      for (const y of [3.55, 6.65, 9.85]) k.block(c.L - 0.02, y, 0.02, c.R + 0.02, y + 0.12, WALL + 0.05, 'd2b98f');
      // erker (rechts, eerste verdieping): wit houtwerk
      const bx0 = s(3.85), bx1 = c.R - 0.15, U = 0.6;
      k.mat('schrijnwerk').block(bx0, 3.55, 0.02, bx1, 4.0, WALL + U, WTH); // onderkant
      k.block(bx0, 4.0, WALL + U - 0.08, bx1, 4.12, WALL + U, WTH);
      k.pane((bx0 + bx1) / 2, 4.15, 6.4, bx1 - bx0 - 0.3, { z: WALL + U - 0.06, colour: KZ, glass: '1f282c', cols: 2, rows: 2, frame: 0.1, depth: 0.1, transom: 5.5, top: { cols: 4, rows: 1 } });
      for (const sg of [bx0, bx1 - 0.1]) k.block(sg, 4.0, 0, sg + 0.1, 6.5, WALL + U, WTH);
      k.block(bx0, 6.4, 0.02, bx1, 6.7, WALL + U + 0.06, WTH);
      // gevelstuk links: luikvenster uitkragend
      k.block(s(0.6), 11.2, WALL, s(1.7), 12.3, WALL + 0.4, WTH);
      k.pane(s(1.15), 11.35, 12.15, 0.8, { z: WALL + 0.41, colour: 'cfc6b0', glass: '1f282c', cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
      // begane grond: zwarte pui, donker zonnescherm met naam
      k.mat('schrijnwerk').block(c.L, 0, 0.02, c.R, 3.5, WALL - 0.02, '17181b');
      k.pane(s(2.6), 0.4, 3.0, 4.6, { z: WALL - 0.04, colour: '17181b', glass: '2a2418', cols: 3, rows: 1, frame: 0.06 });
      luifel(c.L - 0.05, c.R + 0.05, 3.55, 3.1, 0.9, '1a1d24', 0.38);
      merkBord(k, 'imono', { x: s(3.6), y: 3.05, z: WALL + 0.92, w: 1.5, h: 0.2, tekst: 'imono', bord: false, fg: 'e8e4d8', font: 'archivo' });
    },
  });
}

const delen = [
  { knoop: 'g3a-voor', bag: '0014100010960216', gevel: g3a },
  { knoop: 'g9-voor', bag: '0014100010909221', gevel: g9 },
  { knoop: 'g13-voor', bag: '0014100010934693', gevel: g13 },
  { knoop: 'g14-voor', bag: '0014100010941763', gevel: g14 },
  { knoop: 'g16-voor', bag: '0014100010927714', gevel: g16 },
  { knoop: 'g18-voor', bag: '0014100010941764', gevel: g18 },
];
save('gelkingestraat-2', k, delen, { bron: 'docs/panden/gelkingestraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
