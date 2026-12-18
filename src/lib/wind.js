// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/streetWind.ts (windstoot,
// tijdvouwing, richting + sterkte) en web/src/game/canvasWind.ts (boogvormige doekbuiging), aangepast voor GTA Grunn.
// Pure logica (geen three): src/wind.js plugt het in de materialen.
//
// Eén wind voor de hele stad: richting (wereld xz), tijd (s, gevouwen op `windPeriod`) en sterkte 0..1. Een brede
// windstoot beweegt met ~10 m/s mee en elk object past er zijn eigen buiging en vertraging op toe. Alle snelheden
// hieronder zijn veelvouden van 0,01 rad/s, zodat het vouwen van de klok op 200π de stand en de afgeleide behoudt.

export const windPeriod = 200 * Math.PI;

/** Glibberige windstoot op plek `root` ([x, z]) in windrichting `dir` ([x, z], eenheidsvector) op tijd t. Zelfde formule als STREET_GUST. */
export function streetGust(root, dir, t) {
  const d = root[0] * dir[0] + root[1] * dir[1];
  return 0.43 + 0.47 * Math.sin(2.15 * t - 0.22 * d) + 0.28 * Math.sin(3.74 * t - 0.38 * d + 0.9) + 0.12 * Math.sin(5.17 * t - 0.47 * d);
}

/** GLSL-versie van streetGust (letterlijk uit Leuven). */
export const STREET_GUST = /* glsl */ `
  float streetGust(vec2 root,vec2 direction,float t){
    float d=dot(root,direction);
    return .43+.47*sin(2.15*t-.22*d)+.28*sin(3.74*t-.38*d+.9)+.12*sin(5.17*t-.47*d);
  }
`;

/** Standaard windrichting: uit het zuidwesten (meteorologisch 230°), de overheersende wind in Groningen. */
export const WIND_FROM_DEG = 230;

/** Meteorologische richting (graden, waar de wind vandaan komt; 0 = noord) → eenheidsvector [x, z] waarheen de wind waait (x = oost, z = zuid). */
export function windVector(fromDeg = WIND_FROM_DEG) {
  const a = (fromDeg * Math.PI) / 180;
  return [-Math.sin(a), Math.cos(a)];
}

/**
 * Windsterkte 0..1 uit de weerstand: een rustige dag heeft een bries (`BASE`), buien en regen brengen wind mee.
 * Leuven leidt de sterkte af uit de golfhoogte (`sqrt(1,8·golf)`); wij uit de regensterkte (U.uShower, 0..1) en een
 * langzame variatie `drift` (-1..1), zodat droog weer niet altijd even stil is.
 */
export const WIND_BASE = 0.2;
export function windStrength(shower = 0, drift = 0) {
  const s = WIND_BASE + 0.1 * drift + 0.6 * Math.min(1, Math.max(0, shower));
  return Math.min(1, Math.max(0, s));
}

/** Langzame variatie (-1..1) van de achtergrondwind op speltijd t (s): geen stilte, geen storm. */
export const windDrift = (t) => 0.6 * Math.sin(t * 0.03) + 0.4 * Math.sin(t * 0.07 + 1.3);

/** `?wind=`: 0 = uit (A/B: alles stil, zoals vóór deze functie), een getal 0..1 = vaste sterkte, anders (leeg/auto/1) = volgt het weer. */
export function parseWind(search) {
  const v = new URLSearchParams(search).get('wind');
  if (v === null || v === '' || v === 'auto') return { on: true, fixed: null };
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return { on: false, fixed: null };
  return { on: true, fixed: Math.min(1, n) };
}

/** `?winddir=` (graden, waar de wind vandaan komt); standaard 230. */
export function parseWindDir(search) {
  const n = Number(new URLSearchParams(search).get('winddir'));
  return new URLSearchParams(search).has('winddir') && Number.isFinite(n) ? ((n % 360) + 360) % 360 : WIND_FROM_DEG;
}

/** Boogvormige buiging (Leuven arcOffset): een doek van lengte `fall` dat onder hoek `a` (rad) over een boog hangt; fraction = deel van de lengte. Geeft [zijwaarts, omhoog]. */
export function arcOffset(a, fall, fraction) {
  const theta = a * fraction;
  if (Math.abs(a) < 0.001) return [0.5 * fall * theta * fraction, 0];
  return [(fall * (1 - Math.cos(theta))) / a, (fall * (theta - Math.sin(theta))) / a];
}

/** Buigingshoek (rad) van een doek op plek `root` met normaal `n` ([x, z]); zelfde formule als `bendAt` in Leuven. */
export function clothBend(root, n, dir, t, strength, lag = 0, u = 0) {
  const time = t - lag;
  const gust = streetGust(root, dir, time);
  const lift = n[0] * dir[0] + n[1] * dir[1];
  const ripple = 0.16 * Math.sin(time * 6.71 + u * 3.13) + 0.074 * Math.sin(time * 9.12 - u * 5.31);
  return strength * Math.min(1.34, Math.max(-1.34, gust * lift * 1.04 + ripple));
}
