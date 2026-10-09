import { describe, it, expect } from 'vitest';
import { selectGroteMarktBuildings, styleFor, polygonDistance, frontEdge } from '../src/facades-grotemarkt.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];

// Plein 60 x 60 rond (0, 0); noord = -z, oost = +x.
const city = {
  plazas: [
    { id: 1, name: 'Grote Markt', polygon: rect(-30, -30, 30, 30) },
    { id: 2, name: 'Vismarkt', polygon: rect(200, 200, 260, 260) },
  ],
  buildings: [
    { id: 'n', footprint: rect(-10, -45, 10, -34), name: null }, // 4 m ten noorden
    { id: 'e', footprint: rect(35, -10, 50, 10), name: null }, // 5 m ten oosten
    { id: 's', footprint: rect(-10, 36, 10, 50), name: null }, // 6 m ten zuiden (grens)
    { id: 'w', footprint: rect(-50, -10, -33, 10), name: null, landmark: 'stadhuis' },
    { id: 'ver', footprint: rect(60, 60, 80, 80), name: null }, // ~42 m diagonaal weg
    { id: 'gk', footprint: rect(-25, 34, -14, 45), name: 'Goudkantoor' }, // zuidzijde links, 4 m
    { id: 'binnen', footprint: rect(-5, -5, 5, 5), name: null }, // midden op het plein (kiosk)
    { id: 'gk2', footprint: rect(-60, 45, -50, 55), name: 'Goudkantoor' }, // ~25 m: op naam toch mee
    { id: 'anon2', footprint: rect(-60, -55, -50, -45), name: null }, // ~25 m zonder naam: niet
  ],
};

describe('polygonDistance', () => {
  it('0 bij overlap of insluiting, anders kortste segmentafstand', () => {
    expect(polygonDistance(rect(0, 0, 10, 10), rect(5, 5, 20, 20))).toBe(0);
    expect(polygonDistance(rect(0, 0, 10, 10), rect(2, 2, 3, 3))).toBe(0);
    expect(polygonDistance(rect(0, 0, 10, 10), rect(13, 0, 20, 10))).toBeCloseTo(3);
    expect(polygonDistance(rect(0, 0, 10, 10), rect(13, 14, 20, 20))).toBeCloseTo(5); // hoek-hoek 3-4-5
  });
});

describe('selectGroteMarktBuildings', () => {
  const sel = selectGroteMarktBuildings(city);

  it('selecteert panden binnen 6 m van het plein, niet die op 30+ m', () => {
    expect([...sel.keys()].sort()).toEqual(['binnen', 'e', 'gk', 'gk2', 'n', 's', 'w']);
    expect(sel.has('ver')).toBe(false);
    expect(sel.has('anon2')).toBe(false);
  });
  it('zijde t.o.v. het pleincentroid, noord = -z', () => {
    expect(sel.get('n').side).toBe('N');
    expect(sel.get('e').side).toBe('E');
    expect(sel.get('s').side).toBe('S');
    expect(sel.get('w').side).toBe('W');
  });
  it('neemt de (OSM-)naam over', () => {
    expect(sel.get('gk').name).toBe('Goudkantoor');
    expect(sel.get('n').name).toBeNull();
  });
  it('zonder plein "Grote Markt": lege selectie', () => {
    expect(selectGroteMarktBuildings({ plazas: [], buildings: city.buildings }).size).toBe(0);
  });
  it('meerdere pleindelen met dezelfde naam tellen samen', () => {
    const split = { ...city, plazas: [
      { name: 'Grote Markt', polygon: rect(-30, -30, 0, 30) },
      { name: 'Grote Markt', polygon: rect(0, -30, 30, 30) },
    ] };
    const s2 = selectGroteMarktBuildings(split);
    expect(s2.get('e').side).toBe('E');
    expect(s2.get('w').side).toBe('W');
    expect(s2.has('ver')).toBe(false);
  });
});

describe('styleFor', () => {
  const sel = selectGroteMarktBuildings(city);
  const by = (id) => city.buildings.find((b) => b.id === id);
  it('Goudkantoor op naam, Stadhuis op landmark, de rest per zijde', () => {
    expect(styleFor(sel.get('gk'), by('gk'))).toBe('goudkantoor');
    expect(styleFor(sel.get('w'), by('w'))).toBe('stadhuis');
    expect(styleFor(sel.get('n'), by('n'))).toBe('noordwand');
    expect(styleFor(sel.get('e'), by('e'))).toBe('oostwand');
    expect(styleFor(sel.get('s'), by('s'))).toBe('zuidwand');
  });
  it('westzijde zonder landmark: Waagstraat-stijl (zuidwand), wederopbouw 1945-1969 als de noordwand', () => {
    expect(styleFor({ side: 'W', name: null }, { id: 'x', bouwjaar: 1996 })).toBe('zuidwand');
    expect(styleFor({ side: 'W', name: null }, { id: 'x', bouwjaar: 1954 })).toBe('noordwand');
    expect(styleFor({ side: 'S', name: null }, { id: 'x', bouwjaar: 1954 })).toBe('zuidwand');
  });
  it('historische panden (< 1940) houden hun era-gevel, behalve stijlen op naam', () => {
    expect(styleFor({ side: 'S', name: null }, { id: 'x', bouwjaar: 1450 })).toBeNull();
    expect(styleFor({ side: 'E', name: null }, { id: 'x', bouwjaar: 1840 })).toBeNull();
    expect(styleFor({ side: 'S', name: 'Goudkantoor' }, { id: 'x', bouwjaar: 1635 })).toBe('goudkantoor');
    expect(styleFor({ side: 'S', name: null }, { id: 'x', bouwjaar: 1996 })).toBe('zuidwand');
    expect(styleFor({ side: 'E', name: null }, { id: 'x', bouwjaar: 2014 })).toBe('oostwand');
  });
  it('andere landmarks (Martinitoren) houden hun eigen gevel', () => {
    expect(styleFor({ side: 'E', name: 'Martinitoren' }, { landmark: 'martinitoren' })).toBeNull();
  });
});

describe('frontEdge', () => {
  it('kiest de zijde het dichtst bij het plein, normaal naar buiten', () => {
    const f = frontEdge(rect(-25, 34, -14, 45), [rect(-30, -30, 30, 30)]);
    expect(f.a[1]).toBeCloseTo(34);
    expect(f.b[1]).toBeCloseTo(34);
    expect(Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1])).toBeCloseTo(11);
    expect(f.normal[0]).toBeCloseTo(0);
    expect(f.normal[1]).toBeCloseTo(-1);
  });
});
