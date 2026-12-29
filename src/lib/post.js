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

// ---------------------------------------------------------------------------------------------------------------
// Bewegingsonscherpte (?blur=1, standaard uit). Idee naar Volta (https://github.com/jcllobet/volta, src/light/smear.js,
// MIT, Copyright (c) 2026 jcllobet): een sluiter van 180° bij 60 beelden/s, nooit langer dan ~2,2 % van de beeldhoogte.
// Hier sterk vereenvoudigd: alleen camerabeweging (uit diepte + vorige view-projectie), geen bewegingsvectoren per object.

/** `?blur=` lezen: '1'/'aan'/'on' = aan, al het andere uit. */
export function parseBlurParam(v) {
  const s = String(v ?? '').trim().toLowerCase();
  return s === '1' || s === 'aan' || s === 'on';
}

export const BLUR_TUNING = {
  speedLo: 45 / 3.6,  // m/s: hieronder geen vervaging
  speedHi: 95 / 3.6,  // m/s: volle sterkte
  teleport: 90,       // m/s: sneller = sprong (respawn, snelreis), dat frame niets
  fpsOff: 38,         // onder deze fps uit …
  fpsOn: 43,          // … en pas boven deze weer aan (hysterese)
  shutter: 0.5,       // 180° bij 60 beelden/s
  maxFrac: 0.022,     // langste veeg als deel van de beeldhoogte
  minPx: 0.75,        // kortere vegen worden niet getekend (pixel overgeslagen)
  focusR: 3.2,        // m: straal om de eigen auto die scherp blijft (beweegt mee met de camera)
};

const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Sterkte 0..1 uit de camerasnelheid (m/s): 0 onder speedLo, 1 vanaf speedHi, 0 bij een sprong. */
export function blurAmount(speed, t = BLUR_TUNING) {
  if (!(speed > 0) || speed > t.teleport) return 0;
  return smooth(t.speedLo, t.speedHi, speed);
}

/** fps-poort met hysterese: true = blur mag. `prev` = vorige stand. */
export function blurFpsGate(fps, prev, t = BLUR_TUNING) {
  if (!(fps > 0)) return prev;
  return prev ? fps >= t.fpsOff : fps >= t.fpsOn;
}

/**
 * Vermenigvuldiger op de beweging per frame (scherm-uv) → lengte van de veeg: sluiter × (1/60 s ÷ frametijd) × sterkte.
 * Zo is de veeg bij elke framerate even lang als bij 60 beelden/s.
 */
export function blurScale(amount, dt, t = BLUR_TUNING) {
  if (!(amount > 0) || !(dt > 0)) return 0;
  return amount * t.shutter * Math.min(2, (1 / 60) / dt);
}

/**
 * Toestand per frame: `step(dt, camPos)` → { scale, amount } met gladde snelheid en fps (exponentieel, ~0,25 s / 1 s).
 * camPos = {x, y, z} (wereld, m). Geeft scale 0 terug bij stilstand, lage fps of een sprong.
 */
export function createBlurState(t = BLUR_TUNING) {
  let px = NaN, py = 0, pz = 0, speed = 0, fps = 60, gate = true;
  return {
    get speed() { return speed; },
    get fps() { return fps; },
    get gate() { return gate; },
    reset() { px = NaN; speed = 0; },
    step(dt, cam) {
      if (!(dt > 0)) return { scale: 0, amount: 0, jump: false };
      let jump = false;
      if (Number.isFinite(px)) {
        const v = Math.hypot(cam.x - px, cam.y - py, cam.z - pz) / dt;
        if (v > t.teleport) { jump = true; speed = 0; } else speed += (v - speed) * (1 - Math.exp(-dt / 0.25));
      }
      px = cam.x; py = cam.y; pz = cam.z;
      fps += (1 / dt - fps) * (1 - Math.exp(-dt / 1));
      gate = blurFpsGate(fps, gate, t);
      const amount = jump || !gate ? 0 : blurAmount(speed, t);
      return { scale: blurScale(amount, dt, t), amount, jump };
    },
  };
}
