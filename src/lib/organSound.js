// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/organSound.ts, aangepast voor GTA Grunn
// (TS → JS, verder letterlijk).
// A compact selection from the Leuven Contius disposition. Partial amplitudes
// are synthesised for the game. A shared stereo impulse follows the key release.
export const ranks = [
  { name: 'Bordun 16′', ratio: 0.5, level: 0.71, partials: [1, 0.033, 0.24, 0.011, 0.1, 0.036, 0.023] },
  {
    name: 'Principal 8′',
    ratio: 1,
    level: 0.64,
    partials: [1, 0.557, 0.36, 0.225, 0.143, 0.081, 0.082, 0.044, 0.023, 0.013],
  },
  { name: 'Füllflöte 8′', ratio: 1, level: 0.81, partials: [1, 0.109, 0.081, 0.056, 0.031, 0.013] },
  { name: 'Octave 4′', ratio: 2, level: 0.498, partials: [1, 0.413, 0.321, 0.224, 0.117, 0.086, 0.057, 0.024] },
  {
    name: 'Trompete 8′',
    ratio: 1,
    level: 0.442,
    partials: [
      0.72, 0.89, 0.941, 0.88, 0.56, 0.64, 0.412, 0.375, 0.277, 0.211, 0.214, 0.188, 0.161, 0.067, 0.042, 0.032,
    ],
  },
];
export const tuning = (note) => 261.625565 * 2 ** (note / 12);

export function pipeOrgan(ctx, output) {
  const room = ctx.createConvolver(),
    wet = ctx.createGain(),
    bus = ctx.createGain();
  const response = ctx.createBuffer(2, Math.round(2.94 * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = response.getChannelData(c);
    let sample = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      sample = 0.73 * sample + 0.27 * (2 * Math.random() - 1);
      data[i] = sample * Math.min(1, Math.max(0, (t - 0.037) / 0.078)) * Math.exp(-2.358 * t);
    }
    for (const t of [0.027, 0.048, 0.067, 0.103, 0.119]) data[Math.floor((t + 0.005 * c) * ctx.sampleRate)] += 1.84;
  }
  room.buffer = response;
  wet.gain.value = 0.71;
  bus.connect(room).connect(wet).connect(output);
  bus.connect(output);
  const voices = ranks.map(({ partials }) =>
    ctx.createPeriodicWave(new Float32Array(partials.length + 1), Float32Array.of(0, ...partials)),
  );
  return (note, mask) => {
    const sources = [],
      env = ctx.createGain(),
      pan = ctx.createStereoPanner();
    const now = ctx.currentTime;
    pan.pan.value = Math.min(0.57, Math.max(-0.57, (note - 6) * 0.031));
    env.connect(pan).connect(bus);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.126, now + 0.041);
    env.gain.setTargetAtTime(0.097, now + 0.053, 0.11);
    for (const [i, rank] of ranks.entries()) {
      if (!(mask & (1 << i))) continue;
      const o = ctx.createOscillator(),
        level = ctx.createGain();
      level.gain.value = rank.level;
      o.setPeriodicWave(voices[i]);
      o.frequency.value = tuning(note) * rank.ratio;
      o.detune.setValueAtTime(-16, now);
      o.detune.setTargetAtTime([1, 0, -2, 1.3, -1][i], now, 0.014);
      o.connect(level).connect(env);
      o.start(now + i * 0.002);
      sources.push(o);
    }
    return () => {
      const t = ctx.currentTime;
      env.gain.cancelScheduledValues(t);
      env.gain.setTargetAtTime(0, t, 0.044);
      for (const source of sources) source.stop(t + 0.32);
    };
  };
}
