#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect, coverageStats, parseBbox } from '../../src/lib/mapillaryFetch.js';
import { loadToken } from '../../scripts/mapillary-fetch.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const DEFAULT_BBOX = '6.565022,53.217676,6.569334,53.219905';
const DEFAULT_OUTPUT = path.join(HERE, 'output', 'summary.json');

function usage() {
  return `Mapillary-herkenbaarheidsspike voor GTA Grunn

Gebruik:
  npm run spike:mapillary
  npm run spike:mapillary -- --bbox minLon,minLat,maxLon,maxLat --output pad/summary.json

Vereist MAPILLARY_ACCESS_TOKEN in .env.local of de omgeving.
De standaard-bbox omvat de Grote Markt en directe omgeving.`;
}

export function parseArgs(argv) {
  const result = { bbox: DEFAULT_BBOX, output: DEFAULT_OUTPUT };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--help' || argv[i] === '-h') result.help = true;
    else if (argv[i] === '--bbox' || argv[i] === '--output') result[argv[i].slice(2)] = argv[++i];
    else throw new Error(`Onbekende optie: ${argv[i]}`);
  }
  return result;
}

const round = (value, digits = 1) => value == null ? null : Number(value.toFixed(digits));

export function analyze(images, bbox) {
  const base = coverageStats(images);
  const scored = images.filter((image) => Number.isFinite(image.quality_score) && image.quality_score > 0);
  const directed = images.filter((image) => Number.isFinite(image.computed_compass_angle ?? image.compass_angle));
  const thumbs = images.filter((image) => image.thumb_1024_url || image.thumb_2048_url || image.thumb_original_url);
  const attributed = images.filter((image) => image.creator?.username || image.creator?.id);
  const sequences = new Set(images.map((image) => image.sequence).filter(Boolean));
  const newest = [...images].filter((image) => image.captured_at).sort((a, b) => b.captured_at - a.captured_at).slice(0, 10);
  const qualityAverage = scored.length ? scored.reduce((sum, image) => sum + image.quality_score, 0) / scored.length : null;
  const areaKm2 = Math.abs((bbox.maxLon - bbox.minLon) * 66.7 * (bbox.maxLat - bbox.minLat) * 111.2);

  return {
    generated_at: new Date().toISOString(),
    source: 'Mapillary Graph API',
    bbox,
    area_km2: round(areaKm2, 3),
    images: base.count,
    images_per_km2: areaKm2 ? Math.round(base.count / areaKm2) : null,
    date_range: { from: base.from, to: base.to },
    panoramas_percent: base.panoPct,
    creators: base.creators,
    sequences: sequences.size,
    metadata_completeness_percent: {
      direction: base.count ? round(100 * directed.length / base.count) : 0,
      thumbnail: base.count ? round(100 * thumbs.length / base.count) : 0,
      attribution: base.count ? round(100 * attributed.length / base.count) : 0,
      quality_score: base.count ? round(100 * scored.length / base.count) : 0,
    },
    quality_score: {
      average: round(qualityAverage, 3),
      at_least_0_5: scored.filter((image) => image.quality_score >= 0.5).length,
      at_least_0_7: scored.filter((image) => image.quality_score >= 0.7).length,
    },
    newest_samples: newest.map((image) => ({
      id: image.id,
      captured_at: new Date(image.captured_at).toISOString(),
      quality_score: image.quality_score,
      is_pano: image.is_pano,
      creator: image.creator?.username ?? image.creator?.id ?? null,
      source: image.source,
    })),
  };
}

function printSummary(summary, output) {
  console.log(`Mapillary: ${summary.images} beelden in ${summary.area_km2} km² (${summary.images_per_km2}/km²)`);
  console.log(`Periode: ${summary.date_range.from ?? '-'} t/m ${summary.date_range.to ?? '-'}`);
  console.log(`Panorama: ${summary.panoramas_percent}% · makers: ${summary.creators} · reeksen: ${summary.sequences}`);
  console.log(`Metadata: richting ${summary.metadata_completeness_percent.direction}%, thumbnail ${summary.metadata_completeness_percent.thumbnail}%, attributie ${summary.metadata_completeness_percent.attribution}%`);
  console.log(`Quality score: ${summary.metadata_completeness_percent.quality_score}% gevuld · gemiddelde ${summary.quality_score.average ?? '-'}`);
  console.log(`Samenvatting: ${path.relative(process.cwd(), output)}`);
}

function writeSuiteResult(summary) {
  const suiteOutput = path.join(ROOT, '.cache/spikes/mapillary.json');
  fs.mkdirSync(path.dirname(suiteOutput), { recursive: true });
  fs.writeFileSync(suiteOutput, `${JSON.stringify({ ...summary, verdict: summary.images ? 'gebruiken-als-gevelreferentie' : 'onvoldoende-data' }, null, 2)}\n`);
}

async function main() {
  let args;
  try { args = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(`${error.message}\n\n${usage()}`); process.exitCode = 1; return; }
  if (args.help) { console.log(usage()); return; }

  const token = loadToken();
  if (!token) {
    const cachedOutput = path.resolve(args.output);
    if (fs.existsSync(cachedOutput)) {
      const summary = JSON.parse(fs.readFileSync(cachedOutput, 'utf8'));
      writeSuiteResult(summary);
      console.log(`Geen Mapillary-token; eerder meetresultaat hergebruikt uit ${path.relative(process.cwd(), cachedOutput)}.`);
      printSummary(summary, cachedOutput);
      return;
    }
    console.error('Geen Mapillary-token gevonden. Zet MAPILLARY_ACCESS_TOKEN=MLY|... in .env.local.');
    process.exitCode = 2;
    return;
  }

  const bbox = parseBbox(args.bbox);
  const images = await collect({
    bbox,
    step: 0.0005,
    maxTiles: 250,
    opts: { token, throttle: makeThrottle(200) },
    onTile: (done, total, count) => process.stdout.write(`\rTegels ${done}/${total} · ${count} unieke beelden`),
  });
  process.stdout.write('\n');

  const summary = analyze(images, bbox);
  const output = path.resolve(args.output);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify(summary, null, 2)}\n`);
  writeSuiteResult(summary);
  printSummary(summary, output);
}

function makeThrottle(delayMs) {
  let next = 0;
  return async () => {
    const now = Date.now();
    const at = Math.max(now, next);
    next = at + delayMs;
    if (at > now) await new Promise((resolve) => setTimeout(resolve, at - now));
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Mapillary-spike mislukt: ${error.message}`);
    process.exitCode = 1;
  });
}
