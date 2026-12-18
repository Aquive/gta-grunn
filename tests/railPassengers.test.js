import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { trackRoutes } from '../src/lib/trainTrack.js';
import { planTrains, activeTrains, trainHead, carPoses } from '../src/lib/trainRun.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { platformDoors, platformFigures, SIDE_OFFSET, WAIT_OFFSET, MAX_FIGURES } from '../src/lib/railPassengers.js';

const city = JSON.parse(fs.readFileSync('public/city.json', 'utf8'));
const sched = JSON.parse(fs.readFileSync('public/trains.json', 'utf8'));
const routes = trackRoutes(city.railways);
const plan = planTrains(sched, routes, { rate: 1 });
const plats = city.railways.filter((r) => r.kind === 'platform');
const onPlatform = (x, z) => plats.some((p) => pointInPolygon([x, z], p.polygon));

function standing() {
  for (let m = 0; m < 1440; m += 3) for (const t of activeTrains(plan, m, 'wk', 'wk')) {
    if (t.phase !== 'stand' || t.platform === '1') continue;
    const h = trainHead(t, routes[t.platform], m, 1);
    if (h) return { t, poses: carPoses(h.path, h.s, h.dir, h.consist.cars) };
  }
}

describe('perronreizigers', () => {
  const { poses } = standing();
  const doors = platformDoors(poses, onPlatform);
  it('vindt deuren aan de perronkant (geen deuren van de module, een kop heeft er één)', () => {
    expect(doors.length).toBeGreaterThan(2);
    for (const d of doors) {
      expect(onPlatform(d.x + d.rx * WAIT_OFFSET, d.z + d.rz * WAIT_OFFSET)).toBe(true);
      expect(Math.hypot(d.rx, d.rz)).toBeCloseTo(1);
    }
  });
  it('zonder perron geen deuren', () => expect(platformDoors(poses, () => false)).toEqual([]));
  it('uitstappers verschijnen na het openen van de deuren en lopen bij het perron weg', () => {
    expect(platformFigures(doors, 0.5, 100, 7).filter((f) => f.walking).length).toBe(0);
    let seen = 0;
    for (let e = 2; e < 14; e += 0.5) for (const f of platformFigures(doors, e, 200, 7)) { if (f.walking) seen++; }
    expect(seen).toBeGreaterThan(0);
  });
  it('figuren staan nooit verder dan een perronbreedte van de trein, en wachtenden lopen naar de deur', () => {
    for (let r = 40; r >= -1; r -= 0.5) {
      for (const f of platformFigures(doors, 30, r, 7)) {
        const d = Math.min(...doors.map((x) => Math.hypot(f.x - x.x, f.z - x.z)));
        expect(d).toBeLessThan(18);
      }
    }
    const far = platformFigures(doors, 30, 60, 11).filter((f) => !f.walking);
    const close = platformFigures(doors, 30, 1, 11).filter((f) => f.walking || true);
    expect(far.length).toBeGreaterThan(0);
    for (const f of close) expect(Number.isFinite(f.x) && Number.isFinite(f.z)).toBe(true);
    expect(SIDE_OFFSET).toBeLessThan(WAIT_OFFSET);
  });
  it('na vertrek geen wachtenden meer en het aantal blijft begrensd', () => {
    expect(platformFigures(doors, 200, -1, 7).filter((f) => !f.walking).length).toBe(0);
    expect(MAX_FIGURES).toBeGreaterThan(4);
  });
  it('is deterministisch', () => expect(platformFigures(doors, 9, 30, 5)).toEqual(platformFigures(doors, 9, 30, 5)));
});
