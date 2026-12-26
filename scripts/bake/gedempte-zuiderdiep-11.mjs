// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 11 (docs/panden/gedempte-zuiderdiep-11.md). Noordwand (kijkt naar het zuiden; links = west),
// van oost naar west: 59, 61, 63, 65, 69, 71. Bakken: node scripts/bake/gedempte-zuiderdiep-11.mjs.
// Assen per knoop: x rechts gezien vanaf de straat, y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { winkelPui, luifel, erker } from './gz1011Kit.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const ROOF = '4c4f55', GLASS = '1d2328', WIT = 'ece8df';

// ── 59 (BAG 0014100010927665, 4,7 m, BAG h 9,29; 1915): wit geschilderd, bovenin witte (houten) delingen met één raam, op de eerste verdieping een witte erker met marineblauw borstpaneel, begane grond met gele pui in groen kozijn (2020: De Herbivoor; OSM okt. 2026: Don Juan).
//    Kleur: Mapillary 489289022284616 (2020-06-26, zon), vak 1660,150,50,140 --zon → #ffffff (overbelicht: L 0,90): GESCHAT #e6e6e2. Marineblauw paneel (#1d2b4a) en gele pui geschat.
//    Naam: OSM 2026 'Don Juan' (geen foto van die zaak): bordvorm van het gele bord van 2020, tekst/kleur geschat. GEZIEN schuin (52°). ──
const g59 = gevel('0014100010927665', [22.5, 509.6], [26.8, 507.8]);
huis(k, {
  knoop: 'zd59-voor', W: g59.breedte, mat: 'pleister', col: 'e6e6e2', eave: 8.7, winCol: WIT, glass: GLASS, puiH: 3.6,
  rows: [{ y0: 6.9, y1: 8.4, cols: [1.7], w: 1.4, rows: 3, paneO: { colour: WIT, cols: 2 } }, { y0: 6.9, y1: 8.4, cols: [3.8], w: 0.7, rows: 3, paneO: { colour: WIT } }],
  roof: { y0: 8.8, y1: 9.3, diep: 7, col: ROOF, uit: 0.15 },
  pui: (c) => winkelPui(k, c, { h: 3.6, frame: '3d8a4e', glass: '23302c', back: '2b2a22', plint: 0.45, plintCol: '3d8a4e',
    wins: [{ x: 1.3, w: 1.9, cols: 2, y1: 2.9 }], doors: [{ x: 3.7, w: 0.95, col: '3d8a4e', panelCol: 'e6e6e2' }] }),
  extra: (c) => {
    erker(k, c, 2.35, 2.5, 3.95, 6.4, 0.6, WIT, WIT, GLASS, { cols: 3, rows: 2, mat: 'pleister' });
    k.mat('schrijnwerk').block(c.s(2.35) - 1.25, 3.95, WALL + 0.45, c.s(2.35) + 1.25, 4.85, WALL + 0.62, '1d2b4a'); // marineblauw borstpaneel
    k.mat('schrijnwerk').block(c.L, 3.6, 0, c.R, 4.05, WALL + 0.12, 'e9a824');
    merkBord(k, 'Don Juan', { x: c.s(2.35), y: 3.83, z: WALL + 0.13, w: 2.6, h: 0.34, tekst: 'Don Juan', bord: false, fg: '2a2018', font: 'archivo', frac: 0.7 });
  },
});

// ── 61 (BAG 0014100010948931, 4,7 m, BAG h 10,03; 1922): Café Atlantis (OSM). Wit geverfde baksteen met een afgeronde erker over twee verdiepingen met donkere kozijnen, bovenraam, bruine houten pui; op de foto van 2020 hing hier een TE HUUR-bord.
//    Kleur: Mapillary 489289022284616 (2020-06-26, zon), vak 1555,340,20,40 --zon → #ffffff (overbelicht, L 0,97): GESCHAT #e6e6e2. Donkere kozijnen (#1d2535) en pui geschat. Geen opschrift gezien (2020 leegstand): geen bord.
//    GEZIEN schuin (52°); de ronding van de erker benaderd met twee blokken. ──
const g61 = gevel('0014100010948931', [18.2, 511.6], [22.5, 509.6]);
huis(k, {
  knoop: 'zd61-voor', W: g61.breedte, mat: 'baksteen', col: 'e6e6e2', eave: 9.5, winCol: '1d2535', glass: GLASS, puiH: 3.5,
  rows: [{ y0: 8.1, y1: 9.3, cols: [2.35], w: 1.3, rows: 3, paneO: { colour: '1d2535', cols: 2 } }],
  roof: { y0: 9.6, y1: 10.0, diep: 7, col: ROOF, uit: 0.15 },
  pui: (c) => winkelPui(k, c, { h: 3.5, frame: '5a3a28', glass: '1f2224', back: '2a2018', plint: 0.5, plintCol: '5a3a28',
    wins: [{ x: 1.4, w: 2.3, cols: 2, y1: 2.9 }], doors: [{ x: 3.6, w: 0.95, col: '5a3a28', panelCol: '5a3a28' }] }),
  extra: (c) => {
    k.mat('baksteen').block(c.s(2.35) - 1.4, 3.6, 0, c.s(2.35) + 1.4, 7.7, WALL + 0.3, 'e6e6e2');
    k.block(c.s(2.35) - 1.1, 3.6, 0, c.s(2.35) + 1.1, 7.7, WALL + 0.55, 'e6e6e2');
    k.pane(c.s(2.35), 4.2, 6.4, 1.85, { z: WALL + 0.56, colour: '1d2535', glass: GLASS, cols: 3, rows: 3, frame: 0.07, depth: 0.06 });
    k.pane(c.s(2.35), 6.85, 7.5, 1.85, { z: WALL + 0.56, colour: '1d2535', glass: GLASS, cols: 3, rows: 1, frame: 0.06, depth: 0.06 });
    k.mat('natuursteen').block(c.s(2.35) - 1.45, 6.5, 0, c.s(2.35) + 1.45, 6.7, WALL + 0.34, WIT); k.block(c.s(2.35) - 1.45, 7.7, 0, c.s(2.35) + 1.45, 7.9, WALL + 0.34, WIT);
  },
});

// ── 63 (BAG 0014100010955958, 4,8 m, BAG h 9,15; 1870; gemeentelijk monument): de Vliegende Hollander (OSM). Rode baksteen met hoge boogramen in crème omlijsting, twee lagen, houten bruinoranje pui met blauwe etalageruit.
//    Kleur gemeten: Mapillary 489289022284616 (2020-06-26, zon), vak 1345,340,30,100 --zon (zonder wb) → #745756. Crème kozijnen en bruine pui geschat (niet gemeten).
//    GEZIEN schuin (52°); twee assen volgens de foto, dakvorm geschat. ──
const g63 = gevel('0014100010955958', [13.7, 513.4], [18.2, 511.6]);
const BR63 = '745756', CR63 = 'e6dcc4';
huis(k, {
  knoop: 'zd63-voor', W: g63.breedte, mat: 'baksteen', col: BR63, eave: 8.7, winCol: CR63, glass: GLASS, puiH: 3.5,
  rows: [
    { y0: 4.0, y1: 6.3, cols: [1.3, 3.5], w: 1.2, arch: 0.45, rows: 4, paneO: { colour: CR63, arched: 0.45 } },
    { y0: 6.9, y1: 8.4, cols: [1.3, 3.5], w: 1.2, rows: 3, paneO: { colour: CR63 } },
  ],
  cornice: { y: 8.7, col: CR63, big: 0.9 },
  roof: { y0: 8.8, y1: 9.15, diep: 7, col: ROOF, uit: 0.15 },
  pui: (c) => winkelPui(k, c, { h: 3.5, frame: 'a35a2b', glass: '263a8a', back: '2a2018', plint: 0.5, plintCol: '7a4527',
    wins: [{ x: 1.2, w: 1.7, cols: 2, y1: 2.9 }, { x: 3.4, w: 1.7, cols: 2, y1: 2.9 }] }),
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L, 3.5, 0, c.R, 4.0, WALL + 0.12, '7a4527');
    merkBord(k, 'de Vliegende Hollander', { x: c.s(2.4), y: 3.75, z: WALL + 0.13, w: 3.9, h: 0.34, tekst: 'De Vliegende Hollander', bord: false, fg: 'e8d9b8', font: 'lobster', frac: 0.8 });
  },
});

// ── 65 (BAG 0014100010917777, 17,9 m, BAG h 14,51; 1915; Kleine Haddingestraat 12c–h / Gedempte Zuiderdiep 65): Ekoplaza. Brede rode baksteengevel met vier lagen boogramen in crème omlijsting, smeedijzeren balkons, begane grond met grijze stijlen, lavendelkleurige luifel en opschrift EKOPLAZA.
//    Kleur gemeten: Mapillary 772377566811712 (2020-06-26, zon), vak 1555,110,20,90 --zon (zonder wb) → #946c65 (smalle baksteenstrook; licht: de zon stond laag op dit vak). Crème omlijsting, luifel (#7a6bb5) en grijs geschat.
//    GEZIEN schuin (50°); aantal assen (7) en balkons uit de foto's, bovenste laag geschat. ──
const g65 = gevel('0014100010917777', [-2.7, 520.5], [13.7, 513.4]);
const BR65 = '946c65', CR65 = 'e4dccb';
const cols65 = [1.5, 3.9, 6.3, 8.7, 11.1, 13.5, 15.9];
huis(k, {
  knoop: 'zd65-voor', W: g65.breedte, mat: 'baksteen', col: BR65, eave: 13.9, winCol: CR65, glass: GLASS, puiH: 4.0,
  rows: [
    { y0: 4.7, y1: 7.2, cols: cols65, w: 1.2, arch: 0.4, rows: 4, paneO: { colour: CR65, arched: 0.4 } },
    { y0: 8.2, y1: 10.7, cols: cols65, w: 1.2, arch: 0.4, rows: 4, paneO: { colour: CR65, arched: 0.4 } },
    { y0: 11.7, y1: 13.2, cols: cols65, w: 1.1, rows: 3, paneO: { colour: CR65 } },
  ],
  cornice: { y: 13.9, col: CR65, big: 1.1 },
  roof: { y0: 14.0, y1: 14.5, diep: 9, col: ROOF, uit: 0.15 },
  pui: (c) => winkelPui(k, c, { h: 4.0, frame: '8f8f94', glass: '2a2540', back: '3a3640', plint: 0.5, plintCol: '8f8f94',
    wins: [2.6, 6.6, 10.6, 14.6].map((x) => ({ x, w: 3.6, cols: 3, y1: 3.3 })) }),
  extra: (c) => {
    k.mat('natuursteen').block(c.L, 4.0, 0, c.R, 4.4, WALL + 0.1, '9a9aa0'); // grijze balk boven de pui
    luifel(k, c.L + 0.2, c.R - 0.2, 3.95, 3.15, 1.0, ['7a6bb5'], { rand: '5d4f98', val: 0.25 });
    merkBord(k, 'EKOPLAZA', { x: c.s(3.2), y: 4.2, z: WALL + 0.12, w: 2.4, h: 0.32, tekst: 'EKOPLAZA', bord: true, bg: '5b2a86', fg: 'f2eef8', font: 'archivo', frac: 0.65, bordDiepte: 0.04, pad: 0.25 });
    // smeedijzeren balkons op de tweede laag (boven de pui-as 2 en 5)
    for (const x of [3.9, 11.1]) {
      k.mat('natuursteen').block(c.s(x) - 1.2, 8.0, 0, c.s(x) + 1.2, 8.14, WALL + 0.85, 'd9d1be');
      k.mat('ijzer'); k.block(c.s(x) - 1.2, 9.0, WALL + 0.8, c.s(x) + 1.2, 9.05, WALL + 0.85, 'e4dccb');
      for (let i = 0; i <= 12; i++) k.block(c.s(x) - 1.2 + i * 0.2, 8.14, WALL + 0.82, c.s(x) - 1.16 + i * 0.2, 9.0, WALL + 0.84, 'e4dccb');
    }
  },
});

// ── 69 (BAG 0014100010955963, 6,4 m, BAG h 8,94; 1924): Café de Luna. Rode baksteen met crème kozijnen, links een raam met gele glas-in-loodbovenlichten, rechts een gefacetteerde erker met gele roeden, kapvlak met twee dakkapellen, op de begane grond een grote zwarte terrasluifel met het opschrift 'Café de Luna'.
//    Kleur gemeten: Mapillary 529687801523585 (2018-09-04, zon), vak 1215,420,35,120 --zon (zonder wb) → #ad9180 (baksteenpijler naast het raam; dit beeld is neutraler dan de 2020-beelden: baksteen oogt er licht oranjebruin). Kozijncrème en luifel geschat.
//    GEZIEN schuin (±40°); erker met drie facetten benaderd met één blok. ──
const g69 = gevel('0014100010955963', [-22.4, 528.7], [-16.4, 526.4]);
const BR69 = 'ad9180', CR69 = 'ece3cc';
huis(k, {
  knoop: 'zd69-voor', W: g69.breedte, mat: 'baksteen', col: BR69, eave: 6.9, winCol: CR69, glass: GLASS, puiH: 3.3,
  rows: [{ y0: 4.4, y1: 6.2, cols: [1.15], w: 1.1, rows: 5, paneO: { colour: CR69 } }],
  roof: { y0: 7.0, y1: 8.94, diep: 7, col: ROOF, uit: 0.3 },
  pui: (c) => winkelPui(k, c, { h: 3.3, frame: '2a2a2c', glass: '17191b', back: '1c1c1e', wins: [{ x: 3.2, w: 5.4, cols: 4, y1: 2.9 }] }),
  extra: (c) => {
    erker(k, c, 4.3, 2.8, 4.2, 6.6, 0.55, CR69, CR69, GLASS, { cols: 3, rows: 3, mat: 'pleister', top: '4c4f55' });
    k.pane(c.s(4.3), 6.2, 6.5, 2.3, { z: WALL + 0.52, colour: CR69, glass: 'c99a3a', cols: 4, rows: 1, frame: 0.04, depth: 0.04 }); // gele roeden
    k.mat('natuursteen').block(c.L - 0.03, 6.9, 0, c.R + 0.03, 7.1, WALL + 0.25, CR69); // kroonlijst
    for (const x of [1.5, 4.7]) { // dakkapellen
      k.mat('baksteen').block(c.s(x) - 0.65, 7.1, -1.0, c.s(x) + 0.65, 8.5, WALL + 0.2, BR69);
      k.pane(c.s(x), 7.3, 8.3, 0.85, { z: WALL + 0.21, colour: CR69, glass: GLASS, cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
      k.mat('dak').block(c.s(x) - 0.8, 8.5, -1.0, c.s(x) + 0.8, 8.65, WALL + 0.4, '2a2a2c');
    }
    luifel(k, c.L - 0.1, c.R + 0.1, 3.45, 2.85, 1.7, ['1b1b1d'], { rand: '1b1b1d', val: 0.35 });
    letters(k, 'Café de Luna', c.s(3.3), 3.0, WALL + 1.72, 3.0, 0.24, { font: 'lobster', colour: 'c2455a', depth: 0.02 });
  },
});

// ── 71 (BAG 0014100010920559, 9,8 m, BAG h 10,84; 1891; Radesingel 6 hoekpand): The Cabin (Mapillary 2018; OSM okt. 2026 noemt op nr. 71 Hamming van Seventer en Gezondheidscentrum: naam onzeker). Baksteen met crème banden, drie hoge ramen per laag in crème kozijnen met marineblauwe binnenkant, crème fries met bruine reliëfletters THE CABIN en hertenkop, donkergroene pui met kleine glas-in-loodramen.
//    Kleur gemeten: Mapillary 145065800849107 (2018-09-04, zon), vak 1810,450,60,40 --zon (zonder wb) → #827970 (grauwbruine steen; strookje met crème voeg, geschat qua tint). Crème (#ece4c8; meting #f5f4d8 overbelicht) en pui-groen (#2d4a3a) geschat.
//    GEZIEN schuin (±40°, Mapillary 2018); aantal assen (3 per laag) uit de foto. ──
const g71 = gevel('0014100010920559', [-32, 530.6], [-22.4, 528.7]);
const BR71 = '827970', CR71 = 'ece4c8', DG = '2d4a3a';
huis(k, {
  knoop: 'zd71-voor', W: g71.breedte, mat: 'baksteen', col: BR71, eave: 10.2, winCol: CR71, glass: GLASS, puiH: 3.3,
  rows: [
    { y0: 4.6, y1: 7.0, cols: [1.8, 4.9, 8.0], w: 1.6, rows: 4, paneO: { colour: CR71, cols: 2 } },
    { y0: 7.9, y1: 9.9, cols: [1.8, 4.9, 8.0], w: 1.5, rows: 4, paneO: { colour: CR71, cols: 2 } },
  ],
  roof: { y0: 10.3, y1: 10.84, diep: 8, col: ROOF, uit: 0.2 },
  pui: (c) => winkelPui(k, c, { h: 3.3, frame: DG, glass: '2a2e30', back: '25201d', plint: 0.5, plintCol: '6b4a3a',
    wins: [{ x: 3.4, w: 2.6, cols: 3, y0: 1.9, y1: 3.0 }, { x: 7.5, w: 3.6, cols: 3, y1: 3.0 }], doors: [{ x: 1.2, w: 0.95, col: DG, panelCol: DG }] }),
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.02, 3.3, 0, c.R + 0.02, 4.45, WALL + 0.12, CR71); // crème fries
    k.mat('schrijnwerk').block(c.L - 0.02, 3.25, 0, c.R + 0.02, 3.35, WALL + 0.16, DG);
    letters(k, 'THE CABIN', c.s(5.4), 3.9, WALL + 0.13, 4.2, 0.45, { font: 'archivoBlack', colour: '7a4a38', depth: 0.06 });
    k.mat('natuursteen'); for (const y of [7.35, 10.2]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.14, WALL + 0.05, CR71);
  },
});

const delen = [
  { knoop: 'zd59-voor', bag: '0014100010927665', gevel: g59 },
  { knoop: 'zd61-voor', bag: '0014100010948931', gevel: g61 },
  { knoop: 'zd63-voor', bag: '0014100010955958', gevel: g63 },
  { knoop: 'zd65-voor', bag: '0014100010917777', gevel: g65 },
  { knoop: 'zd69-voor', bag: '0014100010955963', gevel: g69 },
  { knoop: 'zd71-voor', bag: '0014100010920559', gevel: g71 },
];
save('gedempte-zuiderdiep-11', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-11.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
