// Wagenpark NL (pure, geen three): welke carrosserie, welke kleur en welke rijstijl een auto heeft, deterministisch per id.
//
// Verdeling naar het rijdende NL-personenautopark (RDW-registraties en verkoopcijfers ~2020–2025, afgerond):
//  - kleine hatchback (B/C-segment: Polo/Clio/Corsa/Yaris/Golf-klasse) blijft de grootste groep in het park;
//  - compacte SUV/crossover is sinds ~2019 het snelst groeiende segment (~40 % van de nieuwverkoop, ~20 % van het park);
//  - stationwagens zijn in NL traditioneel sterk (lease, Octavia/Passat/Corolla TS-klasse);
//  - A-segment (Aygo/Up/Picanto-klasse) is in steden veel te zien;
//  - volledig elektrisch ~6–7 % van het park in 2025 (EV-hatch/crossover met dichte neus);
//  - sedans en MPV's/kleine bestelauto's (Caddy/Berlingo-klasse) kleiner; sportwagens zeldzaam.
// Kleuren (RDW-kleurregistratie; zilver valt bij RDW onder grijs): grijs/zilver ~1/3, zwart ~1/5, wit ~15 %, blauw ~14 %,
// rood ~8 %, groen/beige/bruin enkele procenten, fel (geel/oranje) ~2 %.

/** Afmetingen per carrosserie (m). Ook gebruikt door car-mesh.js, de verkeerssimulatie en het parkeren. */
export const MODEL_DIMS = {
  city: { length: 3.6, width: 1.66 },
  hatchback: { length: 4.1, width: 1.76 },
  ev: { length: 4.25, width: 1.81 },
  suv: { length: 4.4, width: 1.84 },
  wagon: { length: 4.7, width: 1.83 },
  sedan: { length: 4.7, width: 1.84 },
  mpv: { length: 4.45, width: 1.84 },
  sport: { length: 4.35, width: 1.92 },
  taxi: { length: 4.7, width: 1.83 },
};

/**
 * Wielmaten per carrosserie (m), de enige bron voor mesh (car-mesh.js), verkeer, geparkeerde auto's, politie en speler:
 * radius = bandstraal (wielas op y = radius, dus de band raakt y = 0), wheelbase = afstand voor-/achteras,
 * track = x van het wiel-midden t.o.v. de hartlijn, clear = bodemvrijheid van de carrosserie (altijd < radius, de wielkast).
 * Het voetafdruk-vlak (footprintPose) gebruikt halve wielbasis en track, zodat de vier banden op het wegdek staan.
 */
export const WHEEL_SPEC = {
  city: { radius: 0.29, wheelbase: 2.4, track: 0.69, clear: 0.26 },
  hatchback: { radius: 0.31, wheelbase: 2.62, track: 0.74, clear: 0.26 },
  ev: { radius: 0.34, wheelbase: 2.77, track: 0.77, clear: 0.28 },
  suv: { radius: 0.37, wheelbase: 2.72, track: 0.78, clear: 0.34 },
  wagon: { radius: 0.33, wheelbase: 2.8, track: 0.78, clear: 0.27 },
  sedan: { radius: 0.32, wheelbase: 2.82, track: 0.78, clear: 0.26 },
  mpv: { radius: 0.33, wheelbase: 2.77, track: 0.78, clear: 0.3 },
  sport: { radius: 0.34, wheelbase: 2.55, track: 0.82, clear: 0.2 },
  taxi: { radius: 0.33, wheelbase: 2.8, track: 0.78, clear: 0.26 },
  transporter: { radius: 0.37, wheelbase: 3.1, track: 0.84, clear: 0.3 },
  bestelbus: { radius: 0.38, wheelbase: 2.8, track: 0.85, clear: 0.45 },
  bus: { radius: 0.5, wheelbase: 6.7, track: 1.13, clear: 0.45 },
};

/** Halve wielbasis en track voor footprintPose; onbekende soort = hatchback. */
export function wheelFootprint(kind) {
  const w = WHEEL_SPEC[kind] ?? WHEEL_SPEC.hatchback;
  return { hl: w.wheelbase / 2, hw: w.track };
}

/** Aandeel per carrosserie in het verkeer en op parkeerplaatsen (taxi's apart, zie lib/taxi.js). Som = 1. */
export const MODEL_SHARE = [
  ['hatchback', 0.28],
  ['suv', 0.20],
  ['wagon', 0.14],
  ['city', 0.13],
  ['mpv', 0.09],
  ['ev', 0.07],
  ['sedan', 0.07],
  ['sport', 0.02],
];
export const TRAFFIC_MODELS = MODEL_SHARE.map(([k]) => k);

/** Kleurpalet [kans, hex, naam]. Som = 1. */
export const PALETTE = [
  [0.11, '#b7bbbf', 'zilver'],
  [0.12, '#7f8489', 'grijs'],
  [0.10, '#474b50', 'antraciet'],
  [0.22, '#16171a', 'zwart'],
  [0.15, '#e8eae8', 'wit'],
  [0.08, '#1f3556', 'donkerblauw'],
  [0.06, '#3d6198', 'blauw'],
  [0.06, '#a3241d', 'rood'],
  [0.02, '#5c1b20', 'bordeaux'],
  [0.03, '#3d4f3b', 'groen'],
  [0.03, '#8a7b66', 'beige'],
  [0.02, '#d39a1c', 'geel'],
];
const WHITE = '#e8eae8';

/** Hash-fractie 0..1, gelijkmatig over opeenvolgende ids (Knuth + xorshift; geen sin-patronen). */
export function hashFrac(id, salt = 0) {
  let h = Math.imul((id | 0) ^ Math.imul(salt + 1, 0x9e3779b1), 2654435761) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Rij [sleutel, kans] uit een tabel die optelt tot 1. */
const pick = (table, r) => {
  let acc = 0;
  for (const row of table) { acc += row[1]; if (r < acc) return row; }
  return table.at(-1);
};

/** Carrosserie voor een auto-id; taxi-agents krijgen altijd 'taxi'. */
export function carModelFor(id, taxi = false) {
  if (taxi) return 'taxi';
  return pick(MODEL_SHARE, hashFrac(id, 1))[0];
}

/** Lakkleur voor een auto; bestelauto's/MPV's zijn vaker wit (zakelijk), overige carrosserieën volgen het palet. */
export function carPaint(id, model = carModelFor(id)) {
  const r = hashFrac(id, 2);
  if (model === 'mpv' && hashFrac(id, 3) < 0.35) return WHITE;
  let acc = 0;
  for (const [p, hex] of PALETTE) { acc += p; if (r < acc) return hex; }
  return PALETTE.at(-1)[1];
}

/** Rijstijlen: doelsnelheid ±15 %, acceleratie en volgafstand (tijdsafstand s + minimale bumperafstand m). */
export const STYLES = {
  rustig: { speed: 0.85, accel: 0.8, headway: 1.6, minGap: 2.6 },
  normaal: { speed: 1.0, accel: 1.0, headway: 1.25, minGap: 2.1 },
  haastig: { speed: 1.15, accel: 1.3, headway: 1.0, minGap: 1.8 },
};
export const STYLE_SHARE = [['rustig', 0.25], ['normaal', 0.5], ['haastig', 0.25]];
/** Bestelauto's/MPV's rijden iets trager. */
export const VAN_SPEED = 0.92;

/**
 * Rijstijl per agent (deterministisch). Binnen een stijl ±3 % spreiding, zodat niet alle 'normale' auto's even hard
 * rijden; de factor blijft binnen 0,82–1,18 (± 15 % plus spreiding).
 */
export function drivingStyle(id, model = null) {
  const name = pick(STYLE_SHARE, hashFrac(id, 4))[0];
  const base = STYLES[name];
  const jitter = (hashFrac(id, 5) * 2 - 1) * 0.03;
  const van = model === 'mpv' ? VAN_SPEED : 1;
  return { name, speed: (base.speed + jitter) * van, accel: base.accel * (model === 'mpv' ? 0.9 : 1), headway: base.headway, minGap: base.minGap };
}
