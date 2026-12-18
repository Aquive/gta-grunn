// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/streetSky.ts (de kleurcorrecties
// op zon, mist en hemelvulling in de schemering), aangepast voor GTA Grunn. Pure logica (geen three).
//
// Leuven schaalt de zonkleur altijd met (1, 0,98, 0,95) en tilt 's nachts mist en hemelvulling naar blauw. Wij doen dat op onze
// dagcyclus: de zon een tikje warmer naarmate hij lager staat (lowSun 0..1 uit lib/dayclock), de nachthemel blauwer (zonder ?lucht;
// met ?lucht komt de hemel uit de atmosfeer). De schemeringskleur van Leuvens `dusk` (horizon/mist roder) en Leuvens lampenstand
// (0,83) laten we weg: ?lucht regelt de schemering al fysisch en de lantaarns zijn van een andere agent. `?avond=0` = zoals voorheen.

export const parseAvond = (search) => new URLSearchParams(search).get('avond') !== '0';

/** Kleurfactoren [r, g, b] van de zon bij lowSun (0 = hoog, 1 = vlak boven de horizon): Leuvens (1, 0,98, 0,95) bij lage zon, halve sterkte overdag. */
export const SUN_WARM = [1, 0.98, 0.95];
export function sunWarmth(lowSun = 0) {
  const k = 0.4 + 0.6 * Math.min(1, Math.max(0, lowSun));
  return SUN_WARM.map((f) => 1 - (1 - f) * k);
}

/** Nachtlift van de hemelvulling naar blauw (Leuven: +0,093/0,126/0,167 per nachtwaarde 0..1; mist +0,016/0,047/0,06 laten we aan ?lucht). */
export const NIGHT_SKY_LIFT = [0.093, 0.126, 0.167];

const toRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

/** Hexkleur × factoren per kanaal. */
export const tintHex = (hex, factors) => toHex(toRgb(hex).map((v, i) => v * factors[i]));
/** Hexkleur + lift × night per kanaal (lift in 0..1 van de kanaalwaarde). */
export const liftHex = (hex, lift, night) => toHex(toRgb(hex).map((v, i) => v + 255 * lift[i] * night));

/** Zonkleur (hex) warmer bij lage zon. */
export const warmSunHex = (hex, lowSun) => tintHex(hex, sunWarmth(lowSun));
