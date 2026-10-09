// Pure helpers for audio.js (no WebAudio, testable in Vitest).
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const ENGINE_MAX_HZ = 220;
export const CARILLON_RADIUS = 180;

export function engineFrequency(speed) {
  return clamp(55 + Math.abs(speed) * 6, 55, ENGINE_MAX_HZ);
}

// 0.06 idle -> 0.14 full throttle (reverse throttle counts as load too)
export function engineGain(throttle) {
  return 0.06 + 0.08 * clamp(Math.abs(throttle), 0, 1);
}

export function skidGain(lateral, handbrake, speed) {
  return clamp(Math.abs(lateral) / 4, 0, 1) * 0.25 + (handbrake && Math.abs(speed) > 3 ? 0.2 : 0);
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
