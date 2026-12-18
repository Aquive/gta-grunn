import { describe, it, expect } from 'vitest';
import { callText, stopRows, stopNames, busCall, canBoard, exitSpot, cabinEye, stepLook, isNight, alongRoute, busToWorld, SEAT, LOOK_YAW } from '../src/lib/ovRide.js';
import { BUS_DOORS } from '../src/lib/busDims.js';

describe('halteomroep (port van busAnnouncement.test.ts)', () => {
  it('toont de volgende halte onderweg en de goede eindhalte', () => {
    const stops = ['Hoofdstation', 'Grote Markt', 'Noorderplantsoen'];
    stops.forEach((name, i) => {
      const next = stops[i + 1];
      const at = callText({ here: name, next });
      expect(at.label).toBe(next ? 'HALTE' : 'EINDHALTE');
      expect(at.spoken).toBe((next ? 'Halte: ' : 'Eindhalte: ') + name);
      if (next) expect(callText({ here: undefined, next })).toEqual({ name: next, label: 'VOLGENDE HALTE', spoken: 'Volgende halte: ' + next });
    });
  });
  it('past lange haltenamen op twee regels zonder een woord te knippen', () => {
    const measure = (s) => s.length * 32;
    const name = 'Rector De Somerplein perron B';
    expect(stopRows(name, measure).rows).toEqual(['Rector De', 'Somerplein perron B']);
    expect(stopRows('OPEK', measure)).toEqual({ rows: ['OPEK'], size: 64 });
    for (const n of ['UMCG Hoofdingang', 'Station Noord perron 2', 'Hereplein']) {
      const { rows, size } = stopRows(n, measure);
      expect(rows.join(' ')).toBe(n);
      expect(rows.length).toBeLessThanOrEqual(2);
      expect(rows.every((row) => (measure(row) * size) / 64 <= 676)).toBe(true);
    }
  });
});

describe('haltenamen uit de GTFS', () => {
  const route = { points: [[0, 0], [100, 0], [200, 0]], cum: [0, 100, 200], stops: [10, 60, 150], label: { ref: '5' } };
  const gtfs = [
    { name: 'Hoofdstation', x: 4, z: 3, lines: ['5', '9'] },
    { name: 'Grote Markt', x: 60 - BUS_DOORS[0], z: -4, lines: ['5'] },
    { name: 'Andere lijn', x: 150 - BUS_DOORS[0], z: 2, lines: ['7'] },
    { name: 'Ver weg', x: 5000, z: 5000, lines: ['5'] },
  ];
  it('kiest per halte de dichtstbijzijnde halte, de voordeur ligt voor het busmidden', () => {
    const n = stopNames(route, gtfs);
    expect(n[0]).toBe('Hoofdstation');
    expect(n[1]).toBe('Grote Markt');
    expect(n[2]).toBe('Andere lijn');                 // enige binnen bereik, ook al is het een andere lijn
  });
  it('geeft een lege naam zonder halte in de buurt en de omroep valt terug op "Halte"', () => {
    expect(stopNames(route, [])).toEqual(['', '', '']);
    const c = busCall({ nextStop: 0, dwell: 0 }, ['', 'X']);
    expect(c).toEqual({ here: undefined, next: 'Halte' });
  });
  it('alongRoute interpoleert langs de route', () => {
    expect(alongRoute(route.points, route.cum, 150)).toEqual({ x: 150, z: 0 });
    expect(alongRoute(route.points, route.cum, -3)).toEqual({ x: 0, z: 0 });
    expect(alongRoute(route.points, route.cum, 999)).toEqual({ x: 200, z: 0 });
  });
});

describe('busCall (halte waar hij staat en de volgende)', () => {
  const names = ['A', 'B', 'C'];
  it('onderweg: volgende = stop op nextStop', () => expect(busCall({ nextStop: 1, dwell: 0 }, names)).toEqual({ here: undefined, next: 'B' }));
  it('halteren: here = nextStop, next = de halte erna', () => expect(busCall({ nextStop: 1, dwell: 5 }, names)).toEqual({ here: 'B', next: 'C' }));
  it('laatste halte: eindhalte', () => expect(busCall({ nextStop: 2, dwell: 5 }, names)).toEqual({ here: 'C', next: undefined }));
  it('nextStop −1: niets meer', () => expect(busCall({ nextStop: -1, dwell: 0 }, names)).toEqual({ here: undefined, next: undefined }));
});

describe('instappen en uitstappen', () => {
  const bus = { kind: 'bus', x: 100, z: 50, heading: 0, speed: 0, dwell: 6 };
  it('rechts voor is de voordeur (bij heading 0: voor = −z, rechts = +x)', () => {
    const d = busToWorld(100, 50, 0, 1.5, BUS_DOORS[0]);
    expect(d.x).toBeCloseTo(101.5); expect(d.z).toBeCloseTo(50 + BUS_DOORS[0]);
  });
  it('instappen alleen bij een stilstaande bus met open deuren dichtbij de deur', () => {
    const door = busToWorld(100, 50, 0, 1.5, BUS_DOORS[0]);
    expect(canBoard(bus, door.x + 2, door.z)).toBe(true);
    expect(canBoard(bus, door.x + 9, door.z)).toBe(false);
    expect(canBoard({ ...bus, dwell: 0 }, door.x, door.z)).toBe(false);
    expect(canBoard({ ...bus, speed: 5 }, door.x, door.z)).toBe(false);
    expect(canBoard({ ...bus, removed: true }, door.x, door.z)).toBe(false);
    expect(canBoard({ ...bus, kind: 'car' }, door.x, door.z)).toBe(false);
  });
  it('uitstappen: rechts van de bus op een open plek met vrij pad', () => {
    const p = exitSpot(bus, () => true);
    expect(p.x).toBeGreaterThan(102); expect(Math.abs(p.z - 50)).toBeLessThan(6);
    // muur op 3 m rechts van de voordeur: kandidaat dáárachter wordt overgeslagen (pad niet vrij), een andere plek of terugval gekozen
    const blocked = (x) => !(x > 102.5 && x < 103.2);
    const q = exitSpot(bus, (x, z) => blocked(x));
    expect(blocked(q.x)).toBe(true);
  });
  it('uitstappen valt terug op een punt naast de bus als alles dicht zit', () => {
    const p = exitSpot(bus, () => false);
    expect(p.x).toBeCloseTo(103, 5);
  });
  it('kijkt bij het uitstappen weg van de bus', () => {
    const p = exitSpot(bus, () => true);
    expect(Math.sin(p.heading)).toBeGreaterThan(0.9);
  });
});

describe('zitplaats en kijkrichting', () => {
  it('oog op de zitplaats, kijkt standaard naar voren', () => {
    const e = cabinEye({ x: 0, z: 0, heading: 0, speed: 0 });
    expect(e.x).toBeCloseTo(SEAT.x); expect(e.z).toBeCloseTo(SEAT.z); expect(e.y).toBeCloseTo(SEAT.y);
    expect(e.yaw).toBe(0);
  });
  it('draait mee met de bus', () => {
    const e = cabinEye({ x: 10, z: 10, heading: Math.PI / 2, speed: 0 });
    expect(e.yaw).toBeCloseTo(Math.PI / 2);
  });
  it('rondkijken is begrensd', () => {
    let l = { yaw: 0, pitch: 0 };
    for (let i = 0; i < 400; i++) l = stepLook(l, { steer: 1, throttle: 1 }, 0.05);
    expect(l.yaw).toBeCloseTo(LOOK_YAW); expect(l.pitch).toBeLessThanOrEqual(0.5);
    for (let i = 0; i < 800; i++) l = stepLook(l, { steer: -1, throttle: -1 }, 0.05);
    expect(l.yaw).toBeCloseTo(-LOOK_YAW);
  });
  it('de nachtbus rijdt tussen 0:00 en 5:30', () => {
    expect(isNight(2)).toBe(true); expect(isNight(5.4)).toBe(true); expect(isNight(5.6)).toBe(false); expect(isNight(23.9)).toBe(false); expect(isNight(26)).toBe(true);
  });
});
