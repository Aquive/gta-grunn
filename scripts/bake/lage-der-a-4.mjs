// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Lage der A, plak 4: 15, 14 (beide in één crèmekleurig dubbelpand), 11, 10, 9 (functionalistisch blok), 8 (westwand; gevels kijken naar het oosten het water in; links = zuid).
// Bakken: node scripts/bake/lage-der-a-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/lage-der-a-4.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane, WALL, roofBack } from './huisKit.mjs';
import { huis2, puntDak, omlijst } from './ldaKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328', ZW = '14181a';

// ── Lage der A 14 (BAG 0014100010934961, 6,04 m, BAG h 8,31; 1915, monument) = linkerhelft (zuid) van het crèmekleurig dubbelpand: gepleisterd, drie assen, twee lagen hoge ramen met groengrijze omlijsting en kuifjes, donkere kroonlijst, leien schilddak.
//    Kleur gemeten: Commons '18541 Lage der A 14 Groningen NL.jpg' (2010-09-26, CC BY-SA 3.0 nl, bewolkt): crème vak 466,690,36,180 → #98947a; omlijsting vak 1112,660,12,190 → #77735f; dak vak 1100,200,200,60 → #4a4846; kroonlijst vak 500,345,430,30 → #0c0e10. Alles GESCHAT (bewolkt, geen wit anker).
//    Frontaal gezien (78 px/m: dubbelpand 1010 px = 13,07 m = 6,04 + 7,03): assen, hoogtes uit de foto.
const g14 = gevel('0014100010934961', [-512.9, 177.2], [-515.8, 171.9]);
const CREME14 = '98947a', OML = '77735f', SCHIL = '4a4846';
huis2(k, {
  knoop: 'lda14-voor', W: g14.breedte, mat: 'pleister', col: CREME14, eave: 7.45, winCol: ZW, glass: GLAS, sillCol: OML,
  rows: [
    { y0: 0.64, y1: 3.14, cols: [1.22, 3.15, 5.1], w: 1.05, rows: 6, paneO: { colour: ZW, cols: 2 } },
    { y0: 3.9, y1: 6.2, cols: [1.22, 3.15, 5.1], w: 1.05, rows: 6, paneO: { colour: ZW, cols: 2 } },
  ],
  extra: (c) => {
    for (const x of [1.22, 3.15, 5.1]) { omlijst(k, c.s(x), 0.64, 3.14, 1.05, OML, 0.12); omlijst(k, c.s(x), 3.9, 6.2, 1.05, OML, 0.12); }
    k.mat('natuursteen').block(c.L - 0.05, 6.8, WALL, c.R + 0.05, 7.45, WALL + 0.3, '1d2024'); // donkere kroonlijst
    k.mat('natuursteen').block(c.L, 0, WALL, c.R, 0.25, WALL + 0.04, '5d5f5a'); // plint
    roofBack(k, c.L + 0.05, c.R - 0.05, 7.5, 9.7, 5, SCHIL, { uit: 0.3 });
  },
});

// ── Lage der A 15 (BAG 0014100010956320, 7,03 m, BAG h 10,46; 1650) = rechterhelft (noord) van hetzelfde dubbelpand: zelfde crème, drie assen, deur links in een portaal met pilasters en kuif, bredere gevelkroonlijst, schilddak iets hoger.
//    Kleur gemeten: dezelfde foto, crème vak 1425,690,35,150 → #938c72 (bewolkt, geschat); omlijsting #77735f.
//    Let op: de nummering. De foto toont het huisnummer '14' bij de deur van deze helft, de BAG-adressen koppelen deze (7,03 m) aan nr. 15 en de linkerhelft (6,04 m) aan nr. 14. Maat (7,03 m ≙ 525 px) bevestigt de BAG-koppeling; de plaat op de foto is niet goed leesbaar.
const g15 = gevel('0014100010956320', [-515.8, 171.9], [-519.3, 165.8]);
const CREME15 = '938c72';
huis2(k, {
  knoop: 'lda15-voor', W: g15.breedte, mat: 'pleister', col: CREME15, eave: 8.0, winCol: ZW, glass: GLAS, sillCol: OML,
  rows: [
    { y0: 0.64, y1: 3.14, cols: [2.86, 5.06], w: 1.05, rows: 6, paneO: { colour: ZW, cols: 2 } },
    { y0: 3.9, y1: 6.2, cols: [0.96, 2.86, 5.06], w: 1.05, rows: 6, paneO: { colour: ZW, cols: 2 } },
  ],
  extra: (c) => {
    for (const x of [2.86, 5.06]) omlijst(k, c.s(x), 0.64, 3.14, 1.05, OML, 0.12);
    for (const x of [0.96, 2.86, 5.06]) omlijst(k, c.s(x), 3.9, 6.2, 1.05, OML, 0.12);
    // portaal: pilasters, fries, deur met bovenlicht
    k.mat('natuursteen').block(c.s(0.96) - 0.62, 0, WALL, c.s(0.96) - 0.45, 3.5, WALL + 0.12, OML); k.block(c.s(0.96) + 0.45, 0, WALL, c.s(0.96) + 0.62, 3.5, WALL + 0.12, OML);
    k.block(c.s(0.96) - 0.7, 3.5, WALL, c.s(0.96) + 0.7, 3.8, WALL + 0.2, OML);
    k.mat('schrijnwerk').block(c.s(0.96) - 0.42, 0.1, WALL, c.s(0.96) + 0.42, 2.45, WALL + 0.08, '14191a');
    k.pane(c.s(0.96), 2.5, 3.4, 0.82, { z: WALL + 0.03, colour: ZW, glass: GLAS, cols: 2, rows: 1, frame: 0.04, depth: 0.04 });
    k.mat('natuursteen').block(c.L - 0.05, 7.4, WALL, c.R + 0.05, 8.0, WALL + 0.3, CREME15); // lijst
    k.block(c.L - 0.05, 0, WALL, c.R, 0.25, WALL + 0.04, '5d5f5a');
    roofBack(k, c.L + 0.05, c.R - 0.05, 8.05, 9.8, 6, '52514c', { uit: 0.3 });
  },
});

// ── Lage der A 11 (BAG 0014100010915679, 7,54 m, BAG h 7,44; 1913): rode baksteen, twee lagen met wit omlijste ramen, op de begane grond boogvormige deuren/ramen met rode bogen, bovenaan een wit gekanteeld bandje.
//    Kleur gemeten: Commons '485817 Lage der A 9-10b' (rechterbuur van het blok, bewolkt), baksteen vak 1620,560,260,32 → #8d6348; wit (kozijn) vak 1650,410,15,130 → #b3b49f. Geschat (bewolkt).
//    Alleen de linker ~4,5 m gezien (73 px/m): de rest (rechts) geschat, kleuren van de bogen niet gemeten.
const g11 = gevel('0014100010915679', [-495.4, 214.5], [-497.3, 207.2]);
const BR11 = '8d6348', WIT11 = 'b3b49f';
huis2(k, {
  knoop: 'lda11-voor', W: g11.breedte, mat: 'baksteen', col: BR11, eave: 6.5, winCol: WIT11, glass: GLAS, sillCol: WIT11,
  rows: [
    { y0: 3.2, y1: 5.4, cols: [1.16, 3.4, 6.2], w: 1.05, rows: 4, paneO: { colour: WIT11, cols: 2 } },
    { y0: 0.2, y1: 2.15, cols: [2.4, 3.6, 6.6], w: 0.95, arch: 0.3, rows: 3, paneO: { colour: WIT11, cols: 2, arched: 0.3 } },
  ],
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(0.8) - 0.4, 0.1, WALL, c.s(0.8) + 0.4, 2.05, WALL + 0.08, '3f6a3a'); // groene deur
    k.mat('natuursteen').block(c.L, 2.7, 0, c.R, 2.85, WALL + 0.04, 'a8553b'); // rode band boven de begane grond (geschat)
    k.mat('natuursteen'); for (let x = 0.1; x < c.W - 0.5; x += 0.55) k.block(c.L + x, 6.5, 0, c.L + x + 0.3, 6.95, WALL + 0.06, WIT11); // gekanteeld bandje
    k.mat('natuursteen').block(c.L - 0.02, 6.4, 0, c.R + 0.02, 6.55, WALL + 0.1, WIT11);
    k.mat('dak').block(c.L + 0.05, 6.9, -9, c.R - 0.05, 6.95, WALL, '4a4846');
  },
});

// ── Lage der A 10 en 9 (BAG 0014100010908672 = 10, 8,73 m, BAG h 9,63; 0014100010942152 = 9, 8,53 m, BAG h 9,62; 1933, 9 is monument): functionalistisch blok van donkerrode baksteen met doorlopende balkonbanden, crème stalen kozijnen, centraal trappetje met twee deuren, loggia bovenin, schoorstenen.
//    Kleur gemeten: Commons '485817 Lage der A 9-10b Groningen NL.jpg' (2010-09-26, CC BY-SA 3.0 nl, bewolkt), baksteenband vak 620,590,600,45 → #80513a; crème kozijn vak 610,435,200,8 → #f0d4a4 (overbelicht: GESCHAT #e2d2a8).
//    Frontaal gezien (72,7 px/m; blok 1255 px = 17,26 m = 8,53 + 8,73; 9 = linkerhelft). Plint (donkere baksteen) en deuren geschat.
const BR10 = '80513a', KR = 'e2d2a8', PLINT = '3b2a25', DEUR = '5a2f22';
const g9 = gevel('0014100010942152', [-492.4, 231.5], [-493.9, 223.1]);
const g10 = gevel('0014100010908672', [-493.9, 223.1], [-495.4, 214.5]);
const kozijn = { colour: KR };
const blokExtra = (links, W) => (c) => {
  // plint
  k.mat('baksteen').block(c.L, 0, WALL, c.R, 0.7, WALL + 0.04, PLINT);
  k.mat('dak').block(c.L + 0.05, 9.9, -9, c.R - 0.05, 9.95, WALL - 0.02, '5a5a58'); // plat dak
  void links; void W;
};
const bandStuk = (c, band, x0, x1) => { // doorlopende balkonbanden (steenstrook) en betonlip
  const a = Math.max(x0, 0), b = Math.min(x1, c.W); if (b <= a) return;
  k.mat('baksteen').block(c.L + a, band[0], WALL, c.L + b, band[1], WALL + 0.45, BR10);
  k.mat('pleister').block(c.L + a, band[0] - 0.1, WALL, c.L + b, band[0], WALL + 0.5, KR);
};
huis2(k, {
  knoop: 'lda9-voor', W: g9.breedte, mat: 'baksteen', col: BR10, eave: 10.0, winCol: KR, glass: GLAS, sillCol: KR,
  rows: [
    { y0: 0.7, y1: 2.3, cols: [1.86], w: 2.5, rows: 3, sill: false, paneO: kozijn },
    { y0: 0.9, y1: 2.3, cols: [5.09], w: 0.65, rows: 4, sill: false, paneO: { colour: KR, cols: 1 } },
    { y0: 3.65, y1: 5.3, cols: [1.86, 5.7], w: 2.45, rows: 3, sill: false, paneO: kozijn },
    { y0: 6.55, y1: 8.2, cols: [1.86], w: 2.4, rows: 3, sill: false, paneO: kozijn },
  ],
  extra: (c) => {
    blokExtra()(c);
    bandStuk(c, [2.4, 3.5], 3.78, 99); bandStuk(c, [5.4, 6.5], 3.78, 99);
    k.mat('pleister').block(c.L + 4.3, 8.1, WALL, c.R, 8.3, WALL + 0.55, KR); // betonlip boven de loggia
    for (const x of [5.2, 6.7, 8.0]) k.pane(c.s(x), 6.6, 8.1, x === 5.2 ? 1.1 : 0.7, { z: WALL - 0.04, colour: KR, glass: GLAS, cols: 1, rows: 3, frame: 0.05, depth: 0.05 }); // loggiaramen
    k.mat('schrijnwerk').block(c.s(6.6) - 0.45, 0.7, WALL, c.s(6.6) + 0.45, 2.3, WALL + 0.07, DEUR); // deur 1
    // trappetje (3 treden) naar de middendeuren
    k.mat('natuursteen'); for (let i = 0; i < 3; i++) k.block(c.s(7.3), 0.7 - 0.2 * (i + 1) + 0.2, WALL, c.R, 0.7 - 0.2 * i, WALL + 0.9 - 0.3 * i, '6a3a2c');
    k.mat('baksteen').block(c.L + 3.8, 10.0, 0, c.L + 5.1, 11.4, WALL + 0.1, BR10); // schoorsteen
  },
});
huis2(k, {
  knoop: 'lda10-voor', W: g10.breedte, mat: 'baksteen', col: BR10, eave: 10.0, winCol: KR, glass: GLAS, sillCol: KR,
  rows: [
    { y0: 0.7, y1: 2.3, cols: [2.96, 6.67], w: 2.4, rows: 3, sill: false, paneO: kozijn },
    { y0: 3.65, y1: 5.3, cols: [0.73, 2.96, 6.67], w: 2.4, rows: 3, sill: false, paneO: { colour: KR, cols: 1 } },
    { y0: 6.55, y1: 8.2, cols: [6.67], w: 2.3, rows: 3, sill: false, paneO: kozijn },
  ],
  extra: (c) => {
    blokExtra()(c);
    bandStuk(c, [2.4, 3.5], 0, 4.9); bandStuk(c, [5.4, 6.5], 0, 7.9);
    k.mat('pleister').block(c.L, 8.1, WALL, c.L + 4.9, 8.3, WALL + 0.55, KR);
    for (const x of [1.5, 3.0]) k.pane(c.s(x), 6.6, 8.1, 1.0, { z: WALL - 0.04, colour: KR, glass: GLAS, cols: 1, rows: 3, frame: 0.05, depth: 0.05 });
    k.mat('schrijnwerk').block(c.s(0.73) - 0.45, 0.7, WALL, c.s(0.73) + 0.45, 2.3, WALL + 0.07, DEUR); // deur 2
    k.mat('baksteen').block(c.L + 4.1, 10.0, 0, c.L + 5.3, 11.4, WALL + 0.1, BR10); // schoorsteen
  },
});

// ── Lage der A 8 (BAG 0014100010936784, 5,66 m, BAG h 7,41; 1850): rode baksteen trapgevel met witte kozijnen, drie assen op twee lagen, deur links, één raam in de punt, muurankers, pannendak.
//    Kleur gemeten: Commons '18540 Lage der A 8 Groningen NL.jpg' (2010-09-26, CC BY-SA 3.0 nl, bewolkt), baksteen vak 858,650,60,180 → #774f35; wit kozijn vak 732,635,12,200 → #a69f8c. Dakpan: geen schone meting (lucht in het vak): die van nr. 24 (#543b29), GESCHAT.
//    Frontaal gezien (85,7 px/m); assen en hoogtes uit de foto. Het aanbouwtje links (trafohuisje met olijfgroene deur, ±3,2 m) valt buiten de BAG-gevel: niet gebakken.
const g8 = gevel('0014100010936784', [-491.4, 238.0], [-492.2, 232.4]);
const BR8 = '774f35', WIT8 = 'a69f8c', DAK8 = '543b29';
huis2(k, {
  knoop: 'lda8-voor', W: g8.breedte, mat: 'baksteen', col: BR8, eave: 7.2, winCol: WIT8, glass: GLAS, sillCol: WIT8,
  outline: (L, R) => { const xc = (L + R) / 2; return [[L, 0], [R, 0], [R, 7.2], [R - 0.35, 7.55], [R - 0.35, 7.9], [R - 0.7, 8.25], [R - 0.7, 8.6], [xc + 0.2, 11.4], [xc - 0.2, 11.4], [L + 0.7, 8.6], [L + 0.7, 8.25], [L + 0.35, 7.9], [L + 0.35, 7.55], [L, 7.2]]; },
  rows: [
    { y0: 0.9, y1: 3.2, cols: [2.8, 4.5], w: 1.05, rows: 6, paneO: { colour: 'e8e4d4', cols: 2 } },
    { y0: 4.1, y1: 6.2, cols: [1.0, 2.8, 4.5], w: 1.05, rows: 6, paneO: { colour: 'e8e4d4', cols: 2 } },
    { y0: 6.65, y1: 8.5, cols: [2.8], w: 0.95, rows: 4, paneO: { colour: 'e8e4d4', cols: 2 } },
  ],
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(1.0) - 0.5, 0.1, WALL, c.s(1.0) + 0.5, 2.7, WALL + 0.08, '14191a'); // deur
    k.pane(c.s(1.0), 2.75, 3.3, 0.95, { z: WALL + 0.03, colour: 'e8e4d4', glass: GLAS, cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen'); for (const [x, y0, y1, w] of [[1.0, 0.1, 3.4, 1.05]]) omlijst(k, c.s(x), y0, y1, w, WIT8, 0.08);
    k.mat('ijzer'); for (const [x, y] of [[0.3, 6.5], [5.2, 6.5], [1.9, 4.3], [3.7, 4.3]]) k.block(c.s(x) - 0.02, y, WALL, c.s(x) + 0.02, y + 0.5, WALL + 0.05, '1c1c1e');
    puntDak(k, c.L, c.R, 7.2, 11.4, 8, DAK8, { uit: 0.1 });
  },
});

const delen = [
  { knoop: 'lda15-voor', bag: '0014100010956320', gevel: g15 },
  { knoop: 'lda14-voor', bag: '0014100010934961', gevel: g14 },
  { knoop: 'lda11-voor', bag: '0014100010915679', gevel: g11 },
  { knoop: 'lda10-voor', bag: '0014100010908672', gevel: g10 },
  { knoop: 'lda9-voor', bag: '0014100010942152', gevel: g9 },
  { knoop: 'lda8-voor', bag: '0014100010936784', gevel: g8 },
];
save('lage-der-a-4', k, delen, { bron: 'docs/panden/lage-der-a-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
