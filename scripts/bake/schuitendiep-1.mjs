// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Schuitendiep, plak 1: hoekpand Sint Jansstraat 25 / Schuitendiep (Bike Shop; BAG 0014100010941679): noordgevel + oostgevel (Schuitendiep), en Schuitendiep 1 (BAG 0014100010906522) oostgevel.
// 941680 (1a–c), 951532 (3) en 958907 (Schuitendiep 6) niet gebakken (zie docs/panden/schuitendiep-1.md).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// Kleur: Mapillary 519050619102032 (2020-04, zon laag, noordgevel in de zon) vak 1292,200,35,100 → #a17165 en 1292,360,35,70 → #a57264, `--zon` zonder wb (geen wit in beeld in hetzelfde licht): gemiddeld #a36e65.
// Let op: de avondzon is warm, dus mogelijk iets te oranje. Bewolkte foto 3864881920296669 gaf #4e3c3e (bewolkt = geschat, te donker door belichting): niet gebruikt.
// Wit (plint, lijsten, kozijnen), zwarte voet en dak: geschat (overbelicht in de zon).
const BRK = 'a36e65', WIT = 'e9e6dc', ZWART = '2a2d2f', DAK = '3c3f46', KOZ = 'efece4', GL = '1d2328', DEUR = '23282a';

/** Witte benedenverdieping met zwarte voet; `glasX` = [x0, x1] (modelmaten vanaf links) van de grote etalage, `deurX` = [x0, x1] of null. */
function pui(c, { glasX, deurX, hoog = 4.3 }) {
  const { L, R, s } = c;
  k.mat('natuursteen').block(L + 0.005, 0, 0, R - 0.005, 0.7, WALL + 0.06, ZWART);
  k.mat('pleister');
  const wit = (a, b, y0 = 0.7, y1 = hoog) => k.block(s(a), y0, 0, s(b), y1, WALL + 0.05, WIT);
  let x = 0;
  const gaten = [];
  if (deurX) gaten.push(deurX);
  if (glasX) gaten.push(glasX);
  gaten.sort((a, b) => a[0] - b[0]);
  for (const [a, b] of gaten) { if (a > x) wit(x, a); x = b; }
  if (x < c.W) wit(x, c.W);
  if (deurX) {
    const [a, b] = deurX;
    wit(a, b, 3.4, hoog);
    k.mat('schrijnwerk').block(s(a), 0.7, WALL - 0.04, s(b), 3.4, WALL + 0.03, DEUR);
    k.mat('natuursteen').block(s(a) - 0.12, 3.4, 0, s(b) + 0.12, 3.62, WALL + 0.1, WIT);
  }
  if (glasX) {
    const [a, b] = glasX, w = b - a, xm = s((a + b) / 2);
    wit(a, b, 0.7, 0.95); wit(a, b, 3.25, 3.4);
    k.pane(xm, 0.95, 3.25, w - 0.1, { z: WALL - 0.04, colour: KOZ, glass: '3a4448', cols: Math.max(2, Math.round(w / 1.4)), rows: 1, frame: 0.06, depth: 0.06 });
    k.pane(xm, 3.4, hoog - 0.05, w - 0.1, { z: WALL - 0.04, colour: KOZ, glass: '2a3236', cols: Math.max(3, Math.round(w / 0.75)), rows: 2, frame: 0.05, depth: 0.05 });
  }
  k.mat('pleister').block(L - 0.03, hoog, 0, R + 0.03, hoog + 0.14, WALL + 0.07, WIT);
}

// ── Sint Jansstraat 25 / Schuitendiep, noordgevel (BAG 0014100010941679, 7,2 m, h 16,9; 1939): rode baksteen, drie assen op drie verdiepingen (witte kozijnen met roeden, kleine lateien),
//    begane grond wit met zwarte voet: toegangsdeur links (ronde witte omlijsting), etalage met stalen roeden (Bike Shop), witte kroonlijst, donker pannendak. ──
const gN = gevel('0014100010941679', [342.3, -39.2], [335.2, -38.2]);
{
  const W = gN.breedte, ax = [1.2, 3.7, 6.1];
  huis(k, {
    knoop: 'sj25-noord', W, mat: 'baksteen', col: BRK, eave: 15.3, winCol: KOZ, glass: GL, puiH: 4.3,
    rows: [5.0, 8.4, 12.0].map((y0) => ({ y0, y1: y0 + 2.3, cols: ax, w: 1.2, rows: 4, sillCol: WIT, paneO: { colour: KOZ, cols: 2 } })),
    pui: (c) => pui(c, { glasX: [3.0, c.W], deurX: [0.6, 1.9] }),
    cornice: { y: 15.3, col: WIT, big: 1.1 },
    roof: { y0: 15.9, y1: 17.0, diep: 5, col: DAK, uit: 0.5 },
  });
}

// ── Sint Jansstraat 25, oostgevel aan het Schuitendiep (6,6 m): benedenverdieping wit met brede etalage, daarboven een brede erker met vijf lichten en twee verdiepingen met drie ramen. ──
const gO = gevel('0014100010941679', [345.3, -33.3], [343.1, -39.5]);
{
  const W = gO.breedte;
  huis(k, {
    knoop: 'sj25-oost', W, mat: 'baksteen', col: BRK, eave: 15.3, winCol: KOZ, glass: GL, puiH: 4.3,
    rows: [
      { y0: 5.0, y1: 7.3, cols: [W / 2], w: W - 1.4, rows: 3, sillCol: WIT, paneO: { colour: KOZ, cols: 5 } },
      ...[8.4, 12.0].map((y0) => ({ y0, y1: y0 + 2.3, cols: [1.1, W / 2, W - 1.1], w: 1.2, rows: 4, sillCol: WIT, paneO: { colour: KOZ, cols: 2 } })),
    ],
    pui: (c) => pui(c, { glasX: [0.5, c.W - 0.5] }),
    cornice: { y: 15.3, col: WIT, big: 1.1 },
    roof: { y0: 15.9, y1: 17.0, diep: 5, col: DAK, uit: 0.5 },
  });
}

// ── Schuitendiep 1 (BAG 0014100010906522, 7,1 m, h 13,9; 1939), oostgevel: zelfde stijl: wit gepleisterde plint met rondboogdeur, drie verdiepingen met drie smalle ramen, witte kroonlijst. ──
const g1 = gevel('0014100010906522', [348.9, -23.1], [346.6, -29.8]);
{
  const W = g1.breedte, ax = [1.2, W / 2, W - 1.2];
  huis(k, {
    knoop: 'sd1-oost', W, mat: 'baksteen', col: BRK, eave: 12.6, winCol: KOZ, glass: GL, puiH: 3.9,
    rows: [4.5, 7.7, 10.1].map((y0, i) => ({ y0, y1: y0 + (i === 0 ? 2.3 : 1.9), cols: ax, w: 1.0, rows: 4, sillCol: WIT, paneO: { colour: KOZ, cols: 2 } })),
    pui: (c) => pui(c, { glasX: [2.8, c.W - 0.4], deurX: [0.5, 1.7], hoog: 3.9 }),
    cornice: { y: 12.6, col: WIT, big: 1.0 },
    roof: { y0: 13.2, y1: 13.9, diep: 4, col: DAK, uit: 0.4 },
  });
}

const delen = [
  { knoop: 'sj25-noord', bag: '0014100010941679', gevel: gN },
  { knoop: 'sj25-oost', bag: '0014100010941679', gevel: gO },
  { knoop: 'sd1-oost', bag: '0014100010906522', gevel: g1 },
];
save('schuitendiep-1', k, delen, { bron: 'docs/panden/schuitendiep-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
