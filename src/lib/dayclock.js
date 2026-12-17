// Dag/nacht-klok (pure logica, geen three): speltijd in uren, tijd -> stand, zonsstand, raamdrempels, ?time/?clock/?dayminutes.

export const DEFAULT_START = 14;
export const DEFAULT_DAY_MINUTES = 24;
/** ?time=day|evening|night blijven werken als vaste kloktijden. */
export const NAMED_TIMES = { day: 13, evening: 20.5, night: 23.5 };

export const wrapHours = (h) => ((h % 24) + 24) % 24;

/** `?time=`: "HH", "HH:MM", "H.5" of day|evening|night; geeft uren (0..24) of null. */
export function parseTimeHours(value) {
  if (value == null || value === '') return null;
  if (Object.hasOwn(NAMED_TIMES, value)) return NAMED_TIMES[value];
  const m = /^(\d{1,2})(?::(\d{2}))?$/.exec(value.trim());
  if (m) {
    const h = Number(m[1]), min = Number(m[2] ?? 0);
    return h < 24 && min < 60 ? h + min / 60 : null;
  }
  if (/^\d{1,2}\.\d+$/.test(value)) { const h = Number(value); return h < 24 ? h : null; }
  return null;
}

/** Klokinstelling uit de querystring: starttijd, speeduren per echte seconde en of de tijd stilstaat. */
export function parseClock(search) {
  const q = new URLSearchParams(search);
  const start = parseTimeHours(q.get('time')) ?? DEFAULT_START;
  const dm = Number(q.get('dayminutes'));
  const dayMinutes = Number.isFinite(dm) && dm > 0 ? dm : DEFAULT_DAY_MINUTES;
  const frozen = q.get('clock') === '0';
  return { start, dayMinutes, frozen, hoursPerSecond: frozen ? 0 : 24 / (dayMinutes * 60) };
}

/** "HH:MM" voor het klokje. */
export function formatClock(hours) {
  const total = Math.floor(wrapHours(hours) * 60 + 1e-6);
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Sleutelstanden over de dag: [uur, standnaam]; daartussen wordt lineair geïnterpoleerd (cyclisch). */
export const KEYFRAMES = [
  [5.5, 'night'], [7, 'dawn'], [9, 'day'], [17.5, 'day'], [19, 'golden'], [20.5, 'evening'], [21.5, 'dusk'], [22.5, 'night'],
];

/** Twee omringende sleutelstanden en de fractie ertussen: {a, b, t}. */
export function keyBracket(hours, keys = KEYFRAMES) {
  const h = wrapHours(hours);
  const n = keys.length;
  for (let i = 0; i < n; i++) {
    const [h0, a] = keys[i], [h1raw, b] = keys[(i + 1) % n];
    const h1 = i + 1 < n ? h1raw : h1raw + 24;
    const hh = h < keys[0][0] ? h + 24 : h;
    if (hh >= h0 && hh < h1) return { a, b, t: (hh - h0) / (h1 - h0) };
  }
  return { a: keys[0][1], b: keys[0][1], t: 0 };
}

const ease = (k) => k * k * (3 - 2 * k);
/** Stand op `hours` als lerp(modes[a], modes[b], t) met een zachte overgang. */
export function modeAtHour(hours, modes, lerp) {
  const { a, b, t } = keyBracket(hours);
  return a === b ? modes[a] : lerp(modes[a], modes[b], ease(t));
}

// --- zon en maan -----------------------------------------------------------------------------------------------
export const SUN_RISE = 6, SUN_SET = 21, SUN_MAX_ELEV = 52 * Math.PI / 180;
export const MOON_MAX_ELEV = 38 * Math.PI / 180;
/**
 * Ondergrens van de lichtelevatie voor de schaduw. Het schaduwfrustum schaalt mee met de zonhoogte
 * (lib/shadowFrustum.js), zodat de texels op de grond ook bij lage zon even groot blijven; onder ~3,5° (en onder de
 * horizon) dooft de schaduw uit (SHADOW_FADE_LO..HI).
 */
export const MIN_LIGHT_ELEV = 3.5 * Math.PI / 180;
export const SHADOW_FADE_LO = -0.5 * Math.PI / 180, SHADOW_FADE_HI = 3.5 * Math.PI / 180;
export const SUN_DISTANCE = 320;
/** Bij lage zon (lightState.lowSun = 1): hemel/ambient × (1 − SKY), zon × (1 + SUN). */
export const LOW_SUN_SKY = 0.45, LOW_SUN_SUN = 0.6;
/** Kwantum waarop de lichtrichting wordt bijgewerkt (speluren): 2 speelminuten, zodat schaduwranden niet kruipen. */
export const SUN_STEP_HOURS = 2 / 60;

/** Zonsstand: azimut 0 = oost, π/2 = zuid, π = west (x = oost, z = zuid); elev in radialen (negatief = onder de horizon). */
export function sunPosition(hours) {
  const h = wrapHours(hours);
  const f = (h - SUN_RISE) / (SUN_SET - SUN_RISE);
  if (f >= 0 && f <= 1) return { az: Math.PI * f, elev: SUN_MAX_ELEV * Math.sin(Math.PI * f) };
  const n = h >= SUN_SET ? h - SUN_SET : h + 24 - SUN_SET;
  const g = n / (24 - SUN_SET + SUN_RISE);
  return { az: Math.PI * g, elev: -MOON_MAX_ELEV * Math.sin(Math.PI * g) };
}

/** Maanstand: dezelfde oost-west-boog, over de nacht (SUN_SET..SUN_RISE), met positieve elevatie. */
export function moonPosition(hours) {
  const h = wrapHours(hours);
  const n = h >= SUN_SET ? h - SUN_SET : h + 24 - SUN_SET;
  const g = Math.min(1, Math.max(0, n / (24 - SUN_SET + SUN_RISE)));
  return { az: Math.PI * g, elev: MOON_MAX_ELEV * Math.sin(Math.PI * g) };
}

const dirOf = ({ az, elev }) => [Math.cos(elev) * Math.cos(az), Math.sin(elev), Math.cos(elev) * Math.sin(az)];
/** Maan staat iets zuidelijker dan de zonneboog (zelfde draai als het maanlicht in lightOffset). */
export const MOON_AZ_SHIFT = Math.PI * 0.15;

/**
 * Eenheidsrichtingen (x, y, z) naar zon en maan aan de hemel op `hours` (niet afgerond, geen ondergrens): voor de
 * zonneschijf en de maan op de hemelkoepel. y < 0 = onder de horizon.
 */
export function skyDirs(hours, sunDay = null) {
  const sun = dirOf(sunDay ? sunDay.sun(hours) : sunPosition(hours));
  if (sunDay?.moon) return { sun, moon: dirOf(sunDay.moon(hours)) }; // echte maan (lib/lucht.js moonAt)
  const moon = moonPosition(sunDay ? sunDay.ref(hours) : hours);
  return { sun, moon: dirOf({ az: moon.az + MOON_AZ_SHIFT, elev: moon.elev }) };
}

const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Aandeel maan in het licht op referentie-uur `h`: 0 overdag, 1 diep in de nacht (21:00-22:30 en 5:30-7:00 overgang). */
export function moonWeight(h) {
  h = wrapHours(h);
  let w;
  if (h >= 22.5 || h < 5.5) w = 1;
  else if (h >= 21) w = (h - 21) / 1.5;
  else if (h >= 5.5) w = h < 7 ? 1 - (h - 5.5) / 1.5 : 0;
  else w = 0;
  return ease(Math.min(1, Math.max(0, w)));
}

/**
 * Licht op kloktijd `hours`: offset (x, y, z) van de lichtbron t.o.v. het schaduwdoel (zon overdag, maan 's nachts,
 * rond zonsop- en ondergang glijdt de richting over), de elevatie van die richting, de echte zonhoogte en de sterkte
 * van de schaduw (0..1: dooft uit als de zon onder ~3,5° zakt, maanschaduw 's nachts). Tijd wordt op SUN_STEP_HOURS
 * afgerond en de elevatie begrensd op MIN_LIGHT_ELEV, zodat schaduwen stabiel blijven.
 * `sunDay` (lib/sun.js createSunDay): echte zonnestand voor de speldatum; zonder = vaste referentiedag (6:00-21:00).
 * Met `sunDay.moon(h)` ({az, elev}, lib/lucht.js moonAt) volgt het nachtlicht de echte maan.
 */
export function lightState(hours, sunDay = null, distance = SUN_DISTANCE) {
  const hq = Math.floor(wrapHours(hours) / SUN_STEP_HOURS) * SUN_STEP_HOURS;
  const href = sunDay ? sunDay.ref(hq) : hq;
  const sun = sunDay ? sunDay.sun(hq) : sunPosition(hq);
  const sunDir = dirOf({ az: sun.az, elev: Math.max(MIN_LIGHT_ELEV, sun.elev) });
  const moon = sunDay?.moon ? sunDay.moon(hq) : moonPosition(href); // sunDay.moon: echte maanstand (?lucht)
  const moonDir = dirOf({ az: moon.az + (sunDay?.moon ? 0 : MOON_AZ_SHIFT), elev: Math.max(MIN_LIGHT_ELEV, moon.elev) });
  const w = sunDay?.moonWeight ? sunDay.moonWeight(sun.elev) : moonWeight(href); // ?lucht: op de zonhoogte
  const v = sunDir.map((c, i) => c + (moonDir[i] - c) * w);
  const len = Math.hypot(...v);
  const offset = v.map((c) => (c / len) * distance);
  const sunVis = smooth(SHADOW_FADE_LO, SHADOW_FADE_HI, sun.elev);
  return {
    offset,
    elev: Math.asin(v[1] / len),
    sunElev: sun.elev,
    shadow: (1 - w) * sunVis + w,
    /** aandeel maan in de lichtrichting (0 dag .. 1 nacht) */
    moon: w,
    /** directe zon zonder zon aan de hemel (na ondergang, vóór de maan): gedimd */
    direct: (1 - w) * (0.3 + 0.7 * sunVis) + w,
    /**
     * 0..1: lage zon overdag. De grond krijgt dan weinig direct licht (∝ sin e), dus vallen schaduwen weg tegen het
     * hemellicht; daycycle dempt dan hemel/ambient en versterkt de zon iets (LOW_SUN_*).
     */
    lowSun: (1 - w) * sunVis * (1 - smooth(4 * Math.PI / 180, 35 * Math.PI / 180, sun.elev)),
  };
}

/** Offset (x, y, z) van de lichtbron t.o.v. het schaduwdoel (zie lightState). */
export function lightOffset(hours, distance = SUN_DISTANCE, sunDay = null) {
  return lightState(hours, sunDay, distance).offset;
}

// --- ramen -----------------------------------------------------------------------------------------------------
/** Hash 0..1 (zelfde als fgHash in de gevelshader is niet nodig; dit is de CPU-kant voor tests en gedrag). */
export function hash01(a, b = 0, c = 0) {
  let h = 2166136261 ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export const WINDOW_ON_START = 19.25, WINDOW_ON_SPREAD = 0.75, WINDOW_ON_JITTER = 0.15; // pand 45 min, raam +9 min
export const WINDOW_OFF_START = 24.5, WINDOW_OFF_SPREAD = 3.0, WINDOW_STAY_FRACTION = 0.2;
export const WINDOW_FADE = 0.1; // uur

/** Uur op de "avondas" 12..36, zodat na middernacht de nachtvensters aansluiten. */
export const nightAxis = (hours) => { const h = wrapHours(hours); return h < 12 ? h + 24 : h; };

/** Aan-tijd van een raam: afhankelijk van de pandhash `hp` en een raamhash `hw` (beide 0..1). */
export const windowOnTime = (hp, hw) => WINDOW_ON_START + WINDOW_ON_SPREAD * hp + WINDOW_ON_JITTER * hw;
/** Uit-tijd: na 0:30 gaan veel ramen uit; ~20 % blijft de hele nacht branden. */
export const windowOffTime = (h2, h3) => (h3 < WINDOW_STAY_FRACTION ? 99 : WINDOW_OFF_START + WINDOW_OFF_SPREAD * h2);

/** 0..1: hoe aan het raam is op `hours` (zachte in- en uitfade; spiegelt de GLSL in facadegen.js). */
export function windowGate(hours, hp, hw, h2, h3) {
  const t = nightAxis(hours);
  const on = Math.min(1, Math.max(0, (t - windowOnTime(hp, hw)) / WINDOW_FADE));
  const off = Math.min(1, Math.max(0, (windowOffTime(h2, h3) - t) / WINDOW_FADE));
  return on * off;
}

// --- straatleven ------------------------------------------------------------------------------------------------
/** Dichtheidsfactor van voetgangers/verkeer uit de nachtfactor (0 dag .. 1 nacht): 's nachts iets lager. */
export const pedestrianDensity = (night) => 1 - 0.45 * Math.min(1, Math.max(0, night));
export const trafficDensity = (night) => 1 - 0.35 * Math.min(1, Math.max(0, night));

/** Lineair tussen [uur, waarde]-sleutels over een etmaal (cyclisch). */
function dayCurve(keys, hours) {
  const h = wrapHours(hours), n = keys.length;
  for (let i = 0; i < n; i++) {
    const [h0, v0] = keys[i], [h1raw, v1] = keys[(i + 1) % n];
    const h1 = i + 1 < n ? h1raw : h1raw + 24, hh = h < keys[0][0] ? h + 24 : h;
    if (hh >= h0 && hh < h1) return v0 + (v1 - v0) * (hh - h0) / (h1 - h0);
  }
  return keys[0][1];
}
/** Fietsers per uur: spits (8, 17:30) druk, 's nachts ~15 %, na middernacht nog een paar studenten. */
export const BIKE_DENSITY_KEYS = [
  [0, 0.28], [1, 0.25], [2, 0.18], [3, 0.14], [5, 0.14], [6, 0.3], [7, 0.75], [8, 1], [9, 0.75], [12, 0.85], [14, 0.8],
  [16.5, 0.95], [17.5, 1], [19, 0.7], [21, 0.5], [22, 0.45], [23, 0.35],
];
export const bikeDensity = (hours) => dayCurve(BIKE_DENSITY_KEYS, hours);
/** Bussen per uur: vanaf 0:30 minder, niets van 1:30 tot 5:30, daarna weer opbouwen. */
export const BUS_DENSITY_KEYS = [
  [0, 0.6], [0.5, 0.4], [1.5, 0], [5.5, 0], [6.5, 0.5], [7.5, 1], [22, 1], [23.5, 0.75],
];
export const busDensity = (hours) => dayCurve(BUS_DENSITY_KEYS, hours);
