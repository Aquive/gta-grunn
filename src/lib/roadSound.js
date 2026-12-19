// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/roadSound.ts, aangepast voor GTA Grunn
// Aangepast: types weg; Vehicle = 'car' | 'van' | 'bus' | 'bike' (onze verkeersagenten: car/bus/bike); bandenruis lager en minder scherp
// (roadTone pavement/cutoff) zodat hij bij het eigen motorgeluid (lib/engineSynth.js) past.
import { MathUtils } from 'three';
const { clamp, smoothstep } = MathUtils;



export function roadTone(kind, speed, range, covered) {
  const bus = kind === 'bus';
  const size = bus ? 1.36 : kind === 'van' ? 1.12 : 1;
  const travel = clamp(speed, 0, 14);
  const roll = smoothstep(travel, 0, 10);
  const clear = (1 - smoothstep(range, 16, 43)) * (covered ? 0.21 : 1);
  return {
    tyre: 0.125 * size * clear * roll,
    pavement: 320 + 52 * travel, // leuven 440 + 89 v (klinkers, sissend); Groningen-asfalt: lager bandenruis-midden (~950 Hz bij 45 km/u)
    motor: size * clear * (0.006 + 0.012 * smoothstep(travel, 0, 8)),
    revs: (bus ? 23 : kind === 'van' ? 27 : 31) + (bus ? 3.7 : 4.7) * travel,
    cutoff: covered ? 430 : 3400 - 2200 * smoothstep(range, 6, 40), // leuven 4600: minder gesis naast het nieuwe motorgeluid
  };
}

const hubDuration = 0.5;
export function cycleTone(speed, range, covered, coast) {
  const clear = (1 - smoothstep(range, 6, 18)) * (covered ? 0.16 : 1);
  return {
    tyre: 0.054 * clear * smoothstep(speed, 0, 5.5),
    pavement: 890 + 107 * Math.min(speed, 8),
    tick: coast ? 0.24 * clear * smoothstep(speed, 0.28, 2.4) : 0,
    rate: clamp((speed * hubDuration) / (2 * Math.PI * 0.343), 0.12, 2),
    cutoff: covered ? 550 : 5900 - 3400 * smoothstep(range, 4, 18),
  };
}

// Eighteen pawl strikes in one revolution. Use one pitched buffer per
// freewheel instead of scheduling a new source for each tooth.
export function freewheel(ctx) {
  const rate = 22050;
  const buffer = ctx.createBuffer(1, rate * hubDuration, rate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < 18; i++) {
    const first = Math.round((samples.length * i) / 18),
      weight = 0.7 + 0.3 * Math.random();
    for (let j = 0; j < 220; j++) {
      const t = j / rate;
      const impact =
        0.26 * (Math.random() - 0.5) +
        0.19 * Math.sin(2 * Math.PI * 2935 * t) +
        0.12 * Math.sin(2 * Math.PI * 4682 * t);
      samples[first + j] = impact * weight * Math.exp(-t * 690);
    }
  }
  return buffer;
}

// A source follows one vehicle all the way past the listener. Panning is
// independent of the model's yaw, even through a bend or a stop at the kerb.
function passingSound(ctx, output, noise, car, hub) {
  const pan = ctx.createPanner(),
    filter = ctx.createBiquadFilter();
  pan.panningModel = 'equalpower';
  pan.refDistance = hub ? 2.45 : 4.4;
  pan.rolloffFactor = 1.03;
  const y = car.kind === 'bus' ? 0.78 : 0.41;
  pan.setPosition(car.at.x, car.at.y + y, car.at.z);
  filter.connect(pan).connect(output);
  const tyres = ctx.createBufferSource(),
    road = ctx.createBiquadFilter(),
    tread = ctx.createGain();
  tyres.buffer = noise;
  tyres.loop = true;
  road.type = 'bandpass';
  road.Q.value = 0.61;
  tread.gain.value = 0;
  tyres.connect(road).connect(tread).connect(filter);

  const drive = ctx.createGain();
  drive.gain.value = 0;
  drive.connect(filter);
  const scale = 0.94 + Math.random() * 0.12;
  let source;
  let tune;
  if (car.kind === 'bike') {
    const ticks = ctx.createBufferSource();
    ticks.loop = true;
    ticks.buffer = hub;
    ticks.connect(drive);
    source = ticks;
    tune = ({ speed, range, coast }, covered, t) => {
      const tone = cycleTone(speed, range, covered, coast);
      ticks.playbackRate.setTargetAtTime(tone.rate, t, 0.036);
      drive.gain.setTargetAtTime(tone.tick, t, 0.028);
      return tone;
    };
  } else {
    const motor = ctx.createOscillator();
    // Offset the crank and firing order slightly between engines.
    const partials =
      car.kind === 'bus'
        ? [0, 0.33, 0.92, 0.6, 0.35, 0.21, 0.39, 0.2, 0.08]
        : [0, 0.21, 0.89, 0.26, 0.48, 0.12, 0.19, 0.09];
    motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials)));
    const kind = car.kind;
    motor.frequency.value = scale * roadTone(kind, car.speed, car.range, false).revs;
    motor.connect(drive);
    source = motor;
    tune = ({ speed, range }, covered, t) => {
      const tone = roadTone(kind, speed, range, covered);
      motor.frequency.setTargetAtTime(tone.revs * scale, t, 0.19);
      drive.gain.setTargetAtTime(tone.motor, t, 0.16);
      return tone;
    };
  }
  tyres.start(0, Math.random() * noise.duration);
  source.start();
  return {
    update(pass, covered) {
      const { at, speed } = pass;
      const t = ctx.currentTime;
      const tone = tune(pass, covered, t);
      pan.positionX.setTargetAtTime(at.x, t, 0.036);
      pan.positionY.setTargetAtTime(at.y + y, t, 0.036);
      pan.positionZ.setTargetAtTime(at.z, t, 0.036);
      filter.frequency.setTargetAtTime(tone.cutoff, t, 0.11);
      road.frequency.setTargetAtTime(tone.pavement, t, 0.085);
      tyres.playbackRate.setTargetAtTime(0.64 + Math.min(speed, 14) * 0.046, t, 0.11);
      tread.gain.setTargetAtTime(tone.tyre, t, 0.092);
    },
    release() {
      const t = ctx.currentTime;
      drive.gain.setTargetAtTime(0, t, 0.054);
      tread.gain.setTargetAtTime(0, t, 0.054);
      source.onended = () => {
        for (const n of [source, drive, tyres, road, tread, filter, pan]) n.disconnect();
      };
      tyres.stop(t + 0.32);
      source.stop(t + 0.32);
    },
  };
}

export class RoadSound {
  hub = undefined;
  active = new Map();
  nearby = [];
  next = 0;
  add(ear, id, kind, at, speed, coast = false) {
    const range = Math.hypot(at.x - ear.x, at.y - ear.y, at.z - ear.z);
    if (range < (kind === 'bike' ? 18 : 43)) this.nearby.push({ id, kind, at, speed, range, coast });
  }
  mix(ctx, output, noise, ear, wall) {
    const t = ctx.currentTime;
    if (t < this.next) {
      this.nearby.length = 0;
      return;
    }
    this.next = t + 0.065;
    // Prefer established sources near the cutoff to avoid bouncing between
    // two lanes. Hold at most three engines in the foreground.
    const score = (c) => c.range - (this.active.has(c.id) ? 4 : 0);
    this.nearby.sort((a, b) => score(a) - score(b));
    const closest = [
      ...this.nearby.filter((v) => v.kind !== 'bike').slice(0, 3),
      ...this.nearby.filter((v) => v.kind === 'bike').slice(0, 2),
    ];
    this.nearby.length = 0;
    for (const [id, sound] of this.active)
      if (!closest.some((c) => c.id === id)) {
        sound.release();
        this.active.delete(id);
      }
    for (const car of closest) {
      let sound = this.active.get(car.id);
      if (!sound) {
        const hubBuf = car.kind === 'bike' ? (this.hub ??= freewheel(ctx)) : undefined;
        sound = passingSound(ctx, output, noise, car, hubBuf);
        this.active.set(car.id, sound);
      }
      sound.update(car, wall(ear.x, ear.z, car.at.x, car.at.z));
    }
  }
  dispose() {
    for (const sound of this.active.values()) sound.release();
    this.active.clear();
    this.hub = undefined;
    this.nearby.length = 0;
  }
}
