// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/footsteps.ts, aangepast voor GTA Grunn
// Aangepast: types weg, TS-klassen naar JS; footingOf() koppelt de BGT-grondklasse (lib/bgt.js GROUND_CLASSES) aan het soort ondergrond; strideCounter() maakt stappen uit afgelegde afstand.
import { MathUtils } from 'three';


// Rank the moving walkers, not just this frame's impacts. A distant crowd
// should not fill every gap in the nearest person's walking rhythm.
export class PassingSteps {
  first = undefined;
  second = undefined;
  last = -Infinity;

  consider(position, distance, speed, foot) {
    if (speed < 0.22 || distance >= 8 || distance >= (this.second?.distance ?? Infinity)) return;
    const person = { position, distance, speed, foot };
    if (!this.first || distance < this.first.distance) {
      this.second = this.first;
      this.first = person;
    } else this.second = person;
  }

  take(now) {
    const { first, second } = this;
    this.first = this.second = undefined;
    const step = first?.foot ? first : second;
    if (!step?.foot) return;
    const near = 1 - MathUtils.smoothstep(step.distance, 1.8, 8);
    // Stagger the attacks, allowing the closest walker to lead. Discard
    // extra contacts immediately instead of playing them out of sync.
    const spacing = (step === first ? 0.215 : 0.32) + 0.11 * (1 - near);
    if (now - this.last < spacing) return;
    this.last = now;
    const level = near * (step === first ? 0.46 : 0.23) * MathUtils.smoothstep(step.speed, 0.2, 1.14);
    return { position: step.position, speed: step.speed, foot: step.foot, level };
  }
}

// Original sole-contact foley. Bake a few short mono buffers on demand.
const tile = { bodyHz: 183, slapHz: 2550, slap: 0.53, gritHz: 2270, grit: 0.03, grains: 13, tail: 0.034 };
const surfaces = {
  tile,
  street: { bodyHz: 102, slapHz: 1360, slap: 0.32, gritHz: 1850, grit: 0.32, grains: 115, tail: 0.095 },
  square: { bodyHz: 139, slapHz: 2130, slap: 0.64, gritHz: 2600, grit: 0.16, grains: 75, tail: 0.07 },
  grass: { bodyHz: 71, slapHz: 610, slap: 0.13, gritHz: 3300, grit: 0.49, grains: 240, tail: 0.143 },
  path: { bodyHz: 86, slapHz: 910, slap: 0.26, gritHz: 2250, grit: 0.86, grains: 100, tail: 0.13 },
};

// Walking shoes land with a short, light tap on the paved squares and a
// more diffuse rustle on grass. The city's "path" also covers paved walks.
const walking = {
  tile,
  street: { bodyHz: 104, slapHz: 1120, slap: 0.21, gritHz: 1440, grit: 0.13, grains: 68, tail: 0.067 },
  square: { bodyHz: 144, slapHz: 2040, slap: 0.4, gritHz: 2200, grit: 0.07, grains: 41, tail: 0.041 },
  grass: { bodyHz: 73, slapHz: 540, slap: 0.08, gritHz: 2700, grit: 0.49, grains: 225, tail: 0.128 },
  path: { bodyHz: 95, slapHz: 1340, slap: 0.24, gritHz: 2110, grit: 0.28, grains: 105, tail: 0.091 },
};

const sampleRate = 24000;
const tau = 2 * Math.PI;

// Excite a damped surface resonance with each change in sole pressure.
function resonator(hz, decay) {
  const damp = Math.exp(-1 / (sampleRate * decay));
  const angle = (tau * hz) / sampleRate;
  const feedback = 2 * damp * Math.cos(angle),
    loss = damp * damp,
    drive = Math.sin(angle);
  let current = 0,
    prior = 0;
  return (impulse) => {
    const next = feedback * current - loss * prior + impulse * drive;
    prior = current;
    current = next;
    return current;
  };
}

function synthesize(ctx, actor, footing, variant) {
  const walker = actor === 'walker';
  const surface = (walker ? walking : surfaces)[footing];
  const random = Math.random;
  const pitch = 0.88 + variant * 0.083 + random() * 0.045;
  const toeTime = walker ? 0.048 + random() * 0.01 : 0.044 + random() * 0.02;
  const dragStart = toeTime + 0.008;
  const dragTime = surface.tail * (walker ? 0.95 + random() * 0.1 : 0.8 + random() * 0.22);
  const duration = dragStart + dragTime + 0.025;
  const buffer = ctx.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
  const data = buffer.getChannelData(0);

  const bodyHz = surface.bodyHz * pitch * (walker ? 0.94 : 1);
  const weight = resonator(bodyHz, 0.024);
  const sole = resonator(bodyHz * 1.78, 0.015);
  const slap = resonator(surface.slapHz * pitch, 0.0045);
  const toeSample = Math.round(toeTime * sampleRate);
  const slapSample = Math.round((0.008 + random() * 0.007) * sampleRate);
  const dragSample = Math.round(dragStart * sampleRate);
  const dragLength = dragTime * sampleRate;
  const grainRate = surface.grains / sampleRate;
  const grainDecay = Math.exp(-1 / (sampleRate * (footing === 'path' ? 0.0021 : 0.005)));
  const gritFilter = 1 - Math.exp((-tau * surface.gritHz) / sampleRate);
  const lowFilter = 1 - Math.exp((-tau * (walker ? 260 : 405)) / sampleRate);
  const scrapeRate = (walker ? 13 : 7) + random() * 6;
  const friction = surface.grit * (walker ? 0.11 : 0.085);
  let grain = 0,
    grit = 0,
    low = 0,
    impact = 0;
  const impactDecay = Math.exp(-1 / (sampleRate * 0.01));

  for (let i = 0; i < data.length; i++) {
    // The heel edge, flattening sole and toe load the ground in succession.
    const heel = i === 0,
      edge = i === slapSample,
      toe = i === toeSample;
    const load = heel ? 1 : edge ? 0.33 : toe ? (walker ? 0.31 : 0.43) : 0;
    impact = Math.max(load, impact * impactDecay);
    const noise = random() * 2 - 1;
    low += lowFilter * (noise - low);
    grit += gritFilter * (noise - grit);
    const ground = 0.126 * weight(load) + 0.061 * sole(load);
    const tap = 0.11 * surface.slap * slap((edge ? 1 : toe ? 0.62 : 0) + impact * noise * 0.21);

    // Grit catches and releases under pressure.
    const dragPhase = (i - dragSample) / dragLength;
    let drag = 0;
    if (dragPhase >= 0 && dragPhase < 1) {
      const travel = dragPhase * (1 - dragPhase) * 4;
      const ridges = 1 + 0.58 * Math.sin(scrapeRate * tau * (i / sampleRate) + dragPhase * dragPhase * 3);
      drag = travel * ridges;
    }
    const contact = Math.max(impact, drag);
    if (random() < grainRate * contact) grain = 0.3 + random() * 0.7;
    else grain *= grainDecay;
    const abrasion =
      (grit - low) * (impact * (0.22 + surface.slap * 0.24) + grain * 0.8 * surface.grit + drag * friction);
    data[i] = walker
      ? ground * (footing === 'grass' ? 0.38 : 0.72) + tap + low * impact * 0.31 + abrasion * 0.44
      : ground + tap + low * impact * 0.48 + abrasion * 0.58;
  }
  return buffer;
}

export class FootstepBank {
  buffers = new Map();

  contact(ctx, actor, footing, foot) {
    // Offset the two soles' resonances. Random playback detuning adds further
    // variation on repeated contacts without generating additional buffers.
    const variant = (foot === 'left' ? 0 : 1) + (Math.random() < 0.5 ? 0 : 1);
    const key = actor + '/' + footing + '/' + variant;
    let buffer = this.buffers.get(key);
    if (!buffer) {
      buffer = synthesize(ctx, actor, footing, variant);
      this.buffers.set(key, buffer);
    }
    return buffer;
  }
}

/**
 * Echte opnamen (Kenney Impact Sounds, CC0; public/audio/steps/footstep_<soort>_000..004.ogg, elk één stap, piek ~0,89).
 * Soort + niveau per ondergrond; sneeuw gaat voor alles, hout (brug/steiger) voor de ondergrond.
 * gain = schaal t.o.v. de opname (de synthese was veel zachter dan een piek van 0,89), cutoff = lowpass in Hz (0 = geen).
 */
export const STEP_KINDS = ['concrete', 'grass', 'snow', 'wood'];
export const STEP_VARIANTS = 5;
const STEP_SETS = {
  tile: { kind: 'concrete', gain: 0.2, cutoff: 0 },
  street: { kind: 'concrete', gain: 0.15, cutoff: 3200 },
  square: { kind: 'concrete', gain: 0.2, cutoff: 0 },
  grass: { kind: 'grass', gain: 0.36, cutoff: 0 },
  path: { kind: 'concrete', gain: 0.16, cutoff: 2200 },
};
export function stepSet(footing, { snow = false, wood = false } = {}) {
  if (snow) return { kind: 'snow', gain: 0.2, cutoff: 1800 };
  if (wood) return { kind: 'wood', gain: 0.2, cutoff: 0 };
  return STEP_SETS[footing] ?? STEP_SETS.tile;
}
/** Eén stap kiezen: variant 0..4, toonhoogte 0,9–1,1, sterkte ±12 %, lichte toevals-lowpass (cutoff × 0,75–1,25). */
export function pickStep(set, rnd = Math.random) {
  const cut = set.cutoff || 6500 + rnd() * 3000; // zonder vaste lowpass nog wel iets temmen
  return {
    kind: set.kind, variant: Math.min(STEP_VARIANTS - 1, Math.floor(rnd() * STEP_VARIANTS)),
    rate: 0.9 + rnd() * 0.2, gain: set.gain * (0.88 + rnd() * 0.24),
    cutoff: set.cutoff ? set.cutoff * (0.75 + rnd() * 0.5) : cut,
  };
}
/** Laadt de opnamen lazy (fetch + decodeAudioData); `buffer(kind, variant)` geeft null zolang ze er niet zijn (dan synthese). */
export class StepSamples {
  constructor(url = './audio/steps/') { this.url = url; this.map = new Map(); this.started = false; }
  load(ctx) {
    if (this.started) return; this.started = true;
    for (const kind of STEP_KINDS) for (let i = 0; i < STEP_VARIANTS; i++) {
      const key = kind + i;
      fetch(`${this.url}footstep_${kind}_00${i}.ogg`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => ctx.decodeAudioData(b)).then((buf) => this.map.set(key, buf))
        .catch(() => { /* Safari zonder ogg o.i.d.: synthese blijft */ });
    }
  }
  buffer(kind, variant) { return this.map.get(kind + variant) ?? null; }
}

/** BGT-grondklasse -> ondergrond voor de voetstap (tile, street, square, grass, path). Onbekend of null = tile. */
const FOOTING = {
  asfalt: 'street', fietspad: 'street', parkeren: 'street', verhard: 'street',
  rijklinker: 'square', fietsklinker: 'square', voetgangers: 'square',
  trottoir: 'tile', kade: 'tile', kunstwerk: 'tile',
  gras: 'grass', plantsoen: 'grass', heesters: 'grass', bos: 'grass', bouwland: 'grass', oever: 'grass',
  halfverhard: 'path', erf: 'path', spoor: 'path',
};
export const footingOf = (cls) => FOOTING[cls] ?? 'tile';

/** leuven.site street.ts: de pas groeit met de snelheid (0,65 m + 0,08 s × v). */
export const leuvenStride = (speed) => 0.65 + Math.abs(speed) * 0.08;

/**
 * Stappenteller op afgelegde afstand (terugval als de loopfase van de figuur niet bekend is); wisselt links/rechts.
 * Zonder argumenten de leuven.site-pas (`leuvenStride`), anders vaste passen (strideWalk/strideRun, rennen vanaf runFrom m/s).
 */
export function strideCounter(strideWalk, strideRun = 1.05, runFrom = 3) {
  let acc = 0, left = true;
  const strideOf = strideWalk === undefined ? leuvenStride : (speed) => (Math.abs(speed) >= runFrom ? strideRun : strideWalk);
  return {
    advance(dist, speed) {
      acc += Math.abs(dist);
      const stride = strideOf(speed);
      if (acc < stride) return null;
      acc %= stride;
      left = !left;
      return left ? 'left' : 'right';
    },
    reset() { acc = 0; },
  };
}

/**
 * Voetcontact uit de loopfase van de survivor-gang (lib/leuven/survivorGait.js): de linkervoet landt op fase 0, de rechter op 0,5.
 * prev/cur = fase 0..1 vorig en dit frame (achteruit lopen = fase loopt terug). Geeft 'left' | 'right' | null.
 */
export function gaitContact(prev, cur) {
  if (prev == null || cur == null) return null;
  let d = cur - prev;
  d -= Math.round(d); // kortste weg rond de cirkel: |d| <= 0,5
  if (d === 0) return null;
  const a = Math.min(prev, prev + d), b = Math.max(prev, prev + d);
  let hit = null, at = d > 0 ? -Infinity : Infinity;
  for (const [c, foot] of [[0, 'left'], [0.5, 'right']]) {
    // elke c + k in (a, b] (vooruit) of [a, b) (achteruit)
    for (let k = Math.floor(a - c); k <= Math.ceil(b - c); k++) {
      const x = c + k;
      const inside = d > 0 ? x > a && x <= b : x >= a && x < b;
      if (inside && (d > 0 ? x > at : x < at)) { at = x; hit = foot; }
    }
  }
  return hit;
}

/** leuven.site audio.ts footstep(): harder en iets hoger bij meer vaart (effort = v/5), met toevalsvariatie in toonhoogte. */
export function stepVoice(speed, rnd = Math.random) {
  const effort = Math.min(1, Math.max(0, Math.abs(speed) / 5));
  return { rate: 0.91 + effort * 0.15 + rnd() * 0.08, gain: 0.68 + effort * 0.31 };
}
