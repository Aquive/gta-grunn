import { describe, it, expect } from 'vitest';
import {
  STACK, MIN_GAP, MAX_SUB, GROUND, GREEN, BALLAST, STEEL, PLAZA, CYCLE, PED, ROAD, MARKING, DECK, BRIDGE_SLAB, WATER,
  layerRank, layerOffset, layerMaterial, GREEN_VARIANT, SURFACE_PRIORITY,
} from '../src/layers.js';
import * as THREE from 'three';
import { GROUND_SLOTS, groupMaterial, groundVariant } from '../src/groundMaterials.js';
import { buildGround } from '../src/ground.js';

const EPS = 1e-9;

describe('laagstapel', () => {
  it('heeft de verwachte volgorde van onder naar boven', () => {
    expect(STACK.map((l) => l.name)).toEqual(['GROUND', 'GREEN', 'BALLAST', 'STEEL', 'PLAZA', 'CYCLE', 'PED', 'ROAD', 'MARKING']);
    expect([GROUND, GREEN, BALLAST, STEEL, PLAZA, CYCLE, PED, ROAD, MARKING]).toEqual(STACK.map((l) => l.y));
  });

  it('garandeert minstens MIN_GAP (≥ 2 cm) tussen opeenvolgende lagen', () => {
    expect(MIN_GAP).toBeGreaterThanOrEqual(0.02);
    for (let i = 1; i < STACK.length; i++) {
      expect(STACK[i].y - STACK[i - 1].y).toBeGreaterThanOrEqual(MIN_GAP - EPS);
    }
  });

  it('houdt de grond op 0 en alles binnen een stoeprand-hoogte (geen zichtbare verschuiving)', () => {
    expect(GROUND).toBe(0);
    expect(MARKING).toBeLessThanOrEqual(0.2);
    expect(WATER).toBeLessThan(GROUND - 1);
  });

  it('legt massieve tussenvlakken strikt tussen twee lagen, met ≥ 1 cm marge', () => {
    for (const [y, below, above] of [[DECK, PED, ROAD], [BRIDGE_SLAB, PLAZA, CYCLE]]) {
      expect(y - below).toBeGreaterThanOrEqual(MIN_GAP / 2 - EPS);
      expect(above - y).toBeGreaterThanOrEqual(MIN_GAP / 2 - EPS);
      expect(STACK.some((l) => Math.abs(l.y - y) < EPS)).toBe(false);
    }
  });
});

describe('polygonOffset per laag', () => {
  it('rang volgt de stapel; onbekende laag of variant gooit', () => {
    expect(layerRank('GROUND')).toBe(0);
    expect(layerRank('MARKING')).toBe(STACK.length - 1);
    expect(() => layerRank('DAK')).toThrow();
    expect(() => layerOffset('ROAD', MAX_SUB + 1)).toThrow();
    expect(() => layerOffset('ROAD', 0.5)).toThrow();
  });

  it('duwt de grond naar achter (grachtuitsparing) en al het andere naar voren', () => {
    const g = layerOffset('GROUND');
    expect(g.factor).toBeGreaterThan(0);
    expect(g.units).toBeGreaterThan(0);
    for (const { name } of STACK.slice(1)) {
      const o = layerOffset(name);
      expect(o.factor).toBeLessThan(0);
      expect(o.units).toBeLessThan(0);
    }
  });

  it('is strikt monotoon: elke variant van een hogere laag ligt vóór elke variant van een lagere', () => {
    const seq = [layerOffset('GROUND')]; // grond heeft geen varianten
    for (const { name } of STACK.slice(1)) for (let s = 0; s <= MAX_SUB; s++) seq.push(layerOffset(name, s));
    for (let i = 1; i < seq.length; i++) {
      expect(seq[i].factor).toBeLessThan(seq[i - 1].factor);
      expect(seq[i].units).toBeLessThan(seq[i - 1].units);
    }
  });

  it('houdt de hellingsfactor klein zodat banden en stoepranden niet wegvallen', () => {
    for (const { name } of STACK) expect(Math.abs(layerOffset(name, MAX_SUB).factor)).toBeLessThanOrEqual(1);
  });

  it('layerMaterial zet de offset op het materiaal en geeft het terug', () => {
    const mat = {};
    expect(layerMaterial(mat, 'CYCLE', 1)).toBe(mat);
    expect(mat).toEqual({ polygonOffset: true, polygonOffsetFactor: layerOffset('CYCLE', 1).factor, polygonOffsetUnits: layerOffset('CYCLE', 1).units });
  });
});

describe('GREEN-varianten: BGT-grondlaag en OSM-groen (z-fighting op dezelfde hoogte)', () => {
  const units = (sub) => layerOffset('GREEN', sub).units;

  it('elke variant is uniek, ligt binnen MAX_SUB en het OSM-groen ligt vóór alle BGT', () => {
    const subs = Object.values(GREEN_VARIANT);
    expect(new Set(subs).size).toBe(subs.length);
    for (const s of subs) expect(s >= 0 && s <= MAX_SUB).toBe(true);
    for (const k of ['bgt', 'bgtPaved', 'bgtOwn']) expect(units(GREEN_VARIANT.osm)).toBeLessThan(units(GREEN_VARIANT[k]));
    expect(units(GREEN_VARIANT.bgtPaved)).toBeLessThan(units(GREEN_VARIANT.bgt)); // bestrat vóór effen bij overlap
  });

  it('alle GREEN-varianten liggen strikt tussen de grond en de laag erboven (ook in de factor)', () => {
    const ground = layerOffset('GROUND'), above = layerOffset('BALLAST', 0);
    for (const s of Object.values(GREEN_VARIANT)) {
      const o = layerOffset('GREEN', s);
      expect(o.units).toBeLessThan(ground.units);
      expect(o.units).toBeGreaterThan(above.units);
      expect(o.factor).toBeGreaterThan(above.factor);
    }
  });

  it('BGT-materiaalsleutels krijgen elk een eigen variant; onbekende sleutel gooit', () => {
    expect(groundVariant('effen')).toBe(GREEN_VARIANT.bgt);
    expect(groundVariant('bestrat')).toBe(GREEN_VARIANT.bgtPaved);
    expect(groundVariant('cls:voetgangers')).toBe(GREEN_VARIANT.bgtOwn);
    expect(() => groundVariant('gras')).toThrow();
  });

  it('de gebouwde BGT-meshes hebben elk een andere offset dan elkaar en dan het OSM-groen', () => {
    const effen = groupMaterial('effen');
    expect(effen.polygonOffsetUnits).toBe(units(GREEN_VARIANT.bgt));
    const sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const prev = GROUND_SLOTS.voetgangers.material;
    GROUND_SLOTS.voetgangers.material = () => new THREE.MeshLambertMaterial({ vertexColors: true });
    try {
      const { meshes } = buildGround([{ cls: 'gras', rings: [sq] }, { cls: 'voetgangers', rings: [sq] }]);
      const offs = meshes.map((m) => `${m.material.polygonOffsetFactor}/${m.material.polygonOffsetUnits}`);
      const osm = layerOffset('GREEN', GREEN_VARIANT.osm);
      offs.push(`${osm.factor}/${osm.units}`);
      expect(new Set(offs).size).toBe(offs.length);
      for (const m of meshes) expect(m.material.polygonOffsetUnits).toBeGreaterThan(osm.units);
    } finally {
      GROUND_SLOTS.voetgangers.material = prev;
    }
  });

  it('de bestaande wegvarianten (SURFACE_PRIORITY) blijven geldig', () => {
    for (const s of Object.values(SURFACE_PRIORITY)) expect(() => layerOffset('ROAD', s)).not.toThrow();
  });
});
