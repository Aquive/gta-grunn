#!/usr/bin/env node
// Lost een merge-conflict in public/models/placements.json op per pand (naam): wat de andere kant (theirs) t.o.v. de
// basis toevoegde, wijzigde of weghaalde gaat over op ours. Gebruik in een worktree midden in een merge:
//   node .superpowers/merge-placements.mjs && git add public/models/placements.json
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const F = 'public/models/placements.json';
const show = (stage) => { try { return JSON.parse(execFileSync('git', ['show', `:${stage}:${F}`], { encoding: 'utf8', maxBuffer: 1 << 28 })); } catch { return { v: 1, panden: [] }; } };
const [base, ours, theirs] = [1, 2, 3].map(show);
const map = (d) => new Map(d.panden.map((p) => [p.naam, p]));
const B = map(base), O = map(ours), T = map(theirs);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const conflicts = [];
for (const [n, p] of T) if (!B.has(n) || !same(B.get(n), p)) {
  if (O.has(n) && B.has(n) && !same(B.get(n), O.get(n)) && !same(O.get(n), p)) conflicts.push(n);
  O.set(n, p);
}
for (const n of B.keys()) if (!T.has(n)) O.delete(n);
const panden = [...O.values()].sort((a, b) => a.naam.localeCompare(b.naam)); // zoals save() in scripts/bake/pandData.mjs
fs.writeFileSync(F, JSON.stringify({ ...ours, panden }, null, 1) + '\n');
console.log(`placements.json: ${panden.length} panden${conflicts.length ? `; beide kanten wijzigden (theirs gekozen): ${conflicts.join(', ')}` : ''}`);
