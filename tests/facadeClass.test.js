import { describe, it, expect } from 'vitest';
import {
  classifyBuilding, styleFromYear, encodeFc, decodeFc, roofShape, floorHeight, hash01,
  B_TYPES, STYLES, GROUND_TYPES, FACADE_TOPS, ROOF_TYPES, ORNAMENT_LEVELS, LANDMARK_NAMES,
} from '../src/lib/facadeClass.js';

/** Standaard: smal woonhuis met zadeldak aan een gewone straat. */
const base = (o = {}) => ({ id: 'p1', bouwjaar: 1880, height: 10.5, dakType: 'slanted', use: 'wonen', footprint: [[0, 0], [6, 0], [6, 12], [0, 12], [0, 0]], ...o });
const ctx = (o = {}) => ({ frontage: 6, area: 72, street: 'Folkingestraat', roof: { rise: 4, hip: 0, flatTop: 0 }, ...o });

/** Eerste id (p0, p1, …) waarvoor pred(id) waar is: deterministisch zoeken i.p.v. Math.random. */
const findId = (pred) => { for (let i = 0; i < 5000; i++) if (pred(`p${i}`)) return `p${i}`; throw new Error('geen id'); };

describe('facade_style uit bouwjaar', () => {
  it('perioden S01–S08 (1940–1945 → S07)', () => {
    expect(styleFromYear(1450, 'x')).toBe('S01');
    expect(styleFromYear(1599, 'x')).toBe('S01');
    expect(styleFromYear(1600, 'x')).toBe('S02');
    expect(styleFromYear(1749, 'x')).toBe('S02');
    expect(styleFromYear(1750, 'x')).toBe('S03');
    expect(styleFromYear(1849, 'x')).toBe('S03');
    expect(styleFromYear(1850, 'x')).toBe('S04');
    expect(styleFromYear(1889, 'x')).toBe('S04');
    expect(styleFromYear(1915, 'x')).toBe('S06');
    expect(styleFromYear(1939, 'x')).toBe('S06');
    expect(styleFromYear(1942, 'x')).toBe('S07');
    expect(styleFromYear(1945, 'x')).toBe('S07');
    expect(styleFromYear(1969, 'x')).toBe('S07');
    expect(styleFromYear(1970, 'x')).toBe('S08');
    expect(styleFromYear(2020, 'x')).toBe('S08');
  });
  it('1890–1915: ~25 % S05, rest S04', () => {
    let s05 = 0;
    for (let i = 0; i < 2000; i++) {
      const s = styleFromYear(1900, `q${i}`);
      expect(['S04', 'S05']).toContain(s);
      if (s === 'S05') s05++;
    }
    expect(s05 / 2000).toBeGreaterThan(0.21);
    expect(s05 / 2000).toBeLessThan(0.29);
  });
  it('rijksmonument met lijstgevel op een oudere kern: zichtbare gevel S03', () => {
    const c = classifyBuilding(base({ bouwjaar: 1450, monument: { nr: 1, type: 'lijstgevel' } }), ctx());
    expect(c.facade_style).toBe('S03');
    expect(c.facade_top).toBe('lijstgevel');
  });
});

describe('ground_floor_type uit use', () => {
  it('winkel: G02 onder ≤ S05, G03 vanaf S06', () => {
    expect(classifyBuilding(base({ use: 'winkel', bouwjaar: 1700 }), ctx()).ground_floor_type).toBe('G02');
    expect(classifyBuilding(base({ use: 'winkel', bouwjaar: 1930 }), ctx()).ground_floor_type).toBe('G03');
  });
  it('horeca G04, kantoor/overig G05, wonen G01, onbekend G01', () => {
    expect(classifyBuilding(base({ use: 'horeca' }), ctx()).ground_floor_type).toBe('G04');
    expect(classifyBuilding(base({ use: 'kantoor' }), ctx()).ground_floor_type).toBe('G05');
    expect(classifyBuilding(base({ use: 'overig' }), ctx()).ground_floor_type).toBe('G05');
    expect(classifyBuilding(base({ use: 'wonen' }), ctx()).ground_floor_type).toBe('G01');
    expect(classifyBuilding(base({ use: undefined }), ctx()).ground_floor_type).toBe('G01');
  });
  it('pakhuis G06', () => {
    const c = classifyBuilding(base({ bouwjaar: 1700 }), ctx({ street: 'Hoge der A' }));
    expect(c.building_type).toBe('B04');
    expect(c.ground_floor_type).toBe('G06');
  });
});

describe('building_type', () => {
  it('B13 kerk via OSM building=church / place_of_worship', () => {
    expect(classifyBuilding(base({ kind: 'church' }), ctx()).building_type).toBe('B13');
  });
  it('B04 pakhuis: naam/tag of straat (Hoge der A, Noorderhaven, Lage der A) en stijl ≤ S03', () => {
    expect(classifyBuilding(base({ bouwjaar: 1800 }), ctx({ street: 'Noorderhaven' })).building_type).toBe('B04');
    expect(classifyBuilding(base({ bouwjaar: 1800 }), ctx({ street: 'Lage der A' })).building_type).toBe('B04');
    expect(classifyBuilding(base({ bouwjaar: 1880 }), ctx({ street: 'Hoge der A' })).building_type).not.toBe('B04');
    expect(classifyBuilding(base({ kind: 'warehouse', bouwjaar: 1700 }), ctx()).building_type).toBe('B04');
    expect(classifyBuilding(base({ name: 'Pakhuis De Hoop', bouwjaar: 1700 }), ctx()).building_type).toBe('B04');
  });
  it('B15 gasthuis via naam', () => {
    expect(classifyBuilding(base({ name: 'Pepergasthuis' }), ctx()).building_type).toBe('B15');
  });
  it('B12 modern publiek: S08 en footprint > 1500 m²', () => {
    expect(classifyBuilding(base({ bouwjaar: 1995, use: 'overig' }), ctx({ area: 2000 })).building_type).toBe('B12');
  });
  it('B10 laatmodern winkelgebouw: S07/S08 met G03', () => {
    expect(classifyBuilding(base({ bouwjaar: 1965, use: 'winkel' }), ctx()).building_type).toBe('B10');
  });
  it('B11 appartementen: S07/S08, ≥ 4 lagen, wonen', () => {
    expect(classifyBuilding(base({ bouwjaar: 1980, height: 14 }), ctx()).building_type).toBe('B11');
  });
  it('B09 wederopbouw overig (S07)', () => {
    expect(classifyBuilding(base({ bouwjaar: 1955, height: 7 }), ctx()).building_type).toBe('B09');
  });
  it('B08 interbellum (S06)', () => {
    expect(classifyBuilding(base({ bouwjaar: 1925 }), ctx()).building_type).toBe('B08');
  });
  it('B07: S05, of S04 met ornament high', () => {
    const id5 = findId((id) => styleFromYear(1900, id) === 'S05');
    expect(classifyBuilding(base({ id: id5, bouwjaar: 1900 }), ctx()).building_type).toBe('B07');
    const idHigh = findId((id) => classifyBuilding(base({ id, bouwjaar: 1860 }), ctx()).ornament_level === 'high');
    expect(classifyBuilding(base({ id: idHigh, bouwjaar: 1860 }), ctx()).building_type).toBe('B07');
  });
  it('B06: S03/S04 en gevelbreedte ≥ 9 m', () => {
    expect(classifyBuilding(base({ bouwjaar: 1800 }), ctx({ frontage: 12 })).building_type).toBe('B06');
  });
  it('B02: S02 en breedte ≥ 9 m', () => {
    expect(classifyBuilding(base({ bouwjaar: 1700 }), ctx({ frontage: 10 })).building_type).toBe('B02');
  });
  it('B03: winkelpui (G02/G03) onder ≤ S05', () => {
    expect(classifyBuilding(base({ bouwjaar: 1700, use: 'winkel' }), ctx()).building_type).toBe('B03');
  });
  it('B05: ≤ 2 lagen', () => {
    expect(classifyBuilding(base({ bouwjaar: 1700, height: 6 }), ctx()).building_type).toBe('B05');
  });
  it('B01: anders (smal historisch stadspand)', () => {
    expect(classifyBuilding(base({ bouwjaar: 1700, height: 11 }), ctx()).building_type).toBe('B01');
    expect(classifyBuilding(base({ bouwjaar: 1500, height: 11 }), ctx()).building_type).toBe('B01');
  });
});

describe('floor_count, facade_top, roof_type, confidence', () => {
  it('floor_count = round((h − 0,5) / laaghoogte): 3,6 m ≤ S04, 3,2 m S05–S06, 3,0 m S07+', () => {
    expect(floorHeight('S03')).toBe(3.6);
    expect(floorHeight('S06')).toBe(3.2);
    expect(floorHeight('S08')).toBe(3.0);
    expect(classifyBuilding(base({ bouwjaar: 1800, height: 11.3 }), ctx()).floor_count).toBe(3);
    expect(classifyBuilding(base({ bouwjaar: 1925, height: 13.3 }), ctx()).floor_count).toBe(4);
    expect(classifyBuilding(base({ bouwjaar: 1990, height: 15.5 }), ctx()).floor_count).toBe(5);
    expect(classifyBuilding(base({ bouwjaar: 1990, height: 2 }), ctx()).floor_count).toBe(1);
  });
  it('S01/S02 smal met zadeldak: trap/tuit/klok ≈ 40/30/30', () => {
    const n = { trapgevel: 0, tuitgevel: 0, klokgevel: 0 };
    for (let i = 0; i < 3000; i++) n[classifyBuilding(base({ id: `t${i}`, bouwjaar: 1650 }), ctx()).facade_top]++;
    expect(n.trapgevel / 3000).toBeGreaterThan(0.36);
    expect(n.trapgevel / 3000).toBeLessThan(0.44);
    expect(n.tuitgevel / 3000).toBeGreaterThan(0.26);
    expect(n.klokgevel / 3000).toBeGreaterThan(0.26);
  });
  it('S01/S02 breder dan 9 m of geen zadeldak: geen trap/tuit/klok', () => {
    expect(classifyBuilding(base({ bouwjaar: 1650 }), ctx({ frontage: 12 })).facade_top).toBe('lijstgevel');
    expect(classifyBuilding(base({ bouwjaar: 1650, dakType: 'horizontal' }), ctx({ roof: { rise: 0.2, hip: 0, flatTop: 1 } })).facade_top).toBe('lijstgevel');
  });
  it('S03/S04 lijstgevel, S05 50 % ornamentaal, S06+ modern recht', () => {
    expect(classifyBuilding(base({ bouwjaar: 1800 }), ctx()).facade_top).toBe('lijstgevel');
    expect(classifyBuilding(base({ bouwjaar: 1870 }), ctx()).facade_top).toBe('lijstgevel');
    let orn = 0, total = 0;
    for (let i = 0; i < 4000; i++) {
      const c = classifyBuilding(base({ id: `o${i}`, bouwjaar: 1900 }), ctx());
      if (c.facade_style !== 'S05') continue;
      total++;
      if (c.facade_top === 'ornamentale_topgevel') orn++; else expect(c.facade_top).toBe('lijstgevel');
    }
    expect(orn / total).toBeGreaterThan(0.42);
    expect(orn / total).toBeLessThan(0.58);
    expect(classifyBuilding(base({ bouwjaar: 1930 }), ctx()).facade_top).toBe('moderne_rechte_gevel');
  });
  it('roof_type: plat, zadel, schild, mansarde (S04/S06 met afgeplat schilddak)', () => {
    expect(classifyBuilding(base({ dakType: 'horizontal' }), ctx({ roof: { rise: 0.3, hip: 0, flatTop: 1 } })).roof_type).toBe('plat_dak');
    expect(classifyBuilding(base(), ctx({ roof: { rise: 4, hip: 0.05, flatTop: 0 } })).roof_type).toBe('zadeldak');
    expect(classifyBuilding(base(), ctx({ roof: { rise: 4, hip: 0.4, flatTop: 0 } })).roof_type).toBe('schilddak');
    expect(classifyBuilding(base({ bouwjaar: 1870 }), ctx({ roof: { rise: 4, hip: 0.4, flatTop: 0.3, steep: 0.5 } })).roof_type).toBe('mansardedak');
    // afgeplat schilddak zonder steile onderschilden (< 30 % steiler dan 55°) blijft schilddak
    expect(classifyBuilding(base({ bouwjaar: 1870 }), ctx({ roof: { rise: 4, hip: 0.4, flatTop: 0.3, steep: 0.1 } })).roof_type).toBe('schilddak');
    expect(classifyBuilding(base({ bouwjaar: 1800 }), ctx({ roof: { rise: 4, hip: 0.4, flatTop: 0.3 } })).roof_type).toBe('schilddak');
  });
  it('confidence: 0,9 monument met geveltype, 0,6 bouwjaar + use, 0,4 alleen bouwjaar', () => {
    expect(classifyBuilding(base({ monument: { nr: 1, type: 'trapgevel' } }), ctx()).classification_confidence).toBe(0.9);
    expect(classifyBuilding(base(), ctx()).classification_confidence).toBe(0.6);
    expect(classifyBuilding(base({ use: undefined }), ctx()).classification_confidence).toBe(0.4);
  });
  it('datamodel §6: alle velden, synthetic', () => {
    const c = classifyBuilding(base(), ctx());
    for (const k of ['building_type', 'facade_style', 'ground_floor_type', 'facade_top', 'roof_type', 'floor_count', 'facade_material',
      'window_layout', 'ornament_level', 'classification_confidence', 'is_landmark']) expect(c).toHaveProperty(k);
    expect(c.synthetic).toBe(true);
    expect(c.window_layout).toMatch(/^\d+_bays_(regular|irregular)$/);
  });
});

describe('landmarks en determinisme', () => {
  it('landmark-id of §5-naam → is_landmark', () => {
    expect(classifyBuilding(base({ landmark: 'martinitoren' }), ctx()).is_landmark).toBe(true);
    expect(classifyBuilding(base({ name: 'Provinciehuis' }), ctx()).is_landmark).toBe(true);
    expect(classifyBuilding(base({ name: 'Grand Theatre' }), ctx()).is_landmark).toBe(true);
    expect(classifyBuilding(base({ name: 'Bakkerij Bulthuis' }), ctx()).is_landmark).toBe(false);
    expect(LANDMARK_NAMES).toContain('Korenbeurs');
  });
  it('landmark krijgt geen fc (generator slaat het pand over)', () => {
    expect(encodeFc(classifyBuilding(base({ name: 'Provinciehuis' }), ctx()))).toBeNull();
  });
  it('zelfde id + invoer → zelfde classificatie; hash01 stabiel', () => {
    const a = classifyBuilding(base({ id: 'abc', bouwjaar: 1900 }), ctx());
    const b = classifyBuilding(base({ id: 'abc', bouwjaar: 1900 }), ctx());
    expect(a).toEqual(b);
    expect(hash01('abc', 'x')).toBe(hash01('abc', 'x'));
    expect(hash01('abc', 'x')).not.toBe(hash01('abc', 'y'));
  });
});

describe('fc-encoding', () => {
  it('round-trip [B, S, G, top, roof, floors, orn]', () => {
    for (let i = 0; i < 300; i++) {
      const c = classifyBuilding(base({ id: `r${i}`, bouwjaar: 1400 + (i * 2) % 630, use: ['wonen', 'winkel', 'horeca', 'kantoor'][i % 4], height: 4 + (i % 20) }),
        ctx({ frontage: 4 + (i % 10), roof: { rise: i % 3 ? 4 : 0.2, hip: (i % 5) / 5, flatTop: (i % 7) / 7 } }));
      const fc = encodeFc(c);
      expect(fc).toHaveLength(7);
      expect(fc.every(Number.isInteger)).toBe(true);
      const d = decodeFc(fc);
      for (const k of ['building_type', 'facade_style', 'ground_floor_type', 'facade_top', 'roof_type', 'floor_count', 'ornament_level']) expect(d[k]).toBe(c[k]);
    }
  });
  it('indices volgen de lijsten', () => {
    expect(B_TYPES).toHaveLength(15);
    expect(STYLES).toHaveLength(8);
    expect(GROUND_TYPES).toHaveLength(6);
    expect(FACADE_TOPS).toContain('ornamentale_topgevel');
    expect(ROOF_TYPES).toContain('mansardedak');
    expect(ORNAMENT_LEVELS).toEqual(['low', 'medium', 'high']);
    expect(decodeFc(null)).toBeNull();
  });
});

describe('roofShape', () => {
  /** Driehoek (3 × xyz) als array. */
  const tri = (...p) => p.flat();
  it('zadeldak: twee hellende vlakken, geen schilden', () => {
    // nok langs x op y=4, goten op z=0 en z=8 (y=0)
    const t = [
      ...tri([0, 0, 0], [0, 4, 4], [10, 4, 4]), ...tri([0, 0, 0], [10, 4, 4], [10, 0, 0]),
      ...tri([0, 0, 8], [10, 4, 4], [0, 4, 4]), ...tri([0, 0, 8], [10, 0, 8], [10, 4, 4]),
    ];
    const r = roofShape(t);
    expect(r.rise).toBeCloseTo(4);
    expect(r.hip).toBeLessThan(0.05);
    expect(r.flatTop).toBe(0);
  });
  it('schilddak: ook vlakken richting de nok-as', () => {
    const t = [
      ...tri([2, 4, 4], [0, 0, 0], [8, 4, 4]), ...tri([0, 0, 0], [10, 0, 0], [8, 4, 4]), // lange zijde z=0 (trapezium)
      ...tri([0, 0, 8], [2, 4, 4], [8, 4, 4]), ...tri([0, 0, 8], [8, 4, 4], [10, 0, 8]),
      ...tri([0, 0, 0], [2, 4, 4], [0, 0, 8]), // schild x=0
      ...tri([10, 0, 0], [10, 0, 8], [8, 4, 4]), // schild x=10
    ];
    const r = roofShape(t);
    expect(r.hip).toBeGreaterThan(0.1);
    expect(r.steep).toBeLessThan(0.3); // alleen de korte schilden (63°) zijn steil
  });
  it('steep: aandeel dakvlak steiler dan 55°', () => {
    // twee vlakken van 70° (rise 5,5 over 2 m) → steil
    const t = [...tri([0, 0, 0], [0, 5.5, 2], [10, 5.5, 2]), ...tri([0, 0, 4], [10, 5.5, 2], [0, 5.5, 2])];
    expect(roofShape(t).steep).toBeCloseTo(1);
  });
  it('plat dak: rise 0, flatTop 1', () => {
    const r = roofShape([...tri([0, 3, 0], [0, 3, 5], [5, 3, 5])]);
    expect(r.rise).toBe(0);
    expect(r.flatTop).toBe(1);
  });
});
