const fmtScore = (n) => n.toLocaleString('nl-NL');
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function createMissionUi() {
  const root = document.getElementById('mission');
  const street = root.querySelector('.m-street');
  const info = root.querySelector('.m-info');
  const scoreEl = document.getElementById('score');
  const resultEl = document.getElementById('mission-result');
  let resultTimer = 0;
  return {
    setScore(n) { scoreEl.textContent = `SCORE ${fmtScore(n)}`; },
    show(name) { root.style.display = 'block'; street.textContent = name; },
    hide() { root.style.display = 'none'; },
    update(distM, elapsedS) { info.textContent = `afstand ${Math.round(distM)} m · ${fmtTime(elapsedS)}`; },
    flash(text, ms = 2500) {
      resultEl.textContent = text; resultEl.style.display = 'block';
      clearTimeout(resultTimer);
      resultTimer = setTimeout(() => { resultEl.style.display = 'none'; }, ms);
    },
  };
}
