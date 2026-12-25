import { describe, it, expect } from 'vitest';
import { createStreetLife, gameDow, weatherSetup } from '../src/lib/streetLife.js';
import { formatClock, pedestrianDensity, trafficDensity, bikeDensity, busDensity } from '../src/lib/dayclock.js';
import { nightOf } from '../src/lib/crowd.js';
import { weekdayLife, dayTypeOf } from '../src/lib/dayType.js';
import { marketStandsAt } from '../src/lib/marketSchedule.js';
import { rushFactor } from '../src/lib/levend.js';
import { parseWeer } from '../src/lib/rain.js';
import { rainOnDate } from '../src/lib/season.js';
import { parseDateParam } from '../src/lib/sun.js';

// De oude main.js-code, letterlijk (vóór de EnvironmentSystem), met de gedeelde lets als parameters.
function oldStreetLifeFactory(env) {
  const { day, scene, hud, shopHours, stoepborden, market, kerstmarkt, traffic, peds, q } = env;
  const gameDow0 = (d) => new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay();
  let lifeStep = -1;
  function streetLife() {
    const gameDayType = env.gameDayType;
    hud.setClock(formatClock(day.hours));
    if (shopHours.update(day.date, day.hours, gameDayType)) stoepborden.setOpen();
    market.setOpen(marketStandsAt(day.date, day.hours));
    market.hideStallsIn(kerstmarkt.zone, kerstmarkt.active);
    const wl = weekdayLife(gameDayType, day.hours);
    traffic.setLifeDensity({ bike: bikeDensity(day.hours) * wl.bike, bus: busDensity(day.hours) });
    const n = Math.round(nightOf(scene.userData.dayMode) * 20), key = n * 100 + Math.round(wl.ped * 20) + Math.round(rushFactor(day.hours, gameDow0(day.date)) * 50) * 100000;
    if (key === lifeStep) return;
    lifeStep = key;
    peds.sim.density = pedestrianDensity(n / 20) * wl.ped * (q.get('levend') === '0' ? 1 : rushFactor(day.hours, gameDow0(day.date)));
    traffic.setDensity(trafficDensity(n / 20) * wl.car);
  }
  return { streetLife, reset: () => { lifeStep = -1; } };
}

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

function makeWorld(log, tag, state) {
  const rec = (name) => (...a) => { log.push([name, ...a]); return name === 'shop' ? state.shopChanged : undefined; };
  return {
    day: state.day,
    scene: { userData: state.userData },
    hud: { setClock: rec('clock') },
    shopHours: { update: rec('shop') },
    stoepborden: { setOpen: rec('stoep') },
    market: { setOpen: rec('marketOpen'), hideStallsIn: rec('hide') },
    kerstmarkt: state.kerstmarkt,
    traffic: { setLifeDensity: (o) => log.push(['life', JSON.stringify(o)]), setDensity: rec('density') },
    peds: { sim: { set density(v) { log.push(['peds', v]); } } },
    tag,
  };
}

describe('createStreetLife', () => {
  for (const levend of ['1', '0']) {
    it(`gelijk aan de oude streetLife (levend=${levend}), 4000 willekeurige stappen`, () => {
      const r = rng(levend === '0' ? 7 : 42);
      const state = { day: { hours: 0, date: { y: 2026, m: 12, d: 24 } }, userData: {}, shopChanged: false, kerstmarkt: { zone: 'z', active: false } };
      const logA = [], logB = [];
      const env = { ...makeWorld(logA, 'A', state), q: new URLSearchParams(`?levend=${levend}`), gameDayType: 'wk' };
      const old = oldStreetLifeFactory(env);
      let dt = 'wk';
      const nu = createStreetLife({ ...makeWorld(logB, 'B', state), dayType: () => dt, levendOff: levend === '0' });
      for (let i = 0; i < 4000; i++) {
        const k = r();
        if (k < 0.6) state.day.hours = (state.day.hours + r() * 0.3) % 24;
        else if (k < 0.7) state.day.hours = r() * 24;
        else if (k < 0.75) { state.day.date = { y: 2026, m: 1 + Math.floor(r() * 12), d: 1 + Math.floor(r() * 28) }; dt = env.gameDayType = dayTypeOf(state.day.date); old.reset(); nu.reset(); }
        state.userData.dayMode = r() < 0.1 ? undefined : { windows: r() };
        state.shopChanged = r() < 0.3;
        state.kerstmarkt.active = r() < 0.5;
        old.streetLife(); nu.step();
      }
      expect(logB).toEqual(logA);
      expect(logA.filter((e) => e[0] === 'peds').length).toBeGreaterThan(50);
    });
  }
  it('gameDow: 25 dec 2026 is een vrijdag', () => { expect(gameDow({ y: 2026, m: 12, d: 25 })).toBe(5); });
});

describe('weatherSetup', () => {
  const old = (search, searchWithDate) => {
    const q = new URLSearchParams(search);
    const regenNieuw = q.get('regen') !== '0', weerKeuze = parseWeer(search, parseDateParam(searchWithDate), rainOnDate);
    return { regenNieuw, weerKeuze, options: regenNieuw ? { mode: weerKeuze.mode } : { nieuw: false, rain: q.get('weather') === 'rain' || (q.get('weather') === 'auto' && rainOnDate(parseDateParam(searchWithDate))) } };
  };
  for (const s of ['', '?weer=regen', '?weer=buien', '?weer=droog', '?weather=rain', '?regen=0', '?regen=0&weather=rain', '?regen=0&weather=auto', '?regen=0&weather=auto&date=2026-11-03', '?date=2026-03-14', '?date=2026-07-02&weer=regen']) {
    it(`gelijk aan de oude code voor '${s}'`, () => {
      const withDate = s.includes('date=') ? s : `${s ? `${s}&` : '?'}date=2026-10-05`;
      expect(weatherSetup(s, withDate)).toEqual(old(s, withDate));
    });
  }
});
