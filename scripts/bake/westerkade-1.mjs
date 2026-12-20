// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westerkade, plak 1: Westerkade 1/1-1 (Lamberink Makelaars, hoek Astraat) en 1a-c (erker/torentje). Zie docs/panden/westerkade-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, letters } from './merk.mjs';
import { schijf, swoosh } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 8, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) { const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1; pts.push([x, y1 + rise * (1 - u * u)]); }
  return pts;
};
/** Mansardedak achter de gevel: steile voorvlak van de gootlijn (y0) naar y1 (diepte d1), daarachter plat dak tot −diep. */
const mansard = (x0, x1, y0, y1, d1, diep, col) => {
  k.mat('dak');
  k.add([[x0, y0, WALL + 0.3], [x1, y0, WALL + 0.3], [x1, y1, WALL - d1], [x0, y1, WALL - d1]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.add([[x0, y1, WALL - d1], [x1, y1, WALL - d1], [x1, y1 + 0.02, -diep], [x0, y1 + 0.02, -diep]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
};

// Kleuren: foto's Mapillary 2024-02-06 (bewolkt); pleister iets donkerder dan het lijkt (shader maakt lichter).
const C = { cream: 'c9c4b4', taupe: 'a38c75', white: 'e9e7df', glass: '2a3238', dark: '2c3036', slate: '2b2d33', blue: '1c3f9e', alu: '3a4048', plint: '8e7a62' };

const gA = gevel('0014100010911255', [-582.6, 339.8], [-577.6, 356]);   // Westerkade 1, 1-1 (17 m)
const gB = gevel('0014100010939337', [-577.6, 356], [-575.2, 363.5]);   // Westerkade 1a-c (7,9 m)
const TOP = 12.4, BAGH = 14.6;

/** Vensterassen (midden s, breedte, boog) per laag, in s van de hele rij (0 = hoek Astraat). */
const AX1 = [1.8, 6.9, 9.7, 12.7, 16.0];       // eerste verdieping
const AX2 = [1.8, 6.9, 9.7, 12.7, 16.0];
const AXB = [19.3];

/** Gemeenschappelijke gevelhelft (s0..s1 = deel van de rij). */
function rij(node, g, s0, s1, { eerste = false, lengte }) {
  k.node(node);
  const W = g.breedte, L = -W / 2, R = W / 2, lx = (s) => L + (s - s0);
  const inside = (c) => c > s0 + 0.5 && c < s1 - 0.5;
  const holes = [];
  const v1 = [5.3, 8.1], v2 = [9.3, 11.25];
  for (const c of [...AX1, ...AXB]) if (inside(c)) {
    const w = c === 1.8 ? 1.2 : 1.35;
    holes.push(c === 1.8 ? rect(lx(c - w / 2), v1[0], lx(c + w / 2), v1[1]) : archHole(lx(c - w / 2), v1[0], lx(c + w / 2), v1[1] - 0.45, 0.45));
    if (c !== 19.3) holes.push(rect(lx(c - w / 2), v2[0], lx(c + w / 2), v2[1]));
  }
  // begane grond: etalages/deur/ATM-vlak
  const gh = [];
  if (eerste) {
    gh.push(rect(lx(6.4), 0.65, lx(13.5), 3.3));            // pui Lamberink (hoekpui)
    gh.push(rect(lx(15.45), 0.9, lx(16.75), 3.2));          // etalage rechts
    gh.push(rect(lx(4.55), 0.45, lx(5.75), 3.5));           // deur
  } else {
    gh.push(rect(lx(18.3), 0.9, lx(19.7), 3.2));
    gh.push(rect(lx(21.1), 0.35, lx(22.2), 3.4));           // ingang 'Pand van de Toekomst'
  }
  k.mat('pleister').slab(rect(L, 0.45, R, TOP), 0, WALL, C.cream, { holes: [...holes, ...gh] });
  k.block(L, 0, 0, R, 0.45, WALL + 0.05, C.plint);
  // vensters
  for (const c of [...AX1, ...AXB]) if (inside(c)) {
    const w = c === 1.8 ? 1.2 : 1.35, x = lx(c);
    if (c === 1.8) k.pane(x, v1[0], v1[1], w, { colour: C.white, glass: '56626c', cols: 2, frame: 0.07, transom: 7.0, top: { cols: 2 } });
    else k.pane(x, v1[0], v1[1] - 0.45, w, { colour: C.white, glass: '56626c', cols: 2, frame: 0.09, transom: 6.9, top: { cols: 2 }, arched: 0.45 });
    if (c !== 19.3) k.pane(x, v2[0], v2[1], w, { colour: C.white, glass: '56626c', cols: 2, frame: 0.09, transom: 10.3, top: { cols: 2 } });
    k.mat('pleister');
    // omlijsting: stijlen over twee lagen (taupe), dorpel en latei
    for (const sd of [-1, 1]) {
      k.block(x + sd * (w / 2 + 0.05) - 0.12, v1[0] - 0.1, 0, x + sd * (w / 2 + 0.05) + 0.12, v2[1] + 0.2, WALL + 0.06, C.taupe);
    }
    k.block(x - w / 2 - 0.15, v1[0] - 0.12, 0, x + w / 2 + 0.15, v1[0], WALL + 0.09, C.taupe);
    if (c !== 19.3) { k.block(x - w / 2 - 0.15, v2[0] - 0.12, 0, x + w / 2 + 0.15, v2[0], WALL + 0.09, C.taupe); k.block(x - w / 2 - 0.15, v2[1], 0, x + w / 2 + 0.15, v2[1] + 0.22, WALL + 0.09, C.taupe); }
    // fronton boven de boogvensters van de eerste verdieping (driehoek)
    if (c !== 1.8) k.slab([[x - w / 2 - 0.3, 8.45], [x + w / 2 + 0.3, 8.45], [x, 9.15]], 0, WALL + 0.07, C.taupe);
  }
  // hoek-/schildpilasters en paneel links (ATM-hoek)
  k.mat('pleister');
  if (eerste) {
    k.block(lx(0), 0.45, 0, lx(0.4), 11.5, WALL + 0.07, C.taupe);
    k.block(lx(3.1), 0.45, 0, lx(3.5), 11.5, WALL + 0.07, C.taupe);
    k.block(lx(5.95), 0.45, 0, lx(6.25), 11.5, WALL + 0.07, C.taupe);
    k.block(lx(4.0), 5.5, 0, lx(5.2), 8.2, WALL + 0.05, C.taupe);   // blind paneel
    k.block(lx(4.12), 5.62, 0, lx(5.08), 8.08, WALL + 0.09, C.cream);
    // ATM-nis (dichtgezet wit paneel) en deur
    k.block(lx(0.6), 0.45, 0, lx(2.9), 3.9, WALL + 0.05, C.taupe);
    k.block(lx(0.75), 0.6, 0, lx(2.75), 3.8, WALL + 0.09, C.white);
    k.block(lx(1.25), 1.0, WALL + 0.09, lx(1.95), 2.0, WALL + 0.13, '8a2a2a'); // ATM-front (rood)
    k.pane(lx(5.15), 0.45, 3.5, 1.2, { z: WALL - 0.08, colour: C.white, glass: C.white, panel: 3.5, panelColour: 'd9d3c2', frame: 0.06 });
    k.block(lx(4.4), 0.45, 0, lx(4.55), 3.7, WALL + 0.08, C.taupe);
    k.block(lx(5.75), 0.45, 0, lx(5.9), 3.7, WALL + 0.08, C.taupe);
    // pui (alu kozijnen, getint glas)
    k.pane(lx(9.95), 0.65, 3.3, 7.1, { colour: C.alu, glass: '3b4a5a', cols: 6, frame: 0.1, depth: 0.1, transom: 0.95 });
    k.block(lx(9.5), 0.65, 0, lx(9.75), 3.5, WALL + 0.35, C.alu); // hoekstijl
    k.pane(lx(16.1), 0.9, 3.2, 1.3, { colour: C.white, glass: '6e7f90', cols: 1, frame: 0.07 });
    // etalagebanden boven de pui en gevelbord
    k.block(lx(6.25), 3.3, 0, lx(13.7), 3.55, WALL + 0.06, C.taupe);
  } else {
    k.pane(lx(19.0), 0.9, 3.2, 1.4, { colour: C.white, glass: '6e7f90', cols: 1, frame: 0.07 });
    k.pane(lx(21.65), 0.35, 3.4, 1.1, { z: WALL - 0.08, colour: C.white, glass: '202a2e', panel: 1.0, panelColour: C.white, frame: 0.06 });
    k.block(lx(20.9), 0.35, 0, lx(22.4), 3.7, WALL + 0.05, C.taupe);
    k.block(lx(21.0), 0.35, 0.0, lx(22.3), 3.6, WALL + 0.02, C.cream);
  }
  // waterlijst op 4,4 en kroonlijst
  k.ledge(L - 0.02, R + 0.02, 4.25, prof([[0.07, 0.12], [0.1, 0.2]]), C.taupe, { ends: true });
  k.ledge(L - 0.02, R + 0.02, 8.35, prof([[0.04, 0.1]]), C.taupe, { ends: true });
  k.block(L, 11.45, 0, R, 11.7, WALL + 0.07, C.taupe);
  k.ledge(L - 0.04, R + 0.04, 11.7, prof([[0.08, 0.14], [0.2, 0.18], [0.36, 0.2], [0.42, 0.2]]), C.cream, { ends: true });
  k.block(L - 0.04, 11.95, 0, R + 0.04, 12.18, WALL + 0.2, C.taupe);
  return { lx, L, R, W, inside };
}

// ── Westerkade 1, 1-1 (BAG 0014100010911255, 17 m): hoek Astraat. Lamberink Makelaars & Adviseurs op de hoekpui. ──
{
  const { lx, L, R } = rij('wk1-voor', gA, 0, 16.95, { eerste: true });
  mansard(L, R, TOP, BAGH, 2.0, 6, C.slate);
  // dakkapellen boven de boogvensters (asafstand zoals de vensters), dakraam bij de hoek
  for (const c of [6.9, 9.7, 12.7, 16.0]) {
    const x = lx(c);
    k.mat('schrijnwerk').block(x - 0.9, 12.45, WALL - 1.2, x + 0.9, 14.75, WALL + 0.3, C.white);
    k.pane(x, 12.75, 14.3, 1.45, { z: WALL + 0.3, colour: C.white, glass: '56626c', cols: 2, frame: 0.06, depth: 0.05 });
    k.mat('pleister').block(x - 1.0, 14.75, WALL - 0.3, x + 1.0, 15.0, WALL + 0.36, C.cream);
  }
  // opschrift 'Lamberink Makelaars & Adviseurs' (blauw, hoekpui) met logo (blauwe schijf, witte vleugel)
  k.mat('neon');
  const zL = WALL + 0.08;
  schijf(k, lx(6.95), 3.88, zL, 0.27, C.blue, 0.03);
  swoosh(k, lx(6.95), 3.78, zL + 0.03, 0.4, 'ffffff', { dik: 0.9, boog: 0.5, t: 0.02 });
  letters(k, 'Lamberink', lx(8.75), 3.9, zL, 2.8, 0.42, { font: 'archivoBlack', colour: C.blue, depth: 0.04 });
  letters(k, 'Makelaars & Adviseurs', lx(11.95), 3.88, zL, 3.5, 0.34, { font: 'archivo', colour: C.blue, depth: 0.04 });
}

// ── Westerkade 1a-c (BAG 0014100010939337, 7,9 m): zelfde rij, rechts de erker/torentje; etalage en ingang. ──
{
  const { lx, L, R } = rij('wk1a-voor', gB, 16.95, 24.85, { eerste: false });
  mansard(L, R, TOP, BAGH, 2.0, 6, C.slate);
  // erker (torentje) op de verdiepingen: vlakke erker met donkere vensters, hoger dan de rest
  const x0 = lx(21.1), x1 = lx(24.6);
  k.mat('pleister');
  k.block(x0, 4.6, 0, x1, 15.3, WALL + 0.5, C.cream);
  k.block(x0 - 0.05, 4.4, 0, x1 + 0.05, 4.7, WALL + 0.6, C.taupe);
  k.block(x0 - 0.05, 12.2, 0, x1 + 0.05, 12.5, WALL + 0.6, C.taupe);
  k.block(x0 - 0.05, 15.3, 0, x1 + 0.05, 15.5, WALL + 0.6, C.taupe);
  for (const [y0, y1] of [[5.5, 8.0], [9.2, 11.6], [12.9, 14.9]]) {
    k.pane((x0 + x1) / 2, y0, y1, 2.3, { z: WALL + 0.5, colour: C.cream, glass: '3a4046', cols: 2, frame: 0.12, depth: 0.05 });
  }
}

save('westerkade-1', k, [
  { knoop: 'wk1-voor', bag: '0014100010911255', gevel: gA, schil: { hoogte: 12.2, helling: 0.85 } },
  { knoop: 'wk1a-voor', bag: '0014100010939337', gevel: gB, schil: { hoogte: 12.2, helling: 0.85 } },
], { bron: 'docs/panden/westerkade-1.md', append: true });
