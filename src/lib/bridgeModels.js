// Herkenbare modellen voor beweegbare bruggen (pure functies, geen three). Datagedreven: de soort komt uit de
// gemeentelaag (br.bt, lib/gemeenteBruggen.js: 'b' = basculebrug, 'd' = draaibrug), de maat uit de brugroep van
// lib/abutments.js (bridgeSupports: as, breedte s0..s1, oevers). `boxes` is statisch; `leaf` (val/draaideel), de
// slagboomarmen en knipperlampen bewegen in src/bridgeOpen.js (schema: lib/bridgeOpenings.js).
//
//  basculebrug  klapdeel over de vaargeul met naden in het dek (scharnier, punt, val), stalen gevelplaat en liggers
//               onder het klapdeel, basculekelder aan de scharnierkant, brugwachtershuisje op de kade, slagboom
//               (omhoog) met rood-rood verkeerslicht aan beide kanten en rood-rood scheepvaartseinen op de gevels.
//  draaibrug    ronde draaipijler midden in het water met draaikrans en remmingwerk, draaideel met naden en stalen
//               gevelplaat, scheepvaartseinen per doorvaart.
//  beide        stalen hekwerk (spijlen) op de plek van de oude leuning (zelfde botsing).
//
// Uitvoer: onderdelen in wereldcoördinaten. box = { w (langs de brugas), h, d (dwars), x, y (midden), z, rot, color,
// open? (zonder boven/onder: spijlen) }, cyl = { r, h, x, y, z, seg, color }. src/canals.js maakt er geometrie van en
// voegt alles samen in de bestaande vertexkleur-mesh 'kade-divers' (+0 draw calls).

import { WATER, BRIDGE_SLAB } from '../layers.js';

export const SLAB_BOTTOM = -0.5; // = canals.js SLAB_Y0: onderkant van de brugplaat (t.o.v. de brughoogte H)
export const MOVABLE_KINDS = Object.freeze({ b: 'bascule', d: 'draai' });

/** Kleuren: Groningse beweegbare bruggen zijn donkergroen, grijs of wit met blauwe accenten. */
export const BRIDGE_PALETTES = Object.freeze([
  Object.freeze({ name: 'groen', steel: '#2f4a3a', rail: '#2f4a3a', accent: '#1d3127', house: '#e9e7df', roof: '#2f4a3a' }),
  Object.freeze({ name: 'wit-blauw', steel: '#e6e5df', rail: '#e6e5df', accent: '#2b5d9c', house: '#ecebe5', roof: '#2b5d9c' }),
  Object.freeze({ name: 'grijs-blauw', steel: '#6b7075', rail: '#6b7075', accent: '#2b5d9c', house: '#e3e2dc', roof: '#2b5d9c' }),
]);
export const SEAM = '#151617', LAMP_RED = '#c4211b', LAMP_BOX = '#1b1c1e', CONCRETE = '#8f8c85', COPING = '#bdb5a6';
/** Gloeiende kleuren: vertexkleur r = 1 exact (zoals de lantaarns, props.js): 's nachts emissive via het kade-divers-materiaal. */
export const GLOW_RED = '#ff2a1c', GLOW_WARM = '#ffd27a';
/** Verkeerslichten staan uit zolang de brug dicht is voor de scheepvaart (weg open); zet op true voor rood-rood. */
export const ROAD_LIGHTS_ON = false;
/** Stalen dekplaat van het val/draaideel (zichtbaar als het open staat). */
export const LEAF_DECK = '#3d3f42';
/** Lengte van een slagboomarm (m). */
export const ARM_LEN = 4;
export const WOOD = '#4a3b2c', GLASS = '#2a3440', BARRIER_RED = '#c8261f', BARRIER_WHITE = '#f2f2ee', POST_GREY = '#7d8084';

/** Vast palet per brugnaam (deterministisch, zelfde naam = zelfde kleur voor alle stukken). */
export function bridgePalette(name = '') {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619) >>> 0;
  return BRIDGE_PALETTES[h % BRIDGE_PALETTES.length];
}

/** Brugsoort van een groep: 'bascule' | 'draai' | null (van het stuk met p, anders het eerste met een soort). */
export function groupKind(g, bridges) {
  const ms = g.members.map((i) => bridges[i]);
  const br = ms.find((b) => b.p && b.bt) ?? ms.find((b) => b.bt);
  return br ? MOVABLE_KINDS[br.bt] ?? null : null;
}

/** As-bereik [a0, a1] en midden sm van een groep (bridgeSupports): uit de plaat. */
export function groupRange(g) {
  const sm = (g.s0 + g.s1) / 2, c = Math.cos(g.rot), s = Math.sin(g.rot);
  const [ox, oz] = g.at(0, sm);
  const ac = (g.slab.x - ox) * c + (g.slab.z - oz) * s;
  return { a0: ac - g.slab.len / 2, a1: ac + g.slab.len / 2, sm };
}

/** Natte stukken langs de as uit de oevers: [[r0, r1], ...] (oplopend). */
export function waterRuns(g) {
  const { a0, a1 } = groupRange(g);
  const sh = [...g.shores].sort((p, q) => p.a - q.a);
  const runs = [];
  let start = sh.length && sh[0].dir === 1 ? a0 : null; // eerste oever 'water houdt op': begint nat
  for (const h of sh) {
    if (h.dir === -1) start = h.a;
    else if (start !== null) { runs.push([start, h.a]); start = null; }
  }
  if (start !== null) runs.push([start, a1]);
  return runs;
}

export const VAL_LEN = 2.6;       // val (staartstuk) achter het scharnier: stalen platen in het dek
export const LEAF_MAX = 18;       // langste klapdeel
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Indeling langs de as (alleen getallen): bascule { kind, hinge, tip, valStart, restPier|null, seams, ends, passages },
 * draai { kind, pier, pierR, deck: [p, q], seams, ends, passages }. null zonder water.
 */
export function movableLayout(g, kind) {
  const runs = waterRuns(g);
  if (!runs.length) return null;
  const [r0, r1] = runs.reduce((b, r) => (r[1] - r[0] > b[1] - b[0] ? r : b));
  const run = r1 - r0, width = g.s1 - g.s0;
  if (kind === 'bascule') {
    const hinge = r0 - 0.3, tip = hinge + Math.min(run + 0.6, LEAF_MAX), valStart = hinge - VAL_LEN;
    const restPier = tip < r1 - 1 ? tip + 0.5 : null; // klapdeel korter dan het water: rustpijler onder de punt
    return {
      kind, r0, r1, hinge, tip, valStart, restPier,
      seams: [valStart, hinge, tip],
      ends: [valStart - 1.6, Math.max(tip, r1) + 2],
      passages: [(hinge + Math.min(tip, r1)) / 2],
    };
  }
  if (kind === 'draai') {
    const pier = (r0 + r1) / 2, pierR = clamp(width * 0.28, 1.0, 2.2), half = run / 2 + 0.3;
    return {
      kind, r0, r1, pier, pierR, deck: [pier - half, pier + half],
      seams: [pier - half, pier + half],
      ends: [r0 - 2, r1 + 2],
      passages: [(r0 + pier - pierR) / 2, (pier + pierR + r1) / 2],
    };
  }
  return null;
}

/**
 * Hekwerk voor één brugstuk, op dezelfde lijnen als de oude leuning (±(width/2 + 0.1)): staanders, handregel in de
 * accentkleur, onderregel en spijlen (open boxen). baseY(x, z) = voet van het hekwerk (rijbaanhoogte + lift).
 */
export function railingParts(br, baseY, pal, { spacing = 0.3, postEvery = 2.0, height = 1.1 } = {}) {
  const out = [], rot = br.rot, c = Math.cos(rot), s = Math.sin(rot), L = br.length, off = br.width / 2 + 0.1;
  const at = (a, b) => [br.x + a * c - b * s, br.z + a * s + b * c];
  const nPost = Math.max(1, Math.round(L / postEvery)), nBar = Math.max(1, Math.round(L / spacing));
  for (const sd of [1, -1]) {
    const [mx, mz] = at(0, sd * off), y0 = baseY(mx, mz);
    for (let k = 0; k <= nPost; k++) {
      const a = -L / 2 + (k * L) / nPost, [x, z] = at(a, sd * off), y = baseY(x, z);
      out.push({ w: 0.08, h: height, d: 0.08, x, y: y + height / 2, z, rot, color: pal.rail });
    }
    out.push({ w: L, h: 0.07, d: 0.09, x: mx, y: y0 + height, z: mz, rot, color: pal.accent }); // handregel
    out.push({ w: L, h: 0.05, d: 0.05, x: mx, y: y0 + 0.12, z: mz, rot, color: pal.rail });     // onderregel
    for (let k = 0; k < nBar; k++) {
      const a = -L / 2 + ((k + 0.5) * L) / nBar, [x, z] = at(a, sd * off), y = baseY(x, z);
      out.push({ w: 0.025, h: height - 0.15, d: 0.025, x, y: y + 0.12 + (height - 0.15) / 2, z, rot, color: pal.rail, open: true });
    }
  }
  return out;
}

/**
 * Model voor een groep. opts: H (brughoogte), level(x, z) waterpeil, deckTop(x, z) bovenkant dek/rijbaan,
 * groundAt(x, z) maaiveld op de kade, inWater(x, z), blocked(x, z) (pand/rijbaan: geen huisje), name, pal.
 * → { boxes, cyls, collision (rechthoeken [[x,z]×5]), layout, skipPiers }.
 */
export function movableBridgeParts(g, kind, opts) {
  const layout = movableLayout(g, kind);
  if (!layout) return null;
  const { H, level = () => WATER, deckTop, groundAt = () => 0, inWater = () => false, blocked = () => false } = opts;
  const pal = opts.pal ?? bridgePalette(opts.name ?? '');
  const rot = g.rot, { sm } = groupRange(g), width = g.s1 - g.s0;
  const e0 = g.s0 - 0.2, e1 = g.s1 + 0.2; // zijkanten van de brugplaat
  const slabBot = SLAB_BOTTOM + H, slabTop = BRIDGE_SLAB + H;
  const boxes = [], cyls = [], collision = [];
  const put = (a, s, w, h, d, yMid, color, extra = {}) => { const [x, z] = g.at(a, s); boxes.push({ w, h, d, x, y: yMid, z, rot, color, ...extra }); };
  const lo = (a, s) => { const [x, z] = g.at(a, s); return level(x, z); };

  // naden dwars over het dek, in stukken van ~1 m die de rijbaan/stoep volgen (net erboven), en op de gevels
  const fasciaBot = slabBot - 0.3, fasciaTop = slabTop - 0.015;
  for (const a of layout.seams) {
    const n = Math.max(1, Math.round((e1 - e0) / 1));
    for (let k = 0; k < n; k++) {
      const s = e0 + ((k + 0.5) * (e1 - e0)) / n, [x, z] = g.at(a, s), top = deckTop(x, z) + 0.012;
      boxes.push({ w: 0.06, h: 0.03, d: (e1 - e0) / n + 0.01, x, y: top - 0.015, z, rot, color: SEAM });
    }
    for (const s of [e0 - 0.04, e1 + 0.04]) put(a, s, 0.06, fasciaTop - fasciaBot + 0.02, 0.1, (fasciaTop + fasciaBot) / 2, SEAM);
  }

  // beweegbaar deel (val / draaideel, eigen lijst `leaf`: draait mee, src/bridgeOpen.js): stalen gevelplaat aan beide
  // zijden (steekt 0,3 m onder de plaat uit), twee langsliggers eronder en de stalen dekplaat zelf (bovenkant 3 cm onder
  // de laagste rijbaan/stoep erop: dicht ligt de gewone weg erover, open zie je het staal)
  const [m0, m1] = kind === 'bascule' ? [layout.hinge, layout.tip] : layout.deck;
  const ml = m1 - m0, mm = (m0 + m1) / 2;
  const leaf = [];
  const putLeaf = (a, s, w, h, d, yMid, color) => { const [x, z] = g.at(a, s); leaf.push({ w, h, d, x, y: yMid, z, rot, color }); };
  for (const s of [e0 - 0.035, e1 + 0.035]) putLeaf(mm, s, ml - 0.08, fasciaTop - fasciaBot, 0.07, (fasciaTop + fasciaBot) / 2, pal.steel);
  for (const s of [g.s0 + 0.6, g.s1 - 0.6]) putLeaf(mm, s, ml - 0.2, 0.45, 0.3, slabBot - 0.225, pal.steel);
  let topMin = Infinity, topMax = -Infinity;
  for (let a = m0 + 0.2; a <= m1 - 0.2 + 1e-9; a += Math.max(0.5, (ml - 0.4) / 12)) {
    for (let k = 0; k <= 6; k++) { const [x, z] = g.at(a, e0 + 0.3 + (k * (e1 - e0 - 0.6)) / 6), t = deckTop(x, z); topMin = Math.min(topMin, t); topMax = Math.max(topMax, t); }
  }
  const leafTop = Math.max(slabBot + 0.2, topMin - 0.03);
  putLeaf(mm, sm, ml - 0.06, leafTop - slabBot, e1 - e0, (leafTop + slabBot) / 2, LEAF_DECK);

  if (kind === 'bascule') {
    // val: stalen platen achter het scharnier (alleen de naden, zie hierboven); basculekelder: betonnen bak van onder
    // het water tot net onder de plaat, breder dan de brug en 1 m het water in, met natuurstenen afdekband
    const k0 = layout.valStart - 0.6, k1 = layout.r0 + 1.0, kw = width + 1.6;
    const foot = lo(k1, sm) - 0.9, kTop = slabBot - 0.05;
    put((k0 + k1) / 2, sm, k1 - k0, kTop - foot, kw, (kTop + foot) / 2, CONCRETE);
    put((k0 + k1) / 2, sm, k1 - k0 + 0.2, 0.2, kw + 0.2, kTop - 0.1 + 0.001, COPING);
    if (layout.restPier !== null) {
      const f = lo(layout.restPier, sm) - 0.9;
      put(layout.restPier, sm, 0.9, slabBot - 0.01 - f, width + 0.4, (slabBot - 0.01 + f) / 2, CONCRETE);
    }
    house(layout.hinge, -1);
  } else {
    // draaipijler: rond, van onder het water tot net onder de plaat, met stalen draaikrans; remmingwerk (hout) langs de as
    const [px, pz] = g.at(layout.pier, sm), wl = level(px, pz), f = wl - 0.9, r = layout.pierR;
    const kTop = slabBot - 0.4;
    cyls.push({ r, h: kTop - f, x: px, y: (kTop + f) / 2, z: pz, seg: 16, color: CONCRETE });
    cyls.push({ r: r + 0.12, h: 0.38, x: px, y: slabBot - 0.21, z: pz, seg: 16, color: pal.accent });
    const rl = Math.min(layout.r1 - layout.r0 - 3, ml * 0.75);
    if (rl > 2 * r) {
      for (const sd of [-1, 1]) {
        const s = sm + sd * (r + 0.45);
        put(layout.pier, s, rl, 0.35, 0.25, wl + 0.55, WOOD);
        put(layout.pier, s, rl, 0.25, 0.25, wl + 0.05, WOOD);
        const np = Math.max(2, Math.round(rl / 1.6));
        for (let k = 0; k <= np; k++) put(layout.pier - rl / 2 + (k * rl) / np, s, 0.28, 1.9, 0.28, wl + 0.05, WOOD);
      }
      for (const sd of [-1, 1]) put(layout.pier + sd * (rl / 2), sm, 0.25, 0.35, 2 * (r + 0.45) + 0.25, wl + 0.55, WOOD);
    }
  }

  // scheepvaartseinen rood-rood op beide gevels midden boven elke doorvaart
  for (const a of layout.passages) {
    for (const [s, out] of [[e0 - 0.07, -1], [e1 + 0.07, 1]]) {
      const y = fasciaBot - 0.25;
      put(a, s + out * 0.04, 0.8, 0.36, 0.06, y, LAMP_BOX);
      for (const da of [-0.2, 0.2]) put(a + da, s + out * 0.1, 0.2, 0.2, 0.08, y, GLOW_RED);
    }
  }

  // wegverkeer: per kant een paal rechts van de rijrichting met rood-rood verkeerslicht en een slagboom (omhoog)
  const arms = [], armBoxes = [], lights = [], gates = [], barrierRects = [];
  const rectAcross = (a, b0, b1, t) => { const r = [[a - t / 2, b0], [a + t / 2, b0], [a + t / 2, b1], [a - t / 2, b1]].map(([u, v]) => g.at(u, v)); return [...r, r[0]]; };
  layout.ends.forEach((a, i) => {
    const sd = i === 0 ? 1 : -1, face = i === 0 ? -1 : 1; // kant 0: verkeer rijdt naar +a, rechts = +s
    const s = sd > 0 ? e1 + 0.3 : e0 - 0.3, [x, z] = g.at(a, s), y = groundAt(x, z);
    put(a, s, 0.12, 3.0, 0.12, y + 1.5, POST_GREY);
    put(a + face * 0.1, s, 0.14, 0.34, 0.62, y + 2.7, LAMP_BOX);
    for (const ds of [-0.15, 0.15]) put(a + face * 0.19, s + ds, 0.05, 0.17, 0.17, y + 2.7, ROAD_LIGHTS_ON ? GLOW_RED : LAMP_RED);
    // knipperende lampen (src/bridgeOpen.js): net vóór de vaste lampkappen
    for (const ds of [-0.15, 0.15]) { const [lx, lz] = g.at(a + face * 0.215, s + ds); lights.push({ x: lx, y: y + 2.7, z: lz, rot }); }
    // slagboom: kast met de arm rechtop (gestreept rood/wit); de arm draait om de as langs de brug naar de rijbaan
    const ba = a - face * 0.6;
    put(ba, s, 0.4, 1.0, 0.4, y + 0.5, BARRIER_WHITE);
    { const [px, pz] = g.at(ba, s); arms.push({ x: px, y: y + 1.0, z: pz, rot, fall: -sd, len: ARM_LEN }); }
    for (let k = 0; k < 8; k++) { const [x2, z2] = g.at(ba, s); armBoxes.push({ w: 0.1, h: 0.5, d: 0.1, x: x2, y: y + 1.0 + 0.25 + k * 0.5, z: z2, rot, color: k % 2 ? BARRIER_WHITE : BARRIER_RED }); }
    // wachtlijn voor verkeer en voetgangers (bij de slagboom, inrijrichting de brug op) en botsing over de hele breedte
    const [gx, gz] = g.at(a, sm), dir = i === 0 ? 1 : -1;
    gates.push({ x: gx, z: gz, dx: Math.cos(rot) * dir, dz: Math.sin(rot) * dir, w: (e1 - e0) / 2 + 1.2 });
    barrierRects.push(rectAcross(a, e0 - 0.6, e1 + 0.6, 0.3));
  });

  // brugwachtershuisje (bascule): op de kade naast het scharnier, niet in het water, niet op een pand of de rijbaan
  function house(aHinge, dir) {
    const W = 2.6, D = 2.4, HH = 2.7;
    for (const da of [3.5, 5.5, 7.5, 2.5]) {
      for (const s of [g.s1 + 0.6 + D / 2, g.s0 - 0.6 - D / 2]) {
        const a = aHinge + dir * (VAL_LEN + da);
        const pts = [[0, 0], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [-W / 2, -D / 2]].map(([u, v]) => g.at(a + u, s + v));
        if (pts.some(([x, z]) => inWater(x, z) || blocked(x, z))) continue;
        const y = Math.min(...pts.map(([x, z]) => groundAt(x, z))) - 0.2, top = Math.max(...pts.map(([x, z]) => groundAt(x, z))) + HH;
        const hh = top - y;
        put(a, s, W, hh, D, y + hh / 2, pal.house);
        put(a, s, W + 0.04, 0.8, D + 0.04, top - 1.1, GLASS); // raamband rondom
        put(a, s, W + 0.06, 0.12, D + 0.06, top - 1.1, GLOW_WARM); // verlichte raamstrook: brandt 's nachts
        { const [lx, lz] = g.at(a, s + (s > sm ? -1 : 1) * (D / 2 + 0.08)); boxes.push({ w: 0.16, h: 0.16, d: 0.16, x: lx, y: top - 0.45, z: lz, rot, color: GLOW_WARM }); } // lamp boven de deur
        put(a, s, W + 0.5, 0.2, D + 0.5, top + 0.1, pal.roof); // plat dak met overstek
        const c = Math.cos(rot), sn = Math.sin(rot), [cx, cz] = g.at(a, s), hl = W / 2, hw = D / 2;
        const ring = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, v]) => [cx + u * c - v * sn, cz + u * sn + v * c]);
        collision.push([...ring, ring[0]]);
        return;
      }
    }
  }

  // beweging: bascule draait om de dwarsas door het scharnier (punt omhoog), draaibrug om de verticale as van de pijler
  const pivotA = kind === 'bascule' ? m0 : layout.pier, [pvx, pvz] = g.at(pivotA, sm), ax = axisOf(g);
  const moving = {
    kind, range: [m0, m1], axis: kind === 'bascule' ? 'side' : 'up', rot,
    pivot: { x: pvx, y: kind === 'bascule' ? leafTop - 0.35 : leafTop, z: pvz },
    // dieptesnede als het deel open is: verbergt de gewone rijbaan/stoep erboven (niet bij de draaipijler: daar ligt het
    // draaideel zelf); in as-coördinaten
    // gesloten doos (boven + zijkanten tot onder de plaat): ook de zijkanten van stoepbanden en grondranden vallen weg
    cutY: topMax + 0.25, cutBot: slabBot - 0.3,
    cuts: kind === 'bascule' ? [[m0 + 0.02, m1 - 0.02, e0 - 0.3, e1 + 0.3]]
      : [[m0 + 0.02, layout.pier - width / 2 - 0.3, e0 - 0.3, e1 + 0.3], [layout.pier + width / 2 + 0.3, m1 - 0.02, e0 - 0.3, e1 + 0.3]],
    gapRects: [rectAcross(m0 - 0.2, e0 - 0.2, e1 + 0.2, 0.3), rectAcross(m1 + 0.2, e0 - 0.2, e1 + 0.2, 0.3)],
    inLeaf: (x, z) => { const u = ax.toA(x, z), v = ax.toS(x, z); return u > m0 - 0.4 && u < m1 + 0.4 && v > e0 - 0.6 && v < e1 + 0.6; },
    // waar de speler heen moet als hij erop staat: vóór de dichtstbijzijnde slagboom, midden op de weg, met de rug naar
    // de brug (heading: voorwaarts = (sin h, −cos h))
    escape: (x, z) => { const i = ax.toA(x, z) < (m0 + m1) / 2 ? 0 : 1, a = layout.ends[i] + (i === 0 ? -3 : 3), [ex, ez] = g.at(a, sm); return { x: ex, z: ez, heading: i === 0 ? rot - Math.PI / 2 : rot + Math.PI / 2 }; },
  };
  return { boxes, cyls, collision, layout, pal, skipPiers: true, leaf, arms, armBoxes, lights, gates, barrierRects, moving, center: g.at(mm, sm) };
}

/** As-coördinaten van een groep: a langs de as, s dwars (zelfde als g.at). */
export function axisOf(g) {
  const [ox, oz] = g.at(0, 0), c = Math.cos(g.rot), s = Math.sin(g.rot);
  return { toA: (x, z) => (x - ox) * c + (z - oz) * s, toS: (x, z) => -(x - ox) * s + (z - oz) * c };
}

/**
 * Verdeelt onderdelen (box-vorm zoals hierboven) over vast en beweegbaar: alles met het midden in [m0, m1] langs de as
 * beweegt; lange delen (w > 1 m, liggend langs hun rot: handregel, dek, plaat) worden op m0/m1 geknipt.
 */
export function splitAlong(parts, g, [m0, m1]) {
  const ax = axisOf(g), fixed = [], moving = [];
  for (const b of parts) {
    const ac = ax.toA(b.x, b.z);
    if (!(b.w > 1)) { (ac > m0 && ac < m1 ? moving : fixed).push(b); continue; }
    const k = Math.cos(b.rot - g.rot);
    if (Math.abs(k) < 0.5) { (ac > m0 && ac < m1 ? moving : fixed).push(b); continue; }
    const lo = ac - (Math.abs(k) * b.w) / 2, hi = ac + (Math.abs(k) * b.w) / 2;
    if (hi <= m0 || lo >= m1) { fixed.push(b); continue; }
    const piece = (p, q, out) => {
      if (q - p < 0.02) return;
      const uc = ((p + q) / 2 - ac) / k, dx = Math.cos(b.rot) * uc, dz = Math.sin(b.rot) * uc;
      out.push({ ...b, w: (q - p) / Math.abs(k), x: b.x + dx, z: b.z + dz });
    };
    piece(lo, Math.min(hi, m0), fixed);
    piece(Math.max(lo, m0), Math.min(hi, m1), moving);
    piece(Math.max(lo, m1), hi, fixed);
  }
  return { fixed, moving };
}

