// Dagtype van de speldatum (puur): werkdag (wk), zaterdag (sa) of zondag/feestdag (su) voor de dienstregeling,
// de busfrequentie en de drukte op straat. Nederlandse feestdagen met zondagdienst tellen als zondag.
import { wrapHours } from './dayclock.js';

/** Eerste paasdag (Gregoriaans, anonymous algorithm) als {m, d}. */
export function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return { m: mo, d: da };
}

const dayNumber = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 86400000);
/** 0 = zondag .. 6 = zaterdag. */
export const weekdayOf = ({ y, m, d }) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

/** Feestdagen met zondagdienst in jaar `y`, als dagnummers (UTC-dagen): nieuwjaar, Pasen (2 dagen), Koningsdag, Hemelvaart, Pinksteren (2 dagen), Kerst (2 dagen). */
export function holidayDays(y) {
  const e = easterSunday(y), easter = dayNumber(y, e.m, e.d);
  const king = new Date(Date.UTC(y, 3, 27)).getUTCDay() === 0 ? 26 : 27; // valt 27 april op zondag, dan 26 april
  return new Set([dayNumber(y, 1, 1), easter, easter + 1, dayNumber(y, 4, king), easter + 39, easter + 49, easter + 50, dayNumber(y, 12, 25), dayNumber(y, 12, 26)]);
}

export const isHoliday = ({ y, m, d }) => holidayDays(y).has(dayNumber(y, m, d));

/** 'wk' | 'sa' | 'su' voor de speldatum {y, m, d}. */
export function dayTypeOf(date) {
  if (!date) return 'wk';
  const w = weekdayOf(date);
  if (w === 0 || isHoliday(date)) return 'su';
  return w === 6 ? 'sa' : 'wk';
}

/** Terugvalfactor op de werkdagfrequentie als de GTFS voor dit dagtype geen ritten voor de lijn heeft. */
export const DAY_FREQ_FALLBACK = { wk: 1, sa: 0.8, su: 0.5 };

const curve = (keys, hours) => {
  const h = wrapHours(hours);
  if (h <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (h <= keys[i][0]) { const [h0, v0] = keys[i - 1], [h1, v1] = keys[i]; return v0 + (v1 - v0) * (h - h0) / (h1 - h0); }
  }
  return keys[keys.length - 1][1];
};

// Drukte-factoren (0..1, de pools in pedestrians/traffic hebben 1 als plafond; werkdag = 1 is het plafond).
// Zaterdag: 's ochtends rustig, overdag in de binnenstad volle sterkte (winkelen), geen spits; zondag: ochtend
// uitgestorven, middag rustig, avond iets drukker door terugkeerders.
const PED = { sa: [[0, 0.8], [8, 0.6], [11, 1], [17, 1], [20, 0.85], [24, 0.8]], su: [[0, 0.7], [9, 0.4], [12, 0.6], [14, 0.8], [17, 0.75], [21, 0.6], [24, 0.6]] };
const CAR = { sa: [[0, 0.9], [8, 0.65], [11, 0.95], [17, 0.95], [20, 0.9], [24, 0.9]], su: [[0, 0.9], [9, 0.5], [12, 0.6], [15, 0.75], [18, 0.75], [21, 0.65], [24, 0.65]] };
const BIKE = { sa: [[0, 0.9], [8, 0.55], [11, 0.9], [17, 0.9], [24, 0.85]], su: [[0, 0.9], [9, 0.4], [13, 0.65], [17, 0.65], [24, 0.55]] };

/** Weekendfactoren {ped, car, bike} (1 op een werkdag) voor `dayType` op speluur `hours`. */
export function weekdayLife(dayType, hours) {
  if (dayType !== 'sa' && dayType !== 'su') return { ped: 1, car: 1, bike: 1 };
  return { ped: curve(PED[dayType], hours), car: curve(CAR[dayType], hours), bike: curve(BIKE[dayType], hours) };
}

/** Ritten per uur (7-19 u, eerste halte in het gebied) van een richting op `dayType`; null als de GTFS dat dagtype niet voor deze richting heeft. */
export function dirPerHour(dir, dayType) {
  const enc = dir?.t?.[dayType]?.[0];
  if (!enc) return null;
  let s = 0, n = 0;
  for (const dl of enc) { s += dl; if (s >= 420 && s < 1140) n++; }
  return Math.round((n / 12) * 10) / 10;
}

/**
 * Ritten per uur van een lijnrichting op `dayType`: echte ritten uit de GTFS als de lijn dat dagtype heeft (een richting zonder ritten
 * rijdt dan niet), anders de werkdagfrequentie × `DAY_FREQ_FALLBACK`.
 */
export function perHourOn(line, dir, dayType) {
  if (dayType === 'wk' || !line || !dir) return dir?.perHour ?? null;
  const own = dirPerHour(dir, dayType);
  if (own != null) return own;
  if (line.dirs.some((d) => dirPerHour(d, dayType) != null)) return 0;
  return dir.perHour == null ? null : Math.round(dir.perHour * DAY_FREQ_FALLBACK[dayType] * 10) / 10;
}
