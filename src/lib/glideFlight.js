// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/excursions.ts
// (de 'glide'-modus: start/resetMotion/update/place), aangepast voor GTA Grunn:
// - TS → JS; alleen de paraglider (geen zipline, ballon, precisielanding of dakterras-wandelen);
// - dakhoogtes komen uit `roof(x, z)` (BAG-hoogte van het pand onder je + Martinitoren) i.p.v. gestreamde Leuvense
//   daktegels, dus er is geen wachten op tegels (waitingForRoofs blijft false);
// - de rand van het speelgebied is een rechthoek `bounds` (Leuven: de rand van het loopraster), 58 m marge;
// - de kerktoren-aanvliegroute (spireApproach) heet hier `spire(x, z, dx, dz)` (standaard: geen).
// Conventie (Leuven): yaw zoals een three-camera, vooruit = (−sin yaw, −cos yaw); GTA-heading = −yaw.
import { MathUtils } from 'three';
import { wingMotion } from './wingMotion.js';
import { climbResponse, nearestThermal } from './gliderLift.js';
import { touchdown, canResume } from './gliderLanding.js';

/**
 * @param {object} o
 * @param {(x:number,z:number)=>number} o.floor maaiveld
 * @param {(x:number,z:number)=>number} [o.roof] hoogste dak/obstakel (absoluut; −∞ = open)
 * @param {(x:number,z:number)=>number} [o.extraRoof] hoge torens die je vooruit al ontwijkt (26 m)
 * @param {(x:number,z:number,dx:number,dz:number)=>number} [o.spire]
 * @param {{positionOpen(p):boolean, nearest?(p):{x:number,z:number}}} o.nav
 * @param {{x0:number,z0:number,x1:number,z1:number}} [o.bounds]
 * @param {(p:{x:number,z:number})=>(object|undefined)} [o.thermalAt] thermiek (standaard nearestThermal)
 */
export function glideFlight({ floor, roof = () => -Infinity, extraRoof = () => -Infinity, spire = () => -Infinity, nav, bounds = null, thermalAt = nearestThermal }) {
  const wing = wingMotion();
  let mode, y = 0, facing = 0, progress = 0, bank = 0, speed = 0;
  let landing, preview;
  let vertical = 0, descent = 0, thermal, limited = false;
  let courseTarget = false;
  function height(x, z) {
    return Math.max(floor(x, z), roof(x, z), extraRoof(x, z));
  }
  function place(p, where) {
    const ground = nav.positionOpen(where) ? where : nav.nearest ? nav.nearest(where) : where;
    p.x = ground.x;
    p.z = ground.z;
    p.velocity = 0;
    mode = undefined;
    thermal = landing = undefined;
    vertical = descent = 0;
    return ground;
  }
  function resetMotion(p) {
    progress = bank = descent = 0;
    vertical = -1.72;
    thermal = undefined;
    wing.launch();
    landing = undefined;
    speed = 11;
    facing = p.yaw;
    mode = 'glide';
  }
  /** Opstijgen vanaf (p.x, p.z) op absolute hoogte `from`; p.yaw = kijkrichting. */
  function start(p, from) {
    p.velocity = 0;
    y = from;
    resetMotion(p);
  }
  /**
   * Eén stap (Leuven: per frame). input = { forward, sprint (dalen) }, climb = lift vasthouden.
   * Geeft { landed: punt | undefined } terug; p.x/p.z/p.yaw worden aangepast.
   */
  function update(p, input, dt, climb = false) {
    limited = false;
    preview = undefined;
    let landed;
    if (mode === 'glide' && landing && !climb) {
      bank = MathUtils.damp(bank, 0, 4, dt);
      const ground = floor(landing.x, landing.z);
      const altitude = Math.max(0, y - ground);
      const step = Math.min(1, (dt * MathUtils.clamp(altitude * 0.95, 1.3, 5)) / Math.max(0.01, altitude));
      p.x = MathUtils.lerp(p.x, landing.x, step);
      p.z = MathUtils.lerp(p.z, landing.z, step);
      vertical = dt > 0 ? ((ground - y) * step) / dt : vertical;
      y = MathUtils.lerp(y, ground, step);
      if (step === 1) landed = place(p, landing);
    } else if (mode === 'glide') {
      landing = undefined;
      if (bounds) {
        const dxEdge = MathUtils.clamp(p.x, bounds.x0 + 58, bounds.x1 - 58) - p.x;
        const dzEdge = MathUtils.clamp(p.z, bounds.z0 + 58, bounds.z1 - 58) - p.z;
        if (dxEdge || dzEdge) p.yaw = Math.atan2(-dxEdge, -dzEdge);
      }
      const turn = MathUtils.clamp(Math.atan2(Math.sin(p.yaw - facing), Math.cos(p.yaw - facing)), -1, 1);
      bank = MathUtils.damp(bank, turn * 0.49, 4, dt);
      facing += turn * dt * 1.75;
      speed = MathUtils.damp(speed, 11 + input.forward * 4.5, 2, dt);
      const dx = -Math.sin(facing),
        dz = -Math.cos(facing);
      p.x += dx * speed * dt;
      p.z += dz * speed * dt;
      progress += dt;
      const ground = floor(p.x, p.z);
      thermal = courseTarget ? undefined : thermalAt(p);
      const descending = input.sprint && !climb;
      descent = descending ? descent + dt : 0;
      const lift = climbResponse(vertical, y - ground, bank, input.forward, climb, descending, thermal?.rise ?? 0, dt);
      vertical = lift.rate;
      limited = lift.limited;
      const before = y;
      y += vertical * dt;
      // An updraft ahead of roofs keeps the canopy clear. Touch down only on
      // connected ground, even when crossing the water or a courtyard.
      if (progress > 1 && y - ground < 132) {
        // Start rising before reaching the church tower. The glider can
        // travel 15.5 metres in the second normally available for a flare.
        const ahead = extraRoof(p.x + dx * 26, p.z + dz * 26);
        if (ahead > y) y = Math.min(y + dt * 13, ahead + 4);
        const r = height(p.x + dx * 9, p.z + dz * 9);
        if (r > floor(p.x + dx * 9, p.z + dz * 9) + 2) y = Math.max(y, Math.min(y + dt * 13, r + 4));
        const s = spire(p.x, p.z, dx, dz);
        y = Math.max(y, Math.min(before + dt * 13, s));
        const under = height(p.x, p.z);
        if (under > floor(p.x, p.z) + 2) y = Math.max(under + 2.6, y);
      }
      // Land only close to open ground. Holding lift can break a flare,
      // and there is no timer forcing an elevated pilot out of the air.
      if (!climb && y <= ground + 0.12 && canResume(nav, p) && height(p.x, p.z) < ground + 2) landed = place(p, p);
      else {
        if (descent > 0.52 && y < before) {
          preview = touchdown(nav, p, dx, dz, y - ground, speed, vertical, floor, height);
          if (y - ground < 4.2) landing = preview;
        }
        if (!landing && y < ground + 0.16) y = ground + 0.16;
      }
      if (dt > 0 && mode) vertical = MathUtils.clamp((y - before) / dt, -16, 13);
    }
    if (mode === 'glide') wing.step(dt, bank, vertical, speed, y - floor(p.x, p.z), !!landing);
    return { landed };
  }
  return {
    get mode() { return mode; },
    get y() { return y; },
    get vertical() { return vertical; },
    get speed() { return speed; },
    get facing() { return facing; },
    get bank() { return bank; },
    get landing() { return landing; },
    get preview() { return preview; },
    get landingLabel() { return landing ? 'Landing' : preview ? 'Landingsplek' : undefined; },
    get limited() { return mode === 'glide' && limited; },
    get thermal() { return mode === 'glide' ? thermal : undefined; },
    get wing() { return mode === 'glide' ? wing.pose : undefined; },
    /** Leuven: zolang er een ring van het parcours te halen is, telt geen thermiek. */
    set courseActive(v) { courseTarget = !!v; },
    height,
    start,
    place,
    update,
    cancel() { mode = undefined; landing = preview = thermal = undefined; vertical = descent = 0; },
  };
}
