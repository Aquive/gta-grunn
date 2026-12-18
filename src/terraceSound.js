// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/terraceSound.ts, aangepast voor GTA Grunn
// Terrasgeroezemoes: opname (Terras.mp3, CC0, xkeril via freesound) in korte stukken door een lowpass die dichtgaat achter
// gebouwen, plus synthetisch glas- en bestekgeklink. Geen DOM: krijgt een AudioContext en de master-gain.
import { tableMix } from './lib/terraceMix.js';

/** Korte onharmonische modi van een glasrand of een vork op een bord. */
export function tableware(ctx, glass) {
  const rate = 22050;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * (glass ? 0.83 : 0.44)), rate);
  const samples = buffer.getChannelData(0);
  const modes = glass
    ? [[1180, 1, 0.14], [1186, 0.61, 0.12], [2883, 0.44, 0.066], [5190, 0.27, 0.03]]
    : [[1647, 0.66, 0.035], [2491, 0.8, 0.048], [3861, 0.43, 0.031], [5710, 0.36, 0.027]];
  for (const [delay, gain] of glass ? [[0, 1]] : [[0, 0.85], [0.092, 0.47], [0.23, 0.21]]) {
    const first = Math.floor(delay * rate);
    for (let i = first; i < samples.length; i++) {
      const t = (i - first) / rate;
      let v = (Math.random() - 0.5) * Math.exp(-t * 630);
      for (const [hz, amp, decay] of modes) v += amp * Math.cos(2 * Math.PI * hz * t) * Math.exp(-t / decay);
      samples[i] += 0.16 * gain * v * Math.min(1, t * 1100);
    }
  }
  return buffer;
}

function crowd(ctx, output, seat) {
  const filter = ctx.createBiquadFilter(), level = ctx.createGain();
  level.gain.value = 0;
  filter.connect(level);
  // Twee posities horen hetzelfde fragment; complementaire fades houden de som op 1 als tafels wisselen.
  function position(weight) {
    const pan = ctx.createPanner(), gain = ctx.createGain();
    pan.setPosition(seat.x, seat.y + 1.23, seat.z);
    pan.refDistance = 5; pan.rolloffFactor = 0.88; pan.panningModel = 'equalpower';
    gain.gain.value = weight;
    level.connect(gain).connect(pan).connect(output);
    return { pan, weight: gain.gain };
  }
  let active = position(1), spare = position(0), ready = 0;
  return {
    filter, level,
    move(to, t) {
      if (t < ready || (to.x === seat.x && to.z === seat.z)) return;
      spare.pan.setPosition(to.x, to.y + 1.23, to.z);
      ready = t + 0.46;
      active.weight.setValueAtTime(1, t).linearRampToValueAtTime(0, ready);
      spare.weight.setValueAtTime(0, t).linearRampToValueAtTime(1, ready);
      [active, spare] = [spare, active];
      seat = to;
    },
    disconnect() { active.pan.disconnect(); spare.pan.disconnect(); level.disconnect(); filter.disconnect(); },
  };
}

export class TerraceSound {
  constructor(url = './audio/Terras.mp3') {
    this.url = url;
    this.request = new AbortController();
    this.recording = undefined;
    this.dishes = new Map();
    this.loadAt = 0; this.sampleAt = 0; this.nextVoice = 0; this.nextDish = 0;
    this.voices = undefined; this.lastOffset = -1;
  }
  async load(ctx) {
    this.loadAt = Infinity;
    try {
      const response = await fetch(this.url, { signal: this.request.signal });
      if (!response.ok) throw Error('Missing terrace recording');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (!this.request.signal.aborted) this.recording = buffer;
    } catch {
      this.loadAt = ctx.currentTime + 30; // klinkgeluid blijft werken; opname later opnieuw proberen
    }
  }
  /** ear {x,y,z}, diners = iterable van {x,y,z}, wall(x1,z1,x2,z2) = true als een gebouw ertussen staat. */
  update(ctx, output, ear, diners, hour, wall, enabled) {
    const t = ctx.currentTime;
    if (t < this.sampleAt) return;
    this.sampleAt = t + 0.24;
    const mix = enabled ? tableMix(ear, diners, hour, wall) : undefined;
    if (!mix) {
      this.voices?.level.gain.setTargetAtTime(0, t, 0.21);
      this.nextDish = 0;
      return;
    }
    const { seat, level, muffled, clink } = mix;
    if (level > 0 && t >= this.loadAt) void this.load(ctx);
    const bus = (this.voices ??= crowd(ctx, output, seat));
    bus.move(seat, t);
    bus.filter.frequency.setTargetAtTime(muffled ? 470 : 2450, t, 0.17);
    bus.level.gain.setTargetAtTime(0.47 * level, t, 0.36);

    if (this.recording && level > 0 && t >= this.nextVoice) {
      const src = ctx.createBufferSource(), envelope = ctx.createGain();
      src.buffer = this.recording;
      const duration = 6 + Math.random() * 5;
      const offset = (this.lastOffset + 8 + Math.random() * 6) % (src.buffer.duration - 12);
      this.lastOffset = offset;
      src.playbackRate.value = 0.965 + Math.random() * 0.065;
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(1, t + 1.1);
      envelope.gain.setValueAtTime(1, t + duration - 1.2);
      envelope.gain.linearRampToValueAtTime(0, t + duration);
      src.connect(envelope).connect(bus.filter);
      src.onended = () => { src.disconnect(); envelope.disconnect(); };
      src.start(t, offset);
      src.stop(t + duration);
      this.nextVoice = t + duration - 1.44; // 1,2 s staart + één meetinterval voor de volgende fade-in
    }

    if (!clink) this.nextDish = 0;
    else if (!this.nextDish) this.nextDish = t + 1.7 + Math.random() * 2;
    else if (t >= this.nextDish) {
      this.nextDish = t + (4 + Math.random() * 6) / (0.56 + 0.44 * clink);
      const glass = Math.random() < 0.54;
      if (!this.dishes.has(glass)) this.dishes.set(glass, tableware(ctx, glass));
      const src = ctx.createBufferSource(), env = ctx.createGain(), pan = ctx.createPanner();
      src.buffer = this.dishes.get(glass);
      src.playbackRate.value = 0.83 + 0.36 * Math.random();
      pan.panningModel = 'equalpower'; pan.refDistance = 2.7;
      pan.setPosition(seat.x, seat.y + 0.83, seat.z);
      env.gain.value = clink * (0.085 + Math.random() * 0.075);
      src.connect(env).connect(pan).connect(output);
      src.onended = () => { src.disconnect(); env.disconnect(); pan.disconnect(); };
      src.start();
    }
  }
  dispose() {
    this.request.abort();
    this.voices?.disconnect();
    this.voices = undefined; this.recording = undefined;
    this.dishes.clear();
  }
}
