// Verken-menu (toets V): tabbladen Landmarks, Verbeteringen en Ansichtkaarten; elk item brengt je erheen (te voet of
// met een vliegende camera), ansichtkaarten zijn een fotomodus met galerij, en
// landmarks waar je geweest bent krijgen een vinkje ("12/38 ontdekt").
// Idee naar leuven.site (g-discover.ts en g-postcard.ts), MIT-licentie, Copyright (c) 2026 Living Boston contributors;
// opnieuw geschreven voor dit project. Vormgeving (fotokaarten, zoekbalk, pil-tabbladen, kleuren en letters) overgenomen uit
// leuven.site web/src/game/street.css (.roam-guide) en guide.ts, MIT, zelfde copyright. Foto per plek: lib/verkenFoto.js.
// Pure logica: src/lib/verken.js (test: tests/verken.test.js).
import { t } from './strings.js';
import { insideRing } from './lib/playArea.js';
import { LANDMARKS } from './lib/verkenLandmarks.js';
import { VERBETERINGEN } from './lib/verbeteringen.js';
import { WANDELROUTES, playableTours, tourLength } from './lib/wandelroutes.js';
import {
  CATEGORIES, CATEGORY, playableLandmarks, pandItems, changelogItems, manualItems, mergeImprovements,
  loadDiscovered, saveDiscovered, discoverAt, discoveredCount, matcher, formatDateNl, placeName, addToGallery, spawnQuery, viewQuery,
} from './lib/verken.js';
import { photoIndex, atlasCrop } from './lib/verkenFoto.js';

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
#verken{position:fixed;inset:0;z-index:12;display:flex;align-items:center;justify-content:center;background:#06171566;backdrop-filter:blur(5px);font:500 14px/1.35 var(--gg-body);color:var(--gg-text)}
#verken[hidden]{display:none!important}
#verken .vk{--gap:clamp(14px,2.4vw,24px);box-sizing:border-box;display:flex;flex-direction:column;width:min(860px,94vw);height:min(810px,90dvh);border:1px solid #fff3;border-radius:24px;background:#0f2a28fa;box-shadow:0 28px 112px #020f10aa;overflow:hidden}
#verken .vk:focus{outline:none}
#verken .vk-tools{padding:var(--gap) var(--gap) 12px;border-bottom:1px solid #fff2;background:linear-gradient(120deg,#1d443e,#11322f)}
#verken .vk-head{display:flex;align-items:center;gap:12px}
#verken h2{margin:4px auto 0 0;font:500 35px/1.1 var(--gg-display);letter-spacing:-.03em;color:var(--gg-text)}
#verken .vk-count{font-size:12px;color:#c7e9e1;white-space:nowrap}
#verken .vk-x{display:grid;place-items:center;width:38px;height:38px;flex:none;color:var(--gg-text);background:#fff1;border:1px solid #fff3;border-radius:50%;cursor:pointer}
#verken .vk-x:hover{background:#284e47}
#verken svg{display:block;width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
#verken .vk-find{display:flex;align-items:center;gap:12px;margin:14px 0 12px;padding:2px 6px 2px 13px;border-radius:12px;background:#082420aa;color:#c4e6d9;border:1px solid #fff3}
#verken .vk-find:focus-within{border-color:var(--gg-gold)}
#verken .vk-find[hidden]{display:none}
#verken .vk-search{flex:1;min-width:0;width:100%;background:none;color:#fff;border:0;padding:9px 0;outline:none;font:500 16px/1.4 var(--gg-body)}
#verken .vk-search::placeholder{color:#b4ccc5}
#verken .vk-search::-webkit-search-cancel-button{display:none}
#verken .vk-tabs{display:flex;flex-wrap:wrap;gap:6px}
#verken .vk-tab,#verken .vk-chip{font:600 13px/1.3 var(--gg-body);color:inherit;background:#fff1;border:1px solid transparent;border-radius:24px;padding:7px 15px;cursor:pointer}
#verken .vk-tab:hover,#verken .vk-chip:hover{background:#ffffff24}
#verken .vk-tab[aria-selected=true],#verken .vk-chip[aria-pressed=true]{background:var(--gg-gold);color:#152f2b}
#verken .vk-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}
#verken .vk-bar:empty{display:none}
#verken .vk-chip{font-size:12px;padding:5px 11px;background:#ffffff0b;border-color:#fff2}
#verken .vk-list{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px var(--gg-pad,var(--gap)) 18px;scrollbar-color:#799b8d transparent;scrollbar-width:thin}
#verken .vk-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#verken .vk-item{display:flex;flex-direction:column;border-radius:14px;background:#ffffff0a;border:1px solid #fff1;overflow:hidden;cursor:pointer;scroll-margin-block:10px}
#verken .vk-item:hover{background:#ffffff12}
#verken .vk-item.sel{outline:3px solid var(--gg-gold);outline-offset:1px}
#verken .vk-photo{position:relative;isolation:isolate;display:flex;align-items:flex-end;aspect-ratio:1.5;padding:12px 14px;overflow:hidden;text-shadow:0 1px 5px #000b;font:500 21px/1.08 var(--gg-display);letter-spacing:-.01em;color:#fffdf6;background-color:#2d5048;background-image:var(--vk-sheet,none);background-size:var(--shot-size,100% 100%);background-position:var(--shot-pos,0 0)}
#verken .vk-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#verken .vk-photo.none{background-image:radial-gradient(120% 90% at 30% 20%,#2f625a,#163a33)}
#verken .vk-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
#verken .vk-photo::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(#0000 34%,#041917df)}
#verken .vk-item:hover .vk-photo,#verken .vk-item.sel .vk-photo{filter:brightness(1.12)}
#verken .vk-ok{position:absolute;top:9px;right:9px;font:650 11px/1 var(--gg-body);letter-spacing:.04em;color:#152f2b;background:var(--gg-gold);border-radius:12px;padding:4px 8px;text-shadow:none}
#verken .vk-body{display:flex;flex-direction:column;gap:6px;flex:1;padding:10px 14px 12px}
#verken .vk-meta{font-size:11px;font-weight:650;letter-spacing:.065em;text-transform:uppercase;color:var(--gg-gold)}
#verken .vk-text{margin:0;font-size:13px;line-height:1.42;color:#c6ddd7;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#verken .vk-acts{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-top:auto;padding-top:4px}
#verken .vk-btn{font:600 12.5px/1.3 var(--gg-body);color:#142826;background:var(--gg-gold);border:1px solid #fff3;border-radius:24px;padding:7px 12px;cursor:pointer;white-space:nowrap;box-shadow:0 2px 6px #0417121f}
#verken .vk-btn:hover{background:#ffebc5}
#verken .vk-btn.alt{color:var(--gg-text);background:#0e2725e8}
#verken .vk-btn.alt:hover{background:#284e47}
#verken .vk-foot{margin:0;padding:10px var(--gap) 14px;font-size:12px;color:#c6ddd7;border-top:1px solid #fff2}
#verken .vk-empty{grid-column:1/-1;padding:20px 0;font-size:16px;color:#fff}
#verken .vk-make{grid-column:1/-1;justify-self:start}
#verken .vk-preview{grid-column:1/-1;text-align:center}
#verken .vk-preview img{max-width:100%;max-height:46vh;border-radius:14px;box-shadow:0 8px 30px #0008}
#verken .vk-preview .vk-acts{justify-content:center;margin-top:10px}
@media (max-width:760px){#verken .vk-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#verken h2{font-size:26px}}
@media (max-width:480px){#verken .vk-grid{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){#verken .vk-photo{filter:none!important}}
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
  const box = document.createElement('div'); box.className = 'vk'; box.tabIndex = -1;
  const svg = (d) => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('viewBox', '0 0 24 24'); n.setAttribute('aria-hidden', 'true'); const pth = document.createElementNS(n.namespaceURI, 'path'); pth.setAttribute('d', d); n.append(pth); return n; };
  const tools = document.createElement('div'); tools.className = 'vk-tools';
  const head = document.createElement('div'); head.className = 'vk-head';
  const h2 = document.createElement('h2'); h2.textContent = t('verken.title');
  const count = document.createElement('span'); count.className = 'vk-count';
  const x = document.createElement('button'); x.type = 'button'; x.className = 'vk-x'; x.append(svg('M6 6l12 12M6 18L18 6')); x.setAttribute('aria-label', t('verken.pc.close'));
  x.addEventListener('click', () => api.close());
  head.append(h2, count, x);
  const tabs = document.createElement('div'); tabs.className = 'vk-tabs'; tabs.setAttribute('role', 'tablist');
  const TABS = [['landmarks', 'verken.tab.landmarks'], ['improvements', 'verken.tab.improvements'], ...(onTour ? [['routes', 'verken.tab.routes']] : []), ['postcards', 'verken.tab.postcards']];
  const tabBtns = TABS.map(([id, key]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vk-tab'; b.textContent = t(key); b.setAttribute('role', 'tab');
    b.addEventListener('click', () => setTab(id)); tabs.append(b); return b;
  });
  const bar = document.createElement('div'); bar.className = 'vk-bar';
  const find = document.createElement('label'); find.className = 'vk-find';
  const search = document.createElement('input'); search.type = 'search'; search.className = 'vk-search'; search.placeholder = t('verken.search');
  search.setAttribute('aria-label', t('verken.search')); search.autocomplete = 'off'; search.spellcheck = false;
  search.addEventListener('input', () => { query = search.value; sel = 0; render(); });
  find.append(svg('M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5'), search);
  tools.append(head, find, tabs, bar);
  const list = document.createElement('div'); list.className = 'vk-list'; list.setAttribute('role', 'listbox');
  const foot = document.createElement('p'); foot.className = 'vk-foot'; foot.textContent = t('verken.hint');
  box.append(tools, list, foot);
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
  // foto per plek (scripts/verken-fotos.mjs → public/verken/fotos.webp + fotos.json), lui geladen bij het eerste openen
  let fotos = null, fotosLoading = null;
  function loadFotos() {
    if (fotos || fotosLoading) return;
    const base = import.meta.env?.BASE_URL ?? './';
    fotosLoading = fetch(`${base}verken/fotos.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((m) => {
      if (!m) return;
      fotos = m; box.style.setProperty('--vk-sheet', `url("${base}verken/fotos.webp")`);
      if (open) render();
    });
  }
  function photo(item, title) {
    const ph = mk('div', 'vk-photo');
    const i = photoIndex(fotos, item);
    if (i >= 0) { const c = atlasCrop(i, fotos.cols, fotos.rows); ph.style.setProperty('--shot-size', c.size); ph.style.setProperty('--shot-pos', c.pos); }
    else ph.classList.add('none');
    ph.append(mk('span', 'vk-title', title));
    return ph;
  }
  function card({ item, photoOf = item, title, meta, text, acts, found: ok, onPick, onDouble, img }) {
    const row = mk('div', 'vk-item'); row.setAttribute('role', 'option');
    const ph = img ? mk('div', 'vk-photo') : photo(photoOf, title);
    if (img) { const im = new Image(); im.src = img; im.alt = ''; im.loading = 'lazy'; ph.append(im, mk('span', 'vk-title', title)); }
    if (ok) ph.append(mk('span', 'vk-ok', `✓ ${t('verken.discoveredTag')}`));
    const body = mk('div', 'vk-body');
    if (meta) body.append(mk('div', 'vk-meta', meta));
    if (text) body.append(mk('p', 'vk-text', text));
    const a = mk('div', 'vk-acts'); a.append(...acts); body.append(a);
    row.append(ph, body);
    row.addEventListener('click', () => { sel = rows.indexOf(item); mark(); onPick?.(); });
    if (onDouble) row.addEventListener('dblclick', onDouble);
    return row;
  }
  function render() {
    tabBtns.forEach((b, i) => b.setAttribute('aria-selected', String(TABS[i][0] === tab)));
    foot.textContent = t(tab === 'postcards' ? 'verken.hintCards' : tab === 'routes' ? 'verken.hintRoutes' : tab === 'improvements' ? 'verken.hintImp' : 'verken.hint');
    updateCount();
    bar.replaceChildren();
    list.replaceChildren();
    find.hidden = tab === 'postcards' || tab === 'routes';
    const grid = mk('div', 'vk-grid'); list.append(grid);
    if (tab === 'landmarks') {
      const cats = ['alles', ...CATEGORIES.filter((c) => landmarks.some((l) => l.cat === c.id)).map((c) => c.id)];
      for (const c of cats) bar.append(chip(c === 'alles' ? t('verken.all') : CATEGORY[c].label, cat === c, () => { cat = c; sel = 0; render(); }));
      rows = landmarkRows();
      for (const l of rows) {
        const acts = [button(t('verken.walk'), '', t('verken.walkTitle'), () => go(l, 'walk')), button(t('verken.view'), 'alt', t('verken.viewTitle'), () => go(l, 'view'))];
        if (onRoute) acts.push(button(t('verken.route'), 'alt', t('verken.routeTitle'), () => go(l, 'route')));
        grid.append(card({ item: l, title: l.name, meta: CATEGORY[l.cat].label, text: l.text, acts, found: found.has(l.id), onDouble: () => go(l, 'walk') }));
      }
    } else if (tab === 'improvements') {
      for (const f of ['alles', 'pand', 'systeem']) bar.append(chip(t(`verken.filter.${f}`), impFilter === f, () => { impFilter = f; sel = 0; render(); }));
      const r = improvementRows();
      rows = r ?? [];
      if (!r) grid.append(mk('div', 'vk-empty', t('verken.loading')));
      for (const it of rows) {
        const acts = [];
        if (it.walk) acts.push(button(t('verken.walk'), '', t('verken.walkTitle'), () => go(it, 'walk')));
        if (it.view) acts.push(button(t('verken.view'), 'alt', t('verken.viewTitle'), () => go(it, 'view')));
        if (it.walk && onRoute) acts.push(button(t('verken.route'), 'alt', t('verken.routeTitle'), () => go(it, 'route')));
        const c = card({ item: it, title: it.title, meta: `${fmtDate(it.date)} · ${t(`verken.kind.${it.kind}`)}`, text: it.text, acts, onDouble: () => go(it, it.walk ? 'walk' : 'view') });
        if (it.source) c.title = it.source; // bestandsverwijzing alleen als tooltip
        grid.append(c);
      }
    } else if (tab === 'routes') {
      rows = tours;
      for (const tr of tours) {
        const first = landmarks.find((l) => l.id === tr.stops[0]?.id) ?? { id: tr.id }; // foto van de eerste stop
        grid.append(card({
          item: tr, photoOf: first, title: tr.name, meta: t('verken.tourMeta', { n: tr.stops.length, m: tourLength(tr.stops) }),
          text: `${tr.text} ${tr.stops.map((s) => s.name).join(' → ')}`,
          acts: [button(t('verken.tourStart'), '', t('verken.tourTitle'), () => startTour(tr))], onDouble: () => startTour(tr),
        }));
      }
    } else {
      grid.append(button(t('verken.pc.make'), 'vk-make', null, () => { pendingCard = true; api.close(); }));
      if (preview) {
        const pv = mk('div', 'vk-preview');
        const img = new Image(); img.src = preview.url; img.alt = preview.place;
        const acts = mk('div', 'vk-acts');
        acts.append(button(t('verken.pc.download'), '', null, () => download(preview.url, preview.place, true)));
        pv.append(img, acts);
        grid.append(pv);
      }
      const g = gallery();
      rows = g;
      if (!g.length && !preview) grid.append(mk('div', 'vk-empty', t('verken.pc.none')));
      for (const k of g) {
        grid.append(card({
          item: k, title: k.place, meta: k.date, img: k.img,
          acts: [button(t('verken.pc.download'), '', null, () => download(k.img, k.place, false)),
            button(t('verken.pc.delete'), 'alt', null, () => { saveGallery(gallery().filter((q) => q.id !== k.id)); render(); })],
        }));
      }
    }
    if (!rows.length && tab !== 'postcards' && !(tab === 'improvements' && !improvements)) grid.append(mk('div', 'vk-empty', t('verken.empty')));
    mark();
  }
  const cols = () => { const g = list.querySelector('.vk-grid'); return g ? Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').length) : 1; };
  function mark() {
    sel = Math.max(0, Math.min(sel, rows.length - 1));
    const items = list.querySelectorAll('.vk-item');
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
    const n = cols();
    if (k === 'ArrowDown') { e.preventDefault(); sel += n; mark(); return; }
    if (k === 'ArrowUp') { e.preventDefault(); sel -= n; mark(); return; }
    if (k === 'PageDown') { e.preventDefault(); sel += n * 3; mark(); return; }
    if (k === 'PageUp') { e.preventDefault(); sel -= n * 3; mark(); return; }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && !inSearch) {
      e.preventDefault();
      const d = k === 'ArrowRight' ? 1 : -1;
      if (!e.shiftKey || tab === 'postcards' || tab === 'routes') { sel += d; mark(); return; } // pijltjes = kiezen in het raster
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
      loadFotos();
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
