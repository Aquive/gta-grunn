// Touch-overlay: links de bewegingsstick (leuven.site moveStick: vooruit/zijwaarts, rand = rennen), rechts gas, rem en spring. Alleen bij touch-apparaten.
import { moveStick as createMoveStick } from './lib/moveStick.js';
export function createTouch(input) {
  if (typeof navigator === 'undefined' || !(navigator.maxTouchPoints > 0)) return null;
  const state = { gas: false, brake: false };
  const root = document.createElement('div');
  root.id = 'touch';
  root.style.cssText = 'position:fixed;inset:0;z-index:7;pointer-events:none;touch-action:none;user-select:none;-webkit-user-select:none';
  const mk = (css, txt) => {
    const e = document.createElement('div');
    e.style.cssText = `position:absolute;border-radius:50%;background:rgba(255,255,255,.22);border:2px solid rgba(255,255,255,.5);color:#fff;font:700 14px system-ui;display:grid;place-items:center;pointer-events:auto;touch-action:none;${css}`;
    if (txt) e.textContent = txt;
    root.append(e);
    return e;
  };
  const pad = createMoveStick(null);
  root.append(pad.element);
  const jumpBtn = mk('right:104px;bottom:112px;width:56px;height:56px;', 'SPRING'); // Spatie: springen / stijgen
  jumpBtn.style.fontSize = '11px';
  jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); jumpBtn.style.background = 'rgba(245,196,0,.5)'; jumpBtn.setPointerCapture(e.pointerId); });
  const jumpUp = () => { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); jumpBtn.style.background = 'rgba(255,255,255,.22)'; };
  jumpBtn.addEventListener('pointerup', jumpUp); jumpBtn.addEventListener('pointercancel', jumpUp);
  // gas/rem en de knoppen rechts: waren bij de leuven-touchstick (50f245d) met de oude stick weggevallen → ReferenceError op touch
  const gas = mk('right:24px;bottom:104px;width:64px;height:64px;', 'GAS');
  const brake = mk('right:104px;bottom:40px;width:64px;height:64px;', 'REM');
  const menuBtn = mk('right:16px;top:76px;width:44px;height:44px;', '☰'); // onder de pilknoppen rechtsboven
  const eBtn = mk('right:16px;top:132px;width:44px;height:44px;', 'E');
  const vBtn = mk('right:16px;top:188px;width:44px;height:44px;', 'V'); // Verken-menu (src/verken.js)
  const iBtn = mk('right:68px;top:76px;width:44px;height:44px;', '📷'); // ansichtkaart-kadermodus (toets I, src/ansicht.js)
  const fpBtn = mk('right:68px;top:132px;width:44px;height:44px;', 'FP'); // fiets: first person ↔ derde persoon (toets Q)
  iBtn.setAttribute('aria-label', 'Ansichtkaart'); fpBtn.setAttribute('aria-label', 'First person');

  const hold = (el, key) => {
    el.addEventListener('pointerdown', (e) => { state[key] = true; el.setPointerCapture(e.pointerId); el.style.background = 'rgba(245,196,0,.5)'; e.preventDefault(); });
    const up = () => { state[key] = false; el.style.background = 'rgba(255,255,255,.22)'; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
  hold(gas, 'gas'); hold(brake, 'brake');
  menuBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); });

  vBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' })); });
  iBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI' })); });
  fpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' })); });
  eBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); }); // in-/uitstappen of bekijken

  document.body.append(root);
  // HUD 1,25x op smalle schermen
  const hud = document.getElementById('hud');
  const scale = () => { if (hud) hud.style.zoom = innerWidth < 700 ? '1.25' : ''; };
  scale(); addEventListener('resize', scale);

  input.addSource(() => ({ steer: pad.state.strafe, throttle: Math.max(-1, Math.min(1, pad.state.forward + (state.gas ? 1 : 0) - (state.brake ? 1 : 0))), run: pad.state.sprint }));
  return { root, state };
}
