import { createFpsMeter } from './lib/fpsMeter.js';

const KEY = 'gta-grun.fps';

/** FPS-teller linksboven: fps, traagste frame en draw calls. Toets ` (backquote) of F3 schakelt; ?fps=1/0 forceert. */
export function createFpsCounter(renderer, getScale = () => 1) {
  const meter = createFpsMeter(500);
  const el = document.createElement('div');
  el.id = 'fps';
  el.style.cssText = 'position:fixed;top:calc(var(--gg-edge, 16px) + 20px);left:var(--gg-edge, 16px);z-index:50;pointer-events:none;opacity:.75;' // linksboven onder de klok: niet meer over de missiekaart/DRIS in het midden
    + 'font:600 11px/1.3 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.55);padding:3px 8px;border-radius:6px;'
    + 'text-shadow:0 1px 1px #000;white-space:nowrap';
  document.body.append(el);

  const param = new URLSearchParams(location.search).get('fps');
  let visible = true;
  try { const s = localStorage.getItem(KEY); if (s != null) visible = s === '1'; } catch { /* geen opslag */ }
  if (param === '1') visible = true; else if (param === '0') visible = false;
  const apply = () => { el.hidden = !visible; };
  apply();
  addEventListener('keydown', (e) => {
    if (e.code !== 'Backquote' && e.code !== 'F3') return;
    e.preventDefault();
    visible = !visible; apply();
    try { localStorage.setItem(KEY, visible ? '1' : '0'); } catch { /* geen opslag */ }
  });

  return {
    update(now) {
      if (!meter.tick(now) || !visible) return;
      const { fps, worstMs } = meter.value;
      el.style.color = fps >= 55 ? '#7dff9a' : fps >= 30 ? '#ffd666' : '#ff7a7a';
      el.textContent = `${fps.toFixed(0)} fps · traagst ${worstMs.toFixed(0)} ms · ${renderer.info.render.calls} calls${getScale() < 1 ? ` · res ${(getScale() * 100).toFixed(0)}%` : ''}`;
    },
  };
}
