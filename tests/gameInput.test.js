// Toetsen en overlays (src/gameInput.js, stap 6b): Esc-volgorde t.o.v. de changelog, stilstaan tijdens bekijken,
// ?vervoer= één keer, respawn alleen buiten de pauze.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createGameKeys } from '../src/gameInput.js';

let listeners, changelogEl;
beforeEach(() => {
  listeners = [];
  changelogEl = { hidden: true };
  globalThis.addEventListener = (type, fn) => listeners.push([type, fn]);
  globalThis.document = { getElementById: (id) => (id === 'changelog' ? changelogEl : null) };
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
});
afterEach(() => { delete globalThis.addEventListener; delete globalThis.document; delete globalThis.localStorage; });

function makeInput(pressed = {}) {
  const once = new Set(Object.keys(pressed).filter((k) => pressed[k]));
  const c = (k) => () => once.delete(k);
  return {
    consumeChangelog: c('changelog'), consumeHelp: c('help'), consumeMenu: c('menu'), consumeMap: c('map'), consumePhoto: c('photo'),
    consumeHighscores: c('hs'), consumeVideo: c('video'), consumeAnsicht: c('ansicht'), consumeVerken: c('verken'),
    consumeRespawn: c('respawn'), consumeUnstuck: c('unstuck'), consumeInteract: c('e'), consumeBoard: c('f'),
    consumeMute: c('mute'), consumeBell: c('bell'), consumeBikeView: c('q'),
    read: () => ({ throttle: 1, steer: 0.5, handbrake: true, run: true }),
  };
}

function deps(input, over = {}) {
  const log = [];
  const toggle = (name) => ({ isOpen: false, toggle: () => log.push(name), close: () => log.push(`${name}-close`) });
  return {
    log,
    d: {
      input, game: { paused: false }, inspect: null, carFront: false,
      env: { handleInput: () => log.push('env') }, ui: { flash: (m) => log.push(`flash:${m}`), toggleHighscores: () => log.push('hs') },
      changelog: toggle('changelog'), helpOverlay: toggle('help'), menu: { ...toggle('menu'), setMuted: () => {} }, bigmap: toggle('bigmap'),
      freecam: { active: false, toggle: () => log.push('freecam'), stop: () => {} }, interact: { escape: () => false, viewing: false },
      videoRec: toggle('video'), ansicht: toggle('ansicht'), verken: toggle('verken'),
      ps: { acc: 0.5, footY: null, resync: () => log.push('resync') },
      unstuck: { activate: () => false }, onFoot: { active: true, busy: false, actor: {} }, car: {},
      player: { applyForumSpawn: () => log.push('forum'), forumSpawn: null }, torenFx: null, ov: { riding: false },
      eActions: { press: () => log.push('E') }, glijden: { active: false, pressBoard: () => null, reset: () => {} }, bewegen: { zipping: false, reset: () => {} },
      vervoer: { go: (m) => log.push(`go:${m}`), update: () => log.push('vervoer') }, safe: (n, fn) => fn(),
      audio: { toggleMute: () => true }, ride: null, respawn: () => log.push('respawn'), vervoerStart: null,
      ...over,
    },
  };
}

describe('createGameKeys', () => {
  it('Esc met open changelog: geen menu (luisteraar ziet de changelog vóór zijn eigen handler)', () => {
    const keys = createGameKeys();
    changelogEl.hidden = false;
    for (const [type, fn] of listeners) if (type === 'keydown') fn({ code: 'Escape' });
    changelogEl.hidden = true; // changelog sloot zichzelf
    const { d, log } = deps(makeInput({ menu: true }));
    keys.attachFrame(d);
    keys.overlays();
    expect(log).toEqual(['env']);
  });

  it('Esc zonder overlay: menu; pauze zet acc op 0', () => {
    const keys = createGameKeys();
    const { d, log } = deps(makeInput({ menu: true }));
    d.menu.toggle = () => { log.push('menu'); d.game.paused = true; };
    keys.attachFrame(d);
    keys.overlays();
    expect(log).toEqual(['env', 'menu']);
    expect(d.ps.acc).toBe(0);
  });

  it('bekijken: speler krijgt stilstaande invoer, inp0 blijft de ruwe invoer', () => {
    const keys = createGameKeys();
    const { d } = deps(makeInput(), { interact: { escape: () => false, viewing: true } });
    keys.attachFrame(d);
    const { inp0, inp } = keys.actions(1 / 60);
    expect(inp).toEqual({ throttle: 0, steer: 0, handbrake: false, run: false });
    expect(inp0.throttle).toBe(1);
  });

  it('?vervoer= één keer, volgorde R → Forum → E → vervoer', () => {
    const keys = createGameKeys();
    const { d, log } = deps(makeInput({ respawn: true, e: true }), { vervoerStart: 'fiets' });
    keys.attachFrame(d);
    keys.actions(1 / 60);
    keys.actions(1 / 60);
    expect(log).toEqual(['respawn', 'forum', 'E', 'go:fiets', 'vervoer', 'forum', 'vervoer']);
  });

  it('respawn niet in de pauze', () => {
    const keys = createGameKeys();
    const { d, log } = deps(makeInput({ respawn: true }), { game: { paused: true } });
    keys.attachFrame(d);
    keys.actions(1 / 60);
    expect(log).not.toContain('respawn');
  });
});
