// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Lage der A, plak 3: 24, 23, 22, 19/20, 18, 17, 16 (westwand van de Lage der A, gevels kijken naar het oosten/noordoosten het water in; links = zuid).
// Bakken: node scripts/bake/lage-der-a-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/lage-der-a-3.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane, WALL } from './huisKit.mjs';
import { huis2, puntOmtrek, puntDak, omlijst } from './ldaKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328';

// ── Lage der A 24 (BAG 0014100010942045, 5,32 m, BAG h 5,51; 1850): wit geschilderde puntgevel (kop/hals), twee zwarte schuifraamkozijnen met witte omlijsting beneden, deur rechts, één hoog raam in de punt, ijzeren muurankers, rode oude pannen.
//    Kleur gemeten: Commons '18543 Lage der A 24 Groningen NL.jpg' (2010-09-26, CC BY-SA 3.0 nl, bewolkt), wit vak 490,1220,140,360 → #c6c1ac (geschat: bewolkt, geen wit anker); dakpan vak 340,860,100,200 → #543b29.
//    Frontaal gezien (176 px/m); assen en hoogtes uit de foto (eave 3,7, punt 7,65).
const g24 = gevel('0014100010942045', [-552.2, 132.1], [-556.2, 128.6]);
const WIT24 = 'c6c1ac', DAK = '543b29', ZW = '1c2422';
huis2(k, {
  knoop: 'lda24-voor', W: g24.breedte, mat: 'pleister', col: WIT24, eave: 3.7, winCol: ZW, glass: GLAS, sillCol: '56606a',
  outline: puntOmtrek(3.7, 7.65),
  rows: [
    { y0: 0.75, y1: 2.9, cols: [1.32, 3.08], w: 0.92, rows: 4, paneO: { colour: ZW, cols: 1 } },
    { y0: 3.55, y1: 5.5, cols: [2.68], w: 0.78, rows: 4, paneO: { colour: ZW, cols: 2 } },
  ],
  extra: (c) => {
    for (const [x, y0, y1, w] of [[1.32, 0.75, 2.9, 0.92], [3.08, 0.75, 2.9, 0.88], [2.68, 3.55, 5.5, 0.78]]) omlijst(k, c.s(x), y0, y1, w, WIT24, 0.09);
    omlijst(k, c.s(4.65), 0.1, 2.95, 0.72, WIT24, 0.09);
    k.mat('schrijnwerk').block(c.s(4.65) - 0.3, 0.1, WALL, c.s(4.65) + 0.3, 2.35, WALL + 0.08, ZW); // deur
    k.pane(c.s(4.65), 2.4, 2.95, 0.6, { z: WALL + 0.03, colour: ZW, glass: GLAS, cols: 2, rows: 1, frame: 0.04, depth: 0.04 });
    k.mat('pleister').block(c.s(2.5), 7.45, -0.1, c.s(2.82), 7.95, WALL + 0.12, WIT24); // schoorsteenkop op de punt
    k.mat('ijzer'); for (const [x, y] of [[0.65, 3.9], [2.7, 3.9], [4.45, 3.9]]) k.block(c.s(x) - 0.02, y, WALL, c.s(x) + 0.02, y + 0.55, WALL + 0.05, '1c1c1e'); // muurankers
    puntDak(k, c.L, c.R, 3.7, 7.65, 6.5, DAK);
  },
});

// ── Lage der A 23 (BAG 0014100010918029, 5,33 m, BAG h 10,69; 1910): rode baksteen, twee verdiepingen met hoge ramen, grijze steenbanden, rondboogdeur met bovenlicht rechts, witte kroonlijst, donker leien dak.
//    Kleur gemeten: dezelfde foto als nr. 24 (linkerbuur), baksteen vak 200,560,75,260 → #673922 (bewolkt, geschat).
//    Alleen de rechter ~1,5 m gezien (deur, raam erboven, kroonlijst): de asverdeling links is GESCHAT (twee assen).
const g23 = gevel('0014100010918029', [-547.4, 136.1], [-551.5, 132.7]);
const BR23 = '673922', STEEN = '8e8b85', SLIET = '3d4a52';
huis2(k, {
  knoop: 'lda23-voor', W: g23.breedte, mat: 'baksteen', col: BR23, eave: 7.6, winCol: '2a2e33', glass: GLAS, sillCol: STEEN,
  rows: [
    { y0: 0.9, y1: 2.9, cols: [1.4], w: 1.1, rows: 5, paneO: { colour: '2a2e33', cols: 2 } },
    { y0: 4.0, y1: 6.5, cols: [1.4, 4.4], w: 1.1, rows: 6, paneO: { colour: '2a2e33', cols: 2 } },
  ],
  cornice: { y: 7.6, col: 'c6c1ac', big: 1.1 },
  extra: (c) => {
    omlijst(k, c.s(1.4), 0.9, 2.9, 1.1, 'c6c1ac', 0.1); omlijst(k, c.s(1.4), 4.0, 6.5, 1.1, 'c6c1ac', 0.1); omlijst(k, c.s(4.4), 4.0, 6.5, 1.1, 'c6c1ac', 0.1);
    k.mat('natuursteen'); for (const y of [3.3, 6.75]) k.block(c.L, y, 0, c.R, y + 0.22, WALL + 0.05, STEEN);
    // rondboogdeur rechts met bovenlicht
    k.mat('schrijnwerk').block(c.s(4.4) - 0.5, 0.1, WALL, c.s(4.4) + 0.5, 2.5, WALL + 0.08, '1c1f22');
    k.pane(c.s(4.4), 2.55, 3.2, 0.85, { z: WALL + 0.03, colour: '1c1f22', glass: GLAS, cols: 3, rows: 1, frame: 0.04, depth: 0.04 });
    k.mat('natuursteen').block(c.s(4.4) - 0.65, 0.1, 0, c.s(4.4) - 0.55, 3.3, WALL + 0.05, STEEN); k.block(c.s(4.4) + 0.55, 0.1, 0, c.s(4.4) + 0.65, 3.3, WALL + 0.05, STEEN);
    k.block(c.s(4.4) - 0.65, 3.2, 0, c.s(4.4) + 0.65, 3.3, WALL + 0.05, STEEN);
    k.mat('dak'); k.add([[c.L + 0.05, 7.8, WALL + 0.3], [c.R - 0.05, 7.8, WALL + 0.3], [c.R - 0.05, 10.4, -9], [c.L + 0.05, 10.4, -9], [c.L + 0.05, 7.8, -9], [c.R - 0.05, 7.8, -9]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], '5a5f66');
  },
});

// ── Lage der A 22 (BAG 0014100010934960, 5,19 m, BAG h 10,86; 1910): rode baksteen met graniet (hoekblokken en banden), hoog boogvenster beneden met granieten boog, hoge ramen boven, zwart mansardedak.
//    Kleur GESCHAT: alleen een smalle strook op de zonfoto 'Groningen - Lage der A 21.jpg' (2018, de rechterbuur van nr. 21; vak 1488,1440,50,300 --zon: #70615a, waarschijnlijk met graniet erin) en de bewolkte foto is door een boom bedekt;
//    daarom de baksteen van de buurman nr. 23 aangehouden (#673922). Asverdeling: één breed raam links, deur rechts: geschat.
const g22 = gevel('0014100010934960', [-543.4, 139.4], [-547.4, 136.1]);
huis2(k, {
  knoop: 'lda22-voor', W: g22.breedte, mat: 'baksteen', col: BR23, eave: 6.0, winCol: '2a2e33', glass: GLAS, sillCol: STEEN,
  rows: [
    { y0: 0.6, y1: 3.0, cols: [1.1], w: 1.3, arch: 0.45, rows: 5, paneO: { colour: '2a2e33', cols: 2, arched: 0.45 } },
    { y0: 3.5, y1: 5.5, cols: [1.1, 3.9], w: 1.3, rows: 4, paneO: { colour: '2a2e33', cols: 2 } },
  ],
  cornice: { y: 6.0, col: 'c6c1ac', big: 0.9 },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [3.2, 5.7]) k.block(c.L, y, 0, c.R, y + 0.2, WALL + 0.05, STEEN);
    for (let y = 0.3; y < 3.2; y += 0.7) k.block(c.L, y, 0, c.L + 0.45, y + 0.3, WALL + 0.05, STEEN); // hoekblokken
    k.mat('schrijnwerk').block(c.s(3.9) - 0.5, 0.1, WALL, c.s(3.9) + 0.5, 2.8, WALL + 0.08, '1c1f22');
    k.mat('dak'); k.add([[c.L + 0.05, 6.2, WALL + 0.3], [c.R - 0.05, 6.2, WALL + 0.3], [c.R - 0.05, 10.6, -7], [c.L + 0.05, 10.6, -7], [c.L + 0.05, 6.2, -7], [c.R - 0.05, 6.2, -7]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], '3a3c40');
  },
});

// ── Lage der A 19/20 (BAG 0014100010906985, 9,92 m, BAG h 14,25; BAG-bouwjaar 1800, maar het pand is een vervanger uit de jaren '60): rode baksteen, vier lagen, grijs beschilderde begane grond met grote ramen, witte uitbouwen/balkons; hier GESCHAT op grond van het zichtbare stuk.
//    Kleur gemeten: Commons '18542 Lage der A 18 Groningen NL.jpg' (rechterbuur van nr. 18, bewolkt): baksteen vak 1482,122,226,854 → #5c3525; grijs vak 1465,1450,150,300 → #5c6464.
//    Alleen een strook van ~1,4 m links gezien (benedenverdieping + twee verdiepingen met wit omlijste ramen en een wit balkondoosje): de rest is een regelmatig raster (geschat).
const g19 = gevel('0014100010906985', [-530.0, 153.1], [-536.6, 145.7]);
const BR19 = '5c3525', GRIJS19 = '5c6464', KOZ19 = 'd8d6cd';
huis2(k, {
  knoop: 'lda19-voor', W: g19.breedte, mat: 'baksteen', col: BR19, eave: 13.4, winCol: KOZ19, glass: GLAS, sillCol: KOZ19,
  rows: [
    { y0: 4.5, y1: 6.2, cols: [1.1, 3.4, 5.7, 8.0], w: 1.25, rows: 3, paneO: { colour: KOZ19, cols: 2 } },
    { y0: 7.6, y1: 9.3, cols: [1.1, 3.4, 5.7, 8.0], w: 1.25, rows: 3, paneO: { colour: KOZ19, cols: 2 } },
    { y0: 10.7, y1: 12.4, cols: [1.1, 3.4, 5.7, 8.0], w: 1.25, rows: 3, paneO: { colour: KOZ19, cols: 2 } },
  ],
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.02, 0, 0, c.R + 0.02, 3.9, WALL + 0.08, GRIJS19); // grijze begane grond
    k.mat('schrijnwerk');
    k.pane(c.s(2.5), 0.7, 3.2, 3.0, { z: WALL + 0.1, colour: KOZ19, glass: GLAS, cols: 3, rows: 2, frame: 0.07, depth: 0.07 });
    k.pane(c.s(6.2), 0.7, 3.2, 3.0, { z: WALL + 0.1, colour: KOZ19, glass: GLAS, cols: 3, rows: 2, frame: 0.07, depth: 0.07 });
    k.block(c.s(8.8) - 0.55, 0.1, WALL + 0.08, c.s(8.8) + 0.55, 2.7, WALL + 0.16, '2d3236');
    k.mat('pleister'); for (const y of [4.1, 7.2, 10.3]) k.block(c.L, y, 0, c.R, y + 0.14, WALL + 0.45, 'e4e2da'); // doorlopende witte balkonplaten
    k.mat('natuursteen').block(c.L - 0.02, 13.4, 0, c.R + 0.02, 13.75, WALL + 0.12, 'd8d6cd'); // dakrand
    k.mat('dak').block(c.L + 0.05, 13.6, -8, c.R - 0.05, 13.75, WALL, '55595d'); // plat dak
  },
});

// ── Lage der A 18 (BAG 0014100010920864, 5,11 m, BAG h 5,46; 1850): wit geschilderde puntgevel met hals, twee grote ramen en deur met bovenlicht beneden, één hoog raam met roeden, klein vierkant luikje in de punt, muurankers, grijze dorpels.
//    Kleur gemeten: Commons '18542 Lage der A 18 Groningen NL.jpg' (2010-09-26, CC BY-SA 3.0 nl, bewolkt), wit vak 975,380,230,230 → #b0b2ad (de onderste wandstrook 785,1300,90,300: #b7b9b4, onder de boom). Geschat (bewolkt, geen wit anker). Dakpan: geen schone meting → die van nr. 24 (#543b29), GESCHAT.
const g18 = gevel('0014100010920864', [-526.7, 157.0], [-530.0, 153.1]);
const WIT18 = 'b0b2ad';
huis2(k, {
  knoop: 'lda18-voor', W: g18.breedte, mat: 'pleister', col: WIT18, eave: 4.9, winCol: ZW, glass: GLAS, sillCol: '6e7780',
  outline: puntOmtrek(4.9, 9.0),
  rows: [
    { y0: 0.78, y1: 3.2, cols: [1.04, 2.73], w: 1.0, rows: 4, paneO: { colour: ZW, cols: 1 } },
    { y0: 3.9, y1: 6.2, cols: [2.55], w: 1.0, rows: 6, paneO: { colour: ZW, cols: 2 } },
    { y0: 7.3, y1: 7.6, cols: [2.55], w: 0.3, rows: 1, sill: false, paneO: { colour: ZW, cols: 1 } },
  ],
  extra: (c) => {
    for (const [x, y0, y1, w] of [[1.04, 0.78, 3.2, 1.0], [2.73, 0.78, 3.2, 1.02], [2.55, 3.9, 6.2, 1.0]]) omlijst(k, c.s(x), y0, y1, w, WIT18, 0.08);
    omlijst(k, c.s(4.39), 0.1, 3.2, 0.98, WIT18, 0.08);
    k.mat('schrijnwerk').block(c.s(4.39) - 0.45, 0.1, WALL, c.s(4.39) + 0.45, 2.55, WALL + 0.08, '14191a'); // zwarte deur met panelen
    k.pane(c.s(4.39), 2.6, 3.2, 0.9, { z: WALL + 0.03, colour: ZW, glass: GLAS, cols: 3, rows: 1, frame: 0.04, depth: 0.04 });
    k.mat('ijzer'); for (const [x, y] of [[0.3, 3.2], [1.9, 3.2], [3.2, 3.2], [4.8, 3.2], [0.9, 5.7], [4.2, 5.7]]) k.block(c.s(x) - 0.02, y, WALL, c.s(x) + 0.02, y + 0.5, WALL + 0.05, '1c1c1e'); // muurankers
    k.mat('pleister').block(c.s(2.2), 8.75, -0.1, c.s(2.9), 9.2, WALL + 0.12, WIT18); // schoorsteenkop/top
    puntDak(k, c.L, c.R, 4.9, 9.0, 7.0, DAK);
  },
});

// ── Lage der A 17 (BAG 0014100010913823, 5,04 m, BAG h 8,4?; 1850): rode baksteen met witte lijsten, twee lagen hoge ramen met marineblauwe kozijnen en witte omlijsting, links portaal met gecanneleerde pilasters en marineblauwe deur, brede witte kroonlijst met tandlijst, leien/pannen dak met dakkapel, wit paneelplint.
//    Kleur gemeten: Commons '18539 Lage der A 17 Groningen NL.jpg' (2010-09-26, CC BY-SA 3.0 nl, bewolkt), baksteen vak 960,1000,80,340 → #6b4837; kroonlijst vak 450,805,700,45 → #979588 (schaduw, geschat); kozijn/deur vak 445,1635,180,170 → #080e2c; dak vak 855,330,250,250 → #818589.
//    Frontaal gezien (160 px/m); assen en hoogtes uit de foto.
const g17 = gevel('0014100010913823', [-523.5, 160.9], [-526.7, 157.0]);
const BR17 = '6b4837', CR17 = '979588', NAVY = '080e2c';
huis2(k, {
  knoop: 'lda17-voor', W: g17.breedte, mat: 'baksteen', col: BR17, eave: 6.55, winCol: NAVY, glass: GLAS, sillCol: '6e7780',
  rows: [
    { y0: 0.65, y1: 2.95, cols: [2.42, 4.03], w: 1.1, rows: 6, paneO: { colour: NAVY, cols: 2 } },
    { y0: 3.4, y1: 5.35, cols: [0.89, 2.44, 4.03], w: 1.05, rows: 6, paneO: { colour: NAVY, cols: 2 } },
  ],
  cornice: { y: 6.55, col: CR17, big: 1.4 },
  extra: (c) => {
    for (const [x, y0, y1, w] of [[2.42, 0.65, 2.95, 1.1], [4.03, 0.65, 2.95, 1.1], [0.89, 3.4, 5.35, 1.05], [2.44, 3.4, 5.35, 1.05], [4.03, 3.4, 5.35, 1.05]]) omlijst(k, c.s(x), y0, y1, w, CR17, 0.1);
    k.mat('pleister').block(c.s(1.8), 0, WALL, c.R + 0.02, 0.62, WALL + 0.07, CR17); // paneelplint
    // portaal links: pilasters, fries met festoen, deur met waaier
    k.mat('pleister').block(c.s(0.05), 0, 0, c.s(0.3), 3.15, WALL + 0.14, CR17); k.block(c.s(1.4), 0, WALL, c.s(1.65), 3.15, WALL + 0.14, CR17);
    k.block(c.s(0.0), 3.15, WALL, c.s(1.7), 3.45, WALL + 0.2, CR17);
    k.mat('schrijnwerk').block(c.s(0.84) - 0.52, 0.1, WALL, c.s(0.84) + 0.52, 2.2, WALL + 0.08, NAVY);
    k.pane(c.s(0.84), 2.25, 3.1, 1.0, { z: WALL + 0.03, colour: NAVY, glass: GLAS, cols: 3, rows: 2, frame: 0.04, depth: 0.04 });
    // dakkapel met geschulpte wangen
    k.mat('pleister').block(c.s(2.47) - 0.5, 6.7, -0.4, c.s(2.47) + 0.5, 8.1, WALL + 0.1, CR17);
    k.pane(c.s(2.47), 6.95, 7.9, 0.65, { z: WALL + 0.11, colour: NAVY, glass: GLAS, cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(c.s(2.47) - 0.6, 8.1, -0.4, c.s(2.47) + 0.6, 8.25, WALL + 0.25, '818589');
    puntDak(k, c.L + 0.1, c.R - 0.1, 6.7, 9.6, 8, '818589', { uit: 0.12 });
    k.mat('pleister').block(c.s(2.4), 9.5, -0.2, c.s(2.7), 10.0, 0.3, 'e8e6dd');
  },
});

// ── Lage der A 16 (BAG 0014100010951075, 6,45 m, BAG h 9,53; 1915): rode baksteen met trapgevelachtige afsluiting (stepped parapet), grijs geschilderde begane grond met deur, wit omlijste ramen.
//    Kleur gemeten: Commons '18539 Lage der A 17' (linkerbuur van nr. 17, bewolkt), baksteen vak 20,380,300,150 → #643227; grijze begane grond vak 12,1390,350,120 → #747672.
//    Alleen de rechter ~1,8 m gezien: asverdeling, ramen en de rest GESCHAT.
const g16 = gevel('0014100010951075', [-519.3, 165.8], [-523.5, 160.9]);
const BR16 = '643227', GRIJS16 = '747672', WIT16 = 'd8d6cd';
huis2(k, {
  knoop: 'lda16-voor', W: g16.breedte, mat: 'baksteen', col: BR16, eave: 8.6, winCol: WIT16, glass: GLAS, sillCol: '56606a',
  rows: [
    { y0: 3.5, y1: 5.2, cols: [1.5, 3.5, 5.5], w: 1.25, rows: 3, paneO: { colour: WIT16, cols: 2 } },
    { y0: 6.4, y1: 7.5, cols: [1.5, 3.5, 5.5], w: 1.25, rows: 2, paneO: { colour: WIT16, cols: 2 } },
  ],
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.02, 0, 0, c.R + 0.02, 3.2, WALL + 0.06, GRIJS16);
    k.mat('schrijnwerk').block(c.s(5.8) - 0.5, 0.1, WALL + 0.06, c.s(5.8) + 0.5, 2.7, WALL + 0.12, '1c1f22');
    k.pane(c.s(5.8), 2.75, 3.1, 0.9, { z: WALL + 0.07, colour: WIT16, glass: GLAS, cols: 3, rows: 1, frame: 0.04, depth: 0.04 });
    k.pane(c.s(1.8), 0.8, 2.8, 2.6, { z: WALL + 0.07, colour: WIT16, glass: GLAS, cols: 3, rows: 2, frame: 0.05, depth: 0.05 });
    k.pane(c.s(4.0), 0.8, 2.8, 1.1, { z: WALL + 0.07, colour: WIT16, glass: GLAS, cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('baksteen').block(c.L, 8.6, 0, c.s(0.9), 9.1, WALL, BR16); // trapsgewijze afsluiting
    k.block(c.s(0.9), 8.6, 0, c.R, 9.45, WALL, BR16);
    k.mat('natuursteen').block(c.L - 0.03, 8.5, 0, c.R + 0.03, 8.68, WALL + 0.08, 'c9c7c1');
    k.mat('dak').block(c.L + 0.05, 9.45, -8, c.R - 0.05, 9.5, WALL, '3e3a38');
  },
});

const delen = [
  { knoop: 'lda24-voor', bag: '0014100010942045', gevel: g24 },
  { knoop: 'lda23-voor', bag: '0014100010918029', gevel: g23 },
  { knoop: 'lda22-voor', bag: '0014100010934960', gevel: g22 },
  { knoop: 'lda19-voor', bag: '0014100010906985', gevel: g19 },
  { knoop: 'lda18-voor', bag: '0014100010920864', gevel: g18 },
  { knoop: 'lda17-voor', bag: '0014100010913823', gevel: g17 },
  { knoop: 'lda16-voor', bag: '0014100010951075', gevel: g16 },
];
save('lage-der-a-3', k, delen, { bron: 'docs/panden/lage-der-a-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
