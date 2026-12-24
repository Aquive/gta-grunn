import { mapGamepad, strongest } from './lib/gamepad.js';
import { gamepad as createPad } from './lib/gamepadEdges.js'; // leuven.site gamepad.ts: knoprandjes + stickherschaling
import { detectLayout } from './lib/keyboardLayout.js';

export function createInput(target = window) {
  const down = new Set();
  let race = false, share = false, interact = false;
  const pad = createPad(), layout = detectLayout();
  const sources = []; // extra invoerbronnen (touch): () => {steer, throttle, handbrake}
  let respawn = false, skip = false, mute = false, changelog = false, dayCycle = false, map = false, photo = false, menu = false, highscores = false, help = false;
  let weather = false, unstuck = false, verken = false, board = false, bell = false, ansicht = false, video = false, bikeView = false;
  let vervoer = null, vervoerStep = 0; // src/vervoer.js: 'Digit1'..'Digit4' (toets) of ±1 (gamepad kruisje)
  target.addEventListener('keydown', (e) => {
    down.add(e.code);
    if (e.code === 'KeyJ' && !e.repeat) weather = true;
    if (e.code === 'KeyR') respawn = true;
    if (e.code === 'KeyU' && !e.repeat) unstuck = true; // was V; V = Verken-menu
    if (e.code === 'KeyV' && !e.repeat) verken = true;
    if (e.code === 'KeyI' && !e.repeat) ansicht = true; // ansichtkaart-kadermodus (src/ansicht.js)
    if (e.code === 'KeyY' && !e.repeat) video = true; // video-opname (src/videoRec.js)
    if (e.code === 'KeyX' && !e.repeat) bell = true; // fietsbel (src/rideBike.js)
    if (e.code === 'KeyQ' && !e.repeat) bikeView = true; // fiets: first person ↔ derde persoon (src/rideBike.js)
    if (e.code === 'KeyN') skip = true;
    if ((e.code === 'KeyM' || (layout.azerty && e.code === 'Semicolon')) && !e.repeat) mute = true; // AZERTY: M staat op Semicolon
    if (e.code === 'KeyT' && !e.repeat) dayCycle = true;
    if (e.code === 'KeyC' && !e.repeat) changelog = true;
    if (e.code === 'KeyK' && !e.repeat) map = true;
    if (e.code === 'KeyP' && !e.repeat) photo = true;
    if (e.code === 'Escape' && !e.repeat) menu = true;
    if (e.code === 'KeyB' && !e.repeat) highscores = true;
    if ((e.code === 'KeyH' || e.key === '?') && !e.repeat) help = true;
    if (e.code === 'KeyG' && !e.repeat) race = true;
    if (e.code === 'KeyL' && !e.repeat) share = true;
    if (e.code === 'KeyE' && !e.repeat) interact = true;
    if (e.code === 'KeyF' && !e.repeat) board = true; // longboard (src/glijden.js; Leuven: B)
    if (/^Digit[1-4]$/.test(e.code) && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '') && !e.ctrlKey && !e.metaKey && !e.altKey) vervoer = e.code; // direct wisselen (src/vervoer.js)
    if (e.code === 'Tab' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '')) e.preventDefault(); // Tab ingedrukt = keuzebalk vervoer
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  target.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());
  const any = (...codes) => codes.some((c) => down.has(c));
  return {
    read() {
      let throttle = (any('KeyW', 'ArrowUp') ? 1 : 0) - (any('KeyS', 'ArrowDown') ? 1 : 0);
      let steer = (any('KeyD', 'ArrowRight') ? 1 : 0) - (any('KeyA', 'ArrowLeft') ? 1 : 0);
      let handbrake = any('Space');
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) {
        if (!p) continue;
        const g = mapGamepad(p.axes, p.buttons);
        throttle = strongest(throttle, g.throttle); steer = strongest(steer, g.steer); handbrake = handbrake || g.handbrake;
      }
      const e = pad.poll(); // knoprandjes: A = E, B = F, Y = R, Start = Esc, Select = K; linkerstick vooruit/achteruit; LB = Shift
      let padRun = false, look = [0, 0];
      if (e) {
        throttle = strongest(throttle, e.forward);
        if (e.interact) interact = true;
        if (e.secondary) board = true;
        if (e.camera) respawn = true;
        if (e.menu) menu = true;
        if (e.map) map = true;
        if (e.view) bikeView = true;
        if (e.next) vervoerStep = 1; else if (e.previous) vervoerStep = -1; // kruisje: volgend/vorig vervoer
        padRun = e.sprint;
        look = [e.x ?? 0, e.y ?? 0]; // rechterstick (fiets first person)
      }
      for (const src of sources) {
        const t = src();
        throttle = strongest(throttle, t.throttle); steer = strongest(steer, t.steer); handbrake = handbrake || !!t.handbrake; padRun = padRun || !!t.run;
      }
      return { throttle, steer, handbrake, run: padRun || any('ShiftLeft', 'ShiftRight'), look };
    },
    consumeWeather() { const r = weather; weather = false; return r; },
    addSource(fn) { sources.push(fn); },
    consumeRace() { const r = race; race = false; return r; },
    consumeShare() { const r = share; share = false; return r; },
    consumeInteract() { const r = interact; interact = false; return r; },
    consumeSkip() { const r = skip; skip = false; return r; },
    consumeMute() { const m = mute; mute = false; return m; },
    consumeChangelog() { const r = changelog; changelog = false; return r; },
    consumeDayCycle() { const r = dayCycle; dayCycle = false; return r; },
    consumeMap() { const r = map; map = false; return r; },
    consumePhoto() { const r = photo; photo = false; return r; },
    consumeMenu() { const r = menu; menu = false; return r; },
    consumeHelp() { const r = help; help = false; return r; },
    consumeHighscores() { const r = highscores; highscores = false; return r; },
    consumeBoard() { const r = board; board = false; return r; },
    consumeAnsicht() { const r = ansicht; ansicht = false; return r; },
    consumeVideo() { const r = video; video = false; return r; },
    consumeVerken() { const r = verken; verken = false; return r; },
    consumeUnstuck() { const r = unstuck; unstuck = false; return r; },
    consumeBell() { const r = bell; bell = false; return r; },
    consumeBikeView() { const r = bikeView; bikeView = false; return r; },
    /** Vervoerskeuze: {code: 'Digit1'..'Digit4'} of {step: ±1} of null. */
    consumeVervoer() { const r = vervoer ? { code: vervoer } : vervoerStep ? { step: vervoerStep } : null; vervoer = null; vervoerStep = 0; return r; },
    /** Tab ingedrukt (keuzebalk tonen). */
    get wheelHeld() { return down.has('Tab'); },
    consumeRespawn() { const r = respawn; respawn = false; return r; },
  };
}
