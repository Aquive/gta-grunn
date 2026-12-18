// Telt per straat hoeveel verschillende grondmaterialen op dezelfde plek zichtbaar zijn (src/lib/groundSurface.js).
//
//   node scripts/ground-mix.mjs                  # oud (vóór één-bron) en nieuw naast elkaar, lijst gemengde straten
//   node scripts/ground-mix.mjs --street Oosterstraat   # dwarsprofielen van één straat (BGT-klasse:materiaal)
//   node scripts/ground-mix.mjs --check          # exitcode 1 bij gemengde straten of > 2 bestratingsmaterialen per straat
//   node scripts/ground-mix.mjs --inventory      # oppervlak (m²) per getekend materiaal, binnen/buiten de diepenring
//
// Model van wat getekend wordt:
//  - oud: BGT-vlak (kleur per klasse + fysiek voorkomen) + alle OSM-stroken (kinderkopjes/winkel/visgraat/effen,
//    breedte paveWidth ?? width) + alle OSM-pleinen;
//  - nieuw: BGT-vlak (materiaal uit applyGroundProfiles) + alleen de OSM-stukken in r.drawRuns (met het BGT-materiaal
//    van de buur als r.runFill dat heeft, breedte r.width) + niet-verborgen pleinen.
// Een straat is gemengd als (a) op > 2 % van de monsters twee of meer materialen over elkaar liggen, of (b) een
// BGT-klasse (trottoir/voetgangersgebied/overige verharding samen als 'stoep') in die straat met twee materialen
// getekend wordt (het tweede ≥ 10 % daarvan). Monsters buiten het
// speelgebied en op brugopritten (OSM-strook ligt daar boven de vlakke BGT) tellen niet.
import { readFileSync } from 'node:fs';
import { decodeGround } from '../src/lib/bgt.js';
import { applyPaving } from '../src/lib/paving.js';
import { applyGroundProfiles, fillStripItems, roleOf, CARRIAGE, SIDE_CLASSES, PARKING } from '../src/lib/groundSurface.js';
import { createGroundIndex } from '../src/lib/groundCover.js';
import { createLiftField } from '../src/lib/ramps.js';
import { pointInPolygon, distToSegment, bboxOf } from '../src/lib/polygon.js';
import { SURFACE_COLORS, GROUND_SLOTS } from '../src/groundMaterials.js';
import { area2 } from '../src/lib/bgt.js';
import { inDiepenring } from '../src/lib/diepenring.js';
import { unpackCity } from '../src/lib/cityPack.js';
import { profileFor } from '../src/lib/streetProfiles.js';

const args = process.argv.slice(2);
const streetArg = args.includes('--street') ? args[args.indexOf('--street') + 1] : null;
const inventory = args.includes('--inventory');

function loadCity() {
  const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
  for (const t of city.tiles ?? []) {
    const doc = JSON.parse(readFileSync(`public/${t.file}`, 'utf8'));
    for (const k of ['roads', 'plazas', 'green', 'water', 'buildings']) city[k] = [...(city[k] ?? []), ...(doc[k] ?? [])];
  }
  city.ground = decodeGround(readFileSync('public/ground.bin'));
  return city;
}

const COBBLE_SURFACES = new Set(['sett', 'cobblestone', 'paving_stones']);
const HARD = new Set(['asfalt', 'rijklinker', 'fietsklinker', 'trottoir', 'voetgangers', 'parkeren', 'verhard', 'halfverhard']);
const oldBgtMat = (it) => `bgt:${GROUND_SLOTS[it.cls]?.group}:${(HARD.has(it.cls) && SURFACE_COLORS[it.surf]) || GROUND_SLOTS[it.cls]?.color}`;
// OSM-strookmateriaal; gelijk ogende materialen krijgen dezelfde sleutel als het BGT-materiaal (winkel, visgraat, asfalt, rood fietspad)
const SAME = { 'pave:winkel': 'mat:winkel', 'pave:visgraat': 'mat:visgraat', 'plain:road': 'mat:asfalt', 'plain:fiets-rood': 'mat:fietspad' };
const oldStripMat = (r) => {
  const textured = (r.group === 'road' || r.group === 'pedestrian') && (r.paving || COBBLE_SURFACES.has(r.surface));
  const k = textured ? `pave:${r.paving ?? 'cobble'}` : r.group === 'cycleway' ? (r.red ? 'plain:fiets-rood' : 'plain:fiets-grijs') : `plain:${r.group}`;
  return SAME[k] ?? k;
};
const newBgtMat = (it) => (it.mat ? `mat:${it.mat}` : `slot:${it.cls}`);

/** Segment-index van strookstukken {a, b, hw, mat}. */
function stripIndex(pieces, cell = 16) {
  const cells = new Map();
  const key = (cx, cz) => `${cx},${cz}`;
  for (const p of pieces) {
    for (let cx = Math.floor((Math.min(p.a[0], p.b[0]) - p.hw) / cell); cx <= Math.floor((Math.max(p.a[0], p.b[0]) + p.hw) / cell); cx++) {
      for (let cz = Math.floor((Math.min(p.a[1], p.b[1]) - p.hw) / cell); cz <= Math.floor((Math.max(p.a[1], p.b[1]) + p.hw) / cell); cz++) {
        const k = key(cx, cz); (cells.get(k) ?? cells.set(k, []).get(k)).push(p);
      }
    }
  }
  return (x, z) => {
    const out = new Set();
    for (const p of cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? []) if (distToSegment([x, z], p.a, p.b) <= p.hw) out.add(p.mat);
    return out;
  };
}
const piecesOf = (line, hw, mat) => line.slice(1).map((b, i) => ({ a: line[i], b, hw, mat }));

function model(city, index, { after, cover = null }) {
  const pieces = [];
  for (const r of city.roads) {
    if (!['road', 'pedestrian', 'cycleway'].includes(r.group)) continue;
    const textured = (r.group === 'road' || r.group === 'pedestrian') && (r.paving || COBBLE_SURFACES.has(r.surface));
    const hw = (textured ? (r.paveWidth ?? r.width) : r.width) / 2;
    if (!after || !r.drawRuns) { pieces.push(...piecesOf(r.points, hw, oldStripMat(r))); continue; }
    r.drawRuns.forEach((line, k) => { if (!r.runFill?.[k]) pieces.push(...piecesOf(line, hw, oldStripMat(r))); });
  }
  const strips = stripIndex(pieces);
  // vulvlakken (zelfde functie als world.js): kleine vlakken, als extra index
  const fills = after ? createGroundIndex(fillStripItems(city.roads, { replaced: cover.replaced })) : null;
  const plazas = city.plazas.filter((p) => p.polygon?.length >= 3 && !(after && p.hidden)).map((p) => ({ p, b: bboxOf(p.polygon) }));
  return (x, z) => {
    const mats = strips(x, z);
    for (const { p, b } of plazas) {
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && pointInPolygon([x, z], p.polygon)) mats.add(`pave:${p.paving ?? 'cobble'}`);
    }
    const f = fills?.at(x, z);
    if (f) mats.add(`mat:${f.mat}`);
    const it = index.at(x, z);
    if (it) mats.add(after ? newBgtMat(it) : oldBgtMat(it));
    return { mats, it };
  };
}

function streetStats(city, at, name, lifted = () => false, bgtMat = newBgtMat) {
  const roads = city.roads.filter((r) => r.name === name && (r.group === 'road' || r.group === 'pedestrian'));
  let n = 0, conflict = 0;
  const where = [];
  const perClass = new Map();
  const perMat = new Map(); // materiaal → monsters (stoep, rijbaan, parkeervlak; fietspad, berm en erf niet meegeteld)
  const profiles = [];
  for (const r of roads) {
    const half = Math.max(r.width, r.paveWidth ?? 0) / 2 + 3;
    for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i], b = r.points[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.1) continue;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      for (let s = 1; s < L; s += 2) {
        const row = [];
        for (let o = -half; o <= half + 1e-9; o += 0.5) {
          const x = a[0] + ux * s - uz * o, z = a[1] + uz * s + ux * o;
          if (!inPlay(x, z) || lifted(x, z)) continue; // buiten het speelgebied of op een brugoprit: de OSM-strook ligt daar boven de (vlakke) BGT, niet in hetzelfde vlak
          const { mats, it } = at(x, z);
          if (!mats.size) { row.push('-'); continue; }
          n++;
          if (mats.size > 1) { conflict++; if (where.length < 6) where.push(`${x.toFixed(0)},${z.toFixed(0)}:${[...mats].join('+')}`); }
          if (it && it.street === name) {
            const role = roleOf(it.cls);
            const m = perClass.get(role) ?? perClass.set(role, new Map()).get(role);
            const k = bgtMat(it);
            m.set(k, (m.get(k) ?? 0) + 1);
            if (CARRIAGE.has(it.cls) || SIDE_CLASSES.has(it.cls) || it.cls === PARKING) perMat.set(k, (perMat.get(k) ?? 0) + 1);
          }
          row.push([...mats].join('+'));
        }
        if (profiles.length < 400) profiles.push(row);
      }
    }
  }
  let patch = false;
  for (const m of perClass.values()) {
    const v = [...m.values()].sort((p, q) => q - p), tot = v.reduce((p, q) => p + q, 0);
    if (v.length > 1 && v[1] / tot >= 0.1) patch = true;
  }
  // verschillende bestratingsmaterialen in de straat (stoep + rijbaan): alleen materialen met ≥ 5 % van de monsters
  const matTot = [...perMat.values()].reduce((p, q) => p + q, 0);
  const langsAsfalt = profileFor(name)?.stoepLangsAsfalt; // bewuste tweede stoepsoort langs een asfaltrijbaan (streetProfiles.js)
  const mats = [...perMat].filter(([k, v]) => v >= 0.05 * matTot && k !== `mat:${langsAsfalt}`).sort((p, q) => q[1] - p[1]).map(([k]) => k);
  return { where, n, conflict, frac: n ? conflict / n : 0, patch, mixed: (n && conflict / n > 0.02) || patch, profiles, perClass, mats };
}

const city = loadCity();
const inPlay = (x, z) => !city.playArea || pointInPolygon([x, z], city.playArea);
applyPaving(city);
const lf = createLiftField(city.bridges ?? []);
const t0 = performance.now();
const lifted = (x, z) => lf.lift(x, z) > 0.005;
const { index, replaced, stats } = applyGroundProfiles(city, { lifted });
console.log(`applyGroundProfiles: ${(performance.now() - t0).toFixed(0)} ms`, stats);
const before = model(city, index, { after: false }), after = model(city, index, { after: true, cover: { replaced } });
const names = [...new Set(city.roads.filter((r) => r.name && (r.group === 'road' || r.group === 'pedestrian')).map((r) => r.name))].sort();

if (inventory) {
  // Oppervlak per getekend materiaal: BGT-vlakken (mat of slot:klasse; textuur ja/nee), OSM-vulstroken, overgebleven
  // OSM-stroken en zichtbare OSM-pleinen. Binnen = binnen de diepenring; alleen binnen het speelgebied.
  const { SURFACE_MATERIALS } = await import('../src/lib/groundSurface.js');
  const tab = new Map();
  const add = (key, x, z, a) => {
    if (!inPlay(x, z)) return;
    const r = tab.get(key) ?? tab.set(key, { in: 0, out: 0 }).get(key);
    r[inDiepenring(x, z) ? 'in' : 'out'] += a;
  };
  const tex = (it) => (it.mat ? (SURFACE_MATERIALS[it.mat]?.pave ? 'textuur' : 'effen') : GROUND_SLOTS[it.cls]?.group === 'bestrat' ? 'textuur' : GROUND_SLOTS[it.cls]?.grass ? 'gras' : 'effen');
  const ringA = (r) => Math.abs(area2(r)) / 2;
  const centroid = (r) => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
  for (const it of city.ground) {
    const a = ringA(it.rings[0]) - it.rings.slice(1).reduce((s, r) => s + ringA(r), 0), c = centroid(it.rings[0]);
    add(`bgt ${it.mat ? it.mat : 'slot:' + it.cls} (${tex(it)})`, c[0], c[1], a);
  }
  for (const it of fillStripItems(city.roads, { replaced })) { const c = centroid(it.rings[0]); add(`vul ${it.mat} (${tex(it)})`, c[0], c[1], ringA(it.rings[0])); }
  for (const r of city.roads) {
    if (!['road', 'pedestrian', 'cycleway'].includes(r.group) || !r.drawRuns) continue;
    r.drawRuns.forEach((line, k) => {
      if (r.runFill?.[k]) return;
      const textured = (r.group === 'road' || r.group === 'pedestrian') && (r.paving || COBBLE_SURFACES.has(r.surface));
      const key = `osm-strook ${textured ? 'pave:' + (r.paving ?? 'cobble') + ' (textuur)' : r.group + (r.group === 'cycleway' ? (r.red ? '-rood' : '-grijs') : '') + ' (effen)'}`;
      for (let i = 0; i + 1 < line.length; i++) {
        const a = line[i], b = line[i + 1];
        add(key, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) * (textured ? (r.paveWidth ?? r.width) : r.width));
      }
    });
  }
  for (const p of city.plazas) {
    if (!p.polygon || p.polygon.length < 3 || p.hidden) continue;
    const c = centroid(p.polygon);
    add(`osm-plein pave:${p.paving ?? 'cobble'} (textuur)`, c[0], c[1], ringA(p.polygon));
  }
  const rows = [...tab].sort((p, q) => q[1].in + q[1].out - p[1].in - p[1].out);
  console.log('| materiaal | binnen diepenring (m²) | buiten (m²) |\n|---|---:|---:|');
  for (const [k, v] of rows) console.log(`| ${k} | ${Math.round(v.in)} | ${Math.round(v.out)} |`);
} else if (streetArg) {
  for (const [label, at, bm] of [['oud', before, oldBgtMat], ['nieuw', after, newBgtMat]]) {
    const s = streetStats(city, at, streetArg, lifted, bm);
    console.log(`\n== ${streetArg} (${label}): ${s.conflict}/${s.n} monsters gemengd (${(100 * s.frac).toFixed(1)} %), lappendeken ${s.patch}`);
    console.log(`  bv. ${s.where.join('; ')}`);
    for (const [cls, m] of s.perClass) console.log(`  ${cls}: ${[...m].map(([k, v]) => `${k}×${v}`).join(', ')}`);
    const tally = new Map();
    for (const row of s.profiles) { const k = row.join(' | '); tally.set(k, (tally.get(k) ?? 0) + 1); }
    for (const [k, v] of [...tally].sort((p, q) => q[1] - p[1]).slice(0, 3)) console.log(`  ${v}× ${k}`);
  }
} else {
  let mb = 0, ma = 0;
  const still = [], many = [];
  for (const name of names) {
    const b = streetStats(city, before, name, lifted, oldBgtMat), a = streetStats(city, after, name, lifted, newBgtMat);
    if (b.mixed) mb++;
    if (a.mixed) { ma++; still.push(`${name} (${(100 * a.frac).toFixed(1)} %${a.patch ? ', lappendeken' : ''})`); }
    if (a.mats.length > 2) many.push(`${name} (${a.mats.map((k) => k.replace('mat:', '')).join('/')})`);
  }
  console.log(`straten: ${names.length}; gemengd oud: ${mb}; gemengd nieuw: ${ma}`);
  if (still.length) console.log(`nog gemengd: ${still.join(', ')}`);
  console.log(`straten met > 2 bestratingsmaterialen (stoep + rijbaan, ≥ 5 % elk): ${many.length}`);
  if (many.length) console.log(`  ${many.join(', ')}`);
  if (args.includes('--check') && (ma > 0 || many.length > 0)) process.exitCode = 1;
}
