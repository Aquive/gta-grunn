// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Stationsstraat, plak 3, zuideinde bij de Gedempte Zuiderdiep. Oostwand (even, gevels kijken naar het westen; links = noord): Gedempte Zuiderdiep 138 (hoek, 'Star'; straatgevel en Zuiderdiepgevel), 2, 4.
// Westwand (oneven, gevels kijken naar het oosten; links = zuid): 1, Gedempte Zuiderdiep 140 (hoek).
// Bakken: node scripts/bake/stationsstraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/stationsstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
zuinigePane(k);

/** Dwarsbanden over de volle breedte. */
const banden = (c, ys, th, col, uit = 0.05) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + th, WALL + uit, col); };

// ── Star-blok: Gedempte Zuiderdiep 138 (hoek, BAG 0014100010955951, 6,14 m + Zuiderdiepgevel 5,9 m, BAG h 10,86; 1890, gemeentelijk monument) en Stationsstraat 2 (BAG 0014100010906561, 5,98 m, BAG h 10,84; 1890, gemeentelijk monument):
//    één ontwerp: rode baksteen met brede witte banden (dorpel- en lateibanden), witte pilasters, fries met stucwerk boven de begane grond, zwarte plint, begane grond met grote winkelramen met glas-in-loodbovenlicht,
//    drie lagen onder een pannen mansardedak met dakkapellen; hoekpand met neergeklapte hoek, balkon en het uithangbord STAR (Restaurant Cafetaria Grillroom).
//    Kleur gemeten: Mapillary 192892726020204 (2018-09-04, zon; de gevel ligt in de schaduw van de overkant), --schaduw --wit 1650,527,100,14 (witte band in dezelfde schaduw; L 0,60): baksteen vak 1660,430,90,70 → #988276
//    (tweede vak 1700,200,40,50: #aa9a8f); witte banden = het anker → #efece4. Zonder wit anker zou het #3e3a38 (--zon) of #72625b zijn: de schaduwregel is gebruikt. Plint (zwart) #1a1c1e en pannen #4a4540 GESCHAT.
//    Schuin gezien (Mapillary 2018, 2025, Commons 56833260 Gedempte Zuiderdiep 138, 2017); assen en raamhoogtes geschat. ──
const BRS = '988276', WITS = 'efece4', PLINTS = '1a1c1e', PAN = '4a4540';
const g138 = gevel('0014100010955951', [-243.7, 544.9], [-245, 550.9]);
const g2 = gevel('0014100010906561', [-245, 550.9], [-246, 556.8]);
const g138z = gevel('0014100010955951', [-237.3, 545.9], [-243, 544.5]);
const starGevel = (knoop, g, o) => huis(k, {
  knoop, W: g.breedte, mat: 'baksteen', col: BRS, eave: 10.0, winCol: WITS, glass: '1f262e', sillCol: WITS,
  rows: [
    ...o.ground,
    { y0: 4.3, y1: 7.0, cols: o.upper, w: 1.25, rows: 5, paneO: { colour: WITS, cols: 2 } },
    { y0: 7.9, y1: 9.7, cols: o.upper, w: 1.2, rows: 4, paneO: { colour: WITS, cols: 2 } },
  ],
  roof: { y0: 10.2, y1: 11.6, diep: 6, col: PAN, uit: 0.35 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.012, 0, 0, c.R + 0.012, 0.85, WALL + 0.06, PLINTS);
    // witte pilasters aan de randen en banden bij dorpels/lateien
    k.mat('pleister');
    k.block(c.L - 0.012, 0.85, 0, c.L + 0.22, 10.0, WALL + 0.07, WITS); k.block(c.R - 0.22, 0.85, 0, c.R + 0.012, 10.0, WALL + 0.07, WITS);
    banden(c, [4.1, 7.7, 9.75], 0.16, WITS, 0.085);
    banden(c, [3.55], 0.5, WITS, 0.095); // fries met stucwerk tussen begane grond en verdieping
    k.mat('natuursteen'); for (let x = 0.5; x < c.W - 0.4; x += 0.75) k.block(c.s(x), 3.7, WALL + 0.08, c.s(x) + 0.35, 4.0, WALL + 0.11, 'dcd8cd');
    banden(c, [10.0], 0.35, WITS, 0.2); // kroonlijst
    // dakkapel
    k.mat('pleister').block(c.s(c.W / 2) - 0.7, 10.2, -0.6, c.s(c.W / 2) + 0.7, 11.8, WALL + 0.02, WITS);
    k.pane(c.s(c.W / 2), 10.5, 11.6, 0.75, { z: WALL + 0.03, colour: 'e9e6dc', glass: '1f262e', rows: 3, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(c.s(c.W / 2) - 0.8, 11.8, -0.6, c.s(c.W / 2) + 0.8, 11.95, WALL + 0.1, PAN);
    if (o.extra) o.extra(c);
  },
});
starGevel('ss138-voor', g138, {
  ground: [
    { y0: 1.0, y1: 3.45, cols: [1.7], w: 2.0, arch: 0.5, rows: 3, paneO: { colour: WITS, arched: 0.5, cols: 2 } },
    { y0: 1.0, y1: 3.45, cols: [4.6], w: 1.55, rows: 3, paneO: { colour: WITS, glass: '2c4a3a', cols: 1 } },
  ],
  upper: [1.5, 4.5],
  extra: (c) => {
    // balkon op de hoek (links), ijzeren hek
    k.mat('natuursteen').block(c.L - 0.05, 3.95, 0, c.s(1.4), 4.15, WALL + 0.7, WITS);
    k.mat('ijzer'); for (let x = 0; x < 1.35; x += 0.13) k.block(c.s(x), 4.15, WALL + 0.62, c.s(x) + 0.025, 4.95, WALL + 0.65, '1c1c1e');
    k.block(c.L - 0.012, 4.9, WALL + 0.62, c.s(1.4), 4.95, WALL + 0.66, '1c1c1e');
    // uithangbord STAR (Restaurant Cafetaria Grillroom): rood, witte letters
    merkBord(k, 'STAR', { x: c.s(1.7), y: 3.55, z: WALL + 0.09, w: 2.1, h: 0.5, tekst: 'STAR', bord: true, bg: 'b0173a', fg: 'f4f1ea', font: 'archivo', frac: 0.7, bordDiepte: 0.05, pad: 0.12 });
  },
});
starGevel('ss2-voor', g2, {
  ground: [
    { y0: 0.9, y1: 3.3, cols: [1.0], w: 1.0, rows: 1, sill: false, paneO: { colour: WITS, glass: '17120f', cols: 1 } },
    { y0: 1.0, y1: 3.45, cols: [3.9], w: 2.6, rows: 3, paneO: { colour: WITS, glass: '2c4a3a', cols: 2 } },
  ],
  upper: [1.5, 4.45],
});
starGevel('ss138-zij', g138z, {
  ground: [
    { y0: 0.95, y1: 3.3, cols: [1.4], w: 1.7, rows: 3, paneO: { colour: WITS, glass: '2c4a3a', cols: 2 } },
    { y0: 0.9, y1: 3.3, cols: [4.3], w: 1.0, rows: 1, sill: false, paneO: { colour: WITS, glass: '17120f', cols: 1 } },
  ],
  upper: [1.4, 4.3],
});

// ── Stationsstraat 4 (BAG 0014100010920551, 10,16 m, BAG h 10,7; 1882, gemeentelijk monument): symmetrische gevel van twee lagen, roodbruine baksteen met geel gepleisterde omlijstingen, pilasters met gecanneleerde en gebosseerde velden,
//    ingangspartij met rondboogportiek en balkon met witte balustrade in de verhoogde middenrisaliet, drie hoge ramen met rode zonneschermen, grijze hardstenen plint, fries met kroonlijst en middenfronton.
//    Kleur gemeten: Commons '20110903 Stationsstraat 4 Groningen NL.jpg' (2011-09-03, CC BY-SA 3.0, zonfoto, frontaal, 1280×1280; 90,1 px/m: 915 px = 10,16 m), --zon zonder wb: baksteen vakken 248,450,38,170 → #776664 (780,450,40,170: #786462),
//    plint 700,1050,150,60 → #989599; geel (omlijsting, pilasters) is in deze foto overbelicht (7–15 % kanalen ≥ 250): GESCHAT #c7a063 (laagste vak 200,700,30,60, ondergrens; bovengrens #d4a562). Wit (balustrade, fries), rode luifels, kozijnen en leien: GESCHAT. ──
const g4 = gevel('0014100010920551', [-246.1, 557.8], [-247.9, 567.8]);
{
  const BR = '776664', GEEL = 'c7a063', WIT = 'dcdad2', PL = '989599', LUIFEL = '6e1f2a', KOZ = '3a2a26';
  const X = (px) => (px - 185) / 90.1, Y = (py) => (1130 - py) / 90.1;
  huis(k, {
    knoop: 'ss4-voor', W: g4.breedte, mat: 'baksteen', col: BR, eave: Y(335), winCol: KOZ, glass: '1b2226', sillCol: GEEL,
    rows: [
      { y0: Y(980), y1: Y(760), cols: [X(385), X(905)], w: 1.3, rows: 4, paneO: { colour: KOZ, cols: 2 } },
      { y0: Y(630), y1: Y(405), cols: [X(385), X(645), X(905)], w: 1.3, rows: 4, paneO: { colour: KOZ, cols: 2 } },
      { y0: Y(1030), y1: Y(785), cols: [X(650)], w: 1.1, arch: 0.55, rows: 1, sill: false, paneO: { colour: '241a15', glass: '16110e', arched: 0.55, cols: 1 } },
    ],
    roof: { y0: Y(225), y1: 10.9, diep: 6, col: '2b2f33', uit: 0.3 },
    extra: (c) => {
      k.mat('natuursteen').block(c.L - 0.012, 0, 0, c.R + 0.012, Y(1030), WALL + 0.08, PL); // plint
      k.block(c.s(X(840)), 0.25, WALL, c.s(X(965)), 0.85, WALL + 0.05, '3a3a3c'); // souterrainrooster
      for (let i = 0; i < 4; i++) k.block(c.s(X(650)) - 1.0 - i * 0.04, 0, 0, c.s(X(650)) + 1.0 + i * 0.04, 0.18 * (4 - i), WALL + 0.25 * (i + 1), PL); // trap
      k.mat('pleister');
      // gele hoekpilasters, middenrisaliet, omlijstingen, banden
      for (const [a, b] of [[185, 240], [1045, 1100]]) k.block(c.s(X(a)) - 0.012, Y(1030), 0, c.s(X(b)) + 0.012, Y(335), WALL + 0.1, GEEL);
      { const xm = c.s(X(645)), xa = c.s(X(520)), xb = c.s(X(770)), yt = Y(335); // middenrisaliet rond de deur en het middenraam
        k.block(xa, Y(1030), 0, xm - 0.9, yt, WALL + 0.07, GEEL); k.block(xm + 0.9, Y(1030), 0, xb, yt, WALL + 0.07, GEEL);
        k.block(xm - 0.9, 4.5, 0, xm + 0.9, Y(630) - 0.25, WALL + 0.07, GEEL); k.block(xm - 0.9, Y(405) + 0.4, 0, xm + 0.9, yt, WALL + 0.07, GEEL); }
      for (const px of [385, 645, 905]) {
        const w = 1.3;
        for (const [y0, y1] of [[Y(630), Y(405)], ...(px === 645 ? [] : [[Y(980), Y(760)]])]) {
          k.block(c.s(X(px)) - w / 2 - 0.25, y0 - 0.05, 0, c.s(X(px)) - w / 2 - 0.012, y1 + 0.35, WALL + 0.06, GEEL);
          k.block(c.s(X(px)) + w / 2 + 0.012, y0 - 0.05, 0, c.s(X(px)) + w / 2 + 0.25, y1 + 0.35, WALL + 0.06, GEEL);
          k.block(c.s(X(px)) - w / 2 - 0.25, y1, 0.01, c.s(X(px)) + w / 2 + 0.25, y1 + 0.35, WALL + 0.07, GEEL);
          k.block(c.s(X(px)) - w / 2 - 0.25, y0 - 0.2, 0.02, c.s(X(px)) + w / 2 + 0.25, y0 - 0.02, WALL + 0.12, GEEL);
        }
      }
      k.block(c.L - 0.012, Y(700), 0, c.R + 0.012, Y(685), WALL + 0.2, GEEL); // gele band tussen de lagen
      // portiek: gestapelde bogen
      k.arch(c.s(X(650)), Y(785) - 0.05, 1.5, 0.55, 0.3, 0, WALL + 0.1, GEEL); k.arch(c.s(X(650)), Y(785) - 0.05, 2.3, 0.75, 0.3, 0, WALL + 0.06, GEEL);
      // balkon midden met witte balustrade, consoles
      k.block(c.s(X(515)), Y(690), 0, c.s(X(775)), Y(665), WALL + 0.8, GEEL);
      k.mat('natuursteen').block(c.s(X(515)), Y(655), WALL + 0.7, c.s(X(775)), Y(645), WALL + 0.76, WIT);
      for (let px = 530; px < 770; px += 20) k.turned(c.s(X(px)), Y(665), WALL + 0.73, [[0, 0.03], [0.1, 0.04], [0.4, 0.03], [0.55, 0.04]], WIT, { n: 5 });
      // rode zonneschermen boven de bovenramen
      k.mat('schrijnwerk');
      for (const px of [385, 645, 905]) k.block(c.s(X(px)) - 0.75, Y(405) - 0.55, WALL, c.s(X(px)) + 0.75, Y(405) + 0.1, WALL + 0.35, LUIFEL);
      // fries met kroonlijst en middenfronton
      k.mat('pleister');
      k.block(c.L - 0.05, Y(335) - 0.02, 0.01, c.R + 0.05, Y(225), WALL + 0.16, WIT);
      k.block(c.s(X(510)), Y(335) - 0.03, 0.02, c.s(X(775)), Y(205), WALL + 0.2, WIT);
      for (let px = 200; px < 1090; px += 70) k.block(c.s(X(px)), Y(300), WALL + 0.14, c.s(X(px)) + 0.28, Y(250), WALL + 0.2, GEEL);
      k.block(c.L - 0.08, Y(240), 0.03, c.R + 0.08, Y(222), WALL + 0.3, 'e9e5d6');
    },
  });
}

// ── Stationsstraat 1 (BAG 0014100010913521, 7,10 m, BAG h 10,51; 1881): bruine baksteen, twee lagen met hoge segmentboogramen (groene kozijnen, witte dagkanten), begane grond met twee winkelramen en twee groene deuren,
//    brede witte lijst/kroonlijst, groot grijs pannendak met glazen dakkapel. Hoekblok (met nr. 3) richting de Zuiderdiep.
//    Kleur gemeten: Mapillary 388886782251842 (2018-09-04, zon, schuin; zonbeschenen muur), baksteen vak 155,610,50,100 --zon (zonder wb; geen neutraal vak) → #a0977e (in de spelzon #b5a88a).
//    Kozijnen (groen #2f4a3c), witte lijsten (#dcdad2) en dakpan (#5a5f66): GESCHAT. Maten: 4 traveeën op 7,1 m (schuin, geschat). ──
const g1 = gevel('0014100010913521', [-261, 556.4], [-259.8, 549.4]);
{
  const BR = 'a0977e', WIT = 'dcdad2', GRN = '2f4a3c';
  huis(k, {
    knoop: 'ss1-voor', W: g1.breedte, mat: 'baksteen', col: BR, eave: 7.5, winCol: GRN, glass: '1f262c', sillCol: WIT,
    rows: [
      { y0: 1.1, y1: 3.5, cols: [2.7, 4.45], w: 1.3, arch: 0.35, rows: 3, paneO: { colour: GRN, arched: 0.35, cols: 1 } },
      { y0: 0.3, y1: 3.5, cols: [0.95, 6.2], w: 1.0, arch: 0.3, rows: 1, sill: false, paneO: { colour: GRN, glass: '2f4a3c', arched: 0.3, cols: 1 } },
      { y0: 4.5, y1: 7.0, cols: [0.95, 2.7, 4.45, 6.2], w: 1.15, arch: 0.35, rows: 4, paneO: { colour: GRN, arched: 0.35, cols: 1 } },
    ],
    roof: { y0: 8.3, y1: 10.4, diep: 8, col: '5a5f66', uit: 0.4 },
    extra: (c) => {
      k.mat('pleister');
      k.block(c.L - 0.05, 7.4, 0, c.R + 0.05, 8.3, WALL + 0.2, WIT); // brede lijst/kroonlijst
      k.block(c.L - 0.1, 8.2, 0, c.R + 0.1, 8.38, WALL + 0.38, 'cfcfca');
      for (const x of [0.95, 2.7, 4.45, 6.2]) { k.block(c.s(x) - 0.64, 4.4, 0, c.s(x) - 0.59, 7.2, WALL + 0.04, WIT); k.block(c.s(x) + 0.59, 4.4, 0, c.s(x) + 0.64, 7.2, WALL + 0.04, WIT); }
      k.mat('natuursteen').block(c.L - 0.012, 0, 0, c.R + 0.012, 0.4, WALL + 0.05, '6a6b6d');
      k.mat('schrijnwerk'); for (const x of [0.95, 6.2]) k.block(c.s(x) - 0.6, 0.3, WALL, c.s(x) + 0.6, 3.1, WALL + 0.05, GRN); // deurbladen
      k.mat('glas').block(c.s(4.2), 8.3, -2.0, c.s(5.6), 9.6, WALL + 0.0, '3a4650'); // dakkapel (glas)
    },
  });
}

// ── Gedempte Zuiderdiep 140 (BAG 0014100010958752, 9,55 m aan de Stationsstraat, BAG h 10,23; 1890, gemeentelijk monument; Metalcafé De Witte Wolf, destijds PUB 050): hoekpand van baksteen met crèmegele omlijstingen,
//    twee lagen met vijf hoge ramen boven en vier winkelramen + deur beneden, crème kroonlijst, plat dak met terugliggende moderne dakopbouw met glas.
//    Kleur gemeten: Mapillary 305111407872756 (2018-09-04, zon, schuin), baksteen vak 303,650,28,120 --zon (zonder wb) → #a99781; crème omlijsting ligt overbelicht (59 % ≥ 250): GESCHAT #ece6b8. Opschrift PUB 050 (2018) niet nagebouwd;
//    de huidige zaak (Metalcafé De Witte Wolf, OSM) is op geen foto gezien. De korte Zuiderdiepgevel (4,9 m) is niet gebakken (geen foto). ──
const g140 = gevel('0014100010958752', [-259.8, 549.4], [-258.1, 540]);
{
  const BR = 'a99781', CR = 'ece6b8', KOZ = '33383a';
  huis(k, {
    knoop: 'ss140-voor', W: g140.breedte, mat: 'baksteen', col: BR, eave: 8.3, winCol: KOZ, glass: '1f262c', sillCol: CR,
    rows: [
      { y0: 1.2, y1: 3.4, cols: [3.0, 4.9, 6.8, 8.6], w: 1.45, rows: 2, paneO: { colour: CR, glass: '202a2e', cols: 1 } },
      { y0: 0.45, y1: 3.4, cols: [1.0], w: 1.0, rows: 1, sill: false, paneO: { colour: CR, glass: '1f262c', cols: 1 } },
      { y0: 4.4, y1: 7.0, cols: [1.0, 3.0, 4.9, 6.8, 8.6], w: 1.1, rows: 5, paneO: { colour: KOZ, cols: 2 } },
    ],
    extra: (c) => {
      k.mat('pleister');
      for (const x of [1.0, 3.0, 4.9, 6.8, 8.6]) { k.block(c.s(x) - 0.7, 4.3, 0, c.s(x) - 0.565, 7.2, WALL + 0.05, CR); k.block(c.s(x) + 0.565, 4.3, 0, c.s(x) + 0.7, 7.2, WALL + 0.05, CR); k.block(c.s(x) - 0.7, 7.0, 0, c.s(x) + 0.7, 7.2, WALL + 0.06, CR); }
      for (const x of [3.0, 4.9, 6.8, 8.6]) { k.block(c.s(x) - 0.85, 1.15, 0, c.s(x) - 0.737, 3.55, WALL + 0.05, CR); k.block(c.s(x) + 0.737, 1.15, 0, c.s(x) + 0.85, 3.55, WALL + 0.05, CR); k.block(c.s(x) - 0.85, 3.4, 0, c.s(x) + 0.85, 3.55, WALL + 0.05, CR); }
      k.block(c.L - 0.05, 7.8, 0, c.R + 0.05, 8.7, WALL + 0.25, CR); // kroonlijst
      k.mat('glas').block(c.s(2.0), 8.7, -6, c.s(7.6), 10.3, -2.5, '8a959b'); // moderne dakopbouw
      k.mat('schrijnwerk').block(c.s(1.95), 10.2, -6.05, c.s(7.65), 10.35, -2.4, 'cfd3d4');
      k.mat('natuursteen').block(c.L - 0.012, 0, 0, c.R + 0.012, 0.45, WALL + 0.04, '6a6b6d');
    },
  });
}

const delen = [
  { knoop: 'ss138-voor', bag: '0014100010955951', gevel: g138 },
  { knoop: 'ss138-zij', bag: '0014100010955951', gevel: g138z },
  { knoop: 'ss2-voor', bag: '0014100010906561', gevel: g2 },
  { knoop: 'ss4-voor', bag: '0014100010920551', gevel: g4 },
  { knoop: 'ss1-voor', bag: '0014100010913521', gevel: g1 },
  { knoop: 'ss140-voor', bag: '0014100010958752', gevel: g140 },
];
save('stationsstraat-3', k, delen, { bron: 'docs/panden/stationsstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
