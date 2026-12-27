// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Marktstraat, plak 3. Noordwand (oneven, gevels kijken naar het zuiden; links = west): 19, 17, 15. Zuidwand (even, gevels kijken naar het noorden; links = oost): 16, 18.
// BAG 0014100010949456 (zuidwand, 14,8 m, 1898) is niet gebakken: geen foto.
// Bakken: node scripts/bake/marktstraat-3.mjs. Bronnen, maten, gemeten kleuren en gezien/geschat: docs/panden/marktstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'e9e6dd';

/** Hoge witte kroonlijst: lagen [uitsteek, hoogte] schalen mee met de totale hoogte h. */
const kroon = (c, y, h, col = WIT, diep = 1) => k.mat('pleister').ledge(c.L - 0.1, c.R + 0.1, y,
  steppedProfile([[0.1 * diep, 0.14 * h], [0.22 * diep, 0.14 * h], [0.34 * diep, 0.22 * h], [0.46 * diep, 0.5 * h]], WALL), col, { ends: true });
/** Witte omlijsting (stijlen + latei) rond een raam. */
const omlijst = (c, x, y0, y1, w, col = WIT, d = 0.09, t = 0.1) => {
  k.mat('pleister');
  k.block(c.s(x) - w / 2 - d, y0, WALL - 0.01, c.s(x) - w / 2, y1 + d, WALL + 0.05, col);
  k.block(c.s(x) + w / 2, y0, WALL - 0.01, c.s(x) + w / 2 + d, y1 + d, WALL + 0.05, col);
  k.block(c.s(x) - w / 2 - d, y1, WALL - 0.01, c.s(x) + w / 2 + d, y1 + d + t, WALL + 0.05, col);
};
/** Dakkapel (vlakke zijwangen, front met raam, kapje). */
const kapel = (c, x, y0, y1, w, col, frame, glass, dak, diep = 1.4) => {
  k.mat('baksteen').block(c.s(x) - w / 2 - 0.15, y0, -diep, c.s(x) + w / 2 + 0.15, y1, WALL + 0.1, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.11, colour: frame, glass, cols: 2, rows: 3, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.25, y1, -diep, c.s(x) + w / 2 + 0.25, y1 + 0.16, WALL + 0.3, dak);
};

// ── Marktstraat 15 (BAG 0014100010942228, 5,2 m, BAG h 8,69; 1650): geelbruine baksteen, drie assen, brede witte kroonlijst, leien schilddak met één dakkapel (stenen schoorsteen). Deur links (donkergroen), twee hoge ramen, boven drie ramen; naast de gevel een losse poort (niet in de BAG).
//    Kleur gemeten: Commons 'Groningen - Marktstraat 15.jpg' (hardscarf, 2018-05-12 11:51, CC BY-SA 3.0; ProPhoto → sRGB), zonbeschenen muur vak 1033,1190,115,500 --zon → #8b6658 (gemiddeld #ab7e66; 1 % overbelicht niet; wit kozijn 427,1180,16,380 neutraal #e6e5e4, 17 % overbelicht → geen wit anker, geen wb nodig). Deur vak 1620,2030,120,250 --zon → #2c363a. Rest geschat.
//    Frontaal gezien (126,5 px/m in de verkleinde foto: wand 658 px = 5,2 m). ──
const g15 = gevel('0014100010942228', [-207.6, -350.1], [-212, -347.3]);
const BR15 = '8b6658', DAK15 = '454a52', GROEN = '2c363a';
huis(k, {
  knoop: 'm15-voor', W: g15.breedte, mat: 'baksteen', col: BR15, eave: 6.5, winCol: GROEN, glass: '1d2328',
  rows: [
    { y0: 0.8, y1: 3.35, cols: [2.51, 4.09], w: 1.0, rows: 4, sill: false, paneO: { colour: GROEN, cols: 1 } },
    { y0: 4.05, y1: 5.97, cols: [1.05, 2.51, 4.08], w: 1.0, rows: 3, sill: false, paneO: { colour: GROEN, cols: 1 } },
  ],
  cornice: null,
  roof: { y0: 7.6, y1: 10.0, diep: 3.2, col: DAK15, uit: 0.45 },
  extra: (c) => {
    for (const x of [2.51, 4.09]) omlijst(c, x, 0.8, 3.35, 1.0);
    for (const x of [1.05, 2.51, 4.08]) omlijst(c, x, 4.05, 5.97, 1.0);
    k.mat('natuursteen'); for (const x of [2.51, 4.09]) k.block(c.s(x) - 0.65, 0.7, WALL - 0.01, c.s(x) + 0.65, 0.8, WALL + 0.09, 'b8b7b2');
    for (const x of [1.05, 2.51, 4.08]) k.block(c.s(x) - 0.65, 3.95, WALL - 0.01, c.s(x) + 0.65, 4.05, WALL + 0.09, 'b8b7b2');
    // deur links met bovenlicht (groen, wit omlijst)
    omlijst(c, 1.02, 0.0, 3.3, 0.95);
    k.mat('schrijnwerk').block(c.s(1.02) - 0.42, 0.0, WALL - 0.02, c.s(1.02) + 0.42, 2.45, WALL + 0.05, GROEN);
    k.pane(c.s(1.02), 2.5, 3.25, 0.84, { z: WALL - 0.04, colour: GROEN, glass: '1d2328', cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen').block(c.L, 0.0, 0, c.R, 0.3, WALL + 0.05, '8a8c8c'); // grijze plint
    kroon(c, 6.5, 1.2, WIT, 1.3);
    kapel(c, 2.6, 7.9, 9.3, 1.0, WIT, GROEN, '1d2328', DAK15, 2.0);
  },
});

// ── Marktstraat 17 (BAG 0014100010956509, 15,3 m, BAG h 13,02; rijksmonument 18550, midden 19e eeuw): vijf traveeën, drie lagen, donkere baksteen tussen hoge witte hoekpilasters, witte kroonlijst, leien mansardedak; midden de deur met witte omlijsting en snijraam, witte lekdorpels onder de ramen van de verdiepingen.
//    Kleur gemeten: Commons 'Marktstraat 17 - 18550.jpg' (ZanderZ, 2010-09-23, CC BY-SA 3.0, bewolkt, schuin ± 50°), baksteen vak 790,1160,200,65 --bewolkt --wb 1195,700,50,600 (pilaster, zelfde licht, neutraal) → #4c3a31 (zonder wb #4a3b32); pilaster zelf #afb4b8 (bewolkt, grijs; gebruikt: #b4b4b2, geschat). Foto onderbelicht, dus donker. Dak: leisteen, geschat #4b4f58.
//    Schuin gezien: maten uit het oplopen van de assen (≈ 2,8 m onderling) en de hoogte (eave 9,8 + kroonlijst 1,2). ──
const g17 = gevel('0014100010956509', [-225.6, -339.1], [-212.6, -347.1]);
const BR17 = '4c3a31', PIL = 'b4b4b2', SLEI = '4b4f58', DONKER = '2a2620';
const AX17 = [2.09, 4.87, 7.65, 10.43, 13.21];
huis(k, {
  knoop: 'm17-voor', W: g17.breedte, mat: 'baksteen', col: BR17, eave: 9.8, winCol: DONKER, glass: '1d2328',
  rows: [
    { y0: 0.55, y1: 3.4, cols: [AX17[0], AX17[1], AX17[3], AX17[4]], w: 1.45, rows: 6, sill: false, paneO: { colour: DONKER, cols: 2 } },
    { y0: 4.7, y1: 7.3, cols: AX17, w: 1.45, rows: 6, sill: false, paneO: { colour: DONKER, cols: 2 } },
    { y0: 8.1, y1: 9.1, cols: AX17, w: 1.2, rows: 2, sill: false, paneO: { colour: DONKER, cols: 2 } },
  ],
  roof: { y0: 11.0, y1: 13.0, diep: 5, col: SLEI, uit: 0.4 },
  extra: (c) => {
    // hoekpilasters
    k.mat('pleister');
    k.block(c.L, 0, WALL - 0.01, c.L + 0.75, 9.9, WALL + 0.14, PIL); k.block(c.R - 0.75, 0, WALL - 0.01, c.R, 9.9, WALL + 0.14, PIL);
    k.block(c.L - 0.02, 9.9, WALL - 0.01, c.L + 0.85, 10.15, WALL + 0.2, PIL); k.block(c.R - 0.85, 9.9, WALL - 0.01, c.R + 0.02, 10.15, WALL + 0.2, PIL);
    // lekdorpels onder de ramen van de verdiepingen
    for (const x of AX17) { k.block(c.s(x) - 0.95, 4.45, WALL - 0.01, c.s(x) + 0.95, 4.7, WALL + 0.14, PIL); k.block(c.s(x) - 0.8, 7.88, WALL - 0.01, c.s(x) + 0.8, 8.1, WALL + 0.12, PIL); }
    // dunne witte lijsten rond de benedenramen
    for (const x of [AX17[0], AX17[1], AX17[3], AX17[4]]) omlijst(c, x, 0.55, 3.4, 1.45, PIL, 0.1, 0.12);
    // deur midden met omlijsting
    k.mat('pleister');
    k.block(c.s(7.65) - 1.2, 0, WALL - 0.01, c.s(7.65) - 0.95, 4.0, WALL + 0.18, PIL); k.block(c.s(7.65) + 0.95, 0, WALL - 0.01, c.s(7.65) + 1.2, 4.0, WALL + 0.18, PIL);
    k.block(c.s(7.65) - 1.45, 3.9, WALL - 0.01, c.s(7.65) + 1.45, 4.45, WALL + 0.3, PIL);
    k.mat('schrijnwerk').block(c.s(7.65) - 0.95, 0.15, WALL - 0.02, c.s(7.65) + 0.95, 3.0, WALL + 0.06, '5a3a2a'); // houten dubbele deur
    k.pane(c.s(7.65), 3.05, 3.85, 1.7, { z: WALL - 0.04, colour: PIL, glass: '2a2c2c', cols: 1, rows: 1, frame: 0.06, depth: 0.05 });
    k.mat('natuursteen').block(c.s(7.65) - 1.4, 0, 0, c.s(7.65) + 1.4, 0.15, WALL + 0.35, '8a8c8c'); // stoepje
    kroon(c, 9.8, 1.2, PIL, 1.6);
  },
});

// ── Marktstraat 19 (BAG 0014100010942227, 13,9 m, BAG h 6,5; rijksmonument 18551, 1637 met 18e-eeuwse gevel): vijf traveeën, twee lagen, baksteen, brede witte kroonlijst, omlijste deur midden met snijraam, stenen dakkapel met rond fronton, dwars pannendak met schoorsteen.
//    Alleen een zwart-wit RCE-foto (1967) is beschikbaar: vorm gezien, kleur GESCHAT (baksteen = die van Marktstraat 15 #8b6658: gelijke grijswaarde op de RCE-foto's 20094020/20094022; dak geschat).
//    Zeer schuin gezien (±60°): assen gelijkmatig verdeeld, hoogtes uit de verhoudingen. ──
const g19 = gevel('0014100010942227', [-238, -331.3], [-226.3, -338.8]);
const AX19 = [1.45, 4.2, 6.95, 9.7, 12.45];
huis(k, {
  knoop: 'm19-voor', W: g19.breedte, mat: 'baksteen', col: '8b6658', eave: 7.0, winCol: 'e9e6dd', glass: '1d2328',
  rows: [
    { y0: 0.6, y1: 3.1, cols: [AX19[0], AX19[1], AX19[3], AX19[4]], w: 1.2, rows: 6, sill: false, paneO: { colour: 'e9e6dd', cols: 2 } },
    { y0: 3.9, y1: 6.1, cols: AX19, w: 1.2, rows: 6, sill: false, paneO: { colour: 'e9e6dd', cols: 2 } },
  ],
  roof: { y0: 7.9, y1: 11.0, diep: 6.5, col: '5a3b33', uit: 0.35 },
  extra: (c) => {
    k.mat('pleister');
    for (const x of AX19.filter((x) => x !== 6.95)) omlijst(c, x, 0.6, 3.1, 1.2, WIT, 0.07, 0.08);
    for (const x of AX19) omlijst(c, x, 3.9, 6.1, 1.2, WIT, 0.07, 0.08);
    // deur midden met omlijsting en snijraam
    k.block(c.s(6.95) - 0.85, 0, WALL - 0.01, c.s(6.95) - 0.65, 3.4, WALL + 0.12, WIT); k.block(c.s(6.95) + 0.65, 0, WALL - 0.01, c.s(6.95) + 0.85, 3.4, WALL + 0.12, WIT);
    k.block(c.s(6.95) - 0.95, 3.4, WALL - 0.01, c.s(6.95) + 0.95, 3.7, WALL + 0.2, WIT);
    k.mat('schrijnwerk').block(c.s(6.95) - 0.65, 0.15, WALL - 0.02, c.s(6.95) + 0.65, 2.65, WALL + 0.05, '2c3a34');
    k.pane(c.s(6.95), 2.7, 3.35, 1.2, { z: WALL - 0.04, colour: WIT, glass: '2a2c2c', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.3, WALL + 0.05, '8a8c8c');
    kroon(c, 7.0, 0.95, WIT, 1.3);
    kapel(c, 6.95, 8.3, 10.0, 1.2, '8b6658', WIT, '1d2328', '5a3b33', 2.2);
    k.mat('baksteen').block(c.s(11.4) - 0.3, 9.2, -0.8, c.s(11.4) + 0.3, 11.9, -0.2, '8b6658'); // schoorsteen
  },
});

// ── Marktstraat 16 (BAG 0014100010949439, 4,6 m, BAG h 8,62; 1906; Commons-titel 'Marktstraat 16'; OSM-naam 'By Ossenmarkt 7'): smalle gevel van crème geglazuurde baksteen op een natuurstenen plint, links een wit houten erker (piramidekap) op de verdieping, rechts een hoog raam met kleine ruitjes, benedenin een groot glas-in-loodraam en de gewelfde zwarte deur met drie lichtjes erboven; puntgevel met natuurstenen kopjes.
//    Kleur gemeten: Commons '20130304 Marktstraat 16 Groningen NL.jpg' (Wutsje, 2013-03-04, CC BY-SA 3.0; lage zon), zonbeschenen vak 1000,930,130,600 --zon → #ac9679 (gemiddeld #bea786; niet overbelicht). Geen wb (witte erker overbelicht 64 %).
//    Frontaal gezien (111,7 px/m: wand 514 px = 4,6 m). ──
const g16 = gevel('0014100010949439', [-200.7, -340.3], [-204.6, -337.9]);
const TEGEL = 'ac9679', STEEN = '9b988f';
{
  const W = g16.breedte;
  const c = huis(k, {
    knoop: 'm16-voor', W, mat: 'baksteen', col: TEGEL, eave: 8.3, winCol: '1f2326', glass: '1d2328',
    rows: [
      { y0: 0.95, y1: 3.45, cols: [1.54], w: 2.0, rows: 4, sill: false, paneO: { colour: '1f2326', cols: 3 } },
      { y0: 4.9, y1: 7.5, cols: [3.62], w: 1.0, rows: 7, sill: false, paneO: { colour: '1f2326', cols: 2 } },
    ],
    extra: (c) => {
      k.mat('baksteen').slab([[c.L, 8.3], [c.R, 8.3], [c.R, 8.9], [c.s(1.9), 9.7], [c.L, 8.9]], 0, WALL, TEGEL); // puntgevel
      k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.9, WALL + 0.07, STEEN); // plint
      k.block(c.L, 3.75, WALL - 0.01, c.R, 4.1, WALL + 0.1, STEEN); // waterlijst
      k.block(c.L, 7.55, WALL - 0.01, c.R, 7.8, WALL + 0.07, STEEN);
      // deur rechts met gewelf en drie lichtjes erboven
      k.mat('schrijnwerk').block(c.s(3.6) - 0.5, 0.0, WALL - 0.02, c.s(3.6) + 0.5, 2.4, WALL + 0.05, '1a1c1e');
      k.mat('natuursteen').block(c.s(3.6) - 0.7, 0.0, 0, c.s(3.6) - 0.5, 2.9, WALL + 0.09, STEEN); k.block(c.s(3.6) + 0.5, 0.0, WALL - 0.01, c.s(3.6) + 0.7, 2.9, WALL + 0.09, STEEN);
      k.block(c.s(3.6) - 0.7, 2.4, WALL - 0.01, c.s(3.6) + 0.7, 2.9, WALL + 0.09, STEEN);
      for (const x of [3.25, 3.6, 3.95]) k.pane(c.s(x), 3.0, 3.7, 0.28, { z: WALL - 0.03, colour: '1f2326', glass: '1d2328', cols: 1, rows: 1, frame: 0.04, depth: 0.05 });
      // erker links (wit hout, drie vlakken) met piramidekap
      const ex = c.s(1.5), ew = 1.65, ed = 0.6;
      k.mat('schrijnwerk');
      k.block(ex - ew / 2, 4.2, WALL, ex + ew / 2, 7.5, WALL + ed, WIT);
      k.mat('glas').add([[ex - ew / 2 + 0.1, 4.7, WALL + ed + 0.01], [ex + ew / 2 - 0.1, 4.7, WALL + ed + 0.01], [ex + ew / 2 - 0.1, 7.2, WALL + ed + 0.01], [ex - ew / 2 + 0.1, 7.2, WALL + ed + 0.01]], [[0, 1, 2, 3]], '1d2328');
      k.mat('schrijnwerk').block(ex - 0.04, 4.7, WALL + ed, ex + 0.04, 7.2, WALL + ed + 0.04, WIT);
      k.mat('dak').add([[ex - ew / 2 - 0.1, 7.5, WALL + ed + 0.1], [ex + ew / 2 + 0.1, 7.5, WALL + ed + 0.1], [ex + ew / 2 + 0.1, 7.5, WALL - 0.1], [ex - ew / 2 - 0.1, 7.5, WALL - 0.1], [ex, 8.2, WALL + ed / 2]],
        [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], 'a9a6a0');
    },
  });
}

// ── Marktstraat 18 (BAG 0014100010956522, 6,0 m, BAG h 15,79; 1899; op de foto 'Marktstraat 16' de rechterbuur): hoog rood baksteenpand met hoge stoep (trap), deur links, witte banden en speklagen bij de vensters, vier lagen. Alleen de linker ± 2,3 m gezien (rechterkant van de foto).
//    Kleur gemeten: dezelfde Commons-foto (2013), baksteen vak 1853,950,55,250 --zon → #5b4234 (tweede vak 1850,420,60,160: #604638). Geen wb (wit overbelicht). Assen/ramen rechts en daken GESCHAT.
//    Hoogtes uit de foto (111,7 px/m): deur 1,34–4,73 m (stoep), middenraam 6,0–8,4, bovenraam 9,6–11,65; BAG-nok 15,79. ──
const g18 = gevel('0014100010956522', [-209.7, -334.7], [-204.6, -337.9]);
const BR18 = '5b4234', BAND18 = 'ccc7bd';
huis(k, {
  knoop: 'm18-voor', W: g18.breedte, mat: 'baksteen', col: BR18, eave: 12.6, winCol: '23282b', glass: '1d2328',
  rows: [
    { y0: 5.95, y1: 8.4, cols: [1.1, 4.4], w: 1.25, rows: 5, sill: false, paneO: { colour: '23282b', cols: 2 } },
    { y0: 9.6, y1: 11.65, cols: [1.1, 4.4], w: 1.25, rows: 4, sill: false, paneO: { colour: '23282b', cols: 2 } },
    { y0: 1.5, y1: 4.2, cols: [4.4], w: 1.25, rows: 5, sill: false, paneO: { colour: '23282b', cols: 2 } },
  ],
  roof: { y0: 13.0, y1: 15.8, diep: 7, col: '4b4f58', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen');
    for (const x of [1.1, 4.4]) { k.block(c.s(x) - 0.8, 5.8, WALL - 0.01, c.s(x) + 0.8, 5.95, WALL + 0.09, BAND18); k.block(c.s(x) - 0.8, 9.45, WALL - 0.01, c.s(x) + 0.8, 9.6, WALL + 0.09, BAND18); }
    k.block(c.L, 4.8, WALL - 0.01, c.R, 5.0, WALL + 0.05, BAND18); k.block(c.L, 8.6, WALL - 0.01, c.R, 8.75, WALL + 0.05, BAND18);
    omlijst(c, 1.1, 5.95, 8.4, 1.25, 'e9e6dd', 0.08, 0.1); omlijst(c, 1.1, 9.6, 11.65, 1.25, 'e9e6dd', 0.08, 0.1);
    // stoep met trap en deur links
    k.mat('natuursteen').block(c.L, 0, 0, c.s(2.3), 1.34, WALL + 1.2, '8a8c8c');
    k.mat('schrijnwerk').block(c.s(1.0) - 0.5, 1.34, WALL - 0.02, c.s(1.0) + 0.5, 4.2, WALL + 0.05, '1a1c1e');
    omlijst(c, 1.0, 1.34, 4.7, 1.0, 'e9e6dd', 0.1, 0.12);
    kroon(c, 12.6, 0.6, 'e9e6dd', 0.9);
  },
});

const delen = [
  { knoop: 'm19-voor', bag: '0014100010942227', gevel: g19 },
  { knoop: 'm17-voor', bag: '0014100010956509', gevel: g17 },
  { knoop: 'm15-voor', bag: '0014100010942228', gevel: g15 },
  { knoop: 'm16-voor', bag: '0014100010949439', gevel: g16 },
  { knoop: 'm18-voor', bag: '0014100010956522', gevel: g18 },
];
save('marktstraat-3', k, delen, { bron: 'docs/panden/marktstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
