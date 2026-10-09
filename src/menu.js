import { mergeSettings } from './lib/mapView.js';
import { getLang, setLang, nextLang, stripLangParam, t } from './strings.js';
import { createCredits } from './credits.js';

const KEY = 'gta-grun.settings';
const CONTROLS = [
  ['ctl.keys.drive', 'ctl.drive'], ['A / D', 'ctl.steer'], ['ctl.keys.space', 'ctl.handbrake'], ['R', 'ctl.respawn'],
  ['N', 'ctl.mission'], ['M', 'ctl.sound'], ['K', 'ctl.map'], ['P', 'ctl.photo'],
  ['J', 'ctl.rain'], ['C', 'ctl.changelog'], ['Esc', 'ctl.menu'],
];

export function loadSettings() {
  try { return mergeSettings(JSON.parse(localStorage.getItem(KEY))); } catch { return mergeSettings(null); }
}

export function createMenu(game, { audio, setQuality, respawn }) {
  const settings = loadSettings();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* geen opslag */ } };
  const el = document.createElement('div');
  el.id = 'menu';
  el.hidden = true;
  const panel = document.createElement('div');
  panel.className = 'panel';
  const h = document.createElement('h2'); h.textContent = t('menu.title');
  const list = document.createElement('div'); list.className = 'items';
  const help = document.createElement('table'); help.className = 'controls'; help.hidden = true;
  for (const [k, d] of CONTROLS) {
    const tr = help.insertRow(); tr.insertCell().textContent = k.startsWith('ctl.') ? t(k) : k; tr.insertCell().textContent = t(d);
  }
  const btn = (fn) => { const b = document.createElement('button'); b.type = 'button'; b.addEventListener('click', fn); list.append(b); return b; };
  let open = false;
  const bResume = btn(() => api.close());
  const bHelp = btn(() => { help.hidden = !help.hidden; });
  const bSound = btn(() => api.setMuted(audio.toggleMute()));
  const bQual = btn(() => { settings.quality = settings.quality === 'hoog' ? 'laag' : 'hoog'; setQuality(settings.quality); save(); render(); });
  const bLang = btn(() => { setLang(nextLang(getLang())); history.replaceState(null, '', stripLangParam(location.href)); location.reload(); }); // ?lang weg, anders wint de URL
  const bResp = btn(() => { api.close(); respawn?.(); });
  const credits = createCredits();
  btn(() => credits.toggle()).textContent = 'Bronnen';
  function render() {
    bResume.textContent = t('menu.resume'); bHelp.textContent = t('menu.controls'); bResp.textContent = t('menu.respawn');
    bSound.textContent = t('menu.sound', { state: t(settings.muted ? 'off' : 'on') });
    bQual.textContent = t('menu.quality', { q: settings.quality });
    bLang.textContent = t('menu.lang');
  }
  panel.append(h, list, help, credits.el);
  el.append(panel);
  document.body.append(el);

  const api = {
    /** Extra menuknop (en optioneel een Bediening-regel) voor andere modules. */
    addButton(label, fn) { const b = btn(fn); b.textContent = t(label); return b; }, // t() geeft onbekende sleutels ongewijzigd terug
    addControl(k, d) { const tr = help.insertRow(); tr.insertCell().textContent = t(k); tr.insertCell().textContent = t(d); },
    get isOpen() { return open; },
    setMuted(m) { settings.muted = !!m; save(); render(); },
    open() { if (open) return; open = true; el.hidden = false; game.paused = true; render(); },
    close() { if (!open) return; open = false; el.hidden = true; game.paused = false; },
    toggle() { open ? api.close() : api.open(); },
    settings,
  };
  // opgeslagen instellingen toepassen
  setQuality(settings.quality);
  if (settings.muted) audio.toggleMute();
  render();
  return api;
}
