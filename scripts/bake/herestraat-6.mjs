// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 6 (voetgangersdeel, oostwand tussen de Gelkingestraat-gangen).
// Oostwand van noord naar zuid: 50 (gemeentelijk monument, wit gepleisterde eclectische gevel met rondboogvensters:
// alleen de rand van twee foto's, grotendeels geschat), 52 (rijksmonument, voormalig Hotel Willems, 1892, P.M.A. Huurman:
// symmetrische gestucte gevel van zeven traveeën, risalerende 2e en 6e travee met balkons, mezzanine, okergele
// kroonlijst met consoles en een forse balustrade; frontaal gezien) en 54 (gele baksteen met een glazen erker over de
// volle hoogte en een witte stenen pui: alleen de randen van drie foto's, grotendeels geschat).
// Niet gebakken (geen bruikbare foto): 46, 48 en 57 (zie docs/panden/herestraat-6.md).
// BAG-indeling gecontroleerd (docs/panden/herestraat-6.md): OSM-winkels per BAG-blok, Commons-categorie
// "Hotel Willems" (52), de buren aan de fotoranden en de foto uit 2004.
// Opschriften: echte namen in huisstijl zoals op de foto (McDonald's met de gele M, .SCORE op de rode bordkast), via
// scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-6.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordhoek).
// Maten 52: de bovengevel van de frontale, perspectiefgecorrigeerde Commons-foto (2012) geschaald op de BAG-breedte
// (14,60 m → 74 px/m); de hoogte van de pui uit de schuine foto (2010) via een projectieve fit langs de zuidrand;
// hoogtes ± 0,3 m.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Segmentboog-gat (onderkant y0, kämpfer y1, pijl rise). */
const seg = (x, w, y0, y1, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse().slice(1, -1)];
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass: '22282b', cols, frame: 0.06, ...(transom != null ? { transom, top: { cols } } : {}) });

// ── Herestraat 50 (BAG 0014100010946981, gemeentelijk monument, Eclecticisme; ook Gelkingestraat 31): wit
//    gepleisterde lijstgevel, drie assen. Eerste verdieping hoge rondboogvensters met een sierkuif, tweede verdieping
//    lagere rondboogvensters met een profiellijst, kroonlijst met een dakkapel erachter. Pui: lichtgrijze stenen
//    penanten en een beige luifelband. Alleen de zuidelijke twee assen op de rand van de foto's van 52 (Commons 2010
//    en 2012): stijl en kleur gezien, maten en de noordelijke as geschat. ──
const g50 = gevel('0014100010946981', [90.3, 314.1], [93.0, 320.2]);
{
  k.node('h50-voor');
  const W = g50.breedte, L = -W / 2, R = W / 2;
  const C = { wall: 'e9e8e3', trim: 'f4f3ef', orn: 'dcdad3', frame: '3a3e42', glass: '2a3034', stone: 'c9c8c3', band: 'c8b48e', cornice: 'd9d8d2' };
  const PUI = 4.5, F1 = [5.05, 7.3], F2 = [8.45, 10.15], AX = [-2.15, 0, 2.15], W1 = 1.15, W2 = 1.05, R1 = 0.5, R2 = 0.45, TOP = 11.5;
  const holes = AX.flatMap((x) => [seg(x, W1, F1[0], F1[1], R1), seg(x, W2, F2[0], F2[1], R2)]);
  k.mat('pleister').slab(rect(L, PUI, R, TOP), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], W1, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.75, top: { cols: 2 }, frame: 0.07, arched: R1 });
    k.pane(x, F2[0], F2[1], W2, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07, arched: R2 });
    k.mat('pleister');
    // omlijsting met profielboog, kuif met krullen boven de eerste verdieping
    k.arch(x, F1[1], W1 + 0.22, R1 + 0.1, 0.14, WALL - 0.01, WALL + 0.07, C.trim);
    for (const sx of [-1, 1]) k.block(x + sx * (W1 / 2 + 0.04) - 0.08, F1[0], 0, x + sx * (W1 / 2 + 0.04) + 0.08, F1[1], WALL + 0.06, C.trim);
    k.slab([[x - 0.38, F1[1] + R1 + 0.12], [x + 0.38, F1[1] + R1 + 0.12], [x + 0.25, F1[1] + R1 + 0.5], [x, F1[1] + R1 + 0.72], [x - 0.25, F1[1] + R1 + 0.5]], WALL - 0.01, WALL + 0.09, C.orn);
    k.block(x - W1 / 2 - 0.12, F1[0] - 0.12, 0, x + W1 / 2 + 0.12, F1[0], WALL + 0.08, C.trim);
    k.arch(x, F2[1], W2 + 0.18, R2 + 0.08, 0.12, WALL - 0.01, WALL + 0.06, C.trim);
    k.block(x - W2 / 2 - 0.1, F2[0] - 0.1, 0, x + W2 / 2 + 0.1, F2[0], WALL + 0.07, C.trim);
  }
  // lijsten: boven de pui, onder de tweede verdieping, kroonlijst
  k.mat('pleister');
  k.block(L, PUI, 0, R, PUI + 0.25, WALL + 0.12, C.trim);
  k.ledge(L, R, 8.05, prof([[0.06, 0.1], [0.12, 0.1]]), C.trim, { ends: false });
  k.block(L, 10.95, 0, R, 11.15, WALL + 0.05, C.trim);
  k.ledge(L, R, 11.15, prof([[0.12, 0.12], [0.3, 0.15], [0.4, 0.1]]), C.cornice, { ends: true });
  roofBack(L, R, 11.6, 13.0, 3.0, '4a4c50', { uit: 0.1 });
  // dakkapel (gezien als grijze kap achter de lijst)
  k.mat('dak').add([[-0.7, 11.6, -0.9], [0.7, 11.6, -0.9], [0, 12.6, -0.9]], [[0, 1, 2]], '55575a');
  k.mat('schrijnwerk').block(-0.6, 11.6, -1.4, 0.6, 12.4, -0.92, '56595c');
  // pui: lichtgrijze penanten, beige luifelband, etalageglas
  k.mat('natuursteen');
  k.block(L, 3.45, 0, R, PUI, WALL + 0.12, C.stone);
  for (const [a, b] of [[L, L + 0.45], [R - 0.45, R]]) k.block(a, 0, 0, b, 3.45, WALL + 0.12, C.stone);
  k.mat('schrijnwerk').block(L + 0.45, 3.05, WALL + 0.12, R - 0.45, 3.45, WALL + 0.3, C.band);
  shopGlass(L + 0.45, R - 0.45, 0.02, 3.05, '8d9296', { cols: 3, transom: 2.55 });
}

// ── Herestraat 52 (BAG 0014100010939702, rijksmonument 485785: voormalig Hotel Willems, 1892, P.M.A. Huurman;
//    ook Gelkingestraat 39): crème gestucte gevel met schijnvoegen, zeven traveeën, symmetrisch. Okergele kozijnen.
//    De tweede en zesde travee risaleren licht, met balkondeuren en een kuif van stuclijstwerk. Cordonlijsten,
//    mezzanine onder een okergele kroonlijst met consoles (fries en bakgoot), forse witte balustrade met penanten.
//    Pui: twee moderne winkelpuien (links donkergroen met een lattenband, rechts zwart met een rode bordkast; McDonald's en
//    .SCORE), grijze stenen band en penant. Twee uitkragende betonnen balkons voor de risalieten.
//    Commons 2012 (frontaal) en 2010 (schuin, met de pui): gezien. ──
const g52 = gevel('0014100010939702', [93.0, 320.2], [98.8, 333.6]);
{
  k.node('h52-voor');
  const W = g52.breedte, L = -W / 2, R = W / 2;
  const C = { wall: 'e6dcb2', joint: 'd6cca2', trim: 'eee6c6', ochre: 'c9952c', frame: 'c08a22', glass: '2a3034', frieze: 'd8aa38', cons: 'b88624', white: 'eeeee8', grey: '8d8b85', pier: '9c9b97', dark: '1f2a26', slat: '6b5a46', red: 'c8102e', black: '1b1c1e' };
  // maten (frontale foto, 74 px/m; hoogtes boven de straat): pui-bovenkant 4,45, ramen 1e verdieping 4,7–7,2,
  // 2e verdieping 8,2–10,55, cordonlijsten 10,9–11,1 en 11,5–11,75, mezzanine 11,75–13,05, fries 13,3–14,45,
  // bakgoot tot 14,9, balustrade tot 16,05.
  const PUI = 4.45, F1 = [4.7, 7.2], F2 = [8.2, 10.55], FM = [11.75, 13.05], FR = [13.3, 14.45], CT = 14.9, BT = 16.05;
  // asassen op de frontale foto (niet precies symmetrisch om het BAG-midden)
  const AX = [-6.2, -4.4, -2.55, -0.5, 1.7, 3.8, 5.9], RIS = [-4.4, 3.8], WW = 1.22, RW = 1.95;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1]), rect(x - WW / 2, FM[0], x + WW / 2, FM[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, FR[0]), 0, WALL, C.wall, { holes });
  // schijnvoegen (lichte horizontale voegen in het stucwerk, alleen tussen de ramen)
  for (let y = F1[0] + 0.3; y < F2[1]; y += 0.42) {
    if (y > F1[1] - 0.05 && y < F2[0] + 0.05) continue;
    for (let i = 0; i <= AX.length; i++) {
      const a = i === 0 ? L + 0.05 : AX[i - 1] + WW / 2 + 0.12, b = i === AX.length ? R - 0.05 : AX[i] - WW / 2 - 0.12;
      if (b - a > 0.2) k.block(a, y, WALL - 0.005, b, y + 0.025, WALL + 0.004, C.joint);
    }
  }
  for (const x of AX) {
    const ris = RIS.includes(x);
    // ramen: 1e verdieping (balkondeur in de risalieten), 2e verdieping, mezzanine
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.55, top: { cols: 2 }, frame: 0.08, ...(ris ? { panel: 5.45, panelColour: C.frame } : {}) });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 9.95, top: { cols: 2 }, frame: 0.08 });
    k.pane(x, FM[0], FM[1], WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08 });
    // stucomlijstingen: dorpels, strekken
    k.mat('pleister');
    for (const [y0, y1] of [F1, F2, FM]) {
      k.block(x - WW / 2 - 0.08, y0 - 0.1, 0, x + WW / 2 + 0.08, y0, WALL + 0.06, C.trim);
      k.block(x - WW / 2 - 0.06, y1, 0, x + WW / 2 + 0.06, y1 + 0.12, WALL + 0.03, C.trim);
      k.block(x - 0.12, y1 + 0.02, 0, x + 0.12, y1 + 0.2, WALL + 0.05, C.trim); // sluitsteen
    }
  }
  // risalieten: lisenen, kuif boven de balkondeur en de 2e verdieping
  for (const x of RIS) {
    for (const sx of [-1, 1]) k.block(x + sx * (RW / 2 - 0.12) - 0.12, PUI + 0.25, 0, x + sx * (RW / 2 - 0.12) + 0.12, FR[0], WALL + 0.11, C.trim);
    for (const y of [F1[1] + 0.25, F2[1] + 0.22]) {
      k.block(x - 0.78, y, 0, x + 0.78, y + 0.12, WALL + 0.12, C.trim);
      k.block(x - 0.55, y + 0.12, WALL + 0.06, x + 0.55, y + 0.5, WALL + 0.1, C.trim);
      k.block(x - 0.42, y + 0.2, WALL + 0.1, x + 0.42, y + 0.36, WALL + 0.12, C.joint);
      for (const sx of [-1, 1]) k.arch(x + sx * 0.66, y + 0.32, 0.18, 0.1, 0.05, WALL + 0.06, WALL + 0.12, C.trim, { n: 5 });
    }
  }
  // horizontale lijsten: plint boven de pui, dorpellijst 2e verdieping, twee cordonlijsten
  k.block(L, PUI, 0, R, PUI + 0.25, WALL + 0.1, C.trim);
  k.ledge(L, R, F2[0] - 0.12, prof([[0.05, 0.06], [0.1, 0.08]]), C.trim, { ends: false });
  k.block(L, 10.9, 0, R, 11.1, WALL + 0.07, C.trim);
  k.ledge(L, R, 11.5, prof([[0.06, 0.08], [0.14, 0.12], [0.2, 0.06]]), C.trim, { ends: false });
  // fries met consoles en bakgoot (oker), kroonlijst
  k.block(L, FR[0], 0, R, FR[1], WALL + 0.04, C.frieze);
  k.block(L, FR[0] - 0.15, 0, R, FR[0], WALL + 0.08, C.ochre);
  for (const v of [-7.05, -5.1, -3.2, -1.2, 1.2, 3.2, 5.1, 7.05]) {
    const x = Math.max(L + 0.12, Math.min(R - 0.12, v));
    k.block(x - 0.11, FR[0] + 0.1, WALL + 0.04, x + 0.11, FR[1], WALL + 0.32, C.cons);
    k.block(x - 0.14, FR[1] - 0.25, WALL + 0.04, x + 0.14, FR[1], WALL + 0.42, C.cons);
  }
  k.ledge(L, R, FR[1], prof([[0.15, 0.08], [0.55, 0.2], [0.65, 0.17]]), C.ochre, { ends: true });
  // balustrade: plint, penanten, balusters, dekplaat (wit)
  k.mat('natuursteen');
  k.block(L + 0.05, CT, -0.05, R - 0.05, CT + 0.18, WALL + 0.2, C.white);
  const PEN = [-7.15, -5.25, -3.35, 0, 3.35, 5.25, 7.15];
  for (const v of PEN) { const x = Math.max(L + 0.2, Math.min(R - 0.2, v)); k.block(x - 0.2, CT + 0.18, -0.05, x + 0.2, BT, WALL + 0.24, C.white); }
  k.block(L + 0.05, BT - 0.14, -0.05, R - 0.05, BT, WALL + 0.22, C.white);
  for (let i = 0; i < PEN.length - 1; i++) {
    const a = Math.max(L + 0.2, PEN[i]) + 0.32, b = Math.min(R - 0.2, PEN[i + 1]) - 0.32, n = Math.max(2, Math.round((b - a) / 0.24));
    for (let j = 0; j <= n; j++) k.turned(a + ((b - a) * j) / n, CT + 0.18, WALL + 0.08, [[0, 0.06], [0.12, 0.09], [0.45, 0.04], [0.85, 0.06]], C.white, { n: 5 });
  }
  roofBack(L, R, CT + 0.05, CT + 0.6, 4.0, '505357', { uit: -0.05 });
  // pui links (s 0–7,3): donkergroen, lattenband onder het balkon, glas
  const MID = 0.0;
  k.mat('schrijnwerk');
  k.block(L, 3.25, 0, MID - 0.1, PUI, WALL + 0.14, C.dark);
  for (let y = 3.4; y < PUI - 0.08; y += 0.16) k.block(L + 0.35, y, WALL + 0.14, MID - 0.3, y + 0.08, WALL + 0.18, C.slat);
  k.block(L, 0, 0, L + 0.4, 3.25, WALL + 0.14, C.dark);
  shopGlass(L + 0.4, -3.6, 0.02, 3.25, C.dark, { cols: 1, transom: 2.6 });
  shopGlass(-3.6, MID - 0.25, 0.25, 3.25, C.dark, { cols: 2, transom: 2.6 });
  k.mat('natuursteen').block(MID - 0.25, 0, 0, MID + 0.25, PUI, WALL + 0.12, C.pier);
  // McDonald's: witte lichtletters op de lattenband, links het groene bordje met de gele M (Commons 2010)
  merkBord(k, "McDonald's", { x: (L + MID) / 2 + 0.4, y: 3.5, z: WALL + 0.18, w: 2.6, h: 0.42, tekst: "McDonald's", bord: false, fg: 'f4f4f0', font: 'archivo', depth: 0.03 });
  k.mat('schrijnwerk').block(L + 0.05, 3.3, WALL + 0.14, L + 0.75, 3.95, WALL + 0.24, '1f4a2c');
  k.mat('neon');
  letters(k, 'M', L + 0.4, 3.62, WALL + 0.24, 0.55, 0.45, { font: 'varela', colour: 'ffc72c', depth: 0.02 });
  // pui rechts (s 7,3–14,6): grijze stenen band en penant, zwarte puilijst, rode bordkast
  k.mat('natuursteen');
  k.block(MID + 0.25, 3.7, 0, R, PUI, WALL + 0.1, C.grey);
  k.block(R - 0.8, 0, 0, R, 3.7, WALL + 0.14, C.pier);
  k.mat('schrijnwerk').block(MID + 0.25, 3.25, 0, R - 0.8, 3.7, WALL + 0.12, C.black);
  shopGlass(MID + 0.25, R - 0.8, 0.02, 3.25, C.black, { cols: 3, transom: 2.75 });
  k.block(1.9, 3.3, WALL + 0.12, 3.9, 3.95, WALL + 0.3, C.red);
  // .SCORE: witte letters op de rode bordkast (Commons 2010)
  merkBord(k, 'Score', { x: 2.9, y: 3.3, z: WALL + 0.3, w: 2.0, h: 0.65, tekst: '.SCORE', bord: false, fg: 'ffffff', font: 'archivoBlack', frac: 0.5, depth: 0.03 });
  // balkons: uitkragende wigvormige platen met een stalen hek voor de risalieten
  for (const x of RIS) {
    const x0 = x - 1.15, x1 = x + 1.15, y = F1[0] - 0.02, d = 1.05;
    k.mat('pleister').add([[x0, y, WALL], [x1, y, WALL], [x1, y, WALL + d], [x0, y, WALL + d]], [[3, 2, 1, 0]], 'e7e6e1');
    k.add([[x0, y - 0.55, WALL], [x1, y - 0.55, WALL], [x1, y - 0.3, WALL + d], [x0, y - 0.3, WALL + d]], [[0, 1, 2, 3]], 'cfcfca');
    k.add([[x0, y - 0.3, WALL + d], [x1, y - 0.3, WALL + d], [x1, y, WALL + d], [x0, y, WALL + d]], [[0, 1, 2, 3]], 'dcdcd7');
    for (const [xa, s] of [[x0, -1], [x1, 1]]) k.add([[xa, y - 0.55, WALL], [xa, y - 0.3, WALL + d], [xa, y, WALL + d], [xa, y, WALL]], [s < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]], 'd5d5d0');
    k.mat('ijzer');
    k.block(x0 + 0.02, y + 0.95, WALL + d - 0.06, x1 - 0.02, y + 1.0, WALL + d - 0.02, '6d7175');
    for (const xa of [x0 + 0.02, x1 - 0.06]) k.block(xa, y, WALL + 0.02, xa + 0.04, y + 1.0, WALL + d - 0.02, '6d7175');
    k.block(x0 + 0.02, y + 0.95, WALL, x0 + 0.06, y + 1.0, WALL + d, '6d7175');
    k.block(x1 - 0.06, y + 0.95, WALL, x1 - 0.02, y + 1.0, WALL + d, '6d7175');
    for (let i = 1; i < 18; i++) { const xb = x0 + (2.3 * i) / 18; k.block(xb - 0.01, y, WALL + d - 0.05, xb + 0.01, y + 0.95, WALL + d - 0.03, '6d7175'); }
  }
}

// ── Herestraat 54 (BAG 0014100010918580, bouwjaar 1915; gevel later vernieuwd): lichtgele baksteen met een glazen
//    erker (donkerblauwe stijlen en regels) over de volle hoogte van de bovenbouw, hoger dan de balustrade van 52.
//    Pui: witte natuursteenplaten met een grote etalage, uithangbord SUPERSTAR. De zuidrand (baksteen, witte pui, onderkant
//    van de erker) op de foto van 56 (Commons 2014), de noordrand op de foto van 52 (2010) en het silhouet op de foto
//    uit 2004: kleur en type gezien, maten en indeling van de erker geschat. ──
const g54 = gevel('0014100010918580', [98.8, 333.6], [101.8, 340.4]);
{
  k.node('h54-voor');
  const W = g54.breedte, L = -W / 2, R = W / 2;
  const C = { brick: 'c7ae7c', brickD: 'b39a6a', stone: 'dcdcd8', stoneD: 'c4c4c0', mull: '2d3a4c', glass: '33414c', cope: 'd4d1c8', black: '232527' };
  const PUI = 4.6, TOP = 16.4, E0 = -0.6, E1 = 2.75, ED = 0.55, EB = 5.0, ET = 16.0;
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick);
  k.mat('natuursteen').block(L - 0.01, TOP, -0.15, R + 0.01, TOP + 0.15, WALL + 0.06, C.cope);
  roofBack(L, R, TOP, TOP + 0.3, 3.0, '505357', { uit: -0.05 });
  // glazen erker: bodem, zijwangen en een raster van stijlen en regels (4 lagen)
  k.mat('glas').add([[E0, EB, WALL + ED], [E1, EB, WALL + ED], [E1, ET, WALL + ED], [E0, ET, WALL + ED]], [[0, 1, 2, 3]], C.glass);
  for (const [xa, s] of [[E0, -1], [E1, 1]]) k.add([[xa, EB, WALL], [xa, EB, WALL + ED], [xa, ET, WALL + ED], [xa, ET, WALL]], [s < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]], C.glass);
  k.mat('ijzer');
  k.block(E0 - 0.05, EB - 0.3, 0, E1 + 0.05, EB, WALL + ED + 0.05, C.mull);
  k.block(E0 - 0.05, ET, 0, E1 + 0.05, ET + 0.25, WALL + ED + 0.08, C.mull);
  for (const y of [EB + 0.05, 7.95, 10.85, 13.45]) k.block(E0, y - 0.07, WALL + ED - 0.02, E1, y + 0.07, WALL + ED + 0.04, C.mull);
  for (let i = 0; i <= 4; i++) { const x = E0 + ((E1 - E0) * i) / 4; k.block(x - 0.05, EB, WALL + ED - 0.02, x + 0.05, ET, WALL + ED + 0.04, C.mull); }
  for (const xa of [E0, E1]) k.block(xa - 0.05, EB, WALL, xa + 0.05, ET, WALL + ED + 0.04, C.mull);
  // witte natuursteen op de smalle zuidpijler tot boven de pui (foto van 56)
  k.mat('steenplaat').block(E1 + 0.05, PUI, 0, R, 6.4, WALL + 0.1, C.stone);
  // pui: witte natuursteenplaten, grote etalage, zwarte puilijst
  k.mat('steenplaat');
  k.block(L, 3.55, 0, R, PUI, WALL + 0.12, C.stone);
  for (const [a, b] of [[L, L + 0.7], [R - 0.55, R]]) k.block(a, 0, 0, b, 3.55, WALL + 0.12, C.stone);
  for (const y of [1.2, 2.4, 4.05]) k.block(L, y, WALL + 0.12, R, y + 0.015, WALL + 0.125, C.stoneD);
  shopGlass(L + 0.7, R - 0.55, 0.02, 3.55, C.black, { cols: 2, transom: 3.0 });
  // Echte namen ronde 2: het uithangbord SUPERSTAR (Commons 2010) is verouderd; geen recentere foto gevonden, OSM (feb.
  // 2024) heeft hier Guess. Huisstijl uit brandStyles (zwart, witte schreefkapitalen): geschat. Losse letters op de puilijst.
  merkBord(k, 'Guess', { x: (L + R) / 2, y: 3.75, z: WALL + 0.12, w: 1.9, h: 0.6, tekst: 'GUESS', font: 'playfair', frac: 0.62, depth: 0.03, bordDiepte: 0.04 });
}

save('herestraat-6', k, [
  { knoop: 'h50-voor', bag: '0014100010946981', gevel: g50 },
  { knoop: 'h52-voor', bag: '0014100010939702', gevel: g52 },
  { knoop: 'h54-voor', bag: '0014100010918580', gevel: g54 },
], { bron: 'docs/panden/herestraat-6.md', append: true });
for (const [n, g] of Object.entries({ g50, g52, g54 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
