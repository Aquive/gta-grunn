import { describe, it, expect } from 'vitest';
import {
  CARD_W, CARD_ASPECT, CARD_BORDER, FOV_MIN, FOV_MAX, PITCH_MAX, cardHeight, pictureRect, frameRect, holeRect, cropRect,
  exportScale, dragLook, wheelFov, pinchFov, clampFov,
} from '../src/lib/ansicht.js';
import { STRINGS } from '../src/strings.js';
import { CONTROL_GROUPS } from '../src/lib/controls.js';

describe('kaartmaten', () => {
  it('3:2 en beeldvlak met rand rondom', () => {
    expect(cardHeight(1600)).toBe(1067);
    const p = pictureRect();
    expect(p.x).toBe(CARD_BORDER); expect(p.w).toBe(CARD_W - 2 * CARD_BORDER); expect(p.h).toBe(p.H - 2 * CARD_BORDER);
  });
  it('beeldvlak schaalt mee met de kaartbreedte', () => {
    const p2 = pictureRect(3200), p1 = pictureRect(1600);
    expect(p2.w).toBe(p1.w * 2); expect(p2.x).toBe(p1.x * 2);
  });
});

describe('kader op het scherm', () => {
  for (const [w, h] of [[1920, 1080], [1280, 720], [390, 844], [844, 390], [800, 800]]) {
    it(`past binnen ${w}x${h} met de beeldverhouding van de kaart`, () => {
      const f = frameRect(w, h);
      expect(f.w / f.h).toBeCloseTo(CARD_ASPECT, 5);
      expect(f.x).toBeGreaterThanOrEqual(0); expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.x + f.w).toBeLessThanOrEqual(w); expect(f.y + f.h).toBeLessThanOrEqual(h - 60);
      expect(f.x + f.w / 2).toBeCloseTo(w / 2, 5);
    });
  }
  it('beeldvlak ligt binnen het kader en heeft dezelfde verhouding als in de kaart', () => {
    const f = frameRect(1440, 900), hole = holeRect(f), p = pictureRect();
    expect(hole.x).toBeGreaterThan(f.x); expect(hole.x + hole.w).toBeLessThan(f.x + f.w);
    expect(hole.y + hole.h).toBeLessThan(f.y + f.h);
    expect(hole.w / hole.h).toBeCloseTo(p.w / p.h, 5);
  });
});

describe('uitsnede ↔ kader', () => {
  it('uitsnede heeft dezelfde verhouding als het beeldvlak (WYSIWYG)', () => {
    const f = frameRect(1440, 900), hole = holeRect(f);
    const c = cropRect(2880, 1800, 1440, 900, hole);
    expect(c.w / c.h).toBeCloseTo(pictureRect().w / pictureRect().h, 2);
    expect(c.x).toBe(Math.round(hole.x * 2));
  });
  it('blijft binnen het canvas', () => {
    const c = cropRect(1000, 600, 1000, 600, { x: -5, y: 10, w: 2000, h: 2000 });
    expect(c.x).toBe(0); expect(c.x + c.w).toBeLessThanOrEqual(1000); expect(c.y + c.h).toBeLessThanOrEqual(600);
  });
  it('exportschaal tussen 1 en 2', () => {
    expect(exportScale(500)).toBe(1);
    expect(exportScale(10000)).toBe(2);
    const s = exportScale(2200); expect(s).toBeGreaterThanOrEqual(1); expect(s).toBeLessThanOrEqual(2);
  });
});

describe('camerabegrenzing', () => {
  it('kantelen blijft binnen de grenzen', () => {
    expect(dragLook(0, 0, 0, 100000).pitch).toBe(PITCH_MAX);
    expect(dragLook(0, 0, 0, -100000).pitch).toBe(-PITCH_MAX);
  });
  it('naar rechts slepen draait de camera naar links (beeld pakken)', () => {
    expect(dragLook(0, 0, 100, 0).yaw).toBeGreaterThan(0);
    expect(dragLook(0, 0, 0, 100).pitch).toBeGreaterThan(0);
  });
  it('zoom blijft tussen FOV_MIN en FOV_MAX', () => {
    expect(wheelFov(60, -100000)).toBeGreaterThanOrEqual(FOV_MIN);
    expect(wheelFov(60, 100000)).toBeLessThanOrEqual(FOV_MAX);
    expect(wheelFov(60, 100)).toBeGreaterThan(60); // scroll omlaag = uitzoomen
    expect(pinchFov(60, 2)).toBeLessThan(60); // knijp wijd = inzoomen
    expect(pinchFov(60, 100)).toBe(FOV_MIN);
    expect(clampFov(500)).toBe(FOV_MAX);
  });
});

describe('teksten en toets', () => {
  it('alle ansicht-strings in nl en gn', () => {
    for (const k of Object.keys(STRINGS.nl).filter((x) => x.startsWith('ansicht.') || x === 'hud.ansicht' || x === 'ctl.ansicht')) expect(STRINGS.gn[k], k).toBeTruthy();
  });
  it('toets I staat in de besturing', () => {
    expect(CONTROL_GROUPS.flatMap((g) => g.items).some((i) => i.code === 'KeyI')).toBe(true);
  });
});
