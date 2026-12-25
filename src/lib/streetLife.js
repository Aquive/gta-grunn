// Straatleven en weerkeuze, puur (geen three): uit main.js gehaald voor de EnvironmentSystem (src/environmentSystem.js).
// Gedrag is exact het oude; tests/streetLife.test.js vergelijkt met de letterlijke oude code.
import { formatClock, pedestrianDensity, trafficDensity, bikeDensity, busDensity } from './dayclock.js';
import { nightOf } from './crowd.js';
import { weekdayLife } from './dayType.js';
import { marketStandsAt } from './marketSchedule.js';
import { rushFactor } from './levend.js';
import { parseWeer } from './rain.js';
import { rainOnDate } from './season.js';
import { parseDateParam } from './sun.js';

/** Weekdag (0 = zondag) van een speldatum {y, m, d}. */
export const gameDow = (d) => new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay();

/**
 * Straatleven volgt de klok: iets minder voetgangers en verkeer 's nachts (stappen van 0,05 tegen onnodig herplaatsen).
 * deps: { day ({hours, date}), dayType() → 'wk'|'sa'|'su', scene, hud, shopHours, stoepborden, market, kerstmarkt, traffic, peds, levendOff }
 * → { step(), reset() } — reset() na een dagwissel (volgende step herberekent de dichtheden).
 */
export function createStreetLife({ day, dayType, scene, hud, shopHours, stoepborden, market, kerstmarkt, traffic, peds, levendOff }) {
  let lifeStep = -1;
  function step() {
    const gameDayType = dayType();
    hud.setClock(formatClock(day.hours));
    if (shopHours.update(day.date, day.hours, gameDayType)) stoepborden.setOpen(); // stoepborden weg als de zaak dicht is
    market.setOpen(marketStandsAt(day.date, day.hours)); // kramen alleen di/vr/za (opbouw 6:00 - afbouw 18:30)
    market.hideStallsIn(kerstmarkt.zone, kerstmarkt.active); // Winterstad haalt de gewone kramen van de Grote Markt weg
    const wl = weekdayLife(gameDayType, day.hours); // za/zo (en feestdagen): rustiger ochtend, zondag stiller (lib/dayType.js)
    traffic.setLifeDensity({ bike: bikeDensity(day.hours) * wl.bike, bus: busDensity(day.hours) });
    const n = Math.round(nightOf(scene.userData.dayMode) * 20), key = n * 100 + Math.round(wl.ped * 20) + Math.round(rushFactor(day.hours, gameDow(day.date)) * 50) * 100000;
    if (key === lifeStep) return;
    lifeStep = key;
    peds.sim.density = pedestrianDensity(n / 20) * wl.ped * (levendOff ? 1 : rushFactor(day.hours, gameDow(day.date)));
    traffic.setDensity(trafficDensity(n / 20) * wl.car);
  }
  return { step, reset() { lifeStep = -1; } };
}

/**
 * Weerkeuze bij het opstarten (Regen & natte stad, src/rainExtras.js): ?weer=regen|buien|droog, zonder = per speldatum;
 * ?regen=0 = oud weer (A/B, ?weather=rain|auto). → { regenNieuw, weerKeuze, options } (options gaat naar createWeather).
 */
export function weatherSetup(search, searchWithDate) {
  const q = new URLSearchParams(search);
  const regenNieuw = q.get('regen') !== '0', weerKeuze = parseWeer(search, parseDateParam(searchWithDate), rainOnDate);
  const options = regenNieuw ? { mode: weerKeuze.mode } : { nieuw: false, rain: q.get('weather') === 'rain' || (q.get('weather') === 'auto' && rainOnDate(parseDateParam(searchWithDate))) }; // weather=auto: regenkans per maand (lib/season.js)
  return { regenNieuw, weerKeuze, options };
}
