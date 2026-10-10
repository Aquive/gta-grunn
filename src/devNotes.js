import { spawnUrl } from './lib/devResume.js';

// Dev-meldtoets: F8 → schermafbeelding van het huidige beeld + korte tekst → POST /__note (vite-plugin in
// vite.config.js) → regel met spawn-URL in de Inbox van docs/backlog.md, foto in .superpowers/notes/.
export function createDevNotes({ game, state, canvas }) {
  let pending = false;
  addEventListener('keydown', (e) => { if (e.code === 'F8' && !e.repeat) { e.preventDefault(); pending = true; } });

  function toast(msg, ok = true) {
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText = `position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:60;padding:6px 12px;border-radius:6px;font:14px system-ui,sans-serif;color:#fff;background:${ok ? 'rgba(20,110,50,.9)' : 'rgba(160,30,30,.9)'};pointer-events:none`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  async function send(blob, s) {
    const wasPaused = game.paused;
    game.paused = true;
    const text = prompt('Melding voor de backlog (Enter = opslaan, Esc = annuleren):');
    game.paused = wasPaused;
    if (text == null || !text.trim()) return;
    const png = blob ? await blobToBase64(blob) : null;
    try {
      const r = await fetch('/__note', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, url: spawnUrl(location.origin, s), foot: s.foot, png }),
      });
      toast(r.ok ? '✓ Op de backlog gezet' : `Melding mislukt (${r.status})`, r.ok);
    } catch { toast('Melding mislukt (dev-server?)', false); }
  }

  return {
    /** Direct na renderer.render aanroepen: dan staat het beeld nog in de buffer. */
    afterRender() {
      if (!pending) return;
      pending = false;
      const s = state();
      canvas.toBlob((blob) => { send(blob, s); }, 'image/jpeg', 0.85);
    },
  };
}

function blobToBase64(blob) {
  return new Promise((res) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1] ?? null);
    fr.onerror = () => res(null);
    fr.readAsDataURL(blob);
  });
}
