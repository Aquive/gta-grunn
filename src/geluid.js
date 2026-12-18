// Stadsgeluid uit leuven.site (MIT), zie src/lib/footsteps.js, roadSound.js, waterSound.js: voetstappen per BGT-ondergrond
// (jij en voetgangers in de buurt), verkeersruis van auto's, bussen en fietsen, water bij grachten en regen.
// Hangt aan de bestaande audiocontext van src/audio.js (`audio.context()`), er komt geen tweede context. M (dempen) werkt via
// de master-gain. Volumes: twee kanalen (Effecten = voetstappen, Omgeving = verkeer, water, regen), bewaard in localStorage.
// ?geluid=0 = alles uit (A/B met het oude geluid).
import { Vector3 } from 'three';
import { FootstepBank, PassingSteps, footingOf, strideCounter } from './lib/footsteps.js';
import { RoadSound } from './lib/roadSound.js';
import { WaterSound, nearestWater } from './lib/waterSound.js';
import { levelOf, nextLevel, LEVELS, rainGain } from './lib/geluidMix.js';

const KEY = 'gta-grun-geluid';
export const geluidEnabled = (search) => new URLSearchParams(search).get('geluid') !== '0';

function loadLevels() {
  try { const j = JSON.parse(localStorage.getItem(KEY) || '{}'); return { effects: levelOf(j.effects), ambience: levelOf(j.ambience) }; } catch { return { effects: 1, ambience: 1 }; }
}

/**
 * @param {{audio, site: {classAt, inWater}, traffic: {agents}, peds: {sim:{peds}}, surfaceY: Function, search?: string}} o
 */
export function createGeluid({ audio, site, traffic, peds, surfaceY, search = '' }) {
  const levels = loadLevels();
  let g = null; // { ctx, effects, ambience, noise, rain... } zodra de audiocontext draait
  const bank = new FootstepBank(), passing = new PassingSteps(), road = new RoadSound(), water = new WaterSound();
  const own = strideCounter();
  const pedStride = new Map(); // ped.id -> { acc, foot }
  let prevX = null, prevZ = null, tick = 0, waterT = 0, waterTarget = null, trafficT = 0, rainEl = null;
  const ear = { x: 0, y: 0, z: 0 }, dir = new Vector3();

  function init() {
    const a = audio.context();
    if (!a || a.ctx.state !== 'running') return false;
    const { ctx, master } = a;
    const effects = ctx.createGain(), ambience = ctx.createGain();
    effects.gain.value = levels.effects; ambience.gain.value = levels.ambience;
    effects.connect(master); ambience.connect(master);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // regen: breedbandig geruis (hoog) + zachte bas, één lus
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const hi = ctx.createBiquadFilter(); hi.type = 'bandpass'; hi.frequency.value = 3500; hi.Q.value = 0.5;
    const lo = ctx.createBiquadFilter(); lo.type = 'lowpass'; lo.frequency.value = 900;
    const rg = ctx.createGain(); rg.gain.value = 0;
    const rg2 = ctx.createGain(); rg2.gain.value = 0.5;
    src.connect(hi).connect(rg); src.connect(lo).connect(rg2).connect(rg); rg.connect(ambience); src.start();
    rainEl = rg;
    g = { ctx, master, effects, ambience, noise };
    return true;
  }

  function listener(camera) {
    const L = g.ctx.listener;
    if (!L.positionX) return;
    L.positionX.value = ear.x; L.positionY.value = ear.y; L.positionZ.value = ear.z;
    const f = camera.getWorldDirection(dir);
    L.forwardX.value = f.x; L.forwardY.value = 0; L.forwardZ.value = f.z;
    L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
  }

  function step(buf, x, y, z, gain, pan = true) {
    const { ctx, effects } = g;
    const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = 0.94 + Math.random() * 0.12;
    const v = ctx.createGain(); v.gain.value = gain;
    let tail = v;
    if (pan) { const p = ctx.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 1.5; p.rolloffFactor = 1.4; p.setPosition(x, y, z); v.connect(p); tail = p; }
    s.connect(v); tail.connect(effects);
    s.onended = () => { s.disconnect(); v.disconnect(); if (pan) tail.disconnect(); };
    s.start();
  }

  /**
   * Per frame. p: { camera, dt, paused, onFoot (bool), x, z, y (voeten), speed, flying, rain (0..1) }.
   */
  function update(p) {
    if (!g && !init()) return;
    if (!g) return;
    if (g.ctx.state !== 'running') return;
    const { ctx } = g;
    ear.x = p.camera.position.x; ear.y = p.camera.position.y; ear.z = p.camera.position.z;
    listener(p.camera);
    const live = !p.paused;
    // regen
    rainEl.gain.setTargetAtTime(live ? rainGain(p.rain) : 0, ctx.currentTime, 0.4);
    // eigen voetstappen
    if (p.onFoot && !p.flying && live && prevX !== null) {
      const dist = Math.hypot(p.x - prevX, p.z - prevZ);
      const foot = dist < 3 ? own.advance(dist, p.speed) : null;
      if (foot) {
        const run = Math.abs(p.speed) >= 3;
        const buf = bank.contact(ctx, run ? 'runner' : 'walker', footingOf(site.classAt(p.x, p.z)), foot);
        step(buf, 0, 0, 0, run ? 0.5 : 0.36, false);
      }
    } else own.reset();
    prevX = p.x; prevZ = p.z;
    const now = ctx.currentTime;
    // voetgangers in de buurt (~12 Hz)
    if (live && (++tick & 3) === 0) {
      for (const q of peds.sim.peds) {
        if (q.hidden || q.area < 0 || q.speed < 0.22) continue;
        const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz;
        if (d2 > 64) { pedStride.delete(q.id); continue; }
        const st = pedStride.get(q.id) ?? { x: q.x, z: q.z, acc: 0, left: true };
        st.acc += Math.hypot(q.x - st.x, q.z - st.z); st.x = q.x; st.z = q.z;
        let foot;
        if (st.acc >= 0.72) { st.acc %= 0.72; st.left = !st.left; foot = st.left ? 'left' : 'right'; }
        pedStride.set(q.id, st);
        passing.consider({ x: q.x, y: surfaceY(q.x, q.z), z: q.z, cls: site.classAt(q.x, q.z) }, Math.sqrt(d2), q.speed, foot);
      }
      const hit = passing.take(now);
      if (hit) {
        const buf = bank.contact(ctx, 'walker', footingOf(hit.position.cls), hit.foot);
        step(buf, hit.position.x, hit.position.y, hit.position.z, hit.level * 2.2);
      }
    }
    // verkeer (~15 Hz; RoadSound drosselt zelf ook)
    if (++trafficT >= 4) {
      trafficT = 0;
      if (live) for (const a of traffic.agents) {
        if (a.removed || a.edge < 0) continue;
        if (Math.abs(a.x - ear.x) > 45 || Math.abs(a.z - ear.z) > 45) continue;
        road.add(ear, a.id, a.kind === 'bike' ? 'bike' : a.kind === 'bus' ? 'bus' : 'car', { x: a.x, y: surfaceY(a.x, a.z), z: a.z }, Math.abs(a.speed), !!a.braking && a.kind === 'bike');
      }
      road.mix(ctx, g.ambience, g.noise, ear, () => false);
      if (!live) road.dispose();
    }
    // water (~5 Hz zoeken)
    if ((waterT += p.dt) > 0.2) {
      waterT = 0;
      const w = nearestWater(p.x, p.z, (x, z) => site.inWater(x, z));
      waterTarget = w ? { x: w.x, y: ear.y - 1.2, z: w.z, d: w.d } : null;
    }
    water.update(ctx, g.ambience, waterTarget, live && !p.flying);
  }

  const api = {
    update, levels,
    setLevel(ch, v) {
      levels[ch] = levelOf(v);
      if (g) g[ch].gain.setTargetAtTime(levels[ch], g.ctx.currentTime, 0.05);
      try { localStorage.setItem(KEY, JSON.stringify(levels)); } catch { /* geen opslag */ }
      return levels[ch];
    },
    /** Eén stap omhoog door de volumestanden (menuknop). */
    cycle(ch) { return api.setLevel(ch, nextLevel(levels[ch])); },
    LEVELS,
  };
  return api;
}
