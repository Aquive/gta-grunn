// Schil onder gebakken panden (src/lib/panden.js: modelProfile, shellPlanes, shellCap, capShell, fitShells).
import { describe, it, expect } from 'vitest';
import { modelProfile, shellPlanes, shellCap, capShell, fitShells, materialHex, parsePlacements, SCHIL_HELLING, shellFronts, pushShell, SCHIL_TERUG, SCHIL_UIT } from '../src/lib/panden.js';
import { applyCamPose } from '../src/lib/camPose.js';

const prim = (material, pts, rgb = [10, 20, 30]) => ({
  material, positions: new Float32Array(pts.flat()), normals: new Float32Array(pts.length * 3),
  colors: new Uint8Array(pts.flatMap(() => rgb)), indices: new Uint16Array([0, 1, 2]),
});
// gevelplaat tot 12 m op z = 0..0,5, dak over de hele breedte tot 3 m diep oplopend naar 14 m
const dakvlak = { ...prim('dak', [[-3, 12, 0], [3, 12, 0], [3, 14, -3], [-3, 14, -3]], [60, 64, 70]), indices: new Uint16Array([0, 1, 2, 0, 2, 3]) };
const gevel = { name: 'g-voor', prims: [prim('baksteen', [[-3, 0, 0], [3, 0, 0.5], [0, 12, 0.2]]), dakvlak] };
const plaat = { name: 'p-voor', prims: [prim('baksteen', [[-3, 0, 0], [3, 0, 0.4], [0, 10, 0]])] };

describe('modelProfile', () => {
  it('gevelplaat + dakvlak: voor, diepte, achter en helling uit het model', () => {
    const p = modelProfile(gevel);
    expect(p.voor).toBe(12);
    expect(p.diepte).toBe(3);
    expect(p.achter).toBe(14);
    expect(p.helling).toBeCloseTo(2 / 3);
  });
  it('alleen een plaat (of een ondiepe kap): standaardhelling', () => {
    expect(modelProfile(plaat)).toMatchObject({ voor: 10, helling: SCHIL_HELLING });
    const kap = { name: 'k', prims: [prim('dak', [[0, 10, 0], [1, 10, 0], [0, 12, -1]])] };
    expect(modelProfile(kap).helling).toBe(SCHIL_HELLING);
  });
  it('lege knoop: null', () => expect(modelProfile(undefined)).toBeNull());
});

// pand: footprint x −3..3, z −10..0, gevel op z = 0 met de normaal naar −z... hier naar +z (richting 180 = zuid)
const placement = (extra = {}) => parsePlacements({ v: 1, panden: [{ naam: 't', glb: 't.glb', bag: ['1'], delen: [{ knoop: 'g-voor', bag: '1', anker: [0, 0], richting: 180, breedte: 6, ...extra }] }] });
const glbs = new Map([['t.glb', { nodes: [gevel, plaat], materials: [] }]]);

describe('shellPlanes / shellCap', () => {
  it('vlak op de gevellijn = bovenkant model, naar achteren oplopend', () => {
    const planes = shellPlanes(placement(), glbs).get('1');
    expect(planes).toHaveLength(2);
    expect(shellCap(planes, 0, 0)).toBeCloseTo(12);
    expect(shellCap(planes, 2, -3)).toBeCloseTo(14); // 3 m achter de gevel (normaal +z, dus z = −3)
    expect(shellCap([], 0, 0)).toBe(Infinity);
  });
  it('placements gaan voor: schil { hoogte, helling } of false', () => {
    expect(shellCap(shellPlanes(placement({ schil: { hoogte: 9, helling: 0 } }), glbs).get('1'), 0, -5)).toBe(9);
    expect(shellPlanes(placement({ schil: false }), glbs).has('1')).toBe(false);
  });
  it('meerdere gevels: het laagste vlak telt', () => {
    const planes = [{ anker: [0, 0], normaal: [0, 1], hoogte: 12, helling: 0.5 }, { anker: [3, -5], normaal: [1, 0], hoogte: 8, helling: 0.5 }];
    expect(shellCap(planes, 3, -5)).toBeCloseTo(8);
    expect(shellCap(planes, -3, 0)).toBeCloseTo(11); // zijvlak: 8 + 0,5·6 < 12
    expect(shellCap(planes, 3, 0)).toBeCloseTo(8); // op de zijgevel
  });
});

describe('capShell', () => {
  // twee muurdriehoeken (gevel) + een dakdriehoek die boven het model uitsteekt
  const pos = () => new Float32Array([
    -3, 0, 0, 3, 0, 0, 3, 13, 0, // muur: hoekpunt op 13 m (boven de kroonlijst van 12 m)
    -3, 0, 0, 3, 13, 0, -3, 13, 0,
    -3, 13, 0, 3, 13, 0, 0, 18, -5, // dak: nok 18 m op 5 m diep
  ]);
  const b = { wallStart: 0, wallCount: 18, roofStart: 18, roofCount: 9 };
  const planes = [{ anker: [0, 0], normaal: [0, 1], hoogte: 12, helling: 0.5 }];
  it('hoekpunten boven het vlak gaan omlaag, de rest blijft', () => {
    const p = pos();
    expect(capShell(p, b, planes)).toBe(6);
    expect(p[1]).toBe(0);
    expect(p[7]).toBeCloseTo(12);
    expect(p[25]).toBeCloseTo(14.5); // 12 + 0,5·5
  });
  it('gedeelde hoekpunten krijgen dezelfde hoogte (schil blijft dicht) en geen punt komt boven het vlak', () => {
    const p = pos();
    capShell(p, b, planes);
    expect(p[7]).toBe(p[13]); // (3,13,0) in beide muurdriehoeken
    expect(p[13]).toBe(p[22]); // en in het dak
    for (let i = 0; i < p.length; i += 3) expect(p[i + 1]).toBeLessThanOrEqual(shellCap(planes, p[i], p[i + 2]) + 1e-6);
  });
  it('nooit onder de grond, zonder vlakken niets', () => {
    const p = pos();
    capShell(p, b, [{ anker: [0, 0], normaal: [0, 1], hoogte: -5, helling: 0 }]);
    expect(Math.min(...p.filter((_, i) => i % 3 === 1))).toBe(0);
    expect(capShell(pos(), b, [])).toBe(0);
    expect(capShell(pos(), b, undefined)).toBe(0);
  });
});

describe('fitShells', () => {
  it('drukt de schil van gemarkeerde panden en zet de dakkleur uit het model', () => {
    const p = new Float32Array([-3, 0, 0, 3, 0, 0, 3, 13, 0, 0, 0, 0, 0, 0, 0, 0, 20, 0]);
    const city = { buildings: [
      { id: '1', source: 'bag', pand3d: 't', wallStart: 0, wallCount: 9, roofStart: 9, roofCount: 0 },
      { id: '2', source: 'bag', wallStart: 9, wallCount: 9, roofStart: 18, roofCount: 0 },
    ] };
    const r = fitShells(city, p, placement(), glbs);
    expect(r).toEqual({ panden: 1, hoekpunten: 1, terug: 3 }); // de drie hoekpunten op het modelvlak wijken eerst SCHIL_TERUG
    expect(p[8]).toBeCloseTo(-SCHIL_TERUG);
    expect(p[7]).toBeCloseTo(12 + (2 / 3) * SCHIL_TERUG);
    expect(p[16]).toBe(20); // ander pand ongemoeid
    expect(city.buildings[0].roofColour).toBe('#3c4046');
    expect(city.buildings[1].roofColour).toBeUndefined();
  });
  it('dakKleur in placements gaat voor', () => {
    const pl = parsePlacements({ v: 1, panden: [{ naam: 't', glb: 't.glb', dakKleur: '#112233', bag: ['1'], delen: [{ knoop: 'p-voor', bag: '1', anker: [0, 0], richting: 180, breedte: 6 }] }] });
    const city = { buildings: [{ id: '1', source: 'bag', pand3d: 't', wallStart: 0, wallCount: 0, roofStart: 0, roofCount: 0 }] };
    fitShells(city, new Float32Array(0), pl, glbs);
    expect(city.buildings[0].roofColour).toBe('#112233');
  });
  it('materialHex: gemiddelde, null zonder materiaal', () => {
    expect(materialHex({ nodes: [gevel] }, ['g-voor'])).toBe('#3c4046');
    expect(materialHex({ nodes: [plaat] }, ['p-voor'])).toBeNull();
  });
});

describe('pushShell: schil achter het modelvlak', () => {
  // modelvlak op z = 0, normaal +z (richting 180), breedte 6 m (x −3..3)
  const fronts = () => shellFronts(placement()).get('1');
  it('hoekpunten vóór of net achter het modelvlak gaan naar SCHIL_TERUG erachter, de rest blijft', () => {
    const p = new Float32Array([
      0, 5, 0.05, // 5 cm vóór het model (Vismarkt 28): terug
      1, 5, -0.01, // net erachter: terug
      2, 5, -0.2, // ver genoeg erachter: blijft
      5, 5, 0.05, // buiten de gevelbreedte (buurpand): blijft
      0, 5, SCHIL_UIT + 0.1, // ander bouwdeel ver vóór de gevel: blijft
    ]);
    const b = { wallStart: 0, wallCount: 15, roofStart: 15, roofCount: 0 };
    expect(pushShell(p, b, fronts())).toBe(2);
    expect(p[2]).toBeCloseTo(-SCHIL_TERUG); expect(p[5]).toBeCloseTo(-SCHIL_TERUG);
    expect(p[0]).toBeCloseTo(0); expect(p[1]).toBe(5); // alleen langs de normaal
    expect(p[8]).toBeCloseTo(-0.2); expect(p[11]).toBeCloseTo(0.05); expect(p[14]).toBeCloseTo(SCHIL_UIT + 0.1);
  });
  it('gelijke posities blijven gelijk (schil blijft dicht); schil: false doet niet mee', () => {
    const p = new Float32Array([0.5, 3, 0.02, 0.5, 3, 0.02, 0.5, 3, 0.02]);
    pushShell(p, { wallStart: 0, wallCount: 9 }, fronts());
    expect(p[2]).toBe(p[5]); expect(p[5]).toBe(p[8]);
    expect(shellFronts(placement({ schil: false })).has('1')).toBe(false);
    expect(pushShell(p, { wallStart: 0, wallCount: 9 }, undefined)).toBe(0);
  });
});

describe('applyCamPose', () => {
  it('zonder up gaat de camera weer rechtop', () => {
    const v = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } });
    const cam = { position: v(), up: v(), fov: 50, lookAt() {}, updateProjectionMatrix() {} };
    applyCamPose(cam, { pos: [0, 1.6, 0], look: [0, 1.6, 10], up: [0.2, 0.9, 0], fov: null });
    expect(cam.up.x).toBe(0.2);
    applyCamPose(cam, { pos: [0, 1.6, 0], look: [0, 1.6, 10], up: null, fov: null });
    expect([cam.up.x, cam.up.y, cam.up.z]).toEqual([0, 1, 0]);
  });
});

describe('shellPlanes met een modeldak', () => {
  it('tot de achterkant van het dak de dakhelling, daarachter de standaardhelling vanaf de top', () => {
    const planes = shellPlanes(placement(), glbs).get('1');
    expect(planes).toHaveLength(2);
    expect(shellCap(planes, 0, -1.5)).toBeCloseTo(13); // halverwege het modeldak
    expect(shellCap(planes, 0, -3)).toBeCloseTo(14); // top van het modeldak
    expect(shellCap(planes, 0, -7)).toBeCloseTo(14 + SCHIL_HELLING * 4); // daarachter flauw (niet 12 + 2/3·7)
  });
});

// Mansardedak (scripts/bake/huisKit.mjs roofBack) met een smalle kajuit vóór z = −0,5, naar Stationsstraat 6:
// gevel 6,8 m breed tot 8,2 m, kroonlijst tot 9,5 m, leien dak van 9,2 m (z = 0,49) naar 11,55 m op 6 m diep,
// kajuit (2,6 m breed) met voorvlak op z = −0,22 en top 12,9 m, zijwangen tot 1,3 m diep (12,26 m).
const mesh = (material, pts, tris) => ({
  material, positions: new Float32Array(pts.flat()), normals: new Float32Array(pts.length * 3),
  colors: new Uint8Array(pts.flatMap(() => [40, 40, 40])), indices: new Uint16Array(tris.flat()),
});
const blok = (material, x0, y0, z0, x1, y1, z1) => mesh(material,
  [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
  [[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6], [3, 2, 6], [3, 6, 7], [0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2], [0, 3, 7], [0, 7, 4]]);
const mansarde = { name: 'm-voor', prims: [
  blok('baksteen', -3.4, 0, 0, 3.4, 8.2, 0.14), // gevelplaat
  blok('pleister', -3.52, 8.25, 0, 3.52, 9.5, 0.69), // kroonlijst
  mesh('dak', [[-3.35, 9.2, 0.49], [3.35, 9.2, 0.49], [3.35, 11.55, -6], [-3.35, 11.55, -6], [-3.35, 9.2, -6], [3.35, 9.2, -6]], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [1, 5, 2]]),
  blok('pleister', -1.3, 9.2, -0.22, 1.3, 12.0, -0.36), // kajuit voorvlak
  mesh('pleister', [[-1.4, 12.2, -0.26], [1.4, 12.2, -0.26], [0, 12.9, -0.26]], [[0, 1, 2]]), // tympaan
  blok('pleister', -1.45, 9.2, -1.3, -1.3, 12.0, -0.16), blok('pleister', 1.3, 9.2, -1.3, 1.45, 12.0, -0.16), // zijwangen
  blok('dak', -1.45, 12.2, -1.3, 1.45, 12.26, -0.16), // kajuitdak
] };
const dakY = (t) => 9.2 + (11.55 - 9.2) * (t + 0.49) / 6.49; // hoogte van het leien dak t m achter de gevellijn

describe('mansardedak met kajuit (roofBack)', () => {
  it('dak = voet en top van het leien dak (de smalle kajuit telt niet mee); voor/achter blijven het hoogste punt', () => {
    const p = modelProfile(mansarde);
    expect(p.voor).toBeCloseTo(12.9);
    expect(p.dak.voet).toBeGreaterThan(9.1);
    expect(p.dak.voet).toBeLessThanOrEqual(9.4);
    expect(p.dak.top).toBeCloseTo(11.55);
  });
  it('geen dak-veld zonder oplopend dakvlak over de breedte (topgevel, alleen een kajuit)', () => {
    expect(modelProfile(plaat).dak).toBeUndefined();
    const alleenKajuit = { name: 'k', prims: mansarde.prims.filter((p) => p.material !== 'dak' || p.positions.length !== 18) };
    expect(modelProfile(alleenKajuit).dak).toBeUndefined();
  });
  it('de schil blijft onder het leien dak (geen baksteenblok boven de kroonlijst)', () => {
    const pl = parsePlacements({ v: 1, panden: [{ naam: 'm', glb: 'm.glb', bag: ['2'], delen: [{ knoop: 'm-voor', bag: '2', anker: [0, 0], richting: 180, breedte: 6.8 }] }] });
    const planes = shellPlanes(pl, new Map([['m.glb', { nodes: [mansarde], materials: [] }]])).get('2');
    for (const t of [0, 0.5, 1, 2, 3, 4, 5, 6]) expect(shellCap(planes, 2.5, -t)).toBeLessThanOrEqual(dakY(t) + 0.15);
  });
});

describe('mansardedak: index en A/B', () => {
  it('panden-index bewaart dak (voet, top) en de schijn-GLB geeft het terug', async () => {
    const { indexEntry, glbsFromIndex, INDEX_VERSION } = await import('../src/lib/pandenIndex.js');
    const e = indexEntry({ nodes: [mansarde] });
    expect(e.n['m-voor'].prof.dak.top).toBeCloseTo(11.55);
    const g = glbsFromIndex({ v: INDEX_VERSION, glbs: { 'm.glb': e } }).get('m.glb');
    expect(modelProfile(g.nodes[0]).dak.voet).toBeCloseTo(modelProfile(mansarde).dak.voet, 3);
  });
  it('shellPlanes(…, { mansarde: false }) = alleen de oude vlakken (?mansarde=0)', () => {
    const pl = parsePlacements({ v: 1, panden: [{ naam: 'm', glb: 'm.glb', bag: ['2'], delen: [{ knoop: 'm-voor', bag: '2', anker: [0, 0], richting: 180, breedte: 6.8 }] }] });
    const g = new Map([['m.glb', { nodes: [mansarde], materials: [] }]]);
    expect(shellPlanes(pl, g, { mansarde: false }).get('2')).toHaveLength(1);
    expect(shellCap(shellPlanes(pl, g, { mansarde: false }).get('2'), 0, 0)).toBeCloseTo(12.9);
    expect(shellPlanes(pl, g).get('2')).toHaveLength(3);
  });
});
