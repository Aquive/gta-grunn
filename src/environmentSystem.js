// EnvironmentSystem: dagcyclus/klok/dagtype, zon/licht/lucht/mist, weer/sneeuw/wind, kerstsfeer-knop en het straatleven
// dat de klok volgt. Uit main.js gehaald (stap 2 van 'main.js opknippen', fix-refactor-env-report.md); gedrag ongewijzigd.
// Pure delen: lib/streetLife.js (straatleven, weerkeuze). Gebruik in main.js:
//   const { hemi, ambient, sun } = createAtmosphere(scene);            // scene-achtergrond, mist, lampen
//   const { regenNieuw, weerKeuze, options } = weatherSetup(...); createWeather(..., options)   (in main, zelfde plek)
//   const env = createEnvironmentSystem({...});                        // lucht, dagcyclus, sneeuw, wind, dagtype
//   per frame: env.handleInput(input, flash) · env.update(dt) · env.lateUpdate(dt, { camera, paused, safe })
import * as THREE from 'three';
import { SHADOW_ONLY } from './layers.js';
import { createSky } from './sky.js';
import { createDayCycle } from './daycycle.js';
import { createSnow } from './snow.js';
import { createWind } from './wind.js';
import { dayTypeOf } from './lib/dayType.js';
import { hourlyFor } from './lib/busFleet.js';
import { kerstStartHours } from './lib/kerstsfeer.js';
import { weatherForDate } from './lib/rain.js';
import { rainOnDate } from './lib/season.js';
import { formatClock } from './lib/dayclock.js';
import { createStreetLife } from './lib/streetLife.js';
import { t } from './strings.js';

/** Achtergrond, mist en de drie lampen (hemi, ambient, zon met schaduwinstellingen). Zelfde volgorde als voorheen in main.js. */
export function createAtmosphere(scene) {
  scene.background = new THREE.Color('#b8c6d4');
  scene.fog = new THREE.Fog('#b8c6d4', 350, 1100);
  const hemi = new THREE.HemisphereLight('#dfe8f2', '#8a7f72', 2.6), ambient = new THREE.AmbientLight('#ffffff', 0.5);
  scene.add(hemi, ambient);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.4);
  sun.position.set(-180, 220, 140); // laag in het zuidwesten: zijlicht op gevels
  sun.castShadow = true;
  sun.shadow.camera.layers.enable(SHADOW_ONLY); // verborgen speler in fiets-FP werpt nog schaduw
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -250;
  sun.shadow.camera.right = sun.shadow.camera.top = 250;
  sun.shadow.camera.far = 1200;
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2;
  sun.shadow.blurSamples = 8;
  scene.add(sun, sun.target);
  return { hemi, ambient, sun };
}

/**
 * deps: { scene, renderer, skyEnv, hemi, ambient, sun, carMesh, litMaterials, searchWithDate,
 *         weather, weerKeuze, dayType (startdagtype), fleetLabels, traffic }
 * → { sky, day, snow, wind, weather, dayType, update(dt), lateUpdate(dt, ctx), handleInput(input, flash),
 *     applyStartHours(...), followDateWeather(), attachStreetLife(deps), registerToggles(vv), addSnowButton(...), addKerstButton(...) }
 */
export function createEnvironmentSystem({ scene, renderer, skyEnv, hemi, ambient, sun, carMesh, litMaterials, searchWithDate, weather, weerKeuze, dayType, fleetLabels, traffic }) {
  const sky = createSky(scene, renderer, skyEnv); const day = createDayCycle(scene, { hemi, ambient, sun, carMesh }, litMaterials, searchWithDate);
  let gameDayType = dayType, streetLife = null;
  day.onDayChange((date) => { gameDayType = dayTypeOf(date); streetLife?.reset(); traffic.setBusFrequencies(hourlyFor(fleetLabels, gameDayType)); }); // na middernacht: volgend dagtype (drukte, buskeertijden; abri-borden lezen gameDayType via getter)
  const snow = createSnow({ scene, hemi, date: () => day.date }); // sneeuw (src/snow.js): laag, vlokken, sfeer; menu + ?sneeuw=1|0
  const wind = createWind(); // stadswind (wind.js): wapperende luifels, vlaggetjes, parasols; sterkte volgt het weer; ?wind=0 = stil
  const windReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    sky, day, snow, wind, weather,
    /** Dagtype van de speldatum ('wk'|'sa'|'su'; lib/dayType.js), volgt middernacht. */
    get dayType() { return gameDayType; },
    /** Starttijd: dev-hervatten (zonder ?time=), daarna kerst expliciet aan → winteravond (18:30). */
    applyStartHours({ resume, q, kerstMode }) {
      if (resume && !q.has('time')) day.hours = resume.hours;
      { const start = kerstStartHours({ mode: kerstMode, hasTime: q.has('time') || q.has('hours'), resumed: !!resume }); if (start != null) day.hours = start; } // kerst expliciet aan: begin op een winteravond (18:30)
    },
    /** Weer volgt de speldatum na middernacht (alleen zonder ?weer=). */
    followDateWeather() { if (!weerKeuze.forced) day.onDayChange((date) => weather.setMode(weatherForDate(date, rainOnDate))); },
    /** Straatleven volgt de klok (lib/streetLife.js); deps: { hud, shopHours, stoepborden, market, kerstmarkt, traffic, peds, levendOff }. */
    attachStreetLife(deps) { streetLife = createStreetLife({ ...deps, day, scene, dayType: () => gameDayType }); return streetLife; },
    /** Toetsen T (dagcyclus) en J (weer). */
    handleInput(input, flash) {
      if (input.consumeDayCycle()) day.toggle();
      if (input.consumeWeather()) { const m = weather.toggle(); if (typeof m === 'string') flash(t(`weer.${m}`), 1200); }
    },
    /** Vroeg in de frame (na audio, vóór bruggen): lucht en dagcyclus. */
    update(dt) { sky.update(dt); day.update(dt); },
    /** Laat in de frame (na treinen/perron): straatleven, weer, sneeuw, wind; elk in een eigen safe()-blok (zelfde namen als voorheen). */
    lateUpdate(dt, { camera, paused, safe }) {
      if (streetLife) safe('straatleven', streetLife.step);
      safe('weer', () => weather.update(dt, camera)); safe('sneeuw', () => snow.update(dt)); safe('wind', () => wind.update(paused ? 0 : dt, windReduced));
    },
    /** Vervoer-/doen-schakelaars voor weer en tijd. */
    registerToggles(vvToggles) {
      vvToggles.weer = { cycle: () => weather.toggle(), label: () => t(`weer.${weather.mode}`) };
      vvToggles.tijd = { cycle: () => day.toggle(), label: () => `Tijd: ${formatClock(day.hours)}` };
    },
    addSnowButton(menu, vvToggles) {
      const b = menu.addButton('Sneeuw', () => { snow.cycle(); b.textContent = snow.label(); }); b.textContent = snow.label(); vvToggles.sneeuw = { cycle: () => { snow.cycle(); b.textContent = snow.label(); }, label: () => snow.label() };
    },
    /** Grote aan/uit-schakelaars Sneeuw en Kerst in de hoofd-UI (#gg-actions); Kerst = kerstsfeer + kerstmarkt samen. */
    addSeasonToggles(kerstsfeer, kerstmarkt) {
      const actions = document.getElementById('gg-actions'); if (!actions) return;
      // eigen groep links boven (onder klok/fps): in de actiebalk rechts liepen ze over de missiekaart heen
      let bar = document.getElementById('gg-season');
      if (!bar) { bar = document.createElement('div'); bar.id = 'gg-season'; actions.parentElement.appendChild(bar); }
      const mk = (cls, icon, naam, isOn, flip) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = `season ${cls}`;
        const sync = () => { const on = isOn(); b.setAttribute('aria-pressed', String(on)); b.innerHTML = `<span class="ico">${icon}</span>${naam}<span class="state">${on ? 'aan' : 'uit'}</span>`; };
        b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); flip(); sync(); });
        sync(); setInterval(sync, 1000); // ook bijwerken als het menu of de datum de stand verandert
        return b;
      };
      const kerstOn = () => kerstsfeer.active || !!kerstmarkt?.active;
      // markt volgt een vaste keuze (aan/uit) van de kerstsfeer, ook na herladen; ?kerstmarkt= gaat voor
      if (kerstsfeer.mode !== 'auto' && !new URLSearchParams(location.search).has('kerstmarkt')) kerstmarkt?.setForced(kerstsfeer.mode === 'aan');
      bar.prepend(
        mk('snow', '❄', 'Sneeuw', () => snow.on, () => snow.toggle()),
        mk('kerst', '🎄', 'Kerst', kerstOn, () => { const on = !kerstOn(); kerstsfeer.setMode(on ? 'aan' : 'uit'); kerstmarkt?.setForced(on); }),
      );
    },
    /** Kerstsfeer: auto (27 nov–6 jan) / aan / uit, onthouden in localStorage; ?kerst=1|0 gaat voor. */
    addKerstButton(menu, vvToggles, kerstsfeer) {
      const label = () => `${t('menu.kerst')}: ${t(`kerst.${kerstsfeer.mode}`)}`;
      const kb = menu.addButton('menu.kerst', () => { kerstsfeer.cycle(); kb.textContent = label(); });
      kb.textContent = label();
      vvToggles.kerstsfeer = { cycle: () => { kerstsfeer.cycle(); kb.textContent = label(); }, label };
    },
  };
}
