// Minigames in zaken (leuven.site, MIT; ?minigames=0 = uit): E bij een snackbar = friet, kroket en eierbal inpakken
// (bon onthouden, stamgast met één wijziging), E bij een café = koffie zetten (maling, tijd en gewicht).
// Pure kern + koppeling aan echte horeca: lib/minigames.js. Geen mesh: alleen DOM, dus +0 draw calls.
// Stijl: het Verken-/Esc-menu (donker paneel, gele toetsen). Zie docs/map.md.
import { chipOrders, CHOICES, LABELS, Espresso, coffeePoints, minigameSites, nearestSite } from './lib/minigames.js';

const KEY = 'gta-groningen.minigames';
const CSS = `
#minigames { position: fixed; inset: 0; z-index: 9; display: flex; align-items: center; justify-content: center; background: rgba(6,12,20,.62); backdrop-filter: blur(3px); color: #fff; font-family: var(--gg-body); }
#minigames[hidden] { display: none; }
#minigames .panel { width: min(440px, 92vw); max-height: 92vh; overflow-y: auto; background: var(--gg-panel-strong); border-radius: 0 0 14px 14px; padding: 18px 22px 22px; border-top: 4px solid transparent; border-image: var(--gg-flag) 1; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
#minigames h2 { margin: 0 0 4px; font: 700 26px var(--gg-display); }
#minigames .sub { opacity: .7; font-size: 13px; margin-bottom: 10px; }
#minigames .ticket { margin: 8px 0; padding: 6px 14px; background: var(--gg-raise); border-block: 2px dashed #6b7c8a; font-family: ui-monospace, monospace; }
#minigames .ticket li { display: flex; justify-content: space-between; padding: 9px 0; list-style: none; }
#minigames .ticket li + li { border-top: 1px dotted #4b5a66; }
#minigames .ticket li.changed strong { color: var(--gg-gold); }
#minigames ul.ticket { padding-inline: 14px; }
#minigames fieldset { border: 0; padding: 0; margin: 8px 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
#minigames legend { font-size: 12px; font-weight: 800; text-transform: uppercase; opacity: .7; padding: 0 0 4px; }
#minigames button { font: inherit; font-size: 15px; color: #fff; background: var(--gg-raise); border: 1px solid var(--gg-line); border-radius: 8px; padding: 10px 6px; cursor: pointer; }
#minigames button:hover:not(:disabled) { background: var(--gg-raise-hi); }
#minigames button:disabled { opacity: .4; cursor: default; }
#minigames button[aria-pressed="true"], #minigames button.main { background: var(--gg-gold); color: var(--gg-ink); font-weight: 700; }
#minigames .row { display: flex; gap: 8px; margin-top: 12px; }
#minigames .row button { flex: 1; }
#minigames .msg { min-height: 2.6em; font-size: 14px; margin: 10px 0 0; }
#minigames .scale { font: 700 38px ui-monospace, monospace; text-align: center; margin: 10px 0 2px; }
#minigames .scale small { display: block; font-size: 14px; opacity: .7; font-weight: 400; }
#minigames kbd { display: inline-block; min-width: 20px; padding: 1px 5px; border-radius: 4px; background: var(--gg-text); box-shadow: inset 0 -2px 0 #b9b4a6; color: var(--gg-ink); font-weight: 800; font-size: 12px; text-align: center; }`;

const RESULT = {
  balanced: 'Mooi shot! Goede tijd en gewicht.',
  short: 'Te weinig koffie in het kopje. Laat langer lopen.',
  long: 'Te veel in het kopje: dun en waterig. Stop eerder.',
  fast: 'Te snel doorgelopen: maal fijner.',
  slow: 'Te traag doorgelopen: maal grover.',
};

export function createMinigames({ pois = [], game = { paused: false }, flash = () => {}, enabled = true } = {}) {
  const sites = enabled ? minigameSites(pois) : [];
  let root = null, panel = null, raf = 0, open = false, stopKeys = null;
  const best = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
  const saveBest = (k, v) => { if (v > (best[k] ?? 0)) { best[k] = v; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* geen opslag */ } } };
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
  const btn = (text, onclick, cls = '') => el('button', { textContent: text, onclick, className: cls });

  function ensureRoot() {
    if (root) return;
    const style = el('style', { textContent: CSS });
    panel = el('div', { className: 'panel' });
    root = el('div', { id: 'minigames', hidden: true }, panel);
    root.setAttribute('role', 'dialog');
    document.head.append(style); document.body.append(root);
  }
  function show(render) {
    ensureRoot();
    open = true; game.paused = true; root.hidden = false;
    stopKeys = (e) => {
      if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); return; }
      if (e.code === 'Space' && onSpace) { e.preventDefault(); onSpace(); }
      if (e.target?.tagName !== 'BUTTON' || e.code !== 'Enter') e.stopImmediatePropagation(); // geen spelbesturing onder het paneel
    };
    window.addEventListener('keydown', stopKeys, true); window.addEventListener('keyup', stopKeys, true);
    render();
  }
  let onSpace = null;
  function close() {
    if (!open) return;
    open = false; game.paused = false; root.hidden = true; cancelAnimationFrame(raf); onSpace = null;
    window.removeEventListener('keydown', stopKeys, true); window.removeEventListener('keyup', stopKeys, true);
  }
  const head = (title, sub) => [el('h2', { textContent: title }), el('div', { className: 'sub', textContent: sub })];

  // ---- Snackbar: friet, kroket en eierbal inpakken ----
  function snackbar() {
    let round = chipOrders(), reading = true, msg = '';
    const draw = () => {
      const known = round.regular, served = round.served, done = round.finished, approved = round.approved;
      const title = done ? (known ? 'Tot de volgende keer!' : 'Drie bestellingen klaar!') : served ? 'Betaald, bedankt!' : approved ? 'Dat klopt!' : reading ? 'Lees de bon' : 'Pak de bestelling in';
      const nodes = head('Snackbar', known ? `Stamgast · ${round.number} / 2` : `Bon ${round.number} / 3 · beste: ${best.friet ?? 0} foutloos`);
      nodes.push(el('h3', { textContent: title, style: 'margin:6px 0' }));
      if (reading || served || approved) {
        nodes.push(el('ul', { className: 'ticket' }, ...round.ticket.map((i, k) =>
          el('li', { className: k === round.changed && round.number === 2 ? 'changed' : '' }, el('small', { textContent: LABELS[k] }), el('strong', { textContent: CHOICES[k][i] })))));
      } else {
        for (let k = 0; k < 3; k++) {
          nodes.push(el('fieldset', {}, ...CHOICES[k].map((c, i) => {
            const b = btn(c, () => { round.add(k, i); msg = ''; draw(); });
            b.setAttribute('aria-pressed', String(round.tray[k] === i)); return b;
          })));
        }
      }
      nodes.push(el('p', { className: 'msg', textContent: msg || (done ? `Foutloos: ${round.perfect} / ${known ? 2 : 3}` : served ? 'De volgende klant wacht.' : reading ? 'Onthoud alle drie. Je kunt de bon nog eens bekijken.' : 'Kies in elke rij één.') }));
      const row = el('div', { className: 'row' });
      if (known ? false : reading && round.number === 1 && !served) row.append(btn('Stamgast bedienen', () => { round = chipOrders(Math.random, true); reading = true; msg = ''; draw(); }));
      if (!reading && !served && !approved) row.append(btn('Bon bekijken', () => { reading = true; draw(); }));
      const main = btn(done ? 'Opnieuw' : served ? 'Volgende' : approved ? 'Afrekenen' : reading ? 'Inpakken' : 'Overhandigen', submit, 'main');
      main.disabled = !served && !reading && !round.ready && !approved;
      row.append(main, btn('Sluiten', close));
      nodes.push(row);
      panel.replaceChildren(...nodes);
    };
    function submit() {
      if (round.finished) { saveBest('friet', round.perfect); round = chipOrders(); reading = true; msg = ''; return draw(); }
      if (round.approved) round.pay();
      else if (round.served) { round.next(); reading = true; msg = ''; }
      else if (reading) reading = false;
      else {
        const wrong = round.handOver();
        if (wrong) { msg = (round.regular ? 'Dat klopt niet helemaal' : 'Controleer dit onderdeel') + ' · ' + wrong; return draw(); }
      }
      if (round.finished && !round.regular) saveBest('friet', round.perfect);
      draw();
    }
    show(draw);
  }

  // ---- Koffiebar: koffie zetten ----
  function koffie() {
    const g = new Espresso();
    let last = 0, scale, timer, note;
    const loop = (now) => {
      if (!open || g.stage !== 'pour') return;
      g.advance(Math.min((now - last) / 1000, 0.1)); last = now;
      if (g.stage === 'taste') return draw();
      update(); raf = requestAnimationFrame(loop);
    };
    const update = () => { if (scale) { scale.firstChild.textContent = g.weight.toFixed(1) + ' g'; timer.textContent = g.timer.toFixed(1) + ' s'; } };
    function draw() {
      const nodes = head('Koffiebar', `Doel: 36 g in 26 tot 30 s · beste: ${best.koffie ?? 0} punten`);
      scale = el('div', { className: 'scale' }, document.createTextNode(''), timer = el('small'));
      update();
      if (g.stage === 'ready') {
        nodes.push(el('div', { className: 'scale', textContent: 'Maling ' + g.grind + ' / 9' }));
        nodes.push(el('p', { className: 'msg', textContent: 'Fijner malen = trager. Het eerste water maakt de koffie nat, daarna stroomt het.' }));
        nodes.push(el('div', { className: 'row' }, btn('Grover', () => { g.adjust(1); draw(); }), btn('Fijner', () => { g.adjust(-1); draw(); })));
        nodes.push(el('div', { className: 'row' }, btn('Zetten', () => { g.start(false); last = performance.now(); draw(); raf = requestAnimationFrame(loop); }, 'main'), btn('Sluiten', close)));
      } else if (g.stage === 'pour') {
        nodes.push(scale, el('p', { className: 'msg', innerHTML: 'Stop bij 36 g. <kbd>Spatie</kbd>' }));
        nodes.push(el('div', { className: 'row' }, btn('Stop', stop, 'main')));
      } else {
        const pts = coffeePoints(g); saveBest('koffie', pts);
        nodes.push(scale, el('p', { className: 'msg', textContent: `${RESULT[g.result]} · ${pts} punten (${g.difference > 0 ? '+' : ''}${g.difference} g)` }));
        nodes.push(el('div', { className: 'row' }, btn('Nog een', () => { g.reset(); draw(); }, 'main'), btn('Sluiten', close)));
      }
      panel.replaceChildren(...nodes);
      onSpace = g.stage === 'pour' ? stop : null;
    }
    function stop() { g.stop(); cancelAnimationFrame(raf); draw(); }
    show(draw);
  }

  const label = { snackbar: 'Snackbar: friet, kroket en eierbal inpakken', koffie: 'Koffiebar: koffie zetten' };
  const at = (a) => nearestSite(sites, a.x, a.z);
  return {
    enabled, sites,
    get isOpen() { return open; },
    /** E-prompt te voet bij een snackbar of café, anders null. */
    hint(actor) { if (!enabled || open) return null; const s = at(actor); return s ? label[s.game] : null; },
    /** E ingedrukt: true als de minigame opent. */
    tryUse(actor) {
      if (!enabled || open) return false;
      const s = at(actor);
      if (!s) return false;
      (s.game === 'snackbar' ? snackbar : koffie)();
      return true;
    },
    close,
  };
}
