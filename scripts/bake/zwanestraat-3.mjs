// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Zwanestraat, plak 3 (oostelijk stuk, bij de Guldenstraat/Oude Boteringestraat). Noordkant (oneven): hoekpand 1-1 (1891,
// neo-renaissance, voor- en oostgevel met topgevel), 1 (zelfde stuclijn), 3 (eclectisch, trapgevel, de Prins), 5 (One More
// Chapter), 7 (Kosa Dome). Zuidkant (even): 2-2 (Cooking Life) en 2-3 (Cosmé), wederopbouwblokken 1940.
// Bakken: node scripts/bake/zwanestraat-3.mjs. Zie docs/panden/zwanestraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Kleuren = kleur overdag op de foto
// (alleen 1-1/1 zijn gezien; de rest is geschat, zie het doc).
import { gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkBord } from './merk.mjs';
import { WALL, hipRoof, roofBack, raamGat, raamDelen, markies } from './gevelFoto.mjs';
import { zwKit } from './zwanestraatKit.mjs';

await loadMerkFonts();
const { k, meters, assen, slabDeel, muur, band, tanden, kroon, schelp, balustrade, rij } = zwKit();
const bouw = (M, mat, col, top, W, extra = []) => { muur(mat, col, M.L, M.R, top, [...W, ...extra].map((w) => raamGat(M, w))); for (const w of [...W, ...extra]) raamDelen(k, M, w); };
const STUC = 'd2bc93', STUC_L = 'dcc9a2', ROOD = '8a2f2b', SCHIST = '45474c', GRANIET = '25272b';

// ── Zwanestraat 1 (BAG 0014100010951530; 1850, kantoor, gemeentelijk monument 'Oude Boteringestraat 2 en Zwanestraat 1', neo-
//    renaissance): vier assen zandkleurig stuc met lichtere omlijstingen, drie bouwlagen onder een leien schilddak met dakkapel en balkon
//    met balustrade op de bovenverdieping links; beneden hoge ramen op een bepleisterde plint. Gezien: Commons 56998679 (2017-02-12, schuin
//    vanaf de Guldenstraat: de lange linkergevel); assen en hoogtes geschat uit dat beeld. ──
const g1 = gevel('0014100010951530', [-107.4, 95.5], [-97.8, 90.7]);
{
  k.node('z1-voor');
  const M = meters(g1), L = M.L, R = M.R, cx = assen(g1, 4);
  const o = { col: STUC_L, b: 0.13 };
  const W = [
    ...rij(cx, 0.75, 3.25, 1.2, { cols: 2, rows: 4, kozijn: '4a2e24', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
    ...rij(cx, 4.25, 6.95, 1.2, { cols: 2, rows: 4, kozijn: '4a2e24', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
    ...rij(cx, 7.75, 10.0, 1.15, { cols: 2, rows: 3, kozijn: '4a2e24', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
  ];
  const top = 10.5;
  bouw(M, 'pleister', STUC, top, W);
  band('pleister', L, R, 0, 0.6, 'c2ae86', 0.06);
  band('pleister', L, R, 3.4, 3.7, STUC_L, 0.06); band('pleister', L, R, 7.0, 7.25, STUC_L, 0.05);
  for (let i = 0; i < 12; i++) band('pleister', L, L + 0.3, 0.6 + i * 0.85, 0.95 + i * 0.85, 'cdb98f', 0.06); // hoekblokken
  balustrade(cx[0] - 0.75, cx[0] + 0.75, 7.0, 0.85, WALL + 0.45, 'd9c8a0');
  k.mat('natuursteen').block(cx[0] - 0.8, 6.85, WALL, cx[0] + 0.8, 7.0, WALL + 0.5, 'cdbd96', { skip: ['back'] });
  kroon('pleister', L, R, top, STUC_L, [[0.12, 0.1], [0.28, 0.16], [0.46, 0.22]]);
  hipRoof(k, L + 0.3, R - 0.3, top + 0.5, 13.0, -1.6, 1.6, 2.5, 7, SCHIST, { uit: 0.5 });
  // dakkapel boven de balkonas
  const dx = cx[0];
  k.mat('pleister').block(dx - 0.7, top + 0.5, WALL + 0.3, dx + 0.7, top + 2.3, WALL + 1.2, STUC, { skip: ['back', 'bottom'] });
  raamDelen(k, M, { x0: dx - 0.45, x1: dx + 0.45, yBot: top + 0.8, yTop: top + 2.0, cols: 2, rows: 3, kozijn: '4a2e24', glas: '3e4a52', frame: 0.05, dag: 1.22 });
  k.mat('dak').block(dx - 0.85, top + 2.3, WALL + 0.2, dx + 0.85, top + 2.45, WALL + 1.35, SCHIST);
}

// ── Zwanestraat 1-1 (BAG 0014100010927604; 1891, zelfde monument): hoekpand, zuidgevel (Zwanestraat, 4 assen, zelfde stuclijn
//    als nr. 1) met een zwartgranieten pui op de hoek (2017: EXPO; OSM 2025: Salsa Shop) en de oostgevel met topgevel '1891'
//    (twee boogvensters, waaier), drie assen met rode kozijnen en hoekblokken. Gezien: Commons 56998679 (2017-02-12). ──
const g11 = gevel('0014100010927604', [-97.8, 90.7], [-88.8, 86.1]);
const g11e = gevel('0014100010927604', [-88.8, 86.1], [-92.7, 79.3]);
{
  k.node('z11-voor');
  const M = meters(g11), L = M.L, R = M.R, cx = assen(g11, 4);
  const o = { col: STUC_L, b: 0.13 };
  const W = [
    ...rij(cx, 4.25, 6.95, 1.2, { cols: 2, rows: 4, kozijn: ROOD, glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
    ...rij(cx, 7.75, 10.0, 1.15, { cols: 2, rows: 3, kozijn: ROOD, glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
    ...rij([cx[0], cx[1]], 0.75, 3.25, 1.2, { cols: 2, rows: 4, kozijn: ROOD, glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
    { x0: cx[1] + 1.4, x1: R - 0.2, yBot: 0.35, yTop: 3.4, cols: 3, rows: 1, kozijn: '1a1c1e', glas: '4a4234', frame: 0.07 },
  ];
  const top = 10.5;
  bouw(M, 'pleister', STUC, top, W);
  band('pleister', L, R, 0, 0.6, 'c2ae86', 0.06);
  // zwartgranieten pui rond de etalage: plint, pijlers en fascia (de etalage zelf blijft open)
  band('natuursteen', cx[1] + 1.3, R, 0, 0.35, GRANIET, 0.12); band('natuursteen', cx[1] + 1.3, R, 3.4, 3.95, GRANIET, 0.12);
  band('natuursteen', cx[1] + 1.3, cx[1] + 1.4, 0.35, 3.4, GRANIET, 0.12); band('natuursteen', R - 0.2, R, 0.35, 3.4, GRANIET, 0.12);
  k.mat('pleister').block(R - 0.02, 0, 0, R + 0.3, top, WALL, STUC); // hoekstrook: de BAG-schilhoek steekt anders tussen de gevels uit
  band('pleister', L, R, 3.7, 3.95, STUC_L, 0.06); band('pleister', L, R, 7.0, 7.25, STUC_L, 0.05);
  k.mat('neon'); letters(k, 'SALSA SHOP', (cx[1] + 1.3 + R) / 2, 3.65, WALL + 0.14, 3.2, 0.3, { font: 'archivoBlack', colour: 'f0b323', depth: 0.015 });
  kroon('pleister', L, R, top, STUC_L, [[0.12, 0.1], [0.28, 0.16], [0.46, 0.22]]);
  hipRoof(k, L + 0.3, R - 0.3, top + 0.5, 13.0, -1.6, 1.6, 2.5, 7, SCHIST, { uit: 0.5 });
}
{
  k.node('z11-oost');
  const M = meters(g11e), L = M.L, R = M.R, cx = assen(g11e, 3);
  const o = { col: STUC_L, b: 0.13 };
  const W = [
    ...rij(cx, 4.3, 7.0, 1.15, { cols: 2, rows: 4, kozijn: ROOD, glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
    ...rij(cx, 7.8, 10.0, 1.1, { cols: 2, rows: 3, kozijn: ROOD, glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'c6b48c' }),
    { x0: L + 0.45, x1: R - 0.45, yBot: 0.35, yTop: 3.4, cols: 4, rows: 1, kozijn: '1a1c1e', glas: '4a4234', frame: 0.07 },
  ];
  const top = 10.5;
  bouw(M, 'pleister', STUC, top, W);
  band('natuursteen', L, R, 0, 0.35, GRANIET, 0.12); band('natuursteen', L, R, 3.4, 3.95, GRANIET, 0.12);
  band('natuursteen', L, L + 0.45, 0.35, 3.4, GRANIET, 0.12); band('natuursteen', R - 0.45, R, 0.35, 3.4, GRANIET, 0.12);
  k.mat('pleister').block(L - 0.3, 0, 0, L + 0.02, top, WALL, STUC);
  band('pleister', L, R, 7.0, 7.25, STUC_L, 0.05);
  for (let i = 0; i < 9; i++) { band('pleister', L, L + 0.28, 3.95 + i * 0.65, 4.25 + i * 0.65, 'cdb98f', 0.06); band('pleister', R - 0.28, R, 3.95 + i * 0.65, 4.25 + i * 0.65, 'cdb98f', 0.06); }
  kroon('pleister', L, R, top, STUC_L, [[0.12, 0.1], [0.28, 0.16], [0.46, 0.22]]);
  // topgevel met twee boogvensters, waaier en jaartal
  const topG = 13.4, gh = 1.1;
  const outline = gableOutline('klok', { x0: L, x1: R, y0: top + 0.5, top: topG, neck: 2.4, waist: 1.2 });
  k.mat('pleister').slab(outline, 0, WALL, STUC, { sides: true });
  for (const x of [-0.5, 0.5]) { k.mat('schrijnwerk').pane(x, top + 0.9, top + 2.7, 0.7, { colour: ROOD, glass: '3e4a52', arched: 0.3, cols: 1, rows: 2, frame: 0.05, lean: true }); }
  schelp(0, topG - 1.05, 0.55, STUC_L, 0.06);
  letters(k, '1891', 0, top + 3.25, WALL + 0.07, 0.8, 0.14, { font: 'archivo', colour: 'b9a67c', depth: 0.012 });
  roofBack(k, L + 0.5, R - 0.5, top + 0.6, 13.4, 6, SCHIST, { uit: 0.3 });
}

// ── Zwanestraat 3 (BAG 0014100010955909; 1880, gemeentelijk monument 'eclecticisme'; OSM: bar de Prins): smal en hoog (4,4 m, 14 m),
//    twee assen donkere baksteen met lichte banden onder een trapgevel; beneden een donkere caféfascia. Niet op een foto gezien:
//    alles **geschat** uit BAG-hoogte, monumentomschrijving en OSM. ──
const g3 = gevel('0014100010955909', [-111.4, 97.4], [-107.4, 95.5]);
{
  k.node('z3-voor');
  const M = meters(g3), L = M.L, R = M.R, cx = assen(g3, 2);
  const o = { col: 'd9cdb0', b: 0.1 };
  const W = [
    ...rij(cx, 4.6, 7.2, 1.0, { cols: 2, rows: 4, kozijn: 'efe9dc', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'd9cdb0' }),
    ...rij(cx, 7.9, 10.5, 1.0, { cols: 2, rows: 4, kozijn: 'efe9dc', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'd9cdb0' }),
    ...rij(cx, 11.0, 12.6, 0.9, { cols: 2, rows: 2, kozijn: 'efe9dc', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'd9cdb0' }),
    { x0: L + 0.25, x1: R - 0.25, yBot: 0.45, yTop: 3.3, cols: 2, rows: 1, kozijn: '2a1f1a', glas: '3a3128', frame: 0.07 },
  ];
  const top = 13.0;
  bouw(M, 'baksteen', '9a5a43', top, W);
  band('natuursteen', L, R, 0, 0.45, '4a4743', 0.07);
  band('schrijnwerk', L, R, 3.35, 4.1, '2a1f1a', 0.1);
  letters(k, 'de Prins', 0, 3.72, WALL + 0.12, 2.6, 0.38, { font: 'playfair', colour: 'e2c27a', depth: 0.015 });
  for (const y of [7.3, 10.6]) band('natuursteen', L, R, y, y + 0.2, 'd9cdb0', 0.06);
  k.mat('baksteen').slab(gableOutline('trap', { x0: L, x1: R, y0: top, top: 14.9, neck: 0.9, steps: 2 }), 0, WALL, '9a5a43', { sides: true });
  band('natuursteen', L - 0.03, R + 0.03, top - 0.12, top + 0.12, 'd9cdb0', 0.08);
  roofBack(k, L + 0.2, R - 0.2, top + 0.2, 15.0, 6, SCHIST, { uit: 0.2 });
}

// ── Zwanestraat 5 (BAG 0014100010948867; 1915; OSM: One More Chapter, boekwinkel): twee assen warme baksteen met witte kozijnen
//    onder een lijstgevel, beneden een etalage met donkergroene fascia (huisstijl niet gezien: geschat). Alles **geschat**. ──
const g5 = gevel('0014100010948867', [-116.4, 99.8], [-111.4, 97.4]);
{
  k.node('z5-voor');
  const M = meters(g5), L = M.L, R = M.R, cx = assen(g5, 2);
  const o = { col: 'efe9dc', b: 0.09 };
  const W = [
    ...rij(cx, 4.3, 6.9, 1.15, { cols: 2, rows: 4, kozijn: 'efe9dc', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'e4ddcd' }),
    ...rij(cx, 7.5, 9.9, 1.1, { cols: 2, rows: 3, kozijn: 'efe9dc', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'e4ddcd' }),
    { x0: L + 0.4, x1: R - 1.35, yBot: 0.45, yTop: 3.0, cols: 2, rows: 1, kozijn: '1f3a34', glas: '3a4a44', frame: 0.06 },
    { x0: R - 1.15, x1: R - 0.35, yBot: 0.1, yTop: 3.0, cols: 1, rows: 1, panel: 1.6, panelKleur: '1f3a34', kozijn: '1f3a34', glas: '2f3d3a', frame: 0.06 },
  ];
  const top = 10.5;
  bouw(M, 'baksteen', 'a55f40', top, W);
  band('natuursteen', L, R, 0, 0.45, '4d4a46', 0.07);
  band('schrijnwerk', L, R, 3.05, 3.9, '1f3a34', 0.1);
  letters(k, 'One More Chapter', 0, 3.47, WALL + 0.12, 4.0, 0.4, { font: 'playfair', colour: 'efe6c8', depth: 0.015 });
  band('pleister', L - 0.03, R + 0.03, top - 0.35, top, 'efe9dc', 0.06);
  kroon('pleister', L, R, top, 'efe9dc');
  roofBack(k, L + 0.1, R - 0.1, top + 0.5, 13.0, 5, '5d5a55', { uit: 0.3 });
}

// ── Zwanestraat 7, 7a-c (BAG 0014100010944415; 1915; OSM: Kosa Dome): vijf lagen gepleisterde gevel met witte kozijnen en een
//    lijstgevel; beneden een zwarte fascia met opschrift (huisstijl niet gezien: geschat). Alles **geschat**. ──
const g7 = gevel('0014100010944415', [-121, 102], [-116.4, 99.8]);
{
  k.node('z7-voor');
  const M = meters(g7), L = M.L, R = M.R, cx = assen(g7, 2);
  const o = { col: 'f1eee4', b: 0.09 };
  const W = [
    ...rij(cx, 4.4, 6.9, 1.1, { cols: 2, rows: 4, kozijn: 'f1eee4', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'e4ddcd' }),
    ...rij(cx, 7.6, 10.0, 1.1, { cols: 2, rows: 4, kozijn: 'f1eee4', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'e4ddcd' }),
    ...rij(cx, 10.7, 12.3, 1.0, { cols: 2, rows: 2, kozijn: 'f1eee4', glas: '3e4a52', frame: 0.05, omlijst: o, sill: 'e4ddcd' }),
    { x0: L + 0.4, x1: R - 0.4, yBot: 0.45, yTop: 3.1, cols: 3, rows: 1, kozijn: '1f2124', glas: '3a4046', frame: 0.06 },
  ];
  const top = 12.8;
  bouw(M, 'pleister', 'd9cfb4', top, W);
  band('natuursteen', L, R, 0, 0.45, '4d4a46', 0.07);
  band('schrijnwerk', L, R, 3.15, 3.95, '17181a', 0.1);
  letters(k, 'KOSA DOME', 0, 3.55, WALL + 0.12, 3.2, 0.34, { font: 'archivoBlack', colour: 'f2efe6', depth: 0.015 });
  band('pleister', L - 0.03, R + 0.03, top - 0.4, top, 'f1eee4', 0.06);
  kroon('pleister', L, R, top, 'f1eee4');
  roofBack(k, L + 0.1, R - 0.1, top + 0.5, 15.3, 5, '5d5a55', { uit: 0.3 });
}

// ════════════════════════════ zuidkant (even nummers): wederopbouw 1940 ════════════════════════════
/** Blok uit 1940: donkere baksteen, per verdieping een witte band, twee assen smalle hoge vensters, platte dakrand. */
function blok1940(naam, g, { brick, top, y0 = 4.4, stap = 2.4, stone = 'd9d2c2', bord }) {
  k.node(naam);
  const M = meters(g), L = M.L, R = M.R, cx = assen(g, 2);
  const W = [];
  for (let f = 0; f < 4; f++) W.push(...rij(cx, y0 + f * stap, y0 + 2.15 + f * stap, 1.25, { cols: 2, rows: 3, kozijn: '2b2e32', glas: '4b5660', frame: 0.05, sill: stone }));
  const G = { x0: L + 0.4, x1: R - 0.4, yBot: 0.55, yTop: 3.7, cols: 3, rows: 1, kozijn: '24272a', glas: '2b3238', frame: 0.07 };
  bouw(M, 'baksteen', brick, top, W, [G]);
  band('natuursteen', L, R, 0, 0.5, '34363a', 0.08);
  band('schrijnwerk', L, R, 3.7, 4.35, '24272a', 0.1);
  for (let f = 0; f < 4; f++) band('natuursteen', L, R, y0 + 2.2 + f * stap, y0 + 2.4 + f * stap, stone, 0.06);
  band('natuursteen', L - 0.03, R + 0.03, top, top + 0.3, stone, 0.09);
  if (bord) merkBord(k, bord.naam, { x: 0, y: 3.78, z: WALL + 0.1, w: Math.min(g.breedte - 0.8, bord.w ?? 3.6), h: 0.5, tekst: bord.tekst ?? bord.naam, fg: bord.fg, bg: bord.bg, font: bord.font, bord: false });
  roofBack(k, L + 0.1, R - 0.1, top + 0.25, top + 1.0, 5, '5a5c5e', { uit: 0.1 });
}
const g22 = gevel('0014100010934627', [-107.6, 104.5], [-113.2, 107.4]);
const g23 = gevel('0014100010934626', [-113.2, 107.4], [-118.4, 110]);
blok1940('z22-voor', g22, { brick: '8a5845', top: 14.0, bord: { naam: 'Cooking Life', fg: 'f2efe6', font: 'archivo' } });
blok1940('z23-voor', g23, { brick: '6e4034', top: 14.4, bord: { naam: 'Cosmé', fg: 'e2c27a', font: 'playfair', w: 2.6 } });

save('zwanestraat-3', k, [
  { knoop: 'z1-voor', bag: '0014100010951530', gevel: g1 },
  { knoop: 'z11-voor', bag: '0014100010927604', gevel: g11 },
  { knoop: 'z11-oost', bag: '0014100010927604', gevel: g11e },
  { knoop: 'z3-voor', bag: '0014100010955909', gevel: g3 },
  { knoop: 'z5-voor', bag: '0014100010948867', gevel: g5 },
  { knoop: 'z7-voor', bag: '0014100010944415', gevel: g7 },
  { knoop: 'z22-voor', bag: '0014100010934627', gevel: g22 },
  { knoop: 'z23-voor', bag: '0014100010934626', gevel: g23 },
], { bron: 'docs/panden/zwanestraat-3.md', append: true });
for (const [n, g] of Object.entries({ g1, g11, g11e, g3, g5, g7, g22, g23 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
