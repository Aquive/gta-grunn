import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseLog, groupByDate } from '../src/lib/changelog.js';

const MAX = 200;
let days = [];
try {
  const text = execSync('git log --date=short --format=%H%x1f%ad%x1f%s', {
    cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024,
  });
  days = groupByDate(parseLog(text).slice(0, MAX));
} catch (e) {
  console.warn(`build-changelog: git niet beschikbaar (${e.message.split('\n')[0]}); schrijf lege changelog`);
}
const count = days.reduce((n, d) => n + d.entries.length, 0);
if (count === 0) {
  console.warn('build-changelog: geen regels gevonden; bestaande public/changelog.json blijft ongemoeid');
} else {
  mkdirSync('public', { recursive: true });
  writeFileSync('public/changelog.json', JSON.stringify({ days }, null, 1) + '\n');
  console.log(`build-changelog: ${count} regels in ${days.length} dagen`);
}
