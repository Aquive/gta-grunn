// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/rideMotion.ts, aangepast voor GTA Grunn
// (alleen RideMotion; `seatedPose` hoort bij het Leuvense skelet en is niet overgenomen).
// Snelheid met teken is positief langs het voertuig. De traagheid van het bovenlijf wordt apart geïntegreerd van het zadel.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export class RideMotion {
  constructor() { this.speed = 0; this.rate = 0; this.lean = 0; }
  reset(speed = 0) { this.speed = speed; this.rate = this.lean = 0; }
  update(speed, dt) {
    if (dt <= 0) return;
    const target = clamp((this.speed - speed) / dt, -3, 3) * 0.035;
    this.speed = speed;
    const steps = Math.ceil(dt * 120), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.rate += (75 * (target - this.lean) - 12 * this.rate) * h;
      this.lean += this.rate * h;
    }
  }
}
