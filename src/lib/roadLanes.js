// Rijstrookliggingen (laneProfile per wegkant, lib/carriageway.js) buiten de hoofdthread: de rijbaantest bemonstert de
// grondhoogte miljoenen keren (~1,3 s). src/roadLanesWorker.js bouwt met dezelfde code en dezelfde stadsdata zijn eigen
// grondindex (initSurface) en geeft per kant van buildRoadGraph alleen de offsets terug; main.js geeft die als `lanes`
// aan buildRoadGraph, dat dan niets meer hoeft te scannen. Uitkomst bit-gelijk aan rekenen op de hoofdthread.
// Pure module (geen DOM, geen three): payload maken, inpakken en uitpakken.

/** Het deel van `city` dat initSurface + buildRoadGraph lezen (kloonbaar: geen functies, geen meshes). */
export function roadLanesInput(city) {
  return {
    roads: city.roads ?? [],
    plazas: city.plazas ?? [],
    green: city.green ?? [],
    ground: (city.ground ?? []).map((g) => ({ layer: g.layer, rings: g.rings })),
    inrit: city.inrit ? { ramps: city.inrit.ramps ?? [] } : undefined,
    bridges: city.bridges ?? [],
    railways: (city.railways ?? []).some((r) => r.kind === 'rail') ? [{ kind: 'rail' }] : [], // railViaductsFor kijkt alleen hiernaar
    parkTerrain: city.parkTerrain ?? null,
  };
}

/** Vingerafdruk van de wegen (aantal + punten + som van de coördinaten): ligt de worker-invoer nog gelijk met de hoofdthread? */
export function roadsFingerprint(roads) {
  let n = 0, s = 0;
  for (const r of roads ?? []) { n += r.points?.length ?? 0; for (const p of r.points ?? []) s += p[0] * 3 + p[1]; s += (r.width ?? 0) + (r.paveWidth ?? 0) + (r.oneway ? 7 : 0); }
  return `${roads?.length ?? 0}:${n}:${s}`;
}

/** Offsets per kant (array of null) → { len: Int32Array (−1 = null), data: Float64Array } (overdraagbaar). */
export function packLanes(offs) {
  const len = new Int32Array(offs.length);
  let total = 0;
  for (const o of offs) total += o ? o.length : 0;
  const data = new Float64Array(total);
  let k = 0;
  for (let i = 0; i < offs.length; i++) {
    const o = offs[i];
    len[i] = o ? o.length : -1;
    if (o) for (let j = 0; j < o.length; j++) data[k++] = o[j];
  }
  return { len, data };
}

/** Omgekeerd: per kant een gewone array (zoals laneProfile die geeft) of null. */
export function unpackLanes({ len, data }) {
  const out = new Array(len.length);
  let k = 0;
  for (let i = 0; i < len.length; i++) {
    if (len[i] < 0) { out[i] = null; continue; }
    out[i] = Array.from(data.subarray(k, k + len[i]));
    k += len[i];
  }
  return out;
}

/** ?roadworker=0 = rijstroken op de hoofdthread (oude pad, A/B). */
export function roadLanesWorkerEnabled(search = '') {
  return new URLSearchParams(search).get('roadworker') !== '0';
}
