// Titel-/laadscherm en foutmeldingen (uit main.js, stap 6): laadbalk met label en percentage, 'Klaar', laadfout,
// en de kleine melding als createGuard een subsysteem uitzet. Alleen DOM; geen three.
const loadingTitle = document.getElementById('title');
const loadingBar = loadingTitle?.querySelector('.loading');
const loadingFill = loadingTitle?.querySelector('.loading-fill');
const loadingStatus = loadingTitle?.querySelector('.loading-status');
const startPrompt = loadingTitle?.querySelector('.press');
const loadingLabel = loadingStatus?.querySelector('.loading-label');
const loadingPct = loadingStatus?.querySelector('.loading-pct');

function loadingProgress(value, label) {
  const percentage = Math.max(0, Math.min(100, Math.round(value)));
  if (loadingFill) loadingFill.style.width = `${percentage}%`;
  loadingBar?.setAttribute('aria-valuenow', String(percentage));
  // label + geanimeerde puntjes (CSS) + percentage; de puntjes blijven staan zodat de animatie doorloopt
  if (loadingLabel) loadingLabel.textContent = label;
  if (loadingPct) loadingPct.textContent = `${percentage}%`;
}

/** Laadbalk bijwerken en één frame wachten (zodat hij getekend wordt). */
export function paintLoading(value, label) {
  loadingProgress(value, label);
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

/** 100 % 'Klaar' en de startprompt tonen. */
export function loadingReady() {
  loadingProgress(100, 'Klaar');
  if (loadingStatus) loadingStatus.textContent = 'Klaar · 100%';
  if (startPrompt) startPrompt.hidden = false;
}

/** Laadfout: groot in beeld, laadbalk op 'mislukt'. */
export function showError(msg) {
  const el = document.getElementById('error');
  el.style.display = 'grid';
  el.textContent = msg;
  if (loadingStatus) loadingStatus.textContent = 'Laden mislukt';
  loadingBar?.setAttribute('aria-invalid', 'true');
}

/** Kleine melding linksboven als een subsysteem door createGuard is uitgeschakeld (blijft tot herladen). */
export function showFault(name) {
  let box = document.getElementById('faults');
  if (!box) {
    box = document.createElement('div');
    box.id = 'faults';
    box.style.cssText = 'position:fixed;left:12px;top:44px;z-index:50;font:13px/1.35 system-ui,sans-serif;color:#fff;pointer-events:none';
    document.body.appendChild(box);
  }
  const row = document.createElement('div');
  row.style.cssText = 'background:rgba(160,30,30,.88);padding:4px 9px;border-radius:6px;margin-bottom:4px';
  row.textContent = `⚠ ${name} uitgezet na een fout — herlaad om te herstellen (details in de console)`;
  box.appendChild(row);
}
