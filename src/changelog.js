import { groupByDate } from './lib/changelog.js';

const SEEN_KEY = 'gta-grun.changelog.seen';
const LABELS = { feat: 'nieuw', fix: 'fix', perf: 'sneller' };
const fmt = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long' });

const store = {
  get() { try { return localStorage.getItem(SEEN_KEY); } catch { return null; } },
  set(v) { try { localStorage.setItem(SEEN_KEY, v); } catch { /* geen opslag */ } },
};

export function createChangelog(game = { paused: false }) {
  const btn = document.getElementById('whatsnew');
  const badge = document.getElementById('whatsnew-badge');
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
  if (btn) btn.addEventListener('click', () => { btn.blur(); api.toggle(); });

  fetch('changelog.json')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((j) => {
      if (!j || !Array.isArray(j.days)) throw new Error('ongeldig');
      data = j;
      if (!flat().length) throw new Error('leeg');
      const seen = store.get();
      const idx = flat().findIndex((e) => e.hash === seen);
      const fresh = seen ? (idx < 0 ? flat().length : idx) : flat().length;
      if (badge && fresh > 0) { badge.textContent = fresh > 99 ? '99+' : String(fresh); badge.hidden = false; }
      if (btn) btn.hidden = false;
    })
    .catch(() => { if (btn) btn.hidden = true; });

  return api;
}
