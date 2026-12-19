import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { parseLog, groupByDate } from '../src/lib/changelog.js';
import { walkFromText, viewFromText, viewQuery, spawnQuery } from '../src/lib/verken.js';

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
// Verken-menu (src/verken.js): spawn uit de commitbody ("Spawn: ?x=&z=&h=" of campos/look) en datum per gebakken pand
const git = (args) => execSync(`git ${args}`, { cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024 });
try {
  const spawns = new Map();
  for (const rec of git('log -n 400 --format=%H%x1f%b%x1e').split('\x1e')) {
    const [hash, body] = rec.trim().split('\x1f');
    const view = viewFromText(body), walk = walkFromText(body);
    if (hash && (view || walk)) spawns.set(hash, [walk && spawnQuery(walk), view && viewQuery(view)].filter(Boolean).join(' '));
  }
  for (const d of days) for (const e of d.entries) if (spawns.has(e.hash)) e.spawn = spawns.get(e.hash);
} catch { /* geen git */ }
let panden = {};
try {
  const placements = JSON.parse(readFileSync('public/models/placements.json', 'utf8'));
  for (const p of placements.panden ?? []) {
    const first = git(`log --diff-filter=A --date=short --format=%ad -- public/models/${p.glb}`).trim().split('\n').pop();
    if (first) panden[p.naam] = first;
  }
} catch { panden = {}; }
// Geen echte merknamen in de spelchangelog (oude commitberichten noemen nog winkels uit de bakrondes)
const MERKEN = [
  [/\bCappuvino\b/gi, 'koffiebar'], [/\bbackWERK\b/gi, 'bakker'], [/\bFlying Tiger\b/gi, 'cadeauwinkel'],
  [/\bHock Sieng\b/gi, 'Aziatisch restaurant'], [/\bTelfort\b/gi, 'telefoonwinkel'], [/\bScotch ?& ?Soda\b/gi, 'modewinkel'],
  [/\bHeineken\b/gi, 'bier'], [/\bHooghoudt\b/gi, 'distilleerderij'], [/\bABN[ ·]?AMRO\b/gi, 'bank'],
  [/\bFEBO\b/g, 'snackbar'], [/\bwagamama\b/gi, 'noedelbar'], [/\bBershka\b/gi, 'modewinkel'], [/\bBasic-Fit\b/gi, 'sportschool'],
  [/\bNelson\b/g, 'schoenenwinkel'], [/\bGuts ?& ?Gusto\b/gi, 'restaurant'], [/\bVero Moda\b/gi, 'modewinkel'],
  [/\bBelsimpel\b/gi, 'telefoonwinkel'], [/\bDommelsch\b/gi, 'bier'], [/\bFujiyama\b/gi, 'sushibar'], [/\bWAAR\b/g, 'winkel'],
  [/\bThuisbezorgd\b/gi, 'bezorgdienst'], [/\bPostNL\b/gi, 'pakketdienst'], [/\bChocomel\b/gi, 'chocolademelk'], [/\bHotel Willems\b/gi, 'hotel'],
];
for (const d of days) for (const e of d.entries) for (const [re, to] of MERKEN) e.text = e.text.replace(re, to);
const count = days.reduce((n, d) => n + d.entries.length, 0);
if (count === 0) {
  console.warn('build-changelog: geen regels gevonden; bestaande public/changelog.json blijft ongemoeid');
} else {
  mkdirSync('public', { recursive: true });
  writeFileSync('public/changelog.json', JSON.stringify({ days, panden }, null, 1) + '\n');
  console.log(`build-changelog: ${count} regels in ${days.length} dagen`);
}
