// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// 1e Drift Gedempte Zuiderdiep, plak 1 (docs/panden/1e-drift-ged-zuiderdiep-1.md):
//  · Gedempte Zuiderdiep 24 (BAG 0014100010916241, voormalig kantoor Nieuwsblad van het Noorden, 1903, Art Nouveau):
//    westgevel (aan de 1e Drift) en noordgevel (aan de Gedempte Zuiderdiep) met boogramen, keramisch fries en opschrift;
//  · Gedempte Zuiderdiep 26 (BAG 0014100010951612): noordgevel (gele pui, nu Taranté081), schuine hoektravee met balkon
//    en topgevel, en de lange oostmuur (gepleisterde/geverfde baksteen) langs de 1e Drift;
//  · 1e Drift Ged. Zuiderdiep 3 (BAG 0014100010960312): rode baksteen, twee verdiepingen, grote boogdeur, 1910;
//  · Herestraat 88 (BAG 0014100010906557): herenhuis (RCE 18501), oranjerode baksteen met witte omlijstingen.
// Niet gebakken: 1e Drift 11-17 (BAG 0014100010960218, woningen 1995; geen foto).
// Bakken: node scripts/bake/1e-drift-ged-zuiderdiep-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden),
// y omhoog, z naar buiten. Kleuren = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Gat met halfronde (of lagere) boog: x midden, y0 onderkant, w breed, ySpring = aanzet van de boog, rise = pijl. */
const archHole = (x, y0, w, ySpring, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, ySpring, w, { rise }).reverse().map(([a, b]) => [a, b])];
/** Saddeldak: voorvlak vanaf de dakrand (y0) naar de nok (y1) op diepte `ridge`, achterkant tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.4 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add(
    [[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
/** Rechthoekig venster met stenen onderdorpel en bovendorpel (strek). */
function stoneRim(x, y0, y1, w, band, z1, col, { sill = true, lintel = true } = {}) {
  if (lintel) k.block(x - w / 2 - band, y1, 0, x + w / 2 + band, y1 + band, z1, col);
  if (sill) k.block(x - w / 2 - band, y0 - band * 0.8, 0, x + w / 2 + band, y0, z1 + 0.05, col);
}

// ── kleuren (hex = kleur overdag) ──
const N = { brick: '7e3527', brickHi: '8e3e2e', stone: '77746d', stoneDk: '55534e', frame: '73805a', frameDk: '4d5a3d', glass: '25303a', gold: 'b87a14', green: '24443a', wine: '441621', door: '34200f', iron: '1a1a1a', roof: '2a2c32', mortar: '9a8c70' };

// ───────────────────────── Gedempte Zuiderdiep 24: Nieuwsblad van het Noorden ─────────────────────────
// Peilen: plint (graniet, souterrain) 0–1,25 m; boogramen 1,75–5,1 m; keramisch fries 5,55–7,05 m (goud met groen);
// verdiepingen 7,75–10,35, 11,0–13,55, 14,2–15,5; kroonlijst 15,6–16,2. Maten uit Commons 7721268 (2008) en
// Mapillary 486840079186726 e.a. (2020): geschat (± 0,3 m).
const AX = [1.55, 4.63, 7.71, 10.79, 13.87, 16.95]; // zes assen op 18,5 m, vanaf het linkereinde
function nieuwsblad(knoop, g, { ingang = null, tekst, fence = true }) {
  k.node(knoop);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const PL = 1.25, GW = 1.9, G0 = 1.75, GS = 4.15, RISE = 0.95, FR0 = 5.55, FR1 = 7.05, EAVE = 15.6;
  const floors = [[7.75, 10.35], [11.0, 13.55], [14.2, 15.5]];
  const WW = 1.5;
  const holes = [];
  AX.forEach((a, i) => { if (i !== ingang) holes.push(archHole(s(a), G0, GW, GS, RISE)); });
  if (ingang != null) holes.push(archHole(s(AX[ingang]), 0.2, 1.7, 3.6, 0.85));
  for (const a of AX) for (const [y0, y1] of floors) holes.push(rect(s(a) - WW / 2, y0, s(a) + WW / 2, y1));
  // muur: baksteen van plint tot kroonlijst (plint zelf is steen)
  k.mat('baksteen').slab(rect(L, ingang != null ? 0 : PL, R, EAVE), 0, WALL, N.brick, { holes });
  const gap = ingang != null ? [s(AX[ingang]) - 1.05, s(AX[ingang]) + 1.05] : null;
  const plint = (a, b) => { k.mat('natuursteen').block(a, 0, 0, b, PL, WALL + 0.1, N.stoneDk); k.block(a, PL, 0, b, PL + 0.14, WALL + 0.14, N.stone); };
  if (gap) { plint(L - 0.03, gap[0]); plint(gap[1], R + 0.03); } else plint(L - 0.03, R + 0.03); // plint + lijst
  // souterrainroosters op de assen
  for (const [i, a] of AX.entries()) if (i !== ingang) k.mat('schrijnwerk').block(s(a) - 0.5, 0.25, WALL + 0.08, s(a) + 0.5, 0.95, WALL + 0.13, N.iron);
  // boogramen: kozijn, glas, stenen boog met sluitsteen, onderdorpel
  for (const [i, a] of AX.entries()) {
    if (i === ingang) continue;
    k.pane(s(a), G0, GS, GW, { z: WALL - 0.16, colour: N.frame, glass: N.glass, cols: 2, rows: 1, transom: 3.2, top: { cols: 4, rows: 2 }, arched: RISE, frame: 0.07 });
    k.mat('natuursteen').arch(s(a), GS, GW + 0.12, RISE + 0.03, 0.3, 0, WALL + 0.1, N.stone);
    k.block(s(a) - 0.17, GS + RISE + 0.06, 0, s(a) + 0.17, GS + RISE + 0.42, WALL + 0.14, N.stoneDk); // sluitsteen
    k.block(s(a) - GW / 2 - 0.15, G0 - 0.14, 0, s(a) + GW / 2 + 0.15, G0, WALL + 0.12, N.stone);
  }
  if (ingang != null) { // portaal met houten deur en stenen trap (Commons 7721268: boogportaal, ± 6 treden)
    const a = s(AX[ingang]);
    k.pane(a, 0.2, 3.6, 1.7, { z: WALL - 0.3, colour: N.door, glass: '1a1008', cols: 2, rows: 1, transom: 2.55, top: { cols: 4, rows: 1 }, arched: 0.85, frame: 0.1, panel: 1.0, panelColour: N.door });
    k.mat('natuursteen').arch(a, 3.6, 1.95, 0.9, 0.42, 0, WALL + 0.14, N.stone);
    k.block(a - 0.2, 3.6 + 0.92, 0, a + 0.2, 3.6 + 1.5, WALL + 0.18, N.stoneDk);
    for (const sg of [-1, 1]) k.turned(a + sg * 1.28, 0, WALL + 0.12, [[0, 0.2], [0.3, 0.17], [3.2, 0.17], [3.4, 0.22]], N.stoneDk);
    for (let i = 0; i < 6; i++) k.block(a - 1.2, 0, WALL, a + 1.2, 1.25 - 0.2 * i, WALL + 1.5 - 0.25 * i, N.stone);
  }
  // fries: groen onderstuk, gouden bovenstuk met opschrift, stenen lijsten
  k.mat('pleister');
  k.block(L, FR0, 0, R, FR0 + 0.4, WALL + 0.07, N.green);
  k.block(L, FR0 + 0.4, 0, R, FR1, WALL + 0.05, N.gold);
  k.mat('natuursteen').block(L - 0.03, FR0 - 0.08, 0, R + 0.03, FR0 + 0.02, WALL + 0.14, N.stone);
  k.block(L - 0.03, FR1, 0, R + 0.03, FR1 + 0.1, WALL + 0.14, N.stone);
  for (const a of AX) { // groene sierplaquettes tussen de assen
    k.mat('pleister');
    k.block(s(a) - 0.18, FR0 + 0.05, 0, s(a) + 0.18, FR0 + 0.75, WALL + 0.1, '40755a');
    k.block(s(a) - 0.07, FR0 + 0.75, 0, s(a) + 0.07, FR0 + 1.2, WALL + 0.1, '40755a');
  }
  k.mat('schrijnwerk');
  for (const t of tekst) letters(k, t.text, s(t.x), FR0 + 0.4 + (FR1 - FR0 - 0.4) / 2, WALL + 0.06, t.w, 0.72, { font: 'abril', colour: N.wine, depth: 0.03 });
  // verdiepingen: vensters met stenen dorpel en lat
  for (const a of AX) for (const [y0, y1] of floors) {
    k.pane(s(a), y0, y1, WW, { z: WALL - 0.12, colour: N.frame, glass: N.glass, cols: 2, rows: 1, transom: y1 - 0.55, top: { cols: 4, rows: 1 }, frame: 0.07 });
    k.mat('natuursteen'); stoneRim(s(a), y0, y1, WW, 0.12, WALL + 0.08, N.stone);
  }
  // metselbanden (natuursteen) op de verdiepingsvloeren en kroonlijst
  k.mat('natuursteen');
  for (const y of [7.55, 10.8, 14.0]) k.block(L - 0.03, y, 0, R + 0.03, y + 0.18, WALL + 0.07, N.stone);
  k.ledge(L - 0.12, R + 0.12, EAVE, prof([[0.06, 0.1], [0.2, 0.16], [0.38, 0.22], [0.5, 0.12]]), N.stone, { ends: true });
  for (const sg of [-1, 1]) k.block(sg < 0 ? L - 0.03 : R - 0.55, PL, 0, sg < 0 ? L + 0.55 : R + 0.03, EAVE, WALL + 0.06, N.stoneDk); // hoekpilaster
  // ijzeren hek met stenen penanten voor het souterrain
  if (fence) {
    k.mat('ijzer');
    const z = WALL + 1.2, hek = (a, b) => { for (let x = a; x < b; x += 0.3) k.rod([x, 0, z], [x, 1.15, z], 0.014, N.iron, { n: 4, caps: false }); k.block(a, 1.1, z - 0.02, b, 1.17, z + 0.02, N.iron); };
    const stops = [L + 0.1, ...(ingang != null ? [s(AX[ingang]) - 1.5, s(AX[ingang]) + 1.5] : []), R - 0.1].sort((p, q) => p - q);
    if (ingang != null) { hek(stops[0], stops[1]); hek(stops[2], stops[3]); } else hek(stops[0], stops[1]);
    k.mat('natuursteen');
    for (let x = L + 0.1; x < R; x += 3.08) k.block(x - 0.13, 0, z - 0.13, x + 0.13, 1.3, z + 0.13, N.stoneDk);
  }
  // dak: leien, nok 18 m op 4 m achter de gevel
  saddle(L - 0.12, R + 0.12, EAVE + 0.5, 18.3, 5, 9, N.roof, { uit: 0.3 });
  return { knoop, gevel: g };
}
const g24w = gevel('0014100010916241', [202.8, 485], [196.5, 467.6]);
const g24n = gevel('0014100010916241', [196.5, 467.6], [213.7, 460.9]);
const d24w = nieuwsblad('z24-west', g24w, { ingang: 2, tekst: [{ x: 4.2, w: 6.8, text: 'NIEUWSBLAD' }, { x: 12.2, w: 7.6, text: 'VAN HET NOORDEN' }] });
const d24n = nieuwsblad('z24-noord', g24n, { ingang: null, tekst: [{ x: 9.25, w: 15.5, text: 'NIEUWSBLAD VAN HET NOORDEN' }] });

// ───────────────────────── Gedempte Zuiderdiep 26 ─────────────────────────
const P = { gold: '7d6a24', goldDk: '5a4a14', taupe: '5a504c', brickB: '5e3a2a', pink: '7b5a5a', hood: '8a7a30', board: '1e1812', cream: 'e9dfc2' };
const g26n = gevel('0014100010951612', [182.3, 473], [187.9, 470.4]);
{
  k.node('z26-noord');
  const W = g26n.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AXn = [1.0, 2.95, 4.9], FL = [[4.5, 6.85], [7.7, 10.0], [10.8, 12.85]], WWn = 1.3;
  const holes = [];
  for (const a of AXn) for (const [y0, y1] of FL) holes.push(rect(s(a) - WWn / 2, y0, s(a) + WWn / 2, y1));
  k.mat('baksteen').slab(rect(L, 3.75, R, 13.2), 0, WALL, P.brickB, { holes });
  // begane grond: grijze plint, gele penanten, taupe vlakken, etalage, glazen deur, boogdeur met tegelwaaier
  k.mat('natuursteen').block(L, 0, 0, R, 0.55, WALL + 0.1, N.stoneDk);
  k.mat('pleister').block(L, 0.55, 0, R, 3.75, WALL, P.taupe);
  for (const x of [0.1, 2.85, 5.0]) k.block(s(x) - 0.17, 0.55, 0, s(x) + 0.17, 3.2, WALL + 0.1, P.gold);
  k.pane(s(1.25), 0.7, 3.0, 1.9, { z: WALL - 0.04, colour: P.goldDk, glass: '2a343a', cols: 2, rows: 1, transom: 2.5, top: { cols: 2 }, frame: 0.06 });
  k.pane(s(3.75), 0.7, 3.0, 1.5, { z: WALL - 0.04, colour: P.goldDk, glass: '2a343a', cols: 1, rows: 1, transom: 2.5, top: { cols: 1 }, frame: 0.06 });
  k.pane(s(5.45), 0.35, 3.0, 1.0, { z: WALL - 0.04, colour: '2a1810', glass: '1c1612', cols: 1, rows: 1, panel: 1.2, panelColour: '3a2012', frame: 0.08, arched: 0.35, top: null });
  k.mat('pleister').arch(s(5.45), 3.0, 1.2, 0.4, 0.12, 0, WALL + 0.06, P.gold);
  k.block(s(5.45) - 0.5, 3.12, 0, s(5.45) + 0.5, 3.4, WALL + 0.04, '8a3a1a'); // tegelwaaier
  // fascia met opschrift (OSM: Taranté081; bordvorm van de oude foto, kleur/lettertype geschat)
  k.mat('pleister').block(L, 3.2, 0, R, 3.75, WALL + 0.1, P.gold);
  merkBord(k, 'Taranté081', { x: s(2.8), y: 3.23, z: WALL + 0.1, w: 3.9, h: 0.46, tekst: 'Taranté081', bord: true, bg: P.board, fg: P.cream, font: 'playfair', frac: 0.62, bordDiepte: 0.04 });
  // vensters met gele omlijsting en gemetselde booglijsten
  for (const a of AXn) for (const [y0, y1] of FL) {
    k.pane(s(a), y0, y1, WWn, { z: WALL - 0.1, colour: P.hood, glass: '3a4650', cols: 2, rows: 1, transom: y1 - 0.6, top: { cols: 2 }, frame: 0.07 });
    k.mat('pleister');
    k.block(s(a) - WWn / 2 - 0.1, y0 - 0.1, 0, s(a) + WWn / 2 + 0.1, y0, WALL + 0.06, P.hood);
    k.block(s(a) - WWn / 2 - 0.1, y0, 0, s(a) - WWn / 2, y1, WALL + 0.05, P.hood);
    k.block(s(a) + WWn / 2, y0, 0, s(a) + WWn / 2 + 0.1, y1, WALL + 0.05, P.hood);
    k.mat('baksteen').arch(s(a), y1, WWn + 0.2, 0.25, 0.2, 0, WALL + 0.06, '7a4a30');
    k.block(s(a) - 0.1, y1 + 0.3, 0, s(a) + 0.1, y1 + 0.5, WALL + 0.1, '8a8470');
  }
  k.mat('pleister').block(L - 0.05, 3.7, 0, R + 0.05, 3.8, WALL + 0.12, P.gold);
  k.ledge(L - 0.12, R + 0.12, 13.2, prof([[0.08, 0.14], [0.22, 0.22], [0.4, 0.3], [0.48, 0.2]]), P.gold, { ends: true });
  saddle(L - 0.12, R + 0.12, 14.1, 16.3, 3, 7, N.roof, { uit: 0.4 });
}
const g26t = gevel('0014100010951612', [187.9, 470.4], [189.9, 471.3]);
{
  k.node('z26-hoek');
  const W = g26t.breedte, L = -W / 2, R = W / 2;
  const WWt = 0.95, FL = [[5.0, 7.3], [8.1, 10.3], [11.1, 13.0]];
  const holes = [archHole(0, 0.9, 1.3, 3.0, 0.45), ...FL.map(([y0, y1]) => rect(-WWt / 2, y0, WWt / 2, y1))];
  k.mat('baksteen').slab(rect(L, 0.5, R, 13.4), 0, WALL, P.brickB, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.1, N.stone);
  k.pane(0, 0.9, 3.0, 1.3, { z: WALL - 0.08, colour: P.hood, glass: '3a4650', cols: 2, rows: 1, transom: 2.3, top: { cols: 2 }, arched: 0.45, frame: 0.06 });
  k.mat('pleister').arch(0, 3.0, 1.5, 0.48, 0.14, 0, WALL + 0.06, P.hood);
  k.block(-0.55, 3.55, 0, 0.55, 4.2, WALL + 0.03, '8a4a22'); // tegelveld (oranje/bruin mosaïek)
  for (const [y0, y1] of FL) {
    k.pane(0, y0, y1, WWt, { z: WALL - 0.1, colour: P.hood, glass: '3a4650', cols: 2, rows: 1, transom: y1 - 0.6, top: { cols: 2 }, frame: 0.06 });
    k.mat('baksteen').arch(0, y1, WWt + 0.2, 0.22, 0.18, 0, WALL + 0.06, '7a4a30');
  }
  // balkon met gouden balusters op de eerste verdieping
  k.mat('pleister').block(-0.95, 4.35, 0, 0.95, 4.5, WALL + 0.55, P.gold);
  for (let x = -0.8; x <= 0.81; x += 0.2) k.turned(x, 4.5, WALL + 0.5, [[0, 0.05], [0.1, 0.045], [0.6, 0.045], [0.7, 0.05]], P.gold);
  k.block(-0.95, 5.18, WALL + 0.45, 0.95, 5.25, WALL + 0.55, P.gold);
  k.ledge(L - 0.1, R + 0.1, 13.4, prof([[0.08, 0.14], [0.22, 0.22], [0.4, 0.3]]), P.gold, { ends: true });
  // puntgevel boven de hoektravee (Commons 56829693): bakstenen topgevel met raam en sierveld
  k.mat('baksteen').slab([[L, 14.1], [R, 14.1], [0, 17.8]], WALL, WALL + 0.2, P.brickB);
  k.pane(0, 14.6, 16.4, 0.8, { z: WALL + 0.12, colour: P.hood, glass: '3a4650', cols: 2, rows: 1, transom: 15.9, top: { cols: 2 }, frame: 0.06 });
  k.mat('natuursteen').rod([L, 14.1, WALL + 0.24], [0, 17.85, WALL + 0.24], 0.05, N.stone);
  k.rod([R, 14.1, WALL + 0.24], [0, 17.85, WALL + 0.24], 0.05, N.stone);
}
const g26e = gevel('0014100010951612', [189.9, 471.3], [194.3, 482.7]);
{
  k.node('z26-oost');
  const W = g26e.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  // viewer ziet de oostmuur vanaf de 1e Drift: links = zuid. Assen vanaf het zuideinde; gepleisterd/geverfd roze-grijs
  const AXe = [1.3, 3.5, 5.8, 8.1, 10.4], FL = [[4.5, 6.8], [7.6, 9.9], [10.7, 12.8]];
  const blind = { '1:2': 1, '1:3': 1, '2:2': 1, '2:3': 1, '0:2': 0, '0:3': 0 }; // rij:as → blinde nis (foto: twee hoge blinde bogen links van het midden)
  const holes = [];
  AXe.forEach((a, i) => FL.forEach(([y0, y1], r) => { if (!blind[`${r}:${i}`]) holes.push(rect(s(a) - 0.5, y0, s(a) + 0.5, y1)); }));
  AXe.forEach((a, i) => { if (i === 0 || i === 4) holes.push(archHole(s(a), 0.7, 0.95, 2.4, 0.4)); });
  holes.push(archHole(s(6.9), 0.7, 1.4, 2.5, 0.6)); // grote boogramen onderin
  k.mat('pleister').slab(rect(L, 0.5, R, 13.2), 0, WALL, P.pink, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.06, N.stoneDk);
  AXe.forEach((a, i) => {
    FL.forEach(([y0, y1], r) => {
      const isBlind = blind[`${r}:${i}`];
      if (isBlind) { k.mat('pleister'); k.block(s(a) - 0.5, y0, WALL, s(a) + 0.5, y1, WALL + 0.02, '8a6868'); }
      else k.pane(s(a), y0, y1, 1.0, { z: WALL - 0.1, colour: P.hood, glass: '3a4650', cols: 2, rows: 1, transom: y1 - 0.55, top: { cols: 2 }, frame: 0.06 });
      k.mat('pleister').arch(s(a), y1, 1.2, 0.3, 0.14, 0, WALL + 0.05, P.hood);
    });
    if (i === 0 || i === 4) k.pane(s(a), 0.7, 2.4, 0.95, { z: WALL - 0.08, colour: P.hood, glass: '3a4650', cols: 1, rows: 1, arched: 0.4, frame: 0.06 });
  });
  k.pane(s(6.9), 0.7, 2.5, 1.4, { z: WALL - 0.08, colour: P.hood, glass: '3a4650', cols: 2, rows: 1, arched: 0.6, frame: 0.06 });
  k.mat('pleister').ledge(L - 0.1, R + 0.1, 13.2, prof([[0.08, 0.12], [0.2, 0.2], [0.34, 0.26]]), P.hood, { ends: true });
  saddle(L - 0.1, R + 0.1, 14.0, 15.8, 2.5, 6, N.roof, { uit: 0.3 });
}

// ───────────────────────── 1e Drift 3: rode baksteen, twee lagen, boogdeur (Commons 56829632, 2017) ─────────────────────────
// Foto-maten: 103 px/m op de BAG-breedte (7,8 m); maaiveld py 745.
const g3 = gevel('0014100010960312', [194.8, 483.9], [197.5, 491.2]);
{
  k.node('d3-oost');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C3 = { brick: '8c4c35', plint: '28241f', frame: '8a8a50', frameDk: '56563a', door: '9fa064', stone: '6d6a5e', hood: '8e5a42', sandst: '77735f' };
  const scale = W / 7.8;
  const m = (v) => v * scale;
  const holes = [
    rect(s(m(1.0)), 0.15, s(m(1.9)), 2.1), // voordeur nr. 3
    archHole(s(m(3.9)), 0.1, m(2.4), 2.45, 0.2), // grote boogdeur
    rect(s(m(5.7)), 0.95, s(m(6.65)), 2.1), // venster rechts
    archHole(s(m(1.475)), 3.6, m(1.25), 4.85, 0.3), archHole(s(m(3.875)), 3.2, m(1.35), 4.85, 0.3), archHole(s(m(6.3)), 3.6, m(1.3), 4.85, 0.3),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, 5.9), 0, WALL, C3.brick, { holes });
  // plint van donkere klinkers in drie vakken, met rollaag
  k.mat('baksteen');
  for (const [a, b] of [[0.0, 1.0], [2.0, 2.6], [5.1, 7.8]]) { k.block(s(m(a)), 0, 0, s(m(b)), 0.55, WALL + 0.04, C3.plint); k.block(s(m(a)) - 0.02, 0.55, 0, s(m(b)) + 0.02, 0.62, WALL + 0.07, '7a4a38'); }
  // deur nr. 3
  k.pane(s(m(1.45)), 0.15, 2.1, m(0.9), { z: WALL - 0.08, colour: C3.frameDk, glass: '2a3036', cols: 1, rows: 1, panel: 1.35, panelColour: C3.door, transom: 1.55, top: { cols: 2 }, frame: 0.07 });
  // boogdeur: vier gele panelen met roedenvelden, keper boog in lichte steen
  k.pane(s(m(3.9)), 0.1, 2.45, m(2.4), { z: WALL - 0.08, colour: C3.frameDk, glass: '2a3036', cols: 4, rows: 1, panel: 1.15, panelColour: C3.door, transom: 1.45, top: { cols: 4, rows: 1 }, arched: 0.2, frame: 0.07 });
  k.mat('natuursteen').arch(s(m(3.9)), 2.45, m(2.6), 0.22, 0.2, 0, WALL + 0.07, C3.hood);
  // raam rechts en blinde boogvelden boven de ingangen (herringbone als lichte vlakken)
  k.pane(s(m(6.2)), 0.95, 2.1, m(0.95), { z: WALL - 0.1, colour: C3.frame, glass: '3a4650', cols: 2, rows: 2, frame: 0.06 });
  for (const c of [1.45, 6.2]) {
    k.mat('baksteen').arch(s(m(c)), 2.35, m(1.2), 0.3, 0.12, 0, WALL + 0.05, C3.hood);
    k.mat('natuursteen').block(s(m(c - 0.65)), 2.15, 0, s(m(c + 0.65)), 2.3, WALL + 0.08, C3.sandst);
  }
  // verdieping: drie vensters (links, midden, rechts) met kruiskozijn, stenen boogjes
  for (const [a, b, y0, y1] of [[0.85, 2.1, 3.6, 5.15], [3.2, 4.55, 3.2, 5.15], [5.65, 6.95, 3.6, 5.15]]) {
    k.pane(s(m((a + b) / 2)), y0, y1 - 0.3, m(b - a), { z: WALL - 0.12, colour: C3.frame, glass: '3a4650', cols: 2, rows: 1, transom: y1 - 0.95, top: { cols: 4 }, arched: 0.3, frame: 0.07 });
    k.mat('baksteen').arch(s(m((a + b) / 2)), y1 - 0.3, m(b - a) + 0.2, 0.33, 0.16, 0, WALL + 0.06, C3.hood);
  }
  // pilasters en kuif met kapjes, geprofileerde rand
  k.mat('baksteen');
  for (const [a, b] of [[0, 0.5], [2.5, 2.8], [4.9, 5.2], [7.3, 7.8]]) k.block(s(m(a)), 0.6, 0, s(m(b)), 6.4, WALL + 0.07, '70382a');
  for (const [a, b] of [[0, 0.5], [7.3, 7.8]]) k.mat('natuursteen').turned(s(m((a + b) / 2)), 6.4, WALL + 0.0, [[0, 0.28], [0.18, 0.24], [0.3, 0.12], [0.4, 0.05]], '4f5242');
  k.mat('natuursteen').block(L, 5.9, 0, R, 6.2, WALL + 0.14, '5b5e4a'); // geprofileerde rand
  k.ledge(L, R, 5.35, prof([[0.07, 0.07]]), '5b5e4a', { ends: true });
  for (let x = 0.45; x < 7.5; x += 0.8) k.block(s(m(x)), 5.35, 0, s(m(x)) + 0.1, 5.88, WALL + 0.11, '5b5e4a'); // klossen
  k.mat('dak').block(L, 5.9, -3.0, R, 6.2, 0, '2a2d30'); // plat dak achter de rand
}

// ───────────────────────── Herestraat 88 (RCE 18501) ─────────────────────────
const g88 = gevel('0014100010906557', [163.9, 503.8], [165.4, 511.1]);
{
  k.node('h88-west');
  const W = g88.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C8 = { brick: '81402e', white: 'b5b0a2', frame: 'cfcab8', glass: '2a343c', awn: '8a1a1c', dark: '24201e' };
  const AX8 = [1.95, 5.5], WW8 = 1.35, FL = [[3.9, 6.4], [7.2, 9.3]];
  const holes = [];
  for (const a of AX8) for (const [y0, y1] of FL) holes.push(rect(s(a) - WW8 / 2, y0, s(a) + WW8 / 2, y1));
  k.mat('baksteen').slab(rect(L, 3.4, R, 9.9), 0, WALL, C8.brick, { holes });
  // begane grond: donkere pui met grote etalage en deur (foto: schaduwrijk, grijs-zwart)
  k.mat('pleister').block(L, 0, 0, R, 3.4, WALL, C8.dark);
  k.pane(s(2.4), 0.5, 3.0, 3.6, { z: WALL + 0.02, colour: '15110f', glass: '2a343c', cols: 3, rows: 1, transom: 2.5, top: { cols: 3 }, frame: 0.07 });
  k.pane(s(5.4), 0.1, 3.0, 1.3, { z: WALL + 0.02, colour: '15110f', glass: '2a343c', cols: 1, rows: 1, panel: 1.0, panelColour: '15110f', transom: 2.5, top: { cols: 1 }, frame: 0.07 });
  k.mat('pleister').block(L - 0.03, 3.3, 0, R + 0.03, 3.6, WALL + 0.12, C8.white);
  for (const a of AX8) for (const [y0, y1] of FL) {
    k.pane(s(a), y0, y1, WW8, { z: WALL - 0.1, colour: C8.frame, glass: C8.glass, cols: 2, rows: 3, frame: 0.07 });
    k.mat('pleister');
    k.block(s(a) - WW8 / 2 - 0.16, y0 - 0.14, 0, s(a) + WW8 / 2 + 0.16, y0, WALL + 0.1, C8.white);
    k.block(s(a) - WW8 / 2 - 0.16, y0, 0, s(a) - WW8 / 2, y1 + 0.2, WALL + 0.06, C8.white);
    k.block(s(a) + WW8 / 2, y0, 0, s(a) + WW8 / 2 + 0.16, y1 + 0.2, WALL + 0.06, C8.white);
    k.block(s(a) - WW8 / 2 - 0.16, y1, 0, s(a) + WW8 / 2 + 0.16, y1 + 0.22, WALL + 0.1, C8.white);
  }
  // rode kapjes boven de ramen eerste verdieping (zonneschermkassen met rood-wit gestreepte luiken)
  for (const a of AX8) { k.mat('schrijnwerk').block(s(a) - WW8 / 2 - 0.2, 6.4, 0, s(a) + WW8 / 2 + 0.2, 6.95, WALL + 0.14, C8.awn); }
  k.mat('pleister').ledge(L - 0.1, R + 0.1, 9.9, prof([[0.08, 0.1], [0.2, 0.15], [0.32, 0.12]]), C8.white, { ends: true });
  saddle(L - 0.1, R + 0.1, 10.4, 12.2, 3.5, 7, N.roof, { uit: 0.3 });
}

const delen = [
  { knoop: 'z24-west', bag: '0014100010916241', gevel: g24w },
  { knoop: 'z24-noord', bag: '0014100010916241', gevel: g24n },
  { knoop: 'z26-noord', bag: '0014100010951612', gevel: g26n },
  { knoop: 'z26-hoek', bag: '0014100010951612', gevel: g26t },
  { knoop: 'z26-oost', bag: '0014100010951612', gevel: g26e },
  { knoop: 'd3-oost', bag: '0014100010960312', gevel: g3 },
  { knoop: 'h88-west', bag: '0014100010906557', gevel: g88 },
];
save('1e-drift-ged-zuiderdiep-1', k, delen, { bron: 'docs/panden/1e-drift-ged-zuiderdiep-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
