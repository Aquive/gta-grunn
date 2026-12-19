// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 7 (voetgangersdeel, oostwand ten noorden van de Gelkingestraat-gangen).
// Oostwand van noord naar zuid: 40a (lage winkelgevel: natuurstenen bovenband in blokverband met smeedijzeren
// ankers en staven, granieten pui met een brede glazen winkelpui, kroonlijst en pannendak met twee glazen
// dakkapellen) en 42 (gemeentelijk monument, eclectische lijstgevel: wit geschilderd met schijnvoegen, drie assen,
// pilasters met consoles, hoge vensters op de eerste en lage op de tweede verdieping, kroonlijst met modillons en
// tandlijst), met een strook in het BAG-gat 40a|42.
// Niet gebakken (geen bruikbare foto): BAG 0014100010941748 (Herestraat-gevel tussen 42 en 46; Entensgang 2-11,
// Gelkingestraat 27: na 2017 nieuw gebouwd), 51 en 53 (westwand). Zie docs/panden/herestraat-7.md.
// Opschriften: echte namen in huisstijl (KPN met beeldmerk, Stradivarius), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-7.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordhoek).
// Maten: camerapose per foto met de solver (scratchpad/herestraat-7/solve2.mjs), hoogtes via de horizon (oog op
// ~1,5 m) en de BAG-breedte; ± 0,3 m.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, bloem } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Smal BAG-gat (< 0,4 m): richting van de buurgevel, breedte = het gat langs de gevel, anker in het midden. */
const gapStrip = (a, b, ref) => {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, off = 0.12;
  const breedte = +Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1]).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass: '22282b', cols, frame: 0.06, ...(transom != null ? { transom, top: { cols } } : {}) });

// ── Herestraat 40a (BAG 0014100010937335, BAG-bouwjaar 1850; gevel naoorlogs vernieuwd): granieten pui (donker
//    grijsbruin, grote platen met een getrapte bovenrand), daarboven een band van lichte zandsteen in blokverband met
//    smeedijzeren muurankers en drie horizontale staven, een gele profiellijst als goot en een pannendak met twee
//    glazen dakkapellen (dakramen met schuine glazen wangen). Brede winkelpui met aluminium vouwdeuren onder een
//    donkere lateibalk, een witte lichtbak erboven met het groene KPN-beeldmerk en 'kpn'. Commons 2023 (twee foto's van de
//    pui) en 2017 (dezelfde pui, ander bord) en de rand van de foto van 42 (2017, dak en dakkapel): gezien; hoogtes
//    via de horizon (± 0,3 m). De buurgevel 40 (noord) heeft dezelfde steen, maar hoge vensters: dat is een ander pand. ──
const g40a = gevel('0014100010937335', [75.5, 281.3], [78.4, 287.5]);
{
  k.node('h40a-voor');
  const W = g40a.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { granite: '57514b', graniteD: '48433e', stone: 'b8ab92', stoneD: 'a89b82', cornice: 'c7b27a', frame: '8e9296', lintel: '2f3133', iron: '2a2b2c', sign: 'e9eaea', text: '2b2f33' };
  // maten: opening s 0,5–6,05, 0–3,1 m (horizon op 1,5 m); graniet tot 5,0 (rechts van s 4,2 tot 5,6, getrapt; ronde 2),
  // zandsteen tot 6,5, gootlijst 6,5–6,85; nok ~8,8 (BAG 8,16; rand van de foto van 42)
  const OP0 = s(0.5), OP1 = s(6.05), OPH = 3.1, GT = 5.0, GT2 = 5.6, ST = 6.5, CT = 6.85, NOK = 8.8;
  // zandsteen boven het graniet
  k.mat('natuursteen').slab(rect(L, GT, R, ST), 0, WALL, C.stone);
  // voegen (horizontaal elke 0,5 m, halfsteens verspringende stootvoegen)
  for (let y = GT + 0.5, i = 0; y < ST - 0.1; y += 0.5, i++) k.block(L, y - 0.012, WALL - 0.004, R, y + 0.012, WALL + 0.003, C.stoneD);
  // gootlijst (gele profiellijst) en dak met twee glazen dakkapellen
  k.ledge(L, R, ST, prof([[0.05, 0.08], [0.16, 0.12], [0.24, 0.15]]), C.cornice, { ends: true });
  roofBack(L, R, CT, NOK, 3.6, '3f4246', { uit: 0.1 });
  for (const x of [s(1.9), s(4.6)]) {
    // dakraam: glazen voorvlak schuin, glazen wangen, aluminium rand
    const w = 1.5, y0 = CT + 0.35, y1 = CT + 1.75, z0 = WALL - 0.2, z1 = WALL - 1.0;
    k.mat('glas').add([[x - w / 2, y0, z0], [x + w / 2, y0, z0], [x + w / 2, y1, z1], [x - w / 2, y1, z1]], [[0, 1, 2, 3]], '4a5a66');
    for (const [xa, sg] of [[x - w / 2, -1], [x + w / 2, 1]]) k.add([[xa, y0, z0], [xa, y1, z1], [xa, y0 + 0.6, z1 - 0.6]], [sg < 0 ? [0, 2, 1] : [0, 1, 2]], '55646e');
    k.mat('ijzer');
    k.block(x - w / 2 - 0.04, y0 - 0.05, z0 - 0.02, x + w / 2 + 0.04, y0 + 0.05, z0 + 0.04, C.frame);
  }
  // granieten pui: getrapte bovenrand (links lager), pijlers, borstwering boven de opening
  k.mat('steenplaat');
  k.block(L, OPH + 0.35, 0, s(4.2), GT, WALL + 0.06, C.granite);
  k.block(s(4.2), OPH + 0.35, 0, R, GT2, WALL + 0.06, C.granite);
  k.mat('natuursteen').slab(rect(s(4.2), GT, R, GT2), WALL, WALL + 0.02, C.stone, { sides: false });
  k.mat('steenplaat');
  k.block(L, 0, 0, OP0, OPH + 0.35, WALL + 0.08, C.granite);
  k.block(OP1, 0, 0, R, OPH + 0.35, WALL + 0.08, C.granite);
  for (const y of [1.2, 2.4, 3.9, 4.6]) k.block(L, y, WALL + 0.06, R, y + 0.012, WALL + 0.085, C.graniteD);
  // lateibalk met ventilatieroosters
  k.mat('schrijnwerk').block(OP0, OPH, 0, OP1, OPH + 0.35, WALL + 0.1, C.lintel);
  for (const x of [s(1.7), s(3.7)]) k.block(x - 0.35, OPH + 0.02, WALL + 0.1, x + 0.35, OPH + 0.3, WALL + 0.2, '3c3e40');
  // winkelpui: vaste ruit links, vier vouwdeuren, vaste ruit rechts (aluminium)
  shopGlass(OP0, s(1.6), 0.03, OPH, C.frame, { cols: 1 });
  shopGlass(s(1.6), s(4.3), 0.0, OPH, C.frame, { cols: 4, transom: 2.75 });
  shopGlass(s(4.3), OP1, 0.03, OPH, C.frame, { cols: 1 });
  // lichtbak boven de latei: wit met het groene KPN-beeldmerk (bloem, vereenvoudigd) en 'kpn' (Commons 2023)
  k.mat('schrijnwerk').block(s(2.2), 3.7, WALL + 0.06, s(4.6), 4.25, WALL + 0.16, C.sign);
  k.mat('neon');
  bloem(k, s(2.75), 3.975, WALL + 0.16, 0.2, '00a24a');
  merkBord(k, 'KPN', { x: s(3.75), y: 3.72, z: WALL + 0.16, w: 1.3, h: 0.5, tekst: 'kpn', bord: false, fg: '2b2b2b', font: 'varela', frac: 0.85, depth: 0.02 });
  // smeedijzeren ankers en drie horizontale staven op het zandsteen en het graniet
  k.mat('ijzer');
  for (const [x0, x1, y] of [[s(0.6), s(2.4), 4.45], [s(3.0), s(5.2), 5.0], [s(4.6), s(6.4), 5.35], [s(1.2), s(3.6), 5.75]]) k.block(x0, y - 0.025, WALL + 0.02, x1, y + 0.025, WALL + 0.07, C.iron);
  for (const x of [s(1.3), s(3.1)]) k.block(x - 0.03, 5.6, WALL, x + 0.03, 6.25, WALL + 0.05, C.iron);
}

// ── Strook in het BAG-gat 40a|42 (0,36 m): regenpijp, grijze plint en de witte hoekpilaster van 42. ──
const g42 = gevel('0014100010953355', [78.6, 287.8], [81.1, 293.5]);
const gS = gapStrip([78.4, 287.5], [78.6, 287.8], g42);
{
  k.node('h42-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('steenplaat').block(L - 0.02, 0, 0, R + 0.02, 4.3, WALL + 0.06, '6f7275');
  k.mat('pleister').block(L - 0.02, 4.3, 0, R + 0.02, 10.9, WALL, 'e9e6da');
  k.mat('ijzer').block(-0.05, 0, WALL + 0.06, 0.05, 10.8, WALL + 0.16, '5d6164');
}

// ── Herestraat 42 (BAG 0014100010953355, gemeentelijk monument, Eclecticisme): wit geschilderde lijstgevel met
//    schijnvoegen, drie assen. Pilasters met voluutconsoles onder de lijst van de tweede verdieping; eerste verdieping
//    hoge vensters met een bovenlicht, tweede verdieping lage vensters; fries met kleine consoles, kroonlijst met
//    modillons en tandlijst. De rechteras is iets breder. Pui: grijze bekleding met etalage (2023; in 2017 dichtgezet;
//    Stradivarius). Commons 2017 (Hardscarf, schuin van het zuiden) en de rand van de foto's van 40a (2023):
//    bovengevel gezien, maten met de solver uit de schuine foto (± 0,3 m), pui geschat. ──
{
  k.node('h42-voor');
  const W = g42.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ece9dc', joint: 'd9d5c6', trim: 'f4f2ea', orn: 'e2ded0', frame: 'f3f1ea', glass: '2a3034', cornice: 'efede4', grey: '6f7275', greyD: '5e6164', black: '1c1d1f' };
  // maten (solver, horizon): pui tot 4,3; ramen 1e 4,45–8,25 (bovenlicht 7,1); consoles 8,25–9,3 onder de
  // dorpellijst 9,3; ramen 2e 9,35–10,45; fries 10,55–11,0; kroonlijst 11,0–11,75 (BAG 12,04 met dak)
  const PUI = 4.3, F1 = [4.45, 8.25], F2 = [9.35, 10.45], FR = [10.55, 11.0], CT = 11.75;
  const AX = [1.435, 3.575, 5.35].map(s), WW = [1.2, 1.2, 1.3], W2 = [1.05, 1.05, 1.2];
  const PIL = [[0.12, 0.42], [2.45, 2.75], [4.4, 4.7], [6.02, W]].map(([a, b]) => [s(a), s(b)]);
  const holes = AX.flatMap((x, i) => [rect(x - WW[i] / 2, F1[0], x + WW[i] / 2, F1[1]), rect(x - W2[i] / 2, F2[0], x + W2[i] / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, FR[0]), 0, WALL, C.wall, { holes });
  // schijnvoegen tussen de ramen (elke 0,3 m)
  for (let y = PUI + 0.3; y < FR[0] - 0.1; y += 0.3) {
    const inWin = (y > F1[0] && y < F1[1]) || (y > F2[0] && y < F2[1]);
    const segs = inWin ? AX.map((x, i) => (i === 0 ? [L, x - WW[0] / 2 - 0.1] : [AX[i - 1] + WW[i - 1] / 2 + 0.1, x - WW[i] / 2 - 0.1])).concat([[AX[2] + WW[2] / 2 + 0.1, R]]) : [[L, R]];
    for (const [a, b] of segs) if (b - a > 0.15) k.block(a, y, WALL - 0.004, b, y + 0.02, WALL + 0.004, C.joint);
  }
  // pilasters (ook over de 2e verdieping), voluutconsoles onder de dorpellijst, kleine consoles in het fries
  for (const [a, b] of PIL) {
    k.block(a, PUI + 0.2, 0, b, FR[0], WALL + 0.07, C.trim);
    const m = (a + b) / 2;
    if (b - a > 0.25) {
      k.block(m - 0.13, 8.25, WALL + 0.07, m + 0.13, 9.3, WALL + 0.2, C.orn);
      k.turned(m, 8.3, WALL + 0.2, [[0, 0.06], [0.25, 0.1], [0.55, 0.07], [0.9, 0.11]], C.trim, { n: 6 });
      k.block(m - 0.12, FR[0], WALL + 0.02, m + 0.12, FR[1], WALL + 0.16, C.orn);
    }
  }
  for (const [i, x] of AX.entries()) {
    k.pane(x, F1[0], F1[1], WW[i], { colour: C.frame, glass: C.glass, cols: 2, transom: 7.1, top: { cols: 2 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1], W2[i], { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('pleister');
    // omlijsting: profielrand en kap boven de eerste verdieping
    k.block(x - WW[i] / 2 - 0.1, F1[1], 0, x + WW[i] / 2 + 0.1, F1[1] + 0.18, WALL + 0.08, C.trim);
    k.block(x - WW[i] / 2 - 0.1, F1[0] - 0.12, 0, x + WW[i] / 2 + 0.1, F1[0], WALL + 0.09, C.trim);
    k.block(x - W2[i] / 2 - 0.08, F2[1], 0, x + W2[i] / 2 + 0.08, F2[1] + 0.1, WALL + 0.05, C.trim);
  }
  // dorpellijst 2e verdieping (op de consoles), band boven de pui
  k.mat('pleister');
  k.ledge(L, R, 9.3, prof([[0.06, 0.08], [0.16, 0.1], [0.22, 0.06]]), C.trim, { ends: true });
  k.block(L, PUI, 0, R, PUI + 0.2, WALL + 0.12, C.trim);
  // fries, tandlijst, modillons en kroonlijst
  k.block(L, FR[0], 0, R, FR[1], WALL + 0.02, C.wall);
  k.ledge(L, R, FR[1], prof([[0.08, 0.06], [0.14, 0.1]]), C.trim, { ends: true });
  for (let x = L + 0.1; x < R - 0.05; x += 0.16) k.block(x, FR[1] + 0.16, WALL + 0.12, x + 0.08, FR[1] + 0.26, WALL + 0.22, C.orn);
  // modillons (ronde 3: zwaarder, zoals op de foto)
  for (let x = L + 0.2; x < R - 0.1; x += 0.42) k.block(x - 0.08, FR[1] + 0.28, WALL + 0.12, x + 0.08, CT - 0.2, WALL + 0.62, C.orn);
  k.ledge(L - 0.2, R + 0.05, CT - 0.2, prof([[0.62, 0.06], [0.7, 0.09], [0.75, 0.05]]), C.cornice, { ends: true });
  roofBack(L, R, CT - 0.05, CT + 1.3, 3.5, '45484c', { uit: -0.05 });
  // pui (2023, geschat): grijze bekleding, etalage met middendeur, opschrift Stradivarius (OSM; uithangbord 2023 gezien)
  k.mat('steenplaat');
  k.block(L, 3.45, 0, R, PUI, WALL + 0.1, C.grey);
  k.block(L, 0, 0, s(0.55), 3.45, WALL + 0.1, C.grey);
  k.block(s(5.75), 0, 0, R, 3.45, WALL + 0.1, C.grey);
  shopGlass(s(0.55), s(5.75), 0.02, 3.45, C.black, { cols: 3, transom: 2.85 });
  merkBord(k, 'Stradivarius', { x: s(3.15), y: 3.5, z: WALL + 0.1, w: 2.4, h: 0.45, tekst: 'stradivarius', bord: false, fg: 'f2f2ee', depth: 0.03 });
  // wit uithangbord aan de linkerpilaster (Commons 2023, rand van de foto van 40a)
  merkUithang(k, 'Stradivarius', { x: s(0.23), y: 4.7, z: WALL + 0.1, w: 0.65, h: 0.8, d: 0.06, uit: 0.1, tekst: 'S', bg: 'eeeeea', fg: '1a1a1a', font: 'abril', frac: 0.6 });
}

save('herestraat-7', k, [
  { knoop: 'h40a-voor', bag: '0014100010937335', gevel: g40a },
  { knoop: 'h42-strook', bag: '0014100010953355', gevel: gS },
  { knoop: 'h42-voor', bag: '0014100010953355', gevel: g42 },
], { bron: 'docs/panden/herestraat-7.md', append: true });
for (const [n, g] of Object.entries({ g40a, g42, gS })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
