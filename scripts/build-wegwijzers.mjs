// Bewegwijzering bouwen: OSM-cache (.cache/osm/tile-*.osm, door build-city gedownload) → public/wegwijzers.json
// (props kind 'bord' met tegelsleutels W:/F:/K:, getekend door src/verkeersborden.js). Run: node scripts/build-wegwijzers.mjs
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { XMLParser } from 'fast-xml-parser';
import { project } from '../src/lib/coords.js';
import { insideRing } from '../src/lib/playArea.js';
import { carSignsFromWays, cycleSigns, manualCarSigns, combine, CYCLE_DESTS, MANUAL_CAR } from '../src/lib/wegwijzers.js';

const CACHE = '.cache/osm', OUT = 'public/wegwijzers.json';
const arr = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const tagsOf = (e) => Object.fromEntries(arr(e.tag).map((t) => [t.k, String(t.v)]));

const city = JSON.parse(await readFile('public/city.json', 'utf8'));
const accept = (x, z) => insideRing(city.playArea, x, z);
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });

const nodes = new Map(), ways = new Map();
for (const f of (await readdir(CACHE)).filter((n) => /^tile-\d+\.osm$/.test(n))) {
  const osm = parser.parse(await readFile(`${CACHE}/${f}`, 'utf8')).osm ?? {};
  for (const n of arr(osm.node)) {
    const p = project(parseFloat(n.lat), parseFloat(n.lon));
    const e = nodes.get(n.id) ?? { id: n.id, x: p.x, z: p.z, tags: {} };
    Object.assign(e.tags, tagsOf(n)); nodes.set(n.id, e);
  }
  for (const w of arr(osm.way)) if (!ways.has(w.id)) ways.set(w.id, { id: w.id, tags: tagsOf(w), refs: arr(w.nd).map((d) => d.ref) });
}
for (const w of ways.values()) w.pts = w.refs.map((r) => nodes.get(r)).filter(Boolean).map((n) => [n.x, n.z]);
const all = [...ways.values()];
const paths = all.filter((w) => ['cycleway', 'footway', 'path', 'pedestrian', 'track'].includes(w.tags.highway) || w.tags.bicycle === 'designated');
const dests = CYCLE_DESTS.map((d) => ({ name: d.name, ...project(d.lat, d.lon) }));

const car = carSignsFromWays(all, { accept });
const manual = manualCarSigns(MANUAL_CAR, { accept, world: city });
const cycle = cycleSigns([...nodes.values()].filter((n) => n.tags.rcn_ref || n.tags.information === 'guidepost'), paths, dests, { accept });
const props = combine(car, manual, cycle);
await writeFile(OUT, JSON.stringify({ bron: 'OpenStreetMap (destination, rcn_ref, guidepost) + handmatige lijst', props }) + '\n');
const by = {}; for (const p of props) by[p.src] = (by[p.src] ?? 0) + 1;
console.log(`wegwijzers: ${props.length} palen`, by);
for (const p of props) console.log(p.src, p.x, p.z, p.p.map((q) => q[0]).join(' | '));
