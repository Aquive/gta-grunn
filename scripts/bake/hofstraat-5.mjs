// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hofstraat, plak 5: noordzijde (oneven kant is de zuidzijde; gevels kijken naar het zuiden; links = west): 32, 34, 36.
// Niet gebakken (geen bruikbare foto): 30, 21 (lange monumentale muur, alleen zeer schuin), 38 (zie docs/panden/hofstraat-5.md).
// Bakken: node scripts/bake/hofstraat-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/hofstraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, cornice, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328';
const CREME = 'f2ecdc'; // geschat: de zonbeschenen crèmemuren zijn op de foto overbelicht (36 % klemt), hex = bovengrens van het spellicht
const SALIE = '5a5e5f'; // pilasters nr. 34, gemeten: Mapillary 947802715985297 vak 1140,600,35,230 --zon
const DEUR = '2c201f'; // deur nr. 34, gemeten: idem vak 1225,660,70,190 --zon
const BLAUWGRIJS = '5f6c84'; // kozijnen nr. 36, gemeten: idem vak 1740,600,10,200 --zon
const DEUR36 = '382923'; // deur nr. 36, gemeten: idem vak 1488,650,50,200 --zon
const BAK32 = 'e4c1a5'; // baksteen nr. 32, gemeten: idem vak 818,300,26,150 --zon (9 % overbelicht: ondergrens)
const DAK = '9a5a42'; // dakpan nr. 34/36: geschat (meting 21 % overbelicht)

/** Zonnescherm: schuin vlak van de dakrand van het raam naar voren en omlaag. */
const scherm = (x0, x1, yTop, yLip, uit, col) =>
  k.mat('schrijnwerk').add([[x0, yTop, WALL + 0.03], [x1, yTop, WALL + 0.03], [x1, yLip, WALL + uit], [x0, yLip, WALL + uit]], [[0, 1, 2, 3]], col);

// ── Hofstraat 32 (BAG 0014100010934586, 7,05 m, BAG h 10,22; 1915): bruine/oranjebruine baksteen met crème banden, boogjes met crème sluitstenen boven de ramen en crème tandjes onder de borstwering; begane grond: twee ramen links, rechts een crème omlijsting met twee zwart-groene deuren met bovenlicht en een wit paneel ertussen; vier ramen boven (de rechterste twee open), kroonlijst, bakstenen dakkapel.
//    Kleur gemeten: Mapillary 947802715985297 (2018-09-04), baksteen vak 818,300,26,150 --zon → #e4c1a5 (9 % overbelicht, ondergrens); geen wb (geen wit vak in dezelfde zon dat niet klemt).
//    Schuin gezien (±35°, links ver weg): x-posities uit de fracties van de gevelbreedte, hoogtes uit de deurhoogte (2,35 m), dus geschat ±0,2 m. ──
const g32 = gevel('0014100010934586', [70, -217.4], [77, -216.6]);
huis(k, {
  knoop: 'hf32-voor', W: g32.breedte, mat: 'baksteen', col: BAK32, eave: 8.3, winCol: CREME, glass: GLAS,
  rows: [
    { y0: 0.75, y1: 3.0, cols: [1.03], w: 0.95, rows: 4, paneO: { colour: '2a2f33' } },
    { y0: 0.9, y1: 3.0, cols: [2.4], w: 1.1, rows: 3, paneO: { colour: '2a2f33' } },
    { y0: 4.75, y1: 6.95, cols: [1.03, 2.5, 4.05, 5.85], w: 0.9, rows: 4, paneO: { colour: CREME } },
  ],
  cornice: { y: 8.3, col: CREME, big: 1.4 },
  roof: { y0: 8.7, y1: 10.2, diep: 8, col: '6a6a70', uit: 0.25 },
  extra: (c) => {
    // crème belt-lijst onder de verdieping met tandjes, en crème sluitstenen boven de verdiepingsramen
    cornice(k, c.L, c.R, 4.35, CREME, 0.7);
    for (let x = 0.5; x < c.W - 0.3; x += 0.75) k.mat('pleister').block(c.s(x) - 0.1, 3.75, 0, c.s(x) + 0.1, 4.1, WALL + 0.05, CREME);
    for (const x of [1.03, 2.5, 4.05, 5.85]) k.mat('pleister').block(c.s(x) - 0.12, 7.0, 0, c.s(x) + 0.12, 7.45, WALL + 0.06, CREME);
    // entreepartij: crème omlijsting met twee deuren en bovenlichten, wit paneel ertussen
    k.mat('pleister').block(c.s(3.4), 0, 0, c.s(6.97), 3.4, WALL + 0.04, CREME);
    k.pane(c.s(4.45), 0.0, 2.4, 0.95, { z: WALL + 0.02, colour: '1f2a26', glass: '1a2020', cols: 1, rows: 3, frame: 0.07, depth: 0.06 });
    k.pane(c.s(4.45), 2.5, 3.25, 0.95, { z: WALL + 0.02, colour: '1f2a26', glass: GLAS, cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    k.pane(c.s(6.45), 0.0, 2.4, 0.95, { z: WALL + 0.02, colour: '1f2a26', glass: '1a2020', cols: 1, rows: 3, frame: 0.07, depth: 0.06 });
    k.pane(c.s(6.45), 2.5, 3.25, 0.95, { z: WALL + 0.02, colour: '1f2a26', glass: GLAS, cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    // dakkapel (baksteen, wit kozijn): vlak op de dakrand
    k.mat('baksteen').block(c.s(2.85), 8.3, 0, c.s(4.65), 10.25, WALL + 0.1, BAK32);
    k.pane(c.s(3.75), 8.65, 9.95, 1.0, { z: WALL + 0.11, colour: CREME, glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.05 });
    k.mat('dak').block(c.s(2.75), 10.25, 0, c.s(4.75), 10.42, WALL + 0.3, '6a6a70');
  },
});

// ── Hofstraat 34 (BAG 0014100010934585, 5,70 m, BAG h 8,5; gemeentelijk monument, 1700): crème gepleisterd, begane grond met vier salie-grijze pilasters en crème velden, twee ramen met zwarte roeden en crème omlijsting, rechts een houten (roodbruine) deur met donker bovenlicht in witte omlijsting; verdieping met drie ramen (zwart kader, gordijnen), kroonlijst, pannendak met dakkapel met kleine gevel.
//    Kleur gemeten: Mapillary 947802715985297 (2018-09-04): pilasters vak 1140,600,35,230 --zon → #5a5e5f; deur vak 1225,660,70,190 → #2c201f; crème muur overbelicht (36 % klemt) → geschat (#f2ecdc). Geen wb.
//    Bijna frontaal gezien (≈ 94 px/m uit de BAG-breedte), hoogtes uit de deur (2,4 m). ──
const g34 = gevel('0014100010934585', [77, -216.6], [82.7, -215.7]);
huis(k, {
  knoop: 'hf34-voor', W: g34.breedte, mat: 'pleister', col: CREME, eave: 7.0, winCol: '1d1d1f', glass: GLAS,
  rows: [
    { y0: 0.72, y1: 3.0, cols: [0.88], w: 0.96, rows: 4, paneO: { colour: '1d1d1f', frame: 0.06 } },
    { y0: 0.72, y1: 3.0, cols: [2.43], w: 1.1, rows: 4, paneO: { colour: '1d1d1f', frame: 0.06 } },
    { y0: 3.6, y1: 5.5, cols: [0.9], w: 0.95, rows: 3, paneO: { colour: '1d1d1f', frame: 0.06 } },
    { y0: 3.8, y1: 5.9, cols: [2.55], w: 1.05, rows: 3, paneO: { colour: '1d1d1f', frame: 0.06 } },
    { y0: 4.0, y1: 6.2, cols: [4.5], w: 1.2, rows: 3, paneO: { colour: '1d1d1f', frame: 0.06 } },
  ],
  cornice: { y: 7.0, col: CREME, big: 1.3 },
  roof: { y0: 7.4, y1: 8.4, diep: 8.5, col: DAK, uit: 0.3 },
  extra: (c) => {
    // salie-grijze pilasters (begane grond) en crème belt-lijst
    for (const [a, b] of [[0, 0.38], [1.4, 1.78], [3.0, 3.5], [5.18, 5.7]]) k.mat('pleister').block(c.s(a), 0, 0, c.s(b), 3.7, WALL + 0.05, SALIE);
    cornice(k, c.L, c.R, 3.7, CREME, 0.8);
    // witte omlijsting rond de deur, deur roodbruin met bovenlicht
    k.mat('schrijnwerk').block(c.s(3.54), 0, WALL, c.s(5.06), 3.5, WALL + 0.05, 'f4f1e8');
    k.block(c.s(3.86), 0, WALL + 0.05, c.s(4.87), 2.42, WALL + 0.09, DEUR);
    k.pane(c.s(4.3), 2.55, 3.4, 1.3, { z: WALL + 0.06, colour: 'f4f1e8', glass: '3a4a52', cols: 1, rows: 1, frame: 0.06, depth: 0.05 });
    // dakkapel met kleine gevel
    k.mat('pleister').block(c.s(1.6), 7.0, 0, c.s(3.5), 9.0, WALL + 0.1, CREME);
    k.pane(c.s(2.55), 7.35, 8.7, 1.0, { z: WALL + 0.11, colour: 'f4f1e8', glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.05 });
    k.mat('pleister').add([[c.s(1.5), 9.0, WALL + 0.25], [c.s(3.6), 9.0, WALL + 0.25], [c.s(2.55), 9.7, WALL + 0.1], [c.s(1.5), 9.0, -0.4], [c.s(3.6), 9.0, -0.4]], [[0, 1, 2], [3, 0, 2]], CREME);
    k.mat('dak').add([[c.s(1.5), 9.0, WALL + 0.25], [c.s(2.55), 9.7, WALL + 0.1], [c.s(2.55), 9.7, -0.6], [c.s(1.5), 9.0, -0.6]], [[0, 1, 2, 3]], DAK);
    k.mat('dak').add([[c.s(3.6), 9.0, WALL + 0.25], [c.s(3.6), 9.0, -0.6], [c.s(2.55), 9.7, -0.6], [c.s(2.55), 9.7, WALL + 0.1]], [[0, 1, 2, 3]], DAK);
  },
});

// ── Hofstraat 36 (BAG 0014100010906489, 6,15 m, BAG h 8,85; 1850; in dit pand zit de benedenverdieping van de Tibbetoren, niet zichtbaar): crème gepleisterd met rustica-voegen, blauwgrijze omlijstingen; begane grond: brede houten deur met glas-in-lood bovenlicht (groen) links, groot raam met geel/bruin glas-in-lood bovenlicht rechts; verdieping twee hoge ramen met glas-in-lood bovenlicht en rood-bruin gestreepte zonneschermen; kroonlijst.
//    Kleur gemeten: Mapillary 947802715985297: kozijn vak 1740,600,10,200 --zon → #5f6c84; deur vak 1488,650,50,200 → #382923; scherm vak 1750,60,30,40 → #624f54; crème muur overbelicht → geschat.
//    Frontaal (rechterrand van de foto): 117 px/m uit de deurhoogte 2,3 m; geschat dat de gevel rechts doorloopt tot de BAG-breedte (de foto breekt af op ±5,5 m). ──
const g36 = gevel('0014100010906489', [82.7, -215.8], [88.8, -215]);
const LIJST = '5f6c84', LOOD = '4a5a4e', GEEL = 'a48a4a', SCHERM = '624f54';
huis(k, {
  knoop: 'hf36-voor', W: g36.breedte, mat: 'pleister', col: CREME, eave: 7.4, winCol: 'f4f1e8', glass: GLAS,
  rows: [
    { y0: 4.05, y1: 6.0, cols: [1.3], w: 1.35, rows: 3, sill: false, paneO: { colour: 'f4f1e8' } },
    { y0: 4.3, y1: 6.0, cols: [3.8], w: 1.55, rows: 3, sill: false, paneO: { colour: 'f4f1e8' } },
    { y0: 0.68, y1: 2.45, cols: [3.8], w: 1.55, rows: 3, sill: false, paneO: { colour: 'f4f1e8' } },
  ],
  cornice: { y: 7.4, col: CREME, big: 1.2 },
  roof: { y0: 7.8, y1: 8.9, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    cornice(k, c.L, c.R, 3.85, CREME, 0.8);
    // blauwgrijze omlijstingen (deur en ramen), glas-in-lood bovenlichten
    const lijst = (xc, w, y0, y1, d = 0.16) => { // omlijsting als vier stroken (de ramen blijven open)
      const a = c.s(xc) - w / 2, b = c.s(xc) + w / 2, z1 = WALL + 0.045, m = k.mat('schrijnwerk');
      m.block(a, y0, WALL, a + d, y1, z1, LIJST); m.block(b - d, y0, WALL, b, y1, z1, LIJST);
      m.block(a + d, y1 - d, WALL, b - d, y1, z1, LIJST); if (y0 > 1) m.block(a + d, y0, WALL, b - d, y0 + d, z1, LIJST);
    };
    lijst(1.37, 1.9, 0, 3.55); lijst(3.8, 1.9, 0.5, 3.6);
    lijst(1.31, 1.7, 4.0, 6.85); lijst(3.78, 1.9, 4.2, 6.9);
    k.block(c.s(1.37) - 0.77, 0.1, WALL + 0.045, c.s(1.37) + 0.77, 2.42, WALL + 0.09, DEUR36); // houten deur
    k.pane(c.s(1.37), 2.5, 3.4, 1.55, { z: WALL + 0.05, colour: LIJST, glass: LOOD, cols: 6, rows: 3, frame: 0.05, depth: 0.04, bar: 0.02 });
    k.pane(c.s(3.8), 2.5, 3.5, 1.55, { z: WALL + 0.05, colour: LIJST, glass: GEEL, cols: 6, rows: 3, frame: 0.05, depth: 0.04, bar: 0.02 });
    k.pane(c.s(1.3), 6.05, 6.8, 1.35, { z: WALL + 0.05, colour: LIJST, glass: '6e7a6a', cols: 6, rows: 3, frame: 0.05, depth: 0.04, bar: 0.02 });
    k.pane(c.s(3.78), 6.05, 6.85, 1.55, { z: WALL + 0.05, colour: LIJST, glass: '6e7a6a', cols: 6, rows: 3, frame: 0.05, depth: 0.04, bar: 0.02 });
    scherm(c.s(1.3) - 0.9, c.s(1.3) + 0.9, 7.0, 6.2, 0.7, SCHERM);
    scherm(c.s(3.78) - 1.0, c.s(3.78) + 1.0, 7.05, 6.25, 0.7, SCHERM);
  },
});

save('hofstraat-5', k, [
  { knoop: 'hf32-voor', bag: '0014100010934586', gevel: g32 },
  { knoop: 'hf34-voor', bag: '0014100010934585', gevel: g34 },
  { knoop: 'hf36-voor', bag: '0014100010906489', gevel: g36 },
], { bron: 'docs/panden/hofstraat-5.md', append: true });
