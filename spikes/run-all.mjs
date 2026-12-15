#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const spikes = [
  'mapillary',
  'wikimedia-commons',
  '3dbag',
  'rijksmonumentenregister',
  'pdok-luchtfoto',
  'bgt',
  'openstreetmap',
  'gemeente-groningen',
  'ahn',
  'pdok-3d-basisvoorziening',
  'bag',
  'wikidata',
  'bgt-imgeo',
  'openstreetmap-overpass',
  'openstreetmap-3d',
  'ndw',
  'openov',
  'openaerialmap',
  'openstreetmap-historie',
  'openchargemap',
];

const results = [];
for (const name of spikes) {
  process.stdout.write(`\n=== ${name} ===\n`);
  const result = spawnSync(process.execPath, [path.join(HERE, name, 'spike.mjs')], {
    cwd: path.dirname(HERE),
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'pipe'],
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  const optional = name === 'mapillary' && result.status === 2;
  results.push({ name, ok: result.status === 0, optional, status: result.status });
}

const skipped = results.filter((result) => result.optional);
const failed = results.filter((result) => !result.ok && !result.optional);
console.log(`\n${results.length - failed.length - skipped.length}/${results.length} spikes geslaagd${skipped.length ? `, ${skipped.length} overgeslagen wegens ontbrekende optionele toegang` : ''}.`);
if (failed.length) {
  console.error(`Mislukt: ${failed.map((result) => `${result.name} (${result.status})`).join(', ')}`);
  process.exitCode = 1;
}
