import { mkdir, writeFile, rename } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { HK_PLAY_BBOX } from '../src/lib/hoogkerk.js';
import { readFile } from 'node:fs/promises';
import { deriveBays } from '../src/lib/parkeervakken.js';
import { insideRing } from '../src/lib/playArea.js';

// Parkeervakken gemeente Groningen (WFS maps.groningen.nl, laag geo_info:Parkeervakken gemeente Groningen, CC BY 4.0):
// één polygoon per vak met GROEPERING (betaald, vergunninghouder, laden/lossen, gehandicapten, taxi, elektrisch) en
// SOORT (langs, haaks, visgraat). Ruwe data in .cache/parkeervakken/parkeervakken.json; het afgeleide resultaat
// (lokale meters, middelpunt + maten + richting + type, ~20 KB) gaat naar public/parkeervakken.json.
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const OUT_DIR = '.cache/parkeervakken';
const RAW = `${OUT_DIR}/parkeervakken.json`;
const PUBLIC_OUT = 'public/parkeervakken.json';
const WFS = 'https://maps.groningen.nl/geoserver/ows';
const PAD = 0.001;

export const FETCH_BBOX = [
  Math.min(BBOX.minLon, HK_PLAY_BBOX.minLon) - PAD, Math.min(BBOX.minLat, HK_PLAY_BBOX.minLat) - PAD,
  Math.max(BBOX.maxLon, HK_PLAY_BBOX.maxLon) + PAD, Math.max(BBOX.maxLat, HK_PLAY_BBOX.maxLat) + PAD,
];

export function wfsUrl(bbox = FETCH_BBOX) {
  const q = new URLSearchParams({
    service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'geo_info:Parkeervakken gemeente Groningen',
    outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: `${bbox[1]},${bbox[0]},${bbox[3]},${bbox[2]},urn:ogc:def:crs:EPSG::4326`,
  });
  return `${WFS}?${q}`;
}

async function main() {
  const derive = process.argv.includes('--derive');
  let features;
  if (derive) features = JSON.parse(await readFile(RAW, 'utf8')).features;
  else {
    let last = '';
    for (let attempt = 0; attempt < 3 && !features; attempt++) {
      try {
        const res = await fetch(wfsUrl(), { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(180_000) });
        if (res.status !== 200) { last = `HTTP ${res.status}`; await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); continue; }
        features = (await res.json()).features ?? [];
      } catch (e) { last = e.message; await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); }
    }
    if (!features) throw new Error(last);
    if (!features.length) throw new Error('WFS gaf 0 parkeervakken');
    await mkdir(OUT_DIR, { recursive: true });
    await writeFile(`${RAW}.tmp`, JSON.stringify({ source: 'Parkeervakken gemeente Groningen (CC BY 4.0)', fetched: new Date().toISOString(), bbox: FETCH_BBOX, features }));
    await rename(`${RAW}.tmp`, RAW);
    console.log(`${features.length} parkeervakken → ${RAW}`);
  }
  // alleen binnen het speelgebied (city.playArea); zonder city.json alles
  const ring = JSON.parse(await readFile('public/city.json', 'utf8').catch(() => 'null'))?.playArea;
  const { bays, stats } = deriveBays(features, { inside: ring ? (x, z) => insideRing(ring, x, z) : null });
  await writeFile(PUBLIC_OUT, JSON.stringify({ source: 'Parkeervakken gemeente Groningen (CC BY 4.0)', bays }));
  console.log(`${bays.length} vakken → ${PUBLIC_OUT}`, JSON.stringify(stats));
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
