// Post-processing (pure delen): welke stappen aan staan per kwaliteit/URL, interne resolutie, sterktes per dag/nacht.
// De GPU-kant staat in src/post.js. Opzet naar leuven.site (MIT, zie de notitie bovenin src/post.js).

/** Losse stappen: AO (contactschaduw), bloom, AgX-tonemapping, CAS (verscherpen + opschalen), MSAA (samples). */
export const POST_PARTS = ['ao', 'bloom', 'agx', 'cas', 'msaa'];

/** Kwaliteitsniveaus. laag = null = de oude directe render (geen post). */
export const POST_LEVELS = {
  hoog: { ao: true, bloom: true, agx: true, cas: true, msaa: 4 },
  standaard: { ao: true, bloom: false, agx: true, cas: true, msaa: 0 },
  laag: null,
};

export const QUALITY_CYCLE = ['hoog', 'standaard', 'laag'];
export const nextQuality = (q) => QUALITY_CYCLE[(QUALITY_CYCLE.indexOf(q) + 1) % QUALITY_CYCLE.length];

/**
 * `?post=` lezen. null/'' = volg de kwaliteit; '0'/'off' = uit (oude render, A/B); '1' = hoog; 'hoog'/'standaard';
 * anders een lijst `ao,bloom,agx,cas[,msaa]` (alleen de genoemde stappen, msaa = 4 samples).
 */
export function parsePostParam(v) {
  if (v == null || v === '') return null;
  const s = String(v).trim().toLowerCase();
  if (s === '0' || s === 'off' || s === 'uit' || s === 'laag') return { off: true };
  if (s === '1' || s === 'on' || s === 'hoog') return { ...POST_LEVELS.hoog };
  if (s === 'standaard') return { ...POST_LEVELS.standaard };
  const set = new Set(s.split(',').map((x) => x.trim()).filter(Boolean));
  const out = { ao: set.has('ao'), bloom: set.has('bloom'), agx: set.has('agx'), cas: set.has('cas'), msaa: set.has('msaa') ? 4 : 0 };
  return Object.values(out).some(Boolean) ? out : { off: true };
}

/** Uiteindelijke instelling: null = directe render, anders { ao, bloom, agx, cas, msaa }. URL gaat voor de kwaliteit. */
export function postConfig(quality, param) {
  if (param?.off) return null;
  if (param) return { ...param };
  const lvl = Object.hasOwn(POST_LEVELS, quality) ? POST_LEVELS[quality] : POST_LEVELS.hoog;
  return lvl ? { ...lvl } : null;
}

/**
 * Maten: canvas (ow × oh, volle schermresolutie = css × basisratio) en interne scène-resolutie (w × h = canvas × dynRes-schaal).
 * CAS schaalt w × h op naar ow × oh.
 */
export function postSizes(cssW, cssH, baseRatio, scale = 1) {
  const ow = Math.max(1, Math.round(cssW * baseRatio)), oh = Math.max(1, Math.round(cssH * baseRatio));
  const s = Math.min(1, Math.max(0.25, scale));
  return { ow, oh, w: Math.max(1, Math.round(ow * s)), h: Math.max(1, Math.round(oh * s)) };
}

/** Lineaire kijkafstand uit een omgekeerde dieptewaarde (1 = near, 0 = far; three's reversed projectie, clip [0, 1]). */
export const linearDepthReversed = (d, near, far) => (near * far) / (near + d * (far - near));

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Sterktes per nachtfactor n (0 = dag, 1 = nacht, `nightOf(dayMode)`):
 * ao = hoe donker contactschaduw maakt (vermenigvuldiger), bloom = bijmenging van de bloom-piramide,
 * exposure = belichting vóór AgX (houdt het gemiddelde beeld even licht als de oude render), sharp = CAS 0..1.
 */
export const POST_TUNING = {
  aoDay: 1.5, aoNight: 0.65,
  bloomDay: 0.006, bloomNight: 0.06,
  expoDay: 1.6, expoNight: 1.3,
  contrastDay: 1.2, contrastNight: 1.1,
  satDay: 1.2, satNight: 1.15,
  sharp: 0.55,
  aoRadius: 1.2,   // m, contactschaduw dichtbij
  aoFar: 5,        // m, straalschaal op afstand (gevels/straatprofiel)
  aoFadeEnd: 220,  // m, daarna geen AO meer
  aoGain: 3.2,     // versterking van de AO-schatter (vóór de dag/nacht-vermenigvuldiger)
  aoBias: 0.35,    // hoekdrempel (cos) per monster: hoger = smallere halo rond uitsteeksels
  aoMinH: 0.1,     // m bij aoRadius (schaalt mee met de straal): lagere uitsteeksels geven geen AO
};

export function postStrengths(night, t = POST_TUNING) {
  const n = clamp01(Number(night) || 0);
  return {
    ao: lerp(t.aoDay, t.aoNight, n),
    bloom: lerp(t.bloomDay, t.bloomNight, n),
    exposure: lerp(t.expoDay, t.expoNight, n),
    contrast: lerp(t.contrastDay, t.contrastNight, n),
    sat: lerp(t.satDay, t.satNight, n),
    sharp: t.sharp,
  };
}

/**
 * Draaiing van de AO-monsters per pixel: 4×4-Bayerindex 0..15 (zelfde formule als `bayer4` in de AO-shader van
 * src/post.js). Elk 4×4-blok bevat elke index precies één keer, zodat de 4×4-blur alle draaiingen middelt (geen
 * korrel die met het beeld meeschuift).
 */
export function aoRotationIndex(x, y) {
  const b2 = (cx, cy) => { cx = Math.floor(cx); cy = Math.floor(cy); const v = cx * 0.5 + cy * cy * 0.75; return v - Math.floor(v); };
  return Math.round((b2(0.5 * x, 0.5 * y) * 0.25 + b2(x, y)) * 16);
}

/**
 * Bijdrage van één AO-monster (zelfde formule als de lus in de AO-shader van src/post.js): hv = hoogte van het monster
 * boven het vlak (m, langs de normaal), L = afstand tot het monster (m), R = AO-straal op deze afstand (m).
 * Monsters lager dan ~aoMinH (kozijnen, lijsten) tellen niet; de hoekdrempel aoBias beperkt de halo.
 */
export function aoSampleWeight(hv, L, R, t = POST_TUNING) {
  const ss = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const hMin = t.aoMinH * R / t.aoRadius, kb = 0.86 / (1 - t.aoBias);
  return Math.max(0, hv / Math.max(L, 1e-3) - t.aoBias) * kb * ss(hMin, hMin * 3, hv) * (1 - ss(0, 1, L / (R * 2)));
}

/** Aantal volledige-schermpasses per frame (voor de draw-callbegroting). */
export function postPassCount(cfg) {
  if (!cfg) return 0;
  return (cfg.ao ? 2 : 0) + (cfg.bloom ? 2 : 0) + 1 /* grade */ + (cfg.cas ? 1 : 0);
}
