import { describe, it, expect } from 'vitest';
import { skyDirs, WINDOW_ON_START, WINDOW_OFF_SPREAD } from '../src/lib/dayclock.js';
import { MODES, createDayCycle } from '../src/daycycle.js';
import { VEG_UNIFORMS, WINDOW_GATE_GLSL, VEG_LIGHT_GLSL } from '../src/materials.js';
import { buildingSeed, WINDOW_GRID, STYLES, GM_LIT_FRACTION } from '../src/skins/grotemarkt.js';
import { anchorsOf, headlightBeamGeometry, headlampColor, BEAM_LENGTH } from '../src/traffic.js';
import { PASSENGER_CAR_KINDS } from '../src/car-mesh.js';
import { SKY_FRAGMENT } from '../src/sky.js';

const len = (v) => Math.hypot(...v);

describe('zon en maan aan de hemel (skyDirs)', () => {
  it('eenheidsvectoren', () => {
    for (const h of [0, 2, 6, 9, 14, 20, 21, 23.5]) {
      const { sun, moon } = skyDirs(h);
      expect(len(sun)).toBeCloseTo(1, 6);
      expect(len(moon)).toBeCloseTo(1, 6);
    }
  });
  it('overdag zon boven, maan niet; om 02:00 andersom', () => {
    expect(skyDirs(14).sun[1]).toBeGreaterThan(0.5);
    expect(skyDirs(2).sun[1]).toBeLessThan(0);
    expect(skyDirs(2).moon[1]).toBeGreaterThan(0.3);
  });
  it('rond 20:30 staat de zon laag in het westen (x < 0)', () => {
    const { sun } = skyDirs(20.5);
    expect(sun[1]).toBeGreaterThan(0);
    expect(sun[1]).toBeLessThan(0.15);
    expect(sun[0]).toBeLessThan(-0.9);
  });
});

describe('nachtstanden', () => {
  it('elke stand heeft sterren en groenlicht', () => {
    for (const m of Object.values(MODES)) {
      expect(m.stars).toBeGreaterThanOrEqual(0);
      expect(m.stars).toBeLessThanOrEqual(1);
      expect(m.veg).toBeGreaterThan(0);
      expect(m.veg).toBeLessThanOrEqual(1);
    }
  });
  it('dag: geen sterren, groen ongedimd; nacht: sterren, groen gedimd', () => {
    expect(MODES.day.stars).toBe(0);
    expect(MODES.day.veg).toBe(1);
    expect(MODES.night.stars).toBe(1);
    expect(MODES.night.veg).toBeLessThan(0.65);
    expect(MODES.dusk.stars).toBeGreaterThan(MODES.evening.stars);
  });
});

function fakeDay(search) {
  const col = () => ({ set() {} });
  const scene = { fog: { color: col(), near: 0, far: 0 }, background: col(), userData: {} };
  const lights = { hemi: { color: col(), groundColor: col() }, ambient: {}, sun: { color: col(), userData: {} } };
  return createDayCycle(scene, lights, [], search);
}

describe('daycycle-koppeling', () => {
  it('zet het groenlicht en de koplampen van geregistreerde objecten', () => {
    const levels = [];
    const day = fakeDay('?time=14:00&clock=0');
    expect(VEG_UNIFORMS.uVegLight.value).toBe(1);
    day.registerHeadlights({ setLights: (l) => levels.push(l) });
    expect(levels.at(-1)).toBe(0);
    day.hours = 2;
    expect(levels.at(-1)).toBe(1);
    expect(VEG_UNIFORMS.uVegLight.value).toBeCloseTo(MODES.night.veg);
    day.hours = 14;
    expect(VEG_UNIFORMS.uVegLight.value).toBe(1);
  });
});

describe('shaders', () => {
  it('raampoort-GLSL gebruikt de constanten uit dayclock', () => {
    expect(WINDOW_GATE_GLSL).toContain(WINDOW_ON_START.toFixed(4));
    expect(WINDOW_GATE_GLSL).toContain(WINDOW_OFF_SPREAD.toFixed(4));
    expect(WINDOW_GATE_GLSL).toMatch(/float windowGate\(/);
    expect(VEG_LIGHT_GLSL).toMatch(/uVegLight/);
  });
  it('hemelshader kent sterren, maan en zon', () => {
    for (const u of ['uStars', 'uMoonDir', 'uSunDir', 'uClear']) expect(SKY_FRAGMENT).toContain(u);
  });
});

describe('Grote Markt-ramen', () => {
  it('pand-seed is deterministisch, 0..1 en gespreid', () => {
    expect(buildingSeed(42)).toBe(buildingSeed(42));
    const seeds = Array.from({ length: 200 }, (_, i) => buildingSeed(1000 + i));
    for (const s of seeds) { expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(1); }
    const mean = seeds.reduce((a, b) => a + b, 0) / seeds.length;
    expect(mean).toBeGreaterThan(0.4);
    expect(mean).toBeLessThan(0.6);
    expect(new Set(seeds.map((s) => Math.floor(s * 10))).size).toBe(10);
  });
  it('raamrooster voor elke pleinwandstijl', () => {
    for (const st of STYLES) {
      const [ax, fh, y0] = WINDOW_GRID[st];
      expect(ax).toBeGreaterThan(1);
      expect(fh).toBeGreaterThan(2.5);
      expect(y0).toBeGreaterThanOrEqual(0);
    }
    expect(GM_LIT_FRACTION).toBeGreaterThan(0.2);
  });
});

describe('koplampen verkeer', () => {
  it('koplampankers liggen binnen de auto', () => {
    for (const k of PASSENGER_CAR_KINDS) {
      const a = anchorsOf(k);
      expect(a.lampX).toBeGreaterThan(0.3);
      expect(a.lampX).toBeLessThan(a.width / 2);
      expect(a.lampY).toBeGreaterThan(0.3);
      expect(a.lampY).toBeLessThan(1);
      expect(a.front).toBeGreaterThan(1.5);
    }
  });
  it('lichtvlek: vooruit (−z), donker aan de randen en ver weg, nooit > 1', () => {
    const g = headlightBeamGeometry(6, 8);
    const p = g.attributes.position.array, c = g.attributes.color.array;
    let maxV = 0;
    for (let i = 0; i < p.length / 3; i++) {
      expect(p[i * 3 + 2]).toBeLessThanOrEqual(0);
      expect(p[i * 3 + 2]).toBeGreaterThanOrEqual(-BEAM_LENGTH);
      maxV = Math.max(maxV, c[i * 3]);
      if (p[i * 3 + 2] <= -BEAM_LENGTH + 1e-6 || p[i * 3 + 2] === 0) expect(c[i * 3]).toBe(0);
    }
    expect(maxV).toBeGreaterThan(0.5);
    expect(maxV).toBeLessThanOrEqual(1);
  });
  it('koplampkleur alleen bij schemer/nacht', () => {
    expect(headlampColor(0)).toBeNull();
    expect(headlampColor(0.02)).toBeNull();
    const c = headlampColor(1);
    expect(c.r).toBeGreaterThan(c.b);
    expect(headlampColor(0.5).r).toBeLessThan(c.r);
  });
});
