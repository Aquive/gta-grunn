// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Stoeldraaierstraat, plak 3: westkant (even; gevels kijken naar het ONO, links = zuid, rechts = noord).
//   BAG 0014100010921031 (2-52, L-vormig, 1954): drie gevelstukken van 18 / 13,6 / 11,6 m (noord → zuid), de zijde langs 921022 is NIET gebakken (gedeelde muur);
//   BAG 0014100010928118 (2b / Akerkhof 5, 1897, jugendstil-hoekpand): straatgevel (18 m) en Akerkhofgevel (4 m, witte erker, trapgevel).
// Bakken: node scripts/bake/stoeldraaierstraat-3.mjs. Bronnen/gemeten kleuren: docs/panden/stoeldraaierstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, rect, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e6dd', GLAS = '1d2328', DONKER = '2b3438';

/** Dakkapel op de dakrand: wangen, front, raam, kapje (zoals noorderhaven-4). */
const kapel = (c, x, y0, y1, w, cheek, frame, dak) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, -0.6, c.s(x) - w / 2, y1, 0.0, cheek);
  k.block(c.s(x) + w / 2, y0, -0.6, c.s(x) + w / 2 + 0.12, y1, 0.0, cheek);
  k.pane(c.s(x), y0 + 0.15, y1 - 0.25, w, { z: -0.04, colour: frame, glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, -0.8, c.s(x) + w / 2 + 0.2, y1 + 0.14, 0.12, dak);
};

/** Winkelluifel (wit betonnen kap op ronde kolommen) over het trottoir: kap y0..y1, uitsteek d, kolommen op `xs`. */
const arcade = (c, { y0 = 3.72, y1 = 4.2, d = 2.3, xs, col = 'e0ded6' }) => {
  k.mat('pleister').block(c.L - 0.05, y0, 0, c.R + 0.05, y1, d, col);
  k.mat('natuursteen');
  for (const x of xs) k.rod([c.s(x), 0, d - 0.3], [c.s(x), y0, d - 0.25], 0.14, col, { n: 10 });
};

// ═════════════ BAG 0014100010921031, noordelijk stuk (18 m): Stoeldraaierstraat 36-52 (America Today) ═════════════
//    Winkelblok 1954 met luifel op kolommen. Van noord naar zuid: wit tegelblok met brede raamstroken (America Today, letters op de tegelband), bruin-gele baksteenblok met inspringende balkonramen (loggia's), smalle tegelstrook met hoge ramen.
//    Kleur gemeten: Mapillary 1481495058865338 (2020-05-29, zon, 2048×1536), gele baksteen vak 1570,417,145,55 --zon --wit 1804,267,178,78 (tegelband in dezelfde zon, aanname: wit/lichtgrijze tegel) → #6e635b (zonder anker #585350: GESCHAT); tegel → #d8d6cf (geschat); luifel/kolommen wit → #e0ded6 (geschat).
//    Schuin gezien (40°): assen en hoogtes geschat (3 verdiepingen boven de luifel, 12,66 m BAG-hoogte).
const gA = gevel('0014100010921031', [-208.9, 205.4], [-215.7, 188.7]);
const TAN = '6e635b', TEGEL = 'd8d6cf', KAP = 'e0ded6';
huis(k, {
  knoop: 'sd2n-voor', W: gA.breedte, mat: 'baksteen', col: TAN, eave: 12.4, winCol: WIT, glass: GLAS, sillCol: 'c9c7c0', puiH: 3.72,
  zones: [{ x0: 0, x1: 2.3, col: TEGEL }, { x0: 2.3, x1: 9.5, col: TAN }, { x0: 9.5, x1: gA.breedte, col: TEGEL }],
  rows: [
    // smalle tegelstrook (trappenhuis): hoge smalle ramen
    { y0: 4.9, y1: 7.0, cols: [1.15], w: 0.9, rows: 3, paneO: { colour: WIT } },
    { y0: 7.7, y1: 9.8, cols: [1.15], w: 0.9, rows: 3, paneO: { colour: WIT } },
    { y0: 10.5, y1: 12.0, cols: [1.15], w: 0.9, rows: 2, paneO: { colour: WIT } },
    // baksteenblok: balkonramen in een nis
    { y0: 5.0, y1: 6.9, cols: [4.4, 7.6], w: 1.5, rows: 3, paneO: { colour: WIT, z: -0.12 } },
    { y0: 7.7, y1: 9.6, cols: [4.4, 7.6], w: 1.5, rows: 3, paneO: { colour: WIT, z: -0.12 } },
    { y0: 10.3, y1: 12.0, cols: [4.4, 7.6], w: 1.5, rows: 3, paneO: { colour: WIT, z: -0.12 } },
    // tegelblok: brede raamstroken
    { y0: 5.6, y1: 7.4, cols: [11.2, 13.9, 16.6], w: 2.4, rows: 3, paneO: { colour: WIT, cols: 3 } },
    { y0: 8.3, y1: 10.1, cols: [11.2, 13.9, 16.6], w: 2.4, rows: 3, paneO: { colour: WIT, cols: 3 } },
    { y0: 10.8, y1: 12.1, cols: [11.2, 13.9, 16.6], w: 2.4, rows: 2, paneO: { colour: WIT, cols: 3 } },
  ],
  pui: (c) => {
    k.mat('glas').add([[c.L + 0.01, 0.4, 0.06], [c.R - 0.01, 0.4, 0.06], [c.R - 0.01, 3.55, 0.06], [c.L + 0.01, 3.55, 0.06]], [[0, 1, 2, 3]], DONKER);
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.4, 0.1, '2a2c2e');
    for (let x = 0.06; x <= c.W - 0.05; x += 1.9) k.block(c.L + x - 0.05, 0.4, 0, c.L + x + 0.05, 3.6, 0.12, '3b3f44');
    k.block(c.L + 0.01, 3.5, 0, c.R - 0.01, 3.72, 0.1, '3b3f44');
  },
  extra: (c) => {
    arcade(c, { xs: [1.4, 4.8, 8.2, 11.6, 15.0] });
    k.mat('natuursteen').block(c.L - 0.03, 12.4, 0, c.R + 0.03, 12.7, WALL + 0.1, 'c9c7c0'); // dakrand
    // loggia-randen en tegelstrepen als lichte lijsten (stenen band onder elke rij ramen)
    k.mat('natuursteen');
    for (const y of [4.45, 7.3, 9.9]) k.block(c.s(2.3), y, 0, c.s(9.5), y + 0.12, WALL + 0.06, 'b9b5ad');
    // AMERICA TODAY (letters op de tegelband boven de luifel, zoals op de foto)
    merkBord(k, 'America Today', { x: c.s(14.0), y: 4.25, z: WALL + 0.02, w: 7.6, h: 0.75, tekst: 'AMERICA TODAY', bord: false, fg: 'efecdf', font: 'archivo', frac: 0.85 });
    merkBord(k, 'America Today', { x: c.s(14.0), y: 3.82, z: 2.31, w: 2.6, h: 0.26, tekst: 'AMERICA TODAY', bord: true, bg: '14284b', fg: 'ffffff', font: 'bebas', frac: 0.7, bordDiepte: 0.03, pad: 0.12 });
  },
});

// ═════════════ BAG 0014100010921031, middenstuk (13,6 m): Stoeldraaierstraat 20-34 (Tres Bien) ═════════════
//    Donkerrode baksteen met brede ramen in grijze omlijsting en twee rijen balkonnissen, luifel op kolommen, bord TRES BIEN.
//    Kleur gemeten: Mapillary 1752412214936918 (2020-05-29, zon), baksteen vak 1853,230,60,40 --zon (geen wit in dezelfde zon: geen anker) → #493e3a (GESCHAT: belichting niet verankerd; zelfde steen als stuk 36-52 (#564240 met anker)); omlijsting grijs → #7c8084 (geschat).
const gB = gevel('0014100010921031', [-208, 207.6], [-202.9, 220.2]);
const RODER = '493e3a', GRIJS = '7c8084';
huis(k, {
  knoop: 'sd2m-voor', W: gB.breedte, mat: 'baksteen', col: RODER, eave: 12.4, winCol: WIT, glass: GLAS, sillCol: 'a9a7a1', puiH: 3.72,
  rows: [
    { y0: 5.0, y1: 6.9, cols: [1.5, 12.0], w: 1.3, rows: 3, paneO: { colour: WIT, z: -0.12 } },
    { y0: 5.0, y1: 6.9, cols: [4.0, 6.7, 9.3], w: 1.7, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.7, y1: 9.6, cols: [1.5, 12.0], w: 1.3, rows: 3, paneO: { colour: WIT, z: -0.12 } },
    { y0: 7.7, y1: 9.6, cols: [4.0, 6.7, 9.3], w: 1.7, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.3, y1: 12.0, cols: [1.5, 12.0], w: 1.3, rows: 3, paneO: { colour: WIT, z: -0.12 } },
    { y0: 10.3, y1: 12.0, cols: [4.0, 6.7, 9.3], w: 1.7, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('glas').add([[c.L + 0.01, 0.4, 0.06], [c.R - 0.01, 0.4, 0.06], [c.R - 0.01, 3.55, 0.06], [c.L + 0.01, 3.55, 0.06]], [[0, 1, 2, 3]], DONKER);
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.4, 0.1, '2a2c2e');
    for (let x = 0.05; x <= c.W; x += 1.9) k.block(c.L + x - 0.05, 0.4, 0, c.L + x + 0.05, 3.6, 0.12, '3b3f44');
    k.block(c.L + 0.01, 3.5, 0, c.R - 0.01, 3.72, 0.1, '3b3f44');
  },
  extra: (c) => {
    arcade(c, { xs: [1.2, 4.6, 8.0, 11.4] });
    k.mat('natuursteen').block(c.L - 0.03, 12.4, 0, c.R + 0.03, 12.7, WALL + 0.1, 'c9c7c0');
    // grijze omlijsting rond de grote ramen
    k.mat('natuursteen');
    for (const [y0, y1] of [[5.0, 6.9], [7.7, 9.6], [10.3, 12.0]]) for (const x of [4.0, 6.7, 9.3]) {
      k.block(c.s(x) - 0.95, y1 + 0.0, 0, c.s(x) + 0.95, y1 + 0.14, WALL + 0.05, GRIJS);
      k.block(c.s(x) - 0.95, y0 - 0.14, 0, c.s(x) - 0.85, y1, WALL + 0.05, GRIJS);
      k.block(c.s(x) + 0.85, y0 - 0.14, 0, c.s(x) + 0.95, y1, WALL + 0.05, GRIJS);
    }
    merkBord(k, 'Tres Bien', { x: c.s(6.8), y: 3.84, z: 2.31, w: 2.3, h: 0.28, tekst: 'TRES BIEN', bord: true, bg: 'f2f1ec', fg: '2a2a2a', font: 'archivo', frac: 0.62, bordDiepte: 0.03, pad: 0.1 });
  },
});

// ═════════════ BAG 0014100010921031, zuidelijk stuk (11,6 m): Stoeldraaierstraat 2-18 ═════════════
//    Rode baksteen met boogvensters (drie rijen), begane grond wit geschilderd met donkere etalages, rond raampje en een boogdeur; ernaast een gevelstuk met kleine ronde ramen.
//    Kleur gemeten: Mapillary 161192632608832 (2020-05-29, zon), baksteen vak 1338,281,110,122 --zon --wit 1387,513,86,159 (wit geschilderde begane grond in dezelfde zon, 80 % helder, niet geklipt) → #564240 (zonder anker #4b3c3c, met --wb #4d3b3a); wit = #e8e6dd (anker).
const gC = gevel('0014100010921031', [-202.1, 222.1], [-197.8, 232.9]);
const ROOD_C = '564240';
huis(k, {
  knoop: 'sd2z-voor', W: gC.breedte, mat: 'baksteen', col: ROOD_C, eave: 12.2, winCol: WIT, glass: GLAS, sillCol: 'cfccc4', puiH: 4.0,
  rows: [
    { y0: 4.9, y1: 6.9, cols: [1.3, 2.7, 4.5, 5.9, 7.7], w: 0.85, arch: 0.3, rows: 4, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 7.4, y1: 9.3, cols: [1.3, 2.7, 4.5, 5.9, 7.7], w: 0.8, arch: 0.28, rows: 4, paneO: { colour: WIT, arched: 0.28 } },
    { y0: 9.9, y1: 11.5, cols: [1.3, 2.7, 4.5, 5.9, 7.7], w: 0.75, rows: 3, paneO: { colour: WIT } },
  ],
  pui: (c) => {
    // wit geschilderde begane grond met etalages links en een boogdeur
    const gaten = [rect(c.L + 0.2, 0.35, c.s(1.8), 3.4), rect(c.s(2.0), 0.35, c.s(3.7), 3.4), rect(c.s(3.9), 0.35, c.s(5.5), 3.4), rect(c.s(7.7), 0.0, c.s(8.7), 2.5)];
    k.mat('pleister').slab(rect(c.L + 0.01, 0, c.R - 0.01, 4.0), 0, WALL, WIT, { holes: gaten });
    k.mat('glas');
    for (const g of gaten) k.add(g.map(([x, y]) => [x, y, 0.05]), [[0, 1, 2, 3]], DONKER);
    k.mat('schrijnwerk');
    k.block(c.L + 0.01, 3.4, 0, c.s(5.7), 4.0, WALL + 0.08, '3b3f44'); // donkere fascia boven de etalages
    for (const x of [1.9, 3.8]) k.block(c.s(x) - 0.04, 0.35, WALL, c.s(x) + 0.04, 3.4, WALL + 0.08, '3b3f44');
    k.block(c.s(7.7) - 0.08, 0, WALL, c.s(7.7) + 0.0, 2.55, WALL + 0.08, '2f3d3a'); k.block(c.s(8.7), 0, WALL, c.s(8.7) + 0.08, 2.55, WALL + 0.08, '2f3d3a');
    k.block(c.s(7.7), 2.5, WALL, c.s(8.7), 2.62, WALL + 0.08, '2f3d3a'); // deur (donkergroen)
    // rond raampje in het wit
    k.mat('natuursteen').block(c.s(6.55) - 0.3, 1.8, WALL, c.s(6.55) + 0.3, 2.4, WALL + 0.05, 'cfccc4');
    k.mat('glas').add([[c.s(6.55) - 0.22, 1.88, WALL + 0.06], [c.s(6.55) + 0.22, 1.88, WALL + 0.06], [c.s(6.55) + 0.22, 2.32, WALL + 0.06], [c.s(6.55) - 0.22, 2.32, WALL + 0.06]], [[0, 1, 2, 3]], GLAS);
  },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 12.2, 0, c.R + 0.03, 12.45, WALL + 0.1, 'c9c7c0');
    k.mat('natuursteen').block(c.L - 0.02, 4.0, 0, c.R + 0.02, 4.12, WALL + 0.06, 'cfccc4'); // lijst boven het wit
    // ronde raampjes (boven rechts) in witte rand: ~ 0,9 m boven de hoogste rij
    k.mat('natuursteen').block(c.s(10.2) - 0.35, 8.1, 0, c.s(10.2) + 0.35, 8.8, WALL + 0.05, 'cfccc4');
    k.mat('glas').add([[c.s(10.2) - 0.27, 8.17, WALL + 0.06], [c.s(10.2) + 0.27, 8.17, WALL + 0.06], [c.s(10.2) + 0.27, 8.73, WALL + 0.06], [c.s(10.2) - 0.27, 8.73, WALL + 0.06]], [[0, 1, 2, 3]], GLAS);
  },
});

// ═════════════ BAG 0014100010928118 (2b / Akerkhof 5, 1897, BAG h 12,96): straatgevel (18 m) ═════════════
//    Jugendstil-hoekpand, donkerrode baksteen, twee verdiepingen met boogvensters (de onderste rij groot, in paren), kroonlijst met consoles, vier dakkapellen, op de begane grond de winkel di Capolavori onder marineblauwe zonneschermen.
//    Kleur gemeten: Mapillary 246090400644592 (2020-05, zon), baksteen vak 1678,230,120,70 en 1828,70,200,80 --zon --wit 2010,350,35,140 (wit geschilderde pilaster in dezelfde zon, 76 % helder) → #614d4a / #57413c: gemiddeld gebruikt #5c4945 (zonder anker #4f403e; Commons c57605529 (schaduw, HDR, mortel overbelicht) alleen voor vorm); zonnescherm, dakkapelwang, steen, erker: geschat uit Commons c57605529 (2017, CC BY-SA 4.0).
//    Assen uit Commons c57605529 met perspectiefcorrectie (venster-afstanden 2,2 m): onderste rij 2,8/4,7/7,8/9,4/12,6; bovenste rij 5,2/7,5/9,7/11,8/13,6; twee smalle sleuven rechts.
const gH = gevel('0014100010928118', [-191.2, 249.6], [-198, 232.9]); // oostelijke straatzijde (de westzijde (-202,234)→(-195,252) is de gedeelde muur met 0014100010937446)
const ROOD_H = '5c4945', ZINK = '4d5a68', STEEN = 'd6d2c7', SCHERM = '232b3b';
huis(k, {
  knoop: 'sd2b-voor', W: gH.breedte, mat: 'baksteen', col: ROOD_H, eave: 9.7, winCol: WIT, glass: GLAS, sillCol: 'd6d2c7', puiH: 3.9,
  rows: [
    { y0: 4.4, y1: 6.2, cols: [2.8, 4.7], w: 1.2, arch: 0.35, rows: 4, paneO: { colour: WIT, arched: 0.35 } },
    { y0: 4.4, y1: 6.2, cols: [7.8, 9.4, 12.6], w: 1.0, arch: 0.35, rows: 4, paneO: { colour: WIT, arched: 0.35 } },
    { y0: 6.9, y1: 8.5, cols: [5.2, 7.5, 9.7, 11.8, 13.6], w: 0.95, arch: 0.3, rows: 3, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 6.5, y1: 7.4, cols: [15.2, 17.1], w: 0.16, rows: 2, sill: false, paneO: { colour: '3b3f44', cols: 1, frame: 0.03 } },
  ],
  pui: (c) => {
    // wit geschilderde plint/pilasters met brede etalages (u = afstand vanaf de zuidhoek), donker glas, marineblauwe zonneschermen
    const gaten = [rect(c.s(1.3), 0.45, c.s(5.9), 3.3), rect(c.s(6.2), 0.45, c.s(9.0), 3.3), rect(c.s(9.3), 0.45, c.s(12.2), 3.3), rect(c.s(12.5), 0.45, c.s(14.6), 3.3)];
    k.mat('pleister').slab(rect(c.L + 0.01, 0, c.R - 0.01, 3.9), 0, WALL, WIT, { holes: gaten });
    k.mat('glas');
    for (const g of gaten) k.add(g.map(([x, y]) => [x, y, 0.05]), [[0, 1, 2, 3]], '2a2418');
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.45, WALL + 0.04, '1d2328'); // donkere plint
    for (const x of [1.3, 5.95, 9.15, 12.35, 14.6]) k.block(c.s(x) - 0.04, 0.45, WALL, c.s(x) + 0.04, 3.3, WALL + 0.06, '1d2328');
    // zonneschermen (drie, hellend naar voren)
    k.mat('dak');
    for (const [x0, x1] of [[1.2, 6.0], [6.1, 9.1], [9.2, 14.7]]) {
      k.add([[c.s(x0), 3.55, WALL + 0.02], [c.s(x1), 3.55, WALL + 0.02], [c.s(x1), 2.95, 1.55], [c.s(x0), 2.95, 1.55]], [[0, 1, 2, 3]], SCHERM);
      k.add([[c.s(x0), 2.95, 1.55], [c.s(x1), 2.95, 1.55], [c.s(x1), 2.85, 1.55], [c.s(x0), 2.85, 1.55]], [[0, 1, 2, 3]], '1a2030');
    }
  },
  extra: (c) => {
    // hoekpijler met witte steenblokken
    k.mat('natuursteen');
    for (const y of [5.6, 7.55]) k.block(c.L + 0.05, y, 0, c.L + 0.75, y + 0.35, WALL + 0.07, STEEN);
    // kroonlijst met consoles
    cornice(k, c.L, c.R, 9.35, STEEN, 1.4, 'natuursteen');
    k.mat('natuursteen');
    for (let x = 0.25; x < c.W - 0.1; x += 0.5) k.block(c.s(x), 9.0, WALL, c.s(x) + 0.2, 9.35, WALL + 0.3, STEEN);
    roofBack(k, c.L + 0.05, c.R - 0.05, 9.75, 12.4, 4.0, '798277', { uit: 0.3 });
    for (const x of [4.8, 8.2, 11.6, 15.0]) kapel(c, x, 9.85, 11.7, 1.2, ZINK, WIT, '5a625c');
    // marineblauwe vlag (banier) met 'diCapolavori' naast de hoek, tekst van onder naar boven
    k.mat('schrijnwerk').block(c.s(1.55) - 0.32, 4.15, 0.22, c.s(1.55) + 0.32, 6.65, 0.26, '1c2233');
    k.mat('ijzer').block(c.s(1.55) - 0.3, 6.65, 0.0, c.s(1.55) + 0.3, 6.7, 0.28, '2a2a2a');
    k.at({ x: c.s(1.55), y: 5.4, z: 0.265, roll: Math.PI / 2 }, () => merkBord(k, 'diCapolavori', { x: 0, y: -0.2, z: 0, w: 2.2, h: 0.42, tekst: 'diCapolavori', bord: false, fg: 'e8e8ea', font: 'archivo', frac: 0.9 }));
  },
});

// ═════════════ BAG 0014100010928118, Akerkhofgevel (4 m): witte erker, boognis, trapgevel ═════════════
//    Gezien vanaf het zuiden (links = west, rechts = oost). De westelijke buur (BAG 0014100010937446) deelt de rest van deze lijn; de gevel hier is alleen de smalle kop van 928118.
//    Gezien op Commons c57605529: onderaan etalage, op de eerste verdieping een uitkragende witte houten erker (glasband beneden, witte panelen met kruislatten boven) met smeedijzeren balustrade, daarboven een boogvormige nis met witte omlijsting, daarboven een raam in de trapgevel met witte hardstenen afdekstukken.
const gK = gevel('0014100010928118', [-195.5, 252.3], [-191.8, 250.9]);
{
  const W = gK.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.node('sd2b-akerkhof');
  k.mat('baksteen').slab(rect(L, 3.9, R, 9.7), 0, WALL, ROOD_H, { holes: [rect(s(1.0), 7.6, s(2.4), 9.2)] });
  // trapgevel
  k.mat('baksteen').slab(gableOutline_(L, R), 0, WALL, ROOD_H);
  // begane grond: etalage in donker glas onder een witte band
  k.mat('pleister').slab(rect(L + 0.01, 0, R - 0.01, 3.9), 0, WALL, WIT, { holes: [rect(s(0.3), 0.45, R - 0.55, 3.3)] });
  k.mat('glas').add([[s(0.3), 0.45, 0.05], [R - 0.55, 0.45, 0.05], [R - 0.55, 3.3, 0.05], [s(0.3), 3.3, 0.05]], [[0, 1, 2, 3]], '2a2418');
  // witte erker (uitkragend): glasband onder, witte panelen boven
  k.mat('pleister').block(s(0.25), 3.9, 0, s(2.9), 7.05, WALL + 0.75, WIT);
  k.mat('glas').add([[s(0.45), 4.1, WALL + 0.76], [s(2.7), 4.1, WALL + 0.76], [s(2.7), 5.5, WALL + 0.76], [s(0.45), 5.5, WALL + 0.76]], [[0, 1, 2, 3]], GLAS);
  k.mat('schrijnwerk');
  for (let i = 0; i <= 4; i++) k.block(s(0.45 + (2.25 * i) / 4) - 0.03, 4.05, WALL + 0.75, s(0.45 + (2.25 * i) / 4) + 0.03, 5.55, WALL + 0.8, WIT);
  k.block(s(0.45), 5.5, WALL + 0.75, s(2.7), 5.58, WALL + 0.8, WIT);
  k.mat('ijzer'); // balustrade bovenop de erker
  for (let i = 0; i <= 10; i++) k.block(s(0.25 + (2.65 * i) / 10) - 0.012, 7.05, WALL + 0.62, s(0.25 + (2.65 * i) / 10) + 0.012, 7.5, WALL + 0.66, '23262a');
  k.block(s(0.25), 7.45, WALL + 0.6, s(2.9), 7.5, WALL + 0.68, '23262a');
  // boognis met witte omlijsting (donkere diepte)
  k.mat('natuursteen');
  k.block(s(1.0) - 0.18, 7.6, 0, s(1.0), 9.35, WALL + 0.06, STEEN); k.block(s(2.4), 7.6, 0, s(2.4) + 0.18, 9.35, WALL + 0.06, STEEN); k.block(s(1.0) - 0.18, 9.2, 0, s(2.4) + 0.18, 9.45, WALL + 0.06, STEEN);
  k.mat('baksteen').block(s(1.0), 7.6, -0.9, s(2.4), 9.2, -0.05, '2a1d1a');
  // raam in de trapgevel
  k.mat('schrijnwerk');
  k.pane(s(1.55), 10.0, 11.4, 0.8, { z: WALL - 0.04, colour: WIT, glass: GLAS, cols: 2, rows: 3, frame: 0.06, depth: 0.06 });
  // hardstenen afdekstukken van de trapgevel + krul rechts
  k.mat('natuursteen');
  k.block(s(1.5), 12.5, 0, s(2.5), 12.96, WALL + 0.14, STEEN);
  k.block(s(2.35), 10.7, 0, s(3.1), 11.5, WALL + 0.16, STEEN);
  k.block(L - 0.02, 9.7, 0, R + 0.02, 9.95, WALL + 0.14, STEEN); // lijst boven de verdieping
  for (const y of [6.4, 8.3]) k.block(R - 0.72, y, 0, R - 0.05, y + 0.35, WALL + 0.07, STEEN); // blokken in de hoekpijler
  k.mat('dak');
  roofBack(k, L + 0.05, R - 0.05, 9.9, 12.0, 15, '798277', { uit: 0.1 });
}
function gableOutline_(L, R) {
  // eenvoudige trapgevel: drie treden aan de linkerkant, rechts een verticale pijler tot de top
  return [[L, 9.7], [R, 9.7], [R, 12.96], [R - 1.0, 12.96], [R - 1.0, 12.5], [L + 1.9, 12.5], [L + 1.9, 11.6], [L + 1.2, 11.6], [L + 1.2, 10.7], [L, 10.7]];
}

const delen = [
  { knoop: 'sd2n-voor', bag: '0014100010921031', gevel: gA },
  { knoop: 'sd2m-voor', bag: '0014100010921031', gevel: gB },
  { knoop: 'sd2z-voor', bag: '0014100010921031', gevel: gC },
  { knoop: 'sd2b-voor', bag: '0014100010928118', gevel: gH },
  { knoop: 'sd2b-akerkhof', bag: '0014100010928118', gevel: gK },
];
save('stoeldraaierstraat-3', k, delen, { bron: 'docs/panden/stoeldraaierstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'richting', d.gevel.richting.toFixed(1));
