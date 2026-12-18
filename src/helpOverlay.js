import { visibleGroups, URL_PARAMS } from './lib/controls.js';
import { t } from './strings.js';
import { keycaps } from './hud.js';
import { normalize } from './lib/mapSearch.js';

const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/**
 * Vult `root` met alle besturingsgroepen als blokken (kop + regels met keycaps), optioneel de URL-parameters.
 * `filter` = zoektekst (op toets of uitleg). Geeft het aantal getoonde regels. Extra regels: [[keys, uitleg]].
 */
export function fillControls(root, { dev = false, urls = true, filter = '', extra = [] } = {}) {
  root.replaceChildren();
  const q = normalize(filter);
  const match = (...s) => !q || s.some((x) => normalize(x).includes(q));
  let n = 0;
  const groups = visibleGroups(dev).map((g) => ({ title: t(`ctl.group.${g.id}`), rows: g.items.map((i) => [i.keys, t(i.text)]) }));
  if (extra.length) groups.push({ title: t('ctl.group.extra'), rows: extra });
  for (const g of groups) {
    const rows = g.rows.filter(([k, d]) => match(k, d, g.title));
    if (!rows.length) continue;
    const sec = mk('section'); sec.append(mk('h3', null, g.title));
    for (const [k, d] of rows) { const r = mk('div', 'row'); r.append(keycaps(k), mk('span', 'd', d)); sec.append(r); n++; }
    root.append(sec);
  }
  if (urls) {
    const rows = URL_PARAMS.filter(([p, d]) => match(p, t(d)));
    if (rows.length) {
      const sec = mk('section', 'urls'); sec.append(mk('h3', null, t('ctl.urlTitle')));
      for (const [p, d] of rows) { const r = mk('div', 'row'); r.append(mk('code', null, p), mk('span', 'd', t(d))); sec.append(r); n++; }
      root.append(sec);
    }
  }
  if (!n) root.append(mk('div', 'empty', t('help.none')));
  return n;
}

/** Besturingsoverlay (H of ?): alle toetsen in blokken, typen = filteren; pauzeert het spel niet. */
export function createHelpOverlay({ dev = false } = {}) {
  const el = document.createElement('div');
  el.id = 'helpoverlay';
  el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.style.cssText = 'position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center';
  const style = document.createElement('style');
  style.textContent = '#helpoverlay[hidden]{display:none!important}';
  const box = mk('div', 'box');
  const flag = mk('div', 'gg-flagbar');
  const head = mk('div', 'head');
  const h = mk('h2');
  const find = mk('input', 'find'); find.type = 'search';
  const x = mk('button', 'x', '✕'); x.type = 'button';
  head.append(h, find, x);
  const grid = mk('div', 'grid');
  const foot = mk('div', 'foot');
  box.append(flag, head, grid, foot);
  el.append(style, box);
  document.body.append(el);
  el.setAttribute('aria-labelledby', 'helpoverlay-title'); h.id = 'helpoverlay-title';
  box.addEventListener('pointerdown', (e) => e.stopPropagation()); // scrollen/sleepen in de lijst sluit niet
  el.addEventListener('pointerdown', () => api.close());
  x.addEventListener('click', () => api.close());
  const render = () => fillControls(grid, { dev, filter: find.value });
  find.addEventListener('input', render);
  // typen in het filterveld gaat niet naar het spel; Esc leegt eerst, dan sluiten
  find.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); if (find.value) { find.value = ''; render(); } else api.close(); }
  });
  find.addEventListener('keyup', (e) => e.stopPropagation());
  // open: Esc sluit (vóór het menu), / begint het filter; andere toetsen gaan gewoon naar het spel (help pauzeert niet)
  addEventListener('keydown', (e) => {
    if (el.hidden || document.activeElement === find) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); api.close(); return; }
    if (e.code === 'Slash' && e.key !== '?') { e.stopImmediatePropagation(); e.preventDefault(); find.focus(); }
  }, true);
  const api = {
    get isOpen() { return !el.hidden; },
    open() {
      h.textContent = t('help.title'); find.placeholder = t('help.find'); x.setAttribute('aria-label', t('help.closeBtn'));
      foot.replaceChildren(mk('span', null, t('help.close')), mk('span', null, t('help.findHint')));
      find.value = ''; render(); el.hidden = false;
    },
    close() { el.hidden = true; find.blur(); },
    toggle() { api.isOpen ? api.close() : api.open(); },
  };
  return api;
}
