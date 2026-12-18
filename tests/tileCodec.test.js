// lib/tileCodec.js (decodeerstap van src/tileWorker.js, uit leuven.site): de worker moet exact dezelfde
// gebouwposities opleveren als het oude pad op de hoofdthread (decodeBuildings).
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { decodeBuildingsFile, transferables, buildingPositions, tileWorkerEnabled, workerCount } from '../src/lib/tileCodec.js';
import { decodeBuildings, encodeBuildingsV6 } from '../src/lib/bag.js';

const PUB = new URL('../public/', import.meta.url);
const memFetch = (files) => async (url) => {
  const k = url.split('/').pop();
  if (!(k in files)) return { ok: false, status: 404 };
  return { ok: true, status: 200, arrayBuffer: async () => files[k] };
};
const ab = (u8) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);

describe('tileCodec', () => {
  it('geeft een HTTP-fout door', async () => {
    await expect(decodeBuildingsFile('http://x/buildings.bin', memFetch({}))).rejects.toThrow(/HTTP 404/);
  });

  it('v6 → posities in de worker, v5 → rauw terug naar de hoofdthread', async () => {
    const int16 = new Int16Array([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    const buildings = [{ source: 'bag', o: [500, -1000], wallStart: 0, wallCount: 9, roofStart: 9, roofCount: 0 }];
    const ref = Array.from(decodeBuildings(int16, buildings));
    const r6 = await decodeBuildingsFile('http://x/buildings.bin', memFetch({ 'buildings.bin': ab(encodeBuildingsV6(int16, buildings)) }));
    expect(r6.positions).toBeInstanceOf(Float32Array);
    expect(Array.from(r6.positions)).toEqual(ref);
    expect(Object.keys(r6.ms)).toEqual(['fetch', 'decode']);
    expect(transferables(r6)).toEqual([r6.positions.buffer]);
    const r5 = await decodeBuildingsFile('http://x/buildings.bin', memFetch({ 'buildings.bin': int16.buffer.slice(0) }));
    expect(r5.raw).toBeInstanceOf(ArrayBuffer);
    expect(transferables(r5)).toEqual([r5.raw]);
    expect(Array.from(buildingPositions(r5, buildings))).toEqual(ref);
  });

  it('overgedragen posities blijven gelijk (structuredClone met transfer = postMessage)', async () => {
    const int16 = new Int16Array([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const buildings = [{ source: 'bag', o: [0, 500], wallStart: 0, wallCount: 9, roofStart: 9, roofCount: 0 }];
    const r = await decodeBuildingsFile('http://x/b.bin', memFetch({ 'b.bin': ab(encodeBuildingsV6(int16, buildings)) }));
    const ref = Array.from(r.positions);
    const moved = structuredClone(r, { transfer: transferables(r) });
    expect(r.positions.byteLength).toBe(0); // echt overgedragen, niet gekopieerd
    expect(Array.from(moved.positions)).toEqual(ref);
  });

  it('schakelaar en poolgrootte zoals leuven.site', () => {
    expect(tileWorkerEnabled('')).toBe(true);
    expect(tileWorkerEnabled('?worker=0')).toBe(false);
    expect(tileWorkerEnabled('?x=1&worker=1')).toBe(true);
    expect([workerCount(1), workerCount(2), workerCount(4), workerCount(10), workerCount(undefined)]).toEqual([1, 1, 3, 3, 3]);
  });

  it.skipIf(!existsSync(new URL('buildings.bin', PUB)))('echte buildings.bin: bit-gelijk aan het oude pad', async () => {
    const buf = readFileSync(new URL('buildings.bin', PUB));
    const res = await decodeBuildingsFile('http://x/buildings.bin', memFetch({ 'buildings.bin': ab(buf) }));
    const city = JSON.parse(readFileSync(new URL('city.json', PUB), 'utf8'));
    const pos = buildingPositions(res, city.buildings);
    const ref = decodeBuildings(new Uint8Array(ab(buf)), city.buildings);
    expect(pos.length).toBe(ref.length);
    expect(Buffer.compare(Buffer.from(pos.buffer, pos.byteOffset, pos.byteLength), Buffer.from(ref.buffer, ref.byteOffset, ref.byteLength))).toBe(0);
  }, 60000);
});
