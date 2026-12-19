// Pure helpers for audio.js (no WebAudio, testable in Vitest).
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const CARILLON_RADIUS = 180;

const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Motor van een kleine Europese benzine-hatchback (4 cilinders, 5 versnellingen). Toerental in tpm.
// gears[i] = snelheid (m/s) waarbij versnelling i+1 de toerenbegrenzer raakt; reverse idem voor de achteruit.
export const ENGINE = Object.freeze({
  idle: 850, redline: 6400, gears: Object.freeze([9.5, 15.5, 22, 29, 37]), reverse: 9,
  upLoad: 5400, upCruise: 3000, down: 1700, shiftTime: 0.16, launch: 2700,
});

/** Toerental bij snelheid |speed| (m/s) in versnelling `gear` (1..5, -1 = achteruit), zonder slip. */
export function gearRpm(speed, gear, E = ENGINE) {
  const top = gear < 0 ? E.reverse : E.gears[clamp(gear, 1, E.gears.length) - 1];
  return E.redline * Math.abs(speed) / top;
}

/** Gaspedaal in de rijrichting (0..1): gas tegen de rijrichting in is remmen en telt als gas los. */
export function pedalOf(speed, throttle) {
  const th = clamp(Number(throttle) || 0, -1, 1);
  if ((speed > 0.3 && th < 0) || (speed < -0.3 && th > 0)) return 0;
  return Math.abs(th);
}

/**
 * Toerental, versnelling en belasting uit snelheid en gas, met schakelmomenten (gas even los tijdens het schakelen),
 * slippende koppeling bij wegrijden, stationair 850 tpm en traagheid van de motor. step(dt, speed, throttle) -> state.
 */
export function createEngineModel(E = ENGINE) {
  const st = { rpm: E.idle, gear: 1, load: 0, shift: 0, pedal: 0 };
  st.step = (dt, speed, throttle) => {
    dt = clamp(Number(dt) || 0, 0, 0.1);
    const v = Math.abs(speed), pedal = pedalOf(speed, throttle);
    st.pedal = pedal;
    st.shift = Math.max(0, st.shift - dt);
    if (speed < -0.3) st.gear = -1;
    else if (st.gear < 1) st.gear = 1;
    if (st.gear > 0) {
      const up = pedal > 0.5 ? E.upLoad : E.upCruise;
      if (st.shift === 0 && st.gear < E.gears.length && gearRpm(v, st.gear, E) > up) { st.gear++; st.shift = E.shiftTime; }
      else if (st.gear > 1 && gearRpm(v, st.gear, E) < E.down) st.gear--;
    }
    const wheel = gearRpm(v, st.gear, E);
    // eerste versnelling/achteruit: de koppeling slipt tot ~7 m/s, dus bij gas geven loopt de motor al op
    const slip = Math.abs(st.gear) === 1 ? (E.launch - E.idle) * pedal * (1 - smooth(v, 2, 7)) : 0;
    const target = clamp(Math.max(wheel, E.idle + slip), E.idle, E.redline);
    const tau = st.shift > 0 ? 0.05 : target > st.rpm ? 0.12 : 0.2;
    st.rpm += (target - st.rpm) * (1 - Math.exp(-dt / tau));
    const wantLoad = st.shift > 0 ? 0 : pedal;
    st.load += (wantLoad - st.load) * (1 - Math.exp(-dt / 0.06));
    return st;
  };
  return st;
}

/**
 * Klank bij toerental en belasting: crank = omwentelingen/s (basis van de golfvorm, ontsteking = 2e harmonische),
 * gain, cutoff (Hz) van het lowpass, drive (voorversterking in de verzadiger) en noise (inlaat/uitlaatruis).
 * Gas geven = luider en helderder, gas los = doffer.
 */
export function engineTone(rpm, load, E = ENGINE) {
  const n = clamp((rpm - E.idle) / (E.redline - E.idle), 0, 1), l = clamp(load, 0, 1);
  return {
    crank: rpm / 60,
    fire: rpm / 30,
    gain: 0.085 + 0.035 * n + 0.04 * l,
    cutoff: 620 + 900 * n + l * (900 + 1900 * n),
    drive: 1 + 1.8 * l,
    noise: 0.04 + l * (0.08 + 0.16 * n),
  };
}

/** Rolgeluid van de eigen banden: gain en middenfrequentie van het ruisfilter (asfalt). */
export function tyreTone(speed) {
  const v = Math.abs(speed);
  return { gain: 0.045 * smooth(v, 0.5, 22), freq: 260 + 32 * Math.min(v, 30) };
}

/** Piepende banden: dwarsslip boven ~1 m/s, handrem bij snelheid, harde rem boven 14 m/s. 0..~0.2 */
export function skidGain(lateral, handbrake, speed, braking = false) {
  const v = Math.abs(speed);
  const slip = clamp((Math.abs(lateral) - 1) / 4, 0, 1) * 0.16;
  const hb = handbrake && v > 3 ? 0.06 + 0.06 * smooth(v, 3, 15) : 0;
  const brake = braking ? 0.05 * smooth(v, 14, 24) : 0;
  return Math.min(0.2, slip + hb + brake) * smooth(v, 1, 4);
}

export function collisionGain(impact) {
  return Math.min(Math.max(impact, 0) / 10, 1) * 0.8;
}

// 0 outside 180 m, 0.35 at the tower, linear in between
export function carillonGain(distance) {
  if (!(distance < CARILLON_RADIUS)) return 0;
  return 0.35 * clamp(1 - distance / CARILLON_RADIUS, 0, 1);
}

// MIDI note number -> Hz (A4 = 69 = 440 Hz)
export function noteFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// G4 A4 B4 D5 B4 A4 G4 D4
export const MELODY = [67, 69, 71, 74, 71, 69, 67, 62];

export function hourStrikes(date) {
  return date.getHours() % 12 || 12;
}

// Crash sounds: ignore tiny scrapes and rate-limit continuous wall contact
export function shouldCrash(impact, now, lastCrashAt, { threshold = 0.8, cooldown = 0.25 } = {}) {
  return impact >= threshold && now - lastCrashAt >= cooldown;
}
