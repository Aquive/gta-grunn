// Ansichtkaart-kadermodus (toets I of de knop Ansichtkaart): de wereld bevriest, de HUD verdwijnt en over het beeld ligt
// het kader van de echte kaart (rand, titelstrook, postzegel, stempel); buiten het kader is het beeld gedimd.
// Slepen draait de camera, scroll/knijpen zoomt, WASD/pijltjes verschuiven. Enter maakt de kaart op volle resolutie.
// Kader en export gebruiken dezelfde functies (src/postcard.js, src/lib/ansicht.js): het beeld in het kader is de kaart.
// De camera is hier de vrije camera (src/freecam.js); de camera-occlusie (lib/camClip.js) staat dan vanzelf uit.
import { t } from './strings.js';
import { CARD_ASPECT, frameRect, holeRect, cropRect, exportScale, dragLook, wheelFov, pinchFov } from './lib/ansicht.js';
import { composePostcard, chromeCanvas } from './postcard.js';

const CSS = `
#ansicht{position:fixed;inset:0;z-index:9000;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;font:600 14px system-ui,sans-serif;color:#fff}
#ansicht.drag{cursor:grabbing}
#ansicht[hidden]{display:none}
#ansicht .an-frame{position:absolute;box-shadow:0 0 0 200vmax rgba(8,12,16,.66);pointer-events:none}
#ansicht .an-frame canvas{display:block;width:100%;height:100%}
#ansicht .an-bar{position:absolute;left:0;right:0;bottom:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;cursor:default}
#ansicht .an-hint{flex-basis:100%;text-align:center;font-weight:500;font-size:12.5px;opacity:.85;text-shadow:0 1px 3px #000}
#ansicht button{font:inherit;color:#fff;background:#1d3b36;border:1px solid #ffffff3a;border-radius:999px;padding:9px 16px;min-height:40px;cursor:pointer}
#ansicht button:hover{background:#284e47}
#ansicht button.an-go{background:#f5c400;color:#142826;border-color:#f5c400}
#ansicht button.an-go:hover{background:#ffd93d}
#ansicht .an-res{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(8,12,16,.82);padding:16px;cursor:default}
#ansicht .an-res img{max-width:min(94vw,1100px);max-height:calc(100vh - 150px);border-radius:4px;box-shadow:0 10px 40px #000a}
#ansicht .an-res[hidden]{display:none}
#ansicht.result .an-frame,#ansicht.result .an-bar{visibility:hidden}
#ansicht .an-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
`;

export function createAnsicht({ freecam, camera, game, verken, getPlayer, flash = () => {} }) {
  let open = false, phase = 'frame', owned = false, fov0 = 60, shotWanted = false;
  let place = '', date = '', chrome = null, last = null; // last: {card, place, date}
  const style = document.createElement('style'); style.textContent = CSS;
  const root = document.createElement('div'); root.id = 'ansicht'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', t('ansicht.title'));
  const frame = document.createElement('div'); frame.className = 'an-frame';
  const bar = document.createElement('div'); bar.className = 'an-bar';
  const hint = document.createElement('div'); hint.className = 'an-hint'; hint.textContent = t('ansicht.hint');
  const btn = (label, fn, cls = '', aria = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; if (aria) b.setAttribute('aria-label', aria); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); b.addEventListener('pointerdown', (e) => e.stopPropagation()); return b; };
  const go = btn(`${t('ansicht.make')} ⏎`, () => api.shoot(), 'an-go');
  bar.append(btn('−', () => zoom(1.12), '', t('ansicht.zoomOut')), go, btn('+', () => zoom(1 / 1.12), '', t('ansicht.zoomIn')), btn(`${t('ansicht.cancel')} Esc`, () => api.close()), hint);
  const res = document.createElement('div'); res.className = 'an-res'; res.hidden = true;
  const img = document.createElement('img'); img.alt = t('ansicht.title');
  const rhint = document.createElement('div'); rhint.className = 'an-hint'; rhint.textContent = t('ansicht.resultHint');
  const row = document.createElement('div'); row.className = 'an-row';
  row.append(btn(`${t('ansicht.save')} ⏎`, () => save(), 'an-go'), btn(t('ansicht.download'), () => download()), btn(`${t('ansicht.again')} Esc`, () => back()), btn(t('ansicht.close'), () => api.close()));
  res.append(img, row, rhint);
  root.append(frame, bar, res);
  document.head.append(style); document.body.append(root);

  const vw = () => innerWidth, vh = () => innerHeight;
  const geom = () => { const f = frameRect(vw(), vh(), { reserve: bar.offsetHeight || 64 }); return { f, hole: holeRect(f) }; };
  function layout() {
    const { f } = geom();
    Object.assign(frame.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.w}px`, height: `${f.h}px` });
  }
  function zoom(factor) { freecam.setFov(pinchFov(freecam.fov, 1 / factor)); }

  // ---------- slepen / knijpen / wiel ----------
  const ptrs = new Map(); let pinch0 = 0, fovPinch = 0;
  root.addEventListener('pointerdown', (e) => {
    if (phase !== 'frame') return;
    root.setPointerCapture?.(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); root.classList.add('drag');
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); fovPinch = freecam.fov; }
  });
  root.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (!p || phase !== 'frame') return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0 > 10) freecam.setFov(pinchFov(fovPinch, d / pinch0));
      return;
    }
    const r = dragLook(0, 0, dx, dy, freecam.fov, vh()); freecam.rotate(r.yaw, r.pitch);
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) root.classList.remove('drag'); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('wheel', (e) => { if (phase !== 'frame') return; e.preventDefault(); freecam.setFov(wheelFov(freecam.fov, e.deltaY)); }, { passive: false });
  addEventListener('resize', () => { if (open) layout(); });

  // ---------- toetsen: het spel ziet niets zolang de modus open is (capture), alleen bewegingstoetsen gaan naar de vrije camera ----------
  const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  addEventListener('keydown', (e) => {
    if (!open) return;
    if (MOVE.has(e.code) && phase === 'frame') { if (e.code.startsWith('Arrow')) e.preventDefault(); return; }
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') { if (phase === 'result') back(); else api.close(); }
    else if (e.code === 'KeyI') api.close();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (phase === 'result') save(); else api.shoot(); }
  }, true);

  // ---------- kaart maken ----------
  function save() { if (!last) return; verken.storeCard(last.card, last.place, last.date); flash(t('ansicht.saved')); api.close(); }
  function download() { if (last) verken.download(last.card.toDataURL('image/png'), last.place, true); }
  function back() { phase = 'frame'; res.hidden = true; root.classList.remove('result'); shotWanted = false; layout(); }

  const api = {
    get isOpen() { return open; },
    /** Wachtend op een render van het volle beeld (main.js: na draw() aanroepen finish). */
    get wantsShot() { return shotWanted; },
    open() {
      if (open) return;
      open = true; phase = 'frame'; shotWanted = false; last = null;
      owned = !freecam.active; if (owned) freecam.start();
      fov0 = camera.fov; freecam.setFov(fov0);
      const p = verken.currentPlace(getPlayer()); place = p.place; date = p.date;
      chrome = chromeCanvas(place, date, CARD_ASPECT);
      frame.replaceChildren(chrome);
      res.hidden = true; root.hidden = false;
      const touch = document.getElementById('touch'); if (touch) touch.style.visibility = 'hidden';
      layout();
    },
    close() {
      if (!open) return;
      open = false; root.hidden = true; root.classList.remove('result'); ptrs.clear(); shotWanted = false;
      const touch = document.getElementById('touch'); if (touch) touch.style.visibility = '';
      if (owned) freecam.stop(); else freecam.setFov(fov0);
    },
    toggle() { open ? api.close() : api.open(); },
    shoot() { if (open && phase === 'frame') shotWanted = true; },
    /** Na een render op volle resolutie: uitsnede van het canvas → kaart → resultaat tonen. */
    finish(canvas) {
      shotWanted = false;
      if (!open) return null;
      const { hole } = geom();
      const crop = cropRect(canvas.width, canvas.height, vw(), vh(), hole);
      const scale = exportScale(crop.w);
      const card = composePostcard(canvas, place, date, { aspect: CARD_ASPECT, scale, crop });
      last = { card, place, date };
      img.src = card.toDataURL('image/png');
      phase = 'result'; res.hidden = false; root.classList.add('result');
      return card;
    },
  };
  return api;
}
