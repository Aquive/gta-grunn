import { describe, it, expect } from 'vitest';
import { carSummon, CAR_FAR, currentMode, planSwitch, cycleMode, parseVervoer, KEYS, MODES } from '../src/lib/vervoer.js';
import { ACTIVITEITEN, activityRows, filterActivities, cardText, doneNow, parseDone } from '../src/lib/activiteiten.js';
import { CONTROL_GROUPS } from '../src/lib/controls.js';

describe('currentMode', () => {
  it('kiest de toestand met voorrang', () => {
    expect(currentMode({})).toBe('lopen');
    expect(currentMode({ inCar: true })).toBe('auto');
    expect(currentMode({ bike: true })).toBe('fiets');
    expect(currentMode({ board: true })).toBe('board');
    expect(currentMode({ glide: true, board: true })).toBe('glider');
    expect(currentMode({ bus: true, bike: true })).toBe('bus');
    expect(currentMode({ boat: true })).toBe('boot');
    expect(currentMode({ zip: true })).toBe('tokkel');
  });
});

describe('planSwitch', () => {
  it('lopen → auto: auto erbij, geen te-voet-stap, met fade', () => {
    expect(planSwitch('lopen', 'auto')).toEqual({ ok: true, steps: ['summonCar'], fade: true });
  });
  it('auto → fiets: uitstappen, te voet, fiets', () => {
    expect(planSwitch('auto', 'fiets').steps).toEqual(['leaveCar', 'onFoot', 'spawnBike']);
  });
  it('fiets → board: fiets weg, te voet, board; zonder fade', () => {
    const p = planSwitch('fiets', 'board');
    expect(p.steps).toEqual(['stowBike', 'onFoot', 'mountBoard']);
    expect(p.fade).toBe(false);
  });
  it('uit de lucht: landen op de grond, met fade', () => {
    expect(planSwitch('glider', 'lopen')).toMatchObject({ steps: ['endGlide', 'onFoot'], fade: true });
    expect(planSwitch('glider', 'auto').steps).toEqual(['endGlide', 'summonCar']);
  });
  it('bus, boot en kabel verlaten', () => {
    expect(planSwitch('bus', 'fiets').steps).toEqual(['leaveBus', 'onFoot', 'spawnBike']);
    expect(planSwitch('boot', 'lopen').steps).toEqual(['leaveBoat', 'onFoot']);
    expect(planSwitch('tokkel', 'board').steps[0]).toBe('leaveZip');
  });
  it('paragliden en de toren zijn geen doel (zelf ontdekken)', () => {
    expect(planSwitch('lopen', 'glider').ok).toBe(false);
    expect(planSwitch('lopen', 'toren').ok).toBe(false);
  });
  it('weigert met reden', () => {
    expect(planSwitch('fiets', 'fiets')).toMatchObject({ ok: false, same: true, reason: 'Je fietst al' });
    expect(planSwitch('lopen', 'auto', { busy: true })).toMatchObject({ ok: false, reason: 'Even wachten…' });
    expect(planSwitch('lopen', 'auto', { paused: true }).ok).toBe(false);
    expect(planSwitch('lopen', 'fiets', { disabled: ['fiets'] }).reason).toBe('Fiets staat uit');
  });
  it('elke combinatie levert een plan zonder dubbele stappen', () => {
    for (const from of [...MODES, 'glider', 'bus', 'boot', 'tokkel']) for (const to of MODES) {
      const p = planSwitch(from, to);
      if (from === to) { expect(p.ok).toBe(false); continue; }
      expect(p.ok).toBe(true);
      expect(new Set(p.steps).size).toBe(p.steps.length);
    }
  });
});

describe('hulpjes', () => {
  it('cycleMode loopt rond', () => {
    expect(cycleMode('lopen', 1)).toBe('auto');
    expect(cycleMode('lopen', -1)).toBe('board');
    expect(cycleMode('board', 1)).toBe('lopen');
    expect(cycleMode('bus', 1)).toBe('auto');
  });
  it('parseVervoer', () => {
    expect(parseVervoer('?vervoer=fiets')).toBe('fiets');
    expect(parseVervoer('?vervoer=bike')).toBe('fiets');
    expect(parseVervoer('?vervoer=Longboard')).toBe('board');
    expect(parseVervoer('?vervoer=glider')).toBe(null);
    expect(parseVervoer('?x=1')).toBe(null);
  });
  it('sneltoetsen 1–4 staan in controls.js', () => {
    const codes = new Set(CONTROL_GROUPS.flatMap((g) => g.items.flatMap((i) => [i.code, ...(i.also ?? [])])));
    for (const k of Object.keys(KEYS)) expect(codes.has(k)).toBe(true);
  });
});

describe('activiteiten', () => {
  it('unieke ids, elk item heeft plek en uitleg', () => {
    expect(new Set(ACTIVITEITEN.map((a) => a.id)).size).toBe(ACTIVITEITEN.length);
    for (const a of ACTIVITEITEN) { expect(a.where).toBeTruthy(); expect(a.how).toBeTruthy(); if (!a.toggle) expect(a.first).toBeTruthy(); }
  });
  it('needs filtert ontbrekende systemen weg', () => {
    const rows = activityRows((n) => n !== 'boten');
    expect(rows.find((a) => a.id === 'boot')).toBeUndefined();
    expect(rows.find((a) => a.id === 'lopen')).toBeDefined();
  });
  it('zoeken op naam en plek', () => {
    expect(filterActivities(ACTIVITEITEN, 'portaal').map((a) => a.id)).toEqual(['toren']);
    expect(filterActivities(ACTIVITEITEN, '').length).toBe(ACTIVITEITEN.length);
  });
  it('nog niet ontdekt = alleen de eerste stap', () => {
    const g = ACTIVITEITEN.find((a) => a.id === 'glider');
    expect(cardText(g, false).how).toBe(g.first);
    expect(cardText(g, true).how).toBe(g.how);
    expect(cardText(g, false).where).toBe(g.where);
  });
  it('doneNow en parseDone', () => {
    expect(doneNow({ mode: 'glider', course: true })).toEqual(['glider', 'ringen']);
    expect(doneNow({ mode: 'lopen', onTower: true, inMarket: true })).toEqual(['lopen', 'toren', 'kerstmarkt']);
    expect([...parseDone('["toren",3]')]).toEqual(['toren']);
    expect(parseDone('kapot').size).toBe(0);
  });
});

describe('auto ophalen in voetgangersgebied', () => {
  it('rijbaan dichtbij: direct instappen; ver weg: auto neerzetten en erheen lopen', () => {
    expect(carSummon({ x: 0, z: 0 }, { x: 8, z: 6 })).toBe('in');
    expect(carSummon({ x: 0, z: 0 }, { x: 60, z: 0 })).toBe('walk');
    expect(carSummon({ x: 0, z: 0 }, { x: 60, z: 0 }, false)).toBe('in'); // al in de auto: gewoon verplaatsen
    expect(CAR_FAR).toBeGreaterThan(10);
  });
});
