import { weekdayOf, isHoliday } from './dayType.js';

/**
 * Warenmarkt Vismarkt/Grote Markt: dinsdag, vrijdag en zaterdag 9:00-17:00 (Marktverordening gemeente Groningen,
 * CVDR652586; spike: spikes/markten). Opbouw tot 3 u voor opening, afbouw tot 1,5 u na sluiting: de kramen staan
 * dan nog op het plein. Feestdagen: geen markt. Donderdag (alleen trottoirs) en zondag (pilot) tellen niet mee.
 */
export const MARKET_DAYS = Object.freeze([2, 5, 6]); // 0 = zondag
export const MARKET_OPEN = 9;
export const MARKET_CLOSE = 17;
export const MARKET_SETUP_H = 3;
export const MARKET_TEARDOWN_H = 1.5;

/** Is het een marktdag voor speldatum {y, m, d}? */
export const isMarketDay = (date) => !!date && MARKET_DAYS.includes(weekdayOf(date)) && !isHoliday(date);

/** Staat de markt open voor publiek (9-17 u op een marktdag)? */
export const isMarketOpenAt = (date, hours) => isMarketDay(date) && hours >= MARKET_OPEN && hours < MARKET_CLOSE;

/**
 * Speldatum/-uur voor 'Ga erheen' naar de warenmarkt: nu als de markt open is, anders de eerstvolgende marktdag om 10:00
 * (vandaag als dat nog kan, d.w.z. vóór 10 u op een marktdag). Geeft `null` als er niets hoeft te veranderen.
 */
export function nextMarketVisit(date, hours, addDays) {
  if (isMarketOpenAt(date, hours)) return null;
  let d = date;
  const todayOk = isMarketDay(date) && hours < 10;
  if (!todayOk) { d = addDays(d, 1); for (let i = 0; i < 14 && !isMarketDay(d); i++) d = addDays(d, 1); }
  return { date: d, hours: 10 };
}

/** Staan de kramen op het plein (speldatum {y,m,d}, speluur 0..24)? */
export function marketStandsAt(date, hours) {
  return isMarketDay(date) && hours >= MARKET_OPEN - MARKET_SETUP_H && hours < MARKET_CLOSE + MARKET_TEARDOWN_H;
}
