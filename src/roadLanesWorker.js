// Worker: rijstrookliggingen voor buildRoadGraph (zie lib/roadLanes.js). Zelfde code als de hoofdthread: initSurface op
// de meegestuurde stadsdata, dan buildRoadGraph met de rijbaantest; terug gaan alleen de offsets per kant.
import { initSurface, baseY } from './lib/surface.js';
import { carriagewayTest } from './lib/carriageway.js';
import { buildRoadGraph } from './lib/roadGraph.js';
import { packLanes } from './lib/roadLanes.js';

onmessage = (e) => {
  const { id, city } = e.data;
  try {
    const t0 = performance.now();
    initSurface(city);
    const t1 = performance.now();
    const graph = buildRoadGraph(city.roads, { roadAt: carriagewayTest(baseY) });
    const packed = packLanes(graph.edges.map((ed) => ed.off));
    postMessage({ id, edges: graph.edges.length, ...packed, ms: { start: performance.timeOrigin + t0 - e.data.origin, surface: t1 - t0, lanes: performance.now() - t1 } }, [packed.len.buffer, packed.data.buffer]);
  } catch (err) {
    postMessage({ id, error: String(err?.message ?? err) });
  }
};
