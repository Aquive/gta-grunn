// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/moveStick.ts, aangepast voor GTA Grunn
// Aangepast: de rekenkern is los gehaald (`stickVector`, getest); `moveStick` bouwt het DOM-element met inline stijlen
// (geen Leuvense CSS-klassen) en geeft { element, state, reset } terug zoals het origineel.
/** dx, dy = pointer t.o.v. het midden (px), radius = bereik (px). Duw tot de rand = rennen. */
export function stickVector(dx, dy, radius) {
  const distance = Math.hypot(dx, dy);
  const reach = Math.min(1, distance / radius);
  const amount = Math.max(0, (reach - 0.12) / 0.88);
  const ux = dx / (distance || 1), uy = dy / (distance || 1);
  return { forward: -uy * amount, strafe: ux * amount, sprint: reach >= 0.92, reach, ux, uy };
}

export function moveStick(syncInput, doc = document) {
  const el = (css, cls) => { const e = doc.createElement('div'); e.style.cssText = css; if (cls) e.className = cls; return e; };
  const thumb = el('width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.5);pointer-events:none');
  const element = el('position:absolute;left:24px;bottom:24px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.22);border:2px solid rgba(255,255,255,.5);display:grid;place-items:center;pointer-events:auto;touch-action:none', 'street-pad');
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', 'Besturingsstick: duw tot de rand om te rennen');
  element.append(thumb);
  const state = { forward: 0, strafe: 0, sprint: false };
  let pointer;
  let cx = 0, cy = 0, radius = 1;

  function reset() {
    pointer = undefined;
    state.forward = state.strafe = 0;
    state.sprint = false;
    thumb.style.transform = '';
    element.style.borderColor = 'rgba(255,255,255,.5)';
  }
  function move(e) {
    if (e.pointerId !== pointer) return;
    const v = stickVector(e.clientX - cx, e.clientY - cy, radius);
    state.forward = v.forward;
    state.strafe = v.strafe;
    state.sprint = v.sprint;
    element.style.borderColor = state.sprint ? '#f5c400' : 'rgba(255,255,255,.5)';
    thumb.style.transform = `translate(${v.ux * v.reach * radius}px, ${v.uy * v.reach * radius}px)`;
  }
  element.onpointerdown = (e) => {
    if (pointer !== undefined || e.button !== 0) return;
    e.preventDefault();
    const rect = element.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
    radius = Math.max(1, (element.clientWidth - thumb.offsetWidth) / 2);
    pointer = e.pointerId;
    element.setPointerCapture(pointer);
    move(e);
    syncInput?.();
  };
  element.onpointermove = move;
  element.onpointerup = element.onpointercancel = element.onlostpointercapture = (e) => {
    if (e.pointerId === pointer) {
      reset();
      syncInput?.();
    }
  };
  return { element, state, reset };
}
