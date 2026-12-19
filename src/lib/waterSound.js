// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/dijleSound.ts, aangepast voor GTA Grunn
// Aangepast: de ene vaste stroom (Dijle) is een bewegende bron op het dichtstbijzijnde water (grachten, Diepenring, Reitdiep);
// de klank is geen stromende rivier meer maar zacht gekabbel van stilstaand water tegen de kade (currentBuffer);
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

// Stil grachtwater tegen de kade (i.p.v. de stromende Dijle van leuven.site): een heel zachte lage ondertoon en om de
// 0,8–2,6 s een golfje dat tegen de kademuur klotst (ruis door een meelopend lowpass: aanzwellen, breken, wegzuigen),
// hier en daar een hol 'klokje' (lucht in een voeg) of druppel. Eén lus van 9 s; gebeurtenissen lopen over de naad door.
export function currentBuffer(ctx, rnd = Math.random) {
  const rate = 16000, size = rate * 9;
  const buffer = ctx.createBuffer(1, size, rate);
  const data = buffer.getChannelData(0);
  // ondertoon: ruis door twee lowpass-trappen (~180 Hz), zacht
  let a = 0, b = 0;
  for (let i = 0; i < size; i++) {
    a += 0.07 * (rnd() * 2 - 1 - a);
    b += 0.07 * (a - b);
    data[i] = b * 0.9;
  }
  const tau = 2 * Math.PI;
  // golfjes tegen de kade
  for (let t = rnd() * 0.5; t < 9; t += 0.8 + rnd() * 1.8) {
    const start = Math.floor(t * rate), len = Math.floor((0.55 + rnd() * 0.5) * rate);
    const peak = 0.05 + rnd() * 0.07, bright = 380 + rnd() * 420;
    let f1 = 0, f2 = 0;
    for (let j = 0; j < len; j++) {
      const u = j / len; // 0..1
      const env = peak * Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 2 * (1 - u) ** 0.6;
      const cut = 120 + bright * Math.sin(Math.PI * Math.min(1, u * 1.3)); // zwelt aan en zakt weer
      const k = 1 - Math.exp((-tau * cut) / rate);
      f1 += k * (rnd() * 2 - 1 - f1);
      f2 += k * (f1 - f2);
      data[(start + j) % size] += f2 * env * 6;
    }
    // soms een hol klokje net na de klots
    if (rnd() < 0.45) {
      const s0 = start + Math.floor((0.12 + rnd() * 0.2) * rate), pitch = 190 + rnd() * 260, lv = 0.012 + rnd() * 0.02;
      for (let j = 0; j < rate * 0.09; j++) {
        const x = j / rate;
        data[(s0 + j) % size] += lv * Math.min(1, x * 400) * Math.exp(-x * 45) * Math.sin(tau * pitch * x * (1 + x * 2.2));
      }
    }
  }
  // een paar druppels/plipjes
  for (let n = 0; n < 6; n++) {
    const s0 = Math.floor(rnd() * size), pitch = 700 + rnd() * 700, lv = 0.006 + rnd() * 0.01;
    for (let j = 0; j < rate * 0.05; j++) {
      const x = j / rate;
      data[(s0 + j) % size] += lv * Math.min(1, x * 900) * Math.exp(-x * 90) * Math.sin(tau * pitch * x * (1 + x * 6));
    }
  }
  // geen onhoorbare sub-bas (< ~70 Hz): eenpolig hoogdoorlaatfilter, twee keer zodat de lusnaad ingeschommeld is
  const k = Math.exp((-tau * 70) / rate);
  let px = 0, py = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < size; i++) { const x = data[i]; py = k * (py + x - px); px = x; if (pass) data[i] = py; }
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
