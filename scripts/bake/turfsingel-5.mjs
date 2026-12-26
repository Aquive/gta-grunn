// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfsingel, plak 5 (docs/panden/turfsingel-5.md): 31, 33, 33-1, 35, 38/40, 37. Oneven kant kijkt naar het noorden (links = oost), 38/40 naar het zuiden.
// Bakken: node scripts/bake/turfsingel-5.mjs. Bronnen, gemeten kleuren, gezien/geschat: docs/panden/turfsingel-5.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const ROOF = '3a3f44', WIN = 'e6e2d4', DARK = '1b2230';

// ── Turfsingel 31 (BAG 0014100010930266, 7,2 m; 1910): donkere baksteen, zwarte begane grond met twee deuren, hoge ramen met witte omlijsting.
//    Kleur: Commons 'Groningen Turfsingel 29.JPG' (2010-10, bewolkt; linkerbuur) vak 461,115,105,576 --bewolkt → #655755 (geschat, bewolkt). Alleen een fragment gezien: assen/ramen geschat.
const g31 = gevel('0014100010930266', [63.2, -291.7], [70.1, -289.6]);
huis(k, {
  knoop: 't31-voor', W: g31.breedte, mat: 'baksteen', col: '655755', eave: 9.4, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.1, y1: 2.6, cols: [2.0, 4.2], w: 1.1, rows: 1, sill: false, paneO: { colour: '2a2c2e', panel: 2.0, panelColour: '2a2c2e' } },
    { y0: 3.4, y1: 5.5, cols: [1.9, 5.2], w: 1.3, rows: 4, paneO: { colour: WIN } },
    { y0: 6.2, y1: 8.3, cols: [1.9, 5.2], w: 1.3, rows: 4, paneO: { colour: WIN } },
  ],
  cornice: { y: 9.4, col: WIN, big: 1.1 },
  roof: { y0: 9.8, y1: 11.2, diep: 7, col: ROOF, uit: 0.25 },
  extra: (c) => k.mat('pleister').slab(rect(c.L, 0, c.R, 3.0), WALL - 0.02, WALL + 0.03, '2a2c2e', { holes: [2.0, 4.2].map((x) => rect(c.s(x) - 0.55, 0.1, c.s(x) + 0.55, 2.6)) }),
});

// ── Turfsingel 33 (BAG 0014100010948853, 5,3 m; 1929) en 33-1 (0014100010934584, 5,8 m; 1934; horeca): 33 = donkere baksteen met breed wit raam, 33-1 = rode baksteen, glazen pui met blauw zonnescherm.
//    Kleur: Mapillary 317412066410589 (2020-06, gevel in schaduw): 33 vak 1910,1053,110,123 --schaduw --wb 1628,690,12,230 (wit kozijn) → #75645e (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #615048); 33-1 vak 1555,700,18,300 --schaduw --wb (idem) → #cc7d6f (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #a16354) (smal vak).
//    Naam 'Da Vinci' (Commons 'Turfsingel 35.jpg', 2017-03): niet in OSM, mogelijk verouderd; bord geschat. Verdiepingen van 33 en 33-1 geschat.
const g33 = gevel('0014100010948853', [70, -289.4], [75, -287.7]);
huis(k, {
  knoop: 't33-voor', W: g33.breedte, mat: 'baksteen', col: '615048', eave: 8.9, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 2.9, cols: [1.9], w: 2.6, rows: 2, sill: false, paneO: { colour: WIN, cols: 3, transom: 2.4, top: { cols: 3, rows: 1 } } },
    { y0: 4.0, y1: 6.0, cols: [1.9], w: 2.6, rows: 2, sill: false, paneO: { colour: WIN, cols: 3, transom: 5.2, top: { cols: 3, rows: 1 } } },
    { y0: 6.8, y1: 8.3, cols: [1.9, 4.2], w: 0.95, rows: 3, paneO: { colour: WIN } },
  ],
  roof: { y0: 9.0, y1: 10.4, diep: 7, col: ROOF, uit: 0.2 },
});
const g331 = gevel('0014100010934584', [75, -287.7], [80.5, -285.9]);
huis(k, {
  knoop: 't331-voor', W: g331.breedte, mat: 'baksteen', col: 'a16354', eave: 6.3, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.6, y1: 2.9, cols: [2.4], w: 4.0, rows: 1, sill: false, paneO: { colour: '2a2a2a', cols: 4, transom: 2.4, top: { cols: 4, rows: 1 } } },
    { y0: 0.1, y1: 2.6, cols: [5.1], w: 1.0, rows: 1, sill: false, paneO: { colour: '2a2a2a', panel: 1.9, panelColour: '2a2a2a' } },
    { y0: 3.7, y1: 5.5, cols: [1.6, 4.2], w: 1.1, rows: 3, paneO: { colour: WIN } },
  ],
  roof: { y0: 6.4, y1: 7.8, diep: 7, col: ROOF, uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk').add([[c.L + 0.3, 3.5, WALL], [c.R - 0.3, 3.5, WALL], [c.R - 0.3, 2.8, WALL + 0.9], [c.L + 0.3, 2.8, WALL + 0.9]], [[0, 1, 2, 3], [3, 2, 1, 0]], '1f3a63'); // blauw zonnescherm
    merkUithang(k, 'Da Vinci', { x: c.s(0.2), y: 3.0, z: WALL, w: 0.8, h: 0.6 });
  },
});

// ── Turfsingel 35 (BAG 0014100010927592, 5,4 m; 1880; gemeentelijk monument): grijs gestucte gevel met rustica-voegen, twee hoge ramen, begane grond met twee grote ramen en zwarte deur, kroonlijst met consoles, dakkapel.
//    Kleur: Commons 'Turfsingel 35.jpg' (2017-03-11, CC BY-SA 4.0, noordgevel in schaduw onder zonnige hemel): stuc vak 206,823,206,549 --schaduw → #b4b5b7 in schaduw maar de hex clipt (#ffffff): geschat #dad9d3; kroonlijst #ceccc0 (idem geschat #e8e4cf); kozijnen donkerblauw/zwart geschat.
const g35 = gevel('0014100010927592', [80.6, -286.1], [85.7, -284.3]);
huis(k, {
  knoop: 't35-voor', W: g35.breedte, mat: 'pleister', col: 'dad9d3', eave: 7.6, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.61, y1: 3.25, cols: [1.07, 2.92], w: 1.26, rows: 3, paneO: { colour: DARK, transom: 2.45, top: { cols: 2, rows: 2 } } },
    { y0: 0.1, y1: 3.3, cols: [4.53], w: 0.84, rows: 1, sill: false, paneO: { colour: '15181a', panel: 2.3, panelColour: '15181a', transom: 2.45 } },
    { y0: 4.19, y1: 6.37, cols: [1.54, 3.64], w: 1.2, rows: 3, paneO: { colour: DARK, transom: 5.6, top: { cols: 4, rows: 2 } } },
  ],
  cornice: { y: 7.6, col: 'e8e4cf', big: 1.5 },
  roof: { y0: 8.1, y1: 9.9, diep: 7, col: ROOF, uit: 0.25 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 3.7, 0, c.R, 3.8, WALL + 0.04, 'c4c3bd');                              // cordonlijst
    k.block(c.L - 0.02, 6.55, 0, c.R + 0.02, 7.6, WALL + 0.06, 'e8e4cf');                                 // fries onder de kroonlijst
    for (const x of [0.3, 5.1]) k.mat('pleister').block(c.s(x) - 0.15, 6.6, WALL + 0.06, c.s(x) + 0.15, 7.6, WALL + 0.25, 'c9ad4a'); // consoles
    k.mat('pleister').block(c.s(0.4), 8.1, 0, c.s(5.0), 9.2, WALL + 0.1, 'e8e4cf');                       // dakkapel
    for (const x of [1.1, 2.7, 4.3]) k.pane(c.s(x), 8.35, 8.95, 0.9, { z: WALL + 0.05, colour: DARK, glass: '1d2328', cols: 2, rows: 1, frame: 0.05 });
  },
});

// ── Turfsingel 37 (BAG 0014100010941638, 7,43 m: gevel van hoek tot hoek; 1625, gemeentelijk monument): rode baksteen met okergele banden, wit fries onder de kroonlijst, twee grote ramen en een dubbele deur met smeedijzeren paneel, rechts een ovaal bovenlicht.
//    Kleur: Commons 'Turfsingel 37.jpg' (2017-03-11, CC BY-SA 4.0, noordgevel in schaduw onder zonnige hemel): baksteen vak 991,948,110,268 --schaduw → #e9b69c (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #b68573); oker vak 1512,792,180,408 --schaduw → #ffffb7 (clipt; geschat #f0e6a8); wit (clipt) geschat #e6e2d4. Frontaal gezien (≈ 89 px/m).
const g37 = gevel('0014100010941638', [85.7, -284.3], [92.8, -282.1]);
const OKER = 'f0e6a8';
huis(k, {
  knoop: 't37-voor', W: g37.breedte, mat: 'baksteen', col: 'b68573', eave: 7.0, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.1, y1: 3.1, cols: [1.43], w: 1.2, rows: 1, sill: false, paneO: { colour: '1b1b1e', panel: 2.4, panelColour: '1b1b1e', transom: 2.5 } },
    { y0: 0.79, y1: 3.19, cols: [3.13, 5.07], w: 1.19, rows: 3, paneO: { colour: DARK, transom: 2.5, top: { cols: 2, rows: 2 } } },
    { y0: 0.1, y1: 2.5, cols: [6.75], w: 0.8, rows: 1, sill: false, paneO: { colour: '1f2225', panel: 2.3, panelColour: '1f2225' } },
    { y0: 4.14, y1: 6.47, cols: [1.43, 3.13, 5.07], w: 1.15, rows: 3, paneO: { colour: DARK, transom: 5.6, top: { cols: 3, rows: 2 } } },
  ],
  roof: { y0: 8.6, y1: 9.8, diep: 8, col: ROOF, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister');
    for (const y of [3.35, 3.6, 6.65]) k.block(c.L, y, 0, c.R, y + 0.14, WALL + 0.05, OKER);           // okerbanden
    k.block(c.s(6.25), 4.2, 0, c.s(7.1), 6.6, WALL + 0.05, OKER);                                          // ovaal paneel rechts
    k.block(c.s(6.2), 2.55, 0, c.s(7.3), 3.7, WALL + 0.1, OKER);                                           // omlijsting ovaal bovenlicht
    k.block(c.L - 0.05, 7.0, 0, c.R + 0.05, 8.5, WALL + 0.12, WIN);                                        // wit fries met kroonlijst
    k.block(c.L - 0.15, 8.3, 0, c.R + 0.15, 8.6, WALL + 0.4, WIN);
    for (const x of [1.43, 3.13, 5.07]) k.block(c.s(x) - 0.65, 6.5, 0, c.s(x) + 0.65, 6.65, WALL + 0.07, OKER);
  },
});

// ── Turfsingel 38/40 (BAG 0014100010925426, 1995; 14,7 m): woonblok in oranje stuc met gebogen balkons, begane grond met grijze kolommen en glazen winkelpuien (o.a. scooterwinkel); kijkt naar het zuiden.
//    Kleur: Mapillary 395422374838799 (2020-06, zon) vak 1463,556,146,88 --zon → #d99f83 (balkonrand); donkere achterwand = baksteen van nr. 36 (#826c61, geschat). Twee gevelstukken (13,0 en 12,0 m); de oostkant en de gebogen hoek zijn niet gemodelleerd.
const OR = 'd99f83';
function blok(naam, g) {
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.node(naam);
  const cs = []; for (let c = 1.6; c < W - 0.8; c += 3.0) cs.push(c);
  const holes = cs.flatMap((c) => [3.9, 7.0, 10.1].map((y) => rect(s(c) - 0.85, y + 0.15, s(c) + 0.85, y + 2.5)));
  k.mat('baksteen').slab(rect(L, 3.8, R, 14.0), 0, WALL, '826c61', { holes });
  k.mat('pleister').slab(rect(L, 0, R, 3.8), 0, WALL, '575d63');                                       // donkere gesloten achterwand begane grond
  for (const c of cs) for (const y of [3.9, 7.0, 10.1]) k.pane(s(c), y + 0.15, y + 2.5, 1.7, { z: WALL - 0.06, colour: '2a3a6a', glass: '1d2328', cols: 2, rows: 2 });
  for (let c = 0.4; c < W; c += 3.2) k.mat('natuursteen').block(s(c) - 0.2, 0, 1.2, s(c) + 0.2, 3.8, 1.6, '8a93a3'); // kolommen
  for (const c of cs.filter((_, i) => i % 2 === 0)) k.pane(s(c + 0.2), 0.5, 3.0, 2.6, { z: WALL + 0.02, colour: '2a2e33', glass: '20282c', cols: 2, rows: 1, transom: 2.5 });
  for (const y of [3.8, 6.9, 10.0, 13.0]) k.mat('pleister').block(L - 0.1, y, 0, R + 0.1, y + 0.35, 1.7, OR);   // balkonvloeren
  for (const y of [3.8, 6.9, 10.0]) k.block(L - 0.1, y + 0.35, 1.5, R + 0.1, y + 1.2, 1.65, OR);               // borstweringen
  k.mat('pleister').block(L, 13.35, 0, R, 14.7, 0.4, OR);                                                      // opbouw
  k.mat('dak').add([[L, 14.7, 0.4], [R, 14.7, 0.4], [R, 14.8, -6], [L, 14.8, -6]], [[0, 1, 2, 3]], ROOF);
}
const g38a = gevel('0014100010925426', [86.9, -332.4], [98.8, -327.1]);
const g38b = gevel('0014100010925426', [98.8, -327.1], [109.4, -321.5]);
blok('t38a-voor', g38a);
blok('t38b-voor', g38b);

save('turfsingel-5', k, [
  { knoop: 't31-voor', bag: '0014100010930266', gevel: g31 },
  { knoop: 't33-voor', bag: '0014100010948853', gevel: g33 },
  { knoop: 't331-voor', bag: '0014100010934584', gevel: g331 },
  { knoop: 't35-voor', bag: '0014100010927592', gevel: g35 },
  { knoop: 't38a-voor', bag: '0014100010925426', gevel: g38a },
  { knoop: 't38b-voor', bag: '0014100010925426', gevel: g38b },
  { knoop: 't37-voor', bag: '0014100010941638', gevel: g37 },
], { append: true, bron: 'Mapillary (CC BY-SA 4.0) en Wikimedia Commons (CC BY-SA 3.0/4.0): zie docs/panden/turfsingel-5.md' });
