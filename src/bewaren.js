// Delen, terugkeerpunt, kijkinstellingen, tips en bewaarde voortgang (naar leuven.site, MIT, Copyright (c) 2026
// Living Boston contributors: locationLink, returnPoint, cameraLook, walkTips/flightTips, localProgress). Alles hangt als
// knoppen aan het bestaande Esc-menu; de pure logica staat in src/lib/ (tests/navigatie.test.js).
import { returnPoints, usableReturn } from './lib/returnPoint.js';
import { loadLook, saveLook, lookRates, nextLookStep } from './lib/cameraLook.js';
import { PROGRESS_CATEGORIES, describeSaved, savedValue, clearCategory } from './lib/localProgress.js';
import { createWalkTipState, firstVisit, walkTipText, flightTipText, WALK_TIP_NAMES, WALK_TIPS_KEY, FLIGHT_TIPS_KEY } from './lib/walkTips.js';
import { locationLink, copyLocation } from './lib/locationLink.js';

const css = `
#tips{position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:26;max-width:min(92vw,440px);padding:10px 38px 10px 14px;border-radius:10px;background:var(--gg-panel-strong);color:var(--gg-text);font:15px/1.35 var(--gg-body);border-left:4px solid var(--gg-gold);box-shadow:var(--gg-shadow);display:flex;gap:10px;align-items:center}
#tips[hidden],#voortgang[hidden]{display:none}
#tips strong{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--gg-gold)}
#tips button{background:var(--gg-gold);color:var(--gg-ink);border:0;border-radius:6px;padding:5px 10px;font:700 13px system-ui;cursor:pointer}
#tips .x{position:absolute;right:6px;top:4px;background:none;color:#fff;font-size:18px;padding:0 6px}
#voortgang{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,12,20,.62)}
#voortgang .box{background:var(--gg-panel-strong);color:var(--gg-text);border-radius:0 0 14px 14px;border-top:4px solid transparent;border-image:var(--gg-flag) 1;padding:18px 20px;width:min(92vw,380px);font:15px/1.4 system-ui,sans-serif;display:flex;flex-direction:column;gap:10px}
#voortgang select,#voortgang button{font:inherit;padding:7px 10px;border-radius:6px;border:1px solid var(--gg-line);background:var(--gg-raise);color:var(--gg-text);cursor:pointer}
#voortgang button.danger{background:var(--gg-red);border-color:var(--gg-red)}
`;

export function createBewaren({ menu, game, flash, dragOrbit, getActor, getPlace, inPlay, enabled = true, storage = () => localStorage }) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const mk = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
  const touch = matchMedia?.('(pointer:coarse)').matches ?? false;

  // ---- kijkinstellingen ----
  const look = loadLook(storage);
  const applyLook = () => { const r = lookRates(look); dragOrbit?.setLook(r.horizontal, r.verticalScale); };
  applyLook();
  const bSens = menu.addButton('Kijkgevoeligheid', () => { look.sensitivity = nextLookStep(look.sensitivity); saveLook(look, storage); applyLook(); renderMenu(); });
  const bInv = menu.addButton('Kijk omkeren', () => { look.invert = !look.invert; saveLook(look, storage); applyLook(); renderMenu(); });

  // ---- delen ----
  const bShare = menu.addButton('Deel deze plek (L)', async () => {
    const r = await copyLocation(shareUrl());
    flash(r.ok ? 'Link naar deze plek gekopieerd' : `Kopiëren mislukt: ${r.url}`, r.ok ? 2200 : 6000);
  });
  const shareUrl = () => locationLink(location.origin, getPlace());

  // ---- terugkeerpunt ----
  const ret = returnPoints(storage);
  const bRet = menu.addButton('Terugkeerpunt', () => {
    if (ret.disabled) ret.remember(current()); else ret.clear();
    renderMenu();
  });
  const current = () => { const a = getActor(); return { x: a.x, z: a.z, yaw: a.heading, foot: a.foot }; };
  let lastSaved = null, lastSaveAt = 0;
  function renderMenu() {
    bSens.textContent = `Kijkgevoeligheid: ${look.sensitivity}%`;
    bInv.textContent = `Kijk omkeren: ${look.invert ? 'aan' : 'uit'}`;
    bRet.textContent = `Terugkeerpunt: ${ret.disabled ? 'uit' : 'aan'}`;
  }
  renderMenu();

  // ---- bewaarde voortgang ----
  const dlg = mk('div', { id: 'voortgang', hidden: true });
  const select = mk('select', {}, ...PROGRESS_CATEGORIES.map(([label], i) => mk('option', { value: String(i), textContent: label })));
  const status = mk('span', { role: 'status' });
  const bClear = mk('button', { textContent: 'Dit onderdeel wissen' });
  const bSure = mk('button', { textContent: 'Wissen en herladen', className: 'danger', hidden: true });
  const bClose = mk('button', { textContent: 'Sluiten' });
  dlg.append(mk('div', { className: 'box' }, mk('strong', { textContent: 'Opgeslagen voortgang' }),
    mk('span', { textContent: 'Voortgang en instellingen blijven in deze browser. Wissen raakt alleen het gekozen onderdeel.' }), select, status, bClear, bSure, bClose));
  document.body.append(dlg);
  const category = () => PROGRESS_CATEGORIES[select.selectedIndex];
  function inspect() {
    bSure.hidden = true; bClear.hidden = false;
    try { const v = savedValue(category(), storage()); bClear.disabled = !v; status.textContent = v ? describeSaved(v.key, v.value) : 'Niets opgeslagen'; }
    catch { bClear.disabled = true; status.textContent = 'Opslag van de browser is niet beschikbaar. Spelen kan nog wel.'; }
  }
  select.onchange = inspect;
  bClear.onclick = () => { status.textContent = `${category()[0]} wissen? Herladen beëindigt je huidige activiteit.`; bClear.hidden = true; bSure.hidden = false; };
  bSure.onclick = () => { try { clearCategory(category(), storage()); } catch { status.textContent = 'Wissen is niet gelukt. Controleer de opslagrechten van de browser.'; return; } location.reload(); };
  bClose.onclick = () => { dlg.hidden = true; };
  menu.addButton('Opgeslagen voortgang', () => { menu.close(); dlg.hidden = false; inspect(); });

  // ---- tips ----
  const walkState = createWalkTipState({ first: firstVisit(storage) });
  const tipTitle = mk('strong'), tipText = mk('span'), tipNext = mk('button', { textContent: 'Volgende' }), tipX = mk('button', { className: 'x', textContent: '×' });
  tipX.setAttribute('aria-label', 'Tips sluiten');
  const tips = mk('aside', { id: 'tips', hidden: true }, mk('div', {}, tipTitle, tipText), tipNext, tipX);
  tips.setAttribute('aria-label', 'Tips');
  document.body.append(tips);
  let mode = null, flightSeen = false, flightActive = false, prevFlying = false, seenMarked = false, prevPos = null;
  try { flightSeen = storage().getItem(FLIGHT_TIPS_KEY) === 'seen'; } catch { /* alleen deze sessie */ }
  const mark = (key) => { try { storage().setItem(key, 'seen'); } catch { /* privémodus */ } };
  tipNext.onclick = () => walkState.advance();
  tipX.onclick = () => { if (mode === 'vliegen') flightActive = false; else walkState.close(); tips.hidden = true; };
  menu.addButton('Tips opnieuw tonen', () => { menu.close(); walkState.replay(); flightSeen = false; seenMarked = false; });

  return {
    ret, look, shareUrl, usableReturn: () => (!ret.disabled && usableReturn(ret.saved, inPlay) ? ret.saved : null),
    /** Elk frame: tips bijwerken en het terugkeerpunt bewaren (zelden). */
    update({ now, onFoot, flying, paused, yaw }) {
      const a = getActor();
      const moved = prevPos ? Math.hypot(a.x - prevPos.x, a.z - prevPos.z) : 0; prevPos = { x: a.x, z: a.z };
      if (!ret.disabled && now - lastSaveAt > 4000 && !paused) {
        lastSaveAt = now;
        if (!lastSaved || Math.hypot(a.x - lastSaved.x, a.z - lastSaved.z) > 3) { lastSaved = { x: a.x, z: a.z }; if (inPlay(a.x, a.z)) ret.remember(current()); }
      }
      // paraglider-tips bij elke nieuwe vlucht tot ze één keer gezien zijn
      if (flying !== prevFlying) { prevFlying = flying; flightActive = flying && !flightSeen; }
      const showFlight = flightActive && !paused;
      const showWalk = !showFlight && onFoot && !flying && !paused && !walkState.done;
      tips.hidden = !(showFlight || showWalk);
      if (tips.hidden) return;
      if (showFlight) {
        if (!flightSeen) { flightSeen = true; mark(FLIGHT_TIPS_KEY); }
        mode = 'vliegen'; tipTitle.textContent = 'Paragliden'; tipText.textContent = flightTipText(false, touch); tipNext.hidden = true;
      } else {
        mode = 'lopen';
        if (!seenMarked) { seenMarked = true; mark(WALK_TIPS_KEY); }
        const step = walkState.update(moved, yaw);
        if (walkState.done) { tips.hidden = true; return; }
        tipTitle.textContent = `${step + 1} / 3 · ${WALK_TIP_NAMES[step]}`; tipText.textContent = walkTipText(step, touch); tipNext.hidden = false; tipNext.textContent = step === 2 ? 'Klaar' : 'Volgende';
      }
    },
  };
}
