// Stadsgeluid uit leuven.site (MIT), zie src/lib/footsteps.js, roadSound.js, waterSound.js: voetstappen per BGT-ondergrond
// (jij en voetgangers in de buurt), verkeersruis van auto's, bussen en fietsen, water bij grachten en regen.
// Hangt aan de bestaande audiocontext van src/audio.js (`audio.context()`), er komt geen tweede context. M (dempen) werkt via
// de master-gain. Volumes: twee kanalen (Effecten = voetstappen, Omgeving = verkeer, water, regen), bewaard in localStorage.
// ?geluid=0 = alles uit (A/B met het oude geluid).
import { Vector3 } from 'three';
import { FootstepBank, PassingSteps, StepSamples, stepSet, pickStep, footingOf, strideCounter, gaitContact, stepVoice } from './lib/footsteps.js';
import { SNOW } from './snow.js';
import { RoadSound } from './lib/roadSound.js';

export const ROAD_GAIN = 0.5;
import { WaterSound, nearestWater } from './lib/waterSound.js';
import { MarketSound } from './marketSound.js';
import { levelOf, nextLevel, LEVELS, rainGain } from './lib/geluidMix.js';
import { rainMuffle, rollTone } from './lib/geluidCover.js';

const KEY = 'gta-grun-geluid';
const PED_STEP = 1.53 / 2; // voetgangers lopen de gebakken survivor-gang (survivorWalkStride 1,53 m per cyclus): één voetcontact per halve cyclus
export const geluidEnabled = (search) => new URLSearchParams(search).get('geluid') !== '0';

function loadLevels() {
  try { const j = JSON.parse(localStorage.getItem(KEY) || '{}'); return { effects: levelOf(j.effects), ambience: levelOf(j.ambience) }; } catch { return { effects: 1, ambience: 1 }; }
}

/**
 * @param {{audio, site: {classAt, inWater}, traffic: {agents}, peds: {sim:{peds}}, surfaceY: Function, market?: {life?: {actors}}, search?: string}} o
 */
export function createGeluid({ audio, site, traffic, peds, surfaceY, market = null, search = '' }) {
  const levels = loadLevels();
  let g = null; // { ctx, effects, ambience, noise, rain... } zodra de audiocontext draait
  const bank = new FootstepBank(), samples = new StepSamples(), passing = new PassingSteps(), road = new RoadSound(), water = new WaterSound(), marketSound = new MarketSound();
  const own = strideCounter();
  const pedStride = new Map(); // ped.id -> { acc, foot }
  let prevX = null, prevZ = null, prevPhase = null, spatialSteps = 0, tick = 0, waterT = 0, waterTarget = null, trafficT = 0, rainEl = null, rainFilter = null, roll = null;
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
    src.connect(hi).connect(rg); src.connect(lo).connect(rg2).connect(rg); const rainLp = ctx.createBiquadFilter(); rainLp.type = 'lowpass'; rainLp.frequency.value = 20000; // onder dak/in auto gedempt (lib/geluidCover.js)
    rg.connect(rainLp).connect(ambience); src.start();
    rainEl = rg; rainFilter = rainLp;
    // rolgeluid van eigen fiets/longboard (Effecten-kanaal): ruis → bandpass → lowpass → gain, toon/sterkte uit vaart en ondergrond
    const rs = ctx.createBufferSource(); rs.buffer = noise; rs.loop = true;
    const rbp = ctx.createBiquadFilter(); rbp.type = 'bandpass'; rbp.frequency.value = 600; rbp.Q.value = 0.6;
    const rlp = ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 3000;
    const rgn = ctx.createGain(); rgn.gain.value = 0;
    rs.connect(rbp).connect(rlp).connect(rgn).connect(effects); rs.start(0, Math.random() * 1.5);
    roll = { bp: rbp, lp: rlp, gain: rgn };
    g = { ctx, master, effects, ambience, noise };
    samples.load(ctx);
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

  // Eigen stap (leuven.site audio.ts footstep): Effecten-kanaal, iets links/rechts per voet, toonhoogte en sterkte uit de vaart.
  // leuven: effects-bus 0,8² = 0,64 met de stapgain erop; wij hebben geen eigen bus-schaal, dus × 0,64 hier.
  // Echte opname (Kenney) als die geladen is: variant/toonhoogte/sterkte/lowpass uit pickStep, sneeuw gaat voor alles; anders synthese.
  function stepSource(actor, cls, foot, rateMul) {
    const { ctx } = g;
    const set = stepSet(footingOf(cls), { snow: SNOW.uSnowAmt.value > 0.3 });
    const pick = pickStep(set), rec = samples.buffer(pick.kind, pick.variant);
    if (!rec) return { s: Object.assign(ctx.createBufferSource(), { buffer: bank.contact(ctx, actor, footingOf(cls), foot) }), gain: 1, tail: null };
    const s = ctx.createBufferSource(); s.buffer = rec;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = pick.cutoff;
    s.connect(lp);
    return { s, gain: pick.gain, rate: pick.rate, tail: lp };
  }
  function ownStep(cls, foot, speed) {
    const { ctx, effects } = g;
    const voice = stepVoice(speed), src = stepSource('runner', cls, foot);
    const s = src.s; s.playbackRate.value = voice.rate * (src.rate ?? 1);
    const v = ctx.createGain(); v.gain.value = voice.gain * 0.64 * src.gain;
    const p = ctx.createStereoPanner(); p.pan.value = (foot === 'left' ? -0.1 : 0.1) + (Math.random() - 0.5) * 0.06;
    if (src.tail) src.tail.connect(v); else s.connect(v);
    v.connect(p).connect(effects);
    s.onended = () => { s.disconnect(); src.tail?.disconnect(); v.disconnect(); p.disconnect(); };
    s.start();
  }
  // Voetganger in de buurt (leuven.site): Omgeving-kanaal, ruimtelijk (refDistance 2,4, rolloff 0,92), hooguit 2 tegelijk.
  // leuven: ambience-bus 0,45² ≈ 0,2 met `level` erop; × 0,2 hier, zodat ze in verhouding tot de eigen stappen blijven.
  function passingStep(cls, foot, at, level, speed) {
    const { ctx, ambience } = g;
    const src = stepSource('walker', cls, foot), s = src.s; s.playbackRate.value = stepVoice(speed).rate * (src.rate ?? 1);
    const v = ctx.createGain(); v.gain.value = level * 0.2 * src.gain;
    const p = ctx.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 2.4; p.rolloffFactor = 0.92; p.setPosition(at.x, at.y, at.z);
    if (src.tail) src.tail.connect(v); else s.connect(v);
    v.connect(p).connect(ambience);
    spatialSteps++;
    s.onended = () => { s.disconnect(); src.tail?.disconnect(); v.disconnect(); p.disconnect(); spatialSteps--; };
    s.start();
  }

  /**
   * Per frame. p: { camera, dt, paused, onFoot (bool), x, z, y (voeten), speed, gait ({name, phase, synced} van de figuur of null),
   * flying, rain (0..1) }.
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
    const muf = rainMuffle({ sheltered: !!p.sheltered, inCar: !!p.inCar });
    rainEl.gain.setTargetAtTime(live ? rainGain(p.rain) * muf.mul : 0, ctx.currentTime, 0.4);
    rainFilter.frequency.setTargetAtTime(muf.cutoff, ctx.currentTime, 0.25);
    // rolgeluid fiets/longboard
    {
      const t = p.vehicle && live ? rollTone(p.vehicle, p.vehSpeed, footingOf(site.classAt(p.x, p.z)), !!p.airborne) : rollTone('bike', 0, 'tile');
      roll.gain.gain.setTargetAtTime(t.gain, ctx.currentTime, 0.12);
      roll.bp.frequency.setTargetAtTime(t.freq, ctx.currentTime, 0.12); roll.bp.Q.value = t.q;
      roll.lp.frequency.setTargetAtTime(t.cutoff, ctx.currentTime, 0.12);
    }
    // eigen voetstappen: op het voetcontact van de loop-/renanimatie (survivor-gang: links op fase 0, rechts op 0,5);
    // zonder fase (ander figuurmodel) op afgelegde afstand met de leuven.site-pas. Alleen bij > 0,45 m/s (leuven street.ts),
    // niet bij een sprong (> 1,2 m per frame), niet in de lucht en niet in een voertuig (onFoot = false of snelheid 0).
    const sp = Math.abs(p.speed || 0), gait = p.gait;
    const synced = gait?.synced && (gait.name === 'walk' || gait.name === 'run');
    if (p.onFoot && !p.flying && live && prevX !== null) {
      const dist = Math.hypot(p.x - prevX, p.z - prevZ), moving = sp > 0.45 && dist < 1.2;
      let foot = null;
      if (synced) { foot = moving ? gaitContact(prevPhase, gait.phase) : null; prevPhase = gait.phase; own.reset(); }
      else { foot = moving ? own.advance(dist, sp) : null; prevPhase = null; }
      if (foot) ownStep(site.classAt(p.x, p.z), foot, sp);
    } else { own.reset(); prevPhase = null; }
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
        if (st.acc >= PED_STEP) { st.acc %= PED_STEP; st.left = !st.left; foot = st.left ? 'left' : 'right'; }
        pedStride.set(q.id, st);
        passing.consider({ x: q.x, y: surfaceY(q.x, q.z), z: q.z, cls: site.classAt(q.x, q.z) }, Math.sqrt(d2), q.speed, foot);
      }
      const hit = passing.take(now);
      if (hit && spatialSteps < 2) passingStep(hit.position.cls, hit.foot, hit.position, hit.level, hit.speed);
    }
    // verkeer (~15 Hz; RoadSound drosselt zelf ook)
    if (++trafficT >= 4) {
      trafficT = 0;
      if (live) for (const a of traffic.agents) {
        if (a.removed || a.edge < 0) continue;
        if (Math.abs(a.x - ear.x) > 45 || Math.abs(a.z - ear.z) > 45) continue;
        road.add(ear, a.id, a.kind === 'bike' ? 'bike' : a.kind === 'bus' ? 'bus' : 'car', { x: a.x, y: surfaceY(a.x, a.z), z: a.z }, Math.abs(a.speed), !!a.braking && a.kind === 'bike');
      }
      // verkeer klonk te dominant t.o.v. voetstappen/stad (backlog): eigen bus op 0,5
      if (!g.roadBus) { g.roadBus = ctx.createGain(); g.roadBus.gain.value = ROAD_GAIN; g.roadBus.connect(g.ambience); }
      road.mix(ctx, g.roadBus, g.noise, ear, () => false);
      if (!live) road.dispose();
    }
    // water (~5 Hz zoeken)
    if ((waterT += p.dt) > 0.2) {
      waterT = 0;
      const w = nearestWater(p.x, p.z, (x, z) => site.inWater(x, z));
      waterTarget = w ? { x: w.x, y: ear.y - 1.2, z: w.z, d: w.d } : null;
    }
    water.update(ctx, g.ambience, waterTarget, live && !p.flying);
    // warenmarkt: geroezemoes en marktgeroep zolang de marktfiguren er staan (src/marketSound.js)
    if (market?.life) marketSound.update(ctx, g.ambience, ear, market.life.actors, live);
  }

  const api = {
    update, levels,
    /** Dev-hook: huidige regen-/rolgain en regenfilter (headless controle). */
    debug() { return g ? { rain: rainEl.gain.value, rainCutoff: rainFilter.frequency.value, roll: roll.gain.gain.value, rollFreq: roll.bp.frequency.value } : null; },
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
