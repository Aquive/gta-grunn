// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/dijleSound.ts, aangepast voor GTA Grunn
// Aangepast: de ene vaste stroom (Dijle) is een bewegende bron op het dichtstbijzijnde water (grachten, Diepenring, Reitdiep);
// `waterLevel` is het volumeverloop van `currentLevel`, `nearestWater` zoekt het water rond de luisteraar via een testfunctie.
import { MathUtils } from 'three';

export const reach = 12; // Groningse grachten staan stil: alleen vlak bij de kade een zacht gekabbel (leuven: stromende Dijle, 22 m)
/** Volume (0..~0.12) op afstand d tot het water: vol tot 2 m, dan afnemend tot `reach`. */
export function waterLevel(d) {
  return 0.12 * (1 - MathUtils.smoothstep(d, 2, reach)) / Math.max(1, d / 4);
}

/** Dichtstbijzijnd water rond (x,z): `wet(x,z)` per ring (3, 6, 10, 16, 22 m) in 12 richtingen. null = geen water binnen bereik. */
export function nearestWater(x, z, wet) {
  if (wet(x, z)) return { x, z, d: 0 };
  for (const r of [3, 6, 10, 16, 22]) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (wet(px, pz)) return { x: px, z: pz, d: r };
    }
  }
  return null;
}

// An original mono loop. Two time scales of filtered noise give a broad
// rush. Small rising tones break at the surface and die away quickly.
export function currentBuffer(ctx) {
  const rate = 16000, size = rate * 7;
  const buffer = ctx.createBuffer(1, size, rate);
  const data = buffer.getChannelData(0);
  let fast = 0, slow = 0;
  for (let i = 0; i < size; i++) {
    fast += 0.4 * (Math.random() * 2 - 1 - fast);
    slow += 0.08 * (fast - slow);
    data[i] = (fast - slow) * (0.29 + 0.045 * Math.sin(i * 6 * Math.PI / size));
  }
  for (let i = 0; i < 175; i++) {
    const start = Math.floor(Math.random() * size);
    const pitch = 340 + Math.random() ** 2 * 1650;
    const level = 0.018 + Math.random() * 0.06;
    for (let j = 0; j < rate / 10; j++) {
      const t = j / rate;
      const envelope = level * Math.min(1, t * 560) * Math.exp(-t * 54);
      data[(start + j) % size] += envelope * Math.sin(2 * Math.PI * pitch * t * (1 + t * 1.24));
    }
  }
  return buffer;
}

export class WaterSound {
  stream = undefined;
  silentSince = undefined;
  lastLevel = 0;
  /** target: {x, y, z, d} of null; audible=false dempt. */
  update(ctx, output, target, audible) {
    const level = audible && target ? waterLevel(target.d) : 0;
    if (!this.stream) {
      if (!level) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createPanner();
      source.buffer = currentBuffer(ctx);
      source.loop = true;
      gain.gain.value = 0;
      pan.panningModel = 'equalpower';
      pan.rolloffFactor = 0; // waterLevel handles the distance to the water.
      source.connect(gain).connect(pan).connect(output);
      source.start();
      this.stream = { source, gain, pan };
    }
    if (target) this.stream.pan.setPosition(target.x, target.y, target.z);
    if (level !== this.lastLevel) {
      this.lastLevel = level;
      this.stream.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.12);
    }
    // Let a quick turn back across the edge reuse the fading source.
    if (level) this.silentSince = undefined;
    else if (this.silentSince === undefined) this.silentSince = ctx.currentTime;
    else if (ctx.currentTime - this.silentSince > 1) this.dispose();
  }
  dispose() {
    if (!this.stream) return;
    const { source, gain, pan } = this.stream;
    source.stop();
    source.disconnect();
    gain.disconnect();
    pan.disconnect();
    this.stream = undefined;
    this.silentSince = undefined;
    this.lastLevel = 0;
  }
}
