// Dag-nachtcyclus: sleutelstanden (pure data), klok (src/lib/dayclock.js), interpolatie en de koppeling met lichten, mist en ramen.
import { parseClock, modeAtHour, lightState, wrapHours, NAMED_TIMES, skyDirs, LOW_SUN_SKY, LOW_SUN_SUN } from './lib/dayclock.js';
import { parseDateParam, createSunDay, addDays } from './lib/sun.js';
import { seasonAt } from './lib/season.js';
import { shadowFrustum } from './lib/shadowFrustum.js';
import { WINDOW_UNIFORMS, VEG_UNIFORMS, SEASON_UNIFORMS } from './materials.js';
import { parseAvond, warmSunHex, liftHex, NIGHT_SKY_LIFT } from './lib/avondlicht.js';
import { parseLicht, CITY_LIGHT } from './lib/cityLight.js';
import { luchtOn, skyLight, moonAt, moonStrength, cloudCoverFor, cloudThickness, NIGHT, moonWeightAtSun, siderealRad, gameMs } from './lib/lucht.js';

/** Versterking zonder tonemapping tot de sky er een zet (skyLucht.js LDR_GAIN). */
const LUCHT_GAIN_DEFAULT = 0.55;
const toHex = (c) => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('');

export const MODE_NAMES = ['day', 'evening', 'night'];

export const MODES = {
  day: {
    skyTop: '#7fa7d0', skyHorizon: '#dfe6ec', fog: '#b8c6d4', fogNear: 350, fogFar: 1100,
    hemiSky: '#dfe8f2', hemiGround: '#8a7f72', hemiIntensity: 2.6, ambientIntensity: 0.5,
    sunColor: '#fff1dc', sunIntensity: 2.4, sunOffset: [-180, 220, 140],
    lit: 0, windows: 0, env: 0.6, head: 0, cloud: '#ffffff', cloudOpacity: 0.85,
    stars: 0, veg: 1,
  },
  evening: {
    skyTop: '#4a5f8f', skyHorizon: '#f3a46b', fog: '#c98f72', fogNear: 300, fogFar: 1000,
    hemiSky: '#f0c7a0', hemiGround: '#5a4a48', hemiIntensity: 1.4, ambientIntensity: 0.35,
    sunColor: '#ff9a55', sunIntensity: 2.0, sunOffset: [-300, 80, 200],
    lit: 0.7, windows: 0.35, env: 0.35, head: 0.6, cloud: '#ffb98a', cloudOpacity: 0.8,
    stars: 0.15, veg: 0.72,
  },
  night: {
    skyTop: '#05080f', skyHorizon: '#1c2a44', fog: '#0d1626', fogNear: 200, fogFar: 750,
    hemiSky: '#5f7bb0', hemiGround: '#1a1e28', hemiIntensity: 0.4, ambientIntensity: 0.18,
    sunColor: '#9db4ff', sunIntensity: 0.35, sunOffset: [150, 200, -120],
    lit: 0.8, windows: 0.8, env: 0.12, head: 1, cloud: '#2a3448', cloudOpacity: 0.5,
    stars: 1, veg: 0.5,
  },
  dawn: {
    skyTop: '#5d6f9c', skyHorizon: '#f4a98e', fog: '#d9a590', fogNear: 280, fogFar: 950,
    hemiSky: '#f2c4b0', hemiGround: '#5a4e50', hemiIntensity: 1.2, ambientIntensity: 0.3,
    sunColor: '#ffb27a', sunIntensity: 1.8, sunOffset: [300, 70, 100],
    lit: 0.1, windows: 0.12, env: 0.3, head: 0.5, cloud: '#f7b3a0', cloudOpacity: 0.8,
    stars: 0.1, veg: 0.75,
  },
  golden: {
    skyTop: '#6f95c4', skyHorizon: '#f5d2a0', fog: '#d2b896', fogNear: 330, fogFar: 1050,
    hemiSky: '#f4dcb8', hemiGround: '#7a6c60', hemiIntensity: 2.0, ambientIntensity: 0.42,
    sunColor: '#ffc58a', sunIntensity: 2.3, sunOffset: [-250, 120, 170],
    lit: 0.3, windows: 0.12, env: 0.45, head: 0, cloud: '#ffd9b0', cloudOpacity: 0.82,
    stars: 0, veg: 0.95,
  },
  dusk: {
    skyTop: '#1f2a4f', skyHorizon: '#7a5a6e', fog: '#3a3350', fogNear: 250, fogFar: 850,
    hemiSky: '#8a8ab0', hemiGround: '#2a2630', hemiIntensity: 0.8, ambientIntensity: 0.25,
    sunColor: '#c9a4c0', sunIntensity: 0.9, sunOffset: [-200, 40, 100],
    lit: 0.8, windows: 0.65, env: 0.2, head: 1, cloud: '#4a4260', cloudOpacity: 0.55,
    stars: 0.55, veg: 0.6,
  },
};

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

function lerpValue(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  if (typeof a === 'string') {
    const ca = hexToRgb(a), cb = hexToRgb(b);
    return rgbToHex(ca.map((v, i) => v + (cb[i] - v) * t));
  }
  if (Array.isArray(a)) return a.map((v, i) => v + (b[i] - v) * t);
  return a + (b - a) * t;
}

/** Lineaire interpolatie van twee standen: kleuren ('#rrggbb'), vectoren en getallen; t wordt begrensd op 0..1. */
export function lerpMode(a, b, t) {
  const k = Math.min(1, Math.max(0, t));
  const out = {};
  for (const key of Object.keys(a)) out[key] = lerpValue(a[key], b[key], k);
  return out;
}

/** t01: 0 = dag, 0,5 = avond, 1 = nacht. */
export function modeAt(t01) {
  const t = Math.min(1, Math.max(0, t01)) * 2;
  return t < 1 ? lerpMode(MODES.day, MODES.evening, t) : lerpMode(MODES.evening, MODES.night, t - 1);
}

/** `?time=night|evening|day`; alles anders = day. */
export function parseTimeParam(search) {
  const v = new URLSearchParams(search).get('time');
  return MODE_NAMES.includes(v) ? v : 'day';
}

const SKIP_SPEED = 4; // speluren per echte seconde tijdens een T-sprong (3 uur = 0,75 s)
const APPLY_STEP = 0.004; // speluren; pas stand opnieuw toe bij zoveel tijdsverloop (kleiner is onzichtbaar)

/**
 * Schaduwcamera van de zon afstemmen op de lichthoogte (lib/shadowFrustum.js): frustum, diepte, bias, normalBias en
 * de sterkte (uitdoven onder ~3,5°). Alleen als de lichtrichting verandert (elke 2 speelminuten).
 */
function applySunShadow(sun, light, biasSign) {
  const sh = sun.shadow;
  if (!sh?.camera) return;
  const f = shadowFrustum(light.elev, Math.hypot(...light.offset), sh.mapSize?.x ?? 2048, sun.userData?.groundR); // groundR: schaduwcache (src/shadowCache.js)
  const cam = sh.camera;
  cam.left = f.left; cam.right = f.right; cam.top = f.top; cam.bottom = f.bottom;
  cam.near = f.near; cam.far = f.far;
  cam.updateProjectionMatrix?.();
  sh.bias = biasSign * f.bias;
  sh.normalBias = f.normalBias;
  sh.intensity = light.shadow;
}

export function createDayCycle(scene, lights, materials = [], search = typeof location === 'undefined' ? '' : location.search) {
  const { hemi, ambient, sun, carMesh } = lights;
  const clock = parseClock(search);
  let date = parseDateParam(search);
  const avond = parseAvond(search); // Leuvens avondlicht (lib/avondlicht.js): warmere lage zon, blauwere nachthemel; ?avond=0 = oud
  const licht = parseLicht(search); // stadslichtkaart (lib/cityLight.js): 's nachts minder hemellicht, de lampen dragen het beeld; ?licht=0 = oud
  const lucht = luchtOn(search); // fysische lucht (lib/lucht.js, skyLucht.js); ?lucht=0 = MODES-licht
  const withMoon = (sd) => (lucht ? { ...sd, moon: (h) => moonAt(sd.date, h), moonWeight: moonWeightAtSun } : sd);
  let sunDay = withMoon(createSunDay(date));
  let cover = cloudCoverFor(date, search), appliedRain = 0, appliedGain = NaN;
  const biasSign = Math.sign(sun.shadow?.bias || -1); // teken volgt diepte-/schaduwtype (depth.shadowBiasFor)
  let season = seasonAt(date);
  const dayListeners = [];
  function applyDate() { // seizoen en zon van de (nieuwe) speldatum
    season = seasonAt(date);
    SEASON_UNIFORMS.uSeason.value.set(season.autumn, season.bare, season.spring, 0);
    SEASON_UNIFORMS.uGrassTint.value.set(...season.grass);
    scene.userData.sunDay = sunDay;
    scene.userData.season = season;
  }
  applyDate();
  let hours = clock.start, pending = 0, appliedAt = NaN, lightKey = '';
  const modeFor = (h) => modeAtHour(sunDay.ref(h), MODES, lerpMode); // sleutelstanden volgen opkomst/ondergang
  let current = modeFor(hours);
  const emissives = [];
  const headlights = []; // verkeer e.d. met setLights(level)
  const ramp = (m, on) => on * (m.lit / MODES.night.lit);

  /**
   * ?lucht: licht uit de atmosfeer (lib/lucht.js skyLight) i.p.v. de MODES-kleuren: zon door de atmosfeer, maan
   * (echte stand, fase), hemel- en grondlicht alleen via de omgevingsmap (scene.environment, skyLucht.js; hemi en
   * ambient op 0: geen dubbele belichting), stadslicht met de zonsondergang. Schrijft scene.userData.lucht.
   */
  function luchtLight(m, light, dirs) {
    const sunPos = sunDay.sun(hours), mo = sunDay.moon(hours);
    const rain = scene.userData.rain ?? 0;
    appliedRain = rain;
    const gain = scene.userData.luchtGain ?? LUCHT_GAIN_DEFAULT;
    appliedGain = gain;
    const moonK = moonStrength(mo.elev * 180 / Math.PI, mo.illum, cloudThickness(cover, rain));
    const sky = skyLight(sunPos.elev, cover, rain, moonK);
    const w = light.moon ?? 0;
    const c = sky.sun.map((v, j) => v + NIGHT.moonLight[j] * moonK * w * sky.adapt);
    const I = Math.max(c[0], c[1], c[2], 1e-6);
    scene.userData.lucht = {
      sunDir: dirs.sun, moonDir: dirs.moon, moonIllum: mo.illum, moonPhase: mo.phase, cover, sky, day: sky.day,
      lst: siderealRad(gameMs(date, hours)), light: { color: c.map((v) => v / I), intensity: I }, gain,
    };
    return {
      ...m, fog: toHex(sky.fog.map((v) => v * gain)), lit: MODES.night.lit * sky.lamps, head: sky.lamps,
      stars: sky.night, env: gain, sunColor: toHex(c.map((v) => v / I)), sunIntensity: I * gain,
      hemiIntensity: 0, ambientIntensity: 0,
    };
  }

  function apply(m) {
    const light = lightState(hours, sunDay);
    const off = light.offset;
    m = { ...m, sunOffset: off };
    const dirs = skyDirs(hours, sunDay);
    if (lucht) m = luchtLight(m, light, dirs);
    if (avond) { // zon warmer naarmate hij lager staat; nachthemel (zonder ?lucht) blauwer
      const night = Math.min(1, Math.max(0, (m.windows ?? 0) / MODES.night.windows));
      m = { ...m, sunColor: warmSunHex(m.sunColor, light.lowSun) };
      if (!lucht) m.hemiSky = liftHex(m.hemiSky, NIGHT_SKY_LIFT, night * 0.5);
    }
    current = m;
    appliedAt = hours;
    scene.userData.dayMode = m;
    scene.userData.dayHours = hours;
    scene.userData.skyDirs = dirs;
    scene.userData.light = light;
    WINDOW_UNIFORMS.uHour.value = sunDay.ref(hours); // ramen gaan aan met de schemering, niet op de klok
    const key = off.join();
    if (key !== lightKey) { lightKey = key; applySunShadow(sun, light, biasSign); }
    VEG_UNIFORMS.uVegLight.value = m.veg ?? 1;
    if (!scene.fog) return;
    scene.background?.set?.(m.fog);
    scene.fog.color.set(m.fog);
    scene.fog.near = m.fogNear; scene.fog.far = m.fogFar;
    if (lucht && scene.fog.color.setRGB) { // HDR-mistkleur (lineair, kan > 1 bij laagstaande zon)
      const f = scene.userData.lucht.sky.fog, g = scene.userData.lucht.gain;
      scene.fog.color.setRGB(f[0] * g, f[1] * g, f[2] * g);
      scene.background?.setRGB?.(f[0] * g, f[1] * g, f[2] * g);
    }
    const dim = nightDim(); appliedDimK = dim; // kerstsfeer aan: 's nachts minder omgevingslicht, de versiering draagt het licht
    const sky = (lucht ? 1 : 1 - LOW_SUN_SKY * light.lowSun) * dim; // lage zon: minder hemellicht, anders verdwijnen de lange schaduwen (lucht: zit al in de atmosfeer)
    hemi.color.set(m.hemiSky); hemi.groundColor.set(m.hemiGround); hemi.intensity = m.hemiIntensity * sky;
    ambient.intensity = m.ambientIntensity * sky;
    sun.color.set(m.sunColor); sun.intensity = (lucht ? m.sunIntensity : m.sunIntensity * light.direct * (1 + LOW_SUN_SUN * light.lowSun)) * dim;
    sun.userData.offset?.set(off[0], off[1], off[2]);
    scene.environmentIntensity = m.env * dim;
    for (const mat of materials) mat.emissiveIntensity = m.lit;
    for (const e of emissives) e.material.emissiveIntensity = ramp(m, e.on);
    carMesh?.setLights(m.head);
    for (const h of headlights) h.setLights(m.head);
  }
  let appliedDimK = 1;
  /** 1 = geen dimming; scene.userData.nightDim (0..1, gezet door kerstsfeer.js) × nachtwaarde van de huidige stand. */
  function nightDim() {
    const d = 1 - (1 - (scene.userData.nightDim ?? 0)) * (1 - (licht ? CITY_LIGHT.nightDim : 0)); // kerst × stadslicht
    if (!d || !current) return 1;
    return 1 - d * Math.min(1, Math.max(0, (current.windows ?? 0) / MODES.night.windows));
  }
  /** Regen of tonemapping (gain) veranderde sinds de laatste stand. */
  function luchtStale() {
    if (Math.abs(nightDim() - appliedDimK) > 0.01) return true;
    if (!lucht) return false;
    return Math.abs((scene.userData.rain ?? 0) - appliedRain) > 0.03 || (scene.userData.luchtGain ?? LUCHT_GAIN_DEFAULT) !== appliedGain;
  }
  apply(current);

  /** Spoelt `h` speluren vooruit met een snelle overgang (opeenvolgende sprongen tellen op). */
  function skip(h) { pending += h; }

  return {
    get mode() { // dichtstbijzijnde vaste stand (compat)
      return current.windows > 0.6 ? 'night' : current.windows > 0.2 ? 'evening' : 'day';
    },
    get hours() { return wrapHours(hours); },
    get frozen() { return clock.frozen; },
    set hours(h) { hours = wrapHours(h); pending = 0; apply(modeFor(hours)); },
    /** Speldatum {y, m, d} (`?date=YYYY-MM-DD`, standaard vandaag) met zonsopkomst/-ondergang (kloktijd-uren). */
    get date() { return date; },
    /** Zet de speldatum (bv. naar de eerstvolgende marktdag); zon, seizoen, bewolking en dagluisteraars volgen. */
    setDate(next) {
      if (!next || (next.y === date.y && next.m === date.m && next.d === date.d)) return;
      date = { y: next.y, m: next.m, d: next.d }; sunDay = withMoon(createSunDay(date)); cover = cloudCoverFor(date, search); applyDate();
      for (const cb of dayListeners) cb(date);
      apply(modeFor(hours));
    },
    get sunDay() { return sunDay; },
    /** Roept `cb(date)` aan zodra de speldatum na middernacht doorschuift (dagtype, drukte). */
    onDayChange(cb) { dayListeners.push(cb); },
    get season() { return season; },
    /** Extra emissive materiaal (bv. lantaarnkoppen): emissiveIntensity gaat 0 (dag) -> onIntensity (nacht). */
    registerEmissive(material, onIntensity) {
      emissives.push({ material, on: onIntensity });
      material.emissiveIntensity = ramp(current, onIntensity);
    },
    /** Object met setLights(0..1) (bv. de verkeersmeshes): krijgt dezelfde koplampstand als de spelerauto. */
    registerHeadlights(obj) {
      headlights.push(obj);
      obj.setLights(current.head);
    },
    skip,
    /** Toets T: 3 uur vooruit. */
    toggle() { skip(3); },
    /** Spring naar de volgende vaste kloktijd (13:00, 20:30, 23:30). */
    nextNamed() {
      const list = Object.values(NAMED_TIMES);
      const at = wrapHours(hours + pending);
      const next = list.find((t) => t > at + 1e-6) ?? list[0];
      skip(wrapHours(next - at));
    },
    /** Bewolkingsgraad 0..1 (?lucht; standaard per speldatum, `?wolken=`). */
    get cover() { return cover; },
    set cover(v) { cover = Math.min(1, Math.max(0, v)); apply(modeFor(hours)); },
    update(dt) {
      if (clock.hoursPerSecond === 0 && pending <= 1e-9 && (lucht || licht || scene.userData.nightDim != null) && luchtStale()) apply(modeFor(hours)); // stilstaande klok: regen/tonemapping toch volgen
      let adv = clock.hoursPerSecond * dt;
      if (pending > 1e-9) {
        const step = Math.min(pending, SKIP_SPEED * dt);
        pending -= step; adv += step;
      }
      if (!adv) return;
      const raw = hours + adv, days = Math.floor(raw / 24); // voorbij 24:00: de speldatum schuift door
      hours = wrapHours(raw);
      if (days > 0) {
        date = addDays(date, days); sunDay = withMoon(createSunDay(date)); cover = cloudCoverFor(date, search); applyDate();
        for (const cb of dayListeners) cb(date);
      }
      const d = Math.abs(hours - appliedAt);
      if (d >= APPLY_STEP || 24 - d < APPLY_STEP || adv >= APPLY_STEP) apply(modeFor(hours));
      else if ((lucht || licht || scene.userData.nightDim != null) && luchtStale()) apply(modeFor(hours));
    },
  };
}
