// Warenmarkt (Vismarkt/Grote Markt, src/marketLife.js): geroezemoes en zacht marktgeroep, alleen tijdens marktijd
// (= als de marktfiguren zichtbaar zijn) en afstandsgedempt. Geroezemoes = de terrasopname (public/audio/Terras.mp3, CC0,
// xkeril via freesound; ook gebruikt door src/terraceSound.js) in overlappende stukken door een iets dichter filter;
// marktgeroep = formantsynthese (zaagtand + ruis door drie bandfilters per klinker), vanaf de dichtstbijzijnde koopman.
// Gaat naar het Omgeving-kanaal van src/geluid.js. Pure delen: lib/marketSound.js.
import { marketMix, callPlan, callInterval } from './lib/marketSound.js';

export class MarketSound {
  constructor(url = './audio/Terras.mp3') {
    this.url = url;
    this.recording = undefined;
    this.loadAt = 0; this.sampleAt = 0; this.nextVoice = 0; this.nextCall = 0; this.lastOffset = -1;
    this.bus = undefined;
  }
  async load(ctx) {
    this.loadAt = Infinity;
    try {
      const r = await fetch(this.url);
      if (!r.ok) throw Error('opname ontbreekt');
      this.recording = await ctx.decodeAudioData(await r.arrayBuffer());
    } catch { this.loadAt = ctx.currentTime + 30; }
  }
  makeBus(ctx, output, at) {
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1900; filter.Q.value = 0.5;
    const level = ctx.createGain(); level.gain.value = 0;
    const pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.refDistance = 8; pan.rolloffFactor = 0.7;
    pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z;
    filter.connect(level).connect(pan).connect(output);
    return { filter, level, pan };
  }
  /** ear {x,y,z}, actors = marktfiguren ({x,z,id,hidden}); enabled = false dempt (pauze, binnen, ?geluid=0). */
  update(ctx, output, ear, actors, enabled = true) {
    const t = ctx.currentTime;
    if (t < this.sampleAt) return;
    this.sampleAt = t + 0.25;
    const mix = enabled && actors?.length ? marketMix(ear, actors) : null;
    if (!mix) { this.bus?.level.gain.setTargetAtTime(0, t, 0.4); this.nextCall = 0; return; }
    if (t >= this.loadAt) void this.load(ctx);
    const at = { x: mix.x, y: ear.y, z: mix.z };
    const bus = (this.bus ??= this.makeBus(ctx, output, at));
    bus.pan.positionX.setTargetAtTime(at.x, t, 0.5); bus.pan.positionY.setTargetAtTime(at.y, t, 0.5); bus.pan.positionZ.setTargetAtTime(at.z, t, 0.5);
    bus.level.gain.setTargetAtTime(0.4 * mix.level, t, 0.5);
    if (this.recording && t >= this.nextVoice) {
      const src = ctx.createBufferSource(), env = ctx.createGain(), dur = 7 + Math.random() * 5;
      src.buffer = this.recording;
      const offset = (this.lastOffset + 9 + Math.random() * 7) % Math.max(1, this.recording.duration - 13);
      this.lastOffset = offset;
      src.playbackRate.value = 0.93 + Math.random() * 0.06; // iets lager dan op het terras: ander publiek, open plein
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + 1.2);
      env.gain.setValueAtTime(1, t + dur - 1.3); env.gain.linearRampToValueAtTime(0, t + dur);
      src.connect(env).connect(bus.filter);
      src.onended = () => { src.disconnect(); env.disconnect(); };
      src.start(t, offset); src.stop(t + dur);
      this.nextVoice = t + dur - 1.5;
    }
    if (!mix.vendor) { this.nextCall = 0; return; }
    if (!this.nextCall) this.nextCall = t + 1 + Math.random() * 3;
    else if (t >= this.nextCall) {
      this.nextCall = t + callInterval(mix.level);
      this.call(ctx, output, mix.vendor, ear.y);
    }
  }
  /** Eén roep vanaf de koopman (x,z), stem op ~1,6 m. */
  call(ctx, output, who, y, t0 = ctx.currentTime + 0.02) {
    const plan = callPlan();
    const end = t0 + plan.duration + 0.15;
    const pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.refDistance = 4; pan.rolloffFactor = 1.1;
    pan.positionX.value = who.x; pan.positionY.value = y; pan.positionZ.value = who.z;
    const out = ctx.createGain(); out.gain.value = 0.2;
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 3200; // buiten, over de kramen heen
    out.connect(air).connect(pan).connect(output);
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    const vib = ctx.createOscillator(); vib.frequency.value = 5.5; const vd = ctx.createGain(); vd.gain.value = 12; // cent
    vib.connect(vd).connect(osc.detune);
    const env = ctx.createGain(); env.gain.value = 0;
    osc.connect(env);
    const formants = [0, 1, 2].map((k) => {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = [7, 10, 12][k];
      const g = ctx.createGain(); g.gain.value = [1, 0.6, 0.3][k];
      env.connect(f).connect(g).connect(out);
      return f;
    });
    for (const s of plan.syl) {
      const a = t0 + s.t, b = a + s.d;
      osc.frequency.setValueAtTime(s.f0, a); osc.frequency.linearRampToValueAtTime(s.f1, b);
      formants.forEach((f, k) => f.frequency.setTargetAtTime(s.v[k], a, 0.015));
      env.gain.setValueAtTime(0.0001, a);
      env.gain.linearRampToValueAtTime(1, a + 0.035);
      env.gain.setValueAtTime(0.85, b - 0.05);
      env.gain.linearRampToValueAtTime(0.0001, b);
    }
    osc.start(t0); vib.start(t0); osc.stop(end); vib.stop(end);
    osc.onended = () => { for (const n of [osc, vib, vd, env, ...formants, out, air, pan]) n.disconnect(); };
  }
  dispose() { this.bus?.level.disconnect(); this.bus = undefined; }
}
