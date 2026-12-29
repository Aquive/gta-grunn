// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westersingel, plak 8: nr. 38 en 40 (westkant, gevels kijken naar het oosten; links = zuid). Nr. 36 (hoek), 42, 44, Hofstede de Grootkade 1a niet gebakken
// (geen eigen foto of alleen grazend). Bronnen, kleuren en gezien/geschat: docs/panden/westersingel-8.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// Kleur: Mapillary 2126679440807733 (2020-05-29, 4032×3024, Display P3 → sRGB), gevels in de schaduw op een zonnige foto:
//   baksteen vak 340,1320,55,160 met `--schaduw --wit 705,1248,40,14` (wit lateivlak huis 40, zelfde schaduw) → #4d423d;
//   crème band onder de kroonlijst vak 200,1082,60,22 (zelfde wit-anker) → #b69e85; wit (kozijnen, lateien) = het anker zelf (WIT #efece4).
//   Dak (leien/pannen) en deuren: geschat. Schuin gezien (±65° op de gevel): indeling en hoogtes uit de foto, assen geschat.
const BRK = '4d423d', CREM = 'b69e85', WIT = 'efece4', DAKLEI = '36383e', DAKPAN = '5a3a32', DEUR = '2b302c', GL = '1d2328';

// ── Westersingel 38 (BAG 0014100010920997, 8,1 m, BAG h 12,83; 1894): donkere baksteen, drie assen; begane grond twee rondboogramen en een rondboogdeur (rechts),
//    crème waterlijst, eerste verdieping drie hoge rondboogramen, crème kroonlijst met consoles, leien mansardekap met dakkapel (kuif) boven de middenas. ──
const g38 = gevel('0014100010920997', [-700, 83.8], [-697.9, 91.6]);
const AX = (W) => [W * 0.167, W * 0.5, W * 0.833];
{
  const W = g38.breedte, ax = AX(W);
  huis(k, {
    knoop: 'ws38-voor', W, mat: 'baksteen', col: BRK, eave: 8.55, winCol: WIT, glass: GL,
    rows: [
      { y0: 0.95, y1: 3.35, cols: [ax[0], ax[1]], w: 1.1, arch: 0.5, rows: 4, sill: false, paneO: { colour: WIT, glass: '3a4247', cols: 1, arched: 0.5 } },
      { y0: 0.1, y1: 3.4, cols: [ax[2]], w: 1.15, arch: 0.55, rows: 3, sill: false, paneO: { colour: DEUR, glass: '2f3639', cols: 2, arched: 0.55, panel: 2.3, panelColour: DEUR } },
      { y0: 4.75, y1: 7.55, cols: ax, w: 1.2, arch: 0.5, rows: 5, sill: false, paneO: { colour: WIT, cols: 2, arched: 0.5 } },
    ],
    roof: { y0: 9.2, y1: 12.8, diep: 2.4, col: DAKLEI, uit: 0.45 },
    extra: (c) => {
      const { L, R, s } = c;
      k.mat('natuursteen');
      // plint en waterlijst boven de begane grond (crème)
      k.block(L + 0.005, 0, 0, R - 0.005, 0.55, WALL + 0.05, '6b625a');
      k.block(L - 0.03, 3.95, 0, R + 0.03, 4.4, WALL + 0.1, CREM);
      k.block(L - 0.05, 4.4, 0, R + 0.05, 4.52, WALL + 0.16, CREM);
      // kroonlijst met consoles
      k.mat('pleister');
      k.block(L - 0.04, 8.05, 0, R + 0.04, 8.55, WALL + 0.1, CREM);
      cornice(k, L, R, 8.55, CREM, 1.15);
      k.mat('natuursteen');
      for (let i = 0; i <= 8; i++) { const x = s(0.25 + (i * (W - 0.5)) / 8); k.block(x - 0.1, 7.65, 0, x + 0.1, 8.05, WALL + 0.22, CREM); }
      // dakkapel boven de middenas: wangen, klein raam, kuif
      const m = s(W / 2);
      k.mat('dak').block(m - 0.75, 9.2, 0, m + 0.75, 11.4, WALL + 0.35, '3a3d44');
      k.mat('natuursteen').block(m - 0.88, 11.4, 0, m + 0.88, 11.68, WALL + 0.5, CREM);
      k.pane(m, 9.65, 11.0, 0.7, { z: WALL + 0.31, colour: WIT, glass: GL, cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    },
  });
}

// ── Westersingel 40 (BAG 0014100010920996, 8,0 m, BAG h 12,32; 1895): donkere baksteen met witte lateien en waterlijsten, drie assen op de eerste verdieping (vierkante ramen),
//    begane grond links deur, rechts een driedelig erkerraam; crème band, kroonlijst, pannendak met vierkante dakkapel (wit) in het midden. ──
const g40 = gevel('0014100010920996', [-702, 76.1], [-700, 83.8]);
{
  const W = g40.breedte, ax = AX(W);
  huis(k, {
    knoop: 'ws40-voor', W, mat: 'baksteen', col: BRK, eave: 8.4, winCol: WIT, glass: GL, puiH: 3.55,
    rows: [
      { y0: 4.75, y1: 7.5, cols: ax, w: 1.15, rows: 5, sillCol: WIT, paneO: { colour: WIT, cols: 2 } },
    ],
    roof: { y0: 9.0, y1: 12.3, diep: 4.6, col: DAKPAN, uit: 0.4 },
    pui: (c) => {
      const { L, R, s } = c;
      // plint, deur links (donker), driedelig erkerraam rechts
      k.mat('natuursteen').block(L + 0.01, 0, 0, R - 0.01, 0.5, WALL + 0.05, '6b625a');
      k.mat('schrijnwerk').block(s(0.55), 0.5, 0, s(1.65), 3.2, WALL + 0.04, DEUR);
      k.block(s(0.45), 3.2, 0, s(1.75), 3.4, WALL + 0.08, WIT);
      const x0 = s(2.7), x1 = R - 0.5;
      k.mat('schrijnwerk').block(x0, 0.95, WALL - 0.04, x1, 3.35, WALL + 0.06, WIT);
      k.mat('glas');
      const n = 3, w = (x1 - x0 - 0.25) / n;
      for (let i = 0; i < n; i++) k.add([[x0 + 0.12 + i * w + 0.05, 1.05, WALL + 0.07], [x0 + 0.12 + (i + 1) * w - 0.05, 1.05, WALL + 0.07], [x0 + 0.12 + (i + 1) * w - 0.05, 3.25, WALL + 0.07], [x0 + 0.12 + i * w + 0.05, 3.25, WALL + 0.07]], [[0, 1, 2, 3]], GL);
    },
    extra: (c) => {
      const { L, R, s } = c;
      k.mat('natuursteen');
      // witte lateien boven de ramen en waterlijsten (de witte blokjes tussen de ramen)
      for (const x of ax) k.block(s(x) - 0.75, 7.5, 0, s(x) + 0.75, 7.78, WALL + 0.08, WIT);
      k.block(L - 0.02, 4.4, 0, R + 0.02, 4.58, WALL + 0.1, WIT);
      k.block(L - 0.02, 3.55, 0, R + 0.02, 3.78, WALL + 0.1, CREM);
      // kroonlijst en crème fries
      k.mat('pleister');
      k.block(L - 0.03, 8.0, 0, R + 0.03, 8.4, WALL + 0.07, CREM);
      cornice(k, L, R, 8.4, CREM, 1.05);
      // vierkante dakkapel (wit) in het midden
      const m = s(W / 2);
      k.mat('baksteen').block(m - 1.1, 9.0, 0, m + 1.1, 11.0, WALL + 0.25, BRK);
      k.mat('natuursteen').block(m - 1.28, 11.0, 0, m + 1.28, 11.35, WALL + 0.5, WIT);
      k.pane(m, 9.4, 10.8, 1.0, { z: WALL + 0.24, colour: WIT, glass: GL, cols: 2, rows: 3, frame: 0.06, depth: 0.06 });
    },
  });
}

const delen = [
  { knoop: 'ws38-voor', bag: '0014100010920997', gevel: g38 },
  { knoop: 'ws40-voor', bag: '0014100010920996', gevel: g40 },
];
save('westersingel-8', k, delen, { bron: 'docs/panden/westersingel-8.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
