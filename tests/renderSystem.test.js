// RenderSystem (src/renderSystem.js): camera-toestand uit de URL, zoals main.js die vóór de refactor opbouwde.
import { describe, it, expect, vi } from 'vitest';
import { createCamState } from '../src/renderSystem.js';

const city = { buildings: [], landmarks: [] };
const st = (search) => createCamState({ q: new URLSearchParams(search), city, search });

describe('createCamState', () => {
  it('zonder parameters: geen inspectie, geen schok', () => {
    const s = st('');
    expect(s).toMatchObject({ inspect: null, carFront: false, camPose: null, fpCam: null, shake: 0 });
    expect(s.shakeOff.toArray()).toEqual([0, 0, 0]);
  });
  it('?cam=x,z → vaste inspectie op dat punt; ?cam=car → carFront zonder inspectie', () => {
    expect(st('?cam=12,-34').inspect).toEqual({ x: 12, z: -34 });
    expect(st('?cam=car')).toMatchObject({ inspect: null, carFront: true });
  });
  it('?campos= → inspectie op de camerapositie; ?cam= gaat voor', () => {
    const s = st('?campos=-10,1.7,70&look=-10,5,0');
    expect(s.camPose).not.toBeNull();
    expect(s.inspect).toEqual({ x: -10, z: 70 });
    expect(st('?campos=-10,1.7,70&look=-10,5,0&cam=1,2').inspect).toEqual({ x: 1, z: 2 });
  });
  it('onbekend landmark: waarschuwing, geen inspectie', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(st('?cam=bestaatniet').inspect ?? null).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
  it('dev: __setCamPose verplaatst camPose en inspect samen', () => {
    const s = createCamState({ q: new URLSearchParams('?campos=0,2,0&look=1,2,0'), city, search: '?campos=0,2,0&look=1,2,0', dev: true });
    globalThis.__setCamPose('?campos=5,2,6&look=1,2,0');
    expect(s.inspect).toEqual({ x: 5, z: 6 });
    expect(s.camPose.pos[0]).toBe(5);
    delete globalThis.__setCamPose;
  });
});
