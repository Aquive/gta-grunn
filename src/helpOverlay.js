import { visibleGroups, URL_PARAMS } from './lib/controls.js';
import { t } from './strings.js';
import { relabel } from './lib/keyboardLayout.js';
import { detectLayout } from './lib/keyboardLayout.js';

/** Vult een tabel met alle besturingsgroepen (kopregels + toets/uitleg) en optioneel de URL-parameters. */
export function fillControls(table, { dev = false, urls = true } = {}) {
  table.replaceChildren();
  const head = (txt) => { const th = table.insertRow().insertCell(); th.colSpan = 2; th.className = 'grp'; th.textContent = txt; };
  for (const g of visibleGroups(dev)) {
    head(t(`ctl.group.${g.id}`));
    for (const it of g.items) {
      const tr = table.insertRow();
      const kc = tr.insertCell(); kc.className = 'k'; kc.textContent = relabel(it.keys, detectLayout().azerty); // AZERTY: ZQSD
      tr.insertCell().textContent = t(it.text);
    }
  }
  if (urls) {
    head(t('ctl.urlTitle'));
    for (const [p, d] of URL_PARAMS) {
      const tr = table.insertRow();
      const kc = tr.insertCell(); kc.className = 'k'; kc.textContent = p;
      tr.insertCell().textContent = t(d);
    }
  }
}

/** Besturingsoverlay (H of ?), GTA-stijl; pauzeert het spel niet. */
export function createHelpOverlay({ dev = false } = {}) {
  const el = document.createElement('div');
  el.id = 'helpoverlay';
  el.hidden = true;
  el.style.cssText = 'position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72);font-family:system-ui,sans-serif;color:#fff';
  const style = document.createElement('style');
  style.textContent = '#helpoverlay[hidden]{display:none!important}#helpoverlay .box{box-sizing:border-box;max-width:94vw;max-height:92vh;overflow:auto;overscroll-behavior:contain;padding:18px 26px;border:3px solid #f5c400;border-radius:10px;background:#0b0e12;box-shadow:0 6px 0 #000}'
    + '#helpoverlay h2{margin:0 0 8px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#f5c400;text-shadow:0 2px 0 #000}'
    + '#helpoverlay table{border-collapse:collapse;font-size:14px}#helpoverlay td{padding:2px 12px 2px 0}#helpoverlay td.k{font-weight:800;white-space:nowrap;color:#f5c400}'
    + '#helpoverlay td.grp{padding-top:10px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;font-size:12px;opacity:.7;border-bottom:1px solid #fff3}'
    + '#helpoverlay .close{margin-top:10px;font-size:12px;opacity:.7}';
  const box = document.createElement('div'); box.className = 'box';
  const h = document.createElement('h2');
  const table = document.createElement('table');
  const close = document.createElement('div'); close.className = 'close';
  box.append(h, table, close);
  el.append(style, box);
  document.body.append(el);
  box.addEventListener('pointerdown', (e) => e.stopPropagation()); // scrollen/sleepen in de lijst sluit niet
  el.addEventListener('pointerdown', () => api.close());
  const api = {
    get isOpen() { return !el.hidden; },
    open() { h.textContent = t('help.title'); close.textContent = t('help.close'); fillControls(table, { dev }); el.hidden = false; },
    close() { el.hidden = true; },
    toggle() { api.isOpen ? api.close() : api.open(); },
  };
  return api;
}
