// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 3. Zuidwand (even, gevels kijken naar het noorden/water; links = oost): 14, 16a, 16/18, 20. Noordwand (oneven, gevels kijken naar het zuiden; links = west): 13, 15 (17 staat in plak 4).
// Bakken: node scripts/bake/noorderhaven-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-3.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const L0 = 0.01;

/** Dakkapel op de dakrand: wangen en front in `col`, raam erin, kapje. */
const kapel = (c, x, y0, y1, w, col, frame, glass, dak) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, 0, c.s(x) + w / 2 + 0.12, y1, WALL + 0.12, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.13, colour: frame, glass, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, 0, c.s(x) + w / 2 + 0.2, y1 + 0.16, WALL + 0.3, dak);
};
/** Gevelbrede band/fries vóór de muur. */
const fries = (c, y0, y1, col, z = 0.06, mat = 'pleister') => k.mat(mat).block(c.L - 0.06, y0, 0, c.R + 0.06, y1, WALL + z, col);

// ── Noorderhaven 14 (BAG 0014100010949381, 4,63 m, BAG h 8,58; gemeentelijk monument 1632): bruinoranje baksteen, drie assen, ramen met witte omlijsting en donkerblauwe roeden, begane grond twee ramen met glas-in-lood bovenlicht en links de zwarte deur met bovenlicht; grijze plint, witte kroonlijst met zwarte krullen, dakkapel in het midden.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 14.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt), baksteen vak 557,1632,326,73 → #867865 (controle 1037,1632,365,73: #84745f; 1066,1939,96,307: #81725f);
//    zonder wb; wb-vak (witte kroonlijst 830,810,500,120, raw #c0c0b4 = licht crème, niet neutraal) is verworpen. Plint vak 700,2330,300,60 → #8d909a; kader dakkapel vak 762,307,19,422 → #5f677f; dak naast de kapel vak 461,634,230,77 → #8a8980; deur vak 490,2093,190,365 → #2a2c2d.
//    Frontaal gezien. Maten: 128 px/m (gevel 590 px = 4,6 m), hoogtes uit de foto. ──
const g14 = gevel('0014100010949381', [-408.5, -96.6], [-412.4, -94.1]);
const WIT14 = 'c0c0b4';
huis(k, {
  knoop: 'nh14-voor', W: g14.breedte, mat: 'baksteen', col: '867865', eave: 6.29, winCol: WIT14, glass: '1d2328',
  rows: [
    { y0: 3.95, y1: 5.98, cols: [0.68, 2.15, 3.66], w: 1.05, rows: 4, paneO: { colour: '5f677f' } },
    { y0: 0.82, y1: 3.05, cols: [2.19, 3.66], w: 1.05, rows: 4, paneO: { colour: '5f677f' } },
  ],
  cornice: { y: 6.3, col: WIT14, big: 0.8 },
  roof: { y0: 7.3, y1: 8.9, diep: 7, col: '8a8980', uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.82, WALL + 0.05, '8d909a'); // grijze plint
    fries(c, 6.3, 7.3, WIT14); // brede witte kroonlijstfries
    k.mat('ijzer'); k.block(c.L + 0.05, 5.95, WALL, c.L + 0.2, 6.3, WALL + 0.12, '1d2328'); k.block(c.R - 0.2, 5.95, WALL, c.R - 0.05, 6.3, WALL + 0.12, '1d2328'); // zwarte krullen
    // deur links met bovenlicht
    k.mat('schrijnwerk').block(c.s(0.74) - 0.5, 0.25, WALL, c.s(0.74) + 0.5, 2.55, WALL + 0.06, '2a2c2d');
    k.pane(c.s(0.74), 2.6, 3.05, 1.0, { z: WALL + 0.07, colour: WIT14, glass: '1d2328', cols: 3, rows: 1, frame: 0.05, depth: 0.06 });
    kapel(c, 2.2, 7.2, 9.35, 1.4, WIT14, '5f677f', '1d2328', '8a8980');
  },
});

// ── Noorderhaven 16a (BAG 0014100010907032, 4,44 m, BAG h 10,12; 1915): smalle bruingrijze baksteen, drie lagen; links de houten deur met bovenlicht, ramen op de verdiepingen, donkere baksteenband onder de dakrand.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 14.jpg' (rechterbuur van nr. 14), vak 1552,290,140,1500 → #7b746a (controle 1552,1700,140,150: #7c7571); deur vak 1560,2060,150,230 → #7b6c66. Bewolkt, geen wb (geschat).
//    Alleen de oostelijke 1,6 m is gezien (deur, bovenramen); de rest (tweede as) is naar de buur 16/18 gespiegeld en geschat. ──
const g16a = gevel('0014100010907032', [-412.4, -94.1], [-416.2, -91.8]);
huis(k, {
  knoop: 'nh16a-voor', W: g16a.breedte, mat: 'baksteen', col: '7b746a', eave: 9.4, winCol: 'e8e6dd', glass: '1d2328',
  rows: [
    { y0: 3.7, y1: 6.2, cols: [1.15, 3.25], w: 1.1, rows: 4, paneO: { colour: 'e8e6dd' } },
    { y0: 6.9, y1: 9.0, cols: [1.15, 3.25], w: 1.1, rows: 3, paneO: { colour: 'e8e6dd' } },
    { y0: 0.8, y1: 3.0, cols: [3.35], w: 1.0, rows: 3, paneO: { colour: 'e8e6dd' } },
  ],
  roof: { y0: 9.5, y1: 10.2, diep: 8, col: '5e5b57', uit: 0.15 },
  extra: (c) => {
    k.mat('baksteen').block(c.L - 0.03, 9.1, 0, c.R + 0.03, 9.6, WALL + 0.1, '5d554d'); // donkere deklijst
    k.mat('schrijnwerk').block(c.s(0.85) - 0.58, 0, WALL, c.s(0.85) + 0.58, 3.1, WALL + 0.06, 'e8e6dd'); // lijst
    k.block(c.s(0.85) - 0.48, 0.25, WALL + 0.06, c.s(0.85) + 0.48, 2.55, WALL + 0.1, '7b6c66'); // houten deur
    k.pane(c.s(0.85), 2.6, 3.05, 0.96, { z: WALL + 0.07, colour: 'e8e6dd', glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.06 });
  },
});

// ── Noorderhaven 16/18 (BAG 0014100010942188, 4,48 m, BAG h 10,15; 1915): hoog smal pand in grijsbruine baksteen, drie lagen vensters, dakrand met donkere band.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 20.jpg' (linkerbuur van nr. 20), vak 120,700,105,200 → #8a8681 (bewolkt, geen wb; tweede vak raakte een bord en is verworpen). Alleen de westelijke ±1,3 m is gezien, de rest is geschat. ──
const g16 = gevel('0014100010942188', [-416.2, -91.8], [-420.1, -89.6]);
huis(k, {
  knoop: 'nh16-voor', W: g16.breedte, mat: 'baksteen', col: '8a8681', eave: 9.4, winCol: 'e8e6dd', glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.2, cols: [1.15, 3.3], w: 1.1, rows: 4, paneO: { colour: 'e8e6dd' } },
    { y0: 3.9, y1: 6.3, cols: [1.15, 3.3], w: 1.1, rows: 4, paneO: { colour: 'e8e6dd' } },
    { y0: 6.9, y1: 9.0, cols: [1.15, 3.3], w: 1.1, rows: 3, paneO: { colour: 'e8e6dd' } },
  ],
  roof: { y0: 9.5, y1: 10.2, diep: 8, col: '5e5b57', uit: 0.15 },
  extra: (c) => { k.mat('baksteen').block(c.L - 0.03, 9.1, 0, c.R + 0.03, 9.6, WALL + 0.1, '6a6762'); },
});

// ── Noorderhaven 20 (BAG 0014100010913983, 6,83 m, BAG h 10,56; gemeentelijk monument, eclecticisme): wit gepleisterd met blokvoegen, drie lagen met drie assen, boogvensters met ocherkleurige omlijsting en krullen, links de dubbele zwarte deur met bovenlicht op hoge stoep, kelderramen, brede ocherkleurige kroonlijst, schilddak.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 20.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt), pleister vak 1255,1000,80,450 → #e5e8ec (vak 240,900,70,300: #f0f2f5, nagenoeg wit: licht overbelicht → geschat); omlijsting/kroonlijst vak 322,850,26,280 → #d2ceb1;
//    deur/kozijnen vak 270,1470,110,330 → #1d1f22; dak vak 620,240,340,40 → #9fa3b3 (spiegelt de lucht). wb: lantaarnpaal (1785,1000,25,500) meet blauw (#8a92b1, reflecteert de lucht): geen neutraal vak → geen wb.
//    Frontaal gezien. 85 px/m (gevel 579 px = 6,83 m); hoogtes uit de foto, stoep = 0. ──
const g20 = gevel('0014100010913983', [-420.1, -89.6], [-425.9, -86]);
const PLEISTER20 = 'e5e8ec', OMLIJST20 = 'd2ceb1', KOZ20 = '1d1f22';
huis(k, {
  knoop: 'nh20-voor', W: g20.breedte, mat: 'pleister', col: PLEISTER20, eave: 9.5, winCol: KOZ20, glass: '1d2328',
  rows: [
    { y0: 8.14, y1: 9.0, cols: [1.47, 3.44, 5.40], w: 1.12, arch: 0.3, rows: 2, paneO: { colour: KOZ20, arched: 0.3 } },
    { y0: 5.12, y1: 7.29, cols: [1.47, 3.44, 5.40], w: 1.12, arch: 0.3, rows: 4, paneO: { colour: KOZ20, arched: 0.3 } },
    { y0: 1.94, y1: 4.35, cols: [3.61, 5.43], w: 1.12, arch: 0.3, rows: 4, paneO: { colour: KOZ20, arched: 0.3 } },
  ],
  cornice: { y: 9.5, col: OMLIJST20, big: 1.2 },
  roof: { y0: 10.7, y1: 11.3, diep: 8, col: '9fa3b3', uit: 0.3 },
  extra: (c) => {
    // omlijstingen: lijst om elk boogvenster (ocher), losse blokken links/rechts/boven
    k.mat('pleister');
    const om = (x, y0, y1, w) => {
      k.block(c.s(x) - w / 2 - 0.2, y0 - 0.05, WALL - 0.02, c.s(x) - w / 2 - 0.02, y1 + 0.25, WALL + 0.04, OMLIJST20);
      k.block(c.s(x) + w / 2 + 0.02, y0 - 0.05, WALL - 0.02, c.s(x) + w / 2 + 0.2, y1 + 0.25, WALL + 0.04, OMLIJST20);
      k.block(c.s(x) - w / 2 - 0.2, y1 + 0.08, WALL - 0.02, c.s(x) + w / 2 + 0.2, y1 + 0.28, WALL + 0.04, OMLIJST20);
      k.block(c.s(x) - 0.1, y1 + 0.28, WALL - 0.02, c.s(x) + 0.1, y1 + 0.55, WALL + 0.05, OMLIJST20); // krul
    };
    for (const x of [1.47, 3.44, 5.40]) { om(x, 8.14, 9.0, 1.12); om(x, 5.12, 7.29, 1.12); }
    for (const x of [3.61, 5.43]) om(x, 1.94, 4.35, 1.12);
    // dubbele deur links met bovenlicht (op de hoge stoep)
    k.mat('schrijnwerk').block(c.s(1.14) - 0.82, 1.29, WALL, c.s(1.14) + 0.82, 4.1, WALL + 0.06, OMLIJST20);
    k.block(c.s(1.14) - 0.72, 1.29, WALL + 0.06, c.s(1.14) + 0.72, 3.5, WALL + 0.1, KOZ20);
    k.pane(c.s(1.14), 3.55, 4.1, 1.4, { z: WALL + 0.07, colour: KOZ20, glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.06 });
    // hoge stoep met treden en kelderramen
    k.mat('natuursteen').block(c.s(0.2), 0, 0, c.s(2.1), 1.25, WALL + 1.0, '6c7077');
    k.pane(c.s(3.61), 0.2, 1.05, 1.1, { z: WALL + 0.02, colour: KOZ20, glass: '1d2328', cols: 3, rows: 1, frame: 0.05, depth: 0.05 });
    k.pane(c.s(5.43), 0.2, 1.05, 1.1, { z: WALL + 0.02, colour: KOZ20, glass: '1d2328', cols: 3, rows: 1, frame: 0.05, depth: 0.05 });
  },
});

// ── Noorderhaven 13 (BAG 0014100010956534, 7,20 m, BAG h 5,41 (te laag: foto's tonen twee lagen); rijksmonument 18590, 1650): rode baksteen, drie assen met hoge ramen op de verdieping, crème kroonlijst (iets lager dan nr. 11), op de begane grond links de crème deur met glas, rechts een brede etalage; donker dak.
//    Kleur gemeten: Commons '20110217 Noorderhaven 11-13 Groningen NL.jpg' (2011-02-17, zon), vak 695,900,86,290 --zon → #685955 (vak 700,1290,96,290: #5a4f4d); kroonlijst vak 420,780,330,70 --zon → #9d8d81; deurpilaster vak 205,1400,30,300 --zon → #65655a; dak vak 680,520,150,60 --zon → #494f5a.
//    Geen neutraal wb-vak in dezelfde zon (crème lijsten): geen wb. Schuin gezien (±40°) en frontaal (Commons 'Groningen Noorderhaven 13.jpg' 2010: vorm); assen uit beide beelden gemiddeld. De winkelnaam (Frits Kuiper, 2010) is niet geplaatst: huidige zaak onbekend. ──
const g13 = gevel('0014100010956534', [-449.3, -149.3], [-442.9, -152.6]);
huis(k, {
  knoop: 'nh13-voor', W: g13.breedte, mat: 'baksteen', col: '685955', eave: 6.0, winCol: 'e8e6dd', glass: '1d2328',
  rows: [{ y0: 3.4, y1: 5.55, cols: [0.95, 2.95, 5.0], w: 1.05, rows: 4, paneO: { colour: '2a2e33' } }],
  cornice: { y: 6.0, col: '9d8d81', big: 1.4 },
  roof: { y0: 6.55, y1: 8.4, diep: 8, col: '494f5a', uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.s(0.05), 0, 0, c.s(1.35), 3.2, WALL + 0.1, '65655a'); // crème deuromlijsting
    k.mat('schrijnwerk').block(c.s(0.3), 0.15, WALL + 0.1, c.s(1.1), 2.7, WALL + 0.14, '2a2e33');
    k.pane(c.s(0.7), 2.75, 3.1, 0.8, { z: WALL + 0.11, colour: '65655a', glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    // etalage
    k.mat('schrijnwerk').block(c.s(1.95), 0.85, WALL, c.s(5.35), 3.15, WALL + 0.08, '2a2e33');
    k.mat('glas').add([[c.s(2.05), 0.95, WALL + 0.09], [c.s(5.25), 0.95, WALL + 0.09], [c.s(5.25), 3.05, WALL + 0.09], [c.s(2.05), 3.05, WALL + 0.09]], [[0, 1, 2, 3]], '24292d');
    k.mat('natuursteen').block(c.s(1.95), 0, 0, c.s(5.35), 0.85, WALL + 0.04, '5e5f63'); // plint onder de etalage
    k.mat('schrijnwerk').block(c.s(1.8), 3.2, 0, c.s(5.5), 3.45, WALL + 0.4, '65655a'); // luifel
  },
});

// ── Noorderhaven 15 (BAG 0014100010946463, 7,47 m, BAG h 6,56; rijksmonument 18591, 1750): rode baksteen, onder schilddak; links een verhoogd middenstuk met twee hoge ramen en een balustrade op de rand, op de begane grond de witte portaaldeur met waaiervormig bovenlicht, rechts twee ramen met zwarte kozijnen en grijze dorpels.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 15-17.jpg' (2010-09-29, CC BY-SA 3.0 nl, licht bewolkt), baksteen vak 550,150,100,120 → #9c877d (bovenblok); wit (parapet) vak 300,420,300,90 → #a6a49f (in schaduw, geschat); deur vak 250,950,120,200 → #2c3234; dak vak 500,60,250,100 → #606068. Geen wb.
//    Schuin gezien (±35°); het verhoogde midden staat op de grens met nr. 17 (beschrijving 'in het midden een verhoging'): hier op de linker 4,3 m van nr. 15 gezet (geschat). ──
const g15 = gevel('0014100010946463', [-455.9, -145.8], [-449.3, -149.3]);
huis(k, {
  knoop: 'nh15-voor', W: g15.breedte, mat: 'baksteen', col: '9c877d', eave: 6.1, zones: [{ x0: 0, x1: 4.3, col: '9c877d', eave: 6.1 }, { x0: 4.3, x1: g15.breedte, col: '9c877d', eave: 4.6 }], winCol: 'a6a49f', glass: '1d2328',
  rows: [
    { y0: 0.5, y1: 3.2, cols: [4.9, 6.4], w: 1.0, rows: 5, paneO: { colour: '2c3234' } },
    { y0: 3.5, y1: 5.9, cols: [1.1, 3.1], w: 1.0, rows: 5, paneO: { colour: '2c3234' } },
  ],
  extra: (c) => {
    roofBack(k, c.L + 0.05, c.s(4.3), 6.2, 7.3, 8, '606068', { uit: 0.25 }); // dak achter het verhoogde blok
    roofBack(k, c.s(4.3), c.R - 0.05, 4.7, 6.2, 8, '606068', { uit: 0.25 }); // lager dak rechts
    // verhoogd blok = zone links (baksteen tot 6,1), balustrade erboven
    k.mat('pleister').block(c.L - 0.05, 6.1, 0, c.s(4.4), 6.45, WALL + 0.22, 'a6a49f'); // kroonlijst
    k.mat('ijzer'); for (let i = 0; i < 9; i++) k.block(c.L + 0.1 + i * 0.5, 6.45, WALL, c.L + 0.18 + i * 0.5, 7.0, WALL + 0.08, 'a6a49f'); // balusters
    k.mat('pleister').block(c.L - 0.05, 6.95, WALL - 0.04, c.s(4.4), 7.1, WALL + 0.12, 'a6a49f');
    // lage kroonlijst rechts
    k.mat('pleister').block(c.s(4.3), 4.4, 0, c.R + 0.05, 4.85, WALL + 0.24, 'a6a49f');
    // portaal met bovenlicht (links van het midden)
    k.mat('schrijnwerk').block(c.s(2.1) - 0.6, 0, WALL, c.s(2.1) + 0.6, 3.15, WALL + 0.08, 'a6a49f');
    k.block(c.s(2.1) - 0.48, 0.2, WALL + 0.08, c.s(2.1) + 0.48, 2.5, WALL + 0.12, '2c3234');
    k.pane(c.s(2.1), 2.55, 3.1, 0.96, { z: WALL + 0.09, colour: 'a6a49f', glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
  },
});

const delen = [
  { knoop: 'nh14-voor', bag: '0014100010949381', gevel: g14 },
  { knoop: 'nh16a-voor', bag: '0014100010907032', gevel: g16a },
  { knoop: 'nh16-voor', bag: '0014100010942188', gevel: g16 },
  { knoop: 'nh20-voor', bag: '0014100010913983', gevel: g20 },
  { knoop: 'nh13-voor', bag: '0014100010956534', gevel: g13 },
  { knoop: 'nh15-voor', bag: '0014100010946463', gevel: g15 },
];
save('noorderhaven-3', k, delen, { bron: 'docs/panden/noorderhaven-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
