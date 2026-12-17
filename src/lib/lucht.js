// Fysisch gebaseerde lucht (pure logica, geen three): maanefemeride, atmosferische verstrooiing (Rayleigh + Mie,
// enkelvoudig, à la Nishita), zonlicht door de atmosfeer, bewolking, stadslicht en wanneer de omgevingsmap opnieuw moet.
// De GLSL-kant (src/sky.js) gebruikt dezelfde constanten via SCATTER_GLSL.
//
// Maan- en zonefemeride en de bewolkingsbuiging naar leuven.site (bart6114/leuven.site, web/src/engine/sky.ts, MIT).

import { utcOffset, GRONINGEN } from './sun.js';

const RAD = Math.PI / 180;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** `?lucht=0` = oude lucht (canvasverloop, MODES-licht). */
export const luchtOn = (search = typeof location === 'undefined' ? '' : location.search) => new URLSearchParams(search).get('lucht') !== '0';

// --- efemeride ---------------------------------------------------------------------------------------------------

/** UTC-milliseconden van kloktijd `hours` (Nederlandse tijd) op speldatum {y, m, d}. */
export function gameMs(date, hours) {
  return Date.UTC(date.y, date.m - 1, date.d) + (hours - utcOffset(date)) * 3600e3;
}

/**
 * Zon en maan op tijdstip `ms` (UTC) — lage-precisie-efemeride (zon < 0,1°, maan ~0,5°), naar leuven.site.
 * Hoeken in graden; az vanaf het noorden met de klok mee. phase 0 = nieuwe maan, 0,5 = vol; illum = verlicht deel.
 */
export function sunMoon(ms, lat = GRONINGEN.lat, lon = GRONINGEN.lon) {
  const d = ms / 86400000 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 0.00000036 * d) * RAD;
  const lst = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD;
  const hz = (ra, dec) => {
    const H = lst - ra, f = lat * RAD;
    const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
    return { alt: alt / RAD, az: ((az / RAD) % 360 + 360) % 360 };
  };
  const eq = (lam, b) => [Math.atan2(Math.sin(lam) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(lam)),
    Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(lam))];
  const ml = 218.316 + 13.176396 * d, mm = (134.963 + 13.064993 * d) * RAD, mf = (93.272 + 13.22935 * d) * RAD;
  const ll = (ml + 6.289 * Math.sin(mm)) * RAD, mb = 5.128 * Math.sin(mf) * RAD;
  let ph = ((ll - L) / (2 * Math.PI)) % 1;
  if (ph < 0) ph += 1;
  return { sun: hz(...eq(L, 0)), moon: hz(...eq(ll, mb)), phase: ph, illum: (1 - Math.cos(ph * 2 * Math.PI)) / 2 };
}

/** Plaatselijke sterrentijd (rad) op `ms` (UTC) en lengte `lon` (graden): draait de sterrenhemel. */
export const siderealRad = (ms, lon = GRONINGEN.lon) => (((18.697374558 + 24.06570982441908 * (ms / 86400000 - 10957.5)) * 15 + lon) % 360) * RAD;

/** Aandeel maan in de lichtrichting op zonhoogte `sunElev` (rad): 0 met de zon boven 2°, 1 onder −4°. */
export const moonWeightAtSun = (sunElev) => 1 - smooth(-4, 2, sunElev / RAD);

/** Noord-azimut (graden) → spelconventie (rad): 0 = oost, π/2 = zuid (x = oost, z = zuid). */
export const gameAz = (azNorthDeg) => (azNorthDeg - 90) * RAD;

/** Maan op kloktijd `hours` van speldatum `date`: {az, elev} (rad, spelconventie), fase en verlicht deel. */
export function moonAt(date, hours, loc = GRONINGEN) {
  const { moon, phase, illum } = sunMoon(gameMs(date, hours), loc.lat, loc.lon);
  return { az: gameAz(moon.az), elev: moon.alt * RAD, phase, illum };
}

/** Eenheidsrichting (x, y, z) van {az, elev}. */
export const dirOf = ({ az, elev }) => [Math.cos(elev) * Math.cos(az), Math.sin(elev), Math.cos(elev) * Math.sin(az)];

// --- atmosfeer -------------------------------------------------------------------------------------------------

/** Aarde/atmosfeer (m), schaalhoogtes, verstrooiingscoëfficiënten (per m) en Mie-anisotropie. */
export const ATMO = {
  re: 6360e3, ra: 6420e3, hr: 8000, hm: 1200,
  betaR: [5.8e-6, 13.5e-6, 33.1e-6], betaM: 10e-6, mieExt: 1.1, g: 0.76,
  /** ozonabsorptie (volgt hier het Rayleigh-profiel): maakt de schemering en de zenit blauwer */
  betaO: [0.65e-6, 1.881e-6, 0.085e-6],
  /** benadering van meervoudige verstrooiing: enkelvoudig is de hemel ~2-3× te donker t.o.v. de zon */
  skyGain: 2.6,
  /** zonne-instraling buiten de atmosfeer (eenheden: three-lichtsterkte bij AgX-exposure 1) */
  sunE: 10.5,
  eye: 60, // oogpunt boven zeeniveau (m)
};

const HORIZON_WHITEN = 0.55, WHITE_TINT = [0.93, 1, 1.12];
const raySphere = (o, d, r) => { // verste snijpunt (o binnen de bol)
  const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], c = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - r * r;
  return -b + Math.sqrt(Math.max(0, b * b - c));
};

/** Optische diepte (Rayleigh, Mie) van punt `p` langs `d` tot de rand van de atmosfeer; null = aarde in de weg. */
function opticalDepth(p, d, steps) {
  const t = raySphere(p, d, ATMO.ra), seg = t / steps;
  let r = 0, m = 0;
  for (let j = 0; j < steps; j++) {
    const s = (j + 0.5) * seg;
    const h = Math.hypot(p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s) - ATMO.re;
    if (h < 0) return null;
    r += Math.exp(-h / ATMO.hr) * seg; m += Math.exp(-h / ATMO.hm) * seg;
  }
  return [r, m];
}

/** Doorlaatbaarheid [r,g,b] van de atmosfeer voor zonlicht op elevatie `elev` (rad) vanaf het oogpunt. */
export function transmittance(elev, steps = 32) {
  const e = Math.max(elev, -0.5 * RAD);
  const od = opticalDepth([0, ATMO.re + ATMO.eye, 0], [Math.cos(e), Math.sin(e), 0], steps);
  if (!od) return [0, 0, 0];
  return ATMO.betaR.map((b, c) => Math.exp(-((b + ATMO.betaO[c]) * od[0] + ATMO.betaM * ATMO.mieExt * od[1])));
}

/**
 * Hemelradiantie [r,g,b] in richting `dir` met de zon in `sunDir` (eenheidsvectoren, y omhoog): enkelvoudige
 * verstrooiing, `n` stappen langs de kijkstraal en `m` naar de zon. Spiegelt `skyScatter()` in SCATTER_GLSL.
 */
export function scatter(dir, sunDir, n = 16, m = 8) {
  const o = [0, ATMO.re + ATMO.eye, 0];
  const d = [dir[0], Math.max(dir[1], 0), dir[2]];
  const len = Math.hypot(...d); d[0] /= len; d[1] /= len; d[2] /= len;
  const t = raySphere(o, d, ATMO.ra), seg = t / n;
  const mu = d[0] * sunDir[0] + d[1] * sunDir[1] + d[2] * sunDir[2], g = ATMO.g;
  const pR = 3 / (16 * Math.PI) * (1 + mu * mu);
  const pM = 3 / (8 * Math.PI) * ((1 - g * g) * (1 + mu * mu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5));
  let odR = 0, odM = 0;
  const sR = [0, 0, 0], sM = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * seg, p = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
    const h = Math.hypot(...p) - ATMO.re;
    const hr = Math.exp(-h / ATMO.hr) * seg, hm = Math.exp(-h / ATMO.hm) * seg;
    odR += hr; odM += hm;
    const l = opticalDepth(p, sunDir, m);
    if (!l) continue;
    for (let c = 0; c < 3; c++) {
      const a = Math.exp(-((ATMO.betaR[c] + ATMO.betaO[c]) * (odR + l[0]) + ATMO.betaM * ATMO.mieExt * (odM + l[1])));
      sR[c] += a * hr; sM[c] += a * hm;
    }
  }
  const out = [0, 1, 2].map((c) => ATMO.sunE * ATMO.skyGain * (sR[c] * ATMO.betaR[c] * pR + sM[c] * ATMO.betaM * pM));
  // meervoudige verstrooiing maakt de horizon witter/blauwer dan enkelvoudig (dat wordt daar groengeel)
  const k = HORIZON_WHITEN * Math.exp(-d[1] * 8), l = lum(out);
  return out.map((v, c) => v + (l * WHITE_TINT[c] - v) * k);
}


/** GLSL van dezelfde verstrooiing (constanten uit ATMO); `skyScatter(dir, sunDir)` geeft radiantie. */
export const SCATTER_GLSL = (() => {
  const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
  const A = ATMO;
  return /* glsl */`
const float AT_RE = ${f(A.re)}, AT_RA = ${f(A.ra)}, AT_HR = ${f(A.hr)}, AT_HM = ${f(A.hm)}, AT_G = ${f(A.g)};
const vec3 AT_BR = vec3(${A.betaR.map(f).join(', ')});
const vec3 AT_BO = vec3(${A.betaO.map(f).join(', ')});
const float AT_BM = ${f(A.betaM)}, AT_MEXT = ${f(A.mieExt)}, AT_SUNE = ${f(A.sunE)}, AT_EYE = ${f(A.eye)}, AT_GAIN = ${f(A.skyGain)};
float atRay(vec3 o, vec3 d, float r) { float b = dot(o, d), c = dot(o, o) - r * r; return -b + sqrt(max(0.0, b * b - c)); }
vec3 skyScatter(vec3 dir, vec3 sunDir) {
  vec3 o = vec3(0.0, AT_RE + AT_EYE, 0.0);
  vec3 d = normalize(vec3(dir.x, max(dir.y, 0.0), dir.z));
  float t = atRay(o, d, AT_RA), seg = t / 16.0;
  float mu = dot(d, sunDir), g = AT_G;
  float pR = 3.0 / (16.0 * 3.14159265) * (1.0 + mu * mu);
  float pM = 3.0 / (8.0 * 3.14159265) * ((1.0 - g * g) * (1.0 + mu * mu)) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  float odR = 0.0, odM = 0.0; vec3 sR = vec3(0.0), sM = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float s = (float(i) + 0.5) * seg; vec3 p = o + d * s;
    float h = length(p) - AT_RE;
    float hr = exp(-h / AT_HR) * seg, hm = exp(-h / AT_HM) * seg;
    odR += hr; odM += hm;
    float tl = atRay(p, sunDir, AT_RA), sl = tl / 8.0, lR = 0.0, lM = 0.0; bool lit = true;
    for (int j = 0; j < 8; j++) {
      float hl = length(p + sunDir * ((float(j) + 0.5) * sl)) - AT_RE;
      if (hl < 0.0) { lit = false; break; }
      lR += exp(-hl / AT_HR) * sl; lM += exp(-hl / AT_HM) * sl;
    }
    if (!lit) continue;
    vec3 a = exp(-((AT_BR + AT_BO) * (odR + lR) + AT_BM * AT_MEXT * (odM + lM)));
    sR += a * hr; sM += a * hm;
  }
  vec3 c = AT_SUNE * AT_GAIN * (sR * AT_BR * pR + sM * AT_BM * pM);
  float k = ${f(HORIZON_WHITEN)} * exp(-d.y * 8.0), l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return mix(c, l * vec3(${WHITE_TINT.map(f).join(', ')}), k);
}
`;
})();

// --- licht en bewolking ----------------------------------------------------------------------------------------

/** Luminantie (Rec. 709). */
export const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** Kleur `c` richting grijs (k 0..1) en × m (naar leuven.site: bewolking ontkleurt en dempt). */
export const gray = (c, k, m = 1) => { const l = lum(c); return c.map((v, j) => (v + (l * [0.96, 1, 1.05][j] - v) * k) * m); };
/** Dikte van het wolkendek: 0 bij losse wolken, 1 bij een gesloten dek (bewolking ≥ 1) of regen. */
export const cloudThickness = (cover, rain = 0) => Math.max(smooth(0.55, 1, cover), clamp01(rain));

/** Nachtlucht: diep blauw, opgelicht door de stad (lichtvervuiling, warm aan de horizon) en de maan. */
export const NIGHT = {
  zenith: [0.010, 0.015, 0.036], horizon: [0.030, 0.035, 0.058],
  glow: [0.045, 0.031, 0.021], // stadsgloed (natrium/led) aan de horizon en onder de wolken
  moon: [0.012, 0.018, 0.034], // maanlicht in de lucht bij volle maan hoog aan de hemel
  moonLight: [0.10, 0.13, 0.20], // direct maanlicht (three-sterkte bij volle maan, maan hoog)
};

/** 0..1 dag (zon boven ~10°) … nacht (zon onder −4°), naar leuven.site. */
export const dayLevel = (sunElevDeg) => smooth(-4, 10, sunElevDeg);
/** 0..1 nacht: zon onder −10°. */
export const nightLevel = (sunElevDeg) => smooth(0, -10, sunElevDeg);

/**
 * Stadslicht 0..1: komt op tijdens de zonsondergang (zon +3,5° → −3,5°), bij een dik wolkendek ~2,5° eerder
 * (naar leuven.site). Lantaarns, koplampen en lichtreclame volgen dit.
 */
export const lampLevel = (sunElevDeg, thick = 0) => smooth(3.5, -3.5, sunElevDeg + (thick > 0.6 ? -2.5 : 0));

/** Sterkte (0..1) van het maanlicht: hoogte, verlicht deel, bewolking. */
export const moonStrength = (moonElevDeg, illum, thick = 0) => smooth(-2, 12, moonElevDeg) * (0.15 + 0.85 * illum) * (1 - 0.9 * thick);

/**
 * Bewolkingsgraad 0..1 op een speldatum: deterministisch per dag rond een maandgemiddelde (zomer helderder,
 * winter grijzer). `?wolken=0..1` gaat voor; regen = gesloten dek (weather.js).
 */
export const CLOUD_MONTH = [0.62, 0.58, 0.5, 0.4, 0.36, 0.34, 0.36, 0.36, 0.42, 0.5, 0.6, 0.64];
export function cloudCoverFor(date, search = '') {
  const v = Number(new URLSearchParams(search).get('wolken'));
  if (new URLSearchParams(search).has('wolken') && Number.isFinite(v)) return clamp01(v);
  let h = (date.y * 372 + date.m * 31 + date.d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
  const r = (h >>> 0) / 4294967296;
  return clamp01(CLOUD_MONTH[date.m - 1] + (r - 0.5) * 0.4);
}

/**
 * Licht van de lucht bij zonhoogte `sunElev` (rad), bewolking `cover`, regen `rain` (0..1) en maanlicht `moonK`
 * (0..1, moonStrength):
 *  - sun: kleur [r,g,b] × sterkte van het directe zonlicht (three-eenheden, AgX-exposure 1),
 *  - zenith/horizon: hemelradiantie (mist, wolken), ground: radiantie van de grond (onderhelft van de IBL),
 *  - fog: mistkleur (gemiddelde horizon), cloudy: grijs van een gesloten dek,
 *  - nightZen/nightHor/glow/moonSky: nachtlucht-termen voor de shader, lamps: stadslicht 0..1, night, day, thick.
 */
export function skyLight(sunElev, cover = 0.3, rain = 0, moonK = 0) {
  const deg = sunElev / RAD, thick = cloudThickness(cover, rain);
  const sd = [Math.cos(sunElev), Math.sin(sunElev), 0];
  const T = transmittance(Math.max(sunElev, 0.3 * RAD));
  const vis = smooth(-0.8, 1.5, deg); // zonneschijf zakt onder de horizon
  const sunK = (1 - 0.86 * thick) * (1 - 0.35 * smooth(0.3, 0.9, cover) * (1 - thick)); // losse wolken schuiven er soms voor
  const sun = gray(T.map((t) => t * ATMO.sunE * vis), 0.8 * thick, sunK);
  const night = nightLevel(deg), dark = 1 - dayLevel(deg);
  const glow = NIGHT.glow.map((v) => v * dark);
  const moonSky = NIGHT.moon.map((v) => v * moonK);
  const zen0 = scatter([0, 1, 0], sd, 12, 6);
  const side = scatter([0, 0.05, 1], sd, 12, 6), toward = scatter([0.999, 0.05, 0], sd, 12, 6), away = scatter([-0.999, 0.05, 0], sd, 12, 6);
  const hor0 = side.map((v, j) => (2 * v + toward[j] + away[j]) / 4);
  // meervoudige verstrooiing vult de zenit bij lage zon (enkelvoudig wordt die te donker): isotrope, blauwige term
  const fillL = MS_FILL * (lum(zen0) + lum(hor0)) / 2;
  const nightZen = NIGHT.zenith.map((v, j) => v + fillL * FILL_TINT[j]), nightHor = NIGHT.horizon.map((v, j) => v + fillL * FILL_TINT[j]);
  const zen = zen0.map((v, j) => v + nightZen[j] + moonSky[j]);
  const hor = hor0.map((v, j) => v + nightHor[j] + glow[j] + moonSky[j]);
  // bewolking: een gesloten dek is grijs (overdag ~ zo licht als de heldere hemel), 's nachts oranjig van de stad
  const cloudy = gray(hor.map((v, j) => 0.5 * v + 0.5 * zen[j]), 1, 1.1).map((v, j) => v + glow[j] * 1.5);
  const zenith = zen.map((v, j) => v + (cloudy[j] - v) * thick);
  const horizon = hor.map((v, j) => v + (cloudy[j] - v) * thick);
  // grond: albedo ~0,18 × (zon·sin e + hemel); onderhelft van de omgevingsmap
  const sinE = Math.max(0, Math.sin(sunElev));
  const skyIrr = zenith.map((v, j) => 0.6 * v + 0.4 * horizon[j]);
  const ground = sun.map((s, j) => 0.18 * (s * sinE / Math.PI + skyIrr[j]) * [1.05, 1, 0.92][j] + glow[j] * 0.5);
  const fog = horizon.map((v, j) => v * 0.85 + zenith[j] * 0.15);
  // voorbelichte adaptatie (oog/camera): bij weinig licht alles × adapt, zodat schemer en nacht leesbaar blijven
  const adapt = adaptation(lum(sun) * sinE / Math.PI + lum(skyIrr));
  const k = (c) => c.map((v) => v * adapt);
  return {
    sun: k(sun), zenith: k(zenith), horizon: k(horizon), ground: k(ground), fog: k(fog), cloudy: k(cloudy), glow: k(glow),
    moonSky: k(moonSky), nightZen: k(nightZen), nightHor: k(nightHor), adapt,
    lamps: lampLevel(deg, thick), night, day: dayLevel(deg), thick,
  };
}

/** Isotrope vulling (aandeel van de gemiddelde hemelluminantie) en haar kleur. */
export const MS_FILL = 0.1, FILL_TINT = [0.8, 0.95, 1.2];
/**
 * Adaptatie: referentieverlichting (horizontaal vlak, middag ≈ 3,3), exponent en maximum. Een vaste factor op alle
 * lucht- en lichtwaarden; komt er een auto-exposure in de post-pass, zet dan ADAPT.max op 1.
 */
export const ADAPT = { ref: 3.0, pow: 0.4, max: 4 };
export const adaptation = (illum) => Math.min(ADAPT.max, Math.max(1, (ADAPT.ref / Math.max(illum, 1e-4)) ** ADAPT.pow));

// --- omgevingsmap bijwerken ----------------------------------------------------------------------------------

/** Wanneer de IBL (PMREM) opnieuw moet: hoek tussen zonrichtingen (°), bewolking, nacht, minimale tussentijd. */
export const ENV_RULES = { minDeg: 0.75, minCover: 0.04, minLevel: 0.04, minGapS: 3, fastGapS: 0.4, fastDeg: 4 };

const angleDeg = (a, b) => Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD;

/**
 * Moet de omgevingsmap opnieuw? `prev` = stand van de laatste bake ({sunDir, moonDir, cover, lamps, at}), `next` =
 * nu, `now` in s. Kleine wijzigingen wachten minGapS (hooguit ~1× per 3 s); grote sprongen (T-toets, eerste bake)
 * mogen na fastGapS. Geeft false als er niets merkbaars veranderde.
 */
export function envNeedsBake(prev, next, now, rules = ENV_RULES) {
  if (!prev) return true;
  const gap = now - prev.at;
  const dSun = angleDeg(prev.sunDir, next.sunDir), dMoon = angleDeg(prev.moonDir, next.moonDir);
  const dCover = Math.abs(prev.cover - next.cover), dLamps = Math.abs(prev.lamps - next.lamps);
  const big = dSun > rules.fastDeg || dCover > 0.25;
  if (big) return gap >= rules.fastGapS;
  const small = dSun > rules.minDeg || dMoon > 2 * rules.minDeg || dCover > rules.minCover || dLamps > rules.minLevel;
  return small && gap >= rules.minGapS;
}
