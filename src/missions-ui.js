import { t } from './strings.js';
const fmtScore = (n) => n.toLocaleString('nl-NL');
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function createMissionUi() {
  const root = document.getElementById('mission');
  const street = root.querySelector('.m-street');
  const info = root.querySelector('.m-info');
  const scoreEl = document.getElementById('score');
  const resultEl = document.getElementById('mission-result');
  const driftEl = document.getElementById('drift');
  const frameEl = document.getElementById('photo-frame');
  const hsEl = document.getElementById('highscores');
  let resultTimer = 0, driftTimer = 0, title = '';
  return {
    flashDrift(text, ms = 1500) {
      driftEl.textContent = text; driftEl.style.display = 'block';
      clearTimeout(driftTimer);
      driftTimer = setTimeout(() => { driftEl.style.display = 'none'; }, ms);
    },
    // Zoomende kaderhoek tijdens het 2 s-fotomoment; p = 0 verbergt.
    setPhoto(p) {
      frameEl.style.display = p > 0 ? 'block' : 'none';
      if (p > 0) { frameEl.style.transform = `translate(-50%, -50%) scale(${(1.5 - 0.5 * p).toFixed(3)})`; frameEl.style.opacity = String(0.4 + 0.6 * p); }
    },
    toggleHighscores(list) {
      const show = hsEl.style.display !== 'block';
      hsEl.style.display = show ? 'block' : 'none';
      if (show) {
        const ol = hsEl.querySelector('ol'); ol.replaceChildren();
        for (const e of list) { const li = document.createElement('li'); li.textContent = `${fmtScore(e.score)} · ${e.date}`; ol.append(li); }
        if (!list.length) { const li = document.createElement('li'); li.textContent = t('mission.none'); ol.append(li); }
      }
    },
    setScore(n) { scoreEl.textContent = t('score', { n: fmtScore(n) }); },
    show(name) { root.style.display = 'block'; title = street.textContent = name; street.style.color = ''; },
    hide() { root.style.display = 'none'; },
    /** hint (optioneel) staat groot en geel op de plek van de opdracht. */
    update(distM, elapsedS, hint = '') {
      street.textContent = hint || title; street.style.color = hint ? '#ffcc00' : '';
      info.textContent = `${t('mission.distance', { m: Math.round(distM) })} · ${fmtTime(elapsedS)}`;
    },
    flash(text, ms = 2500) {
      resultEl.textContent = text; resultEl.style.display = 'block';
      clearTimeout(resultTimer);
      resultTimer = setTimeout(() => { resultEl.style.display = 'none'; }, ms);
    },
  };
}
