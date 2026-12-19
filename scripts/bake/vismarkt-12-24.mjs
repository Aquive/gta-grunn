// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oostkant zuidwand Vismarkt: Vismarkt 12 (backWERK), 14 (WAAR), 16 (Flying Tiger), 20 (hoek Pelsterstraat), 22 (neogotische
// tuitgevel) en 24, plus Tussen beide Markten 6 (wederopbouw). Bakken: node scripts/bake/vismarkt-12-24.mjs.
// Bronnen, maten en wat gezien/geschat is: docs/panden/vismarkt-12-24.md. Assen per knoop: x rechts gezien vanaf de straat
// (0 = midden), y omhoog, z naar buiten. Maten (m) afgelezen op perspectief-rechtgetrokken foto's, geschaald op de BAG-breedte.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkUithang } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();
const WALL = 0.14;
const PL = 'pleister';
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL); // lijstprofiel vanaf het muurvlak
/** Venstergat met elliptische boogkop (aanzet ys, pijl rise). */
const archHole = (x, y0, ys, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, ys, w, { rise }).reverse()];
/** Band tussen twee elliptische bogen (kozijn of omlijsting over de boogkop). */
function archBand(x, ys, w, rise, band, z0, z1, colour) {
  const inner = k.roundTop(x, ys, w, { rise }), outer = k.roundTop(x, ys, w + 2 * band, { rise: rise + band });
  k.slab([...inner, ...outer.reverse()], z0, z1, colour);
}
/** Omlijsting om een venster met boogkop: stijlen tot de aanzet, boogband, dorpel. */
function archSurround(x, y0, ys, w, rise, colour, { band = 0.13, d = 0.07, sill = 0.08, mat = PL } = {}) {
  k.mat(mat);
  k.block(x - w / 2 - band, y0 - sill, 0, x - w / 2, ys, WALL + d, colour);
  k.block(x + w / 2, y0 - sill, 0, x + w / 2 + band, ys, WALL + d, colour);
  archBand(x, ys, w, rise, band, 0, WALL + d, colour);
  k.block(x - w / 2 - band - 0.04, y0 - sill, 0, x + w / 2 + band + 0.04, y0, WALL + d + 0.05, colour);
}
/** Kozijn met boogkop: pane tot de aanzet plus een kozijnband over de boog. */
function archPane(x, y0, ys, w, rise, opts) {
  const f = opts.frame ?? 0.07;
  k.pane(x, y0, ys, w, { ...opts, arched: Math.max(0.02, rise - f) });
  k.mat('schrijnwerk');
  archBand(x, ys, w - 2 * f, rise - f, f, 0.01, 0.1, opts.colour);
}
/** Kuif/stucbekroning (vlak, symmetrisch), voet op (x, y), breedte w, hoogte h. */
function crest(x, y, w, h, z0, z1, colour) {
  const s = w / 0.6, t = h / 0.58;
  const half = [[0.3, 0], [0.22, 0.1], [0.31, 0.22], [0.17, 0.27], [0.14, 0.42], [0.05, 0.47], [0, 0.58]];
  const pts = [...half.map(([a, b]) => [x + a * s, y + b * t]), ...half.slice(0, -1).reverse().map(([a, b]) => [x - a * s, y + b * t])];
  k.slab(pts, z0, z1, colour);
}
/** Boogvlak boven een boog: van de aanzet ys tot ytop, tussen xl en xr (pui-zwikken). */
function spandrel(xl, xr, ys, rise, ytop, z0, z1, colour) {
  const arc = k.roundTop((xl + xr) / 2, ys, xr - xl, { rise }); // links → rechts
  k.slab([[xr, ytop], [xl, ytop], ...arc], z0, z1, colour);
}
/** Strek/ontlastingsboog boven een venster (rollaag). */
const relief = (x, y, w, colour, rise = 0.12, band = 0.16) => k.arch(x, y + 0.02, w + 0.12, rise, band, 0, WALL + 0.012, colour);

// ── Vismarkt 12 (RCE 18716 + 18717: twee panden met één verdiepingsgevel van zes venstertraveeën, forse kroonlijst):
//    rood-bruine baksteen, witte schuiframen, wit gestucte fries en kroonlijst; pui 2020 backWERK (baksteen, zwarte
//    en grijze kozijnen); BAG 0014100010953142, 9,0 m. Maten: Commons 'Groningen Vismarkt 12.JPG' (2010, rechtgetrokken)
//    en Mapillary 1087392748338030 (2020, frontaal) ──
const g12 = gevel('0014100010953142', [-7.5, 199.6], [-15.1, 204.5]);
{
  k.node('vm12-voor');
  const W = g12.breedte, X = (u) => u - W / 2;
  const BR = '78473a', RL = '8a5444', WH = 'f1efe8', ST = 'e9e5da', PUI = 3.85, TOP = 7.9;
  const AX = [0.95, 2.4, 3.85, 5.4, 6.8, 8.2], WW = 1.08;
  const R1 = [3.95, 6.0], R2 = [6.6, 7.7];
  const holes = [];
  for (const u of AX) { holes.push(rect(X(u) - WW / 2, R1[0], X(u) + WW / 2, R1[1])); holes.push(rect(X(u) - WW / 2, R2[0], X(u) + WW / 2, R2[1])); }
  holes.push(rect(X(0.6), 0.06, X(4.22), 2.76), rect(X(4.79), 0.06, X(8.5), 2.6)); // winkelfront en glazen deuren
  k.mat('baksteen').slab(rect(-W / 2, 0, W / 2, TOP), 0, WALL, BR, { holes });
  for (const u of AX) {
    k.pane(X(u), R1[0], R1[1], WW, { colour: WH, glass: '283035', cols: 2, rows: 2, rail: 5.15, frame: 0.08 });
    k.pane(X(u), R2[0], R2[1], WW, { colour: WH, glass: '283035', cols: 2, rows: 2, rail: 7.15, frame: 0.08 });
    k.mat('baksteen');
    relief(X(u), R1[1], WW, RL);
    relief(X(u), R2[1], WW, RL, 0.08, 0.14);
    k.mat('natuursteen');
    for (const y of [R1[0], R2[0]]) k.block(X(u) - WW / 2 - 0.05, y - 0.07, 0, X(u) + WW / 2 + 0.05, y, WALL + 0.07, 'd9d4c8');
  }
  // wit gestucte fries en forse kroonlijst (2010: fries 0,5 m, kroonlijst 0,55 m, uitsteek ~0,45 m)
  k.mat(PL);
  k.block(-W / 2, TOP, 0, W / 2, 8.45, WALL + 0.04, ST);
  k.ledge(-W / 2, W / 2, TOP - 0.06, prof([[0.06, 0.08]]), ST);
  k.ledge(-W / 2 - 0.08, W / 2 + 0.08, 8.45, prof([[0.08, 0.1], [0.22, 0.12], [0.4, 0.2], [0.46, 0.12]]), ST);
  // pui 2020: baksteen, links een open winkelfront met zwart kozijn, rechts grijze glazen deuren en een grijze deur
  k.mat('natuursteen');
  k.block(-W / 2, PUI - 0.08, 0, W / 2, PUI + 0.02, WALL + 0.06, 'd4cfc4'); // lichte waterlijst boven de pui
  k.mat('baksteen').block(X(0.66), 0, -0.3, X(4.16), 2.64, -0.29, '4a3a30'); // achterwand winkel (donker)
  k.pane(X(2.41), 0.0, 2.64, 3.5, { z: -0.12, colour: '1d1e20', glass: '3b3a36', cols: 1, rows: 1, frame: 0.12 });
  k.mat('schrijnwerk');
  for (const u of [0.66, 4.16]) k.block(X(u) - 0.06, 0, -0.12, X(u) + 0.06, 2.64, WALL + 0.02, '1d1e20');
  k.block(X(0.6), 2.64, -0.12, X(4.22), 2.76, WALL + 0.02, '1d1e20');
  k.pane(X(6.22), 0.0, 2.6, 2.86, { z: -0.06, colour: 'a2a6a8', glass: '2a3134', cols: 3, rows: 1, transom: 2.15, top: { cols: 3, rows: 1 }, frame: 0.08 });
  k.pane(X(8.07), 0.0, 2.6, 0.85, { z: -0.06, colour: 'a2a6a8', glass: 'a2a6a8', panel: 2.5, panelColour: 'a8acae', frame: 0.08 });
  k.mat('natuursteen').block(-W / 2, 0, 0, W / 2, 0.06, WALL + 0.05, '5a5856');
  // letters: 'back' donker in een wit kader, 'WERK' wit (2×), Mapillary 2020
  for (const [u, y] of [[2.3, 2.95], [6.6, 3.2]]) {
    k.mat('schrijnwerk').block(X(u) - 0.98, y - 0.04, WALL, X(u) - 0.3, y + 0.3, WALL + 0.03, 'f4f4f2');
    k.mat('neon');
    letters(k, 'back', X(u) - 0.64, y + 0.13, WALL + 0.03, 0.58, 0.26, { font: 'varela', colour: '2b2b2b', depth: 0.015 });
    letters(k, 'WERK', X(u) + 0.33, y + 0.13, WALL, 1.15, 0.3, { font: 'archivoBlack', colour: 'f4f4f2', depth: 0.03 });
  }
  // zwart uithangbord met 'back' / 'WERK' onder elkaar, rechts van het linker opschrift (Mapillary 1087392748338030)
  merkUithang(k, 'Backwerk', { x: X(4.0), y: 2.55, z: WALL, w: 0.42, h: 0.75, d: 0.08, uit: 0.05, tekst: 'back\nWERK', bg: '1a1a1a', fg: 'f4f4f2', font: 'archivoBlack', frac: 0.55 });
}

// ── Vismarkt 14 (RCE 18718: drie vensters breed, forse kroonlijst): rode baksteen met lichte voegen, hoge vensters met
//    strekken, donkere kozijnen (2020), witte fries en kroonlijst; glazen pui met luifelkast (WAAR, 2020);
//    BAG 0014100010924785 (adressen 12-14), 4,8 m. Maten: Commons 'Vismarkt 14.JPG' (2010), rand van Commons 2012 (Vismarkt 16)
//    en Mapillary 1087392748338030 ──
const g14 = gevel('0014100010924785', [-15.2, 204.8], [-19.0, 207.8]);
{
  k.node('vm14-voor');
  const W = g14.breedte, X = (u) => u - W / 2;
  const BR = 'ad7466', RL = 'b98073', FR = '38403e', ST = 'ece8de', PUI = 3.4, TOP = 10.75;
  const AX = [0.95, W / 2, W - 0.95], WW = 1.05;
  const R1 = [4.3, 6.6], R2 = [7.5, 9.9];
  const holes = [];
  for (const u of AX) for (const [a, b] of [R1, R2]) holes.push(rect(X(u) - WW / 2, a, X(u) + WW / 2, b));
  holes.push(rect(X(0.25), 0.08, X(4.5), 3.05)); // winkelpui
  k.mat('baksteen').slab(rect(-W / 2, 0, W / 2, TOP), 0, WALL, BR, { holes });
  for (const u of AX) {
    k.pane(X(u), R1[0], R1[1], WW, { colour: FR, glass: '263034', cols: 2, rows: 1, transom: 6.0, top: { cols: 2, rows: 1 }, frame: 0.08 });
    k.pane(X(u), R2[0], R2[1], WW, { colour: FR, glass: '263034', cols: 2, rows: 1, transom: 9.3, top: { cols: 2, rows: 1 }, frame: 0.08 });
    k.mat('baksteen');
    relief(X(u), R1[1], WW, RL, 0.12, 0.2);
    relief(X(u), R2[1], WW, RL, 0.12, 0.2);
    k.mat('natuursteen');
    for (const y of [R1[0], R2[0]]) k.block(X(u) - WW / 2 - 0.04, y - 0.07, 0, X(u) + WW / 2 + 0.04, y, WALL + 0.06, 'cfcac0');
  }
  k.mat('ijzer');
  for (const u of [W / 2 - 0.73, W / 2 + 0.73]) k.block(X(u) - 0.02, 7.0, WALL, X(u) + 0.02, 7.4, WALL + 0.03, '2a2b2c'); // muurankers
  // fries en kroonlijst (2012/2015: wit)
  k.mat(PL);
  k.block(-W / 2, TOP, 0, W / 2, 11.45, WALL + 0.03, ST);
  k.ledge(-W / 2, W / 2, TOP - 0.06, prof([[0.05, 0.08]]), ST);
  k.ledge(-W / 2 - 0.05, W / 2 + 0.05, 11.45, prof([[0.08, 0.1], [0.22, 0.12], [0.36, 0.2], [0.42, 0.12]]), ST);
  // pui: glazen winkelfront in donkergroen kozijn, deur rechts, luifelkast; WAAR in witte letters op de baksteen
  k.mat('schrijnwerk');
  k.block(-W / 2, 3.05, 0, W / 2, PUI, WALL + 0.38, '34383b'); // luifelkast
  k.pane(X(1.85), 0.08, 3.05, 3.2, { z: -0.08, colour: '2c3a37', glass: '2a3236', cols: 2, rows: 1, transom: 2.55, top: { cols: 2, rows: 1 }, frame: 0.08 });
  k.pane(X(4.0), 0.08, 3.05, 1.0, { z: -0.25, colour: '2c3a37', glass: '20272a', cols: 1, rows: 1, transom: 2.55, frame: 0.08 });
  k.mat('baksteen');
  for (const u of [3.45, 4.5]) k.block(X(u) - 0.05, 0.08, -0.25, X(u) + 0.05, 3.05, -0.06, BR); // dagkanten portiek
  k.mat('natuursteen').block(-W / 2, 0, 0, W / 2, 0.08, WALL + 0.08, '5f5d5a');
  k.mat('schrijnwerk'); letters(k, 'WAAR', 0, 3.85, WALL, 1.35, 0.34, { font: 'archivoBlack', colour: 'f4f4f2', depth: 0.03 }); // Mapillary 2020: witte vette ronde letters
}

// ── Vismarkt 16 (RCE 18719: gepleisterd, stucbekroningen over de volle vensterbreedte): crème pleister, olijfgrijze
//    pilasters, omlijstingen, bekroningen en hoofdgestel; houten pui met zeven boogvakken (Flying Tiger, 2020);
//    BAG 0014100010923297, 11,3 m. Maten: Commons 21236710 (Wutsje 2012, frontaal en rechtgetrokken) ──
const g16 = gevel('0014100010923297', [-18.9, 208.0], [-27.6, 215.2]);
{
  k.node('vm16-voor');
  const W = g16.breedte, X = (u) => u - W / 2;
  const WALLC = 'e4c898', TR = '6f6c57', OR = '8a8670', FR = '2c2e2b', PUI = 4.45, TOP = 11.95;
  const AX = [2.07, 4.37, 6.92, 9.22], WW = 1.32;
  const R1 = [4.72, 7.5, 0.16], R2 = [8.57, 11.0, 0.17];
  const holes = [];
  for (const u of AX) for (const [a, s, r] of [R1, R2]) holes.push(archHole(X(u), a, s, WW, r));
  k.mat(PL).slab(rect(-W / 2, PUI, W / 2, TOP), 0, WALL, WALLC, { holes });
  for (const u of AX) {
    for (const [a, s, r] of [R1, R2]) {
      archPane(X(u), a, s, WW, r, { colour: FR, glass: '242a2c', cols: 2, rows: 1, transom: s - 0.55, top: { cols: 2, rows: 1 }, frame: 0.07 });
      archSurround(X(u), a, s, WW, r, TR, { band: 0.11, d: 0.05 });
      crest(X(u), s + r + 0.14, 1.25, 0.5, 0, WALL + 0.08, OR);
      k.mat(PL);
      for (const sx of [-1, 1]) k.block(X(u) + sx * (WW / 2 + 0.05) - 0.07, a - 0.32, 0, X(u) + sx * (WW / 2 + 0.05) + 0.07, a - 0.06, WALL + 0.1, TR); // consoles onder de dorpel
    }
  }
  // pilasters: hoeken breed, midden smal, met verdiepte panelen
  k.mat(PL);
  for (const [a, b] of [[0, 0.74], [W - 0.74, W], [W / 2 - 0.22, W / 2 + 0.22]]) {
    k.block(X(a), PUI, 0, X(b), TOP, WALL + 0.06, TR);
    k.block(X(a) + 0.1, PUI + 0.2, WALL + 0.06, X(b) - 0.1, TOP - 0.2, WALL + 0.075, OR);
    k.block(X(a) - 0.03, TOP - 0.18, 0, X(b) + 0.03, TOP, WALL + 0.1, TR); // kapiteel
  }
  // band onder de tweede verdieping, hoofdgestel (architraaf, fries met rozetten, kroonlijst tot 13,26 m)
  k.ledge(-W / 2, W / 2, 8.38, prof([[0.06, 0.1], [0.1, 0.08]]), TR);
  k.ledge(-W / 2, W / 2, TOP, prof([[0.08, 0.12]]), TR);
  k.block(-W / 2, TOP + 0.12, 0, W / 2, 12.6, WALL + 0.06, TR);
  for (const u of [0.37, W / 2, W - 0.37, ...AX]) k.block(X(u) - 0.1, 12.25, 0, X(u) + 0.1, 12.45, WALL + 0.1, OR);
  k.ledge(-W / 2 - 0.1, W / 2 + 0.1, 12.6, prof([[0.12, 0.1], [0.3, 0.14], [0.52, 0.26], [0.6, 0.16]]), TR);
  // pui: olijfgroene pijlers en boogvakken; eindvakken met houten latten, vijf glazen middenvakken met lattenboogveld
  const PC = '4b4a39', SL = '5c2c1c', SLD = '3e1c12';
  k.mat('schrijnwerk');
  k.block(-W / 2, 0.15, 0, X(0.74), PUI, WALL + 0.14, PC);
  k.block(X(W - 0.74), 0.15, 0, W / 2, PUI, WALL + 0.14, PC);
  k.block(X(0.1), 0.7, WALL + 0.14, X(0.64), 3.6, WALL + 0.16, '5a5946'); // panelen in de hoekpijlers
  k.block(X(W - 0.64), 0.7, WALL + 0.14, X(W - 0.1), 3.6, WALL + 0.16, '5a5946');
  k.block(-W / 2 - 0.02, 3.95, 0, W / 2 + 0.02, PUI - 0.12, WALL + 0.14, PC); // fries van de pui
  k.ledge(-W / 2 - 0.06, W / 2 + 0.06, PUI - 0.12, prof([[0.08, 0.06], [0.2, 0.06]]), PC);
  const bays = [0.9, 1.6, 1.6, 1.6, 1.6, 1.6, 0.9];
  let u0 = 0.74;
  const SPR = 3.5;
  for (let i = 0; i < bays.length; i++) {
    const w = bays[i], xl = X(u0), xr = X(u0 + w), xc = (xl + xr) / 2, rise = Math.min(0.38, w / 2 - 0.05);
    u0 += w;
    k.mat('schrijnwerk');
    spandrel(xl, xr, SPR, rise, 3.95, 0, WALL + 0.1, PC);
    if (i < bays.length - 1) k.block(xr - 0.06, 0.15, 0, xr + 0.06, SPR, WALL + 0.1, PC); // kolommetje
    if (i === 0 || i === bays.length - 1) {
      // dicht vak met horizontale latten
      k.block(xl + 0.05, 0.15, WALL - 0.04, xr - 0.05, SPR + rise, WALL - 0.02, SL);
      for (let y = 0.35; y < SPR + rise - 0.05; y += 0.14) k.block(xl + 0.05, y, WALL - 0.02, xr - 0.05, y + 0.035, WALL, SLD);
    } else {
      k.pane(xc, 0.15, 2.95, w - 0.12, { z: WALL - 0.05, colour: PC, glass: '2a3032', cols: 1, rows: 1, frame: 0.06 });
      k.mat('schrijnwerk');
      k.block(xl + 0.06, 2.95, WALL - 0.06, xr - 0.06, SPR + rise, WALL - 0.04, SL); // lattenvlak in de boog
      for (let y = 3.05; y < SPR + rise - 0.05; y += 0.14) k.block(xl + 0.06, y, WALL - 0.04, xr - 0.06, y + 0.035, WALL - 0.02, SLD);
    }
  }
  k.mat('natuursteen');
  k.block(-W / 2, 0, 0, W / 2, 0.15, WALL + 0.45, '6b6a66'); // stoep
  k.mat('schrijnwerk'); letters(k, 'FLYING TIGER', X(3.3), 3.13, WALL, 1.9, 0.2, { font: 'archivoBlack', colour: 'f2f2f0', depth: 0.02, slant: 0.22 }); // Mapillary 2020: witte vette cursieve kapitalen
}

// ── Vismarkt 20 (RCE 486641: woonhuis 1897, laat-eclectisch, hoek Pelsterstraat): roodbruine baksteen met witte
//    speklagen en negblokken, drie rondboogvensters per verdieping, gerisaleerde middentravee, zware stuc cordonlijst
//    met balkon, kroonlijst met tandlijst, mansardekap met dakkapel; moderne antraciet pui met boogetalage;
//    BAG 0014100010933687, 6,7 m. Maten: Commons 11878527 (CWKramer 2010, schuin) en de 3D BAG-goot (14,4 m) ──
const g20 = gevel('0014100010933687', [-39.8, 226.6], [-45.4, 230.2]);
{
  k.node('vm20-voor');
  const W = g20.breedte, X = (u) => u - W / 2;
  const BR = '93402f', WH = 'eeeadf', PU = '4a4d52', PUI = 3.6;
  const AX = [1.3, W / 2, W - 1.3], WW = 1.12;
  const R1 = [4.4, 6.45, 0.56], R2 = [8.5, 10.0, 0.52];
  const TOP = 10.8;
  const holes = [];
  for (const u of AX) for (const [a, s, r] of [R1, R2]) holes.push(archHole(X(u), a, s, WW, r));
  k.mat('baksteen').slab(rect(-W / 2, PUI, W / 2, TOP), 0, WALL, BR, { holes });
  // gerisaleerde middentravee met stucomlijsting
  k.mat(PL).block(X(W / 2 - 1.0), 4.15, WALL, X(W / 2 - 0.86), TOP, WALL + 0.07, WH);
  k.block(X(W / 2 + 0.86), 4.15, WALL, X(W / 2 + 1.0), TOP, WALL + 0.07, WH);
  for (const u of AX) {
    for (const [a, s, r] of [R1, R2]) {
      archPane(X(u), a, s, WW, r, { colour: 'f1efe8', glass: '252c30', cols: 2, rows: 1, transom: s, top: { cols: 2, rows: 1 }, frame: 0.07 });
      archSurround(X(u), a, s, WW, r, WH, { band: 0.12, d: 0.05 });
      k.mat(PL);
      // negblokken (speklagen) langs de dagkanten en een sluitsteen
      for (let y = a + 0.1; y < s - 0.05; y += 0.42) for (const sx of [-1, 1]) k.block(X(u) + sx * (WW / 2 + 0.12), y, 0, X(u) + sx * (WW / 2 + 0.32), y + 0.16, WALL + 0.05, WH);
      k.block(X(u) - 0.1, s + r + 0.02, 0, X(u) + 0.1, s + r + 0.3, WALL + 0.08, WH);
    }
  }
  // speklagen op de hoekpilasters
  k.mat(PL);
  for (let y = 4.3; y < TOP - 0.2; y += 0.42) { k.block(-W / 2, y, 0, X(0.38), y + 0.16, WALL + 0.06, WH); k.block(X(W - 0.38), y, 0, W / 2, y + 0.16, WALL + 0.06, WH); }
  // cordon boven de pui, zware cordonlijst met consoles en balkon voor de middentravee, kroonlijst met tandlijst
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, 3.9, prof([[0.08, 0.12], [0.14, 0.12]]), WH);
  k.block(-W / 2, 7.3, 0, W / 2, 7.95, WALL + 0.1, WH);
  k.ledge(-W / 2 - 0.05, W / 2 + 0.05, 7.95, prof([[0.18, 0.1], [0.3, 0.14]]), WH);
  for (const u of [0.2, W - 0.2, W / 2 - 0.9, W / 2 + 0.9]) k.block(X(u) - 0.1, 7.2, 0, X(u) + 0.1, 7.95, WALL + 0.32, WH);
  k.block(X(W / 2 - 1.05), 8.19, WALL, X(W / 2 + 1.05), 8.3, WALL + 0.55, WH); // balkonplaat
  k.block(X(W / 2 - 1.05), 8.85, WALL + 0.45, X(W / 2 + 1.05), 8.95, WALL + 0.58, WH); // leuning
  for (let x = X(W / 2 - 0.95); x <= X(W / 2 + 0.95) + 1e-6; x += 0.19) k.turned(x, 8.3, WALL + 0.5, [[0, 0.04], [0.15, 0.06], [0.35, 0.03], [0.55, 0.05]], WH, { n: 6 });
  k.ledge(-W / 2, W / 2, TOP, prof([[0.06, 0.12]]), WH);
  k.block(-W / 2, TOP + 0.12, 0, W / 2, 11.25, WALL + 0.05, WH);
  for (let x = -W / 2 + 0.08; x < W / 2 - 0.05; x += 0.22) k.block(x, 11.06, WALL + 0.05, x + 0.11, 11.22, WALL + 0.13, WH); // tandlijst
  k.ledge(-W / 2 - 0.08, W / 2 + 0.08, 11.25, prof([[0.12, 0.1], [0.32, 0.14], [0.5, 0.2], [0.56, 0.1]]), WH);
  // mansardekap (leien, schuin terug) met dakkapel met fronton (midden)
  const M0 = 11.79, M1 = 14.3, MD = 0.9;
  k.mat('dak').add([[-W / 2, M0, WALL], [W / 2, M0, WALL], [W / 2, M1, WALL - MD], [-W / 2 + MD, M1, WALL - MD]], [[0, 1, 2, 3]], '3e434a'); // hoek links: kilkeper
  k.mat(PL);
  const dx = 0.85;
  k.slab([[-dx, M0], [dx, M0], [dx, 13.45], [dx + 0.12, 13.45], [0, 14.25], [-dx - 0.12, 13.45], [-dx, 13.45]], WALL - 0.15, WALL + 0.02, WH, { holes: [rect(-0.55, M0 + 0.15, 0.55, 13.25)] });
  k.pane(0, M0 + 0.15, 13.25, 1.1, { z: WALL - 0.1, colour: 'f1efe8', glass: '252c30', cols: 2, rows: 1, transom: 12.85, top: { cols: 2, rows: 1 }, frame: 0.07 });
  // pui: antraciet, grote etalage met segmentboog
  k.mat('natuursteen');
  k.block(-W / 2, 0, 0, X(0.6), PUI, WALL + 0.1, PU);
  k.block(X(W - 0.6), 0, 0, W / 2, PUI, WALL + 0.1, PU);
  spandrel(X(0.6), X(W - 0.6), 2.75, 0.5, PUI, 0, WALL + 0.1, PU);
  k.block(X(0.6), 0, 0, X(W - 0.6), 0.35, WALL + 0.06, PU);
  k.pane(0, 0.35, 2.75, W - 1.2, { z: WALL - 0.06, colour: '3a3d42', glass: '2a3034', cols: 3, rows: 1, frame: 0.06, arched: 0.45 });
  k.mat('natuursteen').block(-W / 2, 3.25, WALL + 0.1, W / 2, PUI, WALL + 0.14, '3c3f44');
}

// ── Vismarkt 20, zijgevel aan de Pelsterstraat (RCE 486641: houten trapeziumerker in het midden van de eerste
//    verdieping, rechtgesloten vensters met strekken, stuc negblokken en sluitstenen): zelfde lagen als de voorgevel;
//    indeling geschat op Commons 11878527 (schuin, deels achter een boom). Hoek met de Vismarkt = rechts ──
const g20z = gevel('0014100010933687', [-32.9, 241.8], [-39.8, 226.6]);
{
  k.node('vm20-zij');
  const W = g20z.breedte, D = (d) => W / 2 - d; // d = afstand tot de hoek met de Vismarkt
  const BR = '93402f', WH = 'eeeadf', PU = '4a4d52', PUI = 3.6, TOP = 10.8, WW = 1.05;
  const F1 = [1.6, 3.6, 13.1, 15.1], F2 = [1.6, 3.6, 7.5, 9.2, 13.1, 15.1], EC = 8.35, EW = 2.6;
  const r1 = [4.4, 6.9], r2 = [8.5, 10.3];
  const holes = [...F1.map((d) => rect(D(d) - WW / 2, r1[0], D(d) + WW / 2, r1[1])), ...F2.map((d) => rect(D(d) - WW / 2, r2[0], D(d) + WW / 2, r2[1])),
    rect(D(EC) - EW / 2 + 0.3, 4.6, D(EC) + EW / 2 - 0.3, 7.3)];
  k.mat('baksteen').slab(rect(-W / 2, PUI, W / 2, TOP), 0, WALL, BR, { holes });
  k.mat('baksteen').block(D(EC) - EW / 2 + 0.3, 4.6, -0.3, D(EC) + EW / 2 - 0.3, 7.3, -0.28, '3a2c27');
  for (const [list, [a, b]] of [[F1, r1], [F2, r2]]) for (const d of list) {
    k.pane(D(d), a, b, WW, { colour: 'f1efe8', glass: '252c30', cols: 2, rows: 1, transom: b - 0.5, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.mat(PL);
    for (let y = a + 0.05; y < b - 0.05; y += 0.42) for (const sx of [-1, 1]) k.block(D(d) + sx * (WW / 2 + 0.02), y, 0, D(d) + sx * (WW / 2 + 0.24), y + 0.16, WALL + 0.05, WH);
    k.block(D(d) - WW / 2 - 0.1, b, 0, D(d) + WW / 2 + 0.1, b + 0.18, WALL + 0.05, WH);
    k.block(D(d) - 0.1, b, 0, D(d) + 0.1, b + 0.3, WALL + 0.08, WH);
    k.block(D(d) - WW / 2 - 0.08, a - 0.08, 0, D(d) + WW / 2 + 0.08, a, WALL + 0.08, WH);
  }
  // houten trapeziumerker (wit), glas-in-lood bovenlichten
  {
    const xc = D(EC), fw = 1.8, dd = 0.6, y0 = 4.3, y1 = 7.45, zf = WALL + dd;
    k.mat('schrijnwerk');
    k.block(xc - EW / 2, y0 - 0.2, 0, xc + EW / 2, y0, WALL + 0.25, WH);
    k.block(xc - fw / 2, y0, zf - 0.08, xc + fw / 2, y0 + 0.6, zf, WH);
    k.pane(xc, y0 + 0.6, y1, fw, { z: zf - 0.06, colour: WH, glass: '262d31', cols: 3, rows: 1, transom: y1 - 0.55, top: { cols: 3, rows: 1 }, frame: 0.07 });
    const sideL = Math.hypot((EW - fw) / 2, dd), ang = Math.atan2(dd, (EW - fw) / 2);
    for (const sx of [-1, 1]) k.at({ x: xc + sx * (fw / 2 + (EW - fw) / 4), z: WALL + dd / 2, yaw: sx * ang }, () => {
      k.mat('schrijnwerk').block(-sideL / 2, y0, -0.08, sideL / 2, y0 + 0.6, 0, WH);
      k.pane(0, y0 + 0.6, y1, sideL, { z: -0.06, colour: WH, glass: '262d31', cols: 1, rows: 1, transom: y1 - 0.55, frame: 0.07 });
    });
    k.mat('dak').add([[xc - EW / 2 - 0.05, y1, WALL], [xc - fw / 2, y1, zf + 0.05], [xc + fw / 2, y1, zf + 0.05], [xc + EW / 2 + 0.05, y1, WALL], [xc + EW / 2 - 0.3, y1 + 0.45, WALL], [xc - EW / 2 + 0.3, y1 + 0.45, WALL]], [[5, 4, 3, 2, 1, 0]], '3d4249');
  }
  k.mat(PL);
  for (let y = 4.3; y < TOP - 0.2; y += 0.42) k.block(D(0.38), y, 0, W / 2, y + 0.16, WALL + 0.06, WH); // speklagen hoekpilaster
  k.ledge(-W / 2, W / 2 + 0.03, 3.9, prof([[0.08, 0.12], [0.14, 0.12]]), WH);
  k.block(-W / 2, 7.3, 0, W / 2, 7.95, WALL + 0.1, WH);
  k.ledge(-W / 2, W / 2 + 0.05, 7.95, prof([[0.18, 0.1], [0.3, 0.14]]), WH);
  k.ledge(-W / 2, W / 2, TOP, prof([[0.06, 0.12]]), WH);
  k.block(-W / 2, TOP + 0.12, 0, W / 2, 11.25, WALL + 0.05, WH);
  k.ledge(-W / 2, W / 2 + 0.08, 11.25, prof([[0.12, 0.1], [0.32, 0.14], [0.5, 0.2], [0.56, 0.1]]), WH);
  k.mat('dak').add([[-W / 2, 11.79, WALL], [W / 2, 11.79, WALL], [W / 2 - 0.9, 14.3, WALL - 0.9], [-W / 2, 14.3, WALL - 0.9]], [[0, 1, 2, 3]], '3e434a'); // hoek rechts: hoekkeper
  // pui: antraciet met hoge smalle vensters
  k.mat('natuursteen').slab(rect(-W / 2, 0, W / 2, PUI), 0, WALL + 0.1, PU, { holes: [1.4, 3.3, 5.2, 7.1, 9.0, 10.9, 12.8, 14.7].map((d) => rect(D(d) - 0.45, 0.4, D(d) + 0.45, 3.0)) });
  for (const d of [1.4, 3.3, 5.2, 7.1, 9.0, 10.9, 12.8, 14.7]) k.pane(D(d), 0.4, 3.0, 0.9, { z: WALL - 0.05, colour: '3a3d42', glass: '2a3034', frame: 0.05 });
}

// ── Vismarkt 22 en 24 (één BAG-pand 0014100010938882, 12,8 m; 22 = oostelijke 6,0 m, 3D BAG-top 18,6 m op 3 m):
//    22 (RCE 486649: hoedenmagazijn 1897, P.M.A. Huurman, neogotiek/art nouveau): rode perssteen met hardstenen banden,
//    neogotische tuitgevel met pinakels, trapeziumvormige erker op de eerste verdieping, glas-in-lood bovenlichten.
//    24: rode baksteen met witte omlijstingen, drie assen (alleen schuin gezien: geschat). Pui 2020 So Low.
//    Maten 22: Commons 'Vismarkt22.jpg' (2011, frontaal); 24: Mapillary 306124860957693 en 295457712069531 (2020, schuin) ──
const g22 = gevel('0014100010938882', [-45.4, 230.2], [-56.3, 236.9]);
{
  k.node('vm22-24-voor');
  const W = g22.breedte, X = (u) => u - W / 2, W22 = 6.0;
  const BR = 'a6432e', SB = 'cdc6b3', FR = '2d3843', LO = '9d955c', PUI = 4.2;
  const x22 = (u) => X(u);
  // ─ 22: gevelvlak met tuitgevel ─
  const out = [[0, PUI], [W22, PUI], [W22, 14.85], [5.5, 14.85], [4.2, 16.6], [4.2, 17.95], [3.82, 17.95], [3.82, 17.25], [3.16, 18.35],
    [2.5, 17.25], [2.5, 17.95], [2.12, 17.95], [2.12, 16.6], [0.7, 14.85], [0, 14.85]].map(([u, y]) => [x22(u), y]);
  const A2 = [1.33, 3.08, 4.8];
  const holes = [
    ...A2.map((u) => archHole(x22(u), 9.25, 11.5, 1.12, 0.45)),
    archHole(x22(3.1), 12.8, 14.6, 1.0, 0.5),
    ...[1.4, 4.75].map((u) => archHole(x22(u), 12.95, 13.95, 0.5, 0.42)),
    rect(x22(0.85), 4.7, x22(5.15), 8.35), // achter de erker
  ];
  k.mat('baksteen').slab(out, 0, WALL, BR, { holes });
  k.mat('baksteen').block(x22(0.85), 4.7, -0.3, x22(5.15), 8.35, -0.28, '3a2c27');
  for (const u of A2) {
    archPane(x22(u), 9.25, 11.5, 1.12, 0.45, { colour: FR, glass: '273036', cols: 2, rows: 1, transom: 11.0, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.mat('glas').slab(k.roundTop(x22(u), 11.5, 0.98, { rise: 0.38 }), 0.03, 0.035, LO, { sides: false }); // glas-in-lood boogveld
    k.mat('natuursteen'); archBand(x22(u), 11.5, 1.12, 0.45, 0.12, 0, WALL + 0.04, SB);
  }
  archPane(x22(3.1), 12.8, 14.6, 1.0, 0.5, { colour: FR, glass: '273036', cols: 2, rows: 2, frame: 0.07 });
  k.mat('glas').slab(k.roundTop(x22(3.1), 14.6, 0.86, { rise: 0.42 }), 0.03, 0.035, LO, { sides: false });
  k.mat('natuursteen'); archBand(x22(3.1), 14.6, 1.0, 0.5, 0.12, 0, WALL + 0.04, SB);
  for (const u of [1.4, 4.75]) {
    k.pane(x22(u), 12.95, 13.95, 0.5, { colour: FR, glass: LO, frame: 0.05, arched: 0.37 });
    k.mat('natuursteen'); archBand(x22(u), 13.95, 0.5, 0.42, 0.09, 0, WALL + 0.03, SB);
  }
  // hardstenen banden (speklagen) en dorpels
  k.mat('natuursteen');
  for (const [y, h] of [[9.1, 0.15], [12.3, 0.12], [12.75, 0.06], [14.75, 0.12], [16.0, 0.1]]) {
    for (const [a, b] of [[0, W22]]) {
      const y1 = y + h;
      // binnen de tuit alleen tussen de schuine randen
      const half = (yy) => (yy <= 14.85 ? [a, b] : yy <= 16.6 ? [0.7 + ((yy - 14.85) / 1.75) * 1.42, 5.5 - ((yy - 14.85) / 1.75) * 1.3] : [2.12, 4.2]);
      const [ua, ub] = half(y1);
      k.block(x22(ua), y, 0, x22(ub), y1, WALL + 0.02, SB);
    }
  }
  // dekstenen langs de tuit, pijlers en pinakels
  const cop = [[0, -0.02], [0.1, -0.02], [0.1, 0.14], [0, 0.14]].map(([z, y]) => [z + WALL - 0.04, y]);
  k.ledgeAlong(x22(0.7), 14.85, x22(2.12), 16.6, cop, SB);
  k.ledgeAlong(x22(4.2), 16.6, x22(5.5), 14.85, cop, SB);
  k.ledgeAlong(x22(2.5), 17.25, x22(3.16), 18.35, cop, SB);
  k.ledgeAlong(x22(3.16), 18.35, x22(3.82), 17.25, cop, SB);
  k.mat('baksteen');
  for (const [a, b, top] of [[0, 0.62, 14.85], [5.42, W22, 14.85], [2.12, 2.5, 17.95], [3.82, 4.2, 17.95]]) k.block(x22(a), 8.4, WALL, x22(b), top, WALL + 0.12, BR); // pijlers
  k.mat('natuursteen');
  for (const [u, y, r] of [[0.31, 14.85, 0.2], [5.71, 14.85, 0.2], [2.31, 17.95, 0.16], [4.01, 17.95, 0.16]]) {
    k.block(x22(u) - r - 0.02, y, WALL - 0.02, x22(u) + r + 0.02, y + 0.12, WALL + 0.16, SB);
    k.turned(x22(u), y + 0.12, WALL + 0.06, [[0, r * 0.8], [0.25, r * 0.7], [0.3, r * 0.45], [0.75, 0.04], [0.85, 0.08], [0.95, 0.0]], SB, { n: 6 });
  }
  // erker (trapezium) op de eerste verdieping: witte voet, baksteen borstwering, ramen, leien kap
  {
    const xc = x22(3.0), fw = 2.9, d = 0.7, y0 = 4.2, yb = 4.75, y1 = 8.35;
    const zf = WALL + d;
    k.mat(PL);
    k.add([[xc - fw / 2 - d, y0, WALL], [xc + fw / 2 + d, y0, WALL], [xc + fw / 2, y0 - 0.25, zf], [xc - fw / 2, y0 - 0.25, zf]], [[3, 2, 1, 0]], 'eeece4'); // onderkant
    k.add([[xc - fw / 2, y0 - 0.25, zf], [xc + fw / 2, y0 - 0.25, zf], [xc + fw / 2, yb, zf], [xc - fw / 2, yb, zf]], [[0, 1, 2, 3]], 'eeece4');
    const sideL = Math.hypot(d, d), ang = Math.PI / 4;
    for (const s of [-1, 1]) {
      // schuine zijden: lokaal x langs de zijde, z naar buiten
      k.at({ x: xc + s * (fw / 2 + d / 2), z: WALL + d / 2, yaw: s * ang }, () => {
        k.mat(PL).add([[-sideL / 2, y0 - 0.12, 0], [sideL / 2, y0 - 0.12, 0], [sideL / 2, yb, 0], [-sideL / 2, yb, 0]], [[0, 1, 2, 3]], 'eeece4');
        k.mat('baksteen').slab(rect(-sideL / 2, yb, sideL / 2, y1), -0.1, 0, BR, { holes: [rect(-0.32, 5.0, 0.32, 7.9)] });
        k.pane(0, 5.0, 7.9, 0.64, { z: -0.06, colour: FR, glass: '273036', cols: 1, rows: 1, transom: 7.25, frame: 0.06 });
      });
    }
    k.mat('baksteen').slab(rect(xc - fw / 2, yb, xc + fw / 2, y1), zf - 0.1, zf, BR, { holes: [rect(xc - 1.15, 5.0, xc + 1.15, 7.9)] });
    k.pane(xc, 5.0, 7.9, 2.3, { z: zf - 0.06, colour: FR, glass: '273036', cols: 3, rows: 1, transom: 7.25, top: { cols: 3, rows: 1 }, frame: 0.07 });
    k.mat('glas').add([[xc - 1.08, 7.29, zf - 0.055], [xc + 1.08, 7.29, zf - 0.055], [xc + 1.08, 7.84, zf - 0.055], [xc - 1.08, 7.84, zf - 0.055]], [[0, 1, 2, 3]], LO);
    k.mat('natuursteen').block(xc - fw / 2 - 0.02, 8.3, zf - 0.12, xc + fw / 2 + 0.02, 8.45, zf + 0.06, SB);
    // leien kap van de erker
    k.mat('dak').add([[xc - fw / 2 - d - 0.05, 8.45, WALL], [xc - fw / 2 - 0.02, 8.45, zf + 0.06], [xc + fw / 2 + 0.02, 8.45, zf + 0.06], [xc + fw / 2 + d + 0.05, 8.45, WALL], [xc + fw / 2 - 0.2, 9.1, WALL], [xc - fw / 2 + 0.2, 9.1, WALL]], [[0, 1, 2, 3, 4, 5].reverse()], '3d4249');
  }
  // ─ 24: rode baksteen, witte omlijstingen, drie assen, kroonlijst ~13,1 m (alles geschat op schuine beelden) ─
  {
    const U0 = W22, W24 = W - W22, x24 = (v) => X(U0 + v);
    const B2 = '8c3a2c', WH = 'efebe1', TOP = 12.6;
    const AX = [1.25, W24 / 2, W24 - 1.25], WW = 1.05;
    const rows = [[4.75, 7.4], [8.2, 10.5], [11.0, 12.25]];
    const holes = [];
    for (const v of AX) for (const [a, b] of rows) holes.push(rect(x24(v) - WW / 2, a, x24(v) + WW / 2, b));
    k.mat('baksteen').slab(rect(x24(0), PUI, x24(W24), TOP), 0, WALL, B2, { holes });
    for (const v of AX) {
      rows.forEach(([a, b], i) => {
        k.pane(x24(v), a, b, WW, { colour: 'f2f0ea', glass: '262d31', cols: 2, rows: i === 2 ? 1 : 2, transom: i < 2 ? b - 0.55 : null, top: { cols: 2, rows: 1 }, frame: 0.08 });
        k.mat(PL);
        k.block(x24(v) - WW / 2 - 0.16, a - 0.08, 0, x24(v) - WW / 2, b + 0.16, WALL + 0.06, WH);
        k.block(x24(v) + WW / 2, a - 0.08, 0, x24(v) + WW / 2 + 0.16, b + 0.16, WALL + 0.06, WH);
        k.block(x24(v) - WW / 2 - 0.2, b, 0, x24(v) + WW / 2 + 0.2, b + 0.2, WALL + 0.09, WH);
        k.block(x24(v) - WW / 2 - 0.2, a - 0.1, 0, x24(v) + WW / 2 + 0.2, a, WALL + 0.11, WH);
      });
    }
    // fronton boven het middelste venster van de tweede verdieping
    k.mat(PL).slab([[x24(W24 / 2) - 0.8, 10.7], [x24(W24 / 2) + 0.8, 10.7], [x24(W24 / 2), 11.05]], WALL, WALL + 0.12, WH);
    // witte hoeklisenen, kroonlijst
    k.block(x24(W24 - 0.3), PUI, 0, x24(W24), TOP, WALL + 0.05, WH);
    k.ledge(x24(0), x24(W24) + 0.05, TOP, prof([[0.08, 0.12], [0.25, 0.14], [0.42, 0.18], [0.48, 0.1]]), WH);
    k.block(x24(0), TOP - 0.35, 0, x24(W24), TOP, WALL + 0.04, WH);
  }
  // ─ pui 22 + 24 (2020: So Low): grijze fries over de hele breedte, witte pijlers, glas ─
  {
    const GR = '4c5055', WP = 'e8e6df';
    k.mat('schrijnwerk');
    k.block(-W / 2, 3.15, 0, W / 2, PUI, WALL + 0.25, GR);
    for (const u of [0, 2.5, 5.75, 6.2, 9.2, W - 0.4]) k.block(X(u), 0, 0, X(u + 0.4), 3.15, WALL + 0.1, WP);
    for (const [a, b] of [[0.4, 2.5], [2.9, 5.75], [6.6, 9.2], [9.6, W - 0.4]]) {
      const w = b - a;
      k.pane(X((a + b) / 2), 0.1, 3.15, w, { z: WALL - 0.08, colour: '9a9c9e', glass: '2c3236', cols: Math.max(1, Math.round(w / 1.2)), rows: 1, transom: 2.6, top: { cols: Math.max(1, Math.round(w / 1.2)), rows: 1 }, frame: 0.07 });
    }
    k.mat('natuursteen').block(-W / 2, 0, 0, W / 2, 0.1, WALL + 0.12, '5f5e5b');
    k.mat('schrijnwerk');
    k.sign('So Low', X(3.0), 3.45, WALL + 0.25, { font: archivo, size: 0.42, depth: 0.03, colour: 'f4f4f2', curveSegments: 1 });
    k.sign('So Low', X(9.4), 3.45, WALL + 0.25, { font: archivo, size: 0.42, depth: 0.03, colour: 'f4f4f2', curveSegments: 1 });
  }
}

// ── Tussen beide Markten 6 (wederopbouw): donkerbruine baksteen, elf assen witte kozijnen (eerste verdieping laag,
//    tweede en derde hoog met bovenlicht), wit overstekende gootlijst op klossen; pui met grijze natuurstenen pijlers
//    en een koperbruine luifelband. BAG 0014100010906532, 17,2 m, goot 3D BAG 12,5 m.
//    Maten: Mapillary 1162564720874742 (2020, bijna frontaal) en 760589527950035 (2020, van dichtbij) ──
const g6 = gevel('0014100010906532', [-10.7, 194.3], [-20.8, 180.4]);
{
  k.node('tbm6-voor');
  const W = g6.breedte, X = (u) => u - W / 2;
  const BR = '4c3c32', BD = '3f3129', WH = 'efede6', PUI = 3.95, TOP = 12.0;
  const N = 11, SP = W / N, AX = Array.from({ length: N }, (_, i) => SP * (i + 0.5)), WW = 1.08;
  const rows = [[4.25, 5.05, null], [5.55, 8.3, 7.5], [8.95, 11.6, 10.85]];
  const holes = [];
  for (const u of AX) for (const [a, b] of rows) holes.push(rect(X(u) - WW / 2, a, X(u) + WW / 2, b));
  k.mat('baksteen').slab(rect(-W / 2, PUI, W / 2, TOP), 0, WALL, BR, { holes });
  for (const u of AX) {
    for (const [a, b, t] of rows) {
      k.pane(X(u), a, b, WW, { colour: WH, glass: '283034', cols: 2, rows: 1, transom: t, top: { cols: 1, rows: 1 }, frame: 0.09 });
      k.mat('natuursteen').block(X(u) - WW / 2 - 0.04, a - 0.07, 0, X(u) + WW / 2 + 0.04, a, WALL + 0.07, 'dedbd2');
    }
    k.mat('baksteen');
    for (const [a, b] of [[5.12, 5.5], [8.38, 8.9]]) k.block(X(u) - WW / 2, a, WALL, X(u) + WW / 2, b, WALL + 0.012, BD); // borstweringsvelden
  }
  // gootlijst: wit overstek op klossen
  k.mat('schrijnwerk');
  k.ledge(-W / 2 - 0.1, W / 2 + 0.1, TOP, prof([[0.06, 0.1], [0.7, 0.38]]), WH);
  for (let i = 0; i <= N; i++) { const x = X(i * SP); k.block(x - 0.11, TOP - 0.25, WALL, x + 0.11, TOP + 0.1, WALL + 0.6, WH); }
  // pui: grijze pijlers, glas, koperbruine luifelband
  k.mat('natuursteen');
  const piers = [0, 3.12, 6.25, 9.37, 12.5, 15.6, W - 0.45];
  for (const u of piers) k.block(X(u), 0, 0, X(u + 0.45), PUI - 0.6, WALL + 0.18, '9fa1a0');
  for (let i = 0; i < piers.length - 1; i++) {
    const a = piers[i] + 0.45, b = piers[i + 1], w = b - a;
    k.pane(X((a + b) / 2), 0.08, PUI - 0.6, w, { z: WALL - 0.1, colour: 'c9cccc', glass: '2b3134', cols: 2, rows: 1, frame: 0.06 });
  }
  k.mat('schrijnwerk');
  k.block(-W / 2, PUI - 0.6, 0, W / 2, PUI, WALL + 0.35, '8a5a3b');
  k.mat('natuursteen').block(-W / 2, 0, 0, W / 2, 0.08, WALL + 0.2, '6a6966');
}

save('vismarkt-12-24', k, [
  { knoop: 'vm12-voor', bag: '0014100010953142', gevel: g12 },
  { knoop: 'vm14-voor', bag: '0014100010924785', gevel: g14 },
  { knoop: 'vm16-voor', bag: '0014100010923297', gevel: g16 },
  { knoop: 'vm20-voor', bag: '0014100010933687', gevel: g20 },
  { knoop: 'vm20-zij', bag: '0014100010933687', gevel: g20z },
  { knoop: 'vm22-24-voor', bag: '0014100010938882', gevel: g22 },
  { knoop: 'tbm6-voor', bag: '0014100010906532', gevel: g6 },
], { bron: 'docs/panden/vismarkt-12-24.md', append: true });
