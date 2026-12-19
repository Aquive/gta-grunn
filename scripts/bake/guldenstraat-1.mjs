// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Guldenstraat, plak 1: oostwand-blok uit 1996 (Guldenstraat 9, 7, 5, 3, 1 met de zuidgevel Tussen beide Markten) plus
// Guldenstraat 2 (Cappuvino, glasgevel aan het Vismarktplein) en Guldenstraat 8 (ICI PARIS XL).
// Bakken: node scripts/bake/guldenstraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/guldenstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog (0 = drempel), z naar buiten.
import { createKit, gableOutline, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkBord, ovaal, schijf } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Contour met rondboog erop (rechthoek + boog): y1 = aanzet, rise = pijl. */
const archContour = (x, y0, y1, w, rise, n = 12) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], ...k.roundTop(x, y1, w, { n, rise }).slice(1, -1).reverse(), [x - w / 2, y1]];
/** Zadeldak met de nok loodrecht op de gevel (voor een topgevel). */
const gabledRoof = (L, R, y0, y1, diep, col, uit = 0.2) => {
  k.mat('dak');
  for (const [a, b] of [[L, 0], [R, 0]]) {
    const q = [[a, y0, WALL + uit], [b, y1, WALL + uit], [b, y1, -diep], [a, y0, -diep]];
    k.add(q, [[0, 1, 2, 3]], col);
    k.add([...q].reverse(), [[0, 1, 2, 3]], col);
  }
};
/** Plat dak met opstaande rand achter een gevel. */
const flatRoof = (x0, x1, y, diep, col) => k.mat('dak').block(x0, y - 0.1, -diep, x1, y, WALL + 0.1, col);

// ── Oostwand-blok (1996): vijf eenheden van ±5,85 m, elk met rondboogpui, drie rijen vensters en een trapgevel ──
const E = { brick: '51302a', brickL: '603b31', cream: 'aaa595', creamD: '8f8a7b', slate: '3c4046', frame: 'e8e5da', black: '1f2125', glass: '4a5a66', rail: '2a2c2f' };
const EAVE = 14.9, TOP = 17.2;
const F = [[6.4, 8.3], [9.4, 11.3], [12.4, 14.3]]; // vensterrijen (onder, boven) per verdieping
const SPRING = 3.9, RISE = 1.9, OPEN = 4.5; // boogaanzet, pijl en breedte van de boogpui

/**
 * Eén eenheid. o: loggia (verdiepingen 1..2 met een inspringend balkon), merk (functie die de fascia vult), deur (x van de deur
 * in de pui), kleur van de ramen/pui.
 */
function eenheid(naam, g, o = {}) {
  const W = g.breedte, L = -W / 2, R = W / 2;
  k.node(naam);
  const gat = [archContour(0, 0, SPRING, OPEN, RISE)];
  const loggia = new Set(o.loggia ?? []);
  F.forEach(([a, b], i) => {
    if (loggia.has(i)) gat.push(rect(-1.15, a - 0.05, 1.15, b));
    else for (const x of [-1.3, 1.3]) gat.push(rect(x - 0.5, a, x + 0.5, b));
  });
  k.mat('baksteen').slab(rect(L, -0.4, R, EAVE), 0, WALL, E.brick, { holes: gat });
  // lichte baksteenband om de boog + stenen stootblokken, plinten en consoles
  const outer = archContour(0, 0, SPRING, OPEN + 0.5, RISE + 0.25);
  k.mat('baksteen').slab(outer, 0, WALL + 0.05, E.brickL, { holes: [archContour(0, 0, SPRING, OPEN, RISE)] });
  k.mat('natuursteen');
  for (const s of [-1, 1]) {
    k.block(s < 0 ? L : R - 0.9, -0.4, 0, s < 0 ? L + 0.9 : R, 1.5, WALL + 0.07, E.cream); // plint van de penant
    k.block(s * (OPEN / 2 + 0.05) - (s < 0 ? 0.55 : 0), SPRING - 0.5, 0, s * (OPEN / 2 + 0.05) + (s < 0 ? 0 : 0.55), SPRING + 0.1, WALL + 0.12, E.cream); // aanzet
  }
  k.block(L - 0.02, 5.7, 0, L + 0.5, 7.4, WALL + 0.2, E.cream); // console tussen de eenheden
  if (o.laatste) k.block(R - 0.5, 5.7, 0, R + 0.02, 7.4, WALL + 0.2, E.cream);
  k.block(L, 5.55, 0, R, 5.75, WALL + 0.04, E.creamD); // waterlijst boven de boog
  k.ledge(L - 0.03, R + 0.03, EAVE - 0.2, prof([[0.05, 0.1], [0.2, 0.14]]), E.cream); // kroonlijst
  // pui: onderpui met roeden, fascia, transomboog
  const px = OPEN, fascY = 2.7, fh = 0.6;
  const kleur = o.kozijn ?? E.black;
  k.mat('schrijnwerk').pane(0, 0, fascY, px, { colour: kleur, glass: E.glass, cols: o.deur ? 3 : 4, rows: 1, frame: 0.07, z: 0.03 });
  if (o.deur != null) k.pane(o.deur, 0, 2.35, 1.0, { colour: kleur, glass: E.glass, cols: 1, rows: 2, frame: 0.07, z: 0.05, depth: 0.06 });
  k.mat('schrijnwerk').block(-px / 2, fascY, 0.02, px / 2, fascY + fh, WALL + 0.07, o.fascia ?? E.black);
  k.pane(0, fascY + fh, SPRING, px, { colour: kleur, glass: E.glass, cols: 4, rows: 1, frame: 0.07, z: 0.03, arched: RISE });
  for (const x of [-OPEN / 4, 0, OPEN / 4]) { // roeden in de boog
    const hx = SPRING + RISE * Math.sqrt(Math.max(0, 1 - (x / (OPEN / 2)) ** 2));
    k.block(x - 0.03, SPRING, 0.0, x + 0.03, hx - 0.07, 0.09, kleur);
  }
  // vensters (wit) met stenen dorpel
  F.forEach(([a, b], i) => {
    if (loggia.has(i)) {
      k.mat('schrijnwerk').block(-1.15, a - 0.05, -0.55, 1.15, b, -0.5, '2c2622');
      k.pane(0, a, b - 0.2, 1.6, { colour: E.frame, glass: E.glass, cols: 2, rows: 3, frame: 0.05, z: -0.52, depth: 0.05 });
      k.mat('ijzer');
      for (let x = -1.1; x <= 1.1; x += 0.2) k.rod([x, a, 0.14], [x, a + 1.0, 0.14], 0.012, E.rail, { n: 4 });
      k.block(-1.15, a + 1.0, 0.12, 1.15, a + 1.05, 0.17, E.rail);
      k.mat('natuursteen').block(-1.3, a - 0.1, 0, 1.3, a - 0.05, WALL + 0.06, E.cream);
    } else for (const x of [-1.3, 1.3]) {
      k.mat('schrijnwerk').pane(x, a, b, 1.0, { colour: E.frame, glass: E.glass, cols: 2, rows: 3, frame: 0.055, z: 0.02 });
      k.mat('natuursteen').block(x - 0.62, a - 0.1, 0, x + 0.62, a, WALL + 0.07, E.cream);
    }
  });
  // trapgevel met venster, daklijnen
  const top = gableOutline('trap', { x0: L + 0.05, x1: R - 0.05, y0: EAVE - 0.05, top: TOP, neck: 1.0, steps: 3 });
  const gw = [[-0.45, 15.4], [0.45, 15.4], [0.45, 16.1], ...k.roundTop(0, 16.1, 0.9, { n: 8, rise: 0.4 }).slice(1, -1).reverse(), [-0.45, 16.1]];
  k.mat('baksteen').slab(top, 0, WALL, E.brick, { holes: [gw] });
  k.mat('schrijnwerk').pane(0, 15.4, 16.1, 0.9, { colour: E.frame, glass: E.glass, cols: 2, rows: 2, frame: 0.05, z: 0.02, arched: 0.4 });
  k.mat('natuursteen');
  const st = (TOP - EAVE) / 4, dx = (W - 0.1 - 1.0) / 2 / 3;
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const xa = s * (W / 2 - 0.05 - i * dx), xb = s * (W / 2 - 0.05 - (i + 1) * dx);
    k.block(Math.min(xa, xb) - 0.05, EAVE - 0.05 + (i + 1) * st, 0, Math.max(xa, xb) + 0.05, EAVE - 0.05 + (i + 1) * st + 0.1, WALL + 0.07, E.cream);
  }
  gabledRoof(L + 0.1, R - 0.1, EAVE, TOP - 0.4, 11.0, E.slate);
  return { W, L, R };
}

// ── eenheid per BAG-pand, van noord naar zuid. Gevellijnen uit de BAG (zie docs/panden/guldenstraat-1.md) ──
const g9 = gevel('0014100010941664', [-40.6, 130.7], [-37.1, 135.4]);
const g7 = gevel('0014100010913452', [-37.1, 135.4], [-33.7, 140]);
const g5 = gevel('0014100010955911', [-33.7, 140], [-30.2, 144.7]);
const g3 = gevel('0014100010934601', [-30.2, 144.7], [-26.7, 149.3]);
const g1 = gevel('0014100010906511', [-26.7, 149.3], [-23.2, 154]);

{ // Guldenstraat 9: Weekday (turquoise neonletters boven de deur)
  eenheid('g9-voor', g9, { loggia: [1] });
  k.mat('schrijnwerk').block(-OPEN / 2, 3.0, 0.02, OPEN / 2, 3.7, WALL + 0.07, '1b1d20');
  k.mat('neon');
  letters(k, 'WEEKDAY', 0, 3.0, WALL + 0.08, 3.4, 0.5, { font: 'archivoBlack', colour: '35e0d0', depth: 0.03 });
}
{ // Guldenstraat 7 (geen naam bekend; BAG-pand zonder huisnummer): onbepaalde pui met turquoise uithang
  eenheid('g7-voor', g7, {});
}
{ // Guldenstraat 5: Specsavers (OSM 2026; op de foto van 2020 niet herkenbaar)
  eenheid('g5-voor', g5, { loggia: [1] });
  const b = merkBord(k, 'Specsavers', { x: 0, y: 2.72, z: WALL + 0.07, w: 3.0, h: 0.56, tekst: 'specsavers', bord: true });
  ovaal(k, -1.25, 3.0, WALL + 0.15, 0.2, 0.15, '00843d');
}
{ // Guldenstraat 3: Ecco (zwart bord, witte kleine letters)
  eenheid('g3-voor', g3, { deur: 1.15 });
  merkBord(k, 'Ecco', { x: 0, y: 2.72, z: WALL + 0.07, w: 3.0, h: 0.56, tekst: 'ecco', fg: 'f2f2f2', bg: '25272a' });
}
{ // Guldenstraat 1, westgevel: Lovisa (OSM 2026; op de foto van 2020 stond hier SIX)
  eenheid('g1-voor', g1, { laatste: true, loggia: [1] });
  k.mat('schrijnwerk').block(-OPEN / 2, 3.0, 0.02, OPEN / 2, 3.7, WALL + 0.07, 'e9e6e0');
  k.mat('neon');
  letters(k, 'LOVISA', 0, 3.0, WALL + 0.11, 2.4, 0.34, { font: 'playfair', colour: '151515', depth: 0.02 });
}
// Guldenstraat 1, zuidgevel (Tussen beide Markten): geen eigen gevel; de BAG-lijn is een scheidingsmuur met 0014100010906510, de boogpuien met SIX horen bij dat pand (buiten deze plak).

// ── Guldenstraat 2 (Cappuvino): glasgevel van vier verdiepingen op een donkerbruine baksteenplint; zuidoostgevel en oostkant ──
const g2 = gevel('0014100010941686', [-35.6, 164.5], [-50.8, 173.2]);
const g2o = gevel('0014100010941686', [-39.3, 157.8], [-35.6, 164.5]);
const C2 = { brick: '3d2216', brickL: '4d2c1c', cream: 'cdbf9e', frame: '23272b', glass: '7f95a8', glassD: '6b8296', gold: 'd8b457', top: 'a39d90' };
function glasgevel(naam, g, { pier = 1.4 } = {}) {
  const W = g.breedte, L = -W / 2, R = W / 2;
  k.node(naam);
  const Y0 = 4.5, Y1 = 13.0;
  const bays = Math.max(2, Math.round((W - pier) / 3.3)), bw = (W - pier) / bays;
  const gat = [];
  for (let i = 0; i < bays; i++) gat.push(rect(L + pier + i * bw + 0.1, 0.0, L + pier + (i + 1) * bw - 0.1, 3.6));
  k.mat('baksteen').slab(rect(L, -0.4, R, 4.5), 0, WALL, C2.brick, { holes: gat });
  // linker hoekpenant over de volle hoogte, bovenrand
  k.mat('baksteen').slab(rect(L, 4.5, L + pier, 13.5), 0, WALL, C2.brickL);
  k.mat('natuursteen');
  k.block(L, 13.0, 0, R, 13.5, WALL + 0.1, C2.top);
  k.block(L + pier, 4.4, 0, R, 4.6, WALL + 0.06, C2.cream);
  for (let i = 0; i <= bays; i++) k.block(L + pier + i * bw - 0.2, -0.4, 0, L + pier + i * bw + 0.2, 3.7, WALL + 0.06, C2.cream); // pilaren
  for (let i = 0; i < bays; i++) {
    const x = L + pier + (i + 0.5) * bw;
    k.mat('schrijnwerk').pane(x, 0, 3.0, bw - 0.4, { colour: C2.frame, glass: '6d7e86', cols: 2, rows: 1, frame: 0.06, z: 0.03 });
    k.block(x - (bw - 0.4) / 2, 3.0, 0.02, x + (bw - 0.4) / 2, 3.6, WALL + 0.05, '6a4a2c');
    // glasvliesgevel: twee verdiepingen per vak
    k.pane(x, 4.6, 8.7, bw - 0.1, { colour: C2.frame, glass: C2.glass, cols: 2, rows: 2, frame: 0.09, z: 0.03, depth: 0.1, bar: 0.05 });
    k.pane(x, 8.7, 13.0, bw - 0.1, { colour: C2.frame, glass: C2.glassD, cols: 2, rows: 2, frame: 0.09, z: 0.03, depth: 0.1, bar: 0.05 });
  }
  return { W, L, R, bays, bw, pier };
}
{
  const w = glasgevel('g2-zuidoost', g2);
  k.mat('neon');
  for (const x of [w.L + w.pier + w.bw * 0.9, w.L + w.pier + w.bw * 2.6]) {
    // CAPPUVINO in goudkleurige letters op de bruine baksteenband
    letters(k, 'CAPPUVINO', x + w.bw * 0.1, 4.1, WALL + 0.06, 2.6, 0.28, { font: 'archivo', colour: C2.gold, depth: 0.025 });
  }
  void ovaal; void schijf;
}
{
  glasgevel('g2-oost', g2o, { pier: 0.9 });
}

// ── Guldenstraat 8 (ICI PARIS XL, gemeentelijk monument, 1450): donkere pui en grijze verdiepingen met raamstroken ──
const g8 = gevel('0014100010934629', [-44.2, 148.2], [-48.8, 139.2]);
{
  const C = { dark: '17191c', grey: '8a8780', greyL: '9a978f', frame: 'ecebe5', glass: '3d4750', neon: 'ff4fb0' };
  const W = g8.breedte, L = -W / 2, R = W / 2;
  k.node('g8-voor');
  const ribbon = (y0, y1, n) => { const w = (W - 1.0) / n; return Array.from({ length: n }, (_, i) => [L + 0.5 + i * w, y0, L + 0.5 + (i + 1) * w, y1]); };
  const R1 = ribbon(5.0, 7.0, 5);
  const gat = [...R1.map((r) => rect(r[0] + 0.12, r[1], r[2] - 0.12, r[3])), ...[-3.1, -1.0, 1.1, 3.2].map((x) => rect(x - 0.55, 8.2, x + 0.55, 10.2)), ...[-3.1, -1.0, 1.1, 3.2].map((x) => rect(x - 0.55, 11.2, x + 0.55, 13.2))];
  k.mat('pleister').slab(rect(L, 4.5, R, 14.5), 0, WALL, C.grey, { holes: gat });
  // zwarte pui: tegelwand met grote etalageramen en deur
  k.mat('natuursteen').slab(rect(L, -0.4, R, 4.5), 0, WALL, C.dark, { holes: [rect(L + 0.7, 0.5, R - 0.7, 3.55)] });
  k.mat('schrijnwerk');
  k.pane(-1.9, 0.5, 3.55, 4.5, { colour: '2a2c2f', glass: '8a8478', cols: 3, rows: 2, frame: 0.06, z: 0.03 });
  k.pane(2.3, 0.0, 3.55, 3.2, { colour: '2a2c2f', glass: '8a8478', cols: 2, rows: 2, frame: 0.06, z: 0.03, panel: 0.5, panelColour: '2a2c2f' });
  k.mat('schrijnwerk').block(L + 0.3, 3.6, 0.02, R - 0.3, 4.4, WALL + 0.06, '101113');
  k.mat('neon');
  letters(k, 'ICI PARIS XL', 0, 4.0, WALL + 0.07, 4.8, 0.5, { font: 'playfair', colour: 'ff5ab8', depth: 0.03 });
  // ramen: stroken met witte kozijnen, vier losse vensters per verdieping
  for (const r of R1) k.mat('schrijnwerk').pane((r[0] + r[2]) / 2, r[1], r[3], r[2] - r[0] - 0.24, { colour: C.frame, glass: C.glass, cols: 1, rows: 1, frame: 0.07, z: 0.02 });
  for (const [a, b] of [[8.2, 10.2], [11.2, 13.2]]) for (const x of [-3.1, -1.0, 1.1, 3.2]) k.mat('schrijnwerk').pane(x, a, b, 1.1, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.055, z: 0.02 });
  k.mat('natuursteen').block(L, 14.2, 0, R, 14.5, WALL + 0.1, C.greyL);
  k.mat('dak').block(L, 14.4, -5.0, R, 14.5, WALL + 0.1, '4a4c52');
}

save('guldenstraat-1', k, [
  { knoop: 'g9-voor', bag: '0014100010941664', gevel: g9 },
  { knoop: 'g7-voor', bag: '0014100010913452', gevel: g7 },
  { knoop: 'g5-voor', bag: '0014100010955911', gevel: g5 },
  { knoop: 'g3-voor', bag: '0014100010934601', gevel: g3 },
  { knoop: 'g1-voor', bag: '0014100010906511', gevel: g1 },
  { knoop: 'g2-zuidoost', bag: '0014100010941686', gevel: g2 },
  { knoop: 'g2-oost', bag: '0014100010941686', gevel: g2o },
  { knoop: 'g8-voor', bag: '0014100010934629', gevel: g8 },
], { bron: 'docs/panden/guldenstraat-1.md', append: true });
for (const [n, g] of Object.entries({ g9, g7, g5, g3, g1, g2, g2o, g8 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
