import { mkdir, readFile, writeFile, rename, access } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { parseOsmXml, mergeTiles, buildCity } from '../src/lib/osm.js';

const UA = 'gta-grun/0.1 (hackathon project)';
const CACHE = '.cache/osm';
const OUT = 'public/city.json';

/** OSM-naam → landmark-id; landmarks.js kent dezelfde ids. */
const LANDMARKS = {
  'Martinitoren': 'martinitoren',
  'Martinikerk': 'martinikerk',
  'Forum Groningen': 'forum',
  'Academiegebouw': 'academiegebouw',
  'Akerk': 'aakerk',
  'Stadhuis Groningen': 'stadhuis' /* alleen als punt in OSM; gebouw eromheen wordt gemarkeerd */,
};

function tiles() {
  const midLon = (BBOX.minLon + BBOX.maxLon) / 2;
  const midLat = (BBOX.minLat + BBOX.maxLat) / 2;
  return [
    [BBOX.minLon, BBOX.minLat, midLon, midLat],
    [midLon, BBOX.minLat, BBOX.maxLon, midLat],
    [BBOX.minLon, midLat, midLon, BBOX.maxLat],
    [midLon, midLat, BBOX.maxLon, BBOX.maxLat],
  ];
}

async function fetchTile(bbox, i) {
  await mkdir(CACHE, { recursive: true });
  const file = `${CACHE}/tile-${i}.osm`;
  try { await access(file); console.log(`tegel ${i}: uit cache`); return readFile(file, 'utf8'); } catch {}
  const url = `https://api.openstreetmap.org/api/0.6/map?bbox=${bbox.join(',')}`;
  console.log(`tegel ${i}: download ${url}`);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (res.status !== 200) {
    throw new Error(`tegel ${i} (bbox ${bbox.join(',')}): HTTP ${res.status} ${await res.text()}`);
  }
  const xml = await res.text();
  await writeFile(file, xml);
  return xml;
}

async function main() {
  const xmls = [];
  for (const [i, bbox] of tiles().entries()) xmls.push(await fetchTile(bbox, i));
  const merged = mergeTiles(xmls.map(parseOsmXml));
  console.log(`nodes: ${merged.nodes.size}, ways: ${merged.ways.length}`);
  const city = buildCity(merged, LANDMARKS);
  const found = new Set(city.buildings.map((b) => b.landmark).filter(Boolean));
  for (const id of Object.values(LANDMARKS)) if (!found.has(id)) console.warn(`landmark niet gevonden in OSM: ${id}`);
  const json = JSON.stringify(city);
  await mkdir('public', { recursive: true });
  await writeFile(`${OUT}.tmp`, json);
  await rename(`${OUT}.tmp`, OUT);
  console.log(`wegen ${city.roads.length}, gebouwen ${city.buildings.length}, water ${city.water.length}, groen ${city.green.length}, pleinen ${city.plazas.length}`);
  console.log(`overgeslagen: open ${city.stats.skippedOpen}, ontbrekende nodes ${city.stats.skippedMissingNodes}, te kort ${city.stats.skippedShort}`);
  console.log(`spawn: ${JSON.stringify(city.spawn)}; grootte ${(json.length / 1e6).toFixed(2)} MB`);
}

main().catch((e) => { console.error('build-city mislukt:', e.message); process.exit(1); });
