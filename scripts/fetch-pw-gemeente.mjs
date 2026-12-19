// Gemeente Groningen WFS (CC BY 4.0) voor de Paterswoldseweg-corridor → .cache/pw/{bomen,objecten}.json.
// Zelfde lagen als het ophalen van de gemeentebomen en -straatobjecten voor de stad, maar alleen de bbox van
// lib/paterswolde.js en in een eigen cache (de gedeelde caches blijven ongemoeid); build-city voegt beide samen
// (dubbelen op lon/lat één keer). Gebruik: node scripts/fetch-pw-gemeente.mjs [--hw]
//   --hw = de Hereweg-corridor (lib/hereweg.js) → .cache/hw/{bomen,objecten}.json.
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { PW_PLAY_BBOX, PW_CACHE as PW_CACHE0 } from '../src/lib/paterswolde.js';
import { HW_PLAY_BBOX, HW_CACHE } from '../src/lib/hereweg.js';

const HW = process.argv.includes('--hw');
const PW_CACHE = HW ? HW_CACHE : PW_CACHE0;

const UA = 'GTA-Grunn/0.1 (hobbyproject)';
const PAD = 0.001;
const B = HW ? HW_PLAY_BBOX : PW_PLAY_BBOX;
const bbox = [B.minLon - PAD, B.minLat - PAD, B.maxLon + PAD, B.maxLat + PAD];
const ROOT = PW_CACHE.root;
const url = (wfs, layer) => `${wfs}?${new URLSearchParams({ service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: layer, outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: `${bbox.join(',')},EPSG:4326` })}`;
const firstPoint = (g) => { let c = g?.coordinates; while (Array.isArray(c?.[0])) c = c[0]; return c; };

async function get(u) {
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(180000) });
      if (r.status === 200) return r.json();
    } catch (e) { console.warn(e.message); }
    await new Promise((r) => setTimeout(r, 3000 * (a + 1)));
  }
  throw new Error(`mislukt: ${u}`);
}

const LAYERS = {
  lichtmasten: 'geo-data:Lichtmasten gemeente Groningen', verkeerslichten: 'geo-data:Verkeerslichten gemeente Groningen',
  containersHuisvuil: 'geo-data:Containers_Huisvuil', containersGlas: 'geo-data:Containers_Glas', containersPapier: 'geo-data:Containers_Papier',
  containersTextiel: 'geo-data:Containers_Textiel', fonteinen: 'geo-data:Fonteinen_gemeente_Groningen', laadpalen: 'geo-data:Laadpalen_gemeente_Groningen',
  bruggen: 'geo-data:Bruggen_gemeente_Groningen', parkeerautomaten: 'geo_info:Parkeerautomaten gemeente Groningen',
};

async function main() {
  await mkdir(ROOT, { recursive: true });
  const doc = await get(url('https://maps.groningen.nl/geoserver/geo-data/ows', 'geo-data:Bomen gemeente Groningen'));
  const trees = (doc.features ?? []).map((f) => ({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], ...f.properties }));
  if (!trees.length) throw new Error('WFS gaf 0 bomen');
  await writeFile(`${PW_CACHE.bomen}.tmp`, JSON.stringify({ source: 'Bomen gemeente Groningen (CC BY 4.0)', fetched: new Date().toISOString(), bbox, trees }));
  await rename(`${PW_CACHE.bomen}.tmp`, PW_CACHE.bomen);
  console.log('bomen', trees.length);
  const layers = {};
  for (const [k, name] of Object.entries(LAYERS)) {
    const d = await get(url('https://maps.groningen.nl/geoserver/ows', name));
    layers[k] = (d.features ?? []).map((f) => { const c = firstPoint(f.geometry); return c ? { lon: c[0], lat: c[1], ...f.properties } : null; }).filter(Boolean);
    console.log(k, layers[k].length);
  }
  await writeFile(`${PW_CACHE.objecten}.tmp`, JSON.stringify({ source: 'Straatobjecten gemeente Groningen (CC BY 4.0)', fetched: new Date().toISOString(), bbox, layers }));
  await rename(`${PW_CACHE.objecten}.tmp`, PW_CACHE.objecten);
  // parkeervakken (zelfde WFS-laag als fetch-parkeervakken.mjs) → <cache>/parkeervakken.json; afleiden met
  // scripts/derive-parkeervakken.mjs (voegt alle ruwe caches samen, filtert op city.playArea)
  const pv = await get(`https://maps.groningen.nl/geoserver/ows?${new URLSearchParams({
    service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'geo_info:Parkeervakken gemeente Groningen',
    outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: `${bbox[1]},${bbox[0]},${bbox[3]},${bbox[2]},urn:ogc:def:crs:EPSG::4326`,
  })}`);
  const pvFile = `${ROOT}/parkeervakken.json`;
  await writeFile(`${pvFile}.tmp`, JSON.stringify({ source: 'Parkeervakken gemeente Groningen (CC BY 4.0)', fetched: new Date().toISOString(), bbox, features: pv.features ?? [] }));
  await rename(`${pvFile}.tmp`, pvFile);
  console.log('parkeervakken', (pv.features ?? []).length);
}

main().catch((e) => { console.error('fetch-pw-gemeente mislukt:', e.message); process.exit(1); });
