// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/boatMotion.ts, aangepast voor GTA Grunn
// (TypeScript-types weg; verder 1:1: veren voor trim/slingering/deining, kielzog met golftreinen.)
import { MathUtils } from 'three';

const { clamp, smoothstep } = MathUtils;
class Spring {
  value = 0;
  rate = 0;
  reset() {
    this.value = this.rate = 0;
  }
  step(dt, goal, k, drag) {
    const steps = Math.ceil(dt * 120);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.rate += ((goal - this.value) * k - this.rate * drag) * h;
      this.value += this.rate * h;
    }
  }
}

export class LaunchMotion {
  trip;
  trim = new Spring();
  list = new Spring();
  heave = new Spring();
  speed = 0;
  heading = 0;
  update(trip, dt) {
    if (trip !== this.trip) {
      this.trip = trip;
      this.trim.reset();
      this.list.reset();
      this.heave.reset();
      this.speed = 0;
      this.heading = trip?.heading ?? 0;
    }
    const speed = trip?.speed ?? 0,
      heading = trip?.heading ?? 0;
    if (dt > 0) {
      const accel = clamp((speed - this.speed) / dt, -7, 7);
      const yaw = (heading - this.heading) / dt;
      // Bow rises as the launch gathers way. Braking puts the bow
      // down, while a pivot without headway produces no banking.
      this.trim.step(dt, clamp(0.004 * speed + 0.005 * accel, -0.046, 0.064), 30, 6.1);
      this.list.step(dt, clamp(-yaw * speed * 0.012, -0.114, 0.114), 25, 5.1);
      this.heave.step(dt, 0.032 * smoothstep(Math.abs(speed), 0.5, 9), 32, 6.5);
      this.speed = speed;
      this.heading = heading;
    }
    return { pitch: this.trim.value, roll: this.list.value, lift: this.heave.value };
  }
}

// Seconds of history, independent of display rate. Foam fades first,
// while the spreading waves can still reach a boat tied to the bank.
const hz = 24;
export const foamCount = 64;
export const foamDuration = foamCount / hz;
function sample(boat) {
  return {
    u: boat.u,
    d: boat.d,
    phi: boat.heading,
    power: clamp((Math.abs(boat.speed) - 0.17) / 5.7, 0, 1),
    direction: boat.speed < 0 ? -1 : 1,
  };
}
export class Wake {
  trail = [];
  clock = 0;
  launch;
  previous;
  update(boat, dt) {
    if (this.launch !== boat) {
      this.trail.length = 0;
      this.clock = 0;
      this.launch = boat;
      this.previous = undefined;
    }
    if (!boat) return;
    const now = sample(boat);
    const from = this.previous ?? now;
    this.previous = now;
    this.clock += dt;
    // Resample a slow frame along the trip instead of stretching its wake.
    while (this.clock >= 1 / hz) {
      this.clock -= 1 / hz;
      const t = dt > 0 ? 1 - this.clock / dt : 1;
      const mix = (a, b) => a + (b - a) * t;
      const signed = mix(from.direction * from.power, now.direction * now.power);
      this.trail.unshift({
        u: mix(from.u, now.u),
        d: mix(from.d, now.d),
        phi: mix(from.phi, now.phi),
        power: Math.abs(signed),
        direction: signed < 0 ? -1 : 1,
      });
      if (this.trail.length > hz * 5) this.trail.pop();
    }
  }
  age(i) {
    return this.clock + i / hz;
  }
  wave(u, d) {
    let lift = 0,
      roll = 0;
    // Superpose short wave trains radiating out from the launch track.
    // Their strength diminishes with distance and time.
    for (let i = 0; i < this.trail.length; i += 3) {
      const wake = this.trail[i];
      if (!wake.power) continue;
      const age = this.age(i);
      const dist = Math.hypot(u - wake.u, d - wake.d);
      const t = age - dist / 5.6;
      if (t <= 0 || t >= 1.55) continue;
      const force = (Math.sin((t * Math.PI) / 1.55) ** 2 * wake.power * (1 - age / 5)) / (1 + 0.05 * dist);
      lift += Math.sin(t * 5.2) * force;
      roll += Math.cos(t * 5.2) * force * Math.sign(d - wake.d);
    }
    return { lift: 0.049 * Math.tanh(lift * 0.47), roll: 0.037 * Math.tanh(roll * 0.55) };
  }
}
