// Zonnestand en zonsop-/ondergang voor Groningen op een speldatum (pure logica, geen three).
// NOAA-benadering (fout < 0,1° / ~1 min, ruim genoeg voor een spel); kloktijd = Nederlandse tijd (CET/CEST).

export const GRONINGEN = { lat: 53.219, lon: 6.567 };
const RAD = Math.PI / 180;

/** Speldatum {y, m, d} uit `?date=YYYY-MM-DD`; anders vandaag (lokale datum van `now`). */
export function parseDateParam(search, now = new Date()) {
  const v = new URLSearchParams(search).get('date');
  const m = v && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const t = new Date(Date.UTC(y, mo - 1, d));
    if (t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d) return { y, m: mo, d };
  }
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

/** Datum `n` dagen verder (n mag negatief zijn), als {y, m, d}. */
export function addDays({ y, m, d }, n = 1) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export const formatDate = ({ y, m, d }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Dag van het jaar, 1 = 1 januari. */
export function dayOfYear({ y, m, d }) {
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
}

/** Laatste zondag van maand `m` (1..12) in jaar y, als dag van de maand. */
function lastSunday(y, m) {
  const last = new Date(Date.UTC(y, m, 0)); // dag 0 van de volgende maand = laatste dag van m
  return last.getUTCDate() - last.getUTCDay();
}

/** UTC-verschuiving (uren) van de Nederlandse kloktijd op die datum: zomertijd van de laatste zondag van maart t/m die van oktober. */
export function utcOffset({ y, m, d }) {
  if (m > 3 && m < 10) return 2;
  if (m === 3) return d >= lastSunday(y, 3) ? 2 : 1;
  if (m === 10) return d < lastSunday(y, 10) ? 2 : 1;
  return 1;
}

/** Declinatie (rad) en tijdvereffening (min) op dag `doy` en UTC-uur. */
function solarTerms(doy, utcHours) {
  const g = (2 * Math.PI / 365) * (doy - 1 + (utcHours - 12) / 24);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  return { decl, eqTime };
}

/**
 * Zonnestand op kloktijd `hours` (Nederlandse tijd) van `date`: zelfde conventie als dayclock.sunPosition —
 * az 0 = oost, π/2 = zuid, π = west (x = oost, z = zuid); elev in radialen (negatief = onder de horizon).
 */
export function solarPosition(date, hours, loc = GRONINGEN) {
  const tz = utcOffset(date), doy = dayOfYear(date);
  const { decl, eqTime } = solarTerms(doy, hours - tz);
  const tst = hours * 60 + eqTime + 4 * loc.lon - 60 * tz; // ware zonnetijd (min)
  const ha = (tst / 4 - 180) * RAD;
  const phi = loc.lat * RAD;
  const sinEl = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha);
  const elev = Math.asin(Math.max(-1, Math.min(1, sinEl)));
  // azimut vanaf het zuiden, positief naar het westen
  const azS = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi));
  // vanaf het noorden (met de klok mee) = azS + π; spelconventie (0 = oost) = noord-azimut − π/2
  return { az: azS + Math.PI / 2, elev };
}

/** Zonsopkomst, -ondergang en ware middag in kloktijd-uren (bovenrand van de zon op de horizon, refractie −0,833°). */
export function sunTimes(date, loc = GRONINGEN) {
  const tz = utcOffset(date), doy = dayOfYear(date);
  const { decl, eqTime } = solarTerms(doy, 12 - tz);
  const phi = loc.lat * RAD;
  const c = Math.cos(90.833 * RAD) / (Math.cos(phi) * Math.cos(decl)) - Math.tan(phi) * Math.tan(decl);
  const ha = Math.acos(Math.max(-1, Math.min(1, c))) / RAD; // graden
  const noonUtc = 720 - 4 * loc.lon - eqTime; // min
  const toLocal = (min) => (min + 60 * tz) / 60;
  return { rise: toLocal(noonUtc - 4 * ha), set: toLocal(noonUtc + 4 * ha), noon: toLocal(noonUtc) };
}

/** Referentiedag van de sleutelstanden (dayclock): zon op om 6:00, onder om 21:00. */
export const REF_RISE = 6, REF_SET = 21;

/**
 * Kloktijd → "referentie-uur": de dag (opkomst..ondergang) wordt lineair op 6..21 gelegd en de nacht op 21..30, zodat
 * de sleutelstanden (dageraad, gouden uur, schemer, ...) en de raamverlichting met de echte zonsop- en ondergang
 * meeschuiven.
 */
export function refHours(hours, rise, set) {
  const h = ((hours % 24) + 24) % 24;
  const dayLen = set - rise;
  if (h >= rise && h <= set) return REF_RISE + (h - rise) / dayLen * (REF_SET - REF_RISE);
  const n = h > set ? h - set : h + 24 - set;
  const r = REF_SET + n / (24 - dayLen) * (24 - (REF_SET - REF_RISE));
  return r % 24;
}

/** Alles voor één speldag: datum, opkomst/ondergang, zonnestand en referentie-uur op kloktijd. */
export function createSunDay(date, loc = GRONINGEN) {
  const { rise, set, noon } = sunTimes(date, loc);
  return {
    date, rise, set, noon,
    sun: (hours) => solarPosition(date, hours, loc),
    ref: (hours) => refHours(hours, rise, set),
  };
}
