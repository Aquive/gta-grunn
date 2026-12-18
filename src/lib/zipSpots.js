// Tokkelbaan(en) in Groningen. Geen eigen Leuvense routes: alleen een plek die klopt.
//
// BRON EN ZEKERHEID (zoek 2026-12-18):
// - Echte tokkelbanen in/bij de stad (OSM, ODbL, Overpass): "Kabelbaan Waterland" (node 4803312560, Kardinge, 53.2405 N 6.6147 E)
//   en een way `playground=zipwire` (id 1360939318, 53.2394 N 6.5227 E, Paddepoel/Reitdiep-kant). Beide liggen buiten het
//   speelgebied (x +3207 / −2914, z −2349 / −2225; speelgebied reikt tot z −957), dus niet bereikbaar.
// - In het Noorderplantsoen zelf staat volgens OSM/webzoekopdracht (Visit Groningen, Speleninstad, Foursquare) geen
//   tokkelbaan; wel een speeltuin met o.a. een klimtoren aan de Oranjebuurt-kant (OSM way 175199433, leisure=playground,
//   source=Bing, centrum 53.2252 N 6.5575 E = x −602, z −644, ± 25 m buiten de parkgrens).
// => De baan hier is dus GEEN nagebouwd bestaand object maar een passende toevoeging: een korte speeltuinbaan (ca. 24 m,
//    startdek 2,4 m) op het speelterrein van het Noorderplantsoen/Oranjebuurt. Gezien: de speeltuin (OSM-polygoon).
//    Geschat/verzonnen: de baan zelf, de afmetingen en de snelheid.
import { path } from './zipMotion.js';

/** Speelterrein Noorderplantsoen (OSM way 175199433), lokale meters (x oost, z zuid). */
export const SPEELTUIN_NOORDERPLANTSOEN = [[-617.3, -648.3], [-606.9, -651.4], [-596.8, -652.3], [-586.7, -651.9], [-586.2, -650.4], [-610.5, -636.3]];
/** Rustige speeltuinsnelheden (m/s², m/s², m/s). */
export const PLAYGROUND_SPEEDS = Object.freeze({ acceleration: 1.8, brake: 3.4, fast: 6.2 });
export const DECK_HEIGHT = 2.4; // voethoogte op het startdek boven de grond
export const SAG = 0.55;

export const ZIP_SPOTS = [
  { id: 'noorderplantsoen', name: 'Tokkelbaan Noorderplantsoen', start: { x: -614.2, z: -646.6 }, finish: { x: -590.4, z: -651.2 } },
];

/** Route voor een plek, met grondhoogte `floor(x, z)`. */
export function routeFor(spot, floor) {
  return path(spot.start, spot.finish, floor(spot.start.x, spot.start.z) + DECK_HEIGHT, SAG, PLAYGROUND_SPEEDS);
}
