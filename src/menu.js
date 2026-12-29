import { mergeSettings } from './lib/mapView.js';
import { getLang, setLang, nextLang, stripLangParam, t } from './strings.js';
import { createCredits } from './credits.js';
import { fillControls } from './helpOverlay.js';
import { QUALITY_CYCLE } from './lib/post.js';

const KEY = 'gta-grun.settings';
// knoppen van andere modules (addButton) die bij 'Spel' horen; de rest komt onder 'Instellingen'
const PLAY = /^(verken\.|Deel |Diepenring|Auto:|Opgeslagen|Tips)/;

export function loadSettings() {
  try { return mergeSettings(JSON.parse(localStorage.getItem(KEY))); } catch { return mergeSettings(null); }
}

const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** Toets doorgeven aan het spel (zoals src/touch.js): het menu hoeft de kaart/help niet te kennen. */
const press = (code) => setTimeout(() => dispatchEvent(new KeyboardEvent('keydown', { code, key: code.replace('Key', '').toLowerCase() })), 0);

/** Pauzemenu (Esc): Spel · Instellingen · Besturing · Bronnen. */
export function createMenu(game, { audio, setQuality, respawn }) {
  const settings = loadSettings();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* geen opslag */ }
    dispatchEvent(new Event('gg-settings')); // hud.js: minimap-stand, hints
  };
  const dev = !!import.meta.env?.DEV;
  const el = mk('div'); el.id = 'menu'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  const panel = mk('div', 'panel');
  const flag = mk('div', 'gg-flagbar');
  const head = mk('div', 'mhead');
  const h = mk('h2'); h.id = 'menu-title'; el.setAttribute('aria-labelledby', 'menu-title');
  const sub = mk('span', 'sub');
  head.append(h, sub);
  const tabs = mk('div', 'tabs'); tabs.setAttribute('role', 'tablist');
  const body = mk('div', 'body');
  const pages = {}, tabBtns = {};
  let tab = 'play';
  for (const id of ['play', 'settings', 'controls', 'credits']) {
    const b = mk('button'); b.type = 'button'; b.setAttribute('role', 'tab');
    b.addEventListener('click', () => show(id));
    tabs.append(b); tabBtns[id] = b;
    pages[id] = mk('div', 'page'); pages[id].setAttribute('role', 'tabpanel'); body.append(pages[id]);
  }
  function show(id) {
    tab = id;
    for (const [k, p] of Object.entries(pages)) { p.hidden = k !== id; tabBtns[k].setAttribute('aria-selected', String(k === id)); }
    if (id === 'controls') fillControls(controlsGrid, { dev, urls: true, extra: extraCtl.map(([k, d]) => [t(k), t(d)]) });
  }

  // ---- Spel ----
  const playItems = mk('div', 'items main');
  const btn = (parent, fn) => { const b = mk('button'); b.type = 'button'; b.addEventListener('click', fn); parent.append(b); return b; };
  const bResume = btn(playItems, () => api.close());
  const bMap = btn(playItems, () => { api.close(); press('KeyK'); });
  const bHelp = btn(playItems, () => { api.close(); press('KeyH'); });
  const bNew = btn(playItems, () => { api.close(); press('KeyC'); }); // Wat is nieuw (changelog, toets C)
  const bResp = btn(playItems, () => { api.close(); respawn?.(); });
  pages.play.append(playItems);

  // ---- Instellingen ----
  const setRow = (label, hint) => { const r = mk('div', 'set'); const l = mk('label', null, label); if (hint) l.append(mk('small', null, hint)); r.append(l); return r; };
  const seg = (options, get, set) => {
    const wrap = mk('div', 'seg'); wrap.setAttribute('role', 'group');
    const btns = options.map(([v, label]) => { const b = mk('button', null, label); b.type = 'button'; b.addEventListener('click', () => { set(v); sync(); }); wrap.append(b); return [v, b]; });
    const sync = () => { for (const [v, b] of btns) b.setAttribute('aria-pressed', String(get() === v)); };
    sync(); wrap.sync = sync; return wrap;
  };
  const settingsList = mk('div');
  const extraSettings = mk('div', 'extra');
  const extraPlay = mk('div', 'extra');
  pages.play.append(extraPlay);
  const renderSettings = () => {
    settingsList.replaceChildren();
    const r1 = setRow(t('menu.quality.label'), t('menu.quality.hint'));
    r1.append(seg(QUALITY_CYCLE.map((q) => [q, t(`menu.q.${q}`)]), () => settings.quality, (q) => { settings.quality = q; settings.ecoFrom = null; setQuality(q); save(); renderSettings(); }));
    const rEco = setRow(t('menu.eco.label'), settings.ecoFrom ? t('menu.eco.active', { q: t(`menu.q.${settings.quality}`), from: t(`menu.q.${settings.ecoFrom}`) }) : t('menu.eco.hint'));
    rEco.append(seg([[true, t('menu.eco.auto')], [false, t('off')]], () => settings.eco, (v) => { settings.eco = v; save(); }));
    if (settings.ecoFrom) { const b = mk('button', null, t('menu.eco.restore', { from: t(`menu.q.${settings.ecoFrom}`) })); b.type = 'button'; b.addEventListener('click', () => api.ecoRestore()); rEco.append(b); }
    const r2 = setRow(t('menu.sound.label'), t('menu.sound.hint'));
    r2.append(seg([[false, t('on')], [true, t('off')]], () => settings.muted, (m) => { if (m !== settings.muted) api.setMuted(audio.toggleMute()); }));
    const r3 = setRow(t('menu.minimap.label'), t('menu.minimap.hint'));
    r3.append(seg([['draai', t('menu.minimap.draai')], ['noord', t('menu.minimap.noord')]], () => settings.minimap, (v) => { settings.minimap = v; save(); }));
    const r4 = setRow(t('menu.hints.label'), t('menu.hints.hint'));
    r4.append(seg([[true, t('on')], [false, t('off')]], () => settings.hints, (v) => { settings.hints = v; save(); }));
    const r5 = setRow(t('menu.lang.label'));
    r5.append(seg([['nl', 'Nederlands'], ['gn', 'Grunnegs']], () => getLang(), (l) => { if (l !== getLang()) { setLang(nextLang(getLang())); history.replaceState(null, '', stripLangParam(location.href)); location.reload(); } }));
    settingsList.append(r1, rEco, r2, r3, r4, r5);
  };
  pages.settings.append(settingsList, extraSettings);

  // ---- Besturing ----
  const controlsGrid = mk('div', 'controls-grid');
  pages.controls.append(controlsGrid);

  // ---- Bronnen ----
  const credits = createCredits();
  credits.el.hidden = false;
  pages.credits.append(credits.el);

  function render() {
    h.textContent = t('menu.title'); sub.textContent = t('menu.sub');
    tabBtns.play.textContent = t('menu.tab.play'); tabBtns.settings.textContent = t('menu.tab.settings');
    tabBtns.controls.textContent = t('menu.tab.controls'); tabBtns.credits.textContent = t('menu.tab.credits');
    bResume.textContent = t('menu.resume'); bMap.textContent = t('menu.map'); bHelp.textContent = t('menu.help'); bNew.textContent = t('menu.whatsnew'); bResp.textContent = t('menu.respawn');
    renderSettings();
  }
  panel.append(flag, head, tabs, body);
  el.append(panel);
  document.body.append(el);
  el.addEventListener('pointerdown', (e) => { if (e.target === el) api.close(); });
  const extraCtl = []; // regels van andere modules (addControl)

  const api = {
    /** Extra menuknop voor andere modules: 'Spel' of 'Instellingen' (op label, zie PLAY). */
    addButton(label, fn) {
      const b = mk('button', null, t(label)); b.type = 'button'; b.addEventListener('click', fn);
      (PLAY.test(label) ? extraPlay : extraSettings).append(b); return b; // t() geeft onbekende sleutels ongewijzigd terug
    },
    addControl(k, d) { extraCtl.push([k, d]); },
    /** Eigen blok in 'Instellingen' (src/grafischMenu.js). */
    addSection(node) { extraSettings.append(node); },
    show,
    get isOpen() { return !el.hidden; },
    setMuted(m) { settings.muted = !!m; save(); renderSettings(); },
    open() { if (!el.hidden) return; el.hidden = false; game.paused = true; render(); show('play'); bResume.focus({ preventScroll: true }); },
    close() { if (el.hidden) return; el.hidden = true; game.paused = false; },
    toggle() { el.hidden ? api.open() : api.close(); },
    settings,
    /** Eco-stand (src/lib/ecoMode.js): kwaliteit automatisch lager; de oorspronkelijke keuze blijft bewaard. */
    ecoLower(q) { settings.ecoFrom ??= settings.quality; settings.quality = q; setQuality(q); save(); renderSettings(); },
    ecoRestore() { if (!settings.ecoFrom) return; settings.quality = settings.ecoFrom; settings.ecoFrom = null; setQuality(settings.quality); save(); renderSettings(); },
  };
  // opgeslagen instellingen toepassen
  setQuality(settings.quality);
  if (settings.muted) audio.toggleMute();
  render(); show('play');
  return api;
}
