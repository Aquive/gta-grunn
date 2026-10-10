// Controle verkeersregels: simuleert het AI-verkeer (headless) en telt overtredingen van auto's en taxi's.
//   node scripts/traffic-rules-check.mjs [seconden=600] [auto's=200]
// De regels komen onafhankelijk van city.json uit de ruwe OSM (.cache/osm): afslagverboden (restriction-relaties +
// VCP_TURN_OVERRIDES), barrières (paaltjes/bussluizen) en toegang per richting; plus de VCP-sectorregel
// (binnen de Diepenring niet van sector naar sector zonder een ringweg).
// Soorten: access (weg niet open voor de klasse), dest (doorgaand over bestemmingsverkeer), oneway (tegen de
// eenrichting), turn (verboden afslag), barrier (door een paaltje/bussluis), sector (sectorwissel zonder ring).
import { readFileSync } from 'node:fs';
import { parseOsmXml, mergeTiles } from '../src/lib/osm.js';
import { osmTiles } from '../src/lib/tiles.js';
import { project } from '../src/lib/coords.js';
import { barrierAccess } from '../src/lib/access.js';
import { extractTurnRestrictions, turnAllowed } from '../src/lib/turnRestrictions.js';
import { applyVcpTurnOverrides } from '../src/lib/vcpOverrides.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';
import { mergeCityTiles } from '../src/lib/cityTiles.js';
import { taxiOptions } from '../src/lib/taxi.js';
import { sectorOf, RING_NAMES } from '../src/lib/vcp.js';
import { inDiepenring } from '../src/lib/diepenring.js';

const SECONDS = Number(process.argv[2]) || 600;
const CARS = Number(process.argv[3]) || 200;
const DT = 1 / 30;
const SECTOR_MARGIN = 20; // m: strenger dan vcp.js (45 m), zodat ook een sprong over de grensstraat telt

const city = JSON.parse(readFileSync('public/city.json', 'utf8'));
mergeCityTiles(city, (city.tiles ?? []).map((t) => ({ id: t.id, ...JSON.parse(readFileSync(`public/${t.file}`, 'utf8')) })));

// --- regels uit de ruwe OSM
const osm = mergeTiles(osmTiles().map((_, i) => parseOsmXml(readFileSync(`.cache/osm/tile-${i}.osm`, 'utf8'))));
const turns = extractTurnRestrictions(osm, project).list;
applyVcpTurnOverrides(city.roads, turns);
const barAt = new Map();
for (const n of osm.nodes.values()) {
  const a = n.tags?.barrier ? barrierAccess(n.tags) : null;
  if (!a) continue;
  const { x, z } = project(n.lat, n.lon);
  barAt.set(`${Math.round(x * 10) / 10},${Math.round(z * 10) / 10}`, a);
}
const checkRoads = city.roads.map((r) => {
  const bars = r.group === 'road' ? r.points.filter((p) => barAt.has(`${p[0]},${p[1]}`)).map((p) => [p[0], p[1], barAt.get(`${p[0]},${p[1]}`)]) : [];
  const { bars: _old, ...rest } = r;
  return bars.length ? { ...rest, bars } : rest;
});
const check = buildRoadGraph(checkRoads, { turns });
const graph = buildRoadGraph(city.roads, { turns: city.turnRestrictions });
if (check.edges.length !== graph.edges.length) throw new Error(`graaf verschilt: ${check.edges.length} vs ${graph.edges.length}`);
console.log(`afslagverboden OSM+VCP: ${turns.length} (op de graaf: ${check.turns?.resolved ?? 0}); barrières op wegen: ${checkRoads.filter((r) => r.bars).length}; city.turnRestrictions: ${city.turnRestrictions?.length ?? 'geen'}`);

const OPEN = { car: new Set(['all']), taxi: new Set(['all', 'psv', 'taxi']) };
const ce = check.edges;
const roadOf = (e) => city.roads[ce[e].ri];
const ring = (e) => RING_NAMES.has(roadOf(e).name);
const ringPts = city.roads.filter((r) => RING_NAMES.has(r.name)).flatMap((r) => r.points);
const RIM = 60; // m: straten vlak bij de Diepenring lopen er meteen op uit; de grensstralen zijn daar onbetrouwbaar
const secOf = (e) => {
  const p = ce[e].points[ce[e].points.length >> 1];
  if (!inDiepenring(p[0], p[1]) || ring(e)) return 'R';
  if (ringPts.some((q) => Math.abs(q[0] - p[0]) < RIM && Math.abs(q[1] - p[1]) < RIM && Math.hypot(q[0] - p[0], q[1] - p[1]) < RIM)) return null;
  return sectorOf(p[0], p[1], SECTOR_MARGIN);
};
const sec = ce.map((_, i) => (ce[i].kind === 'road' ? secOf(i) : null));

const spots = [
  ['Herestraat/Prinsenstraat', 166, 560], ['Grote Markt', 100, 80], ['Vismarkt', -30, 180], ['Gedempte Zuiderdiep', 0, 520],
  ['Oosterstraat', 250, 300], ['Noorderhaven', -100, -300], ['Hoofdstation', 60, 880], ['Westerhaven', -450, 300],
  ['Ebbingekwartier', 0, -500], ['Herestraat/Prinsenstraat', 166, 560],
];
const traffic = createTraffic(graph, { cars: CARS, bikes: 0, buses: [], rng: mulberry32(7), center: null, ...taxiOptions(city) });
const cnt = { transitions: 0, access: 0, dest: 0, oneway: 0, turn: 0, barrier: 0, sector: 0, prinsenRaam: 0 };
const examples = {};
const state = new Map();
const note = (kind, a, from, to) => {
  cnt[kind]++;
  (examples[kind] ??= new Map());
  const k = `${roadOf(from).name ?? '?'} -> ${roadOf(to).name ?? '?'} @${ce[to].points[0].map(Math.round)}`;
  examples[kind].set(k, (examples[kind].get(k) ?? 0) + 1);
};
const fresh = (e) => { const sc = sec[e] && sec[e] !== 'R' ? sec[e] : null; return { edge: e, prev: -1, sector: sc, sectorStreet: sc ? roadOf(e).name : null, destNode: -1 }; };
const steps = Math.round(SECONDS / DT), perSpot = Math.ceil(steps / spots.length);
for (let s = 0; s < steps; s++) {
  const [, x, z] = spots[Math.floor(s / perSpot)];
  const player = { x, z, heading: (s * DT * 0.3) % (2 * Math.PI) };
  traffic.step(DT, player);
  for (const a of traffic.agents) {
    if (a.kind !== 'car' || a.removed || a.edge < 0) { state.delete(a.id); continue; }
    const st = state.get(a.id);
    if (!st || st.edge === a.edge) { if (!st) state.set(a.id, fresh(a.edge)); continue; }
    const from = st.edge, to = a.edge;
    if (ce[from].to !== ce[to].from) { state.set(a.id, fresh(to)); continue; } // verplaatst
    cnt.transitions++;
    const cls = a.taxi ? 'taxi' : 'car';
    const e = ce[to], acc = e.access;
    const roadAcc = e.dir > 0 ? (roadOf(to).access ?? 'all') : e.contra ? roadOf(to).contra : (roadOf(to).accessBack ?? roadOf(to).access ?? 'all');
    if (e.kind !== 'road') note('access', a, from, to);
    else if (acc === 'dest') { if (st.destNode < 0) st.destNode = e.from; }
    else if (!OPEN[cls].has(acc)) note(OPEN[cls].has(roadAcc) || roadAcc === 'dest' ? 'barrier' : 'access', a, from, to);
    if (acc !== 'dest' && st.destNode >= 0) { if (e.from !== st.destNode) note('dest', a, from, to); st.destNode = -1; }
    if (e.dir < 0 && roadOf(to).oneway && !(e.contra && OPEN[cls].has(acc))) note('oneway', a, from, to);
    if (!turnAllowed(check, cls, from, to, st.prev)) { note('turn', a, from, to); }
    if (roadOf(from).name === 'Prinsenstraat' && roadOf(to).name === 'Raamstraat') cnt.prinsenRaam++;
    const sc = sec[to];
    if (sc === 'R' || sc === undefined) st.sector = null;
    else if (sc) { // binnen één straat is een 'sectorwissel' een artefact van de benaderde grensstralen
      if (st.sector && st.sector !== sc && st.sectorStreet !== roadOf(to).name) note('sector', a, from, to);
      st.sector = sc; st.sectorStreet = roadOf(to).name;
    }
    st.prev = from; st.edge = to;
  }
}
console.log(`${SECONDS} s gesimuleerd, ${CARS} auto's (incl. taxi's), ${spots.length} spelerposities`);
console.log(JSON.stringify(cnt));
for (const [k, m] of Object.entries(examples)) {
  console.log(`-- ${k}`);
  for (const [s, n] of [...m].sort((p, q) => q[1] - p[1]).slice(0, 12)) console.log(`   ${n}× ${s}`);
}
