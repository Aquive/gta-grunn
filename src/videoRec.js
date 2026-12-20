// Video-opname (toets Y of de knop Video): neemt het spelbeeld (canvas, zonder HUD) en het spelgeluid op met
// MediaRecorder. Nog eens Y of klik op het rode REC-label stopt; het bestand (mp4, anders webm) downloadt direct.
// Na MAX_SECONDS stopt hij vanzelf. Pure hulpjes: src/lib/videoRec.js.
import { t } from './strings.js';
import { pickVideoType, videoName, fmtRec, videoBitrate, MAX_SECONDS } from './lib/videoRec.js';

const CSS = `
#videorec{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9500;display:flex;align-items:center;gap:8px;
  padding:6px 14px;border-radius:999px;background:rgba(20,10,10,.78);color:#fff;font:700 14px system-ui,sans-serif;
  cursor:pointer;user-select:none;box-shadow:0 2px 8px #0006;font-variant-numeric:tabular-nums}
#videorec[hidden]{display:none}
#videorec i{width:11px;height:11px;border-radius:50%;background:#e5322d;animation:vrblink 1s steps(2,start) infinite}
@keyframes vrblink{to{visibility:hidden}}
`;

export function createVideoRec({ canvas, audio, flash = () => {} }) {
  const supported = typeof MediaRecorder !== 'undefined' && typeof canvas?.captureStream === 'function';
  let rec = null, chunks = [], t0 = 0, timer = 0, type = '', audioDest = null, audioSrc = null;

  let el = null;
  if (typeof document !== 'undefined') {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'videorec'; el.hidden = true; el.title = t('video.stopTip');
    el.innerHTML = '<i></i><span>REC 0:00</span>';
    el.addEventListener('click', (e) => { e.stopPropagation(); stop(); });
    document.body.appendChild(el);
  }

  function start() {
    if (!supported) { flash(t('video.unsupported')); return; }
    const stream = canvas.captureStream(30);
    const a = audio?.context?.();
    if (a && a.ctx.createMediaStreamDestination) { // spelgeluid mee (master-gain → extra uitgang)
      audioDest = a.ctx.createMediaStreamDestination(); audioSrc = a.master;
      audioSrc.connect(audioDest);
      for (const tr of audioDest.stream.getAudioTracks()) stream.addTrack(tr);
    }
    type = pickVideoType((x) => MediaRecorder.isTypeSupported(x));
    try {
      rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: videoBitrate(canvas.width, canvas.height) });
    } catch {
      rec = null; cleanupAudio(); flash(t('video.unsupported')); return;
    }
    type = rec.mimeType || type;
    chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      for (const tr of stream.getTracks()) tr.stop();
      cleanupAudio();
      const blob = new Blob(chunks, { type: type || 'video/webm' });
      chunks = [];
      if (!blob.size) { flash(t('video.empty')); return; }
      const url = URL.createObjectURL(blob), a2 = document.createElement('a');
      a2.href = url; a2.download = videoName(new Date(), type); document.body.appendChild(a2); a2.click(); a2.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      flash(t('video.saved'));
    };
    rec.start(1000);
    t0 = performance.now();
    if (el) el.hidden = false;
    tick();
    timer = setInterval(tick, 500);
    flash(t('video.started'));
  }

  function tick() {
    const s = (performance.now() - t0) / 1000;
    if (el) el.lastChild.textContent = `REC ${fmtRec(s)}`;
    if (s >= MAX_SECONDS) stop();
  }

  function cleanupAudio() {
    if (audioSrc && audioDest) { try { audioSrc.disconnect(audioDest); } catch { /* al los */ } }
    audioSrc = audioDest = null;
  }

  function stop() {
    if (!rec) return;
    clearInterval(timer);
    if (el) el.hidden = true;
    const r = rec; rec = null;
    if (r.state !== 'inactive') r.stop();
  }

  return {
    get recording() { return !!rec; },
    supported,
    toggle() { if (rec) stop(); else start(); },
    stop,
  };
}
