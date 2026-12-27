// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Stationsstraat, plak 2. Oostwand (even, gevels kijken naar het westen; links = noord): 10, 8, 6. Westwand (oneven, gevels kijken naar het oosten; links = zuid): 7, 5.
// Bakken: node scripts/bake/stationsstraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/stationsstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

/** Horizontale banden (speklagen) over de gevel, onderbroken waar gaten/zuilen zitten: gaten = [[x0, x1, y0, y1]] (model-x vanaf links). */
const speklagen = (c, y0, y1, pitch, th, col, gaten = [], { z = WALL + 0.025 } = {}) => {
  k.mat('natuursteen');
  for (let y = y0; y + th <= y1 + 1e-6; y += pitch) {
    let seg = [[0.012, c.W - 0.012]];
    for (const [a, b, ya, yb] of gaten) {
      if (y + th <= ya || y >= yb) continue;
      seg = seg.flatMap(([s0, s1]) => (b <= s0 || a >= s1 ? [[s0, s1]] : [...(a > s0 ? [[s0, a]] : []), ...(b < s1 ? [[b, s1]] : [])]));
    }
    for (const [s0, s1] of seg) if (s1 - s0 > 0.05) k.block(c.L + s0, y, 0, c.L + s1, y + th, z, col);
  }
};
/** Zuil (gedraaid): voet y0, kapiteel y1, straal r. */
const zuil = (x, y0, y1, r, col, z = WALL + 0.12) => {
  k.mat('pleister');
  k.turned(x, y0, z, [[0, r * 1.35], [0.12, r * 1.15], [0.22, r], [y1 - y0 - 0.3, r], [y1 - y0 - 0.14, r * 1.2], [y1 - y0 - 0.06, r * 1.5], [y1 - y0, r * 1.55]], col, { n: 10 });
};
const trap = (x0, x1, n, col, { h = 0.18, d = 0.3 } = {}) => {
  k.mat('natuursteen');
  for (let i = 0; i < n; i++) k.block(x0 - i * 0.04, 0, 0, x1 + i * 0.04, h * (n - i), WALL + d * (i + 1) - 0.1, col);
};

// ── Stationsstraat 6 (BAG 0014100010906577, 6,96 m, BAG h 11,77; 1884, rijksmonument 486377, W. van der Heide): drie traveeën, roodbruine baksteen met lichte speklagen, twee tiers halfzuilen (Toscaans/Ionisch)
//    die de middenas flankeren, rondboogramen, portiek links met trap, souterrain met hardstenen plint, kroonlijst met gebosseerde velden op consoles, afgeknot schilddak met leien en kajuit met tympaan.
//    Kleur gemeten: Commons '20100702 Stationsstraat 6 Groningen NL.jpg' (2010-07-02, Wutsje, CC BY-SA 3.0, zonfoto, frontaal, 1280×2327), --zon zonder wb: baksteen vak 1085,1243,60,30 → #3b3431
//    (met wit-anker op zuil 440,1500,50,90: #3f3734); speklaag vak 1085,1283,60,8 → #978a7f; kroonlijst/fries vak 250,860,180,24 → #8d836d; zuilen/witte omlijsting vak 440,1100,40,120 → #d7dcd9;
//    leien dak vak 330,660,60,50 → #2b323b; plint vak 280,2110,100,20 → #585750. Frontaal gezien (148,3 px/m: 1032 px = 6,96 m); alle maten uit de foto, de kajuit-zijwangen vereenvoudigd. ──
const g6 = gevel('0014100010906577', [-247.6, 568.8], [-249.1, 575.6]);
{
  const BR = '3b3431', BAND = '978a7f', CREAM = '8d836d', WIT = 'd7dcd9', LEI = '2b323b', PLINT = '585750';
  const Y = (py) => (2135 - py) / 148.3;
  const xs = { a: 1.21, b: 3.45, c: 5.72 };
  const c = huis(k, {
    knoop: 'ss6-voor', W: g6.breedte, mat: 'baksteen', col: BR, eave: Y(915), winCol: WIT, glass: '1f2328',
    rows: [
      { y0: 0.3, y1: 0.8, cols: [xs.b], w: 1.25, sill: false, rows: 1, paneO: { colour: WIT } },
      { y0: Y(1895), y1: Y(1530), cols: [xs.b, xs.c], w: 1.2, arch: 0.6, rows: 3, paneO: { colour: WIT, arched: 0.6, cols: 2 } },
      { y0: Y(1315), y1: Y(980), cols: [xs.a, xs.b, xs.c], w: 1.18, arch: 0.6, rows: 3, paneO: { colour: WIT, arched: 0.6, cols: 2 } },
      { y0: 1.15, y1: Y(1540), cols: [xs.a], w: 1.18, arch: 0.6, sill: false, rows: 1, paneO: { colour: 'e9e4cf', glass: '1c1a17', arched: 0.6, cols: 1 } },
    ],
    roof: { y0: Y(770), y1: 11.55, diep: 6, col: LEI, uit: 0.35 },
    extra: (c) => {
      const L = c.L, W = c.W;
      // plint rond het souterrainraam, steen
      k.mat('natuursteen');
      k.block(L - 0.012, 0, 0, c.s(xs.b - 0.65), 1.0, WALL + 0.06, PLINT); k.block(c.s(xs.b + 0.65), 0, 0, L + W + 0.012, 1.0, WALL + 0.06, PLINT);
      k.block(c.s(xs.b - 0.65), 0.8, 0, c.s(xs.b + 0.65), 1.0, WALL + 0.06, PLINT); k.block(c.s(xs.b - 0.65), 0, 0, c.s(xs.b + 0.65), 0.3, WALL + 0.06, PLINT);
      k.block(L - 0.012, 1.0, 0, L + W + 0.012, 1.1, WALL + 0.09, PLINT);
      // speklagen (lichte banden) tussen de ramen
      const gaten = [[xs.a - 0.6, xs.a + 0.6, 1.1, 4.1], [xs.b - 0.62, xs.b + 0.62, 1.55, 4.1], [xs.c - 0.62, xs.c + 0.62, 1.55, 4.1],
        [xs.a - 0.6, xs.a + 0.6, 5.5, 7.8], [xs.b - 0.6, xs.b + 0.6, 5.5, 7.8], [xs.c - 0.6, xs.c + 0.6, 5.5, 7.8],
        [2.29 - 0.22, 2.29 + 0.22, 1.0, 8.3], [4.58 - 0.22, 4.58 + 0.22, 1.0, 8.3]];
      speklagen(c, 1.3, 4.45, 0.36, 0.14, BAND, gaten, { z: WALL + 0.04 }); speklagen(c, 5.7, 8.1, 0.36, 0.14, BAND, gaten, { z: WALL + 0.04 });
      // fries tussen begane grond en verdieping, vensterbanklijst
      k.mat('pleister');
      k.block(L - 0.06, 4.62, 0, L + W + 0.06, 5.14, WALL + 0.07, CREAM);
      k.block(L - 0.1, 4.45, 0, L + W + 0.1, 4.62, WALL + 0.14, 'a89a62'); // gouden lijst
      k.block(L - 0.08, 5.36, 0, L + W + 0.08, 5.52, WALL + 0.1, WIT);
      for (const x of [xs.a, xs.b, xs.c]) k.block(c.s(x) - 0.3, 5.14, WALL, c.s(x) + 0.3, 5.34, WALL + 0.06, '1c1b1a'); // klein raam onder de bank
      // zuilen in twee tiers
      for (const x of [2.29, 4.58]) { zuil(c.s(x), 1.0, 4.5, 0.2, WIT); zuil(c.s(x), 5.5, 8.3, 0.2, WIT); }
      // kroonlijst: fries met gebosseerde velden en consoles, bakgoot
      k.block(L - 0.08, 8.25, 0, L + W + 0.08, 9.1, WALL + 0.12, CREAM);
      for (let x = 0.25; x < W; x += 0.9) k.block(c.s(x), 8.35, WALL + 0.1, c.s(x) + 0.28, 9.0, WALL + 0.24, WIT);
      k.ledge(L - 0.12, L + W + 0.12, 9.1, [[0.1, 0.12], [0.26, 0.3], [0.4, 0.55]].map(([h, d]) => [h, d + WALL]), 'a89a62', { ends: true });
      // portiek links: nis met trap van 5 treden
      trap(c.s(xs.a) - 0.6, c.s(xs.a) + 0.6, 5, 'a79f90', { h: 0.2, d: 0.28 });
      // kajuit: voorvlak met twee boogramen, tympaan
      k.mat('pleister');
      const kx0 = c.s(2.1), kx1 = c.s(5.07);
      k.block(kx0, 9.2, -1.3, kx1, 12.0, WALL - 0.36, WIT);
      for (const x of [3.0, 4.0]) { k.mat('glas').add([[c.s(x) - 0.4, 9.7, WALL - 0.355], [c.s(x) + 0.4, 9.7, WALL - 0.355], [c.s(x) + 0.4, 11.0, WALL - 0.355], [c.s(x) - 0.4, 11.0, WALL - 0.355]], [[0, 1, 2, 3]], '3a4552'); k.pane(c.s(x), 9.7, 11.0, 0.85, { z: WALL - 0.35, colour: WIT, glass: '3a4552', arched: 0.45, cols: 1, rows: 3, frame: 0.05, depth: 0.06 }); }
      k.mat('pleister');
      k.block(kx0 - 0.15, 9.2, -1.3, kx0, 12.0, WALL - 0.3, WIT); k.block(kx1, 9.2, -1.3, kx1 + 0.15, 12.0, WALL - 0.3, WIT);
      k.block(kx0 - 0.2, 12.0, -1.3, kx1 + 0.2, 12.2, WALL - 0.25, 'a89a62');
      k.add([[kx0 - 0.1, 12.2, WALL - 0.4], [kx1 + 0.1, 12.2, WALL - 0.4], [(kx0 + kx1) / 2, 12.9, WALL - 0.4]], [[0, 1, 2]], WIT);
      k.mat('dak').block(kx0 - 0.15, 12.2, -1.3, kx1 + 0.15, 12.26, WALL - 0.3, LEI);
    },
  });
}

// ── Stationsstraat 8 (BAG 0014100010941710, 5,93 m, BAG h 10,38; 1884): wit gestuct, drie lagen met de topgevel; links twee boogramen (begane grond) en twee rechthoekige ramen met stucomlijsting, rechts een hoekige
//    erker/loggia met balkon op stuc en ijzeren hek, pilaster rechts; trapsgewijs topgevel met klein boograampje, tuiten van pannen rechts.
//    Kleur: wit stuc in de schaduw van de buurpanden op Mapillary 486650305890554 (2018-09-04): wand vak 1275,500,50,70 → #92a1a1 (blauwig, geen wit anker in dezelfde schaduw) → GESCHAT als wit stuc #e4e1d7;
//    kozijnen donker (#2c3034, geschat), tegenpanelen blauwgrijs #3b4a5e (geschat), dakpan #6b665f (geschat). Gezien schuin vanaf noord (Mapillary 2018, 2025); maten geschat. ──
const g8 = gevel('0014100010941710', [-249.3, 576.7], [-249.9, 582.6]);
{
  const WIT = 'e4e1d7', KOZ = '2c3034', PAN = '3b4a5e', PAN2 = '6b665f';
  const W = g8.breedte;
  huis(k, {
    knoop: 'ss8-voor', W, mat: 'pleister', col: WIT, eave: 7.7, winCol: KOZ, glass: '1b2126', sillCol: WIT,
    top: { kind: 'trap', top: 10.4, neck: 1.0, steps: 3, col: WIT, x0: 0, x1: W },
    rows: [
      { y0: 0.95, y1: 3.2, cols: [1.0, 2.35], w: 0.72, arch: 0.4, rows: 3, paneO: { colour: KOZ, arched: 0.4, cols: 1 } },
      { y0: 4.1, y1: 6.3, cols: [1.0, 2.35], w: 0.78, rows: 3, paneO: { colour: KOZ, cols: 1 } },
      { y0: 4.55, y1: 6.5, cols: [4.35], w: 1.5, rows: 1, sill: false, paneO: { colour: KOZ, glass: '121518', cols: 2 } },
      { y0: 1.1, y1: 3.4, cols: [4.3], w: 1.35, rows: 1, sill: false, paneO: { colour: WIT, glass: 'cfcbc0', cols: 1 } },
      { y0: 9.1, y1: 9.9, cols: [1.35], w: 0.34, arch: 0.17, sill: false, rows: 2, paneO: { colour: KOZ, arched: 0.17 } },
    ],
    roof: { y0: 7.7, y1: 10.0, diep: 6, col: PAN2, uit: 0.3 },
    extra: (c) => {
      k.mat('pleister');
      // lijsten: plint-lijst, cordonlijst op 3,6 en 7,6, bakgoot
      k.block(c.L - 0.03, 3.55, 0, c.R + 0.03, 3.8, WALL + 0.07, WIT); k.block(c.L - 0.05, 7.45, 0, c.R + 0.05, 7.8, WALL + 0.16, WIT);
      k.block(c.L - 0.03, 0.82, 0, c.R + 0.03, 0.95, WALL + 0.05, WIT);
      // pilaster rechts, balkon op de verdieping met ijzeren hek
      k.block(c.s(5.25), 0, 0, c.R + 0.04, 4.1, WALL + 0.3, WIT);
      k.block(c.s(3.35), 3.85, 0, c.R + 0.04, 4.15, WALL + 0.9, WIT);
      k.mat('ijzer');
      for (let x = 3.45; x < 5.0; x += 0.14) k.block(c.s(x), 4.15, WALL + 0.82, c.s(x) + 0.025, 4.95, WALL + 0.85, '1c1c1e');
      k.block(c.s(3.4), 4.9, WALL + 0.82, c.s(5.0), 4.95, WALL + 0.86, '1c1c1e');
      // donkere inlegpanelen tussen de verdiepingen
      k.mat('pleister');
      for (const [x, y] of [[1.0, 6.65], [2.35, 3.88]]) k.block(c.s(x) - 0.42, y, WALL, c.s(x) + 0.42, y + 0.28, WALL + 0.03, PAN);
      // gebogen boven-/steenlijsten op de benedenramen
      k.mat('pleister'); for (const x of [1.0, 2.35]) k.block(c.s(x) - 0.5, 3.35, WALL, c.s(x) + 0.5, 3.45, WALL + 0.06, WIT);
      // stoep/hek
      k.mat('natuursteen').block(c.s(3.2), 0, 0, c.s(5.5), 0.25, WALL + 0.5, '6b6a68');
    },
  });
}

// ── Stationsstraat 10 (BAG 0014100010934660, 5,98 m, BAG h 13,56; 1989, tandartspraktijk): naoorlogs kantoorpand van vier lagen, rode baksteen in lang formaat met witte kozijnen, bovenlicht-horizontaal;
//    begane grond met winkelbeglazing, rechts een pijler van grijze steenstrips en de diepe entree.
//    Kleur gemeten: Mapillary 486650305890554 (2018-09-04, zon), baksteen vak 1650,410,150,50 --zon (zonder wb; geen neutraal vak in beeld) → #3a3433 (in de spelzon #4d403a); witte kozijnen #dcdad2 (geschat);
//    steenstrip-pijler #55565a (geschat, schaduw). Maten geschat (schuin gezien, 2018; 2025). ──
const g10 = gevel('0014100010934660', [-250.5, 583.5], [-251.5, 589.4]);
{
  const BR = '3a3433', WIT = 'dcdad2';
  huis(k, {
    knoop: 'ss10-voor', W: g10.breedte, mat: 'baksteen', col: BR, eave: 13.3, winCol: WIT, glass: '3a4658',
    rows: [
      { y0: 4.5, y1: 6.7, cols: [0.85], w: 0.85, rows: 3, paneO: { colour: WIT } },
      { y0: 4.5, y1: 6.7, cols: [2.55, 4.6], w: 1.55, rows: 3, paneO: { colour: WIT, cols: 2 } },
      { y0: 7.8, y1: 10.0, cols: [0.85], w: 0.85, rows: 3, paneO: { colour: WIT } },
      { y0: 7.8, y1: 10.0, cols: [2.55, 4.6], w: 1.55, rows: 3, paneO: { colour: WIT, cols: 2 } },
      { y0: 11.1, y1: 13.0, cols: [0.85], w: 0.85, rows: 3, paneO: { colour: WIT } },
      { y0: 11.1, y1: 13.0, cols: [2.55, 4.6], w: 1.55, rows: 3, paneO: { colour: WIT, cols: 2 } },
    ],
    puiH: 3.6,
    pui: (c) => {
      k.mat('steenplaat').block(c.s(4.05), 0, 0, c.R - 0.01, 3.6, WALL + 0.06, '55565a'); // pijler grijze steenstrips + entree
      k.mat('schrijnwerk');
      for (const x of [0.2, 1.55, 2.9]) k.block(c.s(x) - 0.03, 0.35, WALL, c.s(x) + 0.03, 3.5, WALL + 0.06, WIT);
      k.block(c.s(0.2), 0.35, WALL, c.s(4.0), 0.43, WALL + 0.06, WIT); k.block(c.s(0.2), 3.4, WALL, c.s(4.0), 3.5, WALL + 0.06, WIT);
      k.mat('glas').add([[c.s(0.23), 0.43, WALL], [c.s(3.97), 0.43, WALL], [c.s(3.97), 3.4, WALL], [c.s(0.23), 3.4, WALL]], [[0, 1, 2, 3]], '3a4658');
    },
    extra: (c) => {
      k.mat('natuursteen').block(c.L - 0.02, 3.6, 0, c.R + 0.02, 3.9, WALL + 0.06, '8d8d8a'); // lateien/betonband boven de winkelpui
      k.block(c.L - 0.02, 13.3, 0, c.R + 0.02, 13.6, WALL + 0.08, '8d8d8a');
    },
  });
}

// ── Stationsstraat 7 (BAG 0014100010939089, 11,89 m, BAG h 16,5; 1882, rijksmonument 486348, hotel van W. van der Heide): vijf traveeën roodbruine baksteen met gepleisterde, geel geschilderde begane grond (bosseringen),
//    verdiepte middenportiek met trap en tongewelf, balkons op consoles op beide verdiepingen in de middentravee, gecanneleerde pilasters, brede lijsten als borstwering, kroonlijst met consoles, hoog leien dak met forse kajuit.
//    Kleur gemeten: Mapillary 523962745433123 (2018-09-04, zon, schuin; zonbeschenen zijgevel), gele begane grond vak 10,520,50,150 --zon (zonder wb) → #fae89e (geen LET OP; in de spelzon #dfd2a3).
//    Baksteen en leien niet te meten (alleen rand van het pand in beeld): GESCHAT #4a3730 en #2f353c. Maten (traveeën, hoogtes) uit het RCE-omschrijving en de schuine foto's: geschat. ──
const g7 = gevel('0014100010939089', [-265.2, 581.1], [-263.1, 569.4]);
{
  const BR = '4a3730', GEEL = 'fae89e', WIT = 'e9e5d6', LEI = '2f353c';
  const W = g7.breedte, xs = [1.2, 3.6, 5.95, 8.3, 10.7];
  const rows = [
    { y0: 1.3, y1: 3.8, cols: [xs[0], xs[1], xs[3], xs[4]], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 5.4, y1: 8.0, cols: xs, w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 9.6, y1: 12.1, cols: xs, w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ];
  const portiek = [[5.95 - 1.1, 0.0], [5.95 + 1.1, 0.0], [5.95 + 1.1, 3.2], ...k.roundTop(5.95, 3.2, 2.2, { rise: 1.1, n: 10 }).reverse()];
  huis(k, {
    knoop: 'ss7-voor', W, mat: 'baksteen', col: BR, eave: 13.1, winCol: WIT, glass: '1f262c',
    rows,
    roof: { y0: 13.5, y1: 16.2, diep: 8, col: LEI, uit: 0.4 },
    extra: (c) => {
      const L = c.L;
      // begane grond: gele pleisterlaag voor de baksteen, met dezelfde gaten + portiek
      const holes = rows[0].cols.map((x) => rect(c.s(x) - 0.65, 1.3, c.s(x) + 0.65, 3.8)).concat([portiek.map(([x, y]) => [c.s(x), y])]);
      k.mat('pleister').slab(rect(L + 0.012, 0, L + W - 0.012, 4.6), WALL, WALL + 0.07, GEEL, { holes });
      for (let y = 0.5; y < 4.5; y += 0.5) k.block(L - 0.012, y, WALL + 0.07, L + W + 0.012, y + 0.03, WALL + 0.085, 'd9c985'); // bosseringsvoegen
      // portiek: trap en donker achterveld
      k.mat('natuursteen');
      for (let i = 0; i < 3; i++) k.block(c.s(5.95) - 1.05 - i * 0.05, 0, 0, c.s(5.95) + 1.05 + i * 0.05, 0.18 * (3 - i), WALL + 0.35 + 0.3 * i, '8d8d8a');
      k.mat('schrijnwerk').block(c.s(5.95) - 0.8, 0.5, WALL - 0.45, c.s(5.95) + 0.8, 3.2, WALL - 0.4, '2a2018');
      // brede lijsten als borstwering (1e en 2e verdieping) en kroonlijst
      k.mat('pleister');
      for (const y of [4.6, 8.55]) { k.block(L - 0.05, y, 0, L + W + 0.05, y + 0.45, WALL + 0.12, GEEL); k.block(L - 0.08, y + 0.45, 0, L + W + 0.08, y + 0.55, WALL + 0.2, WIT); }
      k.block(L - 0.1, 12.5, 0, L + W + 0.1, 13.2, WALL + 0.16, GEEL);
      for (let x = 0.3; x < W; x += 0.8) k.block(c.s(x), 12.55, WALL + 0.14, c.s(x) + 0.25, 13.1, WALL + 0.28, WIT);
      k.ledge(L - 0.15, L + W + 0.15, 13.2, [[0.1, 0.12], [0.26, 0.3], [0.4, 0.55]].map(([h, d]) => [h, d + WALL]), GEEL, { ends: true });
      // pilasters (gecanneleerd) beide zijden van de middentravee en aan de hoeken
      for (const x of [4.7, 7.2]) { k.block(c.s(x) - 0.22, 4.6, 0, c.s(x) + 0.22, 12.5, WALL + 0.14, GEEL); for (let i = -1; i <= 1; i++) k.block(c.s(x) + i * 0.1 - 0.015, 4.8, WALL + 0.14, c.s(x) + i * 0.1 + 0.015, 12.3, WALL + 0.16, 'd9c985'); }
      for (const x of [0.15, W - 0.15]) k.block(c.s(x) - 0.138, 4.6, 0, c.s(x) + 0.138, 12.5, WALL + 0.1, GEEL);
      // balkons op consoles (middentravee)
      for (const y of [5.0, 8.95]) {
        k.mat('pleister').block(c.s(5.95) - 1.15, y - 0.2, 0, c.s(5.95) + 1.15, y, WALL + 0.85, WIT);
        for (let x = -1.05; x <= 1.05; x += 0.15) k.turned(c.s(5.95) + x, y, WALL + 0.78, [[0, 0.03], [0.15, 0.04], [0.45, 0.03], [0.75, 0.04]], WIT, { n: 5 });
        k.block(c.s(5.95) - 1.15, y + 0.72, WALL + 0.74, c.s(5.95) + 1.15, y + 0.8, WALL + 0.84, WIT);
        for (const sx of [-0.95, 0.95]) k.block(c.s(5.95) + sx - 0.1, y - 0.55, 0, c.s(5.95) + sx + 0.1, y - 0.2, WALL + 0.45, WIT);
      }
      // kajuit midden: voorvlak met twee ramen, tympaan
      const kx0 = c.s(4.1), kx1 = c.s(7.8);
      k.mat('pleister').slab(rect(kx0, 13.2, kx1, 16.0), WALL - 0.6, WALL - 0.45, GEEL, { holes: [rect(c.s(5.0) - 0.45, 13.8, c.s(5.0) + 0.45, 15.6), rect(c.s(6.9) - 0.45, 13.8, c.s(6.9) + 0.45, 15.6)] });
      for (const x of [5.0, 6.9]) k.pane(c.s(x), 13.8, 15.6, 0.9, { z: WALL - 0.55, colour: WIT, glass: '2a323a', cols: 1, rows: 4, frame: 0.05, depth: 0.06 });
      k.block(kx0 - 0.25, 13.2, -1.4, kx0, 16.0, WALL - 0.45, GEEL); k.block(kx1, 13.2, -1.4, kx1 + 0.25, 16.0, WALL - 0.45, GEEL);
      k.block(kx0 - 0.3, 16.0, -1.4, kx1 + 0.3, 16.25, WALL - 0.4, WIT);
      k.add([[kx0 - 0.2, 16.25, WALL - 0.45], [kx1 + 0.2, 16.25, WALL - 0.45], [(kx0 + kx1) / 2, 17.0, WALL - 0.45]], [[0, 1, 2]], WIT);
    },
  });
}

// ── Stationsstraat 5 (BAG 0014100010920570, 5,89 m, BAG h 10,95; 1880): rode baksteen met witte lijsten en omlijstingen, begane grond met winkelraam en recht daarnaast het portaal, verdieping met twee hoge ramen
//    en witte kroonlijst op consoles, leien mansarde met dakkapel.
//    Kleur gemeten: Mapillary 214543896871486 (2018-09-04, zon, schuin; zonbeschenen muur), baksteen vak 110,260,30,150 → #9e9185 (vak 235,380,35,100: #a89e8f; beide --zon, zonder wb): bleke baksteen in volle zon.
//    Witte lijsten #dcdad2 (geschat: smalle kozijnen, geen meetbaar vak ≥ 8 px). Alleen de linkerhelft (2 traveeën) van het pand is gezien; het pand grenst rechts aan nr. 3 (niet in de plak). ──
const g5 = gevel('0014100010920570', [-263.1, 568.9], [-262.1, 563.1]);
{
  const BR = '9e9185', WIT = 'dcdad2', LEI = '3a4048';
  huis(k, {
    knoop: 'ss5-voor', W: g5.breedte, mat: 'baksteen', col: BR, eave: 7.9, winCol: WIT, glass: '27303a',
    rows: [
      { y0: 0.9, y1: 3.4, cols: [1.45], w: 1.5, rows: 2, paneO: { colour: WIT, glass: 'd6dad8', cols: 1 } },
      { y0: 0.4, y1: 3.2, cols: [4.35], w: 1.0, rows: 1, sill: false, arch: 0, paneO: { colour: WIT, glass: 'd9d6cc', cols: 1 } },
      { y0: 4.4, y1: 7.0, cols: [1.45, 4.35], w: 1.25, rows: 4, paneO: { colour: WIT, cols: 1 } },
    ],
    roof: { y0: 8.1, y1: 10.8, diep: 6, col: LEI, uit: 0.4 },
    extra: (c) => {
      k.mat('natuursteen').block(c.L - 0.012, 0, 0, c.R + 0.012, 0.8, WALL + 0.05, '6a6b6d'); // plint
      k.mat('pleister');
      k.block(c.L - 0.05, 3.8, 0, c.R + 0.05, 4.0, WALL + 0.1, WIT); // cordonlijst
      k.block(c.L - 0.08, 7.5, 0, c.R + 0.08, 8.2, WALL + 0.22, WIT); // kroonlijst
      for (const x of [0.45, 2.9, 5.45]) k.block(c.s(x) - 0.11, 7.0, 0, c.s(x) + 0.11, 7.5, WALL + 0.12, WIT); // consoles
      for (const x of [1.45, 4.35]) { k.block(c.s(x) - 0.75, 7.0, 0, c.s(x) + 0.75, 7.12, WALL + 0.06, WIT); k.block(c.s(x) - 0.75, 4.25, 0, c.s(x) - 0.65, 7.05, WALL + 0.05, WIT); k.block(c.s(x) + 0.65, 4.25, 0, c.s(x) + 0.75, 7.05, WALL + 0.05, WIT); }
      // dakkapel
      k.mat('pleister').block(c.s(2.9) - 0.7, 8.1, -1.0, c.s(2.9) + 0.7, 9.7, WALL + 0.0, WIT);
      k.pane(c.s(2.9), 8.4, 9.5, 0.7, { z: WALL + 0.01, colour: WIT, glass: '27303a', cols: 1, rows: 3, frame: 0.05, depth: 0.05 });
      k.mat('dak').block(c.s(2.9) - 0.8, 9.7, -1.0, c.s(2.9) + 0.8, 9.85, WALL + 0.1, LEI);
    },
  });
}

const delen = [
  { knoop: 'ss10-voor', bag: '0014100010934660', gevel: g10 },
  { knoop: 'ss8-voor', bag: '0014100010941710', gevel: g8 },
  { knoop: 'ss7-voor', bag: '0014100010939089', gevel: g7 },
  { knoop: 'ss6-voor', bag: '0014100010906577', gevel: g6 },
  { knoop: 'ss5-voor', bag: '0014100010920570', gevel: g5 },
];
save('stationsstraat-2', k, delen, { bron: 'docs/panden/stationsstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
console.log(JSON.stringify(k.stats?.() ?? {}));
