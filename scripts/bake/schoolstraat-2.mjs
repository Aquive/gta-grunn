// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Schoolstraat, plak 2: hoekpand Poelestraat 38 / Schoolstraat 2a-2b (BAG 0014100010953134, twee gevels) en Schoolstraat 3-5 (BAG 0014100010930252).
// Bakken: node scripts/bake/schoolstraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/schoolstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, cornice, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

/** Omlijsting (4 blokken) rond een raam: x = hart, y0..y1 = ruit, w = ruitbreedte, b = breedte van de lijst. */
const omlijsting = (c, x, y0, y1, w, col, b = 0.13, diep = 0.09) => {
  k.mat('pleister');
  k.block(c.s(x) - w / 2 - b, y0, WALL - 0.01, c.s(x) - w / 2, y1, WALL + diep, col);
  k.block(c.s(x) + w / 2, y0, WALL - 0.01, c.s(x) + w / 2 + b, y1, WALL + diep, col);
  k.block(c.s(x) - w / 2 - b, y1, WALL - 0.01, c.s(x) + w / 2 + b, y1 + b, WALL + diep, col);
  k.block(c.s(x) - w / 2 - b, y0 - b, WALL - 0.01, c.s(x) + w / 2 + b, y0, WALL + diep, col);
};

// ── Poelestraat 38 / Schoolstraat 2a-2b (BAG 0014100010953134, BAG h 12,55; 1850): hoekpand van crème stuc met gebosseerde (ashlar-)voegen, vier assen aan de Poelestraat,
//    drie lagen hoge ramen in taupe-groene omlijsting met kroonstuk (cartouche) erboven, donkergroene kozijnen, kroonlijst met consoles, zwart leien schilddak.
//    Kleur gemeten: RCE 2008 (Commons 'Zicht op de Schoolstraat, gezien vanaf de Poelestraat - 20414073', CC BY-SA 4.0, zonbeschenen voorgevel), muur vak 490,1300,80,340 --zon → #e5e8c5
//    (vak 236,1300,54,340 klemt: niet gebruikt), omlijsting vak 223,1360,10,150 --zon → #bdbc9d. Dak niet te meten (hemel/overbelicht): #3d4147 geschat; kozijn donkergroen geschat (#2f4a3c).
//    Voor- en zijgevel gezien: Commons 'Groningen Poelestraat 38.JPG' (CWKramer 2010-10-08, bewolkt, schuin) en de RCE-opname; assen uit de verhoudingen (gelijke afstand), hoogtes uit de foto (≈ 65 px/m); de zijgevel (Schoolstraat) is grotendeels geschat. ──
const MUUR = 'e5e8c5', OMLIJST = 'bdbc9d', GROEN = '2f4a3c', LEI = '3d4147', GLAS = '1d2328';
const gPoel = gevel('0014100010953134', [300.3, 102.4], [309.3, 100.6]);
const H = (ys) => ys; // leesbaarheid
huis(k, {
  knoop: 'sch2a-poel', W: gPoel.breedte, mat: 'pleister', col: MUUR, eave: 10.4, winCol: GROEN, glass: GLAS, sillCol: OMLIJST,
  rows: [
    { y0: 0.75, y1: 3.45, cols: [1.15, 3.45, 5.75, 8.05], w: 1.2, rows: 5, paneO: { colour: GROEN, cols: 2, bar: 0.04 } },
    { y0: 4.5, y1: 7.25, cols: [1.15, 3.45, 5.75, 8.05], w: 1.2, rows: 5, paneO: { colour: GROEN, cols: 2, bar: 0.04 } },
    { y0: 8.0, y1: 9.1, cols: [1.15, 3.45, 5.75, 8.05], w: 1.15, rows: 3, paneO: { colour: GROEN, cols: 2, bar: 0.04 } },
  ],
  roof: { y0: 10.7, y1: 12.5, diep: 5, col: LEI, uit: 0.25 },
  extra: (c) => {
    const { L, R } = c;
    for (const [y0, y1] of H([[0.75, 3.45], [4.5, 7.25], [8.0, 9.1]])) for (const x of [1.15, 3.45, 5.75, 8.05]) {
      omlijsting(c, x, y0, y1, y1 > 8 ? 1.15 : 1.2, OMLIJST);
      if (y0 < 8) k.mat('pleister').block(c.s(x) - 0.25, y1 + 0.13, 0, c.s(x) + 0.25, y1 + 0.5, WALL + 0.1, OMLIJST); // kroonstuk
    }
    // kroonlijst met consoles
    cornice(k, L, R, 10.2, OMLIJST, 1.3, 'pleister');
    for (const x of [0.3, 2.3, 4.6, 6.9, 8.9]) k.mat('pleister').block(c.s(x) - 0.12, 9.5, 0, c.s(x) + 0.12, 10.2, WALL + 0.16, '5d605a');
    // band tussen de lagen
  },
});

// ── Schoolstraat 2a-2b, zijgevel (zelfde BAG; 14,1 m, links = de hoek): zelfde crème stuc, smalle hoge ramen in paren; het deel bij de hoek is even hoog als de voorgevel
//    (kroonlijst doorgetrokken), daarna een lager deel met eigen daklijn. Alleen schuin en klein gezien (RCE 2008, Commons 2010): aantal en plaats van de ramen geschat, muurkleur = voorgevel. ──
const gSch = gevel('0014100010953134', [306.2, 86.8], [309.3, 100.6]);
huis(k, {
  knoop: 'sch2a-zij', W: gSch.breedte, mat: 'pleister', col: MUUR, eave: 10.4, winCol: GROEN, glass: GLAS, sillCol: OMLIJST,
  zones: [{ x0: 0, x1: 4.2, col: MUUR, eave: 10.4 }, { x0: 4.2, x1: gSch.breedte, col: MUUR, eave: 8.3 }],
  rows: [
    { y0: 0.75, y1: 3.45, cols: [1.5], w: 1.0, rows: 5, paneO: { colour: GROEN, cols: 2, bar: 0.04 } },
    { y0: 4.5, y1: 7.25, cols: [1.5], w: 1.0, rows: 5, paneO: { colour: GROEN, cols: 2, bar: 0.04 } },
    { y0: 8.0, y1: 9.1, cols: [1.5], w: 1.0, rows: 3, paneO: { colour: GROEN, cols: 2, bar: 0.04 } },
    { y0: 0.9, y1: 3.2, cols: [5.3, 7.0, 8.7, 10.4, 12.1, 13.5], w: 0.8, rows: 4, paneO: { colour: GROEN, cols: 1, bar: 0.04 } },
    { y0: 4.5, y1: 6.9, cols: [5.3, 7.0, 8.7, 10.4, 12.1, 13.5], w: 0.8, rows: 4, paneO: { colour: GROEN, cols: 1, bar: 0.04 } },
  ],
  roof: { y0: 8.6, y1: 11.2, diep: 8, col: LEI, uit: 0.2 },
  extra: (c) => {
    const { L, R } = c;
    omlijsting(c, 1.5, 0.75, 3.45, 1.0, OMLIJST); omlijsting(c, 1.5, 4.5, 7.25, 1.0, OMLIJST); omlijsting(c, 1.5, 8.0, 9.1, 1.0, OMLIJST);
    cornice(k, L, c.s(4.2), 10.2, OMLIJST, 1.3, 'pleister');
    cornice(k, c.s(4.2), R, 8.1, OMLIJST, 0.9, 'pleister');
  },
});

// ── Schoolstraat 3-5 (BAG 0014100010930252, 15,6 m, BAG h 8,87; 1650, gemeentelijk monument): lange gele stucgevel met voegen (ashlar), donkerblauwe plint, twee lagen
//    onder een gootlijn, klokvormige zinken dakkapel met raam, rechts (zuid) een grote etalage in twee delen, deur '3' en een tweede deur, kleine ramen links, luiken bij het raam boven de deur.
//    Kleur gemeten: Commons 'Schoolstraat 3-5 (1).jpg' (Hardscarf, 2017-03-11, ProPhoto→sRGB, zonbeschenen rechterhelft): geel vak 1540,1400,160,200 --zon → #d0aa65 (controle vak 1560,1560,140,120: #cba561);
//    plint vak 1660,2130,100,60 --zon → #2f3846 (donkerblauw). Kozijnen wit/crème en luiken donkerblauw geschat.
//    Zeer schuin gezien (≈ 70°): posities langs de gevel via het verdwijnpunt (rechte vanaf de zuidhoek, buurhuis 1 = rode baksteen) → d vanaf de zuidhoek; hoogtes uit de foto; veel geschat. ──
const g35 = gevel('0014100010930252', [309.3, 75.4], [313.2, 90.5]);
const W35 = g35.breedte, GEEL = 'd0aa65', PL = '2f3846', KOZ = 'e9e4d2', LUIK = '27344a';
const xd = (d) => W35 - d; // d = afstand vanaf de zuidhoek (rechts)
huis(k, {
  knoop: 's35-voor', W: W35, mat: 'pleister', col: GEEL, eave: 8.4, winCol: KOZ, glass: GLAS, sillCol: KOZ,
  rows: [
    { y0: 0.95, y1: 3.65, cols: [xd(2.7)], w: 3.0, sill: false, paneO: { colour: KOZ, cols: 4, rows: 4, bar: 0.05, frame: 0.1 } },
    { y0: 1.0, y1: 3.0, cols: [xd(10.7), xd(11.8), xd(14.2)], w: 0.75, rows: 4, paneO: { colour: KOZ, cols: 1, bar: 0.04 } },
    { y0: 6.0, y1: 7.3, cols: [xd(1.16)], w: 0.9, rows: 3, paneO: { colour: KOZ, cols: 2, bar: 0.04 } },
    { y0: 6.0, y1: 7.2, cols: [xd(3.87)], w: 0.9, rows: 3, paneO: { colour: KOZ, cols: 2, bar: 0.04 } },
    { y0: 4.9, y1: 7.15, cols: [xd(6.47)], w: 1.1, rows: 4, paneO: { colour: KOZ, cols: 2, bar: 0.04 } },
    { y0: 5.2, y1: 7.0, cols: [xd(8.3), xd(10.3), xd(12.2), xd(13.9)], w: 0.75, rows: 3, paneO: { colour: KOZ, cols: 1, bar: 0.04 } },
  ],
  roof: { y0: 8.7, y1: 9.6, diep: 6, col: LEI, uit: 0.25 },
  extra: (c) => {
    const { L, R } = c;
    k.mat('natuursteen').block(L + 0.01, 0, 0, R - 0.01, 0.6, WALL + 0.05, PL); // plint
    // deuren: '3' (d ≈ 6,15) en tweede deur (d ≈ 8,35)
    k.mat('schrijnwerk');
    for (const [d, w] of [[6.15, 1.0], [8.35, 0.9]]) {
      k.block(c.s(xd(d)) - w / 2 - 0.1, 0.55, WALL, c.s(xd(d)) + w / 2 + 0.1, 3.4, WALL + 0.06, KOZ);
      k.block(c.s(xd(d)) - w / 2, 0.55, WALL + 0.06, c.s(xd(d)) + w / 2, 2.6, WALL + 0.1, '23282b');
      k.pane(c.s(xd(d)), 2.7, 3.3, w, { z: WALL + 0.07, colour: KOZ, glass: GLAS, cols: 1, rows: 1, frame: 0.04, depth: 0.05 });
    }
    // luiken bij het raam boven de deur
    k.block(c.s(xd(6.47)) - 0.95, 4.9, WALL, c.s(xd(6.47)) - 0.62, 7.15, WALL + 0.06, LUIK);
    k.block(c.s(xd(6.47)) + 0.62, 4.9, WALL, c.s(xd(6.47)) + 0.95, 7.15, WALL + 0.06, LUIK);
    // gootlijn en voegen (ashlar-banden)
    cornice(k, L, R, 8.2, GEEL, 0.8, 'pleister');
    for (const y of [1.2, 2.4, 3.6, 4.8, 6.0, 7.2]) k.block(L, y, 0, R, y + 0.03, WALL + 0.012, 'b99854');
    // klokvormige dakkapel (d ≈ 6,2): wangen, raam, zinken kap
    const dx = xd(6.2);
    k.mat('pleister').block(c.s(dx) - 0.75, 8.4, -0.3, c.s(dx) + 0.75, 10.4, WALL + 0.25, GEEL);
    k.pane(c.s(dx), 8.7, 10.0, 0.7, { z: WALL + 0.26, colour: KOZ, glass: GLAS, cols: 1, rows: 3, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(c.s(dx) - 0.85, 10.4, -1.6, c.s(dx) + 0.85, 10.65, WALL + 0.4, 'a8adb0');
  },
});

save('schoolstraat-2', k, [
  { knoop: 'sch2a-poel', bag: '0014100010953134', gevel: gPoel },
  { knoop: 'sch2a-zij', bag: '0014100010953134', gevel: gSch },
  { knoop: 's35-voor', bag: '0014100010930252', gevel: g35 },
], { bron: 'docs/panden/schoolstraat-2.md', append: true });
