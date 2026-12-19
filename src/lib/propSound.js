// Propellergeluid van het reclamevliegtuig: gesynthetiseerd (WebAudio), hangt aan de bestaande audiocontext (`audio.context()`
// = {ctx, master}); geen tweede context. Eén aanroep per frame: `update({active, distance, rate, level})`.
// Keten: 2 zaagtanden (motor, licht ontstemd) + driehoek een octaaf lager -> laagdoorlaat (dichter bij = helderder) -> AM van de
// bladen (±38 Hz) -> gain (afstand) -> master. Toonhoogte = basis × dopplerfactor. Zacht: topgain ~0,07.
import { propGain } from './vliegtuig.js';

export function createPropSound(audio) {
  let g = null, wasActive = false;

  function build() {
    const a = audio.context();
    if (!a || a.ctx.state !== 'running') return null;
    const { ctx, master } = a;
    const out = ctx.createGain(); out.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.7;
    const am = ctx.createGain(); am.gain.value = 0.8;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 38;
    const lfoDepth = ctx.createGain(); lfoDepth.gain.value = 0.2;
    lfo.connect(lfoDepth); lfoDepth.connect(am.gain);
    const oscs = [['sawtooth', 1], ['sawtooth', 1.012], ['triangle', 0.5]].map(([type, m]) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = 88 * m;
      const og = ctx.createGain(); og.gain.value = type === 'triangle' ? 0.6 : 0.4;
      o.connect(og); og.connect(lp); o.start(); return { o, og, m };
    });
    lfo.start();
    lp.connect(am); am.connect(out); out.connect(master);
    return { ctx, out, lp, oscs, lfo, nodes: [am, lfoDepth] };
  }

  function stop() {
    if (!g) return;
    const { ctx, out } = g, t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.1);
    const dead = g; g = null;
    setTimeout(() => {
      try { dead.oscs.forEach(({ o, og }) => { o.stop(); o.disconnect(); og.disconnect(); }); dead.lfo.stop(); dead.lfo.disconnect(); dead.lp.disconnect(); dead.out.disconnect(); dead.nodes.forEach((n) => n.disconnect()); } catch { /* al weg */ }
    }, 600);
  }

  return {
    update({ active, distance = 1e4, rate = 1, level = 1 }) {
      if (!active || !(propGain(distance, level) > 0.002)) { if (wasActive || g) stop(); wasActive = false; return; }
      wasActive = true;
      if (!g) g = build();
      if (!g) return;
      const { ctx, out, lp, oscs } = g, t = ctx.currentTime;
      out.gain.setTargetAtTime(propGain(distance, level), t, 0.15);
      lp.frequency.setTargetAtTime(350 + 1600 / (1 + distance / 120), t, 0.2);
      for (const { o, m } of oscs) o.frequency.setTargetAtTime(88 * m * rate, t, 0.1);
    },
    stop,
  };
}
