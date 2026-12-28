// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Verlengde Visserstraat, plak 2: het hoekblok aan de kruising Lage der A / Verlengde Visserstraat.
//   - Lage der A 34a (BAG 0014100010942172): hoekpand aan de noordzijde van de Verlengde Visserstraat; oostgevel (Lage der A) + zuidgevel (Verlengde Visserstraat).
//   - Lage der A 33 (BAG 0014100010925068) en Verlengde Visserstraat 2 (BAG 0014100010949357): één sierlijk bakstenen hoekgebouw aan de zuidzijde
//     (vier traveeën per pand, noordgevel = Verlengde Visserstraat; 33 heeft ook de gevelkop aan de Lage der A).
// Verlengde Visserstraat 4 (BAG 0014100010949353, donker bekleed) en Vismarkt-plak 2 zijn niet gebakken (zie docs/panden/verlengde-visserstraat-2.md).
// Bakken: node scripts/bake/verlengde-visserstraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/verlengde-visserstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, rect, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

const WIT = 'e8e6dd', GLAS = '1d2328', DONKER = '2a2e33';
const BAK = '9a7469';      // gemeten: `--schaduw --wit`, Mapillary 532966324778429 (zie doc); ook voor 34a gebruikt (geschat)
const STEEN = 'a39f93';    // gemeten: groengrijze lijst boven de pui van 33/VV2, zelfde foto
const PLINT = '707880';    // blauwe hardsteenplint: op het oog, geschat
const TANDJE = '7d869a';   // blauwgrijze tandblokjes onder de kroonlijst: geschat
const DAK = '4b4546';      // donkere pannen: geschat
const TEGEL = 'd6d8d3';    // witte tegels 34a: geschat
const L0 = 0.01;

/** Rij tandblokjes (blauwgrijs) over [x0, x1] op hoogte y. */
const tandjes = (c, x0, x1, y, col = TANDJE) => {
  k.mat('natuursteen');
  for (let x = x0; x + 0.26 <= x1; x += 0.6) k.block(c.s(x), y, WALL, c.s(x) + 0.26, y + 0.28, WALL + 0.08, col);
};
/** Doorlopende steenband (lijst) over de volle breedte. */
const band = (c, y, h = 0.14, col = STEEN, uit = 0.07) => k.mat('natuursteen').block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + uit, col);
/** Dakkapel met schilddakje en steenkap. */
const kapel = (c, x, y0, y1, w, col) => {
  k.mat('baksteen').block(c.s(x) - w / 2 - 0.18, y0, 0, c.s(x) + w / 2 + 0.18, y1, WALL + 0.12, col);
  k.pane(c.s(x), y0 + 0.35, y1 - 0.55, w, { z: WALL + 0.13, colour: WIT, glass: GLAS, cols: 2, rows: 3, frame: 0.07, depth: 0.06 });
  k.mat('natuursteen').block(c.s(x) - w / 2 - 0.3, y1, 0, c.s(x) + w / 2 + 0.3, y1 + 0.3, WALL + 0.25, STEEN);
  k.block(c.s(x) - 0.4, y1 + 0.3, 0, c.s(x) + 0.4, y1 + 0.75, WALL + 0.18, STEEN); // krulgevel (plat)
};

// ── Lage der A 33, noordgevel aan de Verlengde Visserstraat (BAG 0014100010925068, 8,9 m, BAG h 11,15; 1880-90?): linker helft van het hoekgebouw: rode baksteen met
//    groengrijze steenbanden en een rij blauwgrijze tandblokjes onder de kroonlijst. Vier traveeën: bovenverdieping hoog schuifraam met witte omlijsting,
//    tweede travee dichtgezet (donker paneel); beneden een blinde donkere deur links en drie hoge ramen (kunstwerk met cijfers op het glas), blauwe plint.
//    Kleur gemeten: Mapillary 532966324778429 (2020-05-29, iPhone, rechterwand van de straat, in de schaduw): baksteen vak 1680,40,60,130
//    `--schaduw --wit 1609,40,10,170` (wit kozijn in dezelfde schaduw; raw #71828e) → #9a7469; steenband (lijst boven de pui) vak 1600,365,60,30 → #a39f93.
//    Gezien: dashcam Mapillary 312305220548480 / 1439959543012041 (2020-05-25, frontaal, 28-33 m) en GoPro 362574201862132 (2018-09-04, 33° schuin).
//    Hoogtes (plint 1,0, beganegrondramen 1,05–3,75, bovenramen 5,3–8,2, kroonlijst 8,75) geschat uit de verhouding raam:travee; dak geschat. ──
const g33n = gevel('0014100010925068', [-593, 84.4], [-600.5, 89.2]);
const baksteenGevel = (c) => {
  k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 1.0, WALL + 0.06, PLINT); // blauwe plint
  band(c, 1.0, 0.14, STEEN, 0.09); band(c, 4.7, 0.16, STEEN, 0.09); band(c, 8.2, 0.1, STEEN, 0.09);          // steenbanden: plintlijst, verdiepingsband, onderdorpel, bovenband
  tandjes(c, 0.15, c.W - 0.15, 3.92);                                              // tand boven de beganegrondramen
  tandjes(c, 0.15, c.W - 0.15, 8.38);                                              // tand onder de kroonlijst
};
huis(k, {
  knoop: 'lda33-noord', W: g33n.breedte, mat: 'baksteen', col: BAK, eave: 9.3, winCol: WIT, glass: GLAS, sillCol: STEEN,
  rows: [
    { y0: 5.3, y1: 8.2, cols: [1.1, 5.48, 7.67], w: 1.5, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 5.3, y1: 8.2, cols: [3.29], w: 1.5, rows: 1, paneO: { colour: DONKER, glass: '26292d', cols: 1 } }, // dichtgezette travee
    { y0: 1.05, y1: 3.75, cols: [3.29, 5.48, 7.67], w: 1.5, rows: 4, paneO: { colour: WIT, cols: 2, glass: '3a4048' } },
  ],
  cornice: { y: 8.75, col: STEEN, big: 1.3, mat: 'natuursteen' },
  roof: { y0: 9.35, y1: 12.5, diep: 6.5, col: DAK, uit: 0.3 },
  extra: (c) => {
    baksteenGevel(c);
    k.mat('baksteen').block(c.L - 0.02, 0, 0, c.L + 0.4, 9.2, WALL + 0.09, BAK); // hoekpilaster (dekt de naad met de oostgevel)
    k.mat('schrijnwerk').block(c.s(1.1) - 0.8, 1.05, WALL, c.s(1.1) + 0.8, 3.85, WALL + 0.06, '2a2a2c'); // gedichte deur links (donker)
  },
});

// ── Lage der A 33, gevelkop aan de Lage der A (oostgevel, 6,3 m): trapgevel met pinakel en rond raam; drie smalle traveeën boven en beneden. Alleen
//    schuin/grazend gezien (GoPro 362574201862132, 2018): hoogtes en indeling geschat, baksteen = die van de noordgevel. ──
const g33o = gevel('0014100010925068', [-589.5, 89.7], [-593, 84.4]);
huis(k, {
  knoop: 'lda33-oost', W: g33o.breedte, mat: 'baksteen', col: BAK, eave: 9.3, winCol: WIT, glass: GLAS, sillCol: STEEN,
  top: { kind: 'trap', top: 12.8, neck: 0.9, steps: 3 },
  rows: [
    { y0: 5.3, y1: 8.2, cols: [1.0, 3.15, 5.2], w: 1.1, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 1.05, y1: 3.75, cols: [1.0, 3.15, 5.2], w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2, glass: '3a4048' } },
  ],
  cornice: { y: 8.75, col: STEEN, big: 1.3, mat: 'natuursteen' },
  extra: (c) => {
    baksteenGevel(c);
    k.mat('baksteen').block(c.R - 0.4, 0, 0, c.R + 0.02, 9.2, WALL + 0.09, BAK); // hoekpilaster rechts (noordhoek)
    // ronde raam + pinakel in de geveltop
    k.pane(c.s(c.W / 2), 9.9, 11.3, 0.9, { z: WALL + 0.02, colour: WIT, glass: GLAS, cols: 1, rows: 2, frame: 0.06, depth: 0.05, arched: 0.3 });
    k.mat('natuursteen').block(c.s(c.W / 2) - 0.3, 12.8, 0, c.s(c.W / 2) + 0.3, 13.6, WALL + 0.2, STEEN);
  },
});

// ── Verlengde Visserstraat 2 (BAG 0014100010949357, 8,6 m, BAG h 10,86): rechter helft van het hoekgebouw, zelfde bakstenen gevel als 33 (vier traveeën, doorlopende banden
//    en tandjes). Beneden: raam, smalle deur, raam en een breed winkelraam; dakkapel met steenkap boven de eerste travee. Schuin gezien (GoPro 2018, iPhone 2020):
//    indeling geschat; kleur = die van 33 (zelfde gevel, zelfde foto). ──
const gv2 = gevel('0014100010949357', [-600.5, 89.2], [-607.7, 93.9]);
huis(k, {
  knoop: 'vv2-noord', W: gv2.breedte, mat: 'baksteen', col: BAK, eave: 9.3, winCol: WIT, glass: GLAS, sillCol: STEEN,
  rows: [
    { y0: 5.3, y1: 8.2, cols: [0.96, 3.15, 5.34, 7.53], w: 1.5, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 1.05, y1: 3.75, cols: [0.96, 5.34], w: 1.4, rows: 4, paneO: { colour: WIT, cols: 2, glass: '3a4048' } },
    { y0: 1.05, y1: 3.75, cols: [7.4], w: 1.9, rows: 4, paneO: { colour: WIT, cols: 2, glass: '3a4048' } },
    { y0: 0.2, y1: 2.8, cols: [3.15], w: 0.9, rows: 4, paneO: { colour: WIT, cols: 1, glass: '3a4048' } }, // smalle deur met glas
  ],
  cornice: { y: 8.75, col: STEEN, big: 1.3, mat: 'natuursteen' },
  roof: { y0: 9.35, y1: 12.2, diep: 6.5, col: DAK, uit: 0.3 },
  extra: (c) => {
    baksteenGevel(c);
    kapel(c, 1.7, 9.3, 11.9, 1.4, BAK);
    k.mat('baksteen').block(c.R - 0.4, 0, 0, c.R + 0.02, 9.2, WALL + 0.09, BAK); // westelijke kop
  },
});

// ── Lage der A 34a, oostgevel aan de Lage der A (BAG 0014100010942172, 6,8 m, BAG h 10,97): hoekpand, twee lagen. Beneden links (zuidhoek) een winkelpui met
//    donkere ijzeren zuilen en gevlamde bovenlichten (BOEK-winkel), dan een witgetegelde travee met zwarte deur en bovenlicht, rechts een bakstenen pijler; boven
//    drie hoge witte schuiframen, witte kroonlijst met consoles. Foto: Mapillary 897674341028697 (2018-09-04, 14 m, 19° schuin; flare, schaduwgevel).
//    Kleur: baksteen van die foto meten lukt niet (flare, verzadiging weg: #9f9392 bij `--schaduw --wit` 1592,155,8,70): baksteen = die van 33 (gemeten op de
//    iPhone-foto, zelfde straat/licht) → GESCHAT; tegels geschat. ──
const g34d = gevel('0014100010942172', [-602.4, 79.1], [-606.3, 73.5]);
huis(k, {
  knoop: 'lda34a-oost', W: g34d.breedte, mat: 'baksteen', col: BAK, eave: 7.2, winCol: WIT, glass: GLAS, sillCol: STEEN, puiH: 3.3,
  rows: [{ y0: 3.75, y1: 6.05, cols: [1.15, 3.35, 5.55], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } }],
  cornice: { y: 6.7, col: 'e1ded4', big: 1.1, mat: 'pleister' },
  roof: { y0: 7.3, y1: 10.9, diep: 4, col: DAK, uit: 0.3 },
  pui: (c) => {
    // tegelvlak met deur (rechts van de pui) en bakstenen pijler
    const tegelHoles = [rect(c.s(3.85), 0.05, c.s(5.3), 2.55)];
    k.mat('pleister').slab(rect(c.s(3.55), 0, c.s(6.2), 3.3), 0, WALL, TEGEL, { holes: tegelHoles });
    k.mat('baksteen').slab(rect(c.s(6.2), 0, c.R - L0, 3.3), 0, WALL, BAK);
    k.mat('schrijnwerk').block(c.s(3.85) - 0.07, 0, WALL - 0.02, c.s(5.3) + 0.07, 2.62, WALL + 0.05, DONKER);
    k.block(c.s(3.95), 0, WALL + 0.05, c.s(5.2), 2.5, WALL + 0.09, '1c1f21');
    k.pane(c.s(4.575), 2.15, 3.2, 1.45, { z: WALL + 0.04, colour: DONKER, glass: '30352f', cols: 1, rows: 1, frame: 0.05, depth: 0.05 }); // bovenlicht
    // winkelpui: donkere achterwand, ijzeren zuilen, glas, gevlamde bovenlichten
    k.mat('schrijnwerk').block(c.L + L0, 0, WALL - 0.14, c.s(3.55), 3.3, WALL - 0.1, DONKER);
    for (const x of [0.12, 1.15, 2.1, 3.3]) k.block(c.s(x) - 0.1, 0, 0, c.s(x) + 0.1, 3.3, WALL + 0.12, '2b2b2d');
    for (const [x, w] of [[0.65, 0.9], [1.62, 0.8], [2.7, 1.0]]) {
      k.pane(c.s(x), 0.35, 2.45, w, { z: WALL - 0.04, colour: DONKER, glass: '5a6068', cols: 1, rows: 2, frame: 0.06, depth: 0.06 });
      k.pane(c.s(x), 2.55, 3.2, w, { z: WALL - 0.04, colour: DONKER, glass: '4a5448', cols: 3, rows: 1, frame: 0.05, depth: 0.05 }); // gevlamd bovenlicht
    }
    k.mat('natuursteen').block(c.L, 3.3, 0, c.R, 3.5, WALL + 0.1, '34363a'); // donkere gevelband boven de pui
  },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.04, 7.15, 0, c.R + 0.04, 7.4, WALL + 0.24, 'e1ded4');
    tandjes(c, 0.2, c.W - 0.2, 6.4, 'e1ded4');
    k.mat('baksteen').block(c.R - 0.35, 3.3, 0, c.R + 0.02, 7.1, WALL + 0.08, BAK); // pilaster rechts naar 35
  },
});

// ── Lage der A 34a, zuidgevel aan de Verlengde Visserstraat (7,4 m): witgetegelde begane grond met vier hoge zwarte kozijnen, deur en hoekpui, daarboven bakstenen
//    verdieping met hoge witte ramen (twee met geelgouden luikjes) en witte kroonlijst. Foto: Mapillary 532966324778429 (2020-05-29, 22 m, ± 70° grazend, zon) en
//    964122841026942 (2020-05-23); indeling geschat uit de grazende beelden, kleur = 33. ──
const g34z = gevel('0014100010942172', [-608.5, 83.3], [-602.4, 79.1]);
huis(k, {
  knoop: 'lda34a-zuid', W: g34z.breedte, mat: 'baksteen', col: BAK, eave: 7.2, winCol: WIT, glass: GLAS, sillCol: STEEN, puiH: 3.3,
  rows: [{ y0: 3.75, y1: 6.05, cols: [0.95, 2.75, 4.55, 6.35], w: 1.15, rows: 4, paneO: { colour: WIT, cols: 2 } }],
  cornice: { y: 6.7, col: 'e1ded4', big: 1.1, mat: 'pleister' },
  roof: { y0: 7.3, y1: 10.9, diep: 4, col: DAK, uit: 0.3 },
  pui: (c) => {
    const vensters = [[0.95, 1.45], [2.6, 1.5], [4.1, 1.15]];
    const holes = vensters.map(([x, w]) => rect(c.s(x) - w / 2, 0.8, c.s(x) + w / 2, 3.0));
    holes.push(rect(c.s(4.95), 0.05, c.s(5.95), 2.6)); // deur
    k.mat('pleister').slab(rect(c.L + L0, 0, c.s(6.15), 3.3), 0, WALL, TEGEL, { holes });
    for (const [x, w] of vensters) k.pane(c.s(x), 0.8, 3.0, w, { z: WALL - 0.05, colour: '1c1f21', glass: '4a525a', cols: 1, rows: 2, frame: 0.12, depth: 0.1, bar: 0.05 });
    k.mat('schrijnwerk').block(c.s(4.95) - 0.1, 0, WALL - 0.02, c.s(5.95) + 0.1, 2.7, WALL + 0.05, '1c1f21');
    k.block(c.s(5.05), 0, WALL + 0.05, c.s(5.85), 2.55, WALL + 0.09, '2a2e33');
    // hoekpui (donker) met glas en zuilen naar de oostgevel
    k.mat('schrijnwerk').block(c.s(6.15), 0, WALL - 0.14, c.R - L0, 3.3, WALL - 0.1, DONKER);
    for (const x of [6.15, 6.75, 7.3]) k.block(c.s(x) - 0.09, 0, 0, c.s(x) + 0.09, 3.3, WALL + 0.12, '2b2b2d');
    for (const x of [6.45, 7.02]) k.pane(c.s(x), 0.35, 2.45, 0.5, { z: WALL - 0.04, colour: DONKER, glass: '5a6068', cols: 1, rows: 2, frame: 0.05, depth: 0.06 });
    k.mat('natuursteen').block(c.L, 3.3, 0, c.R, 3.5, WALL + 0.1, '34363a');
  },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.04, 7.15, 0, c.R + 0.04, 7.4, WALL + 0.24, 'e1ded4');
    tandjes(c, 0.2, c.W - 0.2, 6.4, 'e1ded4');
    k.mat('baksteen').block(c.R - 0.35, 3.3, 0, c.R + 0.02, 7.1, WALL + 0.08, BAK); // hoek naar de oostgevel
  },
});

const delen = [
  { knoop: 'lda33-noord', bag: '0014100010925068', gevel: g33n },
  { knoop: 'lda33-oost', bag: '0014100010925068', gevel: g33o },
  { knoop: 'vv2-noord', bag: '0014100010949357', gevel: gv2 },
  { knoop: 'lda34a-oost', bag: '0014100010942172', gevel: g34d },
  { knoop: 'lda34a-zuid', bag: '0014100010942172', gevel: g34z },
];
save('verlengde-visserstraat-2', k, delen, { bron: 'docs/panden/verlengde-visserstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
