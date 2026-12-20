// Video-opname (toets Y of de knop Video): spelbeeld (zonder HUD) plus spelgeluid; nog eens Y of klik op het rode
// REC-label stopt en het bestand downloadt direct. Na MAX_SECONDS stopt hij vanzelf.
//
// Beeld: eigen 2D-opnamedoek, gevuld in afterDraw() direct na elk getekend frame (main.js): het WebGL-beeld plus de
// tekstwolkjes van figuren (DOM-elementen met data-video="1", bv. "Hé! Mien kroket!").
// Codering, voorkeur: WebCodecs (H.264 + AAC) → mp4-muxer (MIT) met fastStart = een gewone mp4 met de index vooraan,
// zoals een telefoon hem maakt; die is te delen in WhatsApp e.d. Terugval (geen WebCodecs/H.264): MediaRecorder
// (gefragmenteerde mp4 of webm; speelt af, maar WhatsApp weigert die vaak). Pure hulpjes: src/lib/videoRec.js.
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { t } from './strings.js';
import { pickVideoType, videoName, fmtRec, videoBitrate, MAX_SECONDS, encodeSize, avcCodecs, isKeyFrame } from './lib/videoRec.js';

const CSS = `
#videorec{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9500;display:flex;align-items:center;gap:8px;
  padding:6px 14px;border-radius:999px;background:rgba(20,10,10,.78);color:#fff;font:700 14px system-ui,sans-serif;
  cursor:pointer;user-select:none;box-shadow:0 2px 8px #0006;font-variant-numeric:tabular-nums}
#videorec[hidden]{display:none}
#videorec i{width:11px;height:11px;border-radius:50%;background:#e5322d;animation:vrblink 1s steps(2,start) infinite}
@keyframes vrblink{to{visibility:hidden}}
`;
const FPS = 30;

/** Codeert één proefbeeld: isConfigSupported zegt soms ja terwijl de (hardware-)encoder bij het eerste beeld faalt. */
async function probeAvc(cfg) {
  let ok = false, err = null;
  const enc = new VideoEncoder({ output: () => { ok = true; }, error: (e) => { err = e; } });
  try {
    enc.configure(cfg);
    const c = new OffscreenCanvas(cfg.width, cfg.height); c.getContext('2d').fillRect(0, 0, 8, 8);
    const vf = new VideoFrame(c, { timestamp: 0 }); enc.encode(vf, { keyFrame: true }); vf.close();
    await enc.flush();
  } catch (e) { err = err || e; }
  try { if (enc.state !== 'closed') enc.close(); } catch { /* al dicht */ }
  return ok && !err;
}

/** Eerste H.264-profiel dat de encoder écht aankan (of null). */
async function pickAvc(width, height, bitrate) {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const codec of avcCodecs(width, height)) {
    for (const hw of ['no-preference', 'prefer-software']) {
      // realtime: geen B-frames (beelden in afspeelvolgorde, zoals de ruwe chunks hieronder aannemen)
      const cfg = { codec, width, height, bitrate, framerate: FPS, hardwareAcceleration: hw, latencyMode: 'realtime', avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(cfg)).supported && (await probeAvc(cfg))) return cfg; } catch { /* volgende */ }
    }
  }
  return null;
}

async function pickAac(sampleRate) {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
  const cfg = { codec: 'mp4a.40.2', sampleRate, numberOfChannels: 2, bitrate: 128000 };
  try { return (await AudioEncoder.isConfigSupported(cfg)).supported ? cfg : null; } catch { return null; }
}

export function createVideoRec({ canvas, audio, flash = () => {} }) {
  const canRecord = typeof MediaRecorder !== 'undefined' && typeof canvas?.captureStream === 'function';
  const canEncode = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  const supported = canRecord || canEncode;
  let job = null, starting = false, t0 = 0, timer = 0, comp = null, g = null;

  let el = null;
  if (typeof document !== 'undefined') {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'videorec'; el.hidden = true; el.title = t('video.stopTip');
    el.innerHTML = '<i></i><span>REC 0:00</span>';
    el.addEventListener('click', (e) => { e.stopPropagation(); stop(); });
    document.body.appendChild(el);
  }

  function download(blob, type) {
    if (!blob.size) { flash(t('video.empty')); return; }
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = videoName(new Date(), type); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    flash(t('video.saved'));
  }

  // ---- WebCodecs + mp4-muxer: H.264/AAC, gewone (niet-gefragmenteerde) mp4
  async function startEncoder() {
    const size = encodeSize(canvas.width, canvas.height);
    const vcfg = await pickAvc(size.width, size.height, videoBitrate(size.width, size.height, FPS));
    if (!vcfg) return null;
    const a = audio?.context?.();
    const acfg = a ? await pickAac(a.ctx.sampleRate) : null;
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
      video: { codec: 'avc', width: size.width, height: size.height, frameRate: FPS },
      ...(acfg ? { audio: { codec: 'aac', sampleRate: acfg.sampleRate, numberOfChannels: 2 } } : {}),
    });
    let failed = null, audioFailed = null;
    // ruwe chunks met eigen duur: hardware-encoders (macOS VideoToolbox) geven chunk.duration null, mp4-muxer eist een getal
    const raw = (chunk) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); return d; };
    const dur = (chunk, fallback) => (Number.isFinite(chunk.duration) && chunk.duration > 0 ? chunk.duration : fallback);
    const venc = new VideoEncoder({
      output: (chunk, meta) => { try { muxer.addVideoChunkRaw(raw(chunk), chunk.type, chunk.timestamp, dur(chunk, 1e6 / FPS), meta); } catch (e) { failed = e; } },
      error: (e) => { failed = e; },
    });
    venc.configure(vcfg);
    let aenc = null, tap = null, sink = null, samples = 0;
    if (acfg) {
      aenc = new AudioEncoder({
        output: (chunk, meta) => { try { muxer.addAudioChunkRaw(raw(chunk), chunk.type, chunk.timestamp, dur(chunk, (1024 / acfg.sampleRate) * 1e6), meta); } catch (e) { audioFailed = e; } },
        error: (e) => { audioFailed = e; },
      });
      aenc.configure(acfg);
      // PCM van de master-gain aftappen (ScriptProcessor: werkt in alle browsers, geen extra worklet-bestand)
      tap = a.ctx.createScriptProcessor(4096, 2, 2);
      sink = a.ctx.createGain(); sink.gain.value = 0;
      tap.onaudioprocess = (ev) => {
        if (audioFailed || aenc.state !== 'configured') return;
        const ib = ev.inputBuffer, n = ib.length, data = new Float32Array(n * 2);
        data.set(ib.getChannelData(0), 0); data.set(ib.numberOfChannels > 1 ? ib.getChannelData(1) : ib.getChannelData(0), n);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: ib.sampleRate, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((samples / ib.sampleRate) * 1e6), data });
        samples += n;
        try { aenc.encode(ad); } catch (e) { audioFailed = e; } ad.close();
      };
      a.master.connect(tap); tap.connect(sink); sink.connect(a.ctx.destination);
    }
    let frameNo = 0, lastUs = -1e9;
    return {
      kind: 'webcodecs', w: size.width, h: size.height,
      frame(src, nowMs) { // src = opnamedoek, op ~30 fps
        if (failed || venc.state !== 'configured') return;
        const us = Math.round((nowMs - t0) * 1000);
        if (us - lastUs < 1e6 / FPS - 2000) return;
        if (venc.encodeQueueSize > 4) return; // encoder loopt achter: frame overslaan i.p.v. ophopen
        lastUs = us;
        const vf = new VideoFrame(src, { timestamp: us, duration: Math.round(1e6 / FPS) });
        venc.encode(vf, { keyFrame: isKeyFrame(frameNo++, FPS) }); vf.close();
      },
      async finish() {
        if (tap) { tap.onaudioprocess = null; try { a.master.disconnect(tap); tap.disconnect(); sink.disconnect(); } catch { /* al los */ } }
        try {
          if (venc.state === 'configured') await venc.flush();
          if (aenc && aenc.state === 'configured' && !audioFailed) await aenc.flush().catch((e) => { audioFailed = e; });
          muxer.finalize();
        } catch (e) { failed = failed || e; }
        if (venc.state !== 'closed') venc.close();
        if (aenc && aenc.state !== 'closed') aenc.close();
        if (audioFailed) console.warn('[video] geluid', audioFailed);
        if (failed) { console.warn('[video]', failed); flash(t('video.failed', { why: String(failed?.message || failed).slice(0, 80) })); return; }
        download(new Blob([target.buffer], { type: 'video/mp4' }), 'video/mp4');
      },
    };
  }

  // ---- terugval: MediaRecorder
  function startRecorder() {
    const stream = comp.captureStream(FPS);
    const a = audio?.context?.();
    let dest = null;
    if (a && a.ctx.createMediaStreamDestination) { dest = a.ctx.createMediaStreamDestination(); a.master.connect(dest); for (const tr of dest.stream.getAudioTracks()) stream.addTrack(tr); }
    let type = pickVideoType((x) => MediaRecorder.isTypeSupported(x)), rec;
    try {
      rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: videoBitrate(comp.width, comp.height, FPS) });
    } catch {
      if (dest) a.master.disconnect(dest);
      return null;
    }
    type = rec.mimeType || type;
    const chunks = [];
    let done = null;
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      for (const tr of stream.getTracks()) tr.stop();
      if (dest) { try { a.master.disconnect(dest); } catch { /* al los */ } }
      download(new Blob(chunks, { type: type || 'video/webm' }), type);
      done?.();
    };
    rec.start(1000);
    return { kind: 'recorder', frame() {}, finish: () => new Promise((r) => { done = r; if (rec.state !== 'inactive') rec.stop(); else r(); }) };
  }

  async function start() {
    if (!supported) { flash(t('video.unsupported')); return; }
    if (starting || job) return;
    starting = true;
    t0 = performance.now();
    const enc = canEncode ? await startEncoder().catch((e) => { console.warn('[video] WebCodecs', e); return null; }) : null;
    const size = enc ? { width: enc.w, height: enc.h } : { width: canvas.width, height: canvas.height };
    comp = document.createElement('canvas'); comp.width = size.width; comp.height = size.height;
    g = comp.getContext('2d');
    g.drawImage(canvas, 0, 0, comp.width, comp.height);
    job = enc ?? (canRecord ? startRecorder() : null);
    starting = false;
    if (!job) { comp = g = null; flash(t('video.unsupported')); return; }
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

  function stop() {
    if (!job) return;
    clearInterval(timer);
    if (el) el.hidden = true;
    const j = job; job = null;
    j.finish().finally(() => { if (!job) comp = g = null; });
  }

  /** Tekstwolkje (DOM) op het videobeeld: zelfde plek, maat, kleur en letter als op het scherm. */
  function drawBubble(bub, cr, sx, sy) {
    const r = bub.getBoundingClientRect();
    if (r.width < 2 || r.right < cr.left || r.left > cr.right || r.bottom < cr.top || r.top > cr.bottom) return;
    const cs = getComputedStyle(bub);
    const x = (r.left - cr.left) * sx, y = (r.top - cr.top) * sy, w = r.width * sx, h = r.height * sy;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4 * sy; g.shadowOffsetY = 1 * sy;
    g.fillStyle = cs.backgroundColor || '#fff';
    g.beginPath(); g.roundRect(x, y, w, h, 12 * sy); g.fill();
    g.restore();
    const fs = parseFloat(cs.fontSize) || 14, padX = parseFloat(cs.paddingLeft) || 8;
    g.fillStyle = cs.color || '#222'; g.font = `${cs.fontWeight} ${fs * sy}px ${cs.fontFamily}`; g.textBaseline = 'middle'; g.textAlign = 'center';
    // regels zoals op het scherm: woorden over de binnenbreedte verdelen
    const maxW = w - 2 * padX * sx, words = bub.textContent.split(/\s+/), lines = [];
    let line = '';
    for (const wd of words) { const t2 = line ? `${line} ${wd}` : wd; if (line && g.measureText(t2).width > maxW) { lines.push(line); line = wd; } else line = t2; }
    if (line) lines.push(line);
    const lh = (h / Math.max(1, lines.length)) * (lines.length > 1 ? 0.85 : 1), top = y + h / 2 - (lh * (lines.length - 1)) / 2;
    lines.forEach((ln, i) => g.fillText(ln, x + w / 2, top + i * lh));
  }

  /** Na elk getekend frame (main.js): het beeld en de tekstwolkjes naar het opnamedoek, dan naar de encoder. */
  function afterDraw() {
    if (!job || !g) return;
    // vaste opnamemaat (een maatwissel halverwege breekt de codering); dynamische resolutie wordt geschaald
    g.drawImage(canvas, 0, 0, comp.width, comp.height);
    const els = document.querySelectorAll('[data-video="1"]');
    if (els.length) {
      const cr = canvas.getBoundingClientRect(), sx = comp.width / Math.max(1, cr.width), sy = comp.height / Math.max(1, cr.height);
      for (const b of els) if (b.style.display !== 'none' && b.textContent) drawBubble(b, cr, sx, sy);
    }
    job.frame(comp, performance.now());
  }

  return {
    afterDraw,
    get recording() { return !!job; },
    get kind() { return job?.kind ?? null; },
    /** dev/test: het opnamedoek (beeld + tekstwolkjes) als data-URL. */
    snapshot: () => comp?.toDataURL('image/jpeg', 0.8) ?? null,
    supported,
    toggle() { if (job) stop(); else start(); },
    stop,
  };
}
