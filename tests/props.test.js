import { describe, it, expect } from 'vitest';
import { MASS } from '../src/lib/softHit.js';
import { buildProps } from '../src/props.js';
import { createGrid, findCollision, resolveCollisions, takeBroken } from '../src/lib/collision.js';
import { createCar } from '../src/lib/car.js';

const city = {
  roads: [{ name: 'Teststraat', points: [[-50, 0], [50, 0]] }],
  props: [
    { kind: 'tree', x: 10, z: 10 },
    { kind: 'tree', x: 20, z: 10 },
    { kind: 'bikes', x: 0, z: 5, rot: 1.57, capacity: 20 },
    { kind: 'bikes', x: 0, z: 9, rot: 0, capacity: 400 },
    { kind: 'lamp', x: -5, z: 5 },
    { kind: 'busstop', x: 30, z: 4, rot: 1.57, name: 'Grote Markt' },
    { kind: 'busstop', x: 40, z: 4, rot: 1.57, name: 'Vismarkt' },
  ],
};

describe('buildProps', () => {
  const p = buildProps(city);
  it('telt per soort, fietsen = ceil(capacity/2) met max 30 per rek', () => {
    expect(p.counts).toMatchObject({ tree: 2, bikes: 2, bicycles: 10 + 30, lamp: 1, busstop: 2 });
  });
  it('gebruikt hoogstens 16 meshes (draw calls)', () => {
    expect(p.group.children.length).toBeLessThanOrEqual(16);
  });
  it('bomen, bushaltes, lantaarns en rekfietsen hebben een botsvlak; allemaal zacht (omrijden, lib/softHit.js)', () => {
    // 2 bomen + 1 lantaarn + 2 abri's (geen statische bus meer) + 40 rekfietsen
    expect(p.collisionPolygons).toHaveLength(2 + 1 + 2 + 40);
    expect(p.collisionPolygons.every((q) => q.mass > 0)).toBe(true); // niets blokkeert een voertuig
    const grid = createGrid(p.collisionPolygons, 50);
    const car = (x, z) => ({ ...createCar({ x, z, heading: 0 }), x, z });
    expect(findCollision(grid, car(10, 10))).not.toBeNull(); // boom
    expect(findCollision(grid, car(0, 5))?.mass).toBe(MASS.fiets); // fietsenrek
    expect(findCollision(grid, car(-5, 5))).not.toBeNull(); // lantaarn (staand)
  });
  it('is deterministisch', () => {
    const name = 'boom-blad';
    const a = buildProps(city).group.getObjectByName(name)._colorsTexture.image.data;
    expect([...a]).toEqual([...p.group.getObjectByName(name)._colorsTexture.image.data]);
  });
  it('werkt zonder props', () => {
    expect(buildProps({ roads: [], props: [] }).group.children).toHaveLength(0);
  });
  it('zet geen statische bus bij haltes (alleen het hokje botst)', () => {
    const r = buildProps({ roads: city.roads, props: [{ kind: 'busstop', x: 30, z: 5, rot: 1.57, name: 'Breed' }] });
    expect(r.collisionPolygons).toHaveLength(1);
    expect(r.group.children.map((m) => m.name).sort()).toEqual(['abri-borden', 'abri-frame', 'abri-glas', 'abri-posters']);
  });
});

describe('omrijdbare lantaarns', () => {
  it('valt om bij snelheid en verdwijnt uit de botsing; stapvoets blijft hij staan (maar blokkeert niet)', () => {
    const p = buildProps(city);
    const grid = createGrid(p.collisionPolygons, 50);
    const slow = { ...createCar({ x: -5, z: 8, heading: 0 }), speed: 0.5 }; // noord (-z) naar de paal op z=5, stapvoets
    slow.z = 7.2; slow.prevZ = 7.2;
    resolveCollisions(slow, grid);
    expect(p.lamps.isBroken(0)).toBe(false);
    expect(slow.z).toBe(7.2); // blokkeert niet (omrijden): de auto wordt niet teruggeduwd
    expect(takeBroken()).toHaveLength(0);
    const fast = { ...createCar({ x: -5, z: 7.2, heading: 0 }), speed: 9 };
    fast.prevZ = 8;
    resolveCollisions(fast, grid);
    const b = takeBroken();
    expect(b).toHaveLength(1);
    expect(fast.speed).toBeGreaterThan(5); // geen harde stop
    expect(p.lamps.breakLamp(b[0].poly.lampIndex, b[0].dx, b[0].dz)).toBe(true);
    expect(p.lamps.breakLamp(0, 0, -1)).toBe(false);
    p.lamps.update(0.7);
    expect(findCollision(grid, { ...createCar({ x: -5, z: 5, heading: 0 }) })).toBeNull();
    p.lamps.reset();
    expect(findCollision(grid, createCar({ x: -5, z: 5, heading: 0 }))).not.toBeNull();
  });
});

describe('bomen in buildProps', () => {
  const trees = Array.from({ length: 60 }, (_, i) => ({ kind: 'tree', x: (i % 10) * 12, z: Math.floor(i / 10) * 12 + 20 }));
  const c = { roads: [{ kind: 'residential', group: 'road', width: 6, points: [[-50, 0], [200, 0]] }], props: [...trees, { kind: 'tree', x: 5, z: 0.2 }, { kind: 'tree', x: 12.5, z: 20 }] };
  const p = buildProps(c);
  it('filtert rijbaan- en dubbele bomen en meldt aantallen', () => {
    expect(p.counts.tree).toBe(60);
    expect(p.treeStats.raw).toBe(62);
    expect(p.treeStats.removed).toMatchObject({ road: 1, duplicate: 1 });
    expect(p.collisionPolygons).toHaveLength(60);
  });
  it('tekent alle bomen met twee BatchedMeshes (schors, blad) en één impostor-mesh', () => {
    const meshes = p.group.children.filter((m) => m.name.startsWith('boom-'));
    expect(meshes.map((m) => m.name).sort()).toEqual(['boom-blad', 'boom-impostor', 'boom-schors']);
    for (const m of meshes.filter((x) => x.isBatchedMesh)) { expect(m.instanceCount).toBe(60); expect(m.castShadow).toBe(true); }
    const imp = p.group.getObjectByName('boom-impostor');
    expect(imp.geometry.instanceCount).toBe(60);
    expect(imp.castShadow).toBe(true);
  });
  it('LOD: dichtbij vertakt model + blad, ver alleen de impostor', () => {
    const blad = p.group.getObjectByName('boom-blad'), schors = p.group.getObjectByName('boom-schors');
    const visible = (m) => Array.from({ length: m.instanceCount }, (_, i) => m.getVisibleAt(i)).filter(Boolean).length;
    p.trees.update({ x: 50, y: 2, z: 40 }, 1);
    expect(p.trees.nearCount()).toBe(60);
    expect(visible(blad)).toBe(60);
    expect(visible(schors)).toBe(60);
    p.trees.update({ x: 5000, y: 2, z: 40 }, 2);
    expect(p.trees.nearCount()).toBe(0);
    expect(visible(blad)).toBe(0);
    expect(visible(schors)).toBe(0);
  });
  it('vertexbudget per vertakt model blijft binnen 4000', () => {
    for (const s of Object.values(p.treeStats.models.perType)) expect(s.bark + s.leaves).toBeLessThan(4000);
  });
});

describe('abri (bushokje)', () => {
  const p = buildProps(city);
  const named = (n) => p.group.children.find((m) => m.name === n);
  it('frame en glas instanced per halte, posters en borden elk één mesh', () => {
    expect(named('abri-frame').count).toBe(2);
    expect(named('abri-glas').count).toBe(2);
    expect(named('abri-posters').geometry.attributes.position.count).toBe(2 * 3 * 4); // voor, achter, info
    expect(named('abri-borden').geometry.attributes.position.count).toBe(2 * 2 * 4); // twee kanten
    expect(p.abriPosterMaterial).toBeTruthy();
  });
  it('open voorkant naar de weg, botsingsrechthoek rond het hokje', () => {
    // halte op z=4 boven de weg z=0 (geen grondlaag: stoeprand op de halve OSM-breedte 3 m): voorrand 0,7 m achter de
    // stoeprand, oorsprong nog 0,78 m (halve diepte) verder: z ≈ 4,48; frame-matrix draait lokale +z naar de weg (-z)
    const e = named('abri-frame').instanceMatrix.array;
    expect(e[14]).toBeCloseTo(3 + 0.7 + 0.78, 1);
    expect(e[10]).toBeCloseTo(-1, 5); // lokale z-as wijst naar -z (weg)
    const grid = createGrid(p.collisionPolygons, 50);
    expect(findCollision(grid, { ...createCar({ x: 40, z: 4.5, heading: 0 }), x: 40, z: 4.5 })).not.toBeNull();
  });
});

describe('abri richt zich op de busroute', () => {
  it('kiest de busroute boven een dichterbij liggende wegas', () => {
    const c = {
      roads: [{ name: 'Noordbaan', points: [[-50, 0], [50, 0]] }, { name: 'Zuidbaan', points: [[-50, 10], [50, 10]] }],
      busRoutes: [{ ref: '8', points: [[-50, 11], [50, 11]], stops: [] }],
      props: [{ kind: 'busstop', x: 0, z: 4, rot: 1.57, name: 'Midden' }],
    };
    const e = buildProps(c).group.children.find((m) => m.name === 'abri-frame').instanceMatrix.array;
    expect(e[10]).toBeCloseTo(1, 5); // lokale +z (open kant) wijst naar +z: de busroute
    expect(e[14]).toBeCloseTo(11 - (3 + 0.7 + 0.78), 5); // aan de haltekant van de busroute, 0,7 m achter de stoeprand
  });
});
