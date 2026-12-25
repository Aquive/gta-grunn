// WebGL-contextverlies opvangen (grafische kaart/driver reset, te veel contexten, tab lang op de achtergrond):
// `webglcontextlost` met preventDefault (anders komt de context nooit terug) → melding + herlaadknop;
// `webglcontextrestored` → melding weg, three.js zet zijn eigen toestand zelf terug.
import { t } from './strings.js';

export function installContextGuard(canvas, { onLost, onRestored } = {}) {
  let box = null;
  const show = () => {
    if (box) return;
    box = document.createElement('div');
    box.id = 'gl-lost'; box.setAttribute('role', 'alert');
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(10,14,20,.88);color:#fff;font:16px system-ui,sans-serif;text-align:center;padding:24px';
    const h = document.createElement('div'); h.textContent = t('gl.lost'); h.style.cssText = 'font-size:24px;font-weight:700;color:#f5c400';
    const p = document.createElement('div'); p.textContent = t('gl.lostSub'); p.style.maxWidth = '420px';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = t('gl.reload');
    b.style.cssText = 'font:inherit;font-weight:700;padding:10px 22px;border:0;border-radius:6px;background:#f5c400;color:#111;cursor:pointer';
    b.addEventListener('click', () => location.reload());
    box.append(h, p, b); document.body.append(box);
  };
  const lost = (e) => { e.preventDefault(); show(); onLost?.(); };
  const restored = () => { box?.remove(); box = null; onRestored?.(); };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return { dispose() { canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', restored); box?.remove(); } };
}
