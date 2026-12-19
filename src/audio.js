// Fully synthesized WebAudio. Graph:
// engine: saw + square(f/2) -> lowpass 800 -> engineGain(+tremolo LFO 25 Hz) -> master
// skid: looped white noise -> bandpass 1200 -> skidGain -> master
// ambience: brown noise -> lowpass 400 -> gain 0.03 -> master; bike bells + gulls as one-shots
// crash / carillon: one-shots created on demand -> master
// master gain (mute 0/1) -> destination
import { TerraceSound } from './terraceSound.js';
import { engineFrequency, engineGain, skidGain, collisionGain, carillonGain, noteFrequency, MELODY, hourStrikes, shouldCrash, CARILLON_RADIUS } from './lib/audioMath.js';

const TC = 0.05; // setTargetAtTime time constant

export function createAudio(opts = {}) {
  const tower = opts.tower || null; // {x, z}
  const autoCarillon = opts.carillon !== false; // false: het carillon speelt via src/dieren.js (kwartier/uur op speltijd)
  let ctx = null, master, muted = false;
  let saw, sq, engGain, skidG, skidFilter;
  let noiseBuf;
  let lastCrash = -1, nextBell = 0, nextGull = 0, nextCarillon = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function noiseBuffer(seconds, brown) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }
  function loopNoise(buf) {
    const s = ctx.createBufferSource();
    s.buffer = buf; s.loop = true; s.start();
    return s;
  }

  function start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    ctx.resume();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    noiseBuf = noiseBuffer(2, false);

    // engine
    saw = ctx.createOscillator(); saw.type = 'sawtooth'; saw.frequency.value = 55;
    sq = ctx.createOscillator(); sq.type = 'square'; sq.frequency.value = 27.5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 800;
    const mix = ctx.createGain(); mix.gain.value = 1;
    engGain = ctx.createGain(); engGain.gain.value = 0.06;
    const trem = ctx.createGain(); trem.gain.value = 1;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 25;
    const lfoDepth = ctx.createGain(); lfoDepth.gain.value = 0.08;
    lfo.connect(lfoDepth); lfoDepth.connect(trem.gain);
    saw.connect(lp); sq.connect(lp);
    lp.connect(mix); mix.connect(engGain); engGain.connect(trem); trem.connect(master);
    saw.start(); sq.start(); lfo.start();

    // skid
    skidFilter = ctx.createBiquadFilter(); skidFilter.type = 'bandpass'; skidFilter.frequency.value = 1200;
    skidG = ctx.createGain(); skidG.gain.value = 0;
    loopNoise(noiseBuf).connect(skidFilter);
    skidFilter.connect(skidG); skidG.connect(master);

    // ambient bed
    const bedLp = ctx.createBiquadFilter(); bedLp.type = 'lowpass'; bedLp.frequency.value = 400;
    const bedG = ctx.createGain(); bedG.gain.value = 0.03;
    loopNoise(noiseBuffer(4, true)).connect(bedLp);
    bedLp.connect(bedG); bedG.connect(master);

    const t = ctx.currentTime;
    nextBell = t + rnd(6, 14);
    nextGull = t + rnd(20, 40);
    nextCarillon = t + 1;
  }

  function ping(freq, t0, dur, peak, dest) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function bikeBell(t0) {
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-1, 1); p.connect(master);
    ping(2400, t0, 0.08, 0.06, p);
    ping(3000, t0 + 0.09, 0.08, 0.06, p);
  }

  /** Fietsbel van de speler (X): twee heldere tikken, midden voor de speler; antwoordt met true als hij klonk. */
  function ring() {
    if (!ctx || ctx.state !== 'running') return false;
    const t0 = ctx.currentTime;
    for (const [f, dt] of [[2700, 0], [2705, 0.13]]) { ping(f, t0 + dt, 0.45, 0.16, master); ping(f * 2.76, t0 + dt, 0.18, 0.05, master); }
    return true;
  }

  function gull(t0) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(1800, t0);
    o.frequency.exponentialRampToValueAtTime(1200, t0 + 0.5);
    const v = ctx.createOscillator(); v.frequency.value = 12;
    const vd = ctx.createGain(); vd.gain.value = 60;
    v.connect(vd); vd.connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-1, 1);
    o.connect(g); g.connect(p); p.connect(master);
    o.onended = () => { v.disconnect(); vd.disconnect(); o.disconnect(); g.disconnect(); p.disconnect(); };
    o.start(t0); v.start(t0); o.stop(t0 + 0.55); v.stop(t0 + 0.55);
  }

  /** Korte 'hé!'-roep (aangereden voetganger/fietser): zaagtand door twee formanten, toon even omhoog en weer omlaag. */
  let lastHey = -1;
  function hey() {
    if (!ctx || ctx.state !== 'running') return;
    const t0 = ctx.currentTime;
    if (t0 - lastHey < 0.6) return;
    lastHey = t0;
    const f0 = rnd(190, 300), o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.linearRampToValueAtTime(f0 * 1.35, t0 + 0.08);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t0 + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.09, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.5, 0.5);
    const fs = [[700, 6], [1200, 8]].map(([fr, qv]) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = qv; o.connect(b); b.connect(g); return b; }); // 'é'
    g.connect(p); p.connect(master);
    o.onended = () => { o.disconnect(); for (const b of fs) b.disconnect(); g.disconnect(); p.disconnect(); };
    o.start(t0); o.stop(t0 + 0.32);
  }

  function crash(impact) {
    const t0 = ctx.currentTime, gain = collisionGain(impact);
    if (!shouldCrash(impact, t0, lastCrash)) return;
    lastCrash = t0;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    s.connect(lp); lp.connect(g); g.connect(master);
    s.start(t0, Math.random() * 1.5, 0.12);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(80, t0);
    o.frequency.exponentialRampToValueAtTime(30, t0 + 0.15);
    const og = ctx.createGain();
    og.gain.setValueAtTime(gain, t0);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
    o.connect(og); og.connect(master);
    o.start(t0); o.stop(t0 + 0.2);
  }

  // bell tone: sine + inharmonic partials x2.76, x5.4, exponential decay
  function bellNote(freq, t0, peak, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    g.connect(master);
    [[1, 1], [2.76, 0.4], [5.4, 0.2]].forEach(([m, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m;
      const pg = ctx.createGain(); pg.gain.value = a;
      o.connect(pg); pg.connect(g);
      o.start(t0); o.stop(t0 + decay + 0.05);
    });
  }

  function carillon(gain) {
    const t0 = ctx.currentTime + 0.05;
    const peak = gain * 0.5;
    MELODY.forEach((m, i) => bellNote(noteFrequency(m), t0 + i * 0.45, peak, 2));
    const strikes = hourStrikes(new Date());
    const t1 = t0 + MELODY.length * 0.45 + 1;
    for (let i = 0; i < strikes; i++) bellNote(220, t1 + i * 2, gain, 2.5);
  }

  // Sirene: driehoek 700 Hz ± 100 via een blok-LFO van 1 Hz = afwisselend 600 en 800 Hz. level 0..1 (0 = uit).
  let sirenOsc = null, sirenLfo = null, sirenGain = null, sirenOffAt = 0;
  function siren(level) {
    if (!ctx) return;
    if (!sirenOsc) {
      if (!(level > 0)) return;
      sirenOsc = ctx.createOscillator(); sirenOsc.type = 'triangle'; sirenOsc.frequency.value = 700;
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 1;
      const depth = ctx.createGain(); depth.gain.value = 100;
      lfo.connect(depth); depth.connect(sirenOsc.frequency);
      sirenGain = ctx.createGain(); sirenGain.gain.value = 0;
      sirenOsc.connect(sirenGain); sirenGain.connect(master);
      sirenOsc.start(); lfo.start(); sirenLfo = lfo;
    }
    sirenGain.gain.setTargetAtTime(level > 0 ? 0.07 * Math.min(1, level) : 0, ctx.currentTime, 0.1);
    // > 2 s stil: oscillators stoppen; bij een nieuwe achtervolging opnieuw aanmaken
    if (level > 0) sirenOffAt = 0;
    else if (!sirenOffAt) sirenOffAt = ctx.currentTime;
    else if (ctx.currentTime - sirenOffAt > 2) {
      sirenOsc.stop(); sirenLfo.stop(); sirenGain.disconnect();
      sirenOsc = sirenLfo = sirenGain = null; sirenOffAt = 0;
    }
  }

  function update(car, events) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const ev = events || {};
    const throttle = ev.throttle || 0;
    const f = engineFrequency(car.speed);
    saw.frequency.setTargetAtTime(f, t, TC);
    sq.frequency.setTargetAtTime(f / 2, t, TC);
    engGain.gain.setTargetAtTime(ev.engine === false ? 0 : engineGain(throttle), t, TC); // motor uit als je niet in een auto zit
    skidG.gain.setTargetAtTime(skidGain(car.lateral, !!ev.handbrake, car.speed), t, TC);
    if (ev.collision) crash(ev.impact || 0);
    siren(ev.siren || 0);
    if (t >= nextBell) { bikeBell(t); nextBell = t + rnd(6, 14); }
    if (t >= nextGull) { gull(t); nextGull = t + rnd(20, 40); }
    if (tower && autoCarillon && t >= nextCarillon) {
      const d = Math.hypot(car.x - tower.x, car.z - tower.z);
      if (d < CARILLON_RADIUS) { carillon(carillonGain(d)); nextCarillon = t + 45; }
      else nextCarillon = t + 1;
    }
  }

  // Hoefslag (paard, src/horse.js): kort bandpass-ruisklikje + houtige tik; gain al afstandsgedempt (lib/horse.js).
  function hoof(gain) {
    if (!ctx || ctx.state !== 'running' || !(gain > 0.002)) return;
    const t0 = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(1500, 2300); bp.Q.value = 2.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    s.connect(bp); bp.connect(g); g.connect(master);
    s.start(t0, Math.random() * 1.5, 0.08);
    ping(rnd(380, 470), t0, 0.06, gain * 0.5, master);
  }

  // Hondenblaf: één of twee korte 'wof's: zaagtand door een glijdend bandpass (formant) met snelle aanval en val + ruisaanzet.
  function bark(gain, pan = 0, pitch = 450) {
    if (!ctx || ctx.state !== 'running' || !(gain > 0.005)) return;
    const t0 = ctx.currentTime, p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(master);
    const n = Math.random() < 0.4 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const ts = t0 + i * 0.22, f0 = pitch * rnd(0.95, 1.1);
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, ts); o.frequency.exponentialRampToValueAtTime(f0 * 0.62, ts + 0.14);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
      bp.frequency.setValueAtTime(f0 * 2.2, ts); bp.frequency.exponentialRampToValueAtTime(f0 * 1.3, ts + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ts);
      g.gain.linearRampToValueAtTime(gain * 0.22, ts + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.15);
      o.connect(bp); bp.connect(g); g.connect(p);
      o.start(ts); o.stop(ts + 0.18);
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const nb = ctx.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = 1800; nb.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gain * 0.12, ts); ng.gain.exponentialRampToValueAtTime(0.0001, ts + 0.04);
      s.connect(nb); nb.connect(ng); ng.connect(p); s.start(ts, Math.random() * 1.5, 0.05);
    }
  }

  // Terrasgeroezemoes (leuven.site terraceSound): ear {x,y,z}, forward {x,z} kijkrichting, diners = [{x,y,z}], wall(x1,z1,x2,z2).
  let terraceSound = null;
  function terrace(ear, forward, diners, hour, wall, enabled = true) {
    if (!ctx || ctx.state !== 'running') return;
    const L = ctx.listener;
    if (L.positionX) {
      L.positionX.value = ear.x; L.positionY.value = ear.y; L.positionZ.value = ear.z;
      L.forwardX.value = forward.x; L.forwardY.value = 0; L.forwardZ.value = forward.z;
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    }
    (terraceSound ??= new TerraceSound()).update(ctx, master, ear, diners, hour, wall, enabled);
  }

  function toggleMute() {
    muted = !muted;
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
    return muted;
  }

  /** WebAudio-context en master-gain (null zolang het geluid niet gestart is); voor src/dierenSound.js. */
  const context = () => (ctx ? { ctx, master } : null);

  return { start, update, siren, hoof, bark, terrace, hey, ring, toggleMute, context, getState: () => (ctx ? ctx.state : 'off') };
}
