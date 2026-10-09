import { groupByDate, latestEntries } from './lib/changelog.js';

const SEEN_KEY = 'gta-grun.changelog.seen';
const LABELS = { feat: 'nieuw', fix: 'fix', perf: 'sneller' };
const fmt = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long' });

const COLLAPSE_KEY = 'gta-grun.whatsnew.collapsed';
const rtf = new Intl.RelativeTimeFormat('nl', { numeric: 'auto' });
const short = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' });

function when(date, now = new Date()) {
  const d = new Date(date + 'T12:00:00');
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const diff = Math.round((d - today) / 86400000);
  return diff === 0 || diff === -1 ? rtf.format(diff, 'day') : short.format(d);
}

const store = {
  get() { try { return localStorage.getItem(SEEN_KEY); } catch { return null; } },
  set(v) { try { localStorage.setItem(SEEN_KEY, v); } catch { /* geen opslag */ } },
};

export function createChangelog(game = { paused: false }) {
  let btn = null;
  let badge = null;
  let widget = null;
  let overlay = null;
  let data = null;
  let open = false;

  const flat = () => (data ? data.days.flatMap((d) => d.entries) : []);

  function build() {
    overlay = document.createElement('div');
    overlay.id = 'changelog';
    overlay.hidden = true;
    const panel = document.createElement('div');
    panel.className = 'panel';
    const head = document.createElement('div');
    head.className = 'head';
    const h = document.createElement('h2');
    h.textContent = 'Wat is nieuw';
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'close';
    x.setAttribute('aria-label', 'Sluiten');
    x.textContent = '✕';
    x.addEventListener('click', () => api.close());
    head.append(h, x);
    panel.append(head);
    for (const day of groupByDate(flat())) {
      const dh = document.createElement('h3');
      dh.textContent = fmt.format(new Date(day.date + 'T12:00:00'));
      const ul = document.createElement('ul');
      for (const e of day.entries) {
        const li = document.createElement('li');
        const tag = document.createElement('span');
        tag.className = `tag ${e.type}`;
        tag.textContent = LABELS[e.type] ?? e.type;
        li.append(tag, ' ', e.text);
        ul.append(li);
      }
      panel.append(dh, ul);
    }
    overlay.append(panel);
    overlay.addEventListener('click', (ev) => { if (ev.target === overlay) api.close(); });
    document.body.append(overlay);
  }

  function buildWidget() {
    widget = document.createElement('div');
    widget.id = 'whatsnew-panel';
    widget.hidden = true;
    const head = document.createElement('div');
    head.className = 'wn-head';
    btn = document.createElement('button');
    btn.id = 'whatsnew';
    btn.type = 'button';
    btn.className = 'wn-title';
    badge = document.createElement('span');
    badge.id = 'whatsnew-badge';
    badge.hidden = true;
    const title = document.createElement('span');
    const chevron = document.createElement('span');
    btn.append(chevron, title, badge);
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'wn-all';
    all.textContent = 'alles ›';
    all.addEventListener('click', () => { all.blur(); api.open(); });
    head.append(btn, all);
    const ul = document.createElement('ul');
    for (const e of latestEntries(data.days, 5)) {
      const li = document.createElement('li');
      const tag = document.createElement('span');
      tag.className = `tag ${e.type}`;
      tag.textContent = LABELS[e.type] ?? e.type;
      const text = document.createElement('span');
      text.className = 'wn-text';
      text.textContent = e.text;
      text.title = e.text;
      const w = document.createElement('span');
      w.className = 'wn-when';
      w.textContent = when(e.date);
      li.append(tag, text, w);
      ul.append(li);
    }
    widget.append(head, ul);
    const setCollapsed = (c, save) => {
      widget.classList.toggle('collapsed', c);
      chevron.textContent = c ? '▸ ' : '▾ ';
      title.textContent = '✦ Wat is nieuw';
      btn.setAttribute('aria-expanded', String(!c));
      if (save) { try { localStorage.setItem(COLLAPSE_KEY, c ? '1' : '0'); } catch { /* geen opslag */ } }
    };
    let stored = null;
    try { stored = localStorage.getItem(COLLAPSE_KEY); } catch { /* geen opslag */ }
    setCollapsed(stored === null ? innerWidth < 700 : stored === '1', false);
    btn.addEventListener('click', () => { btn.blur(); setCollapsed(!widget.classList.contains('collapsed'), true); });
    document.body.append(widget);
  }

  const api = {
    toggle() { if (open) api.close(); else api.open(); },
    open() {
      if (!data || open) return;
      if (!overlay) build();
      overlay.hidden = false;
      open = true;
      game.paused = true;
      const first = flat()[0];
      if (first) store.set(first.hash);
      if (badge) badge.hidden = true;
    },
    close() {
      if (!open) return;
      overlay.hidden = true;
      open = false;
      game.paused = false;
    },
  };

  addEventListener('keydown', (e) => { if (e.code === 'Escape') api.close(); });

  fetch('changelog.json')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((j) => {
      if (!j || !Array.isArray(j.days)) throw new Error('ongeldig');
      data = j;
      if (!flat().length) throw new Error('leeg');
      const seen = store.get();
      const idx = flat().findIndex((e) => e.hash === seen);
      const fresh = seen ? (idx < 0 ? flat().length : idx) : flat().length;
      buildWidget();
      if (fresh > 0) { badge.textContent = fresh > 99 ? '99+' : String(fresh); badge.hidden = false; }
      widget.hidden = false;
    })
    .catch(() => { if (widget) widget.hidden = true; });

  return api;
}
