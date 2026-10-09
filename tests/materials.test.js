import { describe, it, expect } from 'vitest';
import { eraIndex, ERA_COLORS, roofIndex, ROOF_COLORS } from '../src/materials.js';

describe('bouwjaar-palet', () => {
  it('buckets: <1800, 1800–1899, 1900–1944, 1945–1979, ≥1980, onbekend', () => {
    const color = (y) => ERA_COLORS[eraIndex(y)];
    expect(color(1650)).toBe('#8d4a33');
    expect(color(1799)).toBe('#8d4a33');
    expect(color(1800)).toBe('#b5593f');
    expect(color(1899)).toBe('#b5593f');
    expect(color(1900)).toBe('#a94e38');
    expect(color(1944)).toBe('#a94e38');
    expect(color(1945)).toBe('#c9b79c');
    expect(color(1979)).toBe('#c9b79c');
    expect(color(1980)).toBe('#d8d2c6');
    expect(color(2021)).toBe('#d8d2c6');
    expect(color(null)).toBe('#b0714f');
    expect(color(undefined)).toBe('#b0714f');
  });
  it('daken per driehoek op helling: schuin (> 10°) → pannen, vlak → plat', () => {
    const tilt = (deg) => Math.cos((deg * Math.PI) / 180);
    expect(ROOF_COLORS[roofIndex(tilt(45))]).toBe('#8c3f2c');
    expect(ROOF_COLORS[roofIndex(tilt(12))]).toBe('#8c3f2c');
    expect(ROOF_COLORS[roofIndex(tilt(5))]).toBe('#5e5650');
    expect(ROOF_COLORS[roofIndex(1)]).toBe('#5e5650');
  });
});

import { roofBucket, wallBucket, wallTint, roofTint, roofHex, shopFlag, buildingVariation, tintRatio, PLASTER_COLOR } from '../src/materials.js';

describe('textuurinformatie per pand (taak 43)', () => {
  const tilt = (deg) => Math.cos((deg * Math.PI) / 180);
  it('dakbucket: > 25° pannen-foto, 10–25° effen tenzij roof_tiles, vlak plat', () => {
    expect(roofBucket(tilt(40))).toBe(0);
    expect(roofBucket(tilt(15))).toBe(1);
    expect(roofBucket(tilt(15), 'roof_tiles')).toBe(0);
    expect(roofBucket(tilt(5), 'roof_tiles')).toBe(2);
  });
  it('muurbucket: pleister/stuc of lichte OSM-kleur → plaster, baksteen → bouwperiode', () => {
    expect(wallBucket({ id: 1, bouwjaar: 1890, material: 'brick' })).toBe(1);
    expect(wallBucket({ id: 1, bouwjaar: 1890, material: 'stucco' })).toBe('plaster');
    expect(wallBucket({ id: 1, bouwjaar: 1890, colour: '#ffffff' })).toBe('plaster');
    expect(wallBucket({ id: 1, bouwjaar: 1890, colour: '#7a2a24', material: 'brick' })).toBe(1);
  });
  it('variatie per pand: deterministisch, binnen ±6 %, buren verschillen', () => {
    const a = buildingVariation('0014100010903865');
    expect(buildingVariation('0014100010903865')).toEqual(a);
    for (const v of a) expect(Math.abs(v - 1)).toBeLessThanOrEqual(0.0601);
    expect(buildingVariation('0014100010903866')).not.toEqual(a);
  });
  it('tint: gevelkleur t.o.v. de neutrale textuurbasis', () => {
    expect(tintRatio(PLASTER_COLOR, PLASTER_COLOR).map((v) => +v.toFixed(6))).toEqual([1, 1, 1]);
    const white = wallTint({ id: 'x', colour: '#ffffff' });
    for (const v of white) expect(v).toBeGreaterThan(1);
    const red = wallTint({ id: 'x', colour: '#a0402c', material: 'brick' }); // rood: r > g > b
    expect(red[0]).toBeGreaterThan(red[1]);
    const yellow = wallTint({ id: 'x', colour: '#c9ae7e', material: 'brick' }); // geel: geen rode zweem, b niet afgekapt
    expect(yellow[1] / yellow[0]).toBeGreaterThan(0.65); // lineair: #c9ae7e → g/r ≈ 0,72, b/r ≈ 0,36
    expect(yellow[2] / yellow[0]).toBeGreaterThan(0.3);
    for (const v of yellow) expect(v).toBeLessThan(6);
    expect(wallTint({ id: 'q', bouwjaar: 1890 })).toEqual(wallTint({ id: 'q', bouwjaar: 1890 }));
    const black = roofTint({ id: 'x', roofColour: '#1e1e1e' }, 0);
    for (const v of black) expect(v).toBeLessThan(0.6); // elk kanaal donkerder dan de pannenbasis
  });
  it('dak: roof:colour > luchtfoto-klasse > roof:material > palet; plat apart', () => {
    expect(roofHex({ id: 1, roofColor: '#8a5a48', roofColour: '#445566' }, 0)).toBe('#445566'); // OSM expliciet wint
    expect(roofHex({ id: 1, roofColor: '#8a5a48', roofMaterial: 'slate' }, 0)).not.toBe('#4a4f57'); // luchtfoto-klasse > material
    expect(roofHex({ id: 1, roofColor: '#8a5a48' }, 0)).not.toBe('#8a5a48'); // luchtfoto niet letterlijk
    expect(roofHex({ id: 1, roofColour: '#445566', roofMaterial: 'slate' }, 2)).toBe('#445566');
    expect(roofHex({ id: 1, roofMaterial: 'slate' }, 1)).toBe('#4a4f57');
    expect(roofHex({ id: 1, bouwjaar: 1900 }, 0)).not.toBe(roofHex({ id: 1, bouwjaar: 1900 }, 2));
    const tints = new Set();
    for (let i = 0; i < 50; i++) tints.add(roofTint({ id: i, bouwjaar: 1900 }, 0).map((v) => v.toFixed(2)).join());
    expect(tints.size).toBeGreaterThan(20);
  });
  it('pui-vlag: winkel 1, horeca 2, rest 0', () => {
    expect(shopFlag({ use: 'winkel' })).toBe(1);
    expect(shopFlag({ use: 'horeca' })).toBe(2);
    expect(shopFlag({ use: 'wonen' })).toBe(0);
    expect(shopFlag({})).toBe(0);
  });
});
