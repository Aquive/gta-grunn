// Spike: RDW Open Data "Gekentekende voertuigen" -> landelijke kleur- en carrosserieverdeling (aggregatie, geen download).
// Run: node spikes/rdw/spike.mjs   (cache: .cache/rdw/, gitignored; REFRESH=1 haalt opnieuw op)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CACHE = path.join(ROOT, '.cache/rdw');
const BASE = 'https://opendata.rdw.nl/resource/m9d7-ebf2.json';

/** Aggregatie-query met cache; geeft [{<veld>, count}] terug. */
export async function agg(select, group, where, name) {
  fs.mkdirSync(CACHE, { recursive: true });
  const f = path.join(CACHE, `${name}.json`);
  if (fs.existsSync(f) && !process.env.REFRESH) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const u = new URL(BASE);
  u.searchParams.set('$select', select);
  u.searchParams.set('$group', group);
  if (where) u.searchParams.set('$where', where);
  u.searchParams.set('$order', 'count DESC');
  u.searchParams.set('$limit', '60');
  const res = await fetch(u, { headers: { 'User-Agent': 'gta-grun-data-spike/0.1' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} voor ${name}`);
  const rows = (await res.json()).map((r) => ({ ...r, count: +r.count }));
  fs.writeFileSync(f, JSON.stringify(rows));
  return rows;
}
const pct = (rows, key) => { const t = rows.reduce((s, r) => s + r.count, 0); return rows.map((r) => `${r[key]}: ${(100 * r.count / t).toFixed(1)}%`).join(', '); };

async function main() {
  const soort = await agg('voertuigsoort,count(*)', 'voertuigsoort', null, 'voertuigsoort');
  console.log('voertuigsoort:', soort.slice(0, 6).map((r) => `${r.voertuigsoort} ${r.count}`).join(' | '));
  const pers = "voertuigsoort='Personenauto'";
  const bedr = "voertuigsoort='Bedrijfsauto'";
  const kPers = await agg('eerste_kleur,count(*)', 'eerste_kleur', pers, 'kleur-personenauto');
  const kBedr = await agg('eerste_kleur,count(*)', 'eerste_kleur', bedr, 'kleur-bedrijfsauto');
  const kJong = await agg('eerste_kleur,count(*)', 'eerste_kleur', `${pers} AND datum_eerste_toelating>='20150101'`, 'kleur-personenauto-vanaf-2015');
  const inrP = await agg('inrichting,count(*)', 'inrichting', pers, 'inrichting-personenauto');
  const inrB = await agg('inrichting,count(*)', 'inrichting', bedr, 'inrichting-bedrijfsauto');
  console.log('\nKleur personenauto:', pct(kPers, 'eerste_kleur'));
  console.log('\nKleur bedrijfsauto:', pct(kBedr, 'eerste_kleur'));
  console.log('\nKleur personenauto vanaf 2015:', pct(kJong, 'eerste_kleur'));
  console.log('\nInrichting personenauto:', pct(inrP, 'inrichting'));
  console.log('\nInrichting bedrijfsauto:', pct(inrB, 'inrichting'));
  // regionaal? alleen via kentekenreeks (geen woonplaats): niet bruikbaar
  const fields = await fetch(BASE + '?$limit=1').then((r) => r.json());
  console.log('\nVelden met plaats/regio:', Object.keys(fields[0]).filter((k) => /plaats|woon|regio|gemeente|postcode|provincie/i.test(k)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(1); });
