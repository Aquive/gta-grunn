// Verken-menu (toets V): tabbladen Landmarks, Verbeteringen en Ansichtkaarten; elk item brengt je erheen (te voet of
// met een vliegende camera), ansichtkaarten zijn een fotomodus met galerij, en
// landmarks waar je geweest bent krijgen een vinkje ("12/38 ontdekt").
// Idee naar leuven.site (g-discover.ts en g-postcard.ts), MIT-licentie, Copyright (c) 2026 Living Boston contributors;
// opnieuw geschreven voor dit project. Pure logica: src/lib/verken.js (test: tests/verken.test.js).
import { t } from './strings.js';
import { insideRing } from './lib/playArea.js';
import { LANDMARKS } from './lib/verkenLandmarks.js';
import { VERBETERINGEN } from './lib/verbeteringen.js';
import { WANDELROUTES, playableTours, tourLength } from './lib/wandelroutes.js';
import {
  CATEGORIES, CATEGORY, playableLandmarks, pandItems, changelogItems, manualItems, mergeImprovements,
  loadDiscovered, saveDiscovered, discoverAt, discoveredCount, matcher, formatDateNl, placeName, addToGallery, spawnQuery, viewQuery,
} from './lib/verken.js';

const FOUND_KEY = 'gta-grun.verken.ontdekt';
const GALLERY_KEY = 'gta-grun.ansichtkaarten';
const GALLERY_MAX = 8;
const PAND_DOCS = import.meta.glob('../docs/panden/*.md', { query: '?raw', import: 'default' }); // lui: pas bij het openen
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
};
const fmtDate = (iso) => (iso ? formatDateNl({ y: +iso.slice(0, 4), m: +iso.slice(5, 7), d: +iso.slice(8, 10) }) : t('verken.noDate'));

const CSS = `
#verken{position:fixed;inset:0;z-index:12;display:flex;align-items:center;justify-content:center;background:rgba(6,12,20,.62);backdrop-filter:blur(3px);font-family:var(--gg-body);color:#fff}
#verken[hidden]{display:none!important}
#verken .vk{box-sizing:border-box;display:flex;flex-direction:column;width:min(860px,96vw);height:min(720px,92vh);border:0;border-top:4px solid transparent;border-image:var(--gg-flag) 1;border-radius:0 0 14px 14px;background:var(--gg-panel-strong);box-shadow:0 20px 60px rgba(0,0,0,.5);overflow:hidden}
#verken .vk-head{display:flex;align-items:center;gap:14px;padding:14px 18px 8px}
#verken h2{margin:0;font:700 26px var(--gg-display);letter-spacing:.01em;color:var(--gg-text)}
#verken .vk-count{font-size:13px;font-weight:800;letter-spacing:.06em;color:var(--gg-ink);background:var(--gg-gold);border-radius:12px;padding:2px 10px}
#verken .vk-x{margin-left:auto;width:40px;height:40px;font:700 20px system-ui;color:#fff;background:none;border:2px solid #fff4;border-radius:8px;cursor:pointer}
#verken .vk-tabs{display:flex;gap:4px;padding:0 18px;border-bottom:2px solid var(--gg-line)}
#verken .vk-tab{font:700 15px var(--gg-display);letter-spacing:.02em;color:var(--gg-mute);background:none;border:0;border-bottom:3px solid transparent;padding:10px 12px 8px;cursor:pointer;margin-bottom:-2px}
#verken .vk-tab[aria-selected=true]{color:var(--gg-text);border-bottom-color:var(--gg-gold)}
#verken .vk-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px 18px 6px}
#verken .vk-search{flex:1 1 220px;min-width:160px;font:15px system-ui;color:#fff;background:var(--gg-raise);border:2px solid #fff3;border-radius:8px;padding:8px 10px;outline:none}
#verken .vk-search:focus{border-color:var(--gg-gold)}
#verken .vk-chip{font:700 12px system-ui;color:#fffc;background:var(--gg-raise);border:1px solid #fff3;border-radius:14px;padding:5px 10px;cursor:pointer;min-height:30px}
#verken .vk-chip[aria-pressed=true]{color:var(--gg-ink);background:var(--gg-gold);border-color:var(--gg-gold)}
#verken .vk-list{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:4px 12px 8px}
#verken .vk-item{display:grid;grid-template-columns:40px 1fr auto;gap:4px 12px;align-items:center;padding:9px 10px;border-radius:8px;border:2px solid transparent;cursor:pointer}
#verken .vk-item:hover{background:#ffffff0a}
#verken .vk-item.sel{border-color:var(--gg-gold);background:rgba(242,194,48,.08)}
#verken .vk-ico{grid-row:span 2;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font:900 16px system-ui;color:var(--gg-ink);border:2px solid var(--gg-ink)}
#verken .vk-name{font-weight:800;font-size:16px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
#verken .vk-meta{font-size:12px;font-weight:700;color:var(--gg-gold);letter-spacing:.04em}
#verken .vk-ok{font-size:11px;font-weight:800;color:var(--gg-ink);background:var(--gg-ok);border-radius:9px;padding:1px 7px}
#verken .vk-text{grid-column:2;font-size:13px;line-height:1.4;color:#fffc}
#verken .vk-acts{grid-row:1/span 2;grid-column:3;display:flex;gap:6px;align-items:center}
#verken .vk-btn{font:800 13px system-ui;color:var(--gg-ink);background:var(--gg-gold);border:0;border-radius:8px;padding:8px 12px;cursor:pointer;box-shadow:inset 0 -3px 0 var(--gg-gold-deep);min-height:38px;white-space:nowrap}
#verken .vk-btn.alt{color:var(--gg-text);background:var(--gg-raise-hi);box-shadow:none}
#verken .vk-btn:active{transform:translateY(1px);box-shadow:none}
#verken .vk-foot{padding:8px 18px 12px;font-size:12px;color:#fff9;border-top:1px solid #fff2}
#verken .vk-empty{padding:30px;text-align:center;color:#fff9}
#verken .vk-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;padding:6px 6px 12px}
#verken .vk-card{background:var(--gg-raise);border-radius:8px;padding:8px;border:2px solid transparent}
#verken .vk-card.sel{border-color:var(--gg-gold)}
#verken .vk-card img{width:100%;display:block;border-radius:4px}
#verken .vk-card .vk-meta{margin:6px 0}
#verken .vk-preview{padding:6px;text-align:center}
#verken .vk-preview img{max-width:100%;max-height:46vh;border-radius:4px;box-shadow:0 4px 0 #000}
@media (max-width:640px){#verken .vk-item{grid-template-columns:34px 1fr}#verken .vk-acts{grid-row:auto;grid-column:1/span 2;justify-content:flex-end}#verken .vk-text{grid-column:1/span 2}}
`;

/**
 * @param {{city, game, onWalk(target), onView(target), getPlace(): {x, z, street, date}, flash(text)}} o
 *   target = {name, walk?: [x,z,h], view?: {pos, look, fov}}
 *   onRoute({name, x, z}) = gouden lijn naar een plek (src/navigatie.js); onTour({name, stops}) = wandelroute starten
 */
export function createVerken({ city, game, onWalk, onView, onRoute, onTour, getPlace, flash = () => {} }) {
  const inPlay = (x, z) => !city.playArea || insideRing(city.playArea, x, z);
  const landmarks = playableLandmarks(LANDMARKS, inPlay);
  const tours = onTour ? playableTours(WANDELROUTES, landmarks) : [];
  const found = loadDiscovered(store.get(FOUND_KEY));
  let improvements = null, loading = null;
  let open = false, wasPaused = false, tab = 'landmarks', sel = 0, cat = 'alles', impFilter = 'alles', query = '';
  let pendingCard = false, preview = null, rows = [], lastView = null; // lastView: naam van het laatst bekeken standpunt (ansichtkaart)

  // ---------- DOM ----------
  const style = document.createElement('style'); style.textContent = CSS;
  const el = document.createElement('div'); el.id = 'verken'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('verken.title'));
  const box = document.createElement('div'); box.className = 'vk';
  const head = document.createElement('div'); head.className = 'vk-head';
  const h2 = document.createElement('h2'); h2.textContent = t('verken.title');
  const count = document.createElement('span'); count.className = 'vk-count';
  const x = document.createElement('button'); x.type = 'button'; x.className = 'vk-x'; x.textContent = '✕'; x.setAttribute('aria-label', t('verken.pc.close'));
  x.addEventListener('click', () => api.close());
  head.append(h2, count, x);
  const tabs = document.createElement('div'); tabs.className = 'vk-tabs'; tabs.setAttribute('role', 'tablist');
  const TABS = [['landmarks', 'verken.tab.landmarks'], ['improvements', 'verken.tab.improvements'], ['postcards', 'verken.tab.postcards'], ...(onTour ? [['routes', 'verken.tab.routes']] : [])];
  const tabBtns = TABS.map(([id, key]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vk-tab'; b.textContent = t(key); b.setAttribute('role', 'tab');
    b.addEventListener('click', () => setTab(id)); tabs.append(b); return b;
  });
  const bar = document.createElement('div'); bar.className = 'vk-bar';
  const search = document.createElement('input'); search.type = 'search'; search.className = 'vk-search'; search.placeholder = t('verken.search');
  search.setAttribute('aria-label', t('verken.search'));
  search.addEventListener('input', () => { query = search.value; sel = 0; render(); });
  const list = document.createElement('div'); list.className = 'vk-list'; list.setAttribute('role', 'listbox');
  const foot = document.createElement('div'); foot.className = 'vk-foot'; foot.textContent = t('verken.hint');
  box.append(head, tabs, bar, list, foot);
  el.append(style, box);
  document.body.append(el);
  el.addEventListener('pointerdown', (e) => { if (e.target === el) api.close(); });

  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (label, cls, title, fn) => {
    const b = mk('button', `vk-btn ${cls}`.trim(), label); b.type = 'button'; if (title) b.title = title;
    b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return b;
  };
  const chip = (label, on, fn) => { const c = mk('button', 'vk-chip', label); c.type = 'button'; c.setAttribute('aria-pressed', String(on)); c.addEventListener('click', fn); return c; };

  // ---------- data ----------
  async function loadImprovements() {
    if (improvements || loading) return loading;
    loading = (async () => {
      const base = import.meta.env?.BASE_URL ?? './';
      const [placements, log] = await Promise.all([
        fetch(`${base}models/placements.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${base}changelog.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      const docs = {};
      await Promise.all(Object.entries(PAND_DOCS).map(async ([k, load]) => { try { docs[k.replace(/^\.\.\//, '')] = await load(); } catch { /* doc ontbreekt */ } }));
      improvements = [
        pandItems(placements, docs, log?.panden ?? {}).filter((it) => it.walk && inPlay(it.walk[0], it.walk[1])),
        changelogItems(log),
        manualItems(VERBETERINGEN),
      ];
      if (open && tab === 'improvements') render();
    })();
    return loading;
  }

  const gallery = () => { try { const g = JSON.parse(store.get(GALLERY_KEY)); return Array.isArray(g) ? g : []; } catch { return []; } };
  function saveGallery(list) {
    let l = list;
    while (l.length && !store.set(GALLERY_KEY, JSON.stringify(l))) l = l.slice(0, -1); // opslag vol: oudste eruit
    return l;
  }

  // ---------- weergave ----------
  function updateCount() {
    const c = discoveredCount(found, landmarks);
    count.textContent = t('verken.found', { n: c.n, total: c.total });
  }
  function setTab(id) {
    tab = id; sel = 0;
    if (id === 'improvements') loadImprovements();
    render();
  }
  function landmarkRows() {
    const m = matcher(query);
    return landmarks.filter((l) => (cat === 'alles' || l.cat === cat) && (!query || m(`${l.name} ${CATEGORY[l.cat].label} ${l.text}`)));
  }
  function improvementRows() {
    if (!improvements) return null;
    const m = matcher(query);
    return mergeImprovements(improvements, impFilter).filter((it) => !query || m(`${it.title} ${it.text}`));
  }
  function render() {
    tabBtns.forEach((b, i) => b.setAttribute('aria-selected', String(TABS[i][0] === tab)));
    foot.textContent = t(tab === 'postcards' ? 'verken.hintCards' : tab === 'routes' ? 'verken.hintRoutes' : tab === 'improvements' ? 'verken.hintImp' : 'verken.hint');
    updateCount();
    bar.replaceChildren();
    list.replaceChildren();
    if (tab === 'landmarks') {
      bar.append(search);
      const cats = ['alles', ...CATEGORIES.filter((c) => landmarks.some((l) => l.cat === c.id)).map((c) => c.id)];
      for (const c of cats) bar.append(chip(c === 'alles' ? t('verken.all') : `${CATEGORY[c].icon} ${CATEGORY[c].label}`, cat === c, () => { cat = c; sel = 0; render(); }));
      rows = landmarkRows();
      rows.forEach((l, i) => {
        const c = CATEGORY[l.cat];
        const row = mk('div', 'vk-item'); row.setAttribute('role', 'option');
        const ico = mk('div', 'vk-ico', c.icon); ico.style.background = c.color;
        const name = mk('div', 'vk-name', l.name);
        name.append(mk('span', 'vk-meta', c.label));
        if (found.has(l.id)) name.append(mk('span', 'vk-ok', `✓ ${t('verken.discoveredTag')}`));
        const acts = mk('div', 'vk-acts');
        acts.append(button(t('verken.walk'), '', t('verken.walkTitle'), () => go(l, 'walk')), button(t('verken.view'), 'alt', t('verken.viewTitle'), () => go(l, 'view')));
        if (onRoute) acts.append(button(t('verken.route'), 'alt', t('verken.routeTitle'), () => go(l, 'route')));
        row.append(ico, name, acts, mk('div', 'vk-text', l.text));
        row.addEventListener('click', () => { sel = i; mark(); });
        row.addEventListener('dblclick', () => go(l, 'walk'));
        list.append(row);
      });
    } else if (tab === 'improvements') {
      bar.append(search);
      for (const f of ['alles', 'pand', 'systeem']) bar.append(chip(t(`verken.filter.${f}`), impFilter === f, () => { impFilter = f; sel = 0; render(); }));
      const r = improvementRows();
      rows = r ?? [];
      if (!r) list.append(mk('div', 'vk-empty', t('verken.loading')));
      rows.forEach((it, i) => {
        const row = mk('div', 'vk-item'); row.setAttribute('role', 'option');
        const ico = mk('div', 'vk-ico', it.kind === 'pand' ? '⌂' : '✦'); ico.style.background = it.kind === 'pand' ? '#f5c400' : '#7fa8ff';
        const name = mk('div', 'vk-name', it.title);
        name.append(mk('span', 'vk-meta', `${fmtDate(it.date)} · ${t(`verken.kind.${it.kind}`)}`));
        const acts = mk('div', 'vk-acts');
        if (it.walk) acts.append(button(t('verken.walk'), '', t('verken.walkTitle'), () => go(it, 'walk')));
        if (it.walk && onRoute) acts.append(button(t('verken.route'), 'alt', t('verken.routeTitle'), () => go(it, 'route')));
        if (it.view) acts.append(button(t('verken.view'), 'alt', t('verken.viewTitle'), () => go(it, 'view')));
        row.append(ico, name, acts, mk('div', 'vk-text', it.text));
        if (it.source) row.title = it.source; // bestandsverwijzing alleen als tooltip
        row.addEventListener('click', () => { sel = i; mark(); });
        list.append(row);
      });
    } else if (tab === 'routes') {
      rows = tours;
      tours.forEach((tr, i) => {
        const row = mk('div', 'vk-item'); row.setAttribute('role', 'option');
        const ico = mk('div', 'vk-ico', '➜'); ico.style.background = '#f2c230';
        const name = mk('div', 'vk-name', tr.name);
        name.append(mk('span', 'vk-meta', t('verken.tourMeta', { n: tr.stops.length, m: tourLength(tr.stops) })));
        const acts = mk('div', 'vk-acts');
        acts.append(button(t('verken.tourStart'), '', t('verken.tourTitle'), () => startTour(tr)));
        row.append(ico, name, acts, mk('div', 'vk-text', `${tr.text} ${tr.stops.map((s) => s.name).join(' → ')}`));
        row.addEventListener('click', () => { sel = i; mark(); });
        row.addEventListener('dblclick', () => startTour(tr));
        list.append(row);
      });
    } else {
      bar.append(button(`📷 ${t('verken.pc.make')}`, '', null, () => { pendingCard = true; api.close(); }));
      if (preview) {
        const pv = mk('div', 'vk-preview');
        const img = new Image(); img.src = preview.url; img.alt = preview.place;
        const acts = mk('div', 'vk-acts'); acts.style.justifyContent = 'center'; acts.style.marginTop = '10px';
        acts.append(button(t('verken.pc.download'), '', null, () => download(preview.url, preview.place, true)));
        pv.append(img, acts);
        list.append(pv);
      }
      const g = gallery();
      rows = g;
      if (!g.length && !preview) list.append(mk('div', 'vk-empty', t('verken.pc.none')));
      const grid = mk('div', 'vk-cards');
      g.forEach((card, i) => {
        const c = mk('div', 'vk-card');
        const img = new Image(); img.src = card.img; img.alt = card.place; img.loading = 'lazy';
        const acts = mk('div', 'vk-acts');
        acts.append(button(t('verken.pc.download'), '', null, () => download(card.img, card.place, false)),
          button(t('verken.pc.delete'), 'alt', null, () => { saveGallery(gallery().filter((k) => k.id !== card.id)); render(); }));
        c.append(img, mk('div', 'vk-meta', `${card.place} · ${card.date}`), acts);
        c.addEventListener('click', () => { sel = i; mark(); });
        grid.append(c);
      });
      list.append(grid);
    }
    if (!rows.length && tab !== 'postcards' && !(tab === 'improvements' && !improvements)) list.append(mk('div', 'vk-empty', t('verken.empty')));
    mark();
  }
  function mark() {
    sel = Math.max(0, Math.min(sel, rows.length - 1));
    const items = list.querySelectorAll(tab === 'postcards' ? '.vk-card' : '.vk-item');
    items.forEach((e, i) => { e.classList.toggle('sel', i === sel); e.setAttribute?.('aria-selected', String(i === sel)); });
    items[sel]?.scrollIntoView?.({ block: 'nearest' });
  }

  // ---------- acties ----------
  function startTour(tr) { api.close(); onTour?.({ name: tr.name, stops: tr.stops }); }
  function go(item, mode) {
    if (mode === 'route') {
      const at = item.walk ?? item.at; if (!at || !onRoute) return;
      api.close(); onRoute({ name: item.name ?? item.title, x: at[0], z: at[1] }); return;
    }
    const target = { name: item.name ?? item.title, walk: item.walk, view: item.view };
    if (mode === 'view' && !target.view) mode = 'walk';
    if (mode === 'walk' && !target.walk) mode = 'view';
    api.close();
    lastView = mode === 'view' ? { name: target.name, x: target.view.pos[0], z: target.view.pos[2] } : null;
    if (mode === 'walk') onWalk(target); else onView(target);
  }
  function download(url, place, isPng) {
    const name = `ansichtkaart-${String(place).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`;
    const save = (href) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); };
    if (isPng) { save(url); return; }
    const img = new Image(); // galerij = JPEG; als PNG downloaden
    img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); save(c.toDataURL('image/png')); };
    img.src = url;
  }

  // ---------- toetsen (capture: het spel ziet niets zolang het menu open is) ----------
  addEventListener('keydown', (e) => {
    if (!open) return;
    e.stopImmediatePropagation();
    const inSearch = document.activeElement === search;
    const k = e.code;
    if (k === 'Escape') { e.preventDefault(); api.close(); return; }
    if (k === 'KeyV' && !inSearch && !e.repeat) { e.preventDefault(); api.close(); return; }
    if (k === 'Tab') { e.preventDefault(); search.blur(); const i = TABS.findIndex(([id]) => id === tab); setTab(TABS[(i + (e.shiftKey ? TABS.length - 1 : 1)) % TABS.length][0]); return; }
    const cols = tab === 'postcards' ? Math.max(1, Math.round(list.clientWidth / 232)) : 1;
    if (k === 'ArrowDown') { e.preventDefault(); sel += cols; mark(); return; }
    if (k === 'ArrowUp') { e.preventDefault(); sel -= cols; mark(); return; }
    if (k === 'PageDown') { e.preventDefault(); sel += 6; mark(); return; }
    if (k === 'PageUp') { e.preventDefault(); sel -= 6; mark(); return; }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && !inSearch) {
      e.preventDefault();
      const d = k === 'ArrowRight' ? 1 : -1;
      if (tab === 'postcards') { sel += d; mark(); return; }
      if (tab === 'routes') return;
      const opts = tab === 'landmarks' ? ['alles', ...CATEGORIES.filter((c) => landmarks.some((l) => l.cat === c.id)).map((c) => c.id)] : ['alles', 'pand', 'systeem'];
      const cur = tab === 'landmarks' ? cat : impFilter;
      const next = opts[(opts.indexOf(cur) + d + opts.length) % opts.length];
      if (tab === 'landmarks') cat = next; else impFilter = next;
      sel = 0; render(); return;
    }
    if (k === 'Enter' || k === 'NumpadEnter') {
      e.preventDefault();
      const it = rows[sel];
      if (tab === 'postcards') { if (it) download(it.img, it.place, false); else if (!e.repeat) { pendingCard = true; api.close(); } return; }
      if (tab === 'routes') { if (it) startTour(it); return; }
      if (it) go(it, e.ctrlKey || e.altKey ? 'route' : e.shiftKey ? 'view' : 'walk');
      return;
    }
    if ((e.key === '/' || (e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key))) && !inSearch && tab !== 'postcards' && !e.metaKey && !e.ctrlKey) {
      search.focus(); // begin met typen = zoeken (V sluit alleen buiten het zoekveld)
      if (e.key === '/') e.preventDefault();
    }
  }, true);

  // ---------- ansichtkaart ----------
  function composePostcard(src, place, date) {
    const W = 1600, sw = src.width, sh = src.height;
    const H = Math.round(W * Math.min(0.75, Math.max(0.56, sh / sw)));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const B = 34; // rand
    g.fillStyle = '#f4efe2'; g.fillRect(0, 0, W, H);
    const pw = W - 2 * B, ph = H - 2 * B, ar = pw / ph;
    let cw = sw, ch = sw / ar; if (ch > sh) { ch = sh; cw = sh * ar; } // cover
    g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, B, B, pw, ph);
    const grad = g.createLinearGradient(0, B + ph * 0.55, 0, B + ph);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = grad; g.fillRect(B, B + ph * 0.55, pw, ph * 0.45);
    g.strokeStyle = '#0b0e12'; g.lineWidth = 3; g.strokeRect(B, B, pw, ph);
    // "Groeten uit" + plaatsnaam
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = 'italic 600 46px Georgia, "Times New Roman", serif'; g.fillStyle = '#fff';
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.fillText(t('verken.pc.greet'), B + 40, H - B - 132); g.shadowBlur = 0;
    let size = 104; const name = place.toUpperCase();
    g.font = `900 ${size}px system-ui, sans-serif`;
    while (g.measureText(name).width > pw - 380 && size > 40) { size -= 4; g.font = `900 ${size}px system-ui, sans-serif`; }
    g.lineJoin = 'round'; g.lineWidth = Math.max(6, size / 9); g.strokeStyle = '#0b0e12';
    g.strokeText(name, B + 36, H - B - 40); g.fillStyle = '#f5c400'; g.fillText(name, B + 36, H - B - 40);
    // postzegel rechtsboven
    g.save(); g.translate(W - B - 120, B + 118); g.rotate(-0.07);
    g.fillStyle = '#fff'; g.fillRect(-82, -100, 164, 200);
    g.fillStyle = '#f5c400'; g.fillRect(-70, -88, 140, 176);
    g.fillStyle = '#0b0e12'; // Martinitoren-silhouet
    g.fillRect(-14, -30, 28, 86); g.fillRect(-10, -52, 20, 22); g.fillRect(-7, -66, 14, 14);
    g.beginPath(); g.moveTo(-6, -66); g.lineTo(0, -80); g.lineTo(6, -66); g.fill(); g.fillRect(-40, 40, 80, 16);
    g.font = '900 22px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('GRUNN', 0, 80);
    g.fillStyle = '#f4efe2'; // tandjes
    for (let i = -82; i <= 82; i += 14) { for (const y of [-100, 100]) { g.beginPath(); g.arc(i, y, 5, 0, Math.PI * 2); g.fill(); } }
    for (let i = -100; i <= 100; i += 14) { for (const xx of [-82, 82]) { g.beginPath(); g.arc(xx, i, 5, 0, Math.PI * 2); g.fill(); } }
    g.restore();
    // poststempel
    g.save(); g.translate(W - B - 250, B + 150); g.rotate(0.12);
    g.strokeStyle = 'rgba(20,20,20,.78)'; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(20,20,20,.82)'; g.textAlign = 'center'; g.font = '800 15px system-ui, sans-serif';
    g.fillText('GRONINGEN', 0, -14); g.font = '700 14px system-ui, sans-serif'; g.fillText(date, 0, 10);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(80, -30 + i * 20); for (let s = 0; s <= 160; s += 10) g.lineTo(80 + s, -30 + i * 20 + Math.sin(s / 16) * 5); g.stroke(); }
    g.restore();
    g.textAlign = 'right'; g.font = '700 16px system-ui, sans-serif'; g.fillStyle = '#5a5448';
    g.fillText(`GTA Grunn · ${date}`, W - B, H - 10);
    return c;
  }
  function capture(src) {
    pendingCard = false;
    const p = getPlace();
    const near = lastView && Math.hypot(p.x - lastView.x, p.z - lastView.z) < 40; // nog bij het bekeken standpunt
    const place = near ? lastView.name.replace(/^Noorderplantsoen: /, 'Noorderplantsoen ') : placeName(landmarks, p.x, p.z, p.street);
    const date = p.date ? formatDateNl(p.date) : formatDateNl(new Date());
    const card = composePostcard(src, place, date);
    preview = { url: card.toDataURL('image/png'), place };
    const thumb = document.createElement('canvas'); thumb.width = 960; thumb.height = Math.round(960 * card.height / card.width);
    thumb.getContext('2d').drawImage(card, 0, 0, thumb.width, thumb.height);
    saveGallery(addToGallery(gallery(), { id: Date.now().toString(36), place, date, img: thumb.toDataURL('image/jpeg', 0.82) }, GALLERY_MAX));
    flash(t('verken.pc.saved'));
    api.open('postcards');
  }

  // ---------- ontdekken ----------
  let lastCheck = 0;
  function update(px, pz, now = performance.now()) {
    if (now - lastCheck < 300) return;
    lastCheck = now;
    const fresh = discoverAt(found, landmarks, px, pz);
    if (!fresh.length) return;
    store.set(FOUND_KEY, saveDiscovered(found));
    const c = discoveredCount(found, landmarks);
    flash(t('verken.discovered', { name: fresh[0].name, n: c.n, total: c.total }));
    updateCount();
  }

  const api = {
    get isOpen() { return open; },
    get pendingCard() { return pendingCard; },
    landmarks,
    open(which) {
      if (which) tab = which;
      if (!open) { open = true; wasPaused = game.paused; game.paused = true; el.hidden = false; }
      if (tab === 'improvements') loadImprovements();
      if (tab !== 'postcards') preview = null;
      render();
      box.focus?.();
    },
    close() {
      if (!open) return;
      open = false; el.hidden = true; game.paused = wasPaused; search.blur(); preview = null;
    },
    toggle() { open ? api.close() : api.open(); },
    capture, update,
    /** Landmark-id → te voet (mode 'walk') of camera ('view'); voor kaartklikken. */
    tours,
    go(id, mode = 'walk') { const l = landmarks.find((k) => k.id === id); if (l) go(l, mode); },
    /** Pictogrammen voor minimap en grote kaart. */
    mapPois() { return landmarks.map((l) => ({ id: l.id, name: l.name, x: l.at[0], z: l.at[1], icon: CATEGORY[l.cat].icon, color: CATEGORY[l.cat].color, found: found.has(l.id) })); },
    urls() { return landmarks.map((l) => ({ id: l.id, walk: spawnQuery(l.walk), view: viewQuery(l.view) })); },
  };
  updateCount();
  return api;
}
