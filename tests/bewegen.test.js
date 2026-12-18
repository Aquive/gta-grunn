// Pure delen van "Bewegen & besturing" (leuven.site, MIT): springen, tokkelbaan, gamepad-randen, toetsenbordlayout, stick.
import { describe, it, expect } from 'vitest';
import { jumpFrom, landingWeight, jumpShadow } from '../src/lib/jump.js';
import { path, cableY, cableHeight, hangingPose, LEUVEN_SPEEDS } from '../src/lib/zipMotion.js';
import { ZIP_SPOTS, routeFor, PLAYGROUND_SPEEDS, DECK_HEIGHT, SPEELTUIN_NOORDERPLANTSOEN } from '../src/lib/zipSpots.js';
import { gamepad } from '../src/lib/gamepadEdges.js';
import { layoutLabels, relabel, detectLayout, resetLayoutForTest } from '../src/lib/keyboardLayout.js';
import { stickVector } from '../src/lib/moveStick.js';
import { pointInPolygon } from '../src/lib/polygon.js';

describe('jump (port van tests/jump.test.ts)', () => {
  it('boog, landingsgewicht en schaduw', () => {
    const jump = jumpFrom(1000, 25);
    expect(jump.sample(1000, 25)).toEqual({ lift: 0, phase: 0 });
    expect(jump.sample(1375, 25).lift).toBeCloseTo(0.85);
    expect(jump.sample(1750, 25)).toEqual({ lift: 0, phase: 1 });
    expect(jump.airborne).toBe(false);
    expect(landingWeight(jump.sample(1850, 25).phase)).toBeGreaterThan(0.99);
    expect(jump.sample(1900, 24).lift).toBe(0);
    expect(jump.sample(2120, 25).phase).toBeUndefined();
    expect(jumpShadow(0.5)).toBeCloseTo(0.23);
    expect(jumpShadow(1)).toBe(1);
  });
  it.each([0.15, -0.15, 0.42, -0.42])('behoudt de afzet bij %s m hoogteverschil', (step) => {
    const jump = jumpFrom(0, 20);
    expect(jump.sample(375, 20 + step).lift + step).toBeCloseTo(0.85);
    let impact = 0;
    for (let ms = 400; ms < 1100; ms += 5) {
      const { lift, phase } = jump.sample(ms, 20 + step);
      if (lift === 0 && !impact) impact = ms;
      if (impact) expect(lift).toBe(0);
      else expect(phase).toBeLessThan(1);
    }
    expect(impact).toBeGreaterThan(600);
    expect(impact).toBeLessThan(900);
    expect(impact < 750).toBe(step > 0);
  });
});

describe('gamepad (port van gamepad.test.ts)', () => {
  function controls() {
    const standard = { index: 1, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, touched: false, value: 0 })) };
    return { pad: gamepad(() => [null, { ...standard, index: 0, mapping: '' }, standard]), standard };
  }
  it('stick-drift, diagonalen en loskoppelen', () => {
    const { pad, standard } = controls();
    standard.axes = [0.1, 0.12, 0.08, -0.05];
    pad.poll();
    expect(pad.poll()?.strafe).toBe(0);
    standard.axes = [1, -1, 0.74, 0];
    const p = pad.poll();
    expect(Math.hypot(p.forward, p.strafe)).toBeCloseTo(1);
    expect(p.x).toBeGreaterThan(0.5);
    standard.connected = false;
    expect(pad.poll()).toBeUndefined();
    expect(pad.connected).toBe(false);
    standard.connected = true;
    expect(pad.poll()).toBeUndefined();
    standard.axes = [0, 0, 0, 0];
    pad.poll();
    expect(pad.poll()?.x).toBe(0);
  });
  it('actie één keer per druk, loslaten na menu', () => {
    const { pad, standard } = controls();
    pad.poll();
    standard.buttons[0].pressed = true;
    expect(pad.poll()?.interact).toBe(true);
    expect(pad.poll()?.interact).toBe(false);
    pad.reset();
    expect(pad.poll()).toBeUndefined();
    standard.buttons[0].pressed = false;
    pad.poll();
    standard.buttons[0].pressed = true;
    expect(pad.poll()?.interact).toBe(true);
  });
  it('knoppen: B = board, Y = respawn, Start = menu, Select = kaart, LB = rennen', () => {
    const { pad, standard } = controls();
    pad.poll();
    for (const i of [1, 3, 8, 9, 4]) standard.buttons[i].pressed = true;
    const p = pad.poll();
    expect(p).toMatchObject({ secondary: true, camera: true, map: true, menu: true, sprint: true });
  });
});

describe('keyboardLayout', () => {
  it('AZERTY: ZQSD, W/Z omgewisseld in de hulptekst', () => {
    const help = 'WASD walk   ·   A / D steer   ·   W pedal   ·   Z leave';
    expect(layoutLabels(false).help(help)).toBe(help);
    expect(layoutLabels(true).help(help)).toBe('ZQSD walk   ·   Q / D steer   ·   Z pedal   ·   W leave');
    expect(layoutLabels(true).prompt('ZOUT Bakery (Z)')).toBe('ZOUT Bakery (W)');
  });
  it('relabel voor de H-lijst', () => {
    expect(relabel('W A S D / pijltjes', true)).toBe('Z Q S D / pijltjes');
    expect(relabel('W A S D / pijltjes', false)).toBe('W A S D / pijltjes');
    expect(relabel('A / D · W', true)).toBe('Q / D · Z');
    expect(relabel('Shift', true)).toBe('Shift');
  });
  it('keuze: URL gaat voor opslag, opslag voor autodetectie', async () => {
    resetLayoutForTest();
    expect(detectLayout('?toetsen=azerty', null, null).azerty).toBe(true);
    resetLayoutForTest();
    expect(detectLayout('', { getItem: () => 'azerty' }, null).azerty).toBe(true);
    resetLayoutForTest();
    const nav = { keyboard: { getLayoutMap: () => Promise.resolve(new Map([['KeyW', 'z'], ['KeyQ', 'a']])) } };
    const st = detectLayout('', { getItem: () => null }, nav);
    expect(st.azerty).toBe(false);
    await Promise.resolve(); await Promise.resolve();
    expect(st.azerty).toBe(true);
    resetLayoutForTest();
  });
});

describe('moveStick', () => {
  it('dode zone, volle uitslag en rennen aan de rand', () => {
    expect(stickVector(2, 0, 40).forward).toBeCloseTo(0);
    const up = stickVector(0, -40, 40);
    expect(up.forward).toBeCloseTo(1); expect(up.sprint).toBe(true);
    const half = stickVector(20, 0, 40);
    expect(half.strafe).toBeGreaterThan(0.3); expect(half.strafe).toBeLessThan(0.5); expect(half.sprint).toBe(false);
  });
});

describe('zipMotion (kern 1:1; Leuven-snelheden)', () => {
  const r = path({ x: 0, z: 0 }, { x: 0, z: -80 }, 10, 6.4);
  it('voortgang loopt van 0 naar 1 en eindigt in stilstand', () => {
    expect(r.progress(0)).toBe(0);
    expect(r.progress(r.duration)).toBeCloseTo(1);
    expect(r.progress(r.duration + 5)).toBe(1);
    expect(r.progress(r.duration - 0.01)).toBeLessThan(1);
    let prev = 0;
    for (let t = 0; t <= r.duration; t += 0.1) { const p = r.progress(t); expect(p).toBeGreaterThanOrEqual(prev); prev = p; }
  });
  it('kabel: eind op de grond + cableY, hangt door', () => {
    expect(r.point(0, 0)[1]).toBeCloseTo(10 + cableY);
    expect(r.point(1, 0)[1]).toBeCloseTo(cableY);
    expect(r.point(0.5, 0)[1]).toBeCloseTo(cableHeight(10, 0, 0.5, 6.4) + cableY);
    expect(LEUVEN_SPEEDS.fast).toBe(19);
  });
  it('hangingPose: handen op 1,86 m, voeten opgetrokken met tuck', () => {
    const m = r.motion(0, -40, 0);
    const pose = hangingPose(m);
    expect(pose.goal(1).hand.y).toBeCloseTo(1.86);
    expect(pose.goal(-1).foot.y).toBeGreaterThan(0.038);
  });
});

describe('tokkelbaan Noorderplantsoen', () => {
  const flat = () => 0.4;
  const spot = ZIP_SPOTS[0];
  const route = routeFor(spot, flat);
  it('begin en eind liggen in/vlak bij de speeltuin (OSM way 175199433)', () => {
    expect(pointInPolygon([spot.start.x, spot.start.z], SPEELTUIN_NOORDERPLANTSOEN)).toBe(true);
    // het eind mag de speeltuinrand lichtjes overschrijden (≤ 8 m)
    const d = Math.min(...SPEELTUIN_NOORDERPLANTSOEN.map((p) => Math.hypot(p[0] - spot.finish.x, p[1] - spot.finish.z)));
    expect(d).toBeLessThan(8);
  });
  it('dekhoogte, lengte en duur zijn speeltuin-achtig', () => {
    expect(route.height).toBeCloseTo(0.4 + DECK_HEIGHT);
    expect(route.span).toBeGreaterThan(15); expect(route.span).toBeLessThan(40);
    expect(route.duration).toBeGreaterThan(5); expect(route.duration).toBeLessThan(15);
    expect(PLAYGROUND_SPEEDS.fast).toBeLessThan(LEUVEN_SPEEDS.fast);
  });
  it('de voeten raken de grond niet onderweg (vlak terrein) en eindigen op de grond', () => {
    for (let t = 0; t <= route.duration; t += 0.2) {
      const [, y] = route.point(route.progress(t), 0.4);
      expect(y - cableY).toBeGreaterThan(0.4 - 0.001);
    }
    expect(route.point(1, 0.4)[1] - cableY).toBeCloseTo(0.4);
  });
});
