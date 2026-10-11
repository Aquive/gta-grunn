import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { trafficCullEnabled, measureAgents, compactOrder, inView, wantLod, CULL_FAR } from '../src/lib/trafficCull.js';

const agent = (x, z, extra = {}) => ({ x, z, prevX: x, prevZ: z, gy: 0, ...extra });
// camera op (0, 2, 0), kijkt naar −z
function planes() {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, 1500);
  cam.position.set(0, 2, 0); cam.lookAt(0, 2, -10); cam.updateMatrixWorld(true);
  const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  return f.planes;
}

describe('trafficCull', () => {
  it('schakelaar ?trafficcull=0', () => {
    expect(trafficCullEnabled('')).toBe(true);
    expect(trafficCullEnabled('?trafficcull=0')).toBe(false);
    expect(trafficCullEnabled('?x=1&trafficcull=1')).toBe(true);
  });

  it('voor de camera zichtbaar, erachter en ver weg niet', () => {
    const front = agent(0, -40), behind = agent(0, 60), far = agent(0, -400), side = agent(80, -20);
    measureAgents([front, behind, far, side], 1, planes(), 0, 2, 0);
    expect(inView(front, 3, 150)).toBe(true);
    expect(inView(behind, 3, 150)).toBe(false);
    expect(inView(far, 3, 150)).toBe(false);
    expect(inView(far, 3, 900)).toBe(true);
    expect(inView(side, 3, 150)).toBe(false);
  });

  it('marge: net buiten de rand telt nog mee (camera loopt een frame achter)', () => {
    // halve horizontale openingshoek ≈ 45,7°; op 20 m vóór de camera ligt de rand op x ≈ 20,5
    const edge = agent(22, -20);
    measureAgents([edge], 1, planes(), 0, 2, 0);
    expect(edge.cullD).toBeLessThan(0);
    expect(inView(edge, 1.5, 300)).toBe(true);
  });

  it('interpoleert tussen vorige en huidige stap', () => {
    const a = { prevX: 0, prevZ: 60, x: 0, z: -40, gy: 0 };
    measureAgents([a], 0, planes(), 0, 2, 0);
    expect(inView(a, 3, 150)).toBe(false);
    measureAgents([a], 1, planes(), 0, 2, 0);
    expect(inView(a, 3, 150)).toBe(true);
  });

  it('compacte volgorde: zichtbare indices vooraan, verwijderde nooit; zonder culling alles behalve verwijderd', () => {
    const list = [agent(0, -30), agent(0, 50), agent(5, -60, { removed: true }), agent(-3, -10)];
    measureAgents(list, 1, planes(), 0, 2, 0);
    const out = new Int32Array(list.length);
    expect(compactOrder(list, out, true, 3, CULL_FAR.bus)).toBe(2);
    expect([...out.slice(0, 2)]).toEqual([0, 3]);
    expect(compactOrder(list, out, false, 3, CULL_FAR.bus)).toBe(3);
    expect([...out.slice(0, 3)]).toEqual([0, 1, 3]);
  });

  it('LOD met hysterese', () => {
    expect(wantLod(70, false)).toBe(false);
    expect(wantLod(80, false)).toBe(true);
    expect(wantLod(70, true)).toBe(true);
    expect(wantLod(60, true)).toBe(false);
  });
});

describe('trafficCull: volgorde met de camera', () => {
  // auto 40 m rechts van de kijklijn op 30 m: net buiten het beeld; na een draai naar rechts erin
  it('gebruikt de zojuist gedraaide camera (kleine marge)', () => {
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, 1500);
    const cull = (a) => {
      cam.updateMatrixWorld(true);
      const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const p = cam.matrixWorld.elements;
      measureAgents([a], 1, f.planes, p[12], p[13], p[14]);
      return inView(a, 3, 150);
    };
    const a = agent(40, -30);
    cam.position.set(0, 2, 0); cam.lookAt(0, 2, -10);
    expect(cull(a)).toBe(false);
    cam.lookAt(10, 2, -10); // net gedraaid
    expect(cull(a)).toBe(true);
    cam.lookAt(-10, 2, -10);
    expect(cull(a)).toBe(false);
  });
  it('marge is klein: ruim buiten het beeld valt weg', () => {
    const a = agent(0, 100); // achter de camera
    measureAgents([a], 1, planes(), 0, 2, 0);
    a.cullD = -6; a.camD = 100;
    expect(inView(a, 3, 150)).toBe(false);
  });
});
