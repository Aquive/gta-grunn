import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { photoKey, photoPose, planShots, photoIndex, atlasCrop, itemAt } from '../src/lib/verkenFoto.js';
import { LANDMARKS } from '../src/lib/verkenLandmarks.js';
import { WANDELROUTES } from '../src/lib/wandelroutes.js';

describe('verkenFoto', () => {
  it('sleutels: landmark lm:<id>, verbetering/pand eigen id', () => {
    expect(photoKey({ id: 'martinitoren', cat: 'kerk' })).toBe('lm:martinitoren');
    expect(photoKey({ id: 'hand:fietsen' })).toBe('hand:fietsen');
    expect(photoKey({ id: 'pand:forum' })).toBe('pand:forum');
    expect(photoKey({})).toBeNull();
  });

  it('standpunt gaat voor, anders de loopcamera achter de spawn', () => {
    expect(photoPose({ view: { pos: [1, 2, 3], look: [4, 5, 6], fov: 50 } })).toEqual({ campos: '1,2,3', look: '4,5,6', fov: 50 });
    const p = photoPose({ walk: [10, 20, 0] }); // h = 0: kijkt naar het noorden (-z)
    expect(p.campos).toBe('10,2.65,25.5');
    expect(p.look).toBe('10,2.2,-5');
    expect(photoPose({})).toBeNull();
  });

  it('gelijke standpunten delen één foto', () => {
    const v = { pos: [0, 2, 0], look: [1, 2, 1] };
    const { shots, keys } = planShots([{ id: 'a', cat: 'x', view: v, walk: [0, 0, 0] }, { id: 'hand:b', view: v }, { id: 'hand:c', walk: [50, 50, 1] }]);
    expect(shots.length).toBe(2);
    expect(keys['lm:a']).toBe(keys['hand:b']);
    expect(keys['hand:c']).toBe(1);
    expect(itemAt({ walk: [3, 4, 0] })).toEqual([3, 4]);
  });

  it('foto-index: eigen sleutel, anders de dichtstbijzijnde binnen 40 m', () => {
    const m = { keys: { 'lm:a': 0 }, at: [[0, 0], [100, 0]] };
    expect(photoIndex(m, { id: 'a', cat: 'x' })).toBe(0);
    expect(photoIndex(m, { id: 'log:1', walk: [95, 10, 0] })).toBe(1);
    expect(photoIndex(m, { id: 'log:2', walk: [500, 0, 0] })).toBe(-1);
    expect(photoIndex(null, { id: 'a', cat: 'x' })).toBe(-1);
  });

  it('atlas-uitsnede in procenten', () => {
    expect(atlasCrop(0, 10, 11)).toEqual({ size: '1000% 1100%', pos: '0% 0%' });
    expect(atlasCrop(19, 10, 11)).toEqual({ size: '1000% 1100%', pos: '100% 10%' });
  });

  it('gecommitte atlas dekt alle landmarks en wandelroutes en blijft onder 1,5 MB', () => {
    const json = 'public/verken/fotos.json', webp = 'public/verken/fotos.webp';
    if (!existsSync(json)) return; // nog niet gerenderd (scripts/verken-fotos.mjs)
    const m = JSON.parse(readFileSync(json, 'utf8'));
    for (const l of LANDMARKS) expect(m.keys[`lm:${l.id}`], l.id).toBeTypeOf('number');
    for (const r of WANDELROUTES) expect(m.keys[`lm:${r.stops[0]}`], r.id).toBeTypeOf('number');
    expect(Math.max(...Object.values(m.keys))).toBeLessThan(m.cols * m.rows);
    expect(statSync(webp).size).toBeLessThan(1.5 * 1024 * 1024);
  });
});
