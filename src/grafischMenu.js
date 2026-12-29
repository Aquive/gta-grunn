// Menu-onderdeel 'Grafisch (proef)' (Instellingen): schakelaar per proef + 'Alles mooi' / 'Alles uit', sneltoets F9
// (opent het menu bij dit onderdeel) en de fps-wacht. De stand wordt bewaard (localStorage) en toegepast via de URL
// (src/lib/graphicsBoot.js); wisselen herlaadt de pagina. Een vlag in de URL gaat voor op de bewaarde keuze.
import { GRAFISCH, GRAFISCH_KEY } from './lib/graphicsBoot.js';
import { GRAFISCH_ONDERDELEN, GRAFISCH_PARAMS, createFpsWatch } from './lib/graphicsFlags.js';
import { t } from './strings.js';

const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function apply(flags) {
  try { localStorage.setItem(GRAFISCH_KEY, JSON.stringify(flags)); } catch { /* geen opslag */ }
  const q = new URLSearchParams(location.search); // URL-vlaggen weg: de bewaarde keuze telt weer
  for (const p of GRAFISCH_PARAMS) q.delete(p);
  const s = q.toString();
  history.replaceState(null, '', `${location.pathname}${s ? `?${s}` : ''}${location.hash}`);
  location.reload();
}

export function createGrafischMenu({ menu, flash }) {
  const sec = mk('div', 'grafisch'); sec.style.cssText = 'grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:6px 0';
  const head = mk('div', 'set'); head.style.flex = '1 1 100%'; const lab = mk('label', null, t('graf.title')); lab.append(mk('small', null, t('graf.hint'))); head.append(lab);
  const rows = mk('div', 'seg'); rows.style.cssText = 'flex-wrap:wrap;flex:1 1 100%';
  const btns = GRAFISCH_ONDERDELEN.map((o) => {
    const b = mk('button', null, t(`graf.${o.id}`)); b.type = 'button';
    b.setAttribute('aria-pressed', String(!!GRAFISCH.flags[o.id]));
    b.addEventListener('click', () => apply({ ...GRAFISCH.flags, [o.id]: !GRAFISCH.flags[o.id] }));
    rows.append(b); return b;
  });
  const all = (on) => apply(Object.fromEntries(GRAFISCH_ONDERDELEN.map((o) => [o.id, on])));
  const bMooi = mk('button', null, t('graf.allOn')); bMooi.type = 'button'; bMooi.addEventListener('click', () => all(true));
  const bUit = mk('button', null, t('graf.allOff')); bUit.type = 'button'; bUit.addEventListener('click', () => all(false));
  sec.append(head, rows, bMooi, bUit);
  menu.addSection(sec);
  void btns;

  // F9: menu open bij Instellingen
  addEventListener('keydown', (e) => {
    if (e.code !== 'F9' || e.repeat) return;
    e.preventDefault();
    if (!menu.isOpen) menu.open();
    menu.show('settings'); sec.scrollIntoView?.({ block: 'center' });
  });

  // fps-wacht: alleen zolang er onderdelen aan staan; één keer per sessie, schakelt niets zelf uit
  if (Object.values(GRAFISCH.flags).some(Boolean)) {
    const watch = createFpsWatch();
    const loop = (ms) => {
      if (watch.tick(ms / 1000)) { flash(t('graf.heavy'), 6000); return; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
