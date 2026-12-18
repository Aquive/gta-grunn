// Touch-overlay: links virtuele joystick (sturen), rechts knoppen gas en rem. Alleen bij touch-apparaten.
export function createTouch(input) {
  if (typeof navigator === 'undefined' || !(navigator.maxTouchPoints > 0)) return null;
  const state = { steer: 0, throttle: 0, gas: false, brake: false };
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
  const R = 60; // joystickstraal
  const base = mk(`left:24px;bottom:24px;width:${R * 2}px;height:${R * 2}px;`);
  const stick = document.createElement('div');
  stick.style.cssText = 'width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.5);pointer-events:none';
  base.append(stick);
  const gas = mk('right:24px;bottom:104px;width:64px;height:64px;', 'GAS');
  const brake = mk('right:104px;bottom:40px;width:64px;height:64px;', 'REM');
  const eBtn = mk('right:16px;top:72px;width:44px;height:44px;', 'E');
  const menuBtn = mk('right:16px;top:16px;width:44px;height:44px;', '☰');
  const vBtn = mk('right:16px;top:128px;width:44px;height:44px;', 'V'); // Verken-menu (src/verken.js)

  let joyId = null;
  const moveStick = (e) => {
    const r = base.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R);
    state.steer = Math.max(-1, Math.min(1, (dx / d) * k));
    stick.style.transform = `translate(${(dx / d) * k * R * 0.6}px, ${(dy / d) * k * R * 0.6}px)`;
  };
  base.addEventListener('pointerdown', (e) => { joyId = e.pointerId; base.setPointerCapture(e.pointerId); moveStick(e); e.preventDefault(); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) moveStick(e); });
  const endJoy = (e) => { if (e.pointerId !== joyId) return; joyId = null; state.steer = 0; stick.style.transform = ''; };
  base.addEventListener('pointerup', endJoy); base.addEventListener('pointercancel', endJoy);

  const hold = (el, key) => {
    el.addEventListener('pointerdown', (e) => { state[key] = true; el.setPointerCapture(e.pointerId); el.style.background = 'rgba(245,196,0,.5)'; e.preventDefault(); });
    const up = () => { state[key] = false; el.style.background = 'rgba(255,255,255,.22)'; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
  hold(gas, 'gas'); hold(brake, 'brake');
  menuBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); });

  vBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' })); });
  eBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); }); // in-/uitstappen of bekijken

  document.body.append(root);
  // HUD 1,25x op smalle schermen
  const hud = document.getElementById('hud');
  const scale = () => { if (hud) hud.style.zoom = innerWidth < 700 ? '1.25' : ''; };
  scale(); addEventListener('resize', scale);

  input.addSource(() => ({ steer: state.steer, throttle: (state.gas ? 1 : 0) - (state.brake ? 1 : 0) }));
  return { root, state };
}
