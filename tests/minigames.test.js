// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), cities/leuven/tests/chipOrders.test.ts en espresso.test.ts, aangepast voor GTA Grunn
import { expect, it } from 'vitest';
import { chipOrders, Espresso, yieldGrams, coffeePoints, minigameSites, nearestSite, CHOICES } from '../src/lib/minigames.js';

it('vereist alle drie de keuzes, staat één verbetering toe en telt alleen de eerste overhandiging', () => {
  const queue = chipOrders(() => 0);
  queue.add(0, 0); queue.add(1, 0); queue.add(2, 7);
  queue.next(); queue.handOver();
  expect(queue.served).toBe(false);
  expect(queue.number).toBe(1);
  queue.add(2, 2);
  expect(queue.handOver()).toBe('Saus');
  queue.add(2, 0);
  queue.handOver();
  expect(queue.served).toBe(true);
  expect(queue.perfect).toBe(0);
  queue.add(1, 2);
  expect(queue.tray).toEqual(queue.ticket);
  queue.next();
  expect(queue.tray).toEqual([-1, -1, -1]);
  expect(queue.number).toBe(2);
});

it.each([0, 0.45, 0.75, 0.999])('geeft elke klant een andere snack en stopt na drie (zaad %f)', (seed) => {
  const queue = chipOrders(() => seed), snacks = new Set();
  for (let n = 1; n <= 3; n++) {
    expect(queue.number).toBe(n);
    snacks.add(queue.ticket[0]);
    queue.ticket.forEach((v, k) => queue.add(k, v));
    queue.handOver(); queue.handOver();
    expect(queue.perfect).toBe(n);
    expect(queue.finished).toBe(n === 3);
    queue.next();
  }
  expect(queue.finished).toBe(true);
  expect(snacks.size).toBe(3);
  const retry = chipOrders();
  expect(retry.number).toBe(1);
  expect(retry.perfect).toBe(0);
  expect(retry.ready).toBe(false);
});

it.each([0, 1, 2])('laat een stamgast alleen rij %i wijzigen en het dienblad goedkeuren voor het betalen', (row) => {
  const guest = chipOrders(() => (row + 0.2) / 3, true);
  const first = [...guest.ticket];
  guest.pay();
  expect(guest.served).toBe(false);
  first.forEach((v, i) => guest.add(i, v));
  guest.handOver();
  expect(guest.approved).toBe(true);
  guest.next();
  expect(guest.number).toBe(1);
  guest.add(0, (first[0] + 1) % 3);
  expect(guest.tray).toEqual(first);
  guest.pay(); guest.pay();
  expect(guest.perfect).toBe(1);
  guest.next();
  expect(guest.number).toBe(2);
  expect(guest.approved).toBe(false);
  expect(guest.tray).toEqual(first);
  expect(guest.ticket.filter((v, i) => v !== first[i])).toEqual([guest.ticket[row]]);
  expect(guest.handOver()).toBe(['Snack', 'Friet', 'Saus'][row]);
  guest.pay();
  expect(guest.served).toBe(false);
  guest.add(row, guest.ticket[row]);
  guest.handOver();
  expect(guest.approved).toBe(true);
  expect(guest.finished).toBe(false);
  guest.pay();
  expect(guest.finished).toBe(true);
  expect(guest.perfect).toBe(1);
});

it('heeft drie opties per rij', () => { expect(CHOICES.map((r) => r.length)).toEqual([3, 3, 3]); });

it('natte eerst en scoort tijd én gewicht', () => {
  expect(yieldGrams(4, 4)).toBe(0);
  expect(yieldGrams(4, 5)).toBeCloseTo(yieldGrams(4, 6) / 4);
  expect(yieldGrams(4, 28)).toBeCloseTo(36);
  expect(yieldGrams(6, 23)).toBeGreaterThan(36);
  expect(yieldGrams(2, 30)).toBeLessThan(34);
  for (const [grind, seconds, result] of [[4, 28, 'balanced'], [4, 11, 'short'], [4, 30, 'long'], [6, 22, 'fast'], [3, 32, 'slow']]) {
    const game = new Espresso();
    game.adjust(grind - game.grind);
    game.start(false);
    game.advance(seconds / 4);
    game.stop();
    expect(game.result).toBe(result);
    game.advance(20);
    expect(game.seconds).toBe(seconds);
  }
});

it('laat oefenen in eigen tempo en dezelfde instelling opnieuw proberen', () => {
  const game = new Espresso();
  game.adjust(-20); expect(game.grind).toBe(1);
  game.adjust(20); expect(game.grind).toBe(9);
  game.adjust(-5);
  game.start(true); game.start(false);
  game.adjust(1);
  game.advance(70);
  expect(game.grams).toBe(0);
  for (let i = 0; i < 7; i++) game.step();
  expect(game.grams).toBeCloseTo(36);
  game.stop(); game.step();
  expect(game.result).toBe('balanced');
  game.reset();
  expect(game.grind).toBe(4);
  game.start(false); game.advance(3); game.reset(); game.advance(5);
  expect(game.stage).toBe('ready');
  expect(game.grams).toBe(0);
});

it.each([30, 60, 120])('houdt de streep door een stilstand van 100 ms en stopt de pomp bij %i fps', (fps) => {
  const game = new Espresso();
  game.adjust(-2); game.start(false); game.advance(0.1);
  for (let i = 0; i < 6.9 * fps; i++) game.advance(1 / fps);
  expect(game.grams).toBeCloseTo(36);
  game.advance(1000);
  expect(game.stage).toBe('taste');
  expect(game.grams).toBeCloseTo(50);
});

it('geeft de volle score voor een gebalanceerd shot', () => {
  const game = new Espresso();
  game.adjust(-2); game.start(false); game.advance((5 + (36 * 23) / 36) / 4); game.stop();
  expect(coffeePoints(game)).toBeGreaterThan(80);
  const bad = new Espresso(); bad.start(false); bad.advance(0.5); bad.stop();
  expect(coffeePoints(bad)).toBe(0);
});

it('koppelt alleen snackbars en cafés en vindt de dichtstbijzijnde', () => {
  const sites = minigameSites([{ kind: 'fast_food', x: 0, z: 0 }, { kind: 'cafe', x: 20, z: 0 }, { kind: 'bar', x: 5, z: 5 }, { kind: 'shop', x: 9, z: 9 }]);
  expect(sites.map((s) => s.game)).toEqual(['snackbar', 'koffie']);
  expect(nearestSite(sites, 3, 3).game).toBe('snackbar');
  expect(nearestSite(sites, 11, 0)).toBeNull();
  expect(nearestSite(sites, 18, 1).game).toBe('koffie');
  expect(nearestSite([], 0, 0)).toBeNull();
});
