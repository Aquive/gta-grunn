// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 10 (docs/panden/gedempte-zuiderdiep-10.md). Noordwand (kijkt naar het zuiden; links = west),
// van oost naar west: 47, 49, 51, 53, 55, 57. Bakken: node scripts/bake/gedempte-zuiderdiep-10.mjs.
// Assen per knoop: x rechts gezien vanaf de straat, y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { winkelPui, luifel, erker } from './gz1011Kit.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const ROOF = '4c4f55', GLASS = '1d2328', CREAM = 'e9e1cd';

// ── 47 (BAG 0014100010920549, 5,7 m, BAG h 13,61; 1915): Firma Mulder (feestartikelen). Rode baksteen, drie verdiepingen met twee smalle ramen in crème kozijnen en gemetselde ontlastingsbogen; oranjegele pui met rood-geel gestreepte luifel ('FEESTKLEDING OP DE 1e ETAGE').
//    Kleur gemeten: Mapillary 319011776335646 (2020-06-26, zon), vak 1920,240,45,70 --zon (geen wb: geen wit vlak in dezelfde zon) → #795349. Pui/luifel/kozijnen geschat uit de foto (niet gemeten).
//    GEZIEN: schuin (±54°) op de foto's; ramen en hoogtes uit rechtgetrokken uitsnede, GESCHAT: aantal verdiepingen binnen BAG-hoogte, dak. ──
const g47 = gevel('0014100010920549', [57.4, 494.8], [62.6, 492.5]);
huis(k, {
  knoop: 'zd47-voor', W: g47.breedte, mat: 'baksteen', col: '795349', eave: 12.8, winCol: CREAM, glass: GLASS, puiH: 3.55,
  rows: [
    { y0: 4.5, y1: 6.9, cols: [1.45, 4.2], w: 1.15, rows: 4, paneO: { colour: CREAM } },
    { y0: 7.7, y1: 10.1, cols: [1.45, 4.2], w: 1.15, rows: 4, paneO: { colour: CREAM } },
    { y0: 10.9, y1: 12.1, cols: [1.45, 4.2], w: 1.15, rows: 3, paneO: { colour: CREAM } },
  ],
  roof: { y0: 12.9, y1: 13.6, diep: 8, col: ROOF, uit: 0.2 },
  pui: (c) => winkelPui(k, c, { h: 3.55, frame: 'e8a43a', glass: '2a2420', back: '2a2018', plint: 0.5, plintCol: 'a82e2a',
    wins: [{ x: 2.0, w: 2.6, cols: 3, y1: 3.0 }], doors: [{ x: 4.65, w: 0.9, col: 'a82e2a', panelCol: 'a82e2a' }] }),
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L, 3.55, 0, c.R, 4.15, WALL + 0.14, 'e2a03a'); // oranje fascia
    merkBord(k, 'Firma Mulder', { x: c.s(c.W / 2), y: 3.85, z: WALL + 0.15, w: 3.6, h: 0.42, tekst: 'Firma Mulder', bord: false, fg: '3a2418', font: 'playfair', frac: 0.75 });
    luifel(k, c.L + 0.1, c.R - 0.1, 3.5, 2.7, 0.95, ['f0b21e', 'c8312b'], { rand: 'c8312b', val: 0.22 });
    k.mat('natuursteen'); for (const x of [1.45, 4.2]) k.block(c.s(x) - 0.62, 6.95, 0, c.s(x) + 0.62, 7.05, WALL + 0.05, 'e9e1cd');
  },
});

// ── 49 (BAG 0014100010934657, 6,0 m, BAG h 10,23; 1934): Poké Spot. Amsterdamse School: donkere rode baksteen in lange smalle strekken, rechts een afgeronde erker over twee verdiepingen met witte raamband en sluitstenen, links brede ramen met witte kozijnen; begane grond met donkere houten pui en oranje opschrift.
//    Kleur gemeten: Mapillary 319011776335646 (2020-06-26, zon), vak 1660,548,100,35 --zon (zonder wb) → #654b46 (vak 1660,545,150,45 met rood luifelrandje: #7d4f43, verworpen). Opschrift-oranje geschat (#f0501e).
//    GEZIEN schuin; afronding van de erker benaderd met drie blokken. ──
const g49 = gevel('0014100010934657', [48.2, 498.7], [53.7, 496.3]);
const BR49 = '654b46', WIT = 'ebe8e0';
huis(k, {
  knoop: 'zd49-voor', W: g49.breedte, mat: 'baksteen', col: BR49, eave: 9.6, winCol: WIT, glass: GLASS, puiH: 3.45,
  rows: [
    { y0: 4.2, y1: 6.6, cols: [1.5], w: 2.4, rows: 4, paneO: { colour: WIT, cols: 3 } },
    { y0: 7.2, y1: 9.0, cols: [1.4], w: 1.5, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 9.7, y1: 10.2, diep: 6, col: ROOF, uit: 0.2 },
  pui: (c) => winkelPui(k, c, { h: 3.45, frame: '3a2218', glass: '161a1c', back: '1e1613', plint: 0.7, plintCol: 'b9b4ac',
    wins: [{ x: 1.5, w: 2.7, cols: 3, y1: 3.0 }, { x: 4.0, w: 1.4, cols: 1, y1: 3.0 }], doors: [{ x: 5.15, w: 0.8, col: '3a2218' }] }),
  extra: (c) => {
    // afgeronde erker rechts (drie blokken), eerste en tweede verdieping
    const xr = 4.55;
    k.mat('baksteen');
    k.block(c.s(xr) - 1.0, 3.6, 0, c.s(xr) + 1.0, 9.6, WALL + 0.38, BR49);
    k.block(c.s(xr) - 0.75, 3.6, 0, c.s(xr) + 0.75, 9.6, WALL + 0.62, BR49);
    k.mat('natuursteen').block(c.s(xr) - 1.05, 3.5, 0, c.s(xr) + 1.05, 3.62, WALL + 0.42, WIT);
    k.block(c.s(xr) - 1.05, 6.8, 0, c.s(xr) + 1.05, 6.95, WALL + 0.42, WIT);
    k.pane(c.s(xr), 4.2, 6.55, 1.45, { z: WALL + 0.63, colour: WIT, glass: GLASS, cols: 3, rows: 4, frame: 0.06, depth: 0.05 });
    k.pane(c.s(xr), 7.3, 9.0, 1.45, { z: WALL + 0.63, colour: WIT, glass: GLASS, cols: 2, rows: 3, frame: 0.06, depth: 0.05 });
    k.mat('natuursteen').block(c.s(xr) - 1.05, 9.55, 0, c.s(xr) + 1.05, 9.7, WALL + 0.42, WIT);
    // opschrift POKE SPOT (oranje, zoals foto) boven de pui
    k.mat('baksteen').block(c.L, 3.45, 0, c.R, 4.0, WALL + 0.04, BR49);
    letters(k, 'POKÉ SPOT', c.s(2.2), 3.72, WALL + 0.05, 2.6, 0.38, { font: 'archivoBlack', colour: 'f0501e', depth: 0.05 });
  },
});

// ── 51 (BAG 0014100010951611, 8,8 m, BAG h 13,9; 1935): Diana Hairdesign. Donkerbruine baksteen, vier lagen met witte hoek- en erkerramen (kiepramen op de bovenste lagen), grijze steenbanden, begane grond met zwart bord DIANA hairdesign beauty barber en klinkerplint, deur rechts.
//    Kleur gemeten: Mapillary 3974583182632239 (2020-06-26, zon), vak 1755,170,30,150 --zon (zonder wb) → #504444 (donker; een smalle baksteenstrook naast het erkerraam). Witte kozijnen/steenbanden geschat.
//    GEZIEN schuin; asverdeling uit de uitsnede, bovenste lagen GESCHAT. ──
const g51 = gevel('0014100010951611', [40.1, 502.2], [48.2, 498.7]);
const BR51 = '504444';
huis(k, {
  knoop: 'zd51-voor', W: g51.breedte, mat: 'baksteen', col: BR51, eave: 13.3, winCol: WIT, glass: GLASS, puiH: 3.5,
  rows: [
    { y0: 4.3, y1: 6.6, cols: [1.6, 4.6], w: 2.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.2, y1: 9.5, cols: [1.6, 4.6], w: 2.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.1, y1: 12.4, cols: [1.6, 4.6], w: 2.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 4.3, y1: 6.6, cols: [7.5], w: 1.0, rows: 3, paneO: { colour: WIT } },
    { y0: 7.2, y1: 9.5, cols: [7.5], w: 1.0, rows: 3, paneO: { colour: WIT } },
    { y0: 10.1, y1: 12.4, cols: [7.5], w: 1.0, rows: 3, paneO: { colour: WIT } },
  ],
  roof: { y0: 13.4, y1: 13.9, diep: 8, col: ROOF, uit: 0.15 },
  pui: (c) => winkelPui(k, c, { h: 3.5, frame: '1c1c1c', glass: '2a2e30', back: '25201d', plint: 0.9, plintCol: '5b4a42',
    wins: [{ x: 3.0, w: 4.0, cols: 3, y1: 3.1 }], doors: [{ x: 7.6, w: 0.95, col: 'e8e6e0', panelCol: 'e8e6e0' }] }),
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [3.5, 6.75, 9.65, 12.55]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.2, WALL + 0.06, '8d8a86');
    merkBord(k, 'DIANA', { x: c.s(3.0), y: 3.25, z: WALL + 0.02, w: 3.4, h: 0.42, tekst: 'DIANA', bord: true, bg: '1a1a1a', fg: 'e8e4dc', font: 'archivo', frac: 0.7, bordDiepte: 0.05, pad: 0.3 });
    k.mat('natuursteen').block(c.L - 0.02, 13.3, 0, c.R + 0.02, 13.55, WALL + 0.12, '8d8a86'); // deklijst
  },
});

// ── 53 (BAG 0014100010909239, 5,6 m, BAG h 10,49; 1910; gemeentelijk monument): De Herbivoor. Rode baksteen met witte en gele baksteenbanden, gele kozijnen met rode roeden, op de tweede laag een gele erker, tandfries en kantelen met jaartal 1910 boven; geel houten pui.
//    Kleur: Commons 'Gedempte Zuiderdiep 53-55.jpg' (CC BY-SA 3.0, 2014-01, bewolkt/schemer), vak 1225,880,40,90 → #835854 (bewolkt = geschat; geen neutraal wit vlak: de crème banden zijn te smal, wb-vak 1237,846,33,12 bleek baksteen en is verworpen).
//    Naam: OSM (okt. 2026) 'De Herbivoor' op nr. 53; op Mapillary 2020 stond de zaak nog op nr. 59 en zat hier (boarded) Giovanni's: OSM wint (nieuwer). Bordvorm geschat (geel bord, donkere letters, zoals het bord van 2020). ──
const g53 = gevel('0014100010909239', [34.9, 504.4], [40.1, 502.2]);
const BR53 = '835854', GEEL = 'e2b01f', RODE = 'b0452f';
{
  const W = g53.breedte;
  const holes = [];
  huis(k, {
    knoop: 'zd53-voor', W, mat: 'baksteen', col: BR53, eave: 9.55, winCol: GEEL, glass: GLASS, puiH: 3.7,
    rows: [
      { y0: 4.3, y1: 6.5, cols: [0.95, 4.65], w: 1.15, rows: 4, paneO: { colour: GEEL } },
      { y0: 7.3, y1: 9.1, cols: [0.9, 2.8, 4.7], w: 1.05, rows: 4, paneO: { colour: GEEL } },
    ],
    pui: (c) => winkelPui(k, c, { h: 3.7, frame: GEEL, glass: '1f2224', back: '2b2a22', plint: 0.5, plintCol: 'b9a02a',
      wins: [{ x: 2.8, w: 4.2, cols: 3, y1: 3.0 }] }),
    extra: (c) => {
      erker(k, c, 2.8, 1.3, 4.3, 6.7, 0.5, GEEL, GEEL, GLASS, { cols: 2, rows: 4, mat: 'schrijnwerk', top: 'b9a02a' });
      k.mat('natuursteen'); for (const y of [3.7, 6.75, 9.55]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.14, WALL + 0.05, 'e2d8c4'); // crème banden
      // kantelen/parapet
      k.mat('baksteen'); k.block(c.L, 9.55, 0, c.R, 10.45, WALL, BR53);
      for (const x of [0.75, 1.6, 2.45, 3.3, 4.15]) k.mat('baksteen').block(c.s(x), 9.9, WALL - 0.01, c.s(x) + 0.35, 10.45, WALL + 0.06, 'a06a5a');
      merkBord(k, 'De Herbivoor', { x: c.s(2.8), y: 3.5, z: WALL + 0.02, w: 3.6, h: 0.42, tekst: 'de herbivoor', bord: true, bg: 'e2a92b', fg: '2a2018', font: 'archivo', frac: 0.7, bordDiepte: 0.05, pad: 0.3 });
      luifel(k, c.L + 0.1, c.R - 0.1, 3.3, 2.6, 0.9, ['e8d9a8', 'c9b57a'], { rand: 'c9b57a' });
    },
  });
}

// ── 55 (BAG 0014100010951610, 4,9 m, BAG h 10,56; 1904; gemeentelijk monument): Hanasato. Rode baksteen met crème banden, groene kozijnen met rode omlijsting, bovenin drie smalle ramen, daaronder twee boogramen en een groene erker op een groen paneel; begane grond met rood-wit gestreepte luifels, opschrift HANASATO en groene deur rechts; kantelen met spitsboogvormige openingen.
//    Kleur: Commons 'Gedempte Zuiderdiep 53-55.jpg' (2014-01, bewolkt), vak 392,660,45,200 → #7d504c (geschat: bewolkt, geen neutraal vak). Kozijngroen (#2f8f5a) en rood (#c7452e) uit de foto, niet gemeten.
//    GEZIEN frontaal. ──
const g55 = gevel('0014100010951610', [30.3, 506.2], [34.9, 504.4]);
const BR55 = '7d504c', GROEN = '2f8f5a';
huis(k, {
  knoop: 'zd55-voor', W: g55.breedte, mat: 'baksteen', col: BR55, eave: 9.7, winCol: GROEN, glass: GLASS, puiH: 3.5,
  rows: [
    { y0: 7.0, y1: 9.1, cols: [0.85, 2.45, 4.05], w: 1.0, rows: 4, paneO: { colour: GROEN } },
    { y0: 4.2, y1: 6.5, cols: [0.9, 4.0], w: 1.05, arch: 0.35, rows: 4, paneO: { colour: GROEN, arched: 0.35 } },
  ],
  pui: (c) => winkelPui(k, c, { h: 3.5, frame: GROEN, glass: '1f2a26', back: '2a2220', plint: 0.5, plintCol: 'b8452c',
    wins: [{ x: 1.1, w: 0.9, cols: 1, y1: 2.9 }, { x: 2.6, w: 1.4, cols: 2, y1: 2.9 }], doors: [{ x: 4.0, w: 0.85, col: GROEN, panelCol: GROEN }] }),
  extra: (c) => {
    erker(k, c, 2.45, 1.35, 4.2, 6.7, 0.5, GROEN, GROEN, GLASS, { cols: 2, rows: 4, mat: 'schrijnwerk', top: GROEN });
    k.mat('natuursteen'); for (const y of [3.55, 6.8, 9.7]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.14, WALL + 0.05, 'e2d8c4');
    k.mat('baksteen'); k.block(c.L, 9.7, 0, c.R, 10.5, WALL, BR55);
    for (const x of [0.5, 1.2, 1.9, 2.6, 3.3, 4.0]) k.block(c.s(x), 9.95, WALL - 0.01, c.s(x) + 0.28, 10.5, WALL + 0.05, 'a06a5a');
    luifel(k, c.L + 0.05, c.s(2.0), 3.35, 2.65, 0.8, ['b2262c', 'f2ece0'], { rand: '7a1c24' });
    luifel(k, c.s(2.1), c.s(3.75), 3.35, 2.65, 0.8, ['b2262c', 'f2ece0'], { rand: '7a1c24' });
    letters(k, 'HANASATO', c.s(2.9), 3.2, WALL + 0.9, 1.4, 0.18, { font: 'archivo', colour: 'f2ece0', depth: 0.02 });
  },
});

// ── 57 (BAG 0014100010948920, 3,8 m, BAG h 7,8; 1915): Bootcentrum (OSM okt. 2026; op de foto van 2020 'Kleding van de Kust'). Crème stucwerk, twee lagen met marineblauwe kozijnen en een donkerblauwe mansardekap met dakkapel, marineblauwe doekluifel, rode lantaarn.
//    Kleur gemeten: Mapillary 489289022284616 (2020-06-26, zon), vakken 2010,330,30,200 en 1875,400,30,110 --zon (zonder wb) → #f6efd6 / #f6efd9 (stuc). Marineblauw geschat (#1f2a3d, schaduwvlak verworpen).
//    GEZIEN schuin (52°); raamverdeling uit de foto. ──
const g57 = gevel('0014100010948920', [26.8, 507.8], [30.3, 506.2]);
const MARINE = '1f2a3d';
huis(k, {
  knoop: 'zd57-voor', W: g57.breedte, mat: 'pleister', col: 'f6efd6', eave: 6.1, winCol: MARINE, glass: GLASS, puiH: 3.1,
  rows: [{ y0: 3.7, y1: 5.7, cols: [0.9, 2.7], w: 1.0, rows: 4, paneO: { colour: MARINE } }],
  pui: (c) => winkelPui(k, c, { h: 3.1, frame: MARINE, glass: '2a2e30', back: '2a2622', plint: 0.5, plintCol: 'cfc7b4',
    wins: [{ x: 1.0, w: 1.5, cols: 2, y1: 2.8 }], doors: [{ x: 2.9, w: 0.9, col: MARINE, panelCol: MARINE }] }),
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 6.05, 0, c.R + 0.03, 6.3, WALL + 0.2, MARINE); // dakgoot/kroonlijst
    k.mat('dak').add([[c.L, 6.3, WALL + 0.2], [c.R, 6.3, WALL + 0.2], [c.R, 7.9, -0.3], [c.L, 7.9, -0.3]], [[0, 1, 2, 3], [3, 2, 1, 0]], MARINE); // mansardekap
    k.mat('dak').add([[c.L, 6.3, WALL + 0.2], [c.L, 7.9, -0.3], [c.L, 6.3, -0.3]], [[0, 1, 2], [2, 1, 0]], MARINE);
    k.add([[c.R, 6.3, WALL + 0.2], [c.R, 6.3, -0.3], [c.R, 7.9, -0.3]], [[0, 1, 2], [2, 1, 0]], MARINE);
    k.pane(c.s(1.9), 6.6, 7.5, 0.8, { z: WALL + 0.0, colour: 'e8e6e0', glass: GLASS, cols: 2, rows: 2, frame: 0.05, depth: 0.05 }); // dakkapelraam
    luifel(k, c.L + 0.05, c.R - 0.05, 3.3, 2.5, 1.2, ['1c2540'], { rand: '1c2540', val: 0.3 });
    letters(k, 'BOOTCENTRUM', c.s(1.9), 2.58, WALL + 1.22, 2.4, 0.16, { font: 'archivo', colour: 'f2f2ee', depth: 0.02 });
  },
});

const delen = [
  { knoop: 'zd47-voor', bag: '0014100010920549', gevel: g47 },
  { knoop: 'zd49-voor', bag: '0014100010934657', gevel: g49 },
  { knoop: 'zd51-voor', bag: '0014100010951611', gevel: g51 },
  { knoop: 'zd53-voor', bag: '0014100010909239', gevel: g53 },
  { knoop: 'zd55-voor', bag: '0014100010951610', gevel: g55 },
  { knoop: 'zd57-voor', bag: '0014100010948920', gevel: g57 },
];
save('gedempte-zuiderdiep-10', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-10.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
