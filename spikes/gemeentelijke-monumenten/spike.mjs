// Gemeentelijke monumenten Groningen (WFS maps.groningen.nl, laag geo-data:Monumenten_gemeente_Groningen).
// Run: node spikes/gemeentelijke-monumenten/spike.mjs  -> .cache/spikes/gemeentelijke-monumenten.json (+ .cache/gemeente-monumenten/ruw.json)
// Koppeling aan BAG-panden uit public/city.json (building.id = BAG-pandidentificatie) en overlap met b.monument (rijks).
import fs from 'node:fs';
import path from 'node:path';
import { rdToWgs, ROOT, fetchChecked, writeResult, runMain } from '../gemeente-objecten/utils.mjs';
import { project } from '../../src/lib/coords.js';
import { pointInPolygon } from '../../src/lib/polygon.js';
import { isGemeentelijkMonument, matchMonumentBuildings, monumentIdList, monumentNaam } from '../../src/lib/gemeentelijkeMonumenten.js';

const WFS = 'https://maps.groningen.nl/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=geo-data:Monumenten_gemeente_Groningen&srsName=EPSG:28992&outputFormat=application/json';
const CACHE = path.join(ROOT, '.cache/gemeente-monumenten/ruw.json');

const ringOf = (g) => (g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((p) => p[0]));
const toGame = ([x, y]) => { const w = rdToWgs(x, y); const p = project(w.lat, w.lon); return [p.x, p.z]; };

const polysOf = (features) => features.flatMap((f) => ringOf(f.geometry).map((r) => ({ props: f.properties, ring: r.map(toGame) })));

async function main() {
  let json;
  if (fs.existsSync(CACHE)) json = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
  else {
    json = await (await fetchChecked(WFS, { timeoutMs: 120000 })).json();
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, JSON.stringify(json));
  }
  const city = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8'));
  const count = (arr, k) => arr.reduce((m, x) => ((m[k(x)] = (m[k(x)] ?? 0) + 1), m), {});
  const all = json.features;
  const inPlayAll = all.filter((f) => ringOf(f.geometry).some((r) => pointInPolygon(toGame(r[0]), city.playArea)));
  const mon = inPlayAll.filter((f) => isGemeentelijkMonument(f.properties)); // alleen echte gemeentelijke monumenten
  const inPlay = inPlayAll;
  const matched = matchMonumentBuildings(polysOf(mon), city.buildings);
  const byBld = new Map(city.buildings.map((b) => [b.id, b]));
  const rijks = [...matched.keys()].filter((id) => byBld.get(id).monument);
  const result = {
    totaal: all.length,
    perBescherming: count(all, (f) => `${f.properties.beschermingscode} ${f.properties.beschermingsomschrijving}`),
    perGeometrie: count(all, (f) => f.geometry.type),
    binnenPlayArea: inPlay.length,
    monumentenBinnenPlayArea: mon.length,
    binnenPlayAreaPerBescherming: count(inPlay, (f) => f.properties.beschermingscode),
    binnenPlayAreaPerClasse: count(inPlay, (f) => f.properties.erfgoed_classe),
    bouwstijlGevuld: all.filter((f) => f.properties.bouwstijl).length,
    bouwstijlTop: Object.entries(count(mon.filter((f) => f.properties.bouwstijl), (f) => f.properties.bouwstijl)).sort((a, b) => b[1] - a[1]).slice(0, 12),
    panden: { gekoppeld: matched.size, gekoppeldMetRijksmonument: rijks.length, gemeentelijkZonderRijks: matched.size - rijks.length, panden: city.buildings.length, rijksPanden: city.buildings.filter((b) => b.monument).length },
    voorbeelden: [...matched.entries()].slice(0, 8).map(([id, p]) => ({ id, naam: p.mon_objectnaam, code: p.beschermingscode, stijl: p.bouwstijl })),
  };
  const ids = monumentIdList(matched, city.buildings);
  if (process.argv.includes('--write')) {
    const info = Object.fromEntries(ids.map((id) => { const p = matched.get(id); return [id, [monumentNaam(p), p.bouwstijl ?? '']]; }));
    fs.writeFileSync(path.join(ROOT, 'public/gemeentelijke-monumenten.json'), JSON.stringify({ bron: 'Gemeente Groningen, Monumenten_gemeente_Groningen (CC BY 4.0), codes G+GL', ids, info }));
  }
  result.idsZonderRijks = ids.length;
  writeResult('gemeentelijke-monumenten', result);
}
runMain(import.meta.url, main);
