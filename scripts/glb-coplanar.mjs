// Bewaker: coplanaire, overlappende vlakken (z-fighting) binnen gebakken GLB's (public/models/*.glb).
// Zie src/lib/coplanar.js. Overlap tussen pand en BAG-schil/grond valt hier buiten (scripts/coplanar-check.mjs).
//   node scripts/glb-coplanar.mjs                     alle GLB's, gesorteerd op overlap (m²)
//   node scripts/glb-coplanar.mjs public/models/x.glb  één of meer bestanden, met de grootste plekken
//   --fail=<m²>   exitcode 1 als een GLB meer overlap heeft (na een bake: `--fail=1`)
//   --top=<n>     plekken per bestand tonen (standaard 0 bij alle bestanden, 15 bij losse)
import fs from 'node:fs';
import path from 'node:path';
import { readGlb } from '../src/lib/glb.js';
import { findCoplanarOverlaps } from '../src/lib/coplanar.js';

const opt = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? Number(a.split('=')[1]) : d; };
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const all = files.length === 0;
const list = all ? fs.readdirSync('public/models').filter((f) => f.endsWith('.glb')).map((f) => path.join('public/models', f)) : files;
const failAt = opt('fail', Infinity), top = opt('top', all ? 0 : 15);

/**
 * Driehoekslijsten per primitive, gegroepeerd per node. Een plak-GLB bevat meerdere panden, elk in eigen lokale assen
 * (placements.json zet ze neer): alleen binnen één node vergelijken, anders lijken panden over elkaar heen te liggen.
 */
export function glbNodeMeshes(buf) {
  const g = readGlb(buf);
  return g.nodes.map((n) => n.prims.map((p, pi) => {
    const idx = p.indices, P = p.positions;
    const out = idx ? new Float32Array(idx.length * 3) : P;
    if (idx) for (let i = 0; i < idx.length; i++) for (let c = 0; c < 3; c++) out[i * 3 + c] = P[idx[i] * 3 + c];
    return { name: `${n.name}#${pi}:${g.materials?.[p.material]?.name ?? p.material}`, positions: out };
  }));
}

const rows = [];
for (const f of list) {
  let r;
  try {
    r = { pairs: [], totalArea: 0 };
    for (const meshes of glbNodeMeshes(fs.readFileSync(f))) {
      const n = findCoplanarOverlaps(meshes, { eps: 0.003, minArea: 0.0005 });
      r.pairs.push(...n.pairs); r.totalArea += n.totalArea;
    }
  }
  catch (e) { rows.push({ f, err: e.message }); continue; }
  rows.push({ f, pairs: r.pairs.length, area: r.totalArea, r });
}
rows.sort((a, b) => (b.area ?? -1) - (a.area ?? -1));
let bad = 0;
for (const row of rows) {
  if (row.err) { console.log(`${path.basename(row.f)}: fout ${row.err}`); continue; }
  const over = row.area > failAt;
  if (over) bad++;
  console.log(`${over ? '✗' : ' '} ${row.area.toFixed(2).padStart(8)} m²  ${String(row.pairs).padStart(6)} paren  ${path.basename(row.f)}`);
  if (top > 0) {
    const agg = new Map();
    for (const p of row.r.pairs) { const k = `${p.a} | ${p.b} @ ${p.at.map((v) => Math.round(v)).join(',')}`; const e = agg.get(k) ?? { n: 0, area: 0 }; e.n++; e.area += p.area; agg.set(k, e); }
    for (const [k, e] of [...agg].sort((a, b) => b[1].area - a[1].area).slice(0, top)) console.log(`      ${e.area.toFixed(3)} m² (${e.n}) ${k}`);
  }
}
const total = rows.reduce((s, r) => s + (r.area ?? 0), 0);
console.log(`totaal ${total.toFixed(1)} m² in ${rows.length} GLB's${Number.isFinite(failAt) ? `, ${bad} boven ${failAt} m²` : ''}`);
if (bad) process.exitCode = 1;
