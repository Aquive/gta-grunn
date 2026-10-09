// Collector: haal Mapillary-beelden voor een bbox of polygoon op en schrijf JSON.
//   node scripts/mapillary-fetch.mjs --bbox "6.565,53.218,6.569,53.220" --output data/mapillary/groningen.json [--check]
//   node scripts/mapillary-fetch.mjs --polygon diepenring --output data/mapillary/diepenring.json
// Token: MAPILLARY_ACCESS_TOKEN (of MAPILLARY_TOKEN) uit omgeving, .env of .env.local (hoofdrepo of worktree). Nooit gelogd.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect, parseBbox, bboxOfLonLat, missingIds, coverageStats, ACCEPTANCE_IDS, TokenError } from '../src/lib/mapillaryFetch.js';
import { diepenringLonLat } from '../src/lib/diepenring.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAMES = ['MAPILLARY_ACCESS_TOKEN', 'MAPILLARY_TOKEN'];

export function loadToken() {
  for (const n of NAMES) if (process.env[n]) return process.env[n].trim();
  const dirs = [ROOT, path.resolve(ROOT, '..', 'gta-grun')];
  for (const dir of dirs) for (const f of ['.env.local', '.env']) {
    const file = path.join(dir, f);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?(MAPILLARY_ACCESS_TOKEN|MAPILLARY_TOKEN)\s*=\s*(.*)$/);
      const v = m && m[2].trim().replace(/^(['"])(.*)\1$/, '$2');
      if (v) return v;
    }
  }
  return null;
}

function args(argv) {
  const a = { check: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--check') a.check = true;
    else if (['--bbox', '--polygon', '--output', '--step', '--max-tiles'].includes(argv[i])) a[argv[i].slice(2)] = argv[++i];
    else { console.error(`Onbekende optie ${argv[i]}`); process.exit(1); }
  }
  return a;
}

const NO_TOKEN = `Geen Mapillary-token gevonden.
  1. Ga naar https://www.mapillary.com/dashboard/developers en klik "Register application".
  2. Kopieer de Client Token (MLY|...).
  3. Zet in .env.local (staat in .gitignore):  MAPILLARY_ACCESS_TOKEN=MLY|...
  4. Draai opnieuw.`;

async function main() {
  const a = args(process.argv.slice(2));
  const token = loadToken();
  if (!token) { console.error(NO_TOKEN); process.exit(2); }
  let bbox, polygon = null;
  if (a.polygon) {
    if (a.polygon !== 'diepenring') { console.error('Alleen --polygon diepenring is bekend.'); process.exit(1); }
    polygon = diepenringLonLat();
    bbox = bboxOfLonLat(polygon);
  } else if (a.bbox) bbox = parseBbox(a.bbox);
  else { console.error('Geef --bbox minLon,minLat,maxLon,maxLat of --polygon diepenring.'); process.exit(1); }
  const out = a.output ?? 'data/mapillary/groningen.json';
  const outPath = path.resolve(ROOT, out);
  let images;
  try {
    images = await collect({
      bbox, polygon, step: a.step ? Number(a.step) : 0.0005, maxTiles: a['max-tiles'] ? Number(a['max-tiles']) : 1500, opts: { token, throttle: makeThrottle(200) },
      onTile: (i, n, total) => process.stdout.write(`\rtegel ${i}/${n}, ${total} unieke beelden`),
    });
  } catch (e) {
    console.error(`\n${e instanceof TokenError ? 'Tokenfout' : 'Fout'}: ${String(e.message).replaceAll(token, '***')}`);
    process.exit(e instanceof TokenError ? 3 : 1);
  }
  console.log();
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ fetched_at: Date.now(), license: 'CC BY-SA 4.0', bbox, polygon: a.polygon ?? null, images }));
  const s = coverageStats(images);
  console.log(`${s.count} beelden, ${s.from}..${s.to}, ${s.panoPct}% pano, ${s.creators} creators -> ${out}`);
  console.log('Let op: CDN-URL\'s in de JSON verlopen; haal opnieuw op als thumbnails niet laden.');
  if (a.check) {
    const miss = missingIds(images);
    if (miss.length) { console.error(`CHECK MISLUKT, ontbrekend: ${miss.join(', ')}`); process.exit(4); }
    console.log(`CHECK OK: alle ${ACCEPTANCE_IDS.length} verwachte id's aanwezig.`);
  }
}

function makeThrottle(ms) {
  let next = 0;
  return async () => { const now = Date.now(); const at = Math.max(now, next); next = at + ms; if (at > now) await new Promise((r) => setTimeout(r, at - now)); };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
