// Handmatige, benaderde polygoon (lokale meters, x oost, z zuid) rond de Groningse binnenstad binnen de Diepenring
// (Noorderhaven, Turfsingel, Oosterhaven/Zuiderdiep, Westerhaven, Ebbingestraat e.o.). Bedoeld voor dekkingsmetingen;
// controleer visueel in tools/mapillary-viewer.html (stippellijn) en pas zo nodig aan.
import { pointInPolygon } from './polygon.js';
import { unproject } from './mapillaryMatch.js';

export const DIEPENRING = [
  [-720, -120], [-520, -330], [-250, -400], [100, -380], [380, -340], [410, -40],
  [340, 300], [270, 560], [60, 600], [-300, 620], [-620, 570], [-730, 300], [-720, -120],
];

export const inDiepenring = (x, z) => pointInPolygon([x, z], DIEPENRING);

/** Ring in [lon, lat] (WGS84). */
export function diepenringLonLat() {
  return DIEPENRING.map(([x, z]) => { const p = unproject(x, z); return [p.lon, p.lat]; });
}
