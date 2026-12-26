// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfsingel, plak 4 (docs/panden/turfsingel-4.md): 24 (24/26), 28, 25, 36, 27, 29.
// Even kant (24, 28, 36) kijkt naar het zuiden; oneven kant (25, 27, 29) naar het noorden. Links = gezien vanaf de straat.
// Bakken: node scripts/bake/turfsingel-4.mjs. Bronnen, gemeten kleuren, gezien/geschat: docs/panden/turfsingel-4.md.
import { createKit, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL, rect } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const ROOF = '3a3f44', WIN = 'e6e2d4', DARK = '1b2230';

// ── Turfsingel 24 (24/26; BAG 0014100010952033, 9,55 m; rijksmonument 18707, 1650): rode baksteen op lichte plint, bol kroonlijst, klokgevel-dakkapel, hoge trap met zwarte deur.
//    Kleur: Commons '20100906 Turfsingel 24-26 Groningen NL.jpg' (2010-09-06, CC BY-SA 3.0, zon): baksteen vak 346,1018,86,326 --zon → #73524b (gemeten, geen wb);
//    plint: 2010 lichtblauw (overbelicht), Mapillary 519638429043606 (2020-06, bewolkt) grijs vak 1673,724,159,50 → #7d8389 (geschat, bewolkt); wit/dakkapel #e6e2d4 geschat (overbelicht).
const g24 = gevel('0014100010952033', [34.7, -351.3], [43.5, -347.6]);
const BR24 = '73524b', PL24 = '7d8389';
const base24 = [0.68, 1.75, 2.74, 6.93, 7.8, 8.81];
huis(k, {
  knoop: 't24-voor', W: g24.breedte, mat: 'baksteen', col: BR24, eave: 4.25, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.1, y1: 0.85, cols: base24, w: 0.62, rows: 2, sill: false, paneO: { colour: WIN } },
    { y0: 1.7, y1: 3.8, cols: [0.9, 2.65, 6.9, 8.65], w: 1.17, rows: 4, paneO: { colour: DARK } },
    { y0: 1.0, y1: 3.9, cols: [4.75], w: 2.3, rows: 1, sill: false, paneO: { colour: WIN, glass: '1b1d1e', panel: 3.0, panelColour: '1c2224', transom: 3.25, cols: 3 } },
  ],
  cornice: { y: 4.25, col: WIN, big: 1.6 },
  roof: { y0: 4.7, y1: 7.9, diep: 6.5, col: ROOF, uit: 0.3 },
  extra: (c) => {
    // lichte plint (0–1,56 m) over de baksteen, met uitsparingen voor kelderramen en de deur
    k.mat('pleister').slab(rect(c.L, 0, c.R, 1.56), WALL - 0.02, WALL + 0.03, PL24, { holes: [...base24.map((x) => rect(c.s(x) - 0.31, 0.1, c.s(x) + 0.31, 0.85)), rect(c.s(4.75) - 1.15, 1.0, c.s(4.75) + 1.15, 1.56)] });
    // trap naar de deur
    for (let i = 0; i < 4; i++) k.mat('natuursteen').block(c.s(2.95), 0, WALL, c.s(6.5), 0.27 * (i + 1), WALL + 1.4 - 0.35 * i, '6b6f73');
    // klokgevel-dakkapel (wit) met twee ramen
    const cx = 4.75;
    k.mat('pleister').slab(rect(c.s(cx - 1.45), 4.25, c.s(cx + 1.45), 6.15), -0.05, WALL + 0.08, WIN,
      { holes: [-0.63, 0.63].map((d) => rect(c.s(cx + d) - 0.35, 4.55, c.s(cx + d) + 0.35, 5.95)) });
    k.slab(gableOutline('klok', { x0: c.s(cx - 1.45), x1: c.s(cx + 1.45), y0: 6.15, top: 8.3, neck: 0.9, waist: 0.9 }), -0.05, WALL + 0.08, WIN);
    for (const d of [-0.63, 0.63]) k.pane(c.s(cx + d), 4.55, 5.95, 0.7, { z: WALL - 0.04, frame: 0.06, colour: DARK, glass: '1d2328', cols: 2, rows: 3 });
    for (const x of [1.7, 9.0]) k.mat('baksteen').block(c.s(x) - 0.3, 4.4, -2.2, c.s(x) + 0.3, 7.7, -1.6, BR24); // schoorstenen
  },
});

// ── Turfsingel 28 (BAG 0014100010935144, 10,2 m; 1915; 21 appartementen): donkere baksteen, vier lagen. Alleen als buurpand van 24 gezien (Mapillary 519638429043606, 1273786263023147, 2020):
//    assen, ramen en hoogte geschat; kleur geschat #665558 (de meting 1438,341,27,137 gaf #868485 en is verworpen: raakte raam/lucht).
const g28 = gevel('0014100010935144', [43.5, -347.6], [52.7, -343.2]);
huis(k, {
  knoop: 't28-voor', W: g28.breedte, mat: 'baksteen', col: '665558', eave: 9.6, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.6, cols: [2.0, 4.6, 7.0], w: 1.4, rows: 3, paneO: { colour: WIN } },
    { y0: 0.1, y1: 2.7, cols: [9.0], w: 1.0, rows: 1, sill: false, paneO: { colour: '2a2a2a', panel: 2.0, panelColour: '2a2a2a' } },
    { y0: 3.9, y1: 6.0, cols: [1.3, 3.55, 5.8, 8.05], w: 1.15, rows: 4, paneO: { colour: WIN } },
    { y0: 6.7, y1: 8.8, cols: [1.3, 3.55, 5.8, 8.05], w: 1.15, rows: 4, paneO: { colour: WIN } },
  ],
  cornice: { y: 9.6, col: '9a948c', big: 1.2 },
  roof: { y0: 10.0, y1: 11.6, diep: 8, col: ROOF, uit: 0.25 },
});

// ── Turfsingel 25 (BAG 0014100010927590, 6,33 m; 1937; 12,95 m) en 27 (0014100010927591, 6,14 m; 1937): donkerrode baksteen, vier lagen, toegangspoort met boog (27).
//    Kleur: Mapillary 954948521944238 (2020-06, zon op de straat, gevel in schaduw) vak 1839,165,234,289 --schaduw --wb 1296,454,62,193 (witte gevel van nr. 29 in dezelfde schaduw) → #8b7772 (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #7d685f).
//    25 is niet apart gezien: zelfde kleur en bouwjaar, ramen geschat (zusterpand van 27).
const BR27 = '7d685f';
const g25 = gevel('0014100010927590', [41.9, -298.8], [47.9, -296.8]);
huis(k, {
  knoop: 't25-voor', W: g25.breedte, mat: 'baksteen', col: BR27, eave: 11.4, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.5, cols: [1.0, 5.3], w: 0.95, rows: 3, paneO: { colour: WIN } },
    { y0: 0.1, y1: 2.6, cols: [3.15], w: 1.1, rows: 1, sill: false, paneO: { colour: '2a2a2a', panel: 2.0, panelColour: '2a2a2a' } },
    { y0: 3.9, y1: 5.9, cols: [1.0, 3.15, 5.3], w: 0.85, rows: 4, paneO: { colour: WIN } },
    { y0: 6.7, y1: 8.7, cols: [1.0, 3.15, 5.3], w: 0.85, rows: 4, paneO: { colour: WIN } },
    { y0: 9.4, y1: 11.0, cols: [1.0, 3.15, 5.3], w: 0.85, rows: 3, paneO: { colour: WIN } },
  ],
  roof: { y0: 11.5, y1: 13.4, diep: 7, col: ROOF, uit: 0.25 },
  extra: (c) => { for (const y of [3.45, 6.25, 9.0]) k.mat('natuursteen').block(c.L, y, 0, c.R, y + 0.1, WALL + 0.04, '3a3d44'); },
});
{
  const g27 = gevel('0014100010927591', [47.9, -296.8], [53.7, -294.8]);
  const W = g27.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, ax = 3.6;
  k.node('t27-voor');
  const holes = [
    [[s(ax) - 1.2, 0], [s(ax) + 1.2, 0], ...k.roundTop(s(ax), 2.5, 2.4, { rise: 0.9, n: 8 }).reverse()],
    rect(s(1.0) - 0.45, 0.9, s(1.0) + 0.45, 2.5),
    ...[3.9, 6.7].flatMap((y) => [1.0, 3.0, 5.0].map((c) => rect(s(c) - 0.4, y, s(c) + 0.4, y + 2.0))),
    ...[1.0, 3.0, 5.0].map((c) => rect(s(c) - 0.4, 9.4, s(c) + 0.4, 11.0)),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, 11.4), 0, WALL, BR27, { holes });
  k.mat('schrijnwerk').block(s(ax) - 1.2, 0, -1.6, s(ax) + 1.2, 3.4, -1.5, '1b1b1b'); // donkere gang achter de poort
  for (let i = 0; i < 2; i++) k.mat('natuursteen').block(s(ax) - 1.2, 0, WALL, s(ax) + 1.2, 0.15 * (i + 1), WALL + 0.8 - 0.4 * i, '6b6f73');
  for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
    const x0 = s(ax) + sd * 1.25, x1 = s(ax) + sd * 1.85; // donkere natuurstenen blokken langs de boog
    k.mat('natuursteen').block(Math.min(x0, x1), 0.8 + i * 0.55, 0, Math.max(x0, x1), 1.15 + i * 0.55, WALL + 0.06, '30343a');
  }
  k.pane(s(1.0), 0.9, 2.5, 0.9, { z: WALL - 0.06, colour: WIN, glass: '1d2328', cols: 2, rows: 3 });
  for (const y of [3.9, 6.7]) for (const c of [1.0, 3.0, 5.0]) k.pane(s(c), y, y + 2.0, 0.8, { z: WALL - 0.06, colour: WIN, glass: '1d2328', cols: 1, rows: 4 });
  for (const c of [1.0, 3.0, 5.0]) k.pane(s(c), 9.4, 11.0, 0.8, { z: WALL - 0.06, colour: WIN, glass: '1d2328', cols: 1, rows: 3 });
  for (const y of [3.45, 6.25, 9.0]) k.mat('natuursteen').block(L, y, 0, R, y + 0.1, WALL + 0.04, '3a3d44');
  k.mat('dak').add([[L + 0.05, 11.5, WALL + 0.25], [R - 0.05, 11.5, WALL + 0.25], [R - 0.05, 13.4, -7], [L + 0.05, 13.4, -7], [L + 0.05, 11.5, -7], [R - 0.05, 11.5, -7]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], ROOF);
  var g27v = g27;
}

// ── Turfsingel 36 (BAG 0014100010930487, 22,2 m; 1966; 13,1 m): rode baksteen, blokvormig, vier lagen met rijen kleine vensters in donkerblauwe kozijnen.
//    Kleur: Mapillary 2881472875503191 (2020-06, bewolkt, schuin) vak 1503,230,90,340 --bewolkt → #826c61 (geschat, bewolkt). De zonmeting #6d594f (395422374838799) bleek de oostbuur van 38/40, niet 36, en is verworpen.
//    Vensterrijen (6 per laag) geschat uit schuine foto's; begane grond geschat.
const g36 = gevel('0014100010930487', [57.7, -347.3], [78, -338.2]);
const cols36 = [0, 1, 2, 3, 4, 5].map((i) => 2.0 + i * 3.6);
huis(k, {
  knoop: 't36-voor', W: g36.breedte, mat: 'baksteen', col: '826c61', eave: 12.6, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.5, cols: cols36, w: 1.1, rows: 3, paneO: { colour: '2b3550' } },
    { y0: 4.0, y1: 5.5, cols: cols36, w: 1.1, rows: 3, paneO: { colour: '2b3550' } },
    { y0: 7.1, y1: 8.6, cols: cols36, w: 1.1, rows: 3, paneO: { colour: '2b3550' } },
    { y0: 10.2, y1: 11.7, cols: cols36, w: 1.1, rows: 3, paneO: { colour: '2b3550' } },
  ],
  roof: { y0: 12.7, y1: 13.8, diep: 9, col: ROOF, uit: 0.2 },
});

// ── Turfsingel 29 (BAG 0014100010955894, 10,0 m; rijksmonument 18704, 1625; BAG h 4,07 klopt niet met de foto): gepleisterde gevel, twee omlijste ingangen, onder een dwars zadeldak.
//    Kleur: Commons 'Groningen Turfsingel 29.JPG' (2010-10, CC BY-SA 3.0 nl, bewolkt, schuin) vak 614,288,115,480 --bewolkt → #b7b4ad (geschat); deuren donkergroen, dak donker. Assen uit de schuine foto geschat.
const g29 = gevel('0014100010955894', [53.7, -294.8], [63.2, -291.7]);
huis(k, {
  knoop: 't29-voor', W: g29.breedte, mat: 'pleister', col: 'b7b4ad', eave: 7.4, winCol: WIN, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.6, cols: [3.7], w: 0.85, rows: 3, paneO: { colour: WIN } },
    { y0: 0.9, y1: 2.6, cols: [5.8, 7.4], w: 1.2, rows: 3, paneO: { colour: WIN } },
    { y0: 0.1, y1: 3.0, cols: [1.6, 9.0], w: 1.0, rows: 1, sill: false, paneO: { colour: WIN, panel: 2.2, panelColour: '2a3a33', transom: 2.35 } },
    { y0: 4.2, y1: 6.7, cols: [1.5, 3.5, 7.0, 8.4], w: 1.0, rows: 5, paneO: { colour: WIN } },
  ],
  cornice: { y: 7.4, col: WIN, big: 1.7 },
  roof: { y0: 7.9, y1: 10.5, diep: 8, col: ROOF, uit: 0.3 },
  extra: (c) => { for (const x of [1.6, 9.0]) k.mat('pleister').block(c.s(x) - 0.75, 3.05, 0, c.s(x) + 0.75, 3.3, WALL + 0.3, WIN); }, // deurkapjes
});

const g27 = g27v;
save('turfsingel-4', k, [
  { knoop: 't24-voor', bag: '0014100010952033', gevel: g24 },
  { knoop: 't28-voor', bag: '0014100010935144', gevel: g28 },
  { knoop: 't25-voor', bag: '0014100010927590', gevel: g25 },
  { knoop: 't36-voor', bag: '0014100010930487', gevel: g36 },
  { knoop: 't27-voor', bag: '0014100010927591', gevel: g27 },
  { knoop: 't29-voor', bag: '0014100010955894', gevel: g29 },
], { append: true, bron: 'Mapillary (CC BY-SA 4.0) en Wikimedia Commons (CC BY-SA 3.0): zie docs/panden/turfsingel-4.md' });
