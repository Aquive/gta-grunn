import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mergeCityTiles } from '../src/lib/cityTiles.js';
import { decodeGround } from '../src/lib/bgt.js';
import { placeAbris, busStopProps, busStopsAtShelters } from '../src/lib/abriPlacement.js';
import { abriKeepoutRings, inRings, withoutAbriProps } from '../src/lib/propKeepouts.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url));
const city = JSON.parse(read('city.json'));
mergeCityTiles(city, city.tiles.map((t) => JSON.parse(read(t.file))));
city.ground = decodeGround(read('ground.bin'));

describe('bussen stoppen bij het bushokje', () => {
  it('halteplek = hokjepositie (placeAbris), niet het OSM-punt', () => {
    const osm = busStopProps(city);
    const pls = placeAbris(osm, city);
    const st = busStopsAtShelters(city);
    expect(st).toHaveLength(pls.length);
    st.forEach((s, i) => { expect(s.x).toBe(pls[i].ax); expect(s.z).toBe(pls[i].az); expect(s.shelter).toBe(true); });
    expect(st.some((s, i) => Math.hypot(s.x - osm[i].x, s.z - osm[i].z) > 5)).toBe(true);
  });

  const graph = buildRoadGraph([{ kind: 'primary', name: 'A', width: 7, points: [[-300, 0], [300, 0]] }]);
  const run = (stops) => createTraffic(graph, { cars: 0, bikes: 0, buses: [{ points: [[0, 0], [400, 0]] }], stops, rng: mulberry32(7) });
  it('bushalte = hokje geprojecteerd op de rijstrook', () => {
    const tr = run([{ x: 150, z: 5, shelter: true }]);
    expect(tr.routes[0].stops).toHaveLength(1);
    expect(tr.routes[0].stops[0]).toBeCloseTo(150 - 4.7, 0);
  });
  it('hokje aan de overkant (linkerkant) telt niet voor deze richting', () => {
    expect(run([{ x: 150, z: -5, shelter: true }]).routes[0].stops).toHaveLength(0);
  });
});

describe('props buiten de hokjezone', () => {
  const rings = abriKeepoutRings(city);
  it('na filteren staat er geen lamp/bank/bak/bord in of vlak naast een hokje', () => {
    const props = city.props.filter((p) => ['lamp', 'bench', 'bin', 'sign'].includes(p.kind));
    const kept = withoutAbriProps(props, city);
    expect(kept.filter((p) => inRings(rings, p.x, p.z))).toEqual([]);
  });
  it('het filter verwijdert wat er in staat', () => {
    const [ring] = rings;
    const c = ring.slice(0, 4).reduce((a, [x, z]) => [a[0] + x / 4, a[1] + z / 4], [0, 0]);
    expect(withoutAbriProps([{ kind: 'bench', x: c[0], z: c[1] }], city)).toEqual([]);
  });
});
