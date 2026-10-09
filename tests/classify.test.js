import { describe, it, expect } from 'vitest';
import { classifyWay, buildingHeight, parseFirstNumber } from '../src/lib/classify.js';

describe('parseFirstNumber', () => {
  it('haalt eerste getal uit rommelige strings', () => {
    expect(parseFirstNumber('12')).toBe(12);
    expect(parseFirstNumber('12 m')).toBe(12);
    expect(parseFirstNumber('4;5')).toBe(4);
    expect(parseFirstNumber('3.5')).toBe(3.5);
    expect(parseFirstNumber('3,5')).toBe(3.5);
    expect(parseFirstNumber('hoog')).toBeNull();
    expect(parseFirstNumber(undefined)).toBeNull();
  });
});

describe('buildingHeight', () => {
  it('hash gebruikt hoge bits: opeenvolgende ids niet periodiek met periode 4', () => {
    const hs = [];
    for (let id = 1000; id <= 1019; id++) hs.push(buildingHeight({}, id));
    expect(new Set(hs).size).toBeGreaterThanOrEqual(3);
    let differs = false;
    for (let i = 0; i + 4 < hs.length; i++) if (hs[i] !== hs[i + 4]) differs = true;
    expect(differs).toBe(true);
  });

  it('hoogtevariatie: deterministisch per id, 2-5 lagen, explicit tags gaan voor', () => {
    expect(buildingHeight({}, 123456789)).toBe(buildingHeight({}, 123456789));
    const hs = new Set();
    for (let id = 1000001; id <= 1000020; id++) {
      const h = buildingHeight({}, id * 7919);
      expect([6.4, 9.6, 12.8, 16]).toContain(Number(h.toFixed(1)));
      hs.add(h);
    }
    expect(hs.size).toBeGreaterThanOrEqual(3);
    expect(buildingHeight({ height: '25' }, 42)).toBe(25);
    expect(buildingHeight({ 'building:levels': '4' }, 42)).toBeCloseTo(12.8);
    expect(buildingHeight({}, undefined)).toBeCloseTo(9.6);
  });
  it('height gaat voor levels, levels voor fallback', () => {
    expect(buildingHeight({ height: '25' })).toBe(25);
    expect(buildingHeight({ height: '25 m', 'building:levels': '2' })).toBe(25);
    expect(buildingHeight({ 'building:levels': '4' })).toBeCloseTo(12.8);
    expect(buildingHeight({ 'building:levels': '4;5' })).toBeCloseTo(12.8);
    expect(buildingHeight({})).toBeCloseTo(9.6);
    expect(buildingHeight({ height: 'onzin' })).toBeCloseTo(9.6);
  });
  it('onzinnige hoogtes worden begrensd', () => {
    expect(buildingHeight({ height: '0' })).toBeCloseTo(9.6);
    expect(buildingHeight({ height: '900' })).toBe(120);
  });
});

describe('classifyWay', () => {
  it('wegen met breedte', () => {
    expect(classifyWay({ highway: 'residential' })).toEqual({ kind: 'road', width: 6 });
    expect(classifyWay({ highway: 'service' })).toEqual({ kind: 'road', width: 4 });
    expect(classifyWay({ highway: 'tertiary' })).toEqual({ kind: 'road', width: 8 });
    expect(classifyWay({ highway: 'primary' })).toEqual({ kind: 'road', width: 10 });
    expect(classifyWay({ highway: 'living_street' })).toEqual({ kind: 'road', width: 6 });
  });
  it('voetgangers en fietsers', () => {
    expect(classifyWay({ highway: 'pedestrian' })).toEqual({ kind: 'pedestrian', width: 3 });
    expect(classifyWay({ highway: 'footway' })).toEqual({ kind: 'pedestrian', width: 3 });
    expect(classifyWay({ highway: 'cycleway' })).toEqual({ kind: 'cycleway', width: 2 });
  });
  it('plaza wint van pedestrian bij area=yes', () => {
    expect(classifyWay({ highway: 'pedestrian', area: 'yes' })).toEqual({ kind: 'plaza' });
    expect(classifyWay({ place: 'square' })).toEqual({ kind: 'plaza' });
  });
  it('gebouwen, water, groen', () => {
    expect(classifyWay({ building: 'yes' })).toEqual({ kind: 'building' });
    expect(classifyWay({ building: 'church', 'building:levels': '2' })).toEqual({ kind: 'building' });
    expect(classifyWay({ natural: 'water' })).toEqual({ kind: 'water' });
    expect(classifyWay({ waterway: 'canal' })).toEqual({ kind: 'water', width: 10 });
    expect(classifyWay({ waterway: 'river' })).toEqual({ kind: 'water', width: 10 });
    expect(classifyWay({ leisure: 'park' })).toEqual({ kind: 'green' });
    expect(classifyWay({ landuse: 'grass' })).toEqual({ kind: 'green' });
    expect(classifyWay({ natural: 'wood' })).toEqual({ kind: 'green' });
  });
  it('onbekende tags geven null', () => {
    expect(classifyWay({ highway: 'steps' })).toBeNull();
    expect(classifyWay({ amenity: 'cafe' })).toBeNull();
    expect(classifyWay({})).toBeNull();
  });
});
