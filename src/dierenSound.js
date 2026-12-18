// Geluid bij de dieren-/carillonlaag (src/dieren.js): het carillon van de Martinitoren en het orgel van de Martinikerk.
// De klokken gebruiken dezelfde klokklank als src/audio.js (grondtoon + onharmonische boventonen); het orgel is
// `pipeOrgan` uit leuven.site (src/lib/organSound.js).
import { pitch } from './lib/carillon.js';
import { pipeOrgan } from './lib/organSound.js';
import { prelude } from './lib/organ.js';

function bellNote(ctx, dest, freq, t0, peak, decay) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  g.connect(dest);
  [[1, 1], [2.76, 0.4], [5.4, 0.2]].forEach(([m, a]) => { // zelfde partialen als de bestaande klok in audio.js
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m;
    const pg = ctx.createGain(); pg.gain.value = a;
    o.connect(pg); pg.connect(g);
    o.start(t0); o.stop(t0 + decay + 0.05);
    o.onended = () => { o.disconnect(); pg.disconnect(); };
  });
  setTimeout(() => g.disconnect(), (t0 - ctx.currentTime + decay + 0.3) * 1000);
}

/**
 * @param {{context: () => ({ctx: AudioContext, master: GainNode}|null)}} audio
 */
export function createDierenSound(audio) {
  let organ = null, organOut = null, timers = new Set(), organEnd = 0;

  /** Carillon: `notes` = indexen in `bells` (lib/carillon.js), daarna `strikes` uurslagen van de grote klok. */
  function chime({ notes, strikes }, gain) {
    const a = audio.context(); if (!a || a.ctx.state !== 'running' || !(gain > 0.002)) return 0;
    const { ctx, master } = a, t0 = ctx.currentTime + 0.05;
    notes.forEach((n, i) => bellNote(ctx, master, pitch(n) * 2, t0 + i * 0.62, gain * 0.5, 2.4));
    const t1 = t0 + notes.length * 0.62 + 1.2;
    for (let i = 0; i < strikes; i++) bellNote(ctx, master, 130.81, t1 + i * 2, gain, 3);
    return notes.length * 0.62 + 1.2 + strikes * 2;
  }

  /** Orgel van de Martinikerk: speelt het voorspel; `gain()` wordt tijdens het spelen afstandsafhankelijk bijgesteld. */
  function playOrgan() {
    const a = audio.context(); if (!a || a.ctx.state !== 'running') return false;
    const { ctx, master } = a;
    if (!organ) { organOut = ctx.createGain(); organOut.gain.value = 0; organOut.connect(master); organ = pipeOrgan(ctx, organOut); }
    stopOrgan(true);
    const held = new Map();
    let end = 0;
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    prelude.forEach(({ at, duration, note, stops }, i) => {
      later(() => held.set(i, organ(note, stops)), at);
      later(() => { held.get(i)?.(); held.delete(i); }, at + duration);
      end = Math.max(end, at + duration);
    });
    later(() => { organEnd = 0; }, end + 300);
    organEnd = performance.now() + end + 300;
    organ.held = held;
    return true;
  }
  function stopOrgan(silent) {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    if (organ?.held) { for (const r of organ.held.values()) r(); organ.held.clear(); }
    organEnd = 0;
    if (!silent && organOut) organOut.gain.value = 0;
  }
  return {
    chime, playOrgan, stopOrgan,
    organPlaying: () => organEnd > performance.now(),
    setOrganGain(g) { if (organOut) organOut.gain.setTargetAtTime(g, organOut.context.currentTime, 0.15); },
  };
}
