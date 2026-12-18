// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), cities/leuven/tests/gliderLanding.test.ts,
// aangepast voor GTA Grunn: i.p.v. het Leuvense loopraster een klein synthetisch plein (open, met een pand, water en
// een paaltje); de verwachtingen zijn dezelfde.
import { expect, it } from 'vitest';
import { clearPath, touchdown } from '../src/lib/gliderLanding.js';

const floor = () => 30;
const empty = () => -Infinity;
const square = { x: 396, z: 148 };
// plein 380..440 × 120..180; pand ten westen (x < -150), water bij (0, 0), dakkapel (eastPoint) bij (500, 148)
const nav = {
  positionOpen: ({ x, z }) => x >= 380 && x <= 440 && z >= 120 && z <= 180,
};
const preview = (p, height = 10, rate = -10) => touchdown(nav, p, 1, 0, height, 10, rate, floor, empty);

it('only marks an open approach with a route off the landing point', () => {
  const end = preview(square);
  expect(end).toEqual({ x: square.x + 11, z: square.z });
  expect(clearPath(nav, square, end)).toBe(true);
  expect(preview(square, 18)).toBeUndefined();
  expect(preview(square, 6, 2)).toBeUndefined();
  expect(preview({ x: -158, z: 12 })).toBeUndefined();
  expect(preview({ x: 500, z: 148 })).toBeUndefined();
  expect(touchdown(nav, square, 1, 0, 3, 10, -10, floor, () => 42)).toBeUndefined();
});

it('stops short of a thin obstacle during the flare and rejects a disconnected prediction', () => {
  const start = { x: 0, z: 0 };
  // WalkGrid 16 × 16 m met één paaltje (r 0,06 + 0,26 vrije ruimte) op (2,5; 0)
  const cells = {
    positionOpen: ({ x, z }) => x >= -8 && x < 8 && z >= -8 && z < 8 && (x - 2.5) ** 2 + z ** 2 >= (0.06 + 0.26) ** 2,
  };
  expect(touchdown(cells, start, 1, 0, 3.8, 11, -9, floor, empty)?.x).toBeLessThan(2.5);
  expect(touchdown(cells, start, 1, 0, 8, 11, -9, floor, empty)).toBeUndefined();
});
