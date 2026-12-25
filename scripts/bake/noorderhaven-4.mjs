// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 4. Noordwand (oneven, gevels kijken naar het zuiden; links = west): 17, 19/21 (Pakhuis Engeland), 23. Zuidwand (even, gevels kijken naar het noorden/water; links = oost): 22a, 30 (BAG zonder adres, 0014100010944628), 32.
// Bakken: node scripts/bake/noorderhaven-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-4.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;

/** Dakkapel op de dakrand: wangen en front in `col`, raam erin, kapje. */
const kapel = (c, x, y0, y1, w, col, frame, glass, dak) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, 0, c.s(x) + w / 2 + 0.12, y1, WALL + 0.12, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.13, colour: frame, glass, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, 0, c.s(x) + w / 2 + 0.2, y1 + 0.16, WALL + 0.3, dak);
};

// ── Noorderhaven 17 (BAG 0014100010932217, 6,80 m, BAG h 7,41; 1930): laag pand, rode baksteen, brede witte deuromlijsting met rijk bovenlicht en zwarte deur links, twee hoge ramen met zwarte roeden en grijze dorpels, witte kroonlijst met tandlijst en wit paneelparapet.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 15-17.jpg' (2010-09-29, CC BY-SA 3.0 nl, licht bewolkt), baksteen vak 883,653,115,500 → #8a7168; wit (parapet, schaduw) vak 300,420,300,90 → #a6a49f (geschat); deur vak 250,950,120,200 → #2c3234; dak vak 500,60,250,100 → #606068. Geen wb (geen neutraal vak).
//    Schuin gezien (±35°); assen uit de verhouding op de BAG-breedte (≈ 91 px/m), hoogtes geschat. ──
const g17 = gevel('0014100010932217', [-461.9, -142.6], [-455.9, -145.8]);
huis(k, {
  knoop: 'nh17-voor', W: g17.breedte, mat: 'baksteen', col: '8a7168', eave: 4.45, winCol: 'a6a49f', glass: '1d2328',
  rows: [{ y0: 0.8, y1: 4.1, cols: [3.9, 6.0], w: 1.25, rows: 6, paneO: { colour: '2c3234' } }],
  cornice: { y: 4.45, col: 'a6a49f', big: 1.3 },
  roof: { y0: 6.95, y1: 7.6, diep: 8, col: '606068', uit: 0.25 },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.05, 5.2, 0, c.R + 0.05, 6.9, WALL + 0.1, 'a6a49f'); // wit parapet met panelen
    k.block(c.L + 0.25, 5.45, WALL + 0.1, c.R - 0.25, 5.5, WALL + 0.13, '8f8d89'); k.block(c.L + 0.25, 6.55, WALL + 0.1, c.R - 0.25, 6.6, WALL + 0.13, '8f8d89');
    // deur links met breed bovenlicht
    k.mat('schrijnwerk').block(c.s(1.65) - 1.0, 0, WALL, c.s(1.65) + 1.0, 4.3, WALL + 0.06, 'a6a49f');
    k.block(c.s(1.65) - 0.64, 0, WALL + 0.06, c.s(1.65) + 0.64, 2.75, WALL + 0.1, '2c3234');
    k.pane(c.s(1.65), 2.85, 4.2, 1.7, { z: WALL + 0.07, colour: 'a6a49f', glass: '1d2328', cols: 1, rows: 1, frame: 0.06, depth: 0.06 });
  },
});

// ── Noorderhaven 22a (BAG 0014100010928139, 5,56 m, BAG h 9,5; 1650): donkere baksteen met witte vensteromlijsting, drie lagen, op de begane grond smalle boogramen met glas-in-lood en één raam, trapgevel met natuurstenen deklijst.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 20.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt; rechterbuur van nr. 20), baksteen vak 1558,835,149,298 → #56493a (controle uit Commons 'Noorderhaven 24-24a', 19,1175,56,250: #513f34). Geen wb (bewolkt, geen neutraal vak in beeld) → geschat.
//    Alleen de oostelijke ±1,5 m (foto nr. 20) en de westelijke rand (foto 24-24a) zijn gezien: assen, ramen en trapgevel zijn geschat. ──
const g22a = gevel('0014100010928139', [-427, -85.3], [-431.8, -82.5]);
huis(k, {
  knoop: 'nh22a-voor', W: g22a.breedte, mat: 'baksteen', col: '56493a', eave: 8.3, winCol: 'e8e6dd', glass: '1d2328',
  top: { kind: 'trap', top: 10.6, neck: 1.6, steps: 3, col: '56493a' },
  rows: [
    { y0: 0.9, y1: 2.7, cols: [0.75, 4.8], w: 0.6, arch: 0.28, rows: 3, paneO: { colour: 'c9cacc', arched: 0.28 } },
    { y0: 0.9, y1: 2.5, cols: [2.78], w: 1.2, rows: 2, paneO: { colour: 'e8e6dd' } },
    { y0: 3.3, y1: 5.5, cols: [1.6, 3.95], w: 1.2, rows: 4, paneO: { colour: 'e8e6dd' } },
    { y0: 6.0, y1: 8.0, cols: [1.6, 3.95], w: 1.2, rows: 3, paneO: { colour: 'e8e6dd', top: { cols: 4, rows: 1 } } },
  ],
  roof: { y0: 8.4, y1: 10.2, diep: 9, col: '606068', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 8.3, 0, c.R + 0.03, 8.5, WALL + 0.12, 'c9cacc'); // deklijst
  },
});

// ── Noorderhaven 19/21 'Pakhuis Engeland' (BAG 0014100010911031, 15,25 m, BAG h 14,44; gemeentelijk monument, graanpakhuis 1880; verbouwd): rode baksteen, links een blok van vier lagen met boogramen met donkere luiken, ocher tandlijst en schilddakje met dakkapellen, rechts een toren met vier smalle ramen, op de begane grond het bord ENGELAND en een garagepoort; op het dak een grijs gegolfd opbouwtje.
//    Kleur gemeten: Commons '111120 Noorderhaven 19-21 (Pakhuis Engeland) Groningen NL.jpg' (2011-11-20, CC BY-SA 3.0, avondzon), toren vak 1230,995,200,700 --zon --wb 1215,1843,23,70 (wit bord in dezelfde zon; raw #ede4c5, warm: de zon stond laag) → #915f5c (zonder wb #925f53; blokwand vak 240,1230,52,690 met wb #87544f);
//    ocher tandlijst vak 440,960,500,12 → #d6b478; dakpan vak 1120,1000,40,100 → #674337; luiken vak 394,1200,66,190 → #3a3b3e; opbouw (gegolfd metaal) vak 576,480,150,365 --zon (zonder wb) → #cad0d6; garage vak 1290,2000,250,200 → #3c3536; wit bord → #ffffff (geklipt: gebruikt #f2f2f2).
//    Frontaal gezien (49,7 px/m: gevel 760 px = 15,25 m). Hoogtes uit de foto; de toren (17,4 m) en opbouw (19,8 m) steken boven de BAG-hoogte uit (BAG meet de nok van het hoofdblok). ──
const g19 = gevel('0014100010911031', [-476.1, -134.4], [-462.6, -141.5]);
const BR19 = '915f5c', TEG19 = '674337', LUIK = '3a3b3e', GEEL = 'd6b478', GRIJS = 'cad0d6';
const eng = huis(k, {
  knoop: 'nh19-voor', W: g19.breedte, mat: 'baksteen', col: BR19, eave: 10.8, winCol: '3a3b3e', glass: '1d2328',
  zones: [{ x0: 0, x1: 10.25, col: BR19, eave: 10.8 }, { x0: 10.25, x1: g19.breedte, col: BR19, eave: 17.4 }],
  rows: [
    { y0: 0.3, y1: 2.5, cols: [3.16, 7.14], w: 1.4, arch: 0.3, rows: 3, paneO: { colour: LUIK, arched: 0.3 } },
    { y0: 3.42, y1: 5.3, cols: [3.16, 7.14], w: 1.25, arch: 0.4, rows: 3, paneO: { colour: LUIK, arched: 0.4 } },
    { y0: 5.8, y1: 7.7, cols: [3.16, 7.14], w: 1.25, arch: 0.4, rows: 3, paneO: { colour: LUIK, arched: 0.4 } },
    { y0: 8.35, y1: 10.1, cols: [3.16, 7.14], w: 1.25, arch: 0.4, rows: 3, paneO: { colour: LUIK, arched: 0.4 } },
    { y0: 9.0, y1: 9.85, cols: [5.1, 9.05], w: 0.55, rows: 2, sill: false, paneO: { colour: 'a6a49f' } },
    { y0: 6.6, y1: 7.45, cols: [5.1, 9.05], w: 0.55, rows: 2, sill: false, paneO: { colour: 'a6a49f' } },
    { y0: 4.2, y1: 5.0, cols: [5.1, 9.05], w: 0.55, rows: 2, sill: false, paneO: { colour: 'a6a49f' } },
    { y0: 1.6, y1: 2.3, cols: [5.1, 9.05], w: 0.55, rows: 2, sill: false, paneO: { colour: 'a6a49f' } },
    { y0: 13.0, y1: 16.2, cols: [11.2, 12.2, 13.2, 14.1], w: 0.5, rows: 6, sill: false, paneO: { colour: LUIK, cols: 1 } },
    { y0: 0.1, y1: 2.5, cols: [12.65], w: 3.4, sill: false, paneO: { colour: '3c3536', glass: '3c3536', cols: 4, rows: 3 } },
  ],
  extra: (c) => {
    // luiken bij de grote boogramen
    k.mat('schrijnwerk');
    for (const [y0, y1] of [[0.3, 2.8], [3.42, 5.7], [5.8, 8.1], [8.35, 10.5]]) for (const x of [3.16, 7.14]) {
      k.block(c.s(x - 1.5), y0, WALL, c.s(x - 0.8), y1, WALL + 0.07, LUIK);
      k.block(c.s(x + 0.8), y0, WALL, c.s(x + 1.5), y1, WALL + 0.07, LUIK);
    }
    // ocher tandlijst boven het blok
    k.mat('natuursteen').block(c.L - 0.08, 10.45, 0, c.s(10.3), 10.85, WALL + 0.22, 'c9c7c1');
    for (let x = 0.05; x < 10.2; x += 0.34) k.block(c.s(x), 10.0, WALL, c.s(x + 0.17), 10.45, WALL + 0.12, GEEL);
    // opgaand middenstuk met tandlijst (zolder)
    k.mat('baksteen').slab([[c.s(2.1), 10.85], [c.s(8.2), 10.85], [c.s(8.2), 13.1], [c.s(2.1), 13.1]], 0, WALL, BR19);
    k.mat('natuursteen').block(c.s(2.0), 12.85, 0, c.s(8.3), 13.2, WALL + 0.15, 'c9c7c1');
    for (let x = 2.2; x < 8.1; x += 0.34) k.block(c.s(x), 12.45, WALL, c.s(x + 0.17), 12.85, WALL + 0.1, GEEL);
    k.mat('schrijnwerk');
    for (const x of [3.0, 7.15]) k.block(c.s(x) - 0.5, 11.0, WALL, c.s(x) + 0.5, 12.2, WALL + 0.28, LUIK); // zolderluiken
    // dak links en rechts van het middenstuk + dakkapellen
    roofBack(k, c.L + 0.05, c.s(10.2), 10.9, 13.7, 9, TEG19, { uit: 0.3 });
    for (const x of [1.15, 9.1]) {
      k.mat('baksteen').block(c.s(x) - 0.55, 11.2, -1.3, c.s(x) + 0.55, 12.5, WALL + 0.12, BR19);
      k.pane(c.s(x), 11.4, 12.3, 0.7, { z: WALL + 0.13, colour: LUIK, glass: '1d2328', cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    }
    // toren: witte dakrand en plat dak
    k.mat('pleister').block(c.s(9.95), 17.4, -6, c.R + 0.05, 17.75, WALL + 0.3, 'f2f2f2');
    // opbouw van gegolfd metaal op het dak (gevelvorm met punt) en glazen doos
    k.mat('dak').block(c.s(3.4), 13.7, -4.5, c.s(7.0), 18.7, -0.2, GRIJS);
    k.add([[c.s(3.4), 18.7, -0.19], [c.s(7.0), 18.7, -0.19], [c.s(5.2), 19.8, -0.19]], [[0, 1, 2]], GRIJS);
    k.mat('schrijnwerk').block(c.s(7.0), 13.8, -3.5, c.s(9.9), 15.9, -0.3, '1d2328');
    k.pane(c.s(5.0), 13.85, 14.5, 0.8, { z: -0.17, colour: '3a3b3e', glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    k.pane(c.s(6.1), 17.1, 17.85, 0.8, { z: -0.17, colour: '3a3b3e', glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    // bord ENGELAND (echte naam, foto 2011): wit bord, zwarte letters
    merkBord(k, 'ENGELAND', { x: c.s(12.75), y: 2.7, z: WALL + 0.03, w: 4.9, h: 0.9, tekst: 'ENGELAND', bord: true, bg: 'f2f2f2', fg: '151717', font: 'archivo', frac: 0.5, bordDiepte: 0.06, pad: 0.45 });
  },
});

// ── Noorderhaven 23 (BAG 0014100010942282, 9,62 m, BAG h 9,61; rijksmonument 18593, Groninger huis 1729): rode baksteen met witte vensteromlijsting, twee lagen hoge ramen met zwarte roeden, tussen de lagen stenen ontlastingsbogen, ijzeren muurankers, brede witte kroonlijst, leien schilddak met dakkapellen. De deur ligt op de buurkavel (BAG 0014100010904037): hier alleen de westelijke ±4,5 assen.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 23-25.JPG' (2010-10-30, CC BY-SA 3.0 nl, bewolkt), baksteen vak 624,288,38,350 --wb 475,250,17,390 (wit kozijn in dezelfde schaduw, neutraal: #c7c6c6) → #77584c (Mapillary 190514996264684, 2020-03-19, vak 1838,880,70,50 --wb 1903,400,27,380: #735e55); wit kozijn → #c9c8c5 (vak 1703,620,10,220, wb); dak vak 624,24,360,96 → #86898e.
//    Schuin gezien (Commons) en grazend (Mapillary 2020): ramen uit het aantal assen (9 beneden, 10 boven over ≈ 20 m) geschat, hoogtes uit de foto (68 px/m aan de west-hoek). ──
const g23 = gevel('0014100010942282', [-490.6, -126.7], [-482.1, -131.2]);
huis(k, {
  knoop: 'nh23-voor', W: g23.breedte, mat: 'baksteen', col: '77584c', eave: 8.2, winCol: 'c9c8c5', glass: '1d2328',
  rows: [
    { y0: 0.3, y1: 3.8, cols: [1.2, 3.3, 5.4, 7.5], w: 1.1, rows: 8, paneO: { colour: '2a2e33', cols: 2 } },
    { y0: 4.7, y1: 7.8, cols: [1.2, 3.3, 5.4, 7.5], w: 1.1, rows: 7, paneO: { colour: '2a2e33', cols: 2 } },
  ],
  cornice: { y: 8.2, col: 'c9c8c5', big: 1.6 },
  roof: { y0: 8.9, y1: 10.8, diep: 9, col: '86898e', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen'); // ontlastingsbogen als steenlijst boven de benedenramen
    for (const x of [1.2, 3.3, 5.4, 7.5]) k.block(c.s(x) - 0.7, 3.85, 0, c.s(x) + 0.7, 4.3, WALL + 0.05, 'a89f94');
    k.mat('ijzer'); for (const x of [2.25, 4.35, 6.45, 8.5]) k.block(c.s(x) - 0.02, 4.1, WALL, c.s(x) + 0.02, 5.3, WALL + 0.06, '1c1c1e'); // muurankers
    kapel(c, 3.3, 8.8, 10.4, 0.9, 'c9c8c5', '2a2e33', '1d2328', '86898e');
  },
});

// ── Noorderhaven 30? (BAG 0014100010944628, zonder adres in de BAG-cache; ligt tussen nr. 28 en 32, dus waarschijnlijk 28/30; 1896, BAG h 12,18): GESCHAT, geen foto: zusterpand van nr. 32 (zelfde bouwjaar en hoogte), rode baksteen met witte banden, drie lagen, deur links.
//    Kleur: zelfde baksteen als nr. 32 (#826d6a, gemeten op de foto van nr. 34), omdat er geen foto van dit pand is: GESCHAT.
const gX = gevel('0014100010944628', [-467.4, -73.9], [-461.5, -77.5]);
const BAND = 'cbc7c0', PLINT = '7d8893', MARINE = '2d3a52';
const bandjes = (c, ys, col = BAND) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.16, WALL + 0.05, col); };
huis(k, {
  knoop: 'nh30-voor', W: gX.breedte, mat: 'baksteen', col: '826d6a', eave: 11.0, winCol: MARINE, glass: '1d2328',
  rows: [
    { y0: 1.35, y1: 3.8, cols: [4.0], w: 1.9, rows: 3, paneO: { colour: MARINE, cols: 2 } },
    { y0: 4.5, y1: 7.0, cols: [2.0, 4.9], w: 1.5, rows: 4, paneO: { colour: MARINE, cols: 2 } },
    { y0: 7.8, y1: 10.0, cols: [2.0, 4.9], w: 1.5, rows: 4, paneO: { colour: MARINE, cols: 2 } },
  ],
  roof: { y0: 11.4, y1: 12.6, diep: 9, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 1.15, WALL + 0.06, PLINT);
    bandjes(c, [1.3, 3.95, 4.3, 7.15, 7.6, 10.15, 10.7]);
    k.mat('schrijnwerk').block(c.s(1.1) - 0.55, 1.15, WALL, c.s(1.1) + 0.55, 3.5, WALL + 0.06, 'e8e6dd'); // deur links
    k.block(c.s(1.1) - 0.45, 1.15, WALL + 0.06, c.s(1.1) + 0.45, 3.2, WALL + 0.1, MARINE);
    k.mat('natuursteen').block(c.L - 0.05, 11.0, 0, c.R + 0.05, 11.35, WALL + 0.2, BAND); // deklijst
  },
});

// ── Noorderhaven 32 (BAG 0014100010914005, 6,96 m, BAG h 12,08; 1896): rode baksteen met witte banden en boogstrekken, blauwgrijze plint, twee grote ramen (begane grond met boogbovenkant) met donkerblauwe kozijnen.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 34.jpg' (2010-09-30, CC BY-SA 3.0 nl, bewolkt; linkerbuur van nr. 34), baksteen tussen de banden vak 115,776,96,131 → #826d6a (vak 106,1037,96,106: #7c6663); witte band vak 135,935,70,25 → #cbc7c0 (neutraal: C 0,01); plint vak 0,1170,500,90 → #7d8893. Geen wb nodig (foto neutraal).
//    Alleen de rechterhelft van de gevel is op de foto gezien; de verdeling van de twee assen en de deur is geschat. ──
const g32 = gevel('0014100010914005', [-473.3, -70.2], [-467.4, -73.9]);
huis(k, {
  knoop: 'nh32-voor', W: g32.breedte, mat: 'baksteen', col: '826d6a', eave: 11.0, winCol: MARINE, glass: '1d2328',
  rows: [
    { y0: 1.35, y1: 4.0, cols: [1.9], w: 1.85, arch: 0.55, rows: 3, paneO: { colour: MARINE, arched: 0.55 } },
    { y0: 4.7, y1: 7.2, cols: [1.9, 4.9], w: 1.6, rows: 4, paneO: { colour: MARINE, cols: 2 } },
    { y0: 8.0, y1: 10.2, cols: [1.9, 4.9], w: 1.6, rows: 4, paneO: { colour: MARINE, cols: 2 } },
  ],
  roof: { y0: 11.4, y1: 12.5, diep: 9, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 1.15, WALL + 0.06, PLINT);
    bandjes(c, [1.3, 4.15, 4.5, 7.35, 7.7, 10.35, 10.7]);
    k.mat('schrijnwerk').block(c.s(5.5) - 0.55, 1.15, WALL, c.s(5.5) + 0.55, 3.5, WALL + 0.06, 'e8e6dd'); // deur rechts (geschat)
    k.block(c.s(5.5) - 0.45, 1.15, WALL + 0.06, c.s(5.5) + 0.45, 3.2, WALL + 0.1, MARINE);
    k.mat('natuursteen').block(c.L - 0.05, 11.0, 0, c.R + 0.05, 11.35, WALL + 0.2, BAND);
  },
});

const delen = [
  { knoop: 'nh17-voor', bag: '0014100010932217', gevel: g17 },
  { knoop: 'nh22a-voor', bag: '0014100010928139', gevel: g22a },
  { knoop: 'nh19-voor', bag: '0014100010911031', gevel: g19 },
  { knoop: 'nh23-voor', bag: '0014100010942282', gevel: g23 },
  { knoop: 'nh30-voor', bag: '0014100010944628', gevel: gX },
  { knoop: 'nh32-voor', bag: '0014100010914005', gevel: g32 },
];
save('noorderhaven-4', k, delen, { bron: 'docs/panden/noorderhaven-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
