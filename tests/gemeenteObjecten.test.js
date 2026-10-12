import { describe, it, expect } from 'vitest';
import { lampFromRow, containerFromRow, chargerFromRow, fountainFromRow, roadIndex, lampStyle, styleLamps, orientChargers, rotToward, CLASSIC_RADIUS } from '../src/lib/gemeenteObjecten.js';
import { buildGemeenteObjecten } from '../src/lib/gemeenteObjectenBuild.js';
import { filterTrees } from '../src/lib/trees.js';
import { lampStyleOf, LAMP_STYLES } from '../src/lib/lampStyles.js';
import { buildProps } from '../src/props.js';
import { project } from '../src/lib/coords.js';

const row = (o = {}) => ({ lat: 53.2194, lon: 6.5665, LICHTPUNT_SOORT: 'Lichtmast', ...o });
const roads = [
  { kind: 'residential', group: 'road', width: 6, points: [[0, 0], [100, 0]] },
  { kind: 'secondary', group: 'road', width: 10, points: [[0, 500], [1500, 500]] },
  { kind: 'footway', group: 'path', width: 2, points: [[0, 10], [100, 10]] },
];

describe('omzetting rijen', () => {
  it('lantaarn: alleen lichtmasten, met positie in meters', () => {
    const l = lampFromRow(row(), project);
    expect(l).toMatchObject({ kind: 'lamp', x: 0, z: 0, src: 'gem' });
    for (const s of ['Wandverlichting', 'Overspanningsverlichting', 'Grondspot', 'Tunnelverlichting']) expect(lampFromRow(row({ LICHTPUNT_SOORT: s }), project)).toBeNull();
    expect(lampFromRow({ LICHTPUNT_SOORT: 'Lichtmast' }, project)).toBeNull();
    expect(lampFromRow(row(), project, () => false)).toBeNull();
  });
  it('container: fractie wordt rest/glas/papier/textiel', () => {
    expect(containerFromRow(row({ FRACTIE: 'GLAS' }), project).frac).toBe('glas');
    expect(containerFromRow(row({ FRACTIE: 'RESTAFVAL' }), project).frac).toBe('rest');
    expect(containerFromRow(row({ FRACTIE: 'PAPIER' }), project).frac).toBe('papier');
    expect(containerFromRow(row({ FRACTIE: '?' }), project).frac).toBe('rest');
  });
  it('laadpaal en fontein', () => {
    expect(chargerFromRow(row({ STATUS_LAADPAAL: 'Bestaande laadpaal' }), project)).toMatchObject({ kind: 'charger' });
    expect(fountainFromRow(row({ NAAM: 'Fontein Hanzeplein ' }), project)).toMatchObject({ kind: 'fountain', name: 'Fontein Hanzeplein' });
  });
});

describe('stijl en richting', () => {
  const nearest = roadIndex(roads);
  it('nearest ziet alleen rijwegen binnen bereik, met richting naar de weg', () => {
    const n = nearest(50, 5);
    expect(n.road.kind).toBe('residential');
    expect(n.dx).toBeCloseTo(0); expect(n.dz).toBeCloseTo(-1); // de weg ligt noordwaarts (-z)
    expect(nearest(50, 200)).toBeNull();
  });
  it('klassiek in de binnenstad, modern daarbuiten, highway langs hoofdweg', () => {
    expect(lampStyle(10, 10, nearest(10, 10))).toBe('classic');
    expect(lampStyle(CLASSIC_RADIUS + 50, 10, null)).toBe('modern');
    expect(lampStyle(1000, 505, nearest(1000, 505))).toBe('highway');
  });
  it('styleLamps geeft een arm-richting naar de weg bij moderne masten, niet bij klassieke', () => {
    const [c, m] = styleLamps([{ kind: 'lamp', x: 50, z: 5 }, { kind: 'lamp', x: 900, z: 495 }], roads);
    expect(c).toMatchObject({ style: 'classic', rot: 0 });
    expect(m.style).toBe('highway');
    expect(m.rot).toBe(rotToward(0, 1)); // weg ligt zuidwaarts (+z)
  });
  it('rotToward: +x wijst naar de weg', () => {
    expect(rotToward(1, 0)).toBeCloseTo(0);
    expect(rotToward(0, -1)).toBeCloseTo(Math.PI / 2, 1);
  });
  it('laadpalen kijken naar de weg', () => {
    expect(orientChargers([{ kind: 'charger', x: 50, z: 5, rot: 0 }], roads)[0].rot).toBe(rotToward(0, -1));
  });
});

describe('opschonen en samenvoegen', () => {
  const city = {
    props: [{ kind: 'lamp', x: 1, z: 3 }, { kind: 'lamp', x: 400, z: 400 }, { kind: 'bench', x: 5, z: 5 }],
    roads: [{ kind: 'residential', group: 'road', width: 8, points: [[-100, 0], [100, 0]] }],
    buildings: [{ footprint: [[20, 20], [30, 20], [30, 30], [20, 30], [20, 20]] }],
    water: [{ polygon: [[50, 20], [60, 20], [60, 30], [50, 30], [50, 20]] }],
  };
  const ll = (x, z) => ({ lat: 53.2194 - z / 111194.9, lon: 6.5665 + x / (111194.9 * Math.cos(53.2194 * Math.PI / 180)) });
  const lamp = (x, z) => ({ ...ll(x, z), LICHTPUNT_SOORT: 'Lichtmast' });
  it('lantaarns: niet in gebouw/water/midden op de weg, wel op de stoeprand; OSM binnen 6 m vervalt, ver weg blijft (met stijl)', () => {
    const { props, stats } = buildGemeenteObjecten({ lichtmasten: [lamp(0, 5), lamp(25, 25), lamp(55, 25), lamp(70, 0), lamp(0, 3.4)] }, city, project);
    const lamps = props.filter((p) => p.kind === 'lamp');
    const at = (x, z) => lamps.find((l) => Math.hypot(l.x - x, l.z - z) < 0.3);
    expect(at(0, 5)).toBeTruthy();       // stoep (2,5 m binnen wegrand is nog ok)
    expect(at(25, 25)).toBeFalsy();      // in gebouw
    expect(at(55, 25)).toBeFalsy();      // in water
    expect(at(70, 0)).toBeFalsy();       // midden op de rijbaan
    expect(lamps.some((l) => l.src !== 'gem' && l.x === 1)).toBe(false); // OSM-lantaarn bij (0,5) vervangen
    expect(lamps.some((l) => l.x === 400 && l.style)).toBe(true);        // OSM buiten dekking blijft, met stijl
    expect(props.some((p) => p.kind === 'bench')).toBe(true);
    expect(stats.lamps.osmDropped).toBe(1);
  });
  it('containers staan dicht bij elkaar zonder dubbelencheck', () => {
    const { props } = buildGemeenteObjecten({ containersGlas: [{ ...ll(0, 6), FRACTIE: 'GLAS' }, { ...ll(0.8, 6), FRACTIE: 'GLAS' }], fonteinen: [{ ...ll(40, 6), NAAM: 'F' }], laadpalen: [{ ...ll(10, 6), STATUS_LAADPAAL: 'x' }] }, city, project);
    expect(props.filter((p) => p.kind === 'container')).toHaveLength(2);
    expect(props.filter((p) => p.kind === 'fountain')).toHaveLength(1);
    expect(props.filter((p) => p.kind === 'charger')[0].rot).toBe(rotToward(0, -1));
  });
  it('filterTrees minSpacing 0 houdt dubbelen, roadMargin maakt de weg strenger of milder', () => {
    const pts = [{ x: 0, z: 0 }, { x: 0.5, z: 0 }];
    expect(filterTrees(pts, { minSpacing: 0 }).kept).toHaveLength(2);
    expect(filterTrees(pts).kept).toHaveLength(1);
    const r = [{ kind: 'residential', group: 'road', width: 8, points: [[-50, 0], [50, 0]] }];
    expect(filterTrees([{ x: 0, z: 2 }], { roads: r }).kept).toHaveLength(0);
    expect(filterTrees([{ x: 0, z: 2 }], { roads: r, roadMargin: 2.5 }).kept).toHaveLength(1);
  });
});

describe('props.js met gemeente-objecten', () => {
  const city = {
    roads: [], props: [
      { kind: 'lamp', x: 0, z: 0, style: 'classic' }, { kind: 'lamp', x: 5, z: 0, style: 'modern', rot: 1 }, { kind: 'lamp', x: 10, z: 0, style: 'highway', rot: 0 }, { kind: 'lamp', x: 15, z: 0 },
      { kind: 'container', x: 20, z: 0, frac: 'glas' }, { kind: 'charger', x: 25, z: 0, rot: 0.5 }, { kind: 'fountain', x: 40, z: 0 },
    ],
  };
  const p = buildProps(city);
  it('telt en voegt hoogstens 4 meshes toe aan de oude paal+kop', () => {
    expect(p.counts).toMatchObject({ lamp: 4, container: 1, charger: 1, fountain: 1 });
    expect(p.group.children.length).toBe(3 + 1 + 3); // drie lantaarnmodellen + verre variant van modern (alleen stijlen met >1 lamp) + containers, laadpalen, fonteinen
    expect(p.group.getObjectByName('containers').count).toBe(1);
  });
  it('lantaarnmodel: klassiek heeft geen arm, onbekende stijl valt terug op modern', () => {
    expect(lampStyleOf({ style: 'classic' }).arm).toBe(0);
    expect(lampStyleOf({}).h).toBe(LAMP_STYLES.modern.h);
    expect(p.group.getObjectByName('lantaarns-modern').count).toBe(2); // modern + onbekende stijl
    expect(p.group.getObjectByName('lantaarns-classic').count).toBe(1);
  });
  it('omrijden blijft werken voor alle stijlen', () => {
    p.lamps.breakLamp(1, 1, 0);
    p.lamps.update(1);
    expect(p.lamps.isBroken(1)).toBe(true);
    p.lamps.reset();
    expect(p.lamps.isBroken(1)).toBe(false);
  });
});
