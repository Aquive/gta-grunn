// WebAudio-graaf van de eigen auto: benzinemotortje (4 cilinders), rolgeluid van de banden en piepende banden.
// Werkt met elke BaseAudioContext (ook OfflineAudioContext, voor de analyse in scripts). Klankwaarden: lib/audioMath.js.
//
// motor: oscillator (periodieke golf op de krukas-frequentie; ontsteking = 2e harmonische, met zwakkere oneven
//        delen voor de ongelijkmatigheid van een viercilinder) -> voorversterking (drive) -> zachte verzadiger (tanh)
//        -> lowpass (cutoff: gas = helder, gas los = dof) -> body-piek 170 Hz -> motorgain
//        + ruis -> bandpass rond 2,5× de ontstekingsfrequentie -> amplitude gemoduleerd door de ontsteking (puf-puf)
//        -> ruisgain -> motorgain.  Stationair een trage schommeling van een paar cent.
// banden: ruis -> bandpass (asfalt) -> rolgain;  piepen: ruis -> smal bandpass ~1100 Hz met trilling -> piepgain.
import { engineTone, tyreTone } from './audioMath.js';

const TC = 0.04;

function noiseBuffer(ctx, seconds) {
  const n = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/** Amplitudes van de krukasharmonischen 1..N; de even (vooral 2 = ontsteking) domineren. */
export function enginePartials(count = 32) {
  const a = new Float32Array(count + 1);
  for (let k = 1; k <= count; k++) {
    const even = k % 2 === 0;
    a[k] = even ? 1 / Math.pow(k / 2, 0.55) : 0.35 / Math.pow(k, 0.7);
  }
  a[2] = 1; a[4] = 0.62; a[6] = 0.42; a[1] = 0.16; a[3] = 0.2;
  return a;
}

function saturator(ctx) {
  const ws = ctx.createWaveShaper(), n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); }
  ws.curve = c; ws.oversample = '2x';
  return ws;
}

/**
 * Bouwt de graaf naar `out`. set({rpm, load, on, speed, skid}, t) zet de doelen (setTargetAtTime vanaf t).
 * `noise` = optionele gedeelde ruisbuffer.
 */
export function createEngineSynth(ctx, out, noise = null) {
  const buf = noise || noiseBuffer(ctx, 2);
  const bus = ctx.createGain(); bus.gain.value = 0;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 45; hp.Q.value = 0.7;
  bus.connect(hp); hp.connect(out);

  // motor
  const partials = enginePartials();
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length), partials, { disableNormalization: false }));
  osc.frequency.value = 850 / 60;
  const drive = ctx.createGain(); drive.gain.value = 0.8;
  const shaper = saturator(ctx);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; lp.Q.value = 0.9;
  const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 170; body.Q.value = 0.9; body.gain.value = 3;
  const tone = ctx.createGain(); tone.gain.value = 0.55;
  osc.connect(drive); drive.connect(shaper); shaper.connect(lp); lp.connect(body); body.connect(tone); tone.connect(bus);
  // stationaire schommeling: twee trage LFO's op de detune (cent)
  const wob = [[0.83, 7], [2.3, 4]].map(([f, c]) => {
    const l = ctx.createOscillator(); l.frequency.value = f;
    const g = ctx.createGain(); g.gain.value = c;
    l.connect(g); g.connect(osc.detune); return { l, g };
  });
  // inlaat/uitlaat: ruis, gepulst op de ontsteking
  const nsrc = ctx.createBufferSource(); nsrc.buffer = buf; nsrc.loop = true;
  const nbp = ctx.createBiquadFilter(); nbp.type = 'bandpass'; nbp.frequency.value = 400; nbp.Q.value = 0.7;
  const am = ctx.createGain(); am.gain.value = 0.5;
  const pulse = ctx.createOscillator(); pulse.type = 'sine'; pulse.frequency.value = 850 / 30;
  const pulseDepth = ctx.createGain(); pulseDepth.gain.value = 0.45;
  pulse.connect(pulseDepth); pulseDepth.connect(am.gain);
  const ng = ctx.createGain(); ng.gain.value = 0.03;
  nsrc.connect(nbp); nbp.connect(am); am.connect(ng); ng.connect(bus);

  // banden: rollen
  const tsrc = ctx.createBufferSource(); tsrc.buffer = buf; tsrc.loop = true;
  const tbp = ctx.createBiquadFilter(); tbp.type = 'bandpass'; tbp.frequency.value = 300; tbp.Q.value = 0.6;
  const tlp = ctx.createBiquadFilter(); tlp.type = 'lowpass'; tlp.frequency.value = 1400;
  const tg = ctx.createGain(); tg.gain.value = 0;
  tsrc.connect(tbp); tbp.connect(tlp); tlp.connect(tg); tg.connect(out);
  // banden: piepen (smal, met een trilling van ±4 % op 7 Hz)
  const ssrc = ctx.createBufferSource(); ssrc.buffer = buf; ssrc.loop = true;
  const sbp = ctx.createBiquadFilter(); sbp.type = 'bandpass'; sbp.frequency.value = 1100; sbp.Q.value = 9;
  const sbp2 = ctx.createBiquadFilter(); sbp2.type = 'bandpass'; sbp2.frequency.value = 2250; sbp2.Q.value = 12;
  const sh = ctx.createGain(); sh.gain.value = 0.35;
  const trill = ctx.createOscillator(); trill.frequency.value = 7;
  const trillDepth = ctx.createGain(); trillDepth.gain.value = 45;
  trill.connect(trillDepth); trillDepth.connect(sbp.frequency); trillDepth.connect(sbp2.frequency);
  const sg = ctx.createGain(); sg.gain.value = 0;
  // smalle filters laten weinig energie door: ×6 opgehaald, het niveau komt uit skidGain
  const smk = ctx.createGain(); smk.gain.value = 6;
  ssrc.connect(sbp); ssrc.connect(sbp2); sbp2.connect(sh); sbp.connect(smk); sh.connect(smk); smk.connect(sg); sg.connect(out);

  const t0 = ctx.currentTime;
  osc.start(t0); pulse.start(t0); nsrc.start(t0, Math.random()); tsrc.start(t0, Math.random()); ssrc.start(t0, Math.random()); trill.start(t0);
  for (const w of wob) w.l.start(t0);

  return {
    /** p: {rpm, load, on (motor aan), speed (m/s, banden), skid (0..~0.2)}; t = tijdstip (standaard nu). */
    set(p, t = ctx.currentTime) {
      const e = engineTone(p.rpm, p.load);
      osc.frequency.setTargetAtTime(e.crank, t, 0.02);
      pulse.frequency.setTargetAtTime(e.fire, t, 0.02);
      nbp.frequency.setTargetAtTime(Math.min(4000, 2.5 * e.fire + 180), t, TC);
      drive.gain.setTargetAtTime(e.drive, t, TC);
      lp.frequency.setTargetAtTime(e.cutoff, t, TC);
      ng.gain.setTargetAtTime(e.noise, t, TC);
      bus.gain.setTargetAtTime(p.on ? e.gain : 0, t, p.on ? TC : 0.12);
      const ty = tyreTone(p.speed || 0);
      tbp.frequency.setTargetAtTime(ty.freq, t, 0.1);
      tg.gain.setTargetAtTime(p.on ? ty.gain : 0, t, 0.1);
      sg.gain.setTargetAtTime(p.on ? p.skid || 0 : 0, t, 0.05);
    },
  };
}
