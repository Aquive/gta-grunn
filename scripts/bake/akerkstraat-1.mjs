// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkstraat, plak 1 (zuidpunt bij het Akerkhof). Westwand (even; gevels kijken naar het oosten): Akerkhof 31 (hoek, ook zuidgevel), Akerkstraat 2, 6.
// Oostwand (oneven; gevels kijken naar het westen): Akerkhof 29 (hoek met toren, ook zuidgevel), Akerkstraat 1, 3.
// Bakken: node scripts/bake/akerkstraat-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/akerkstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// Gemeten (docs/panden/akerkstraat-1.md): zie daar foto, meetvak en wb-vak per kleur.
const KLEUR = {
  baksteenOost: '9a8375', // oostwand: baksteen nr. 1 (en Akerkhof 29 westgevel, geschat gelijk)
  baksteen3: '907d73', // nr. 3 (telefoonfoto 463832818037990, vak 219,161,160,175)
  baksteenMercado: '927c75', // Akerkhof 29 voorgevel (toren): donkere paarsbruine baksteen; Commons-foto is licht belicht: geschat
  baksteen29west: '5f4e40', // Akerkhof 29 westgevel: dashcam 168238141997973, vak 160,200,200,200, wb 10,150,50,300
  crème: 'd2c0b1', // Akerkstraat 2/6 en Akerkhof 31: crèmeroze pleister
  plint: '8e959b', // blauwgrijze plint
  wit: 'ece8de', // witgeschilderde kozijnen (standaard; wit anker op de foto's is te smal voor een eigen meting)
  zwart: '25272b', // zwarte deuren en roeden
  dak: '606068', // geschat (niet gezien)
};
const GLAS = '1d2328';
const L0 = 0.01;

/** Deur met witte omlijsting (+ optioneel bovenlicht): x = midden, w = binnenbreedte. */
const deur = (c, x, w, h, { kozijn = KLEUR.wit, paneel = KLEUR.zwart, boven = 0 } = {}) => {
  k.mat('schrijnwerk').block(c.s(x) - w / 2 - 0.1, 0, WALL, c.s(x) + w / 2 + 0.1, h + 0.1 + boven, WALL + 0.06, kozijn);
  k.block(c.s(x) - w / 2, 0, WALL + 0.06, c.s(x) + w / 2, h, WALL + 0.1, paneel);
  if (boven) k.pane(c.s(x), h + 0.1, h + 0.05 + boven, w, { z: WALL + 0.07, colour: kozijn, glass: GLAS, cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
};
/** Plint over de volle breedte. */
const plint = (c, h, col, mat = 'natuursteen') => k.mat(mat).block(c.L + L0, 0, 0, c.R - L0, h, WALL + 0.05, col);
/** Hoeksteen- of speklaag. */
const band = (c, y, h, col = 'c9c7c1', x0 = null, x1 = null) => k.mat('natuursteen').block(x0 ?? c.L - 0.02, y, 0, x1 ?? c.R + 0.02, y + h, WALL + 0.05, col);

// ── Akerkhof 31 (BAG 0014100010907044, 8,10 m oostgevel + 4,30 m zuidgevel, BAG h 9,83): crèmeroze pleisterhoek met blauwgrijze plint, baksteen hoekblokken, op de begane grond een houten winkelpui; bovenverdiepingen met hoge donkere ramen.
//    Gezien op Mapillary 854991938702772/775190883146065 (dashcam 2021-06-22) en 2020-07-08 (m1123489594808058); alle maten geschat (grazend gezien).
const g31o = gevel('0014100010907044', [-281, 272.5], [-278.5, 280.2]);
const g31z = gevel('0014100010907044', [-278.5, 280.2], [-282.6, 281.5]);
huis(k, {
  knoop: 'ak31-oost', W: g31o.breedte, mat: 'pleister', col: KLEUR.crème, eave: 8.1, winCol: KLEUR.zwart, glass: GLAS,
  rows: [
    { y0: 3.5, y1: 5.7, cols: [1.5, 4.0, 6.5], w: 1.0, rows: 5, paneO: { colour: KLEUR.zwart, cols: 2 } },
    { y0: 6.2, y1: 7.6, cols: [1.5, 4.0, 6.5], w: 1.0, rows: 4, paneO: { colour: KLEUR.zwart, cols: 2 } },
    { y0: 1.0, y1: 2.7, cols: [2.0], w: 1.7, rows: 3, paneO: { colour: KLEUR.zwart, cols: 2 }, sill: false },
  ],
  roof: { y0: 8.2, y1: 9.9, diep: 8, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    plint(c, 1.7, KLEUR.plint, 'pleister');
    deur(c, 5.4, 1.0, 2.3, { boven: 0.5 });
    k.mat('baksteen').block(c.L + L0, 1.7, 0, c.L + 0.5, 8.1, WALL + 0.06, KLEUR.baksteenOost); // hoekblok zuid
  },
});
huis(k, {
  knoop: 'ak31-zuid', W: g31z.breedte, mat: 'pleister', col: KLEUR.crème, eave: 8.1, winCol: KLEUR.zwart, glass: GLAS,
  rows: [
    { y0: 3.5, y1: 5.7, cols: [2.15], w: 1.2, rows: 5, paneO: { colour: KLEUR.zwart, cols: 2 } },
    { y0: 6.2, y1: 7.6, cols: [2.15], w: 1.2, rows: 4, paneO: { colour: KLEUR.zwart, cols: 2 } },
  ],
  roof: { y0: 8.2, y1: 9.9, diep: 8, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    plint(c, 0.6, KLEUR.plint, 'pleister');
    // houten winkelpui: bruin kozijn met roeden
    k.mat('schrijnwerk').block(c.L + 0.45, 0.6, WALL, c.R - 0.45, 3.2, WALL + 0.08, '5a4332');
    k.pane(c.s(2.15), 0.75, 3.1, 3.1, { z: WALL + 0.09, colour: '3f2f24', glass: GLAS, cols: 4, rows: 3, frame: 0.07, depth: 0.05 });
    k.mat('baksteen'); // hoekblokken (links en rechts)
    k.block(c.L + L0, 0.6, 0, c.L + 0.45, 8.1, WALL + 0.06, KLEUR.baksteenOost); k.block(c.R - 0.45, 0.6, 0, c.R - L0, 8.1, WALL + 0.06, KLEUR.baksteenOost);
  },
});

// ── Akerkhof 29 (BAG 0014100010956479, 4,49 m zuidgevel + 15,34 m westgevel, BAG h 12,91; 1900, rijksmonument-achtige hoekgevel met torentje): donkere paarsbruine baksteen met natuurstenen speklagen en hoekblokken, winkel MERCADO (donkerrood bord, gouden letters, oranje luifel), grote drieluik-erker met boogveld, twee ramen, kroonlijst met consoles en puntdak-torentje.
//    Gezien: Commons 'Groningen Akerkhof 29 Akerkstraat 1-3.JPG' (CWKramer, 2010-10-09, CC BY-SA 3.0 nl): zuidgevel frontaal (45 px/m); westgevel alleen de eerste meters + Mapillary 2020/2021 (café met planten): geschat.
const g29z = gevel('0014100010956479', [-273.2, 278.7], [-268.9, 277.4]);
const g29w = gevel('0014100010956479', [-273.2, 278.7], [-277.9, 264.1]);
const BM = KLEUR.baksteenMercado, BW = KLEUR.baksteenOost, STEEN = 'c9c7c1';
huis(k, {
  knoop: 'ak29-zuid', W: g29z.breedte, mat: 'baksteen', col: BM, eave: 12.3, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 5.2, y1: 7.7, cols: [2.25], w: 2.8, rows: 3, paneO: { colour: KLEUR.wit, cols: 3 } }, // drieluik 1e verdieping
    { y0: 9.0, y1: 11.1, cols: [1.05, 3.45], w: 1.0, rows: 3, paneO: { colour: KLEUR.wit, cols: 2 } }, // twee ramen 2e verdieping
  ],
  roof: { y0: 12.4, y1: 13.8, diep: 9, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    // torentje: baksteen met twee smalle ramen, kroonlijst en piramidedak (Commons: top ± 16 m)
    k.mat('baksteen').block(c.L + 0.3, 12.3, 0, c.R - 0.3, 14.1, WALL, BM);
    k.pane(c.s(1.3), 12.6, 13.8, 0.7, { z: WALL - 0.06, colour: KLEUR.wit, glass: GLAS, cols: 1, rows: 2, frame: 0.06, depth: 0.07 });
    k.pane(c.s(3.2), 12.6, 13.8, 0.7, { z: WALL - 0.06, colour: KLEUR.wit, glass: GLAS, cols: 1, rows: 2, frame: 0.06, depth: 0.07 });
    k.mat('natuursteen').block(c.L + 0.2, 14.1, 0, c.R - 0.2, 14.35, WALL + 0.2, 'dcd8cf');
    k.mat('dak').add([[c.L + 0.2, 14.35, WALL + 0.2], [c.R - 0.2, 14.35, WALL + 0.2], [c.R - 0.2, 14.35, -4.2], [c.L + 0.2, 14.35, -4.2], [0, 16.7, -1.9]], [[1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4]], KLEUR.dak);
    // natuurstenen hoekblokken en speklagen
    k.mat('natuursteen');
    for (const y of [4.4, 8.2, 11.4]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.22, WALL + 0.08, STEEN);
    k.block(c.L + L0, 0, 0, c.L + 0.4, 4.4, WALL + 0.06, STEEN); k.block(c.R - 0.4, 0, 0, c.R - L0, 4.4, WALL + 0.06, STEEN);
    // boogveld boven het drieluik
    k.block(c.s(2.25) - 1.5, 7.75, 0, c.s(2.25) + 1.5, 8.0, WALL + 0.1, STEEN);
    // kroonlijst met consoles
    k.block(c.L - 0.1, 12.2, 0, c.R + 0.1, 12.55, WALL + 0.3, 'dcd8cf');
    for (let x = 0.3; x < c.W; x += 0.55) k.block(c.s(x), 11.7, WALL, c.s(x + 0.15), 12.2, WALL + 0.22, 'dcd8cf');
    // winkelpui MERCADO
    k.mat('schrijnwerk').block(c.L + 0.45, 0.3, WALL, c.R - 0.4, 3.5, WALL + 0.05, '3a2c25');
    k.pane(c.s(2.35), 0.5, 3.3, 3.5, { z: WALL + 0.06, colour: '3a2c25', glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.05 });
    merkBord(k, 'Mercado', { x: c.s(2.3), y: 3.85, z: WALL + 0.04, w: 3.5, h: 0.75, tekst: 'MERCADO', bord: true, bg: '6b2e27', fg: 'c9a24a', font: 'archivo', frac: 0.55, bordDiepte: 0.06, pad: 0.2 });
    k.mat('schrijnwerk').block(c.s(0.35), 2.55, WALL, c.s(4.3), 3.2, WALL + 0.95, 'e87a1c'); // oranje luifel
  },
});
huis(k, {
  knoop: 'ak29-west', W: g29w.breedte, mat: 'baksteen', col: KLEUR.baksteen29west, eave: 12.3, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 0.9, y1: 3.1, cols: [3.2, 7.2], w: 1.0, rows: 4, paneO: { colour: KLEUR.wit, cols: 2 } },
    { y0: 4.6, y1: 7.0, cols: [1.3, 3.6, 6.0, 8.4, 10.8, 13.2], w: 1.0, rows: 5, paneO: { colour: KLEUR.wit, cols: 2 } },
    { y0: 8.4, y1: 10.8, cols: [1.3, 3.6, 6.0, 8.4, 10.8, 13.2], w: 1.0, rows: 5, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 12.4, y1: 14.2, diep: 4, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen');
    for (const y of [3.9, 7.7, 11.4]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.2, WALL + 0.06, STEEN);
    k.block(c.L - 0.05, 12.2, 0, c.R + 0.05, 12.5, WALL + 0.25, 'dcd8cf');
    // café-etalage (groot venster, geschat) en deur
    k.mat('schrijnwerk').block(c.s(0.3), 0.4, WALL, c.s(2.4), 3.4, WALL + 0.05, '3a2c25');
    k.pane(c.s(1.35), 0.6, 3.2, 1.9, { z: WALL + 0.06, colour: KLEUR.wit, glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.05 });
    deur(c, 11.5, 1.0, 2.3, { boven: 0.5 });
  },
});

// ── Akerkstraat 2 (BAG 0014100010911005, 13,91 m oostgevel, BAG h 8,56; 1850): lange crèmeroze pleistergevel met blauwgrijze plint, twee lagen hoge donkere ramen, zwarte voordeur met witte omlijsting en bovenlicht.
//    Gezien: Mapillary dashcam 2021-06-22 (775190883146065, 854991938702772) en 2020-07-08 (m509921943473683); de verdeling van de ramen over de lengte is geschat.
const g2 = gevel('0014100010911005', [-285.4, 259.3], [-281, 272.5]);
huis(k, {
  knoop: 'as2-oost', W: g2.breedte, mat: 'pleister', col: KLEUR.crème, eave: 7.2, winCol: KLEUR.zwart, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 3.0, cols: [2.0, 5.2, 8.8], w: 1.0, rows: 4, paneO: { colour: KLEUR.zwart, cols: 2 } },
    { y0: 3.8, y1: 6.2, cols: [1.2, 3.4, 5.7, 7.6, 9.8, 11.9], w: 1.0, rows: 5, paneO: { colour: KLEUR.zwart, cols: 2 } },
  ],
  roof: { y0: 7.3, y1: 9.0, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    plint(c, 2.5, KLEUR.plint, 'pleister');
    deur(c, 12.5, 1.0, 2.3, { boven: 0.5 }); // zwarte deur aan de noordkant (rechts), gezien op 603773204348766
  },
});

// ── Akerkstraat 6 (BAG 0014100010949397, 6,61 m oostgevel, BAG h 9,64; 1860): café op de begane grond (zwart bord CAFÉ UIT DE KAST, wit-omlijst etalageraam, bruine deur, donkere plint), crèmeroze pleister erboven met hoge donkere ramen.
//    Gezien: Mapillary 2021-06-22 (117250517245585, 775190883146065) en 2020-07-08 (m520614232293302, m509921943473683); de bordtekst staat er zo (letters met bijletters 'UIT DE' klein); de verdeling geschat.
const g6 = gevel('0014100010949397', [-287.4, 253], [-285.4, 259.3]);
huis(k, {
  knoop: 'as6-oost', W: g6.breedte, mat: 'pleister', col: KLEUR.crème, eave: 8.2, winCol: KLEUR.zwart, glass: GLAS,
  rows: [
    { y0: 3.6, y1: 5.9, cols: [1.6, 4.9], w: 1.1, rows: 5, paneO: { colour: KLEUR.zwart, cols: 2 } },
    { y0: 6.5, y1: 7.8, cols: [1.6, 4.9], w: 1.1, rows: 3, paneO: { colour: KLEUR.zwart, cols: 2 } },
  ],
  roof: { y0: 8.3, y1: 9.8, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    plint(c, 0.9, '4a4d52', 'pleister');
    k.mat('schrijnwerk').block(c.L + 0.1, 0.9, WALL, c.R - 0.1, 3.3, WALL + 0.05, KLEUR.wit);
    k.pane(c.s(2.0), 1.0, 3.1, 3.4, { z: WALL + 0.06, colour: KLEUR.wit, glass: GLAS, cols: 3, rows: 2, frame: 0.06, depth: 0.05 });
    k.block(c.s(4.65), 0.9, WALL + 0.05, c.s(5.65), 3.0, WALL + 0.1, '5b3a2a'); // bruine deur
    merkUithang(k, 'Café uit de Kast', { x: c.s(6.3), y: 2.75, z: WALL, w: 0.75, h: 0.75, d: 0.07, uit: 0.1, tekst: 'CAFÉ\nuit de\nKAST', bg: '1e1e1e', fg: 'f2f2f2', font: 'archivo', frac: 0.7 });
  },
});

// ── Akerkstraat 1 (BAG 0014100010935116, 10,21 m westgevel, BAG h 9,92; 1850): oranjerode baksteen, drie lagen met hoge witte ramen met zwarte roeden en baksteenbogen, zwarte voordeur met witte omlijsting.
//    Gezien: Mapillary dashcam 2021-06-22 (854991938702772, 168238141997973: linkerrand) en 2020-07-08 (m747391355953600); verdeling en hoogtes geschat (grazend).
const g1 = gevel('0014100010935116', [-277.9, 264.1], [-281.1, 254.4]);
const BO = KLEUR.baksteenOost;
huis(k, {
  knoop: 'as1-west', W: g1.breedte, mat: 'baksteen', col: BO, eave: 8.3, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 0.9, y1: 3.0, cols: [1.4, 3.7, 6.6, 8.9], w: 1.0, arch: 0.35, rows: 4, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.35 } },
    { y0: 3.9, y1: 6.2, cols: [1.4, 3.7, 6.6, 8.9], w: 1.0, arch: 0.35, rows: 5, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.35 } },
    { y0: 6.8, y1: 8.0, cols: [1.4, 3.7, 6.6, 8.9], w: 0.9, rows: 3, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 8.4, y1: 10.0, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    band(c, 3.45, 0.14, 'a89f94'); band(c, 6.5, 0.14, 'a89f94');
    deur(c, 5.15, 1.0, 2.3, { boven: 0.4 });
    k.mat('natuursteen').block(c.L - 0.03, 8.3, 0, c.R + 0.03, 8.5, WALL + 0.12, 'c9c8c1');
  },
});

// ── Akerkstraat 3 (BAG 0014100010913992, 5,65 m westgevel, BAG h 12,49; 1860): hoog baksteenpand (oranjerode steen) met hoge boogramen met zwarte roeden en een zwarte voordeur met witte omlijsting; ruim drie lagen.
//    Gezien: Mapillary dashcam 2021-06-22 (1772457276258454, 2599110653727233: linkerrand) en 2020-07-08 (m321451062673163); geschat.
const g3 = gevel('0014100010913992', [-281.1, 254.4], [-282.4, 248.9]);
huis(k, {
  knoop: 'as3-west', W: g3.breedte, mat: 'baksteen', col: KLEUR.baksteen3, eave: 10.6, winCol: KLEUR.wit, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 3.3, cols: [3.2, 4.7], w: 0.9, arch: 0.35, rows: 5, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.35 } },
    { y0: 4.2, y1: 6.7, cols: [1.2, 3.2, 4.7], w: 1.05, arch: 0.35, rows: 5, paneO: { colour: KLEUR.wit, cols: 2, arched: 0.35 } },
    { y0: 7.5, y1: 9.9, cols: [1.2, 3.2, 4.7], w: 0.9, rows: 5, paneO: { colour: KLEUR.wit, cols: 2 } },
  ],
  roof: { y0: 10.7, y1: 12.5, diep: 6, col: KLEUR.dak, uit: 0.2 },
  extra: (c) => {
    band(c, 3.65, 0.14, 'a89f94'); band(c, 7.0, 0.14, 'a89f94');
    deur(c, 1.2, 1.0, 2.3, { boven: 0.5 });
    k.mat('natuursteen').block(c.L - 0.03, 10.6, 0, c.R + 0.03, 10.8, WALL + 0.12, 'c9c8c1');
  },
});

const delen = [
  { knoop: 'ak31-oost', bag: '0014100010907044', gevel: g31o },
  { knoop: 'ak31-zuid', bag: '0014100010907044', gevel: g31z },
  { knoop: 'ak29-zuid', bag: '0014100010956479', gevel: g29z },
  { knoop: 'ak29-west', bag: '0014100010956479', gevel: g29w },
  { knoop: 'as2-oost', bag: '0014100010911005', gevel: g2 },
  { knoop: 'as6-oost', bag: '0014100010949397', gevel: g6 },
  { knoop: 'as1-west', bag: '0014100010935116', gevel: g1 },
  { knoop: 'as3-west', bag: '0014100010913992', gevel: g3 },
];
save('akerkstraat-1', k, delen, { bron: 'docs/panden/akerkstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
